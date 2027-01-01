// Pes a kočka doma: kočka se drží tepla, pes dveří. Nic se s nimi neřeší a nikomu nepřekážejí.
import type { P2 } from '../world/level';
import type { Floor, Room } from '../world/interior';
import { S } from '../core/state';
import { R, hash } from '../core/rng';
import { vstan, zacni } from './cinnost';
import type { Game } from './game';
import { fk } from './klice';
import { hori } from './stanice';
import { SPD, Unit } from './units';

/** Jeden a ten samý pes na začátku příběhu i později doma. */
export const PES = { kind: 'pes', seed: 41, col: { body: '#5f5042' } } as const;
const PODOBA = { pes: PES, kocka: { kind: 'kocka' } } as const;
type Zvire = keyof typeof PODOBA;
interface Tady {
  k: Zvire;
  u: Unit;
  /** kde zrovna je */ m: { p: P2; ry: number };
  /** kdy se zvedne */ t: number;
}
let Z: Tady[] = [],
  patro: Floor | null = null,
  teplo = false;
/** Vlastní byt na tomhle patře: napřed ten, kde stojí kamna. */
function mujByt(G: Game, F: Floor): number {
  const M = F.flats.filter(q => G.c.own.includes(fk(F.b.id, F.sec, F.f, q.n))).map(q => q.n);
  return M.find(n => F.puts.some(p => p.k === 'kamna' && F.rooms[p.room]?.flat === n)) ?? M[0] ?? 0;
}
/** Kam si které zvíře lehá, od nejmilejšího: volná dlaždice a kam přitom kouká. */
export function mistaZvirete(G: Game, F: Floor, k: Zvire): { p: P2; ry: number }[] {
  const n = mujByt(G, F),
    M = F.rooms.filter(q => n && q.flat === n),
    o: { p: P2; ry: number; d: number }[] = [],
    kolem = (x: number, z: number, R0: Room | undefined, max: number, pridej = 0, ven = false) => {
      for (const [a, b] of R0?.cells || []) {
        const d = Math.hypot(a + 0.5 - x, b + 0.5 - z);
        if (d > max || !F.lvl.free(a, b) || (ven && d < 0.9)) continue;
        const ry = Math.atan2(x - a - 0.5, z - b - 0.5),
          // za nízkou přední zdí by zvíře nebylo vidět
          zed = [F.room(a + 1, b), F.room(a, b + 1)].filter(q => q !== R0).length;
        // kočka kouká bokem do tepla, pes má dveře za zády a hlídá byt
        o.push({ p: [a, b], ry: ven ? ry + 2.5 : ry + 0.7, d: d + pridej + zed * 1.2 });
      }
    };
  if (k === 'kocka') {
    // u zatopených kamen, jinak tam, kde se dá být u lidí
    for (const p of F.puts) {
      if (!M.some(q => q.id === p.room) || p.broken) continue;
      if (p.k === 'kamna' && p.on && hori(G)) kolem(p.x, p.z, F.rooms[p.room], 1.9);
      else if (['pohovka', 'kreslo', 'postel', 'kober_zem'].includes(p.k as string)) kolem(p.x, p.z, F.rooms[p.room], 2, 20);
    }
  } else
    for (const d of F.lvl.doors)
      if (d.kind === 'byt' && d.flat === n)
        for (const [a, b] of [[d.x, d.z], d.side === 'N' ? [d.x, d.z - 1] : [d.x - 1, d.z]]) {
          const R0 = F.room(a, b);
          // vedle dveří, ne v nich
          if (R0?.flat === n) kolem(a + 0.5, b + 0.5, R0, 2.6, 0, true);
        }
  // v prázdném bytě leží prostě doprostřed největšího pokoje
  if (!o.length) {
    const R0 = [...M].sort((a, b) => b.cells.length - a.cells.length)[0];
    if (R0) kolem((R0.x0 + R0.x1) / 2, (R0.z0 + R0.z1) / 2, R0, 3);
  }
  return o.sort((a, b) => a.d - b.d);
}
const usad = (z: Tady) => {
  z.u.at(...z.m.p);
  zacni(z.u, 'sit', z.m.ry);
  z.t = R.f(35, 90);
};
export function zrusZver() {
  for (const z of Z) {
    z.u.a.root.removeFromParent();
    z.u.dispose();
  }
  Z = [];
  patro = null;
}
/** Kdo je zrovna vidět: pro zkoušku. */
export const zverTu = () => Z;
// ——— pes, kterého hráč dětem přivedl: hlídá svou boudu na ulici ———
let B: (Tady & { kl: string }) | null = null;
/** Volná místa kolem boudy: nejradši před vchodem. */
function mistaUBoudy(G: Game, p: { x: number; z: number; ry: number }): { p: P2; ry: number }[] {
  const L = G.city.lvl,
    vx = p.x + Math.sin(p.ry) * 1.3,
    vz = p.z + Math.cos(p.ry) * 1.3,
    o: { p: P2; ry: number; d: number }[] = [];
  for (let b = -3; b <= 3; b++)
    for (let a = -3; a <= 3; a++) {
      const x = Math.floor(p.x) + a,
        z = Math.floor(p.z) + b;
      if (!L.free(x, z)) continue;
      // boudu má za zády
      o.push({ p: [x, z], ry: Math.atan2(x + 0.5 - p.x, z + 0.5 - p.z), d: Math.hypot(x + 0.5 - vx, z + 0.5 - vz) });
    }
  return o.sort((x, y) => x.d - y.d);
}
export const pesUBoudy = () => B;
function tikBouda(G: Game, dt: number) {
  const o = G.floor || SPD.sim || !G.me ? undefined : S.slz?.find(q => q.k === 'psi_bouda' && q.stav === 'doma' && q.c === S.city),
    p = o && G.city.props.find(q => q.sl === o.kl);
  if (B && (!p || B.kl !== o!.kl || !B.u.a.root.parent)) {
    B.u.a.root.removeFromParent();
    B.u.dispose();
    B = null;
  }
  if (!p) return;
  dt = Math.min(dt, 0.1);
  const stoji = (q: P2) => q[0] === G.me.x && q[1] === G.me.z;
  if (!B) {
    const m = mistaUBoudy(G, p).find(q => !stoji(q.p));
    if (!m) return;
    const u = new Unit('pesb' + o!.kl, { ...PES, seed: hash(o!.kl) % 50 } as never, ...m.p, 0, 'npc');
    u.spd = 1.4;
    G.e.scene.add(u.a.root);
    B = { k: 'pes', u, m, t: 0, kl: o!.kl };
    usad(B);
  }
  const u = B.u;
  u.vis = Math.hypot(u.px - G.me.px, u.pz - G.me.pz) < 46;
  if (u.path.length) {
    u.tick(dt);
    if (!u.path.length) usad(B);
    return;
  }
  if ((B.t -= dt) <= 0 || (stoji(B.m.p) && !G.me.path.length)) {
    const V = mistaUBoudy(G, p)
        .filter(q => q.p.join() !== B!.m.p.join() && !stoji(q.p))
        .slice(0, 6),
      m = V.length ? R.pick(V) : null,
      c = m && G.city.lvl.path([u.x, u.z], m.p, { near: true, shut: true, max: 1500 });
    if (m && c?.length) {
      B.m = m;
      vstan(u);
      u.goto(c);
    } else B.t = 20;
  }
  u.tick(dt);
}
export function tikZver(G: Game, dt: number) {
  const F = G.floor;
  tikBouda(G, dt);
  if (!F || SPD.sim || G.mode === 'boj' || !S.zver?.length || !mujByt(G, F)) {
    if (Z.length || patro) zrusZver();
    return;
  }
  dt = Math.min(dt, 0.1);
  const h = hori(G),
    zmena = h !== teplo;
  teplo = h;
  if (F !== patro) {
    // po přestavbě téhož patra zůstanou, kde jsou, pokud jim tam nic nestojí
    if (patro?.lvl.id !== F.lvl.id) zrusZver();
    patro = F;
    for (const z of Z) if (!F.lvl.free(...z.m.p)) z.t = 0;
  }
  for (const k of S.zver as Zvire[]) {
    if (!PODOBA[k] || Z.some(z => z.k === k)) continue;
    const m = mistaZvirete(G, F, k).find(q => (q.p[0] !== G.me.x || q.p[1] !== G.me.z) && !Z.some(o => o.m.p.join() === q.p.join()));
    if (!m) continue;
    const u = new Unit('zver' + k, { seed: hash(S.seed + k) % 50, ...PODOBA[k] } as never, ...m.p, F.y, 'npc'),
      z: Tady = { k, u, m, t: 0 };
    u.spd = 1.3;
    G.e.scene.add(u.a.root);
    usad(z);
    Z.push(z);
  }
  for (const z of Z) {
    const u = z.u;
    u.vis = G.visRooms.has(F.room(u.x, u.z)?.id ?? -1);
    if (u.path.length) {
      u.tick(dt);
      if (!u.path.length) usad(z);
      continue;
    }
    // komu hráč stoupne na místo nebo komu vyhasnou kamna, ten se zvedne a jde jinam
    const slapnul = G.me.x === z.m.p[0] && G.me.z === z.m.p[1] && !G.me.path.length;
    if ((z.t -= dt) <= 0 || slapnul || (zmena && z.k === 'kocka')) {
      const V = mistaZvirete(G, F, z.k)
          .filter(
            q => q.p.join() !== z.m.p.join() && !(q.p[0] === G.me.x && q.p[1] === G.me.z) && !Z.some(o => o !== z && o.m.p.join() === q.p.join())
          )
          .slice(0, 4),
        m = V.length ? R.pick(V) : null,
        c = m && F.lvl.path([u.x, u.z], m.p, { near: true, shut: true, max: 4000 });
      if (m && c?.length) {
        z.m = m;
        vstan(u);
        u.goto(c);
      } else z.t = 20;
    }
    u.tick(dt);
  }
}

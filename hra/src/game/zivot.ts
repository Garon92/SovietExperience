// Drobný život venku i uvnitř: dech v mrazu, jiskry a kouř z ohňů, co se zvedá pod nohama, bouřka.
import { hreje, radiatory } from './stanice';
import type { Game } from './game';
import type { Unit } from './units';
import { Castice } from '../render/castice';
import { S, cityS, temp, pocasi, obdobi, maxHp } from '../core/state';
import { sezona } from '../world/sezona';
import { mokro, svitani, zare } from './nebe';
import { audio } from '../audio/audio';
import { uder } from './obdobi';

const NEKOURI = new Set(['plot', 'zed', 'pas', 'vyhybka', 'rozdvojka', 'podjezd', 'sklad', 'pole', 'brana', 'sloup']);
let sT = 0;
let C: Castice | null = null,
  pro: unknown = null,
  bT = 6,
  hromy: { t: number; v: number }[] = [];
const dT = new WeakMap<Unit, number>();
export const castice = (G: Game) => {
  if (!C || pro !== G.e) {
    pro = G.e;
    C = new Castice(G.e);
  }
  return C;
};
/** Co je na zemi, kde se šlape. */
export const podNohama = (): 'snih' | 'voda' | 'prach' | null => {
  const c = cityS(),
    s = c?.kraj ? sezona(c.kraj, obdobi()).snih : 0.8;
  if (s > 0.3) return 'snih';
  if (mokro() > 0.35) return 'voda';
  return pocasi().druh === 'prach' || ['jih', 'kazach', 'asie', 'povolzi', 'ukraj'].includes(c?.kraj || '') ? 'prach' : null;
};
/** Strom dopadl: podél kmene se zvedne sníh nebo prach. */
export function dopad(G: Game, x: number, z: number, dx: number, dz: number, delka = 5) {
  for (let i = 1; i <= delka; i++)
    castice(G).dej(podNohama() || 'prach', x + dx * i, 0.15, z + dz * i, { n: 9, roz: 0.45, rv: 1.1, v: [dx * 0.4, 1.2, dz * 0.4], d: 1.1 });
  G.e.shake = Math.max(G.e.shake, 0.22);
  audio.sfx('wreck', { vol: 0.5, rate: 0.7 });
}
/** Krok venku: v běhu se za botami zvedne sníh, voda nebo prach. */
export function krok(G: Game, u: Unit, beh: boolean) {
  if (G.floor) return;
  const k = podNohama();
  if (!k || (!beh && k !== 'snih')) return;
  const x = u.px - Math.sin(u.ry) * 0.15,
    z = u.pz - Math.cos(u.ry) * 0.15;
  castice(G).dej(k, x, 0.08, z, {
    n: beh ? (k === 'prach' ? 3 : 5) : 2,
    roz: 0.12,
    rv: beh ? 0.75 : 0.35,
    v: [-Math.sin(u.ry) * (beh ? 0.7 : 0.2), beh ? 0.75 : 0.35, -Math.cos(u.ry) * (beh ? 0.7 : 0.2)],
    d: k === 'prach' ? 1.3 : 0.5
  });
}
/** Zásah: z lidí a zvířat krev, z najemníků zrnění, ze strojů jiskry. */
export function zasahni(G: Game, u: Unit, tvrde = false) {
  const K = castice(G),
    k = u.foe?.stroj ? 'jiskra' : u.a.look.kind === 'najemnik' ? 'zrno' : 'krev',
    a = Math.atan2(u.px - G.me.px, u.pz - G.me.pz),
    v = tvrde ? 1.7 : 1.1;
  K.dej(k, u.px, u.y + 1.15 * u.k, u.pz, {
    n: tvrde ? 20 : 11,
    roz: 0.13,
    rv: 1,
    v: [Math.sin(a) * v, 1.1, Math.cos(a) * v],
    d: k === 'zrno' ? 0.9 : 0.6
  });
}
const kapT = new WeakMap<Unit, number>();
let tikaT = 6;
/** V zatopeném vchodě si trubky občas cvaknou, jak se roztahují: dvakrát třikrát za sebou, potichu a pokaždé jinak vysoko. */
function trubky(G: Game, dt: number) {
  if ((tikaT -= dt) > 0) return;
  tikaT = 9 + Math.random() * 16;
  if (!radiatory(G)) return;
  const n = 1 + Math.floor(Math.random() * 3),
    r = 2 + Math.random() * 0.6;
  for (let i = 0; i < n; i++) setTimeout(() => G.floor && audio.sfx('clank', { vol: 0.045, rate: r - i * 0.12 }), i * (150 + Math.random() * 190));
}
export function zivot(G: Game, dt: number) {
  const K = castice(G),
    e = G.e,
    T = G.floor ? (G.isHome() ? (hreje(G as any) ? 15 : temp() + 3) : Math.max(radiatory(G), temp() + 9)) : temp();
  trubky(G, dt);
  // dech: co dvě tři vteřiny, v běhu častěji
  if (T < 1)
    for (const u of [G.me, ...G.units]) {
      const k = u.a.look.kind;
      if (u.st === 'mrtvy' || (u !== G.me && !u.vis)) continue;
      const t = (dT.get(u) ?? Math.random() * 2.4) - dt;
      if (t > 0) {
        dT.set(u, t);
        continue;
      }
      dT.set(u, (u.moving ? (u.run ? 0.75 : 1.5) : 2.7) * (0.85 + Math.random() * 0.4));
      const lidi = k === 'clovek' || k === 'najemnik',
        y = u.y + (lidi ? (u.st === 'sedi' ? 1.05 : 1.53) * u.k : 0.62 * u.k),
        d = lidi ? 0.22 : 0.55,
        sx = Math.sin(u.ry),
        sz = Math.cos(u.ry);
      K.dej('dech', u.px + sx * d, y, u.pz + sz * d, { n: 4, roz: 0.035, rv: 0.09, v: [sx * 0.75, 0.02, sz * 0.75], d: 1.25, s: T < -18 ? 1.25 : 1 });
    }
  // kdo je na tom zle, krvácí na zem
  if (G.mode === 'boj')
    for (const u of [G.me, ...G.units]) {
      if (u.st === 'mrtvy' || (u !== G.me && (u.side !== 'zly' || !u.vis)) || u.foe?.stroj) continue;
      const zle = u === G.me ? S.hp / maxHp() : u.hp / u.max;
      if (zle > 0.36) continue;
      const t = (kapT.get(u) ?? 0.4) - dt;
      kapT.set(u, t > 0 ? t : 0.55 + Math.random() * 0.6);
      if (t <= 0)
        K.dej(u.a.look.kind === 'najemnik' ? 'zrno' : 'krev', u.px, u.y + 1 * u.k, u.pz, { n: 2, roz: 0.14, rv: 0.15, v: [0, 0.1, 0], d: 0.7 });
    }
  // potlučené stroje: pod polovinou čoudí, pod čtvrtinou i jiskří
  if (!G.floor && G.yard && (sT -= dt) < 0) {
    sT = 0.16;
    // rozbitý dvůr čoudí jako celek: víc vraků, řidší kouř z každého, ať je přes něj vidět
    const C = G.yard.y.m.filter(m => m.hp / G.yard!.hpMax(m) <= 0.5 && !NEKOURI.has(m.k)).length,
      ridce = Math.min(1, 2.2 / Math.max(1, C));
    for (const m of G.yard.y.m) {
      const q = m.hp / G.yard.hpMax(m);
      if (q > 0.5 || NEKOURI.has(m.k) || Math.abs(m.x - e.target.x) + Math.abs(m.z - e.target.z) > 30) continue;
      const [w, d] = G.yard.size(m.k, m.r),
        x = m.x + w * (0.3 + 0.4 * Math.random()),
        z = m.z + d * (0.3 + 0.4 * Math.random());
      if (Math.random() < (0.8 - q) * ridce) K.dej('kour', x, 1.2, z, { n: 2, roz: 0.2, rv: 0.2, v: [0, 0.7, 0], d: 3, s: 1 });
      if (q < 0.25 && Math.random() < 0.16 * ridce) K.dej('jiskra', x, 0.9, z, { n: 7, roz: 0.08, rv: 1.4, v: [0, 1.4, 0], d: 0.5 });
    }
  }
  // ohně kolem: jiskry a kouř. Za svítání je vzduch studený a stojí, kouř z přiložených ohňů jde rovně vzhůru a je ho vidět zdaleka
  const rano = G.floor ? 0 : svitani();
  for (const l of e.lamps) {
    if (l.on === false || (l.flicker || 0) < 0.35 || l.color >> 16 < 0xe0 || (l.color & 255) > 0x70) continue;
    if (Math.abs(l.x - e.target.x) + Math.abs(l.z - e.target.z) > 34) continue;
    const s = Math.min(1.6, l.int / 6);
    if (Math.random() < dt * 5 * s) K.dej('jiskra', l.x, l.y - 0.25, l.z, { roz: 0.22, rv: 0.5, v: [0, 0.9, 0], d: 1.5 });
    if (!G.floor && Math.random() < dt * (2.6 + rano * 4.5) * s)
      K.dej('kour', l.x, l.y + 0.1, l.z, {
        roz: 0.15,
        rv: 0.2 - rano * 0.1,
        v: [0, 0.5 + rano * 0.75, 0],
        d: 3.4 + rano * 3.2,
        s: 0.85 + rano * 0.5
      });
  }
  G.view.kour.rano = rano;
  e.zare = G.floor ? 0 : zare() * (G.cam ? 0.6 : 1);
  // bouřka: v teplé půlce roku při silném dešti
  const p = pocasi(),
    b = !G.floor && p.druh === 'dest' && p.sila > 0.68 && obdobi() !== 0 && temp() > 3 ? (p.sila - 0.55) / 0.45 : 0;
  if (b > 0 && (bT -= dt * b) < 0) {
    bT = 7 + Math.random() * 16;
    if (Math.random() < 0.3 && uder(G)) return;
    e.blesk();
    const daleko = 0.25 + Math.random() * 2.4;
    hromy.push({ t: daleko, v: 1.05 - daleko * 0.28 });
  }
  if (hromy.length)
    hromy = hromy.filter(h => {
      if ((h.t -= dt) > 0) return true;
      audio.sfx('hrom', { vol: Math.max(0.3, h.v), rate: 0.85 + Math.random() * 0.3 });
      if (h.v > 0.85) e.shake = Math.max(e.shake, 0.35);
      return false;
    });
  K.hrac.set(G.me.px, G.me.y + 0.9, G.me.pz, G.scena ? 0 : 1);
  K.tick(dt);
}

// Co lidé dělají, když je nikdo neruší. Venku se hřejí u sudu, sedí na lavičce, kouří a povídají si; doma sedí, kutí u stolu a v noci spí.
import type { Game } from './game';
import type { Unit } from './units';
import type { Floor } from '../world/interior';
import type { P2 } from '../world/level';
import type { Anim } from '../render/actors';
import { hash, R, clamp } from '../core/rng';
import { S, hour, temp, storm } from '../core/state';
import { jeByty, jeDum } from '../world/domy';
import { veta } from './lide';
import { lezi } from './parta';

const OHNE = ['barel', 'ohniste'],
  KOLEM: P2[] = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1]
  ];
/** Kde se dá sedět: posuny míst podél věci. Sedák je u všech asi 45 cm vysoko a míří dopředu. */
const SEDADLA: Record<string, number[]> = {
  lavicka: [-0.45, 0.45],
  kreslo: [0],
  zidle: [0],
  pohovka: [-0.45, 0.45],
  lavicka_metro: [-0.5, 0.5],
  lavice_cekarna: [-0.95, 0, 0.95],
  lavice_kostel: [-0.95, 0, 0.95]
};
/** Kde se dá ležet: osa, na které straně je hlava, a jak vysoko je matrace. */
const LUZKA: Record<string, { x?: 1 | -1; z?: 1 | -1; y: number }> = {
  postel: { x: -1, y: 0.4 },
  pohovka: { x: -1, y: 0.36 },
  lehatko_jurta: { x: -1, y: 0.4 },
  luzko: { z: -1, y: 0.5 },
  pricna: { z: -1, y: 0.4 }
};
const STOLY = ['kuch_stul', 'stul', 'ponk', 'psaci_stul'];
type Vec = { k: string; x: number; z: number; ry: number };
/** Bod v souřadnicích věci převedený do světa. */
const bod = (p: Vec, x: number, z: number): P2 => {
  const s = Math.sin(p.ry),
    c = Math.cos(p.ry);
  return [p.x + c * x + s * z, p.z - s * x + c * z];
};
const obsazeno = (G: Game, L: Unit[], x: number, z: number, u: Unit) =>
  !(G.floor ? G.floor.lvl : G.city.lvl).free(x, z) || L.some(q => q !== u && q.x === x && q.z === z) || (!!G.me && G.me.x === x && G.me.z === z);
/** Volná dlaždice u věci: nejdřív před ní. */
function uVeci(G: Game, L: Unit[], p: Vec, u: Unit): P2 | null {
  const [a, b] = bod(p, 0, 1),
    // za zdí je jiná místnost, tam si nestoupne
    R = G.floor?.room(Math.floor(p.x), Math.floor(p.z));
  for (const [x, z] of [[Math.floor(a), Math.floor(b)], ...KOLEM.map(([i, j]) => [Math.floor(p.x) + i, Math.floor(p.z) + j])] as P2[])
    if (!obsazeno(G, L, x, z, u) && (!R || G.floor!.room(x, z) === R)) return [x, z];
  return null;
}
function zacni(u: Unit, a: Anim, ry: number, px = u.px, pz = u.pz, dy = 0) {
  u.px = px;
  u.pz = pz;
  u.dy = dy;
  u.ry = u.tr = u.cinR = ry;
  u.cin = a;
  u.vsiml = false;
  u.place();
  u.klidne();
}
const kSobe = (u: Unit, x: number, z: number) => Math.atan2(x - u.px, z - u.pz);
/** Posadí člověka na nejbližší volné místo k sezení. */
function posad(G: Game, L: Unit[], u: Unit, V: Vec[], d: number): boolean {
  for (const p of V.filter(p => SEDADLA[p.k] && Math.hypot(p.x - u.px, p.z - u.pz) < d).sort(
    (a, b) => Math.hypot(a.x - u.px, a.z - u.pz) - Math.hypot(b.x - u.px, b.z - u.pz)
  ))
    for (const o of SEDADLA[p.k]) {
      const [x, z] = bod(p, o, 0.05);
      if (L.some(q => q !== u && Math.hypot(q.px - x, q.pz - z) < 0.6)) continue;
      const [a, b] = bod(p, o, 1),
        f: P2 = [Math.floor(a), Math.floor(b)],
        kde = obsazeno(G, L, f[0], f[1], u) ? uVeci(G, L, p, u) : f;
      if (!kde) continue;
      u.at(...kde);
      zacni(u, 'sit', p.ry, x, z);
      return true;
    }
  return false;
}
/** Ulice: každý si najde něco, co dělat. */
export function usadVenku(G: Game, L: Unit[]) {
  const V = G.city.props as unknown as Vec[],
    ohne = V.filter(p => OHNE.includes(p.k) && (p as { on?: boolean }).on),
    T = temp(),
    lidi = L.filter(u => u.side === 'npc' && u.npc && !u.crew && u.st === 'klid' && !u.cin && !u.kryt && !u.path.length);
  for (const u of lidi) {
    const h = hash(u.id + 'cin') % 100;
    if (u.id === 'trh') continue;
    const f = ohne.find(p => Math.hypot(p.x - u.px, p.z - u.pz) < 6);
    if (f && T < 17 && h < 92) {
      const m = KOLEM.map(([a, b]) => [Math.floor(f.x) + a, Math.floor(f.z) + b] as P2).find(p => !obsazeno(G, L, p[0], p[1], u));
      if (m) {
        u.at(...m);
        const d = Math.hypot(f.x - u.px, f.z - u.pz),
          k = Math.max(0, d - 0.92) / d;
        zacni(u, h % 5 ? 'hreje' : 'kouri', kSobe(u, f.x, f.z), u.px + (f.x - u.px) * k, u.pz + (f.z - u.pz) * k);
        continue;
      }
    }
    if (h < (T < -12 ? 14 : 55) && storm() < 0.4 && posad(G, L, u, V, 14)) continue;
    const k = lidi.find(q => q !== u && (!q.cin || q.par) && !q.par && Math.hypot(q.px - u.px, q.pz - u.pz) < 3.2 && q.id !== 'trh');
    if (k && !k.cin) {
      zacni(u, 'talk', kSobe(u, k.px, k.pz));
      zacni(k, 'idle', kSobe(k, u.px, u.pz));
      u.par = k;
      k.par = u;
      u.t = R.f(2, 5);
      continue;
    }
    if (h % 10 < 4) zacni(u, 'kouri', u.tr);
  }
}
/** V kolik lidé spí. */
export const spiSe = () => hour() >= 22.5 || hour() < 6;
/** Doma a ve veřejných budovách. */
export function usadDoma(G: Game, F: Floor) {
  const L = G.units,
    V = F.puts as unknown as (Vec & { room: number; broken?: boolean })[],
    noc = spiSe(),
    byt = jeByty(F.b) || jeDum(F.b);
  for (const u of L) {
    if (!u.npc || u.crew || u.cin || u.st === 'mrtvy' || (u.side !== 'npc' && u.side !== 'druh') || u.npc.dluzi) continue;
    const h = hash(u.id + 'doma') % 100,
      R0 = F.room(u.x, u.z),
      // vlastní byt celý, ve veřejné budově jen místnost, kde zrovna je
      tu = V.filter(p => !p.broken && (byt && R0?.flat ? F.rooms[p.room]?.flat === R0.flat : p.room === R0?.id)),
      clen = u.side === 'druh' ? G.c.crew.find(q => q.id === u.id) : undefined,
      kona = clen?.job === 'hlida';
    u.stune = !!clen && lezi(clen);
    if (u.stune || (noc && h < 88 && !kona)) {
      const p = tu.find(p => LUZKA[p.k] && !L.some(q => q !== u && Math.hypot(q.px - p.x, q.pz - p.z) < 0.7)),
        kde = p && uVeci(G, L, p, u);
      if (p && kde) {
        const l = LUZKA[p.k];
        u.at(...kde);
        // postava leží na zádech hlavou proti směru, kterým je otočená
        zacni(u, 'spi', l.x ? p.ry - (l.x * Math.PI) / 2 : p.ry + (l.z! < 0 ? 0 : Math.PI), p.x, p.z, l.y);
        continue;
      }
    }
    if ((h % 7 < 4 || u.stune) && posad(G, L, u, tu, 14)) continue;
    const s = tu.find(p => STOLY.includes(p.k) && !L.some(q => q !== u && Math.hypot(q.px - p.x, q.pz - p.z) < 1.4)),
      kde = s && uVeci(G, L, s, u);
    if (s && kde && h % 7 === 4) {
      u.at(...kde);
      zacni(u, 'prace', kSobe(u, s.x, s.z));
    } else if (u.side === 'npc' && R0 && (R0.flat || !byt)) {
      // zbytek se prochází po bytě
      u.st = 'bloudi';
      u.spd = 1.3;
      u.home = F.rooms
        .filter(q => (byt ? q.flat === R0.flat && q.type !== 'koupelna' : q === R0))
        .flatMap(q => q.cells.filter(p => F.lvl.free(...p)));
    }
  }
}
/** Zvedne se od toho, co dělal. */
export function vstan(u: Unit) {
  if (!u.cin) return;
  if (u.cin === 'spi' || u.cin === 'sit') {
    u.px = u.x + 0.5;
    u.pz = u.z + 0.5;
  }
  if (u.par) u.par.par = undefined;
  u.par = u.cin = undefined;
  u.dy = 0;
  u.place();
  u.play('idle');
}
const LEKL = ['Kdo je tam?!', 'Co?! Kdo?!', 'Kde hoří?', 'Lekl{|a} jsem se tě!'],
  ROZESPALY = ['Víš, kolik je hodin?', 'Zrovna se mi něco zdálo.', 'To nepočká do rána?', 'Spal{|a} jsem. Po týdnu.'];
/** Probudí spícího. Kdo tě tu nezná, nebude mít radost. */
export function vzbud(G: Game, u: Unit) {
  if (u.cin !== 'spi') return;
  vstan(u);
  u.face(G.me.x, G.me.z);
  u.zjev = 4;
  if (u.side !== 'npc') return;
  G.ui.float(u.head, veta(R.pick(LEKL), !!u.npc!.f), '#ffd9a0', true);
  const c = u.npc!.c;
  if (c) c.vz = clamp(c.vz - 6, -100, 100);
  u.npc!.line = veta(R.pick(ROZESPALY), !!u.npc!.f);
}
/** Několikrát za vteřinu: všimne si hráče, vrátí se k práci, vystřídá se v řeči, nebo se vzbudí. */
export function zij(G: Game, u: Unit) {
  if (u.path.length) return;
  const d = u.dist(G.me);
  if (u.cin === 'spi') {
    // raněného nikdo nebudí
    if (u.stune) return;
    const hluk = !G.me.moving || d > 7 ? 0 : (G.me.run ? 0.16 : 0.035) * Math.max(0.2, 1 - S.dov.tic / 110);
    if (hluk && R.ch(hluk)) vzbud(G, u);
    return;
  }
  if (u.cin === 'sit') return;
  const vsiml = u.vis && d < 4;
  if (vsiml !== u.vsiml) {
    u.vsiml = vsiml;
    u.klidne();
  }
  if (vsiml) return u.face(G.me.x, G.me.z);
  u.tr = u.cinR;
  // dva se baví: chvíli mluví jeden, chvíli druhý
  if (u.par && u.t < 0) {
    const mluvi = u.cin === 'talk';
    u.cin = mluvi ? 'idle' : 'talk';
    u.par.cin = mluvi ? 'talk' : 'idle';
    u.klidne();
    if (!u.par.vsiml && !u.par.path.length) u.par.klidne();
    u.t = R.f(2.5, 6);
    u.par.t = u.t + 1;
  }
}

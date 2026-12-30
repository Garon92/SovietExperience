// Domov přerůstá mapu: domy, které si hráč postavil, a nová čtvrť za poslední ulicí. Staví se až do hotového města;
// co v něm už stojí, zůstává a drží si svoje číslo. Tady není nic ze hry, jen zem, domy a místo mezi nimi.
import { Stavitel, Q4 } from './stavitel';
import { dropProp } from './estate';
import type { Estate } from './estate';
import type { BK, Bld } from './panelak';
import { PROPS, PropKind, propBox } from './props';
import { DOMY } from './domy';
import { STAV } from './stavebnice';
import { Splat } from './ground';
import { Level } from './level';
import type { P2 } from './level';
import { pridej } from './pridane';
import { rng } from '../core/rng';
import { UKLID, STROMY } from '../data/vyroba';
/** Dům, který hráč staví nebo postavil. `ted` = kolik pater už stojí. */
export interface StavbaD {
  k: BK;
  x: number;
  z: number;
  d: 0 | 1;
  n: number;
  p: number;
  ted: number;
  seed: number;
  /** parcela už je sklizená: hráčovy věci kolem domu zůstanou, uhne jen to, co by stálo ve zdi */ cisto?: boolean;
}
/** O kolik metrů město povyroste s jednou čtvrtí a jak velká mapa se ještě plynule kreslí. */
export const NOVA = 78,
  STROP = 76000,
  /** Moskva je velká už bez hráče */ STROP_M = 118000;
/** Stavitel nad hotovým městem. */
function nad(E: Estate, seed: number): Stavitel {
  const m = Object.create(Stavitel.prototype) as Stavitel,
    K = STAV[E.kraj || 'stred'] || STAV.stred;
  return Object.assign(m, {
    seed,
    w: E.w,
    h: E.h,
    biome: E.biome,
    kraj: E.kraj || 'stred',
    ruin: 0,
    vel: E.vel || 2,
    E,
    sp: E.splat,
    lvl: E.lvl,
    r: rng(seed),
    res: [],
    cislo: Math.max(0, ...E.blds.map(b => b.no)) + 2,
    hladina: new Set<number>(),
    mel: new Set<number>(),
    kvota: Infinity,
    fronta: null,
    lampy: K.lampa
  });
}
const pudorys = (b: Bld): Q4 => [b.x, b.z, b.x + (b.dir ? b.D : b.L), b.z + (b.dir ? b.L : b.D)];
/** Rozměr domu na zemi. Chalupy jsou dvojí a počítá se s tou delší. */
export const rozmer = (k: BK, d: 0 | 1, n: number): P2 => {
  const D = DOMY[k],
    L = k === 'chalupa' ? 11 : D.L * (D.byty ? n : 1);
  return d ? [D.D, L] : [L, D.D];
};
/** Pozemek i s kouskem místa kolem: před dveřmi tři metry, jinde jeden. */
const pozemek = (x: number, z: number, w: number, h: number, d: 0 | 1): Q4 => [x - 1, z - 1, x + w + (d ? 4 : 1), z + h + (d ? 1 : 4)];
const kryje = (a: Q4, b: Q4) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const boxP = (p: Estate['props'][0]): Q4 => {
  const q = propBox(p);
  return [q.x, q.z, q.x + q.w, q.z + q.h];
};
/** Dá se to kvůli stavbě odvézt? Stromy, lavičky a harampádí ano, dárky, velké stavby a místa lidí ne. */
const ustoupi = (p: Estate['props'][0]) => !p.dar && !p.hl && !p.txt && (STROMY.has(p.k) || p.k in UKLID || !PROPS[p.k].solid);
// ——— pozemky ———
export interface Parcela {
  x: number;
  z: number;
  d: 0 | 1;
  w: number;
  h: number;
  /** kolik věcí odtud zmizí */ pryc: number;
  /** a kolik hráčových z ulice se rozebere */ moje?: number;
}
/** Volné pozemky pro dům, od nejlepšího: blízko domova, dveřmi k ulici. `plno` = kde mu překáží něco ze dvora. */
export function parcely(E: Estate, k: BK, n: number, o: { od: P2; plno?: Q4[]; max?: number; dal?: number }): Parcela[] {
  const { w: W, h: H } = E,
    tvrde = new Int32Array((W + 1) * (H + 1)),
    mekke = new Int32Array((W + 1) * (H + 1)),
    pis = (A: Int32Array, q: Q4, v = 1) => {
      for (let z = Math.max(0, Math.floor(q[1])); z < Math.min(H, q[3]); z++)
        for (let x = Math.max(0, Math.floor(q[0])); x < Math.min(W, q[2]); x++) A[(z + 1) * (W + 1) + x + 1] = v;
    },
    okraj = (q: Q4, m: number): Q4 => [q[0] - m, q[1] - m, q[2] + m, q[3] + m];
  for (const q of E.roads) pis(tvrde, okraj(q, 2));
  for (const q of E.voda || []) pis(tvrde, okraj(q, 2));
  for (const q of E.koleje || []) pis(tvrde, okraj([Math.min(q[0], q[2]), Math.min(q[1], q[3]), Math.max(q[0], q[2]), Math.max(q[1], q[3])], 3));
  for (const [x, z, r] of E.kratery || []) pis(tvrde, okraj([x, z, x, z], r * 1.3));
  for (const q of E.heaps) pis(tvrde, [q.x - 2, q.z - 2, q.x + 5, q.z + 5]);
  for (const q of E.spots) pis(tvrde, [q.x - 1, q.z - 1, q.x + 2, q.z + 2]);
  for (const b of E.blds) pis(tvrde, okraj(pudorys(b), 2));
  for (const e of E.entries)
    pis(tvrde, e.side === 'W' ? [e.out[0], e.out[1] - 2, e.out[0] + 6, e.out[1] + 3] : [e.out[0] - 2, e.out[1], e.out[0] + 3, e.out[1] + 6]);
  for (const q of o.plno || []) pis(tvrde, okraj(q, 1));
  if (E.start) pis(tvrde, okraj([E.start[0], E.start[1], E.start[0] + 1, E.start[1] + 1], 5));
  // hráčův záhon nebo dlažba cestě nepřekáží, stavbě ano
  for (const p of E.props) if (!p.off && (PROPS[p.k].solid || p.ul)) pis(ustoupi(p) ? mekke : tvrde, boxP(p));
  // co je obsazené a nic tam nestojí, to je zeď, mez nebo kus terénu: tam se nestaví
  const vec = new Uint8Array(W * H);
  for (const p of E.props) {
    const q = boxP(p);
    for (let z = Math.max(0, q[1]); z < Math.min(H, q[3]); z++) for (let x = Math.max(0, q[0]); x < Math.min(W, q[2]); x++) vec[z * W + x] = 1;
  }
  for (let i = 0; i < W * H; i++) if (E.lvl.solid[i] && !vec[i]) tvrde[(Math.floor(i / W) + 1) * (W + 1) + (i % W) + 1] = 1;
  for (const A of [tvrde, mekke])
    for (let z = 1; z <= H; z++)
      for (let x = 1; x <= W; x++) A[z * (W + 1) + x] += A[(z - 1) * (W + 1) + x] + A[z * (W + 1) + x - 1] - A[(z - 1) * (W + 1) + x - 1];
  const soucet = (A: Int32Array, q: Q4) => A[q[3] * (W + 1) + q[2]] - A[q[1] * (W + 1) + q[2]] - A[q[3] * (W + 1) + q[0]] + A[q[1] * (W + 1) + q[0]],
    K: (Parcela & { q: number })[] = [];
  for (const d of [0, 1] as const) {
    const [w, h] = rozmer(k, d, n);
    for (let z = 4; z + h < H - 6; z += 2)
      for (let x = 4; x + w < W - 6; x += 2) {
        const q = pozemek(x, z, w, h, d);
        if (soucet(tvrde, q)) continue;
        const dx = d ? x + w + 1 : x + w / 2,
          dz = d ? z + h / 2 : z + h + 1,
          dal = Math.hypot(dx - o.od[0], dz - o.od[1]);
        if (o.dal && dal > o.dal) continue;
        let ulice = 30;
        for (const r of E.roads) {
          const a = Math.max(r[0] - dx, 0, dx - r[2]),
            b = Math.max(r[1] - dz, 0, dz - r[3]);
          ulice = Math.min(ulice, Math.hypot(a, b) - ((d ? r[0] > x + w && !b : r[1] > z + h && !a) ? 8 : 0));
        }
        const rada = E.blds.some(b => b.dir === d && (d ? Math.abs(b.x + b.D - x - w) < 2 : Math.abs(b.z + b.D - z - h) < 2)),
          pryc = soucet(mekke, q);
        K.push({ x, z, d, w, h, pryc, q: dal * 0.55 + ulice * 0.9 + pryc * 0.35 - (rada ? 9 : 0) });
      }
  }
  K.sort((a, b) => a.q - b.q);
  const L: Parcela[] = [],
    odkud: P2 = [Math.floor(o.od[0]), Math.floor(o.od[1])],
    pred = E.lvl.dosah(...odkud),
    vchody = E.entries.filter(e => pred[E.lvl.i(...e.out)]);
  let zkousek = 0;
  for (const p of K) {
    if (L.length >= (o.max || 8) || zkousek > 40) break;
    const q = pozemek(p.x, p.z, p.w, p.h, p.d);
    if (L.some(b => kryje(okrajP(q, 2), pozemek(b.x, b.z, b.w, b.h, b.d)))) continue;
    zkousek++;
    if (projde(E, p, odkud, vchody))
      L.push({
        x: p.x,
        z: p.z,
        d: p.d,
        w: p.w,
        h: p.h,
        pryc: E.props.filter(v => !v.off && !v.ul && PROPS[v.k].solid && kryje(boxP(v), q)).length,
        moje: E.props.filter(v => !v.off && v.ul && kryje(boxP(v), q)).length
      });
  }
  return L;
}
const okrajP = (q: Q4, m: number): Q4 => [q[0] - m, q[1] - m, q[2] + m, q[3] + m];
/** Zůstane se kudy dostat ke všem dveřím, i k těm novým? */
function projde(E: Estate, p: Parcela, od: P2, vchody: Estate['entries']): boolean {
  const L = E.lvl,
    S = L.solid.slice(),
    q = pozemek(p.x, p.z, p.w, p.h, p.d);
  for (const v of E.props) {
    if (v.off || !PROPS[v.k].solid) continue;
    const b = boxP(v);
    if (kryje(b, q)) for (let z = b[1]; z < b[3]; z++) for (let x = b[0]; x < b[2]; x++) if (L.in(x, z)) L.solid[L.i(x, z)] = 0;
  }
  for (let z = p.z; z < p.z + p.h; z++) for (let x = p.x; x < p.x + p.w; x++) L.solid[L.i(x, z)] = 1;
  const D = L.dosah(...od),
    dv: P2 = p.d ? [p.x + p.w + 1, p.z + (p.h >> 1)] : [p.x + (p.w >> 1), p.z + p.h + 1],
    ok = !!D[L.i(...dv)] && vchody.every(e => D[L.i(...e.out)]);
  L.solid.set(S);
  return ok;
}
// ——— domy ———
/** Postaví do města hráčovy domy. Rozestavěný roste každý den o patro a dokud není hotový, nedá se do něj vejít. */
export function pristav(E: Estate, L: StavbaD[]) {
  for (const s of L) {
    const [w, h] = rozmer(s.k, s.d, s.n),
      q = pozemek(s.x, s.z, w, h, s.d);
    E.props.forEach((p, i) => !p.off && !p.dar && kryje(boxP(p), s.cisto && p.ul ? [s.x, s.z, s.x + w, s.z + h] : q) && dropProp(E, i));
    const m = nad(E, s.seed),
      id = E.blds.length,
      b = m.dum(s.k, s.x, s.z, s.d, { n: s.n, p: s.p, ruin: 0, pod: 0, mosaic: s.n > 1 });
    if (!b) {
      // město se od té doby změnilo a dům se nevejde: aspoň jeho číslo zůstane obsazené
      E.blds.push({ ...E.blds[0], id, x: s.x, z: s.z, floors: 0, tpl: [], top: [] });
      continue;
    }
    b.pod = b.podV = undefined;
    if (s.ted < s.p) {
      b.floors = s.ted;
      E.entries = E.entries.filter(e => e.b !== id);
    }
  }
}
/** Ruch kolem rozestavěného domu: cedule, panely, lešení a jeřáb. Volá se, až když stojí všechno ostatní. */
export function stavenisteU(E: Estate, L: StavbaD[], prvniId: number, volne: (k: string, x: number, z: number, max: number) => P2 | null) {
  L.forEach((s, i) => {
    if (s.ted >= s.p) return;
    const b = E.blds[prvniId + i];
    if (!b?.tpl.length) return;
    const [x0, z0, x1, z1] = pudorys(b),
      r = rng(s.seed ^ 0x33),
      dej = (k: string, x: number, z: number, ry = 0, on = false) => {
        const p = volne(k, x, z, 12);
        if (p) pridej(E, k, p[0], p[1], ry, { on, sta: true });
      };
    E.splat.rect(x0 - 3, z0 - 2, x1 + 4, z1 + 5, 1, 215, 2);
    if (!s.ted) {
      // jen základy: v jámě stojí maringotka a leží první panely
      const dal = (k: string, x: number, z: number, on = false) => {
        const D = PROPS[k as PropKind];
        if (x - D.w / 2 < x0 || x + D.w / 2 > x1 || z - D.d / 2 < z0 || z + D.d / 2 > z1) return;
        pridej(E, k, Math.round(x - D.w / 2) + D.w / 2, Math.round(z - D.d / 2) + D.d / 2, 0, { on, sta: true });
      };
      dal('staveniste', (x0 + x1) / 2 - (x1 - x0 > 14 ? 3 : 0), (z0 + z1) / 2, true);
      if (x1 - x0 > 14) dal('panely_hromada', x1 - 4, z0 + 4);
      if (x1 - x0 > 14) dal('panely_hromada', x1 - 4, z1 - 3);
    } else if (s.ted > 1 || s.p < 3) {
      const [w] = [s.d ? z1 - z0 : x1 - x0];
      for (let a = 3; a < w - 2; a += 6)
        if (r.ch(0.75))
          if (s.d) dej('leseni', x1 + 0.5, z0 + a, Math.PI / 2);
          else dej('leseni', x0 + a, z1 + 0.5, 0);
    }
    if (s.p > 2) dej('jerab_vez', s.d ? x0 - 5 : x1 + 5, s.d ? z0 - 4 : z0 + 2, 0, true);
    dej('panely_hromada', s.d ? x1 + 5 : x0 + 4, s.d ? z1 - 3 : z1 + 5);
    dej('tabule_dum', s.d ? x1 + 5 : (x0 + x1) / 2, s.d ? (z0 + z1) / 2 : z1 + 6, s.d ? Math.PI / 2 : 0);
  });
}
// ——— nová čtvrť ———
/** Na kterou stranu může město růst: kam z něj vede silnice a kde není voda. */
export function kamRoste(E: Estate): 'V' | 'J' {
  const hrana = (s: 'V' | 'J') => (s === 'V' ? E.h : E.w),
    voda = (s: 'V' | 'J') =>
      (E.voda || []).reduce((a, q) => a + (s === 'V' ? (q[2] >= E.w - 1 ? q[3] - q[1] : 0) : q[3] >= E.h - 1 ? q[2] - q[0] : 0), 0) / hrana(s),
    cesta = (s: 'V' | 'J') => E.roads.some(r => (s === 'V' ? r[2] >= E.w - 1 : r[3] >= E.h - 1)),
    // za trať se město nerado stěhuje: domy by ji zakryly
    trat = (s: 'V' | 'J') => (E.trat && E.trat.svisle === (s === 'V') ? 1.5 : 0),
    q = (s: 'V' | 'J') => (cesta(s) ? 2 : 0) - voda(s) * 5 - trat(s) - Math.max(0, (s === 'V' ? E.w : E.h) - 300) * 0.02;
  return q('V') >= q('J') ? 'V' : 'J';
}
/** Vejde se na mapu ještě jedna čtvrť? `navic` = kolik jich už stojí, ale v postaveném městě ještě nejsou. */
export function jdeRust(E: Estate, navic = 0): boolean {
  let q = E;
  for (let i = 0; i <= navic; i++) {
    const V = kamRoste(q) === 'V',
      { w, h } = q,
      // co končilo na kraji, pokračuje s městem dál
      dal = <T extends ArrayLike<number>>(L: T[] | undefined) =>
        (L || []).map(r => [r[0], r[1], V && r[2] >= w - 1 ? r[2] + NOVA : r[2], !V && r[3] >= h - 1 ? r[3] + NOVA : r[3]]);
    q = { ...q, w: V ? w + NOVA : w, h: V ? h : h + NOVA, voda: dal(q.voda) as Estate['voda'], roads: dal(q.roads) as Estate['roads'] };
    if (q.w * q.h > (E.kraj === 'moskva' ? STROP_M : STROP)) return false;
  }
  return true;
}
/** Větší zem i mřížka: co v městě bylo, zůstane na svých místech a nové pole je prázdné. */
export function zvetsi(E: Estate, W: number, H: number): Level {
  const { w: W0, h: H0 } = E,
    q = E.splat.s,
    sp = new Splat(W, H, q),
    L0 = E.lvl,
    L = new Level('ulice', 0, 0, W, H, L0.y);
  for (let z = 0; z < H0 * q; z++) sp.d.set(E.splat.d.subarray(z * W0 * q * 4, (z + 1) * W0 * q * 4), z * W * q * 4);
  for (let z = 0; z < H0; z++) for (const k of ['solid', 'low'] as const) L[k].set(L0[k].subarray(z * W0, (z + 1) * W0), z * W);
  // hrany dlaždic: zábradlí mostů
  for (let z = 0; z < H0; z++) for (const k of ['wn', 'ww'] as const) L[k].set(L0[k].subarray(z * W0, (z + 1) * W0), z * W);
  L.boxes = L0.boxes;
  L.doors = L0.doors;
  L.id = L0.id;
  Object.assign(E, { w: W, h: H, splat: sp, lvl: L });
  return L;
}
/** Zvětší mapu a zaplní ji prázdnými ulicemi: lampy, stromky, hřiště a zastávka. Domy si do ní hráč postaví sám. */
export function rozsir(E: Estate, i: number, jm: string) {
  const s = kamRoste(E),
    W0 = E.w,
    H0 = E.h,
    W = s === 'V' ? W0 + NOVA : W0,
    H = s === 'V' ? H0 : H0 + NOVA,
    L = zvetsi(E, W, H);
  const m = nad(E, (E.seed ^ (0x7a11 + i * 977)) >>> 0),
    r = m.r,
    K = STAV[m.kraj] || STAV.stred,
    V = s === 'V';
  // voda a koleje, které končily na kraji, pokračují dál
  for (const v of (E.voda || []).slice()) {
    if (V ? v[2] < W0 - 1 : v[3] < H0 - 1) continue;
    m.voda(V ? W0 - 1 : v[0], V ? v[1] : H0 - 1, V ? W : v[2], V ? v[3] : H, !!E.led);
    E.voda!.pop();
    if (V) v[2] = W;
    else v[3] = H;
  }
  if (E.led) for (const j of m.hladina) L.solid[j] = L.low[j] = 0;
  for (const v of (E.koleje || []).slice()) {
    if ((V ? Math.max(v[0], v[2]) : Math.max(v[1], v[3])) < (V ? W0 : H0) - 1 || (V ? Math.abs(v[3] - v[1]) : Math.abs(v[2] - v[0])) > 1) continue;
    m.kolej(V ? W0 : v[0], V ? v[1] : H0, V ? W : v[2], V ? v[3] : H);
    E.koleje!.pop();
    if (V) v[v[2] > v[0] ? 2 : 0] = W;
    else v[v[3] > v[1] ? 3 : 1] = H;
  }
  // hlavní trať vede podél kraje dál a nová čtvrť se od ní drží stejně daleko jako ty staré
  const T = E.trat && E.trat.svisle !== V ? E.trat : null;
  if (T) {
    T.a[1] = V ? W : H;
    if (V) m.drzi(W0, T.od - 3, W, H);
    else m.drzi(T.od - 3, H0, W, H);
  }
  // hlavní ulice pokračuje; kde žádná nekončila na kraji, protáhne se ta nejbližší
  const kraj = E.roads
      .filter(v => (V ? v[3] - v[1] < v[2] - v[0] : v[2] - v[0] < v[3] - v[1]))
      .sort((a, b) => (V ? b[2] - a[2] : b[3] - a[3]) || (V ? b[3] - b[1] - a[3] + a[1] : b[2] - b[0] - a[2] + a[0]))[0],
    pul = V ? H0 / 2 : W0 / 2,
    a0 = kraj ? kraj[V ? 1 : 0] : pul - 3,
    a1 = kraj ? kraj[V ? 3 : 2] : pul + 3,
    odkud = kraj ? Math.min(kraj[V ? 2 : 3], (V ? W0 : H0) - 1) - 1 : (V ? W0 : H0) - 4,
    pred = E.roads.length;
  if (V) m.silnice(odkud, a0, W, a1);
  else m.silnice(a0, odkud, a1, H);
  const kon = T ? Math.floor(T.od) - 4 : 0,
    Q = { x0: V ? W0 + 2 : 4, z0: V ? 4 : H0 + 2, x1: T && !V ? kon : W - 3, z1: T && V ? kon : H - 3 },
    ulicky: number[] = [];
  if (V) {
    const st = (a0 + a1) / 2;
    for (let z = st - 38; z > 25; z -= 38) ulicky.push(Math.round(z));
    for (let z = st + 38; z < (T ? kon - 6 : H - 9); z += 38) ulicky.push(Math.round(z));
    if (ulicky.length) m.silnice(W0 + 9, Math.min(st, ...ulicky) - 2, W0 + 14, Math.max(st, ...ulicky) + 3);
    for (const z of ulicky) m.silnice(W0 + 9, z - 2, W - 5, z + 3);
    if (Math.min(...ulicky, a0) > 0) ulicky.push(Math.round(st));
  } else {
    for (const z of [H0 + 30, H0 + 68]) {
      m.silnice(7, z - 2, W - 7, z + 3);
      ulicky.push(z);
    }
  }
  m.ctvrt(Q, 'nova', jm);
  // chodník lemují lampy, které svítí od prvního dne, a mladé stromky
  for (const z of ulicky) {
    const x0 = V ? W0 + 18 : 10,
      x1 = W - 8,
      sir = E.roads.slice(pred).find(v => v[1] <= z && v[3] >= z && v[2] - v[0] > v[3] - v[1]),
      dol = (sir ? sir[3] : z + 3) + 2;
    for (let x = x0, j = 0; x < x1; x += 13, j++) {
      m.vec(m.lampy, x, dol, Math.PI, { on: true });
      if (j % 2) m.vec('lavicka', x + 5, dol + 1, Math.PI);
      m.vec(r.w(Object.fromEntries(K.strom)) as string, x + 8 + r.f(-1, 1), dol + 3 + r.f(0, 2), 0, { s: r.f(0.5, 0.75) });
    }
  }
  const z0 = ulicky[0] ?? (V ? H / 2 : H0 + 30),
    cx = V ? W0 + NOVA * 0.62 : a1 + 26,
    cz = z0 + 13;
  for (const [k, dx, dz] of [
    ['houpacka', -6, 0],
    ['kolotoc', 0, 1],
    ['piskoviste', 6, 0],
    ['lavicka', -2, 5],
    ['lavicka', 4, 5]
  ] as [string, number, number][])
    m.vec(k, cx + dx, cz + dz);
  m.misto(cx + 1, cz + 7, 'hriste');
  // na hlavní ulici zastavuje tramvaj
  if (V) {
    m.vec('zastavka', W0 + NOVA * 0.45, a0 - 2.4, 0, { on: true });
    m.tramvaj(W0 + NOVA * 0.5, a0 + 1.6, W0 + 2, W, false, { on: true });
  } else {
    m.vec('zastavka', a0 - 2.4, H0 + NOVA * 0.62, Math.PI / 2, { on: true });
    m.tramvaj(a0 + 1.6, H0 + NOVA * 0.66, H0 + 2, H, true, { on: true });
  }
  m.kolem(K.strom, V ? W0 + 4 : W / 2, V ? H / 2 : H0 + 4, V ? 5 : W / 2 - 4, Math.round((V ? H : W) / 14), { R2: V ? H / 2 - 4 : 5 });
  // obrubníky jen podél nových ulic
  const vse = E.roads;
  E.roads = vse.slice(pred);
  m.obrubniky();
  E.roads = vse;
}

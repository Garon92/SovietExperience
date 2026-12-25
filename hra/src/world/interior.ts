// Patro domu: místnosti z půdorysu, zdi, dveře, nábytek. Data (Level) i modely. Místnost = 2 modely (podlaha+nábytek, zadní zdi).
import { zvonek } from '../data/jmena';
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat, WMat } from '../render/materials';
import { rng, Rng, hash, lerp } from '../core/rng';
import { Bld, FH } from './panelak';
import { RT, Tpl, runs, hasWindow } from './plan';
import { paprsky, svitDoMistnosti, denniTik, type Okno } from './paprsky';
import { Box, Level, P2, Door, E_WALL, E_SHUT, E_OPEN, E_WIN, E_LOCK } from './level';
import { addProp, PROPS, PropKind, LIGHTS } from './props';
import { entU } from './estate';
import { hloubka, jeByty, jeDum, patro } from './domy';
import { kusSkaly, podlaha, POVRCH, stena, TAPETY } from './povrchy';
import { DOPLNKY, PO, ZARIZENI } from './zarizeni';
import type { Lamp } from '../render/engine';
export interface Room {
  id: number;
  ch: string;
  type: RT;
  flat: number;
  cells: P2[];
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  seen: boolean;
}
export type Theme = 'rodina' | 'duchodci' | 'opilec' | 'inzenyr' | 'myslivec' | 'doktor' | 'ucitel' | 'smelinar' | 'hudebnik' | 'prazdny' | 'zaklad';
export interface Flat {
  n: number;
  no: number;
  theme: Theme;
  name: string;
  brick: boolean;
  lock: number;
  /** byl zazděný a hráč ho otevřel */ odzdeno?: boolean;
  /** měl být zazděný, jenže hráče sem někdo poslal */ ceka?: boolean;
}
export interface Put {
  k: PropKind;
  x: number;
  z: number;
  ry: number;
  seed: number;
  on?: boolean;
  broken?: boolean;
  room: number;
  box?: string;
}
export interface Seat {
  x: number;
  z: number;
  ry: number;
  room: number;
  tv: boolean;
  /** dlaždice, které sedačka zabírá */ m: [x: number, z: number, w: number, h: number];
}
const TH: Theme[] = [
  'rodina',
  'rodina',
  'duchodci',
  'duchodci',
  'opilec',
  'inzenyr',
  'myslivec',
  'doktor',
  'ucitel',
  'smelinar',
  'hudebnik',
  'prazdny'
];
const PAPER: [string, string, string][] = [
  ['#8f7a54', '#84704b', '#6d5434'],
  ['#75805f', '#6a7555', '#8f8a5a'],
  ['#8a5f50', '#7f5447', '#a98a62'],
  ['#66768a', '#5c6b7e', '#8d95a0'],
  ['#947f68', '#897460', '#6b4f42'],
  ['#7d6a78', '#72606d', '#a58c8c'],
  ['#a08a58', '#957f50', '#7a4a34']
];
const Q = (g: GB, x0: number, y0: number, x1: number, y1: number, z: number, c: string, sh?: [number, number, number, number], j = 0.06) =>
  g.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, { j }, sh);
/** Číslo bytu: běží průběžně od prvního vchodu, jako v opravdovém paneláku. `sec` a `f` od nuly, `n` je 1 nebo 2. */
export const flatNo = (floors: number, sec: number, f: number, n: number) => sec * floors * 2 + f * 2 + n;
/** Barva okna, za kterým běží televize. */
export const MODRA = 0x7db8ff;
/** Hoří, jen když tu někdo je a přikládá. */
const OHNE = new Set<string>(['kamna', 'kamna_plech', 'pec_ruska', 'kotel_kuchyn', 'ohniste_jurta']);
/** Visí na zdi: skříň ani jiná vysoká věc před ně nesmí. */
const NASTENNE = new Set<string>(['kober_zed', 'radiotocka']);
const ODSTUP: Record<string, number> = {};
/** Omítka sahá 6 cm do místnosti. O kolik kus popotáhnout, aby jeho záda (koberec, zrcadlo, police) nezmizela v ní. */
function odZdi(k: PropKind) {
  if (k in ODSTUP) return ODSTUP[k];
  const g = new GB(1);
  addProp(g, k, 1, {});
  let z = 9;
  for (let i = 2; i < g.pos.length; i += 3) z = Math.min(z, g.pos[i]);
  return (ODSTUP[k] = Math.max(0, Math.min(0.08, 0.066 - PROPS[k].d / 2 - z)));
}
/** Svíčky a to, co svítí samo od sebe. */
const SAMO = new Set<string>(['svicny', 'oltar', 'ikonostas', 'mihrab', 'zila_ruda']);
/** Místnosti, kde hoří svíčky. */
const SVICE = new Set<string>(['oltar', 'krypta', 'poklad', 'mihrab']);
export class Floor {
  lvl: Level;
  rooms: Room[] = [];
  flats: Flat[] = [];
  map: Int16Array;
  puts: Put[] = [];
  seats: Seat[] = [];
  lamps: (Lamp & { room: number })[] = [];
  up?: { at: P2; tiles: P2[] };
  down?: { at: P2; tiles: P2[] };
  exit?: P2[];
  root = new THREE.Group();
  private mr: WMat[] = [];
  private mw: WMat[] = [];
  private leaf = new Map<Door, { o: THREE.Object3D; a: number }>();
  private keep = new Set<number>();
  cur = -1;
  y: number;
  r: Rng;
  U: number;
  t: Tpl;
  side: 0 | 1;
  private geo: { g: GB; w: GB }[] = [];
  /** druhá generace: nové vnitřky a podzemí */ nova: boolean;
  /** dvojice místností bez zdi */ private volne = new Set<string>();
  /** dlaždice, nad kterými něco visí na zdi */ private visi = new Set<number>();
  private zpet = false;
  private okna: Okno[] = [];
  private pr: ReturnType<typeof paprsky>[] = [];
  constructor(
    public b: Bld,
    public sec: number,
    public f: number,
    seed: number,
    public o: {
      fixed?: Record<number, Put[]>;
      own?: Set<number>;
      gone?: Record<string, 1 | 2>;
      kraj?: string;
      /** město svítí, proud jde do každé zásuvky */ proud?: boolean;
      /** čím svítí okno bytu: teplá = lidé, MODRA = televize, nic = tma */ svetlo?: (flat: number) => number | undefined;
      /** hoří hráčova kamna? */ topi?: boolean;
    } = {}
  ) {
    const r = (this.r = rng(hash([seed, b.id, sec, f].join('/')))),
      t = (this.t = b.styl ? patro(b, sec, f) : b.tpl[sec]),
      tw = t.rows[0].length,
      D = f < 0 ? t.rows.length : b.D,
      U = (this.U = f < 0 ? 0 : b.tpl.slice(0, sec).reduce((a, q) => a + q.rows[0].length, 0)),
      dir = (this.side = f < 0 ? 0 : b.dir);
    this.nova = !!b.styl;
    for (const v of t.volne || []) this.volne.add(v).add(v[1] + v[0]);
    const flats = b.styl ? jeByty(b) && f >= 0 : !b.name && b.kind !== 'kotelna';
    this.y = f > 0 ? f * FH + (b.y0 || 0) : 0.07 + (f === 0 ? b.y0 || 0 : 0);
    const L = (this.lvl = dir ? new Level('patro', b.x, b.z + b.L - U - tw, D, tw, this.y) : new Level('patro', b.x + U, b.z, tw, D, this.y));
    L.id = [b.id, sec, f].join('/');
    const W = L.w,
      H = L.h;
    this.map = new Int16Array(W * H).fill(-1);
    const at = (x: number, z: number) => {
      if (!L.in(x, z)) return '';
      const X = x - L.ox,
        Z = z - L.oz;
      return dir ? t.rows[X][tw - 1 - Z] : t.rows[Z][X];
    };
    for (let z = L.oz; z < L.oz + H; z++)
      for (let x = L.ox; x < L.ox + W; x++) {
        if (this.map[L.i(x, z)] >= 0) continue;
        const ch = at(x, z),
          R: Room = {
            id: this.rooms.length,
            ch,
            type: t.map[ch],
            flat: ch === '0' ? 0 : !flats ? 1 : ch === ch.toUpperCase() ? 1 : 2,
            cells: [],
            x0: 1e9,
            z0: 1e9,
            x1: -1,
            z1: -1,
            seen: false
          },
          st: P2[] = [[x, z]];
        this.map[L.i(x, z)] = R.id;
        while (st.length) {
          const [a, c] = st.pop()!;
          R.cells.push([a, c]);
          R.x0 = Math.min(R.x0, a);
          R.z0 = Math.min(R.z0, c);
          R.x1 = Math.max(R.x1, a + 1);
          R.z1 = Math.max(R.z1, c + 1);
          for (const [p, q] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ])
            if (at(a + p, c + q) === ch && this.map[L.i(a + p, c + q)] < 0) {
              this.map[L.i(a + p, c + q)] = R.id;
              st.push([a + p, c + q]);
            }
        }
        this.rooms.push(R);
      }
    // zdi a okna
    for (let z = L.oz; z < L.oz + H; z++)
      for (let x = L.ox; x < L.ox + W; x++) {
        const c = at(x, z),
          n = at(x, z - 1),
          w = at(x - 1, z);
        if (c !== n && !this.volne.has(c + n)) L.setEdge(x, z, 'N', E_WALL);
        if (c !== w && !this.volne.has(c + w)) L.setEdge(x, z, 'W', E_WALL);
        if (t.map[c] === 'skala') L.solid[L.i(x, z)] = 1;
      }
    // zdi, které hráč probořil
    for (const k of Object.keys(o.gone || {})) {
      const q = k.split('|');
      if (q[0] === 'zed' && q[1] === L.id) L.setEdge(+q[2], +q[3], q[4] as 'N' | 'W', 0);
    }
    const front = f === 0 ? entU(t) : 0;
    if (f === 0) {
      const us = [Math.floor(front) - 1, Math.floor(front)];
      this.exit = us.map(u => (dir ? ([L.ox + W - 1, L.oz + tw - 1 - u] as P2) : ([L.ox + u, L.oz + H - 1] as P2)));
      this.exit.forEach(p => this.keep.add(L.i(...p)));
    }
    // dveře
    const pairs: [string, string][] = flats ? [] : t.doors.filter(d => d[1] !== '!').map(d => [d[0], d[1]]);
    if (flats) {
      const has = (c: string) => this.rooms.some(q => q.ch === c);
      for (const c of 'LBDKT') if (has(c)) pairs.push(['H', c]);
      if (has('q')) pairs.push(['q', 'r'], ['q', 'z'], ['0', 'q']);
      if (has('h')) {
        for (const c of 'lbdkt') if (has(c)) pairs.push(['h', c]);
        pairs.push(['0', 'h']);
      }
      pairs.push(['0', 'H']);
    }
    this.planSchodu();
    const sch = new Set(this.nova ? [this.up, this.down].flatMap(q => (q ? q.tiles.map(p => L.i(...p)) : [])) : []);
    for (const [a, c] of pairs) {
      const cand: { x: number; z: number; side: 'N' | 'W'; s: number }[] = [];
      for (let z = L.oz; z < L.oz + H; z++)
        for (let x = L.ox; x < L.ox + W; x++)
          for (const s of ['N', 'W'] as const) {
            const p = at(x, z),
              q = s === 'N' ? at(x, z - 1) : at(x - 1, z);
            if (!(p === a && q === c) && !(p === c && q === a)) continue;
            if (sch.size && (sch.has(L.i(x, z)) || sch.has(s === 'N' ? L.i(x, z - 1) : L.i(x - 1, z)))) continue;
            let ends = 0;
            for (const e of [-1, 1]) {
              const p2 = s === 'N' ? at(x + e, z) : at(x, z + e),
                q2 = s === 'N' ? at(x + e, z - 1) : at(x - 1, z + e);
              if (p2 !== p) ends++;
              if (q2 !== q) ends++;
            }
            cand.push({ x, z, side: s, s: r() + (ends ? 0 : 0.6) });
          }
      if (!cand.length) continue;
      const e = cand.sort((p, q) => q.s - p.s)[0],
        ra = this.map[L.i(e.x, e.z)],
        rb = this.map[L.i(e.side === 'N' ? e.x : e.x - 1, e.side === 'N' ? e.z - 1 : e.z)],
        byt = flats && a === '0',
        d: Door = {
          id: L.id + ':' + L.doors.length,
          x: e.x,
          z: e.z,
          side: e.side,
          kind: byt ? 'byt' : 'vnitrni',
          flat: c === '0' || a === '0' ? (c === 'H' ? 1 : 2) : this.rooms[ra].flat,
          a: ra,
          b: rb,
          open: false,
          lock: 0
        };
      L.doors.push(d);
      this.keep.add(L.i(e.x, e.z));
      this.keep.add(L.i(e.side === 'N' ? e.x : e.x - 1, e.side === 'N' ? e.z - 1 : e.z));
    }
    for (const n of [1, 2])
      if (this.rooms.some(q => q.flat === n)) {
        const own = o.own?.has(n),
          th = own ? 'zaklad' : flats || (this.nova && jeDum(b)) ? r.pick(TH) : 'prazdny',
          zed = !own && flats && f > 0 && r.ch(0.16),
          ceka = zed && !!o.gone?.['byt|' + [b.id, sec, f, n].join('/')],
          brick = zed && !ceka;
        this.flats.push({
          n,
          no: flatNo(b.floors, sec, f, n),
          theme: th,
          name: zvonek(o.kraj || '', r()),
          brick,
          ceka,
          lock: own ? 0 : (r.w({ 0: 34, 1: 34, 2: 22, 3: 10 }) as any) * 1
        });
      }
    for (const d of L.doors) {
      const fl = this.flats.find(q => q.n === d.flat);
      if (d.kind === 'byt' && fl) {
        d.lock = fl.lock;
        d.brick = fl.brick && !o.gone?.['cihly|' + d.id];
        if (d.brick !== fl.brick) {
          fl.brick = false;
          fl.odzdeno = true;
          d.lock = fl.lock = 0;
        }
        d.no = fl.no;
        if (o.own?.has(d.flat)) d.open = false;
      } else if (d.kind === 'vnitrni') d.open = flats ? r.ch(0.45) : r.ch(0.3);
      L.setEdge(d.x, d.z, d.side, d.brick ? E_WALL : d.open ? E_OPEN : d.kind === 'byt' && !o.own?.has(d.flat) ? E_LOCK : E_SHUT);
    }
    // okna: zadní a boční vnější zdi podle úseků místností
    const mark = (R: { a: number; b: number; type: RT }, put: (i: number) => void) => {
      if (!hasWindow(R.type)) return;
      const w = R.b - R.a,
        n = w >= 6 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const c = R.a + (w * (k + 0.5)) / n;
        put(Math.floor(c - 0.5));
        if (w >= 4) put(Math.floor(c + 0.5));
      }
    };
    if (f >= 0)
      for (const q of runs(t, 'B'))
        mark(q, i => {
          const [x, z] = dir ? [L.ox, L.oz + tw - 1 - i] : [L.ox + i, L.oz];
          L.setEdge(x, z, dir ? 'W' : 'N', E_WIN);
        });
    if (f >= 0 && dir === 0 && sec === 0) for (const q of runs(t, 'L')) mark(q, i => L.setEdge(L.ox, L.oz + i, 'W', E_WIN));
    if (f >= 0 && dir === 1 && sec === b.tpl.length - 1) for (const q of runs(t, 'R')) mark(q, i => L.setEdge(L.ox + i, L.oz, 'N', E_WIN));
    this.rooms.forEach(() => this.geo.push({ g: new GB(r.int(1, 1e9)), w: new GB(r.int(1, 1e9)) }));
    this.stairs();
    this.furnish();
    if (o.gone) this.strip(o.gone);
    if (f >= 0 && o.svetlo) for (const n of [1, 2]) if (!o.own?.has(n)) this.zaOknem(n, o.svetlo(n));
    this.zavriKouty();
    this.usad();
    this.build();
  }
  /** Najde místa, kam se přes nábytek nedá dojít od žádných dveří ani od schodů. */
  private zavriKouty() {
    const L = this.lvl,
      D = new Uint8Array(L.w * L.h),
      Q = [...this.keep].filter(i => !L.solid[i]);
    L.kout = undefined;
    Q.forEach(i => (D[i] = 1));
    while (Q.length) {
      const c = Q.pop()!,
        x = (c % L.w) + L.ox,
        z = Math.floor(c / L.w) + L.oz;
      for (const [a, e] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        if (!L.in(x + a, z + e)) continue;
        const n = L.i(x + a, z + e);
        if (D[n] || !L.step(x, z, a, e, 2)) continue;
        D[n] = 1;
        Q.push(n);
      }
    }
    const K = D.map((d, i) => (!d && !L.solid[i] && this.map[i] >= 0 ? 1 : 0));
    if (K.includes(1)) L.kout = K;
  }
  room(x: number, z: number): Room | undefined {
    return this.lvl.in(x, z) ? this.rooms[this.map[this.lvl.i(x, z)]] : undefined;
  }
  flat(n: number) {
    return this.flats.find(f => f.n === n);
  }
  /** Kudy vedou schody. V nových budovách stoupají dozadu, když je schodiště za chodbou (zpet). */
  private planSchodu() {
    const R = this.rooms.find(q => q.type === 'schody');
    if (!R) return;
    const L = this.lvl,
      s = this.side,
      len = Math.min(3, (s ? R.x1 - R.x0 : R.z1 - R.z0) - 2),
      zpet = this.nova && (s ? R.x1 < L.ox + L.w : R.z1 < L.oz + L.h),
      mk = (hi: boolean) => {
        const tiles: P2[] = [];
        for (let i = 0; i < len; i++)
          tiles.push(s ? [zpet ? R.x0 + i : R.x1 - 1 - i, hi ? R.z0 : R.z1 - 1] : [hi ? R.x1 - 1 : R.x0, zpet ? R.z0 + i : R.z1 - 1 - i]);
        const e = tiles[len - 1],
          k = zpet ? 1 : -1,
          at: P2 = s ? [e[0] + k, e[1]] : [e[0], e[1] + k];
        return { at, tiles };
      };
    this.zpet = zpet;
    if (this.f < this.b.floors - 1) this.up = mk(true);
    if (this.f > 0 || (this.nova && -this.f < hloubka(this.b))) this.down = mk(false);
  }
  private stairs() {
    const L = this.lvl;
    for (const q of [this.up, this.down])
      if (q) {
        q.tiles.forEach(p => (L.solid[L.i(...p)] = 1));
        this.keep.add(L.i(...q.at));
      }
  }
  /** Zkusí postavit věc zády ke zdi. Vrací umístění nebo null. */
  place(
    R: Room,
    k: PropKind,
    o: { walls?: string; seed?: number; mid?: boolean; r?: Rng; on?: boolean; broken?: boolean; force?: boolean } = {}
  ): Put | null {
    const L = this.lvl,
      d = PROPS[k];
    if (!d) return null;
    const r = o.r || this.r,
      map = this.map,
      id = R.id,
      solid = d.solid,
      C: { x: number; z: number; ry: number; w: number; h: number; s: number }[] = [];
    for (const s of o.walls || 'NWSE') {
      const sw = s === 'W' || s === 'E',
        w = sw ? d.d : d.w,
        h = sw ? d.w : d.d,
        ry = s === 'N' ? 0 : s === 'W' ? Math.PI / 2 : s === 'S' ? Math.PI : -Math.PI / 2;
      for (const [x, z] of R.cells) {
        let ok = true,
          wall = 0,
          need = 0,
          corner = 0;
        for (let j = 0; j < h && ok; j++)
          for (let i = 0; i < w && ok; i++) {
            const X = x + i,
              Z = z + j;
            if (!L.in(X, Z)) {
              ok = false;
              break;
            }
            const q = L.i(X, Z);
            if (map[q] !== id || (solid && (L.solid[q] || this.keep.has(q))) || this.prekazi(k, q)) ok = false;
            else {
              const e =
                s === 'N' && j === 0
                  ? L.edge(X, Z, 0, -1)
                  : s === 'S' && j === h - 1
                    ? L.edge(X, Z, 0, 1)
                    : s === 'W' && i === 0
                      ? L.edge(X, Z, -1, 0)
                      : s === 'E' && i === w - 1
                        ? L.edge(X, Z, 1, 0)
                        : -1;
              if (e >= 0) {
                need++;
                if (e === E_WALL || (e === E_WIN && d.h < 1.1)) wall++;
              }
              if (L.edge(X, Z, -1, 0) === E_WALL && L.edge(X, Z, 0, -1) === E_WALL) corner = 0.3;
            }
          }
        if (!ok || (!o.mid && wall < need) || (o.mid && wall > 0)) continue;
        C.push({ x, z, ry, w, h, s: r() + corner + (s === 'N' || s === 'W' ? 0.25 : 0) });
      }
    }
    C.sort((a, b) => b.s - a.s);
    for (const c of C.slice(0, 14)) {
      const T: number[] = [];
      for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) T.push(L.i(c.x + i, c.z + j));
      if (d.solid) {
        T.forEach(i => (L.solid[i] = 1));
        if (!this.conn(R, (d as any).box ? [{ x: c.x, z: c.z, w: c.w, d: c.h }] : [])) {
          T.forEach(i => (L.solid[i] = 0));
          continue;
        }
        T.forEach(i => (L.low[i] = d.h < 1.3 ? 1 : 0));
      }
      const p: Put = { k, x: c.x + c.w / 2, z: c.z + c.h / 2, ry: c.ry, seed: o.seed ?? r.int(1, 1e9), on: o.on, broken: o.broken, room: R.id };
      this.add(p, c.x, c.z, c.w, c.h);
      return p;
    }
    return null;
  }
  /** Věc na přesné místo (levý horní roh). sila = nehlídat průchodnost. */
  polozka(R: Room, k: string, x: number, z: number, ry: number, o: PO = {}, sila = false): Put | null {
    const L = this.lvl,
      d = PROPS[k as PropKind];
    if (!d) return null;
    const sw = Math.abs(Math.round(Math.sin(ry))) === 1,
      w = sw ? d.d : d.w,
      h = sw ? d.w : d.d,
      T: number[] = [];
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const X = x + i,
          Z = z + j;
        if (!L.in(X, Z)) return null;
        const q = L.i(X, Z);
        if (this.map[q] !== R.id || (d.solid && (L.solid[q] || this.keep.has(q))) || this.prekazi(k, q)) return null;
        T.push(q);
      }
    if (d.solid) {
      T.forEach(i => (L.solid[i] = 1));
      if (!sila && !this.conn(R, (d as any).box ? [{ x, z, w, d: h }] : [])) {
        T.forEach(i => (L.solid[i] = 0));
        return null;
      }
      T.forEach(i => (L.low[i] = d.h < 1.3 ? 1 : 0));
    }
    const p: Put = { k: k as PropKind, x: x + w / 2, z: z + h / 2, ry, seed: this.r.int(1, 1e9), on: o.on, broken: o.broken, room: R.id };
    this.add(p, x, z, w, h);
    return p;
  }
  /** Zařízení místnosti v nových budovách. */
  private zarid(R: Room): boolean {
    const f = ZARIZENI[R.type] || (jeByty(this.b) || jeDum(this.b) ? undefined : DOPLNKY[R.type]);
    if (!f) return false;
    const r = this.r,
      sv = r.ch(this.f < 0 ? 0.7 : 0.45),
      P = (k: string, o: PO = {}) => this.place(R, k as PropKind, o as any),
      N = (k: string, n: number, o: PO = {}) => {
        let c = 0;
        for (let i = 0; i < n; i++) if (P(k, o)) c++;
        return c;
      };
    f({
      F: this,
      R,
      r,
      sv,
      P,
      N,
      M: (k, sx, sz, o = {}) => {
        const d = PROPS[k as PropKind];
        if (!d) return 0;
        const ry = o.ry ?? 0,
          sw = Math.abs(Math.round(Math.sin(ry))) === 1,
          w = sw ? d.d : d.w,
          h = sw ? d.w : d.d,
          ok = o.okraj ?? 1;
        let c = 0;
        for (let z = R.z0 + ok; z + h <= R.z1 - Math.min(ok, 1) && c < (o.n ?? 99); z += Math.max(sz, h))
          for (let x = R.x0 + ok; x + w <= R.x1 - Math.min(ok, 1) && c < (o.n ?? 99); x += Math.max(sx, w))
            if (r.ch(o.sance ?? 1) && this.polozka(R, k, x, z, ry, { on: o.on, broken: o.broken ?? r.ch(this.b.ruin * 0.35) })) c++;
        return c;
      },
      m: (p, f) => {
        if (r.ch(p)) f();
      }
    });
    if (r.ch(this.b.ruin * 0.5)) P('sut');
    // světlo pod stropem
    const z = POVRCH[R.type]?.z;
    if (z && r.ch(z[3]) && (SVICE.has(R.type) || this.ziva(R)))
      this.lamps.push({ x: (R.x0 + R.x1) / 2, y: this.y + 2.3, z: (R.z0 + R.z1) / 2, color: z[0], int: z[1], dist: z[2], flicker: z[4], room: R.id });
    return true;
  }
  /** Jde do místnosti proud? Pod zemí jede nouzový zdroj, jinde buď svítí celé město, nebo tu záhadně běží televize. */
  private ziva(R: Room): boolean {
    if (this.f < 0 || !this.o.svetlo || this.o.proud) return true;
    return (R.flat ? this.o.svetlo(R.flat) : (this.o.svetlo(1) ?? this.o.svetlo(2))) === MODRA;
  }
  /** Uvnitř je to, co je vidět oknem: v tmavém bytě nehraje televize a v prázdném domě nikdo netopí. */
  private podleOkna(p: Put) {
    const R = this.rooms[p.room],
      w = this.o.svetlo && this.f >= 0 ? this.o.svetlo(R.flat || 1) : undefined,
      moje = this.o.own?.has(R.flat);
    if (p.k === 'kamna') p.on = moje ? this.o.topi !== false : this.f < 0 || !this.o.svetlo || (w !== undefined && w !== MODRA);
    else if (moje || this.f < 0 || !this.o.svetlo) return;
    else if (p.k === 'televize') p.on = w === MODRA || (!!p.on && !!this.o.proud);
    else if (OHNE.has(p.k)) p.on = !!p.on && w !== undefined && w !== MODRA;
    else if (p.on && !SAMO.has(p.k)) p.on = this.ziva(R);
  }
  /** Vezme věc zpátky, ať se dá zkusit jiné místo. */
  private zrus(p: Put) {
    const L = this.lvl,
      d = PROPS[p.k],
      sw = Math.abs(Math.round(Math.sin(p.ry))) === 1,
      w = sw ? d.d : d.w,
      h = sw ? d.w : d.d,
      x = Math.round(p.x - w / 2),
      z = Math.round(p.z - h / 2);
    if (d.solid) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) L.solid[L.i(x + i, z + j)] = L.low[L.i(x + i, z + j)] = 0;
    this.puts = this.puts.filter(q => q !== p);
    L.boxes = L.boxes.filter(b => b.id !== `${L.id}:${p.k}${x},${z}`);
  }
  /** Koberec na zdi a skříň před ním na jedno místo nepatří. */
  private prekazi(k: string, i: number) {
    const L = this.lvl,
      d = PROPS[k as PropKind];
    return NASTENNE.has(k) ? this.visi.has(i) || !!(L.solid[i] && !L.low[i]) : d.solid && d.h >= 1.3 && this.visi.has(i);
  }
  private add(p: Put, x: number, z: number, w: number, h: number) {
    this.podleOkna(p);
    this.puts.push(p);
    if (NASTENNE.has(p.k)) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.visi.add(this.lvl.i(x + i, z + j));
    const d = PROPS[p.k] as any;
    if (d.box)
      this.lvl.boxes.push({
        id: this.lvl.id + ':' + p.k + x + ',' + z,
        kind: p.k,
        cs: d.cs,
        x,
        z,
        w,
        d: h,
        tbl: d.box,
        seed: p.seed,
        room: p.room,
        h: d.h,
        ry: p.ry
      });
    const l = LIGHTS[p.k];
    if (l && p.on)
      this.lamps.push({
        x: p.x + Math.sin(p.ry) * (l.z || 0) + Math.cos(p.ry) * (l.x || 0),
        y: this.y + l.y,
        z: p.z + Math.cos(p.ry) * (l.z || 0) - Math.sin(p.ry) * (l.x || 0),
        color: l.color,
        int: l.int,
        dist: l.dist,
        flicker: l.flicker,
        room: p.room
      });
    if (p.k === 'kreslo' || p.k === 'pohovka')
      this.seats.push({ x: Math.floor(p.x), z: Math.floor(p.z), ry: p.ry, room: p.room, tv: false, m: [x, z, w, h] });
  }
  /** Kam se sedne: na tu část sedačky, od které se dá odejít. Kde to nejde, protože je zastavěná, nesedí nikdo. */
  private usad() {
    const L = this.lvl;
    this.seats = this.seats.filter(s => {
      const [x0, z0, w, h] = s.m,
        T: P2[] = [];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) T.push([x0 + i, z0 + j]);
      const t = T.sort((a, b) => Math.hypot(a[0] - s.x, a[1] - s.z) - Math.hypot(b[0] - s.x, b[1] - s.z)).find(([x, z]) =>
        (
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ] as P2[]
        ).some(([a, e]) => L.step(x, z, a, e, 2) && L.dosah(x + a, z + e, 2).reduce((n, q) => n + q, 0) > 7)
      );
      if (t) [s.x, s.z] = t;
      return !!t;
    });
  }
  private vid?: Int32Array;
  private vidT = 0;
  /** Místnost musí zůstat průchozí: dveřní dlaždice spojené a ke každé schránce se dá dojít. */
  private conn(R: Room, extra: { x: number; z: number; w: number; d: number }[] = []) {
    const L = this.lvl,
      map = this.map,
      W = L.w,
      H = L.h,
      k: number[] = [];
    let first = -1,
      free = 0;
    for (const [x, z] of R.cells) {
      const i = L.i(x, z);
      if (this.keep.has(i)) k.push(i);
      if (!L.solid[i]) {
        free++;
        if (first < 0) first = i;
      }
    }
    if (!free) return false;
    const seen = (this.vid ||= new Int32Array(W * H)),
      t = ++this.vidT,
      s = k.length ? k[0] : first,
      st = [s];
    let n = 1;
    seen[s] = t;
    const jdi = (i: number) => {
      if (map[i] === R.id && !L.solid[i] && seen[i] !== t) {
        seen[i] = t;
        n++;
        st.push(i);
      }
    };
    while (st.length) {
      const i = st.pop()!,
        x = i % W;
      if (x < W - 1) jdi(i + 1);
      if (x > 0) jdi(i - 1);
      if (i + W < W * H) jdi(i + W);
      if (i >= W) jdi(i - W);
    }
    for (const i of k) if (seen[i] !== t) return false;
    if (n < free - 1) return false;
    const touch = (b: { x: number; z: number; w: number; d: number }) => {
      for (let j = 0; j < b.d; j++)
        for (let i = 0; i < b.w; i++)
          for (const [p, q] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ]) {
            const X = b.x + i + p,
              Z = b.z + j + q;
            if (L.in(X, Z) && seen[L.i(X, Z)] === t) return true;
          }
      return false;
    };
    return [...L.boxes.filter(b => b.room === R.id), ...extra].every(touch);
  }
  /** Půdorys patra ve světě: x0, z0, x1, z1. */
  pudorys(): [number, number, number, number] {
    const C = this.rooms.flatMap(r => r.cells),
      X = C.map(c => c[0]),
      Z = C.map(c => c[1]);
    return [Math.min(...X), Math.min(...Z), Math.max(...X) + 1, Math.max(...Z) + 1];
  }
  /** V bytě, kde někdo žije, se svítí: když tam žádná lampa není, visí aspoň žárovka pod stropem. */
  rozsvit(flat: number, color = 0xffb870) {
    const R = this.rooms.filter(r => r.flat === flat);
    if (!R.length || this.lamps.some(l => this.rooms[l.room].flat === flat)) return;
    const o = R.find(r => r.type === 'obyvak') || R.sort((a, b) => b.cells.length - a.cells.length)[0];
    this.lamps.push({ x: (o.x0 + o.x1) / 2, y: this.y + 2.3, z: (o.z0 + o.z1) / 2, color, int: 15, dist: 9, flicker: 0.06, room: o.id });
  }
  /** Lampa u toho, kdo tu je. */
  rozsvitPokoj(R: Room, color = 0xffb870) {
    if (this.lamps.some(l => l.room === R.id)) return;
    this.lamps.push({ x: (R.x0 + R.x1) / 2, y: this.y + 2.3, z: (R.z0 + R.z1) / 2, color, int: 12, dist: 8, flicker: 0.12, room: R.id });
  }
  /** Okno svítí, tak za ním musí být čím: v modrém bytě televize, jinde aspoň žárovka. */
  private zaOknem(flat: number, w?: number) {
    if (w === undefined) return;
    const byt = this.flat(flat);
    if (w === MODRA && byt && !byt.brick && !this.puts.some(p => p.k === 'televize' && this.rooms[p.room].flat === flat)) {
      // vlastní náhoda, ať se zbytek patra nezmění
      const r = this.r,
        R = this.rooms
          .filter(q => q.flat === flat && !['koupelna', 'predsin', 'skala'].includes(q.type))
          .sort((a, b) => b.cells.length - a.cells.length)[0];
      this.r = rng(hash(this.lvl.id + 'telka' + flat));
      if (R && this.place(R, 'televize', { on: true })) for (const s of this.seats) if (s.room === R.id) s.tv = true;
      this.r = r;
    }
    this.rozsvit(flat, w === MODRA ? 0x8fc7ff : undefined);
  }
  /** Nábytek, který nic neschovává: stůl, televize, suť. Má číslo jako skříň, takže jde rozebrat stejně. */
  nabytek(): Box[] {
    return this.puts
      .filter(p => !(PROPS[p.k] as any).box)
      .map(p => {
        const d = PROPS[p.k],
          sw = Math.abs(Math.round(Math.sin(p.ry))) === 1,
          w = sw ? d.d : d.w,
          h = sw ? d.w : d.d,
          x = Math.round(p.x - w / 2),
          z = Math.round(p.z - h / 2);
        return {
          id: this.lvl.id + ':' + p.k + x + ',' + z,
          kind: p.k,
          cs: d.cs,
          x,
          z,
          w,
          d: h,
          tbl: '',
          seed: p.seed,
          room: p.room,
          h: d.h,
          ry: p.ry
        };
      });
  }
  /** Vyhodí rozebraný nábytek (až po rozmístění, ať zbytek zůstane na svém místě). */
  private strip(gone: Record<string, 1 | 2>) {
    const L = this.lvl;
    for (const b of [...L.boxes, ...this.nabytek()].filter(b => gone[b.id])) {
      for (let j = 0; j < b.d; j++)
        for (let i = 0; i < b.w; i++) {
          L.solid[L.i(b.x + i, b.z + j)] = 0;
          L.low[L.i(b.x + i, b.z + j)] = 0;
        }
      const cx = b.x + b.w / 2,
        cz = b.z + b.d / 2;
      this.puts = this.puts.filter(p => !(p.k === b.kind && Math.abs(p.x - cx) < 0.1 && Math.abs(p.z - cz) < 0.1));
      this.seats = this.seats.filter(s => Math.abs(s.x + 0.5 - cx) > 1 || Math.abs(s.z + 0.5 - cz) > 1);
      if (LIGHTS[b.kind]) this.lamps = this.lamps.filter(l => l.room !== b.room || Math.hypot(l.x - cx, l.z - cz) > 0.9);
    }
    L.boxes = L.boxes.filter(b => !gone[b.id]);
  }
  private furnish() {
    const r0 = this.r;
    let r = this.r;
    const P = (R: Room, k: PropKind, o: any = {}) => this.place(R, k, o),
      maybe = (p: number, f: () => void) => {
        if (r.ch(p)) f();
      },
      ruin = this.b.ruin;
    for (const R of this.rooms) {
      const fx = this.o.fixed?.[R.flat];
      if (fx) {
        for (const p of fx.filter(q => this.room(Math.floor(q.x), Math.floor(q.z))?.id === R.id)) {
          const d = PROPS[p.k],
            sw = Math.abs(Math.round(Math.sin(p.ry))) === 1,
            w = sw ? d.d : d.w,
            h = sw ? d.w : d.d,
            x = Math.round(p.x - w / 2),
            z = Math.round(p.z - h / 2);
          if (d.solid)
            for (let j = 0; j < h; j++)
              for (let i = 0; i < w; i++)
                if (this.lvl.in(x + i, z + j)) {
                  this.lvl.solid[this.lvl.i(x + i, z + j)] = 1;
                  this.lvl.low[this.lvl.i(x + i, z + j)] = d.h < 1.3 ? 1 : 0;
                }
          this.add({ ...p, room: R.id }, x, z, w, h);
        }
        continue;
      }
      const F = this.flat(R.flat),
        th = F?.theme,
        n = R.cells.length,
        on = r.ch(0.5);
      if (F?.brick) continue;
      // dodatečně otevřený byt má vlastní náhodu, ať se zbytek patra nezmění
      this.r = r = F?.odzdeno || F?.ceka ? rng(hash(this.lvl.id + 'cihly' + R.id)) : r0;
      if (F?.odzdeno && (R.type === 'obyvak' || R.type === 'garsonka')) P(R, 'trezor');
      if (R.type === 'skala') continue;
      if (this.nova && this.zarid(R)) continue;
      if (th === 'prazdny' && !this.b.name && !this.nova) {
        maybe(0.7, () => P(R, 'sut'));
        maybe(0.5, () => P(R, 'krabice'));
        maybe(0.35, () => P(R, r.pick(['kufr', 'zidle', 'bedna', 'kreslo'] as PropKind[])));
        if (R.type === 'koupelna') {
          P(R, 'vana');
          P(R, 'zachod');
        }
        if (R.type === 'kuchyn') P(R, 'linka', { broken: true });
        continue;
      }
      switch (R.type) {
        case 'obyvak': {
          maybe(0.75, () => P(R, 'stenka', { walls: 'NW' }));
          const tv = r.ch(0.85) ? P(R, 'televize', { on, walls: 'NWE' }) : null;
          const s = P(R, 'pohovka'),
            k = r.ch(0.7) ? P(R, 'kreslo') : null;
          if (tv) for (const q of this.seats) if (q.room === R.id) q.tv = true;
          void s;
          void k;
          maybe(0.7, () => P(R, 'kober_zem', { mid: true }));
          if (n > 20)
            maybe(0.6, () => {
              if (P(R, 'stul', { mid: true })) P(R, 'zidle', { mid: true });
            });
          maybe(0.45, () => P(R, 'kober_zed', { walls: 'NW' }));
          maybe(0.4, () => P(R, 'lampa'));
          maybe(0.4, () => P(R, 'kvetina'));
          if (th === 'hudebnik') P(R, 'piano');
          if (th === 'ucitel' || th === 'inzenyr') P(R, 'knihovna', { walls: 'NW' });
          maybe(0.3, () => P(R, 'knihovna', { walls: 'NW' }));
          if (th === 'smelinar') {
            P(R, 'krabice');
            P(R, 'krabice');
            maybe(0.5, () => P(R, 'trezor'));
          }
          if (th === 'opilec') P(R, 'krabice');
          break;
        }
        case 'loznice': {
          P(R, 'postel');
          if (n > 14) maybe(0.6, () => P(R, 'postel'));
          P(R, 'skrin', { walls: 'NW' }) || P(R, 'skrin');
          maybe(0.5, () => P(R, 'kober_zed', { walls: 'NW' }));
          maybe(0.4, () => P(R, 'siciak'));
          maybe(0.4, () => P(R, 'kufr'));
          if (th === 'myslivec') P(R, 'trezor');
          maybe(0.3, () => P(R, 'lampa'));
          break;
        }
        case 'detsky': {
          P(R, r.ch(0.5) ? 'postylka' : 'postel');
          maybe(0.6, () => P(R, 'postel'));
          P(R, 'krabice');
          maybe(0.6, () => P(R, 'skrin', { walls: 'NW' }));
          maybe(0.5, () => P(R, 'kober_zem', { mid: true }));
          maybe(0.3, () => P(R, 'knihovna', { walls: 'NW' }));
          break;
        }
        case 'kuchyn': {
          // stůl se židlí se hledá na víc pokusů, v malé kuchyni se vejde jen někdy
          for (let t = 0; t < 8; t++) {
            const K = [
              P(R, 'linka', { walls: 'NW' }) || P(R, 'linka'),
              P(R, 'sporak', { walls: 'NWE' }) || P(R, 'sporak'),
              P(R, 'lednice', { walls: 'NWE' }) || P(R, 'lednice'),
              P(R, 'kuch_stul'),
              P(R, 'zidle')
            ];
            if (t === 7 || K.every(Boolean)) {
              if (K[3] && K[4]) maybe(0.5, () => P(R, 'zidle'));
              break;
            }
            for (const p of K) if (p) this.zrus(p);
          }
          maybe(0.6, () => P(R, 'radiotocka', { walls: 'NW' }));
          break;
        }
        case 'koupelna': {
          // vana, záchod i umyvadlo: když se nevejdou, zkusí se jiné rozestavení
          for (let t = 0; t < 12; t++) {
            const L = (t < 11 ? ['vana', 'zachod', 'umyvadlo'] : ['zachod', 'umyvadlo', 'vana']).map(k =>
              P(R, k as PropKind, t < 4 && k !== 'zachod' ? { walls: 'NWE' } : {})
            );
            if (t === 11 || L.every(Boolean)) break;
            for (const p of L) if (p) this.zrus(p);
          }
          if (n > 7) maybe(0.6, () => P(R, 'pracka'));
          break;
        }
        case 'predsin': {
          P(R, 'botnik', { walls: 'NW' });
          maybe(0.35, () => P(R, 'krabice'));
          if (n > 12) maybe(0.4, () => P(R, 'skrin', { walls: 'NW' }));
          break;
        }
        case 'garsonka': {
          P(R, 'pohovka');
          P(R, 'televize', { on, walls: 'NWE' });
          for (const q of this.seats) if (q.room === R.id) q.tv = true;
          P(R, 'skrin', { walls: 'NW' });
          P(R, 'kuch_stul');
          P(R, 'zidle');
          maybe(0.6, () => P(R, 'lednice', { walls: 'NW' }));
          maybe(0.5, () => P(R, 'kober_zem', { mid: true }));
          break;
        }
        case 'schody':
          if (this.f === 0) {
            P(R, 'radiator', { walls: 'NW' });
            maybe(0.4, () => P(R, 'krabice'));
          } else maybe(0.25, () => P(R, r.pick(['kvetina', 'krabice', 'kufr'] as PropKind[])));
          break;
        case 'trida': {
          for (let i = 0; i < 6; i++) P(R, 'kuch_stul', { mid: true });
          for (let i = 0; i < 4; i++) P(R, 'zidle', { mid: true });
          P(R, 'skrin', { walls: 'NW' });
          P(R, 'knihovna', { walls: 'NW' });
          maybe(0.4, () => P(R, 'piano'));
          break;
        }
        case 'jidelna': {
          for (let i = 0; i < 4; i++) P(R, 'stul', { mid: true });
          for (let i = 0; i < 3; i++) P(R, 'zidle', { mid: true });
          P(R, 'linka', { walls: 'NW' });
          P(R, 'lednice', { walls: 'NW' });
          P(R, 'sporak', { walls: 'NW' });
          break;
        }
        case 'obchod': {
          for (let i = 0; i < 5; i++) P(R, 'regal', { mid: i > 1, walls: 'NW' });
          for (let i = 0; i < 3; i++) P(R, 'stul', { mid: true });
          P(R, 'lednice', { walls: 'NW' });
          for (let i = 0; i < 3; i++) P(R, 'krabice');
          P(R, 'sut');
          break;
        }
        case 'sklad': {
          for (let i = 0; i < 4; i++) P(R, 'regal', { walls: 'NWE' });
          for (let i = 0; i < 3; i++) P(R, r.pick(['bedna', 'krabice'] as PropKind[]));
          break;
        }
        case 'kancelar': {
          P(R, 'stul', { mid: true });
          P(R, 'zidle', { mid: true });
          P(R, 'skrin', { walls: 'NW' });
          P(R, 'knihovna', { walls: 'NW' });
          P(R, 'trezor');
          break;
        }
        case 'ordinace': {
          P(R, 'lekar', { walls: 'NW' }) || P(R, 'lekar');
          P(R, 'kuch_stul');
          P(R, 'skrin', { walls: 'NW' });
          maybe(0.5, () => P(R, 'zidle'));
          break;
        }
        case 'cekarna': {
          for (let i = 0; i < 5; i++) P(R, 'zidle');
          P(R, 'kvetina');
          break;
        }
        case 'kotle': {
          P(R, 'generator');
          for (let i = 0; i < 3; i++) P(R, 'kamna', { walls: 'NW' });
          P(R, 'ponk');
          for (let i = 0; i < 3; i++) P(R, 'bedna');
          P(R, 'sut');
          break;
        }
        case 'foyer': {
          P(R, 'stul');
          for (let i = 0; i < 3; i++) P(R, 'kreslo');
          P(R, 'kvetina');
          P(R, 'krabice');
          break;
        }
        case 'sal': {
          for (let i = 0; i < 14; i++) P(R, 'zidle', { mid: true });
          P(R, 'sut', { mid: true });
          P(R, 'piano');
          break;
        }
        case 'satna': {
          for (let i = 0; i < 3; i++) P(R, 'skrin', { walls: 'NW' });
          P(R, 'botnik');
          break;
        }
        case 'chodba': {
          for (let i = 0; i < 2; i++) P(R, 'zidle');
          P(R, 'kvetina');
          maybe(0.5, () => P(R, 'nastenka', { walls: 'N' }));
          break;
        }
      }
      maybe(ruin * 0.55, () => P(R, 'sut'));
    }
    this.r = r0;
  }
  private build() {
    const L = this.lvl,
      y = this.y,
      r = this.r,
      g0 = (id: number) => this.geo[id];
    for (const R of this.rooms) {
      const { g } = g0(R.id),
        pal = PAPER[hash(L.id + R.flat + R.type) % PAPER.length];
      g.t(0, y, 0);
      for (const [x, z] of R.cells) {
        const hole = this.down?.tiles.some(p => p[0] === x && p[1] === z);
        if (hole) continue;
        const T = R.type,
          pv = this.nova ? POVRCH[T] : undefined;
        if (T === 'skala') continue;
        if (pv) {
          podlaha(g, pv.p, x, z, r);
          continue;
        }
        if (T === 'koupelna' || T === 'ordinace') {
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++)
              g.quad(
                [x + i / 3, 0, z + (j + 1) / 3],
                [x + (i + 1) / 3, 0, z + (j + 1) / 3],
                [x + (i + 1) / 3, 0, z + j / 3],
                [x + i / 3, 0, z + j / 3],
                (i + j + x + z) & 1 ? '#8d8f88' : '#6f7672',
                { j: 0.1 }
              );
        } else if (T === 'kuchyn' || T === 'jidelna' || T === 'obchod') {
          for (let i = 0; i < 2; i++)
            for (let j = 0; j < 2; j++)
              g.quad(
                [x + i / 2, 0, z + (j + 1) / 2],
                [x + (i + 1) / 2, 0, z + (j + 1) / 2],
                [x + (i + 1) / 2, 0, z + j / 2],
                [x + i / 2, 0, z + j / 2],
                (i + j) & 1 ? '#8a7a5a' : '#6b4f38',
                { j: 0.09 }
              );
        } else if (T === 'schody' || T === 'kotle' || T === 'sklad' || T === 'chodba' || T === 'sklep') {
          for (let i = 0; i < 2; i++)
            for (let j = 0; j < 2; j++)
              g.quad(
                [x + i / 2, 0, z + (j + 1) / 2],
                [x + (i + 1) / 2, 0, z + (j + 1) / 2],
                [x + (i + 1) / 2, 0, z + j / 2],
                [x + i / 2, 0, z + j / 2],
                T === 'chodba' ? ((i + j) & 1 ? '#7d7a6c' : '#5f6458') : '#6e6b62',
                { j: 0.07 }
              );
        } else
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 2; j++) {
              const a = i / 4,
                c = ((i & 1 ? 0.5 : 0) + j) / 2,
                z0 = z + Math.min(1, c),
                z1 = z + Math.min(1, c + 0.5);
              if (z1 > z0)
                g.quad(
                  [x + a, 0, z1],
                  [x + a + 0.25, 0, z1],
                  [x + a + 0.25, 0, z0],
                  [x + a, 0, z0],
                  r.pick(['#7a5a38', '#70512f', '#84633f', '#694a2b']),
                  { j: 0.09 }
                );
              if (i & 1)
                g.quad(
                  [x + a, 0, z + 0.5],
                  [x + a + 0.25, 0, z + 0.5],
                  [x + a + 0.25, 0, z],
                  [x + a, 0, z],
                  r.pick(['#7a5a38', '#70512f', '#84633f']),
                  { j: 0.09 }
                );
            }
      }
      void pal;
    }
    for (const p of this.puts) {
      // co visí na zdi, zmizí i s ní, když se místnost ukáže jen jako obrys
      const zed = NASTENNE.has(p.k),
        g = g0(p.room)[zed ? 'w' : 'g'],
        r0 = g.r;
      g.r = rng(p.seed);
      g.at(
        p.x,
        zed ? y : 0,
        p.z,
        g => {
          g.t(0, 0, odZdi(p.k));
          addProp(g, p.k, p.seed, { on: p.on, broken: p.broken });
        },
        p.ry
      );
      if (zed) g.r = r0;
    }
    // zadní zdi místností (severní a západní hrany) + vnější jižní a východní zdi
    const out = new GB(3),
      door = '#5a3d26';
    const wall = (g: GB, R: Room | undefined, x: number, z: number, s: 'N' | 'W', e: number, outer: boolean) => {
      g.push().t(s === 'N' ? x : x, y, s === 'N' ? z : z + 1);
      if (s === 'W') g.ry(Math.PI / 2);
      const T = R?.type,
        th = outer ? 0.26 : 0.12,
        zf = 0.06,
        zb = zf - th,
        tap = (this.b.styl && TAPETY[this.b.styl]) || PAPER,
        pal = tap[hash(L.id + (R?.flat || 0) + (T || '')) % tap.length],
        pv = this.nova && T ? POVRCH[T] : undefined,
        H = 2.62;
      const face = (a: number, b: number, y0: number, y1: number) => {
        if (b <= a || y1 <= y0) return;
        const band = (p: number, q: number, f: (i: number, u0: number, u1: number, yy0: number, yy1: number) => void, st: number) => {
          const Y0 = Math.max(p, y0),
            Y1 = Math.min(q, y1);
          if (Y1 <= Y0) return;
          const n = Math.max(1, Math.round((b - a) / st));
          for (let i = 0; i < n; i++) f(i, a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, Y0, Y1);
        };
        if (!R) {
          band(0, 9, (i, u, v, p, q) => Q(g, u, p, v, q, zf, '#7f7b70', [0.85, 0.85, 1, 1]), 1);
          return;
        }
        if (pv && pv.s !== 'tapeta') {
          stena(Q, g, pv.s, pv.c, a, b, y0, y1, zf, r);
          return;
        }
        if (T === 'koupelna' || T === 'ordinace') {
          for (let k = 0; k < 5; k++)
            band(
              k * 0.32,
              (k + 1) * 0.32 - 0.012,
              (i, u, v, p, q) => Q(g, u + 0.006, p, v - 0.006, q, zf, (i + k) % 7 === 3 ? '#6f8f9a' : '#9aa09a', undefined, 0.09),
              0.32
            );
          band(1.6, 9, (i, u, v, p, q) => Q(g, u, p, v, q, zf, '#8b8a7e'), 0.5);
        } else if (
          T === 'kuchyn' ||
          T === 'schody' ||
          T === 'chodba' ||
          T === 'jidelna' ||
          T === 'cekarna' ||
          T === 'trida' ||
          T === 'sklad' ||
          T === 'kotle'
        ) {
          const c = T === 'kuchyn' ? '#6f8a78' : T === 'schody' ? '#4f6f7c' : T === 'kotle' || T === 'sklad' ? '#6d6a60' : '#647a5c';
          band(0, 1.45, (i, u, v, p, q) => Q(g, u, p, v, q, zf, c, [0.72, 0.72, 1, 1], 0.05), 0.5);
          band(1.45, 1.5, (i, u, v, p, q) => Q(g, u, p, v, q, zf + 0.004, T === 'schody' ? '#7c3a2e' : '#3f4a3e'), 1);
          band(1.5, 9, (i, u, v, p, q) => Q(g, u, p, v, q, zf, '#a09c8c', [0.95, 0.95, 0.85, 0.85]), 0.5);
        } else {
          band(0, 0.12, (i, u, v, p, q) => Q(g, u, p, v, q, zf + 0.012, '#4a3322'), 1);
          band(
            0.12,
            9,
            (i, u, v, p, q) => {
              const c = pal[i & 1];
              Q(g, u, p, v, q, zf, c, [0.82, 0.82, 1, 1], 0.035);
              if (!(i & 1))
                for (let yy = 0.35 + (i % 4 ? 0.22 : 0); yy < 2.5; yy += 0.44)
                  if (yy > p + 0.05 && yy < q - 0.05) {
                    const m = (u + v) / 2;
                    g.quad([m - 0.035, yy, zf + 0.004], [m, yy - 0.05, zf + 0.004], [m + 0.035, yy, zf + 0.004], [m, yy + 0.05, zf + 0.004], pal[2], {
                      j: 0.1
                    });
                  }
            },
            0.125
          );
          if (r.ch(0.12)) {
            const u = r.f(a, b - 0.3),
              p = r.f(0.6, 1.9);
            if (p > y0 && p + 0.5 < y1)
              g.tri(
                [u, p, zf + 0.006],
                [u + r.f(0.2, 0.5), p + r.f(0, 0.2), zf + 0.006],
                [u + r.f(0, 0.3), p + r.f(0.3, 0.6), zf + 0.006],
                '#8f897a'
              );
          }
        }
      };
      const back = (a: number, b: number, y0: number, y1: number) => {
        g.quad([b, y0, zb], [a, y0, zb], [a, y1, zb], [b, y1, zb], '#050505', { j: 0 });
      };
      if (e === E_WALL) {
        face(0, 1, 0, H);
        back(0, 1, 0, H);
        const brick = L.doors.find(d => d.brick && d.x === x && d.z === z && d.side === s);
        if (brick) {
          for (let k = 0; k < 9; k++)
            for (let i = 0; i < 4; i++)
              Q(
                g,
                0.06 + i * 0.22 + (k & 1 ? 0.06 : 0),
                k * 0.23 + 0.01,
                0.06 + i * 0.22 + 0.2 + (k & 1 ? 0.06 : 0),
                k * 0.23 + 0.215,
                zf + 0.02,
                r.pick(['#7c4632', '#6d3d2c', '#8a5038'])
              );
        }
      } else if (e === E_WIN) {
        face(0, 1, 0, 0.88);
        face(0, 1, 2.32, H);
        back(0, 1, 0, H);
        Q(g, 0, 0.88, 1, 2.32, zf - 0.14, '#26394a', [1.1, 1.1, 1.9, 1.9]);
        // obloha za sklem: svítí podle toho, co je venku; dole je vidět kus sídliště
        g.quad(
          [0, 1.16, zf - 0.138],
          [1, 1.16, zf - 0.138],
          [1, 2.32, zf - 0.138],
          [0, 2.32, zf - 0.138],
          '#ffffff',
          { e: 9, j: 0 },
          [0.62, 0.62, 1, 1]
        );
        g.quad(
          [0, 0.88, zf - 0.138],
          [1, 0.88, zf - 0.138],
          [1, 1.16, zf - 0.138],
          [0, 1.16, zf - 0.138],
          '#8f97a0',
          { e: 9, j: 0 },
          [0.5, 0.5, 0.75, 0.75]
        );
        if (R) this.okna.push({ x, z, s, id: R.id });
        g.quad([0, 0.88, zf - 0.14], [0, 0.88, zf], [0, 0.88, zf], [0, 0.88, zf - 0.14], '#888');
        const f = '#a59f8c';
        for (const q of [0, 0.5, 0.96]) Q(g, q, 0.88, q + 0.045, 2.32, zf - 0.1, f);
        Q(g, 0, 1.9, 1, 1.94, zf - 0.1, f);
        Q(g, 0, 0.88, 1, 0.93, zf - 0.1, f);
        Q(g, 0, 2.27, 1, 2.32, zf - 0.1, f);
        g.quad([0, 0.88, zf + 0.08], [1, 0.88, zf + 0.08], [1, 0.88, zf - 0.14], [0, 0.88, zf - 0.14], '#b5b0a0');
        if (r.ch(0.6)) {
          const c = r.pick(['#7a4a3a', '#6d7a5a', '#a09470', '#5c6a7a']);
          Q(g, 0.02, 0.7, 0.24, 2.5, zf + 0.05, c, [0.7, 0.8, 1, 0.9]);
          Q(g, 0.8, 0.7, 0.98, 2.5, zf + 0.05, c, [0.8, 0.7, 0.9, 1]);
        }
      } else {
        face(0, 0.06, 0, H);
        face(0.94, 1, 0, H);
        face(0.06, 0.94, 2.06, H);
        back(0, 1, 0, H);
        for (const q of [0.02, 0.9]) g.at(q + 0.04, 0, (zf + zb) / 2, g => g.box(0.08, 2.1, th + 0.05, '#4a3422', { ao: 0.1 }));
        g.at(0.5, 2.06, (zf + zb) / 2, g => g.box(0.96, 0.08, th + 0.05, '#4a3422'));
      }
      g.pop();
    };
    for (let z = L.oz; z < L.oz + L.h; z++)
      for (let x = L.ox; x < L.ox + L.w; x++) {
        const R = this.room(x, z)!,
          n = L.edge(x, z, 0, -1),
          w = L.edge(x, z, -1, 0);
        if (R.type === 'skala') {
          this.skalni(x, z, g0, out);
          continue;
        }
        if (this.sk(x, z - 1) || this.sk(x - 1, z)) {
          // za zdí je skála: líc kreslí kus skály, ne omítka
          if (n && !this.sk(x, z - 1)) wall(g0(R.id).w, R, x, z, 'N', n, z === L.oz);
          if (w && !this.sk(x - 1, z)) wall(g0(R.id).w, R, x, z, 'W', w, x === L.ox);
          continue;
        }
        if (n) wall(g0(R.id).w, R, x, z, 'N', n, z === L.oz);
        if (w) wall(g0(R.id).w, R, x, z, 'W', w, x === L.ox);
      }
    const ex = (x: number, z: number) => this.exit?.some(p => p[0] === x && p[1] === z);
    for (let x = L.ox; x < L.ox + L.w; x++) if (this.side || !ex(x, L.oz + L.h - 1)) wall(out, undefined, x, L.oz + L.h, 'N', E_WALL, true);
    for (let z = L.oz; z < L.oz + L.h; z++) if (!this.side || !ex(L.ox + L.w - 1, z)) wall(out, undefined, L.ox + L.w, z, 'W', E_WALL, true);
    // schodiště
    const S = this.rooms.find(q => q.type === 'schody');
    if (S) {
      const g = g0(S.id).g,
        fl = (p: { tiles: P2[] } | undefined, dy: number) => {
          if (!p) return;
          const n = p.tiles.length,
            a = p.tiles[n - 1];
          g.push().t(a[0] + 0.5, 0, a[1] + 0.5);
          if (this.side) g.ry(Math.PI / 2);
          if (this.zpet) g.ry(Math.PI);
          const rs = this.zpet ? -1 : 1;
          const st = n * 4,
            sg = this.side ? 1 : 1;
          for (let i = 0; i < st; i++) {
            const d = i / 4 - 0.5 + 0.125,
              h = (i + 1) * 0.155;
            if (dy > 0) g.at(0, 0, d * sg, g => g.box(0.98, h, 0.25, '#77746a', { top: '#8d897d', ao: 0.4 }));
            else g.at(0, -h - 0.02, d * sg, g => g.box(0.98, 0.1, 0.25, '#55534c', { top: '#6a675e' }));
          }
          if (dy > 0) {
            g.tube(
              [
                [-0.49 * rs, 0.9, -0.4],
                [-0.49 * rs, 0.9 + st * 0.155, st / 4 - 0.5]
              ],
              0.03,
              '#5a2e22'
            );
            for (let i = 0; i <= st; i += 3)
              g.tube(
                [
                  [-0.49 * rs, i * 0.155, i / 4 - 0.45],
                  [-0.49 * rs, 0.9 + i * 0.155, i / 4 - 0.45]
                ],
                0.014,
                '#3a3a38',
                { seg: 4 }
              );
          } else {
            for (const q of [-0.49, 0.49])
              g.quad([q, -2, -0.5], [q, -2, n - 0.5], [q, 0, n - 0.5], [q, 0, -0.5], '#2b2a27').quad(
                [q, -2, n - 0.5],
                [q, -2, -0.5],
                [q, 0, -0.5],
                [q, 0, n - 0.5],
                '#2b2a27'
              );
            g.tube(
              [
                [0.49 * rs, 0.9, -0.5],
                [0.49 * rs, 0.9, n - 0.6]
              ],
              0.03,
              '#5a2e22'
            );
          }
          g.pop();
        };
      fl(this.up, 1);
      fl(this.down, -1);
    }
    // modely
    const add = (g: GB, m: WMat, cast = true) => {
      if (!g.pos.length) return;
      const o = new THREE.Mesh(g.build(), m);
      o.castShadow = cast;
      o.receiveShadow = true;
      this.root.add(o);
      return o;
    };
    for (const R of this.rooms) {
      const mr = wmat({ grunge: 0.8, double: true, pred: true }),
        mw = wmat({
          grunge: 0.75,
          double: true,
          key: 'wall',
          frag: `if(!gl_FrontFacing) diffuseColor.rgb=vec3(.012,.012,.014); else if(uCutY-vWp.y<.045) diffuseColor.rgb=vec3(.42,.40,.35);`
        });
      this.mr.push(mr);
      this.mw.push(mw);
      mr.u.uDim.value = mw.u.uDim.value = 0.05;
      mw.u.uCutY.value = y + 1;
      mr.u.uCutY.value = y + 0.62;
      add(this.geo[R.id].g, mr);
      add(this.geo[R.id].w, mw);
    }
    const mo = wmat({
      grunge: 0.9,
      double: true,
      key: 'wall',
      frag: `if(!gl_FrontFacing) diffuseColor.rgb=vec3(.012,.012,.014); else if(uCutY-vWp.y<.045) diffuseColor.rgb=vec3(.42,.40,.35);`
    });
    mo.u.uCutY.value = y + 0.62;
    mo.u.uDim.value = 0.7;
    add(out, mo);
    for (const R of this.rooms) {
      const O = this.okna.filter(o => o.id === R.id),
        p = O.length ? paprsky(O, y, (a, b) => this.room(Math.floor(a), Math.floor(b)) === R) : ([null, null] as ReturnType<typeof paprsky>);
      this.pr.push(p);
      for (const m of p) if (m) this.root.add(m);
    }
    for (const d of L.doors) {
      if (d.brick) continue;
      const g = new GB(hash(d.id)),
        c = d.kind === 'byt' ? ['#5c3a24', '#4a4f3a', '#6b4a30', '#3f3a3c', '#6d2f26'][hash(d.id) % 5] : '#8f8872';
      g.at(0.43, 0.02, 0, g => {
        g.box(0.86, 2.02, 0.05, c, { ao: 0.15 });
        for (const [a, b] of [
          [0.18, 0.85],
          [1.05, 1.85]
        ]) {
          Q(g, -0.32, a, 0.32, b, 0.031, c, [0.72, 0.72, 0.8, 0.8]);
          Q(g, -0.28, a + 0.04, 0.28, b - 0.04, 0.036, c, [0.95, 0.95, 1.1, 1.1]);
        }
        if (d.kind === 'byt') {
          Q(g, -0.1, 1.52, 0.1, 1.62, 0.045, '#b59a4a');
          for (let i = 0; i < 9; i++) for (const s of [-0.36, 0.36]) Q(g, s - 0.012, 0.15 + i * 0.2, s + 0.012, 0.175 + i * 0.2, 0.04, '#a08a4a');
        }
        g.at(0.34, 0.98, 0.05, g => g.box(0.05, 0.05, 0.05, '#a8a08a'));
        g.at(0.3, 0.99, 0.075, g => g.box(0.13, 0.025, 0.02, '#a8a08a'));
      });
      const m = add(g, this.mw[d.a])!;
      const o = new THREE.Group();
      o.add(m);
      this.root.add(o);
      o.position.set(d.side === 'N' ? d.x + 0.07 : d.x, y, d.side === 'N' ? d.z : d.z + 0.93);
      const base = d.side === 'N' ? 0 : Math.PI / 2;
      o.rotation.y = base + (d.open ? 1.75 : 0);
      this.leaf.set(d, { o, a: base });
    }
  }
  private sk(x: number, z: number) {
    return this.room(x, z)?.type === 'skala';
  }
  /** Skála mezi štolami: za místností vysoká, před ní jen nízký okraj. */
  private skalni(x: number, z: number, g0: (id: number) => { g: GB; w: GB }, out: GB) {
    const vz = (a: number, b: number) => {
        const R = this.room(x + a, z + b);
        return R && R.type !== 'skala' ? R : undefined;
      },
      za = vz(0, 1) || vz(1, 0) || vz(1, 1);
    if (za) {
      const g = g0(za.id).w;
      g.push().t(0, this.y, 0);
      kusSkaly(g, x, z, 2.5 + this.r.f(-0.25, 0.2), this.r);
      g.pop();
    } else if (vz(0, -1) || vz(-1, 0) || vz(-1, -1) || vz(1, -1) || vz(-1, 1)) {
      out.push().t(0, this.y, 0);
      kusSkaly(out, x, z, 0.5 + this.r.f(-0.12, 0.1), this.r);
      out.pop();
    }
  }
  setDoor(d: Door, open: boolean) {
    d.open = open;
    if (!d.brick) this.lvl.setEdge(d.x, d.z, d.side, open ? E_OPEN : d.kind === 'byt' && !this.o.own?.has(d.flat) ? E_LOCK : E_SHUT);
  }
  /** Přebuduje modely místnosti (po stavbě v základně se volá znovu celý konstruktor). */
  view(vis: Set<number>, cur: number, dt: number, boj = false) {
    denniTik(dt);
    const k = 1 - Math.exp(-dt * 7),
      y = this.y,
      M = this.rooms[cur];
    this.rooms.forEach((R, i) => {
      const v = vis.has(i),
        d = i === cur ? 1 : v ? 0.92 : R.seen ? 0.3 : 0.045,
        // stěny ostatních místností jen jako obrys, v boji ještě nižší: nikdo za nimi nesmí zmizet
        h = i === cur ? 2.64 : boj ? 0.24 : 0.62;
      if (v) R.seen = true;
      const a = this.mr[i].u,
        w = this.mw[i].u;
      a.uDim.value = lerp(a.uDim.value, d, k);
      // co je v místnosti, kam ještě nenahlédl, hráč neví: žádné černé bedny, jen obrys zdí
      a.uCutY.value = R.seen ? lerp(a.uCutY.value, y + 4, k) : y + 0.62;
      if (M && i !== cur) a.uPred.value.set(M.x0, M.z0, M.x1, M.z1);
      else a.uPred.value.set(0, 0, -1, -1);
      w.uDim.value = lerp(w.uDim.value, i === cur ? 1 : d * 0.95, k);
      w.uCutY.value = lerp(w.uCutY.value, y + h, k);
      if (this.pr[i]) svitDoMistnosti(this.pr[i], i === cur ? (boj ? 0.55 : 1) : v ? 0.5 : 0);
    });
    for (const [d, l] of this.leaf) l.o.rotation.y = lerp(l.o.rotation.y, l.a + (d.open ? 1.75 : 0), k);
    for (const l of this.lamps) l.on = vis.has(l.room);
    this.cur = cur;
  }
  dispose() {
    this.root.removeFromParent();
    this.root.traverse((o: any) => o.geometry?.dispose());
    for (const p of this.pr) for (const m of p) (m?.material as THREE.Material | undefined)?.dispose();
    [...this.mr, ...this.mw].forEach(m => m.dispose());
  }
}

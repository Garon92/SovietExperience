// Level = kus světa, po kterém se chodí: ulice nebo jedno patro. Mřížka 1 m, tenké zdi na hranách dlaždic.
import type { PropKind } from './props';
export type P2 = [number, number];
export const E_NONE = 0,
  E_WALL = 1,
  E_SHUT = 2,
  E_OPEN = 3,
  E_WIN = 4,
  E_LOCK = 5,
  /** mříž: neprojde se, ale vidět a střílet skrz ni jde */ E_MRIZ = 6;
export interface Box {
  id: string;
  /** pod čím ji znaly starší hry */ bylo?: string;
  kind: PropKind;
  cs: string;
  x: number;
  z: number;
  w: number;
  d: number;
  tbl: string;
  seed: number;
  room?: number;
  ry?: number;
  h?: number;
}
/** Dveře leží na hraně dlaždice: side N = mezi (x,z-1) a (x,z), W = mezi (x-1,z) a (x,z). */
export interface Door {
  id: string;
  x: number;
  z: number;
  side: 'N' | 'W';
  kind: 'byt' | 'vnitrni' | 'vchod';
  flat: number;
  a: number;
  b: number;
  open: boolean;
  lock: number;
  brick?: boolean;
  rung?: number;
  no?: number;
  /** mřížové: i zavřenými je vidět */ mriz?: boolean;
  /** zamčené jen na noc: jak pevně drží ve dne */ nz?: number;
}
export class Level {
  solid: Uint8Array;
  low: Uint8Array;
  wn: Uint8Array;
  ww: Uint8Array;
  boxes: Box[] = [];
  doors: Door[] = [];
  id = '';
  /** je tu někde mříž */ mrize = false;
  constructor(
    public kind: 'ulice' | 'patro',
    public ox: number,
    public oz: number,
    public w: number,
    public h: number,
    public y = 0
  ) {
    const n = w * h;
    this.solid = new Uint8Array(n);
    this.low = new Uint8Array(n);
    this.wn = new Uint8Array(n + w);
    this.ww = new Uint8Array(n + h + 1);
  }
  in(x: number, z: number) {
    return x >= this.ox && z >= this.oz && x < this.ox + this.w && z < this.oz + this.h;
  }
  i(x: number, z: number) {
    return (z - this.oz) * this.w + (x - this.ox);
  }
  /** soft = vlastní zábrany: projde jimi jen hráč (po dobu, co je pass zapnuté). */ soft?: Uint8Array;
  pass = false;
  /** co z auta nebo letadla na dlaždici opravdu stojí; prázdné = jen pod ním, projde se tudy, ale nic se sem nepostaví */ vozy?: Map<
    number,
    [number, number, number, number][]
  >;
  /** právě se tu bojuje: kdo stojí u dveří cizího bytu, které nejsou zamčené, prostě je otevře */ boj = false;
  /** kout zastavěný nábytkem: není tam nic, ale dojít se tam nedá, tak tam nikdo nestojí a nic nespadne */ kout?: Uint8Array;
  /** 1 = vlastní stroj, 2 = věc na ulici. Kde se stroj něčeho dotýká jen rohem, zbývá škvíra. */ stroje?: Uint8Array;
  /** Dá se z dlaždice protáhnout šikmo mezi dvěma stroji? */
  skvira(x: number, z: number, dx: number, dz: number): boolean {
    const s = this.stroje;
    if (!s || !dx || !dz || !this.in(x + dx, z) || !this.in(x, z + dz)) return false;
    const a = s[this.i(x + dx, z)],
      b = s[this.i(x, z + dz)];
    return !!a && !!b && !!((a | b) & 1);
  }
  free(x: number, z: number) {
    if (!this.in(x, z)) return false;
    const i = this.i(x, z);
    return (!this.solid[i] && !this.kout?.[i]) || (this.pass && !!this.soft?.[i]);
  }
  /** Provede f, jako by se ptal hráč. */ mine<T>(f: () => T): T {
    this.pass = true;
    try {
      return f();
    } finally {
      this.pass = false;
    }
  }
  /** Hodnota hrany mezi (x,z) a sousedem ve směru (dx,dz). */
  edge(x: number, z: number, dx: number, dz: number): number {
    if (dz === -1) return this.in(x, z) ? this.wn[this.i(x, z)] : 0;
    if (dz === 1) return this.in(x, z + 1) ? this.wn[this.i(x, z + 1)] : this.kind === 'patro' ? E_WALL : 0;
    if (dx === -1) return this.in(x, z) ? this.ww[this.i(x, z)] : 0;
    return this.in(x + 1, z) ? this.ww[this.i(x + 1, z)] : this.kind === 'patro' ? E_WALL : 0;
  }
  setEdge(x: number, z: number, side: 'N' | 'W', v: number) {
    (side === 'N' ? this.wn : this.ww)[this.i(x, z)] = v;
  }
  doorAt(x: number, z: number, dx: number, dz: number): Door | undefined {
    const [X, Z, s] = dz === -1 ? [x, z, 'N'] : dz === 1 ? [x, z + 1, 'N'] : dx === -1 ? [x, z, 'W'] : [x + 1, z, 'W'];
    return this.doors.find(d => d.x === X && d.z === Z && d.side === s);
  }
  step(x: number, z: number, dx: number, dz: number, shut: boolean | 2 = false): boolean {
    const X = x + dx,
      Z = z + dz;
    if (!this.free(X, Z)) return false;
    const ok = (e: number) => e === E_NONE || e === E_OPEN || (shut && e === E_SHUT) || (shut === 2 && e === E_LOCK);
    if (!dx || !dz) {
      const e = this.edge(x, z, dx, dz);
      return ok(e) || (!!shut && this.boj && e === E_LOCK && this.doorAt(x, z, dx, dz)?.lock === 0);
    }
    return (
      ((this.free(x + dx, z) && this.free(x, z + dz)) || this.skvira(x, z, dx, dz)) &&
      ok(this.edge(x, z, dx, 0)) &&
      ok(this.edge(x, z, 0, dz)) &&
      ok(this.edge(x + dx, z, 0, dz)) &&
      ok(this.edge(x, z + dz, dx, 0)) &&
      ![this.edge(x, z, dx, 0), this.edge(x, z, 0, dz), this.edge(x + dx, z, 0, dz), this.edge(x, z + dz, dx, 0)].some(
        e => e === E_SHUT || e === E_LOCK
      )
    );
  }
  /** Kam všude se dá z dlaždice dojít (1 = ano). shut = počítá i přes zavřené dveře. */
  dosah(x: number, z: number, shut: boolean | 2 = false): Uint8Array {
    const D = new Uint8Array(this.w * this.h);
    if (!this.free(x, z)) return D;
    const Q = [this.i(x, z)];
    D[Q[0]] = 1;
    while (Q.length) {
      const c = Q.pop()!,
        X = (c % this.w) + this.ox,
        Z = Math.floor(c / this.w) + this.oz;
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        if (!this.in(X + dx, Z + dz)) continue;
        const n = this.i(X + dx, Z + dz);
        if (!D[n] && this.step(X, Z, dx, dz, shut)) {
          D[n] = 1;
          Q.push(n);
        }
      }
    }
    return D;
  }
  /** Kolik kroků je odsud ke každé dlaždici, stejnou cestou, jakou pak hráč opravdu půjde; -1 = nedojde se tam. */
  kroky(x: number, z: number, /** i přes dveře, které jsou jen přivřené */ shut = true): Int32Array {
    const K = this.w * this.h,
      n = new Int32Array(K).fill(-1);
    if (!this.in(x, z)) return n;
    // cena jde po desetinách kroku (rovně 10, šikmo 14), proto stačí přihrádky místo haldy
    const g = new Float64Array(K).fill(1e9),
      B: number[][] = [],
      s = this.i(x, z);
    g[s] = 0;
    n[s] = 0;
    B[0] = [s];
    for (let d = 0; d < B.length; d++)
      for (const c of B[d] || []) {
        if (Math.round(g[c] * 10) !== d) continue;
        const X = (c % this.w) + this.ox,
          Z = Math.floor(c / this.w) + this.oz;
        for (let dz = -1; dz <= 1; dz++)
          for (let dx = -1; dx <= 1; dx++) {
            if ((!dx && !dz) || !this.step(X, Z, dx, dz, shut)) continue;
            const i = this.i(X + dx, Z + dz),
              w = g[c] + (dx && dz ? 1.4 : 1);
            if (w < g[i] - 1e-9) {
              g[i] = w;
              n[i] = n[c] + 1;
              (B[Math.round(w * 10)] ||= []).push(i);
            }
          }
      }
    return n;
  }
  /** Zavřené dveře přímo mezi dvěma sousedními poli, které se dají otevřít. */
  zaDvermi([x, z]: P2, [X, Z]: P2): Door | undefined {
    const dx = X - x,
      dz = Z - z;
    if (Math.abs(dx) + Math.abs(dz) !== 1 || !this.step(x, z, dx, dz, true)) return;
    const d = this.doorAt(x, z, dx, dz);
    return d && !d.open ? d : undefined;
  }
  /** Nejkratší cesta (A*). goal = kam, near = stačí dojít vedle některé z cílových dlaždic. shut = smí vést přes zavřené dveře (2 = i přes dveře cizích bytů, jen ke zjištění, které vadí). */
  /** near = stačí stát vedle rovně, boj = stačí stát tak, aby se na cíl dalo dosáhnout rukou (i šikmo), 'dvere' = stačí stát u zavřených dveří, za kterými hned je. */
  path(
    a: P2,
    goal: P2 | P2[],
    o: {
      near?: boolean;
      boj?: boolean | 'dvere';
      shut?: boolean | 2;
      busy?: (x: number, z: number) => boolean;
      max?: number;
      /** o kolik se kvůli zavřeným dveřím vyplatí obejít to jinudy */ dvere?: number;
      /** o kolik kroků navíc má cenu se té dlaždici vyhnout */ zar?: (x: number, z: number) => number;
    } = {}
  ): P2[] | null {
    const G = (Array.isArray(goal[0]) ? goal : [goal]) as P2[],
      K = this.w * this.h,
      S = this.i(a[0], a[1]),
      g = new Float32Array(K).fill(1e9),
      from = new Int32Array(K).fill(-1),
      done = new Uint8Array(K),
      H: [number, number][] = [],
      end = new Uint8Array(K);
    for (const [x, z] of G) {
      if (o.boj) {
        for (let dx = -1; dx <= 1; dx++)
          for (let dz = -1; dz <= 1; dz++)
            if (
              (dx || dz) &&
              this.free(x + dx, z + dz) &&
              (o.boj === 'dvere' ? !!this.zaDvermi([x + dx, z + dz], [x, z]) : this.los([x + dx, z + dz], [x, z]))
            )
              end[this.i(x + dx, z + dz)] = 1;
      } else if (o.near) {
        for (const [dx, dz] of [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0]
        ]) {
          const X = x + dx,
            Z = z + dz;
          if (this.free(X, Z) && [E_NONE, E_OPEN].includes(this.edge(X, Z, -dx, -dz))) end[this.i(X, Z)] = 1;
        }
      } else if (this.in(x, z)) end[this.i(x, z)] = 1;
    }
    if (!end.includes(1)) return null;
    const h = (x: number, z: number) => {
      let m = 1e9;
      for (const [X, Z] of G) {
        const p = Math.abs(X - x),
          q = Math.abs(Z - z);
        m = Math.min(m, Math.max(p, q) + 0.414 * Math.min(p, q));
      }
      return Math.max(0, m - (o.near || o.boj ? 1.5 : 0));
    };
    const push = (f: number, i: number) => {
        H.push([f, i]);
        let k = H.length - 1;
        while (k) {
          const p = (k - 1) >> 1;
          if (H[p][0] <= H[k][0]) break;
          [H[p], H[k]] = [H[k], H[p]];
          k = p;
        }
      },
      pop = () => {
        const t = H[0],
          l = H.pop()!;
        if (H.length) {
          H[0] = l;
          let k = 0;
          for (;;) {
            let c = 2 * k + 1;
            if (c >= H.length) break;
            if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++;
            if (H[k][0] <= H[c][0]) break;
            [H[k], H[c]] = [H[c], H[k]];
            k = c;
          }
        }
        return t[1];
      };
    g[S] = 0;
    push(h(a[0], a[1]), S);
    let it = 0;
    while (H.length) {
      const c = pop();
      if (done[c]) continue;
      done[c] = 1;
      const x = (c % this.w) + this.ox,
        z = Math.floor(c / this.w) + this.oz;
      if (end[c] && (c === S || !o.busy?.(x, z))) {
        const p: P2[] = [];
        let k = c;
        while (k !== S) {
          p.push([(k % this.w) + this.ox, Math.floor(k / this.w) + this.oz]);
          k = from[k];
        }
        return p.reverse();
      }
      if (++it > (o.max ?? Math.max(26000, K))) return null;
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          if ((!dx && !dz) || !this.step(x, z, dx, dz, o.shut)) continue;
          const X = x + dx,
            Z = z + dz,
            n = this.i(X, Z);
          // obsazeným políčkem se neprochází, ani když je hned vedle cíle
          if (done[n] || o.busy?.(X, Z)) continue;
          const w =
            g[c] +
            (dx && dz ? 1.414 : 1) +
            (o.shut && (dx === 0 || dz === 0) && [E_SHUT, this.boj ? E_LOCK : E_SHUT].includes(this.edge(x, z, dx, dz)) ? (o.dvere ?? 4) : 0) +
            (o.zar?.(X, Z) || 0);
          if (w < g[n]) {
            g[n] = w;
            from[n] = c;
            push(w + h(X, Z), n);
          }
        }
    }
    return null;
  }
  /**
   * Přímá viditelnost mezi dlaždicemi (zdi a zavřené dveře ji ruší, okna a nízké věci ne).
   * Čára po dlaždicích vede odsud tam jinudy než zpátky, proto se zkusí obě: kdo vidí mě, toho vidím i já.
   */
  los(a: P2, b: P2, /** i skrz mříž: pohled, střela a zvuk ano, ruka a krok ne */ skrz = false): boolean {
    // kudy se dá protáhnout, tudy se dá i dosáhnout
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    if (Math.abs(dx) === 1 && Math.abs(dz) === 1 && this.skvira(a[0], a[1], dx, dz)) return true;
    return this.paprsek(a, b, skrz) || this.paprsek(b, a, skrz);
  }
  /** Stojí mezi nimi jen mříž? */
  zaMrizi(a: P2, b: P2): boolean {
    return this.mrize && !this.los(a, b) && this.los(a, b, true);
  }
  private vidSkrz(X: number, Z: number, p: number, q: number, skrz: boolean) {
    const v = this.edge(X, Z, p, q);
    if (v === E_NONE || v === E_OPEN || v === E_WIN) return true;
    return skrz && this.mrize && (v === E_MRIZ || (v !== E_WALL && !!this.doorAt(X, Z, p, q)?.mriz));
  }
  private vysoke(X: number, Z: number) {
    return this.in(X, Z) && !!this.solid[this.i(X, Z)] && !this.low[this.i(X, Z)];
  }
  /**
   * Přímý pohled z očí na přesné místo, ne jen na dlaždici: nestojí v něm zeď ani nic vyššího než člověk?
   * Kousek před cílem (`zed`, `vec` metrů) se nepočítá: tam je dveřní křídlo nebo ta věc sama.
   */
  volnyPohled(ax: number, az: number, bx: number, bz: number, zed = 0.35, vec = 1.6): boolean {
    const D = Math.hypot(bx - ax, bz - az),
      dx = (bx - ax) / (D || 1),
      dz = (bz - az) / (D || 1),
      sx = dx > 0 ? 1 : -1,
      sz = dz > 0 ? 1 : -1;
    let x = Math.floor(ax),
      z = Math.floor(az),
      tx = dx ? (dx > 0 ? x + 1 - ax : ax - x) / Math.abs(dx) : Infinity,
      tz = dz ? (dz > 0 ? z + 1 - az : az - z) / Math.abs(dz) : Infinity;
    for (let n = 0; n < 200; n++) {
      const t = Math.min(tx, tz);
      if (t >= D - zed) return true;
      if (tx < tz) {
        if (!this.vidSkrz(x, z, sx, 0, true)) return false;
        x += sx;
        tx += 1 / Math.abs(dx);
      } else {
        if (!this.vidSkrz(x, z, 0, sz, true)) return false;
        z += sz;
        tz += 1 / Math.abs(dz);
      }
      if (!this.in(x, z)) return false;
      if (D - t > vec && this.vysoke(x, z)) return false;
    }
    return false;
  }
  private paprsek(a: P2, b: P2, skrz: boolean): boolean {
    let [x, z] = a;
    const dx = Math.abs(b[0] - x),
      dz = Math.abs(b[1] - z),
      sx = b[0] > x ? 1 : -1,
      sz = b[1] > z ? 1 : -1;
    let e = dx - dz;
    const see = (X: number, Z: number, p: number, q: number) => this.vidSkrz(X, Z, p, q, skrz),
      tall = (X: number, Z: number) => this.vysoke(X, Z);
    // krok navíc by znamenal, že cíl neleží na dlaždici, a čára by ho nikdy netrefila
    for (let n = dx + dz + 2; x !== b[0] || z !== b[1];) {
      if (--n < 0) return false;
      const e2 = 2 * e,
        mx = e2 > -dz,
        mz = e2 < dx;
      if (mx && mz) {
        const p = see(x, z, sx, 0) && see(x + sx, z, 0, sz) && !tall(x + sx, z),
          q = see(x, z, 0, sz) && see(x, z + sz, sx, 0) && !tall(x, z + sz);
        if (!p && !q) return false;
      } else if (mx ? !see(x, z, sx, 0) : !see(x, z, 0, sz)) return false;
      if (mx) {
        e -= dz;
        x += sx;
      }
      if (mz) {
        e += dx;
        z += sz;
      }
      if ((x !== b[0] || z !== b[1]) && tall(x, z)) return false;
    }
    return true;
  }
}

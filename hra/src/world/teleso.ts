/** Skutečná těla věcí: kudy se člověk protáhne, o tom nerozhoduje celá metrová dlaždice, ale to, co na ní opravdu stojí. */
import { GB } from '../render/geo';
import type { Estate } from './estate';
import type { Floor } from './interior';
import { E_LOCK, E_NONE, E_OPEN, E_SHUT, type Door, type Level } from './level';
import { addProp, propBox, PROPS, stojiV, type PropDef, type PropKind } from './props';

/** Obdélník na zemi: [x0, z0, x1, z1]. */
export type Telo = [number, number, number, number];
/** Od kotníků po hlavu: co je níž, to se překročí, co je výš, pod tím se projde. */
const OD = 0.14,
  DO = 1.62,
  /** polovina tloušťky zdi */ ZED = 0.06,
  /** o kolik je plná dlaždice, o které se nic neví, užší než metr */ OKRAJ = 0.04;
/** Ploty a zátarasy drží pohromadě: škvírou na rohu se neprojde. */
const PLOT = /^(plot|zed_|zidka|zivy_plot|barikada|drat_|zabradli|mriz$|prekazky|hraz$|zavora|brana_)/;

type V = [number, number, number];
/** Ořízne mnohoúhelník rovinou: nechá body, kde osa `i` krát `s` je aspoň `m`. */
function orez(P: V[], i: 0 | 1 | 2, s: 1 | -1, m: number): V[] {
  const o: V[] = [];
  for (let k = 0; k < P.length; k++) {
    const a = P[k],
      b = P[(k + 1) % P.length],
      da = a[i] * s - m,
      db = b[i] * s - m;
    if (da >= 0) o.push(a);
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db);
      o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    }
  }
  return o;
}
const TELA = new Map<PropKind, Telo[]>();
/** Co z věci stojí člověku v cestě, po metrových kusech, v jejích vlastních souřadnicích. */
export function telaVeci(k: PropKind): Telo[] {
  const bylo = TELA.get(k);
  if (bylo) return bylo;
  const d = PROPS[k] as PropDef,
    g = new GB(7919),
    cely: Telo[] = [[-d.w / 2, -d.d / 2, d.w / 2, d.d / 2]];
  try {
    addProp(g, k, 7919, {});
  } catch {
    TELA.set(k, cely);
    return cely;
  }
  const o = telaModelu(g.odlij().p, d.w, d.d);
  // co nemá tělo vůbec, to hlídá dál celá dlaždice
  TELA.set(k, o.length ? o : cely);
  return TELA.get(k)!;
}
/** Totéž pro jakýkoliv model s půdorysem `w` × `h`: `p` jsou trojúhelníky za sebou. */
export const telaModelu = (p: ArrayLike<number>, w: number, h: number): Telo[] => kusyModelu(p, w, h).map(q => [q[0], q[1], q[2], q[3]]);
/** Kus modelu v jednom metrovém sloupci: půdorys a k tomu odkud kam sahá na výšku. */
export type KusModelu = [...Telo, number, number];
/** Model rozkrájený po metrech. Bere se jen to, co je ve výšce `od` až `po`. */
export function kusyModelu(p: ArrayLike<number>, w: number, h: number, od = OD, po = DO): KusModelu[] {
  const M: (KusModelu | null)[] = Array(w * h).fill(null),
    /** díra v zemi: nic tu nestojí, a přece se tudy nejde */ dira = new Uint8Array(w * h),
    bunka = (v: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor(v + n / 2)));
  for (let i = 0; i + 8 < p.length; i += 9) {
    const T: V[] = [0, 3, 6].map(j => [p[i + j], p[i + j + 1], p[i + j + 2]]),
      y0 = Math.min(T[0][1], T[1][1], T[2][1]),
      y1 = Math.max(T[0][1], T[1][1], T[2][1]);
    if (y1 < -0.08) dira[bunka((T[0][2] + T[1][2] + T[2][2]) / 3, h) * w + bunka((T[0][0] + T[1][0] + T[2][0]) / 3, w)] = 1;
    if (y1 < od || y0 > po) continue;
    const P = orez(orez(T, 1, 1, od), 1, -1, -po);
    if (P.length < 2) continue;
    const xs = P.map(q => q[0]),
      zs = P.map(q => q[2]),
      i0 = bunka(Math.min(...xs) + 1e-6, w),
      i1 = bunka(Math.max(...xs) - 1e-6, w),
      j0 = bunka(Math.min(...zs) + 1e-6, h),
      j1 = bunka(Math.max(...zs) - 1e-6, h);
    for (let b = j0; b <= j1; b++)
      for (let a = i0; a <= i1; a++) {
        const X = a - w / 2,
          Z = b - h / 2;
        // krajní dlaždice si berou i to, co z půdorysu trochu přečnívá
        let Q = P;
        if (a > 0) Q = orez(Q, 0, 1, X);
        if (a < w - 1) Q = orez(Q, 0, -1, -(X + 1));
        if (b > 0) Q = orez(Q, 2, 1, Z);
        if (b < h - 1) Q = orez(Q, 2, -1, -(Z + 1));
        if (!Q.length) continue;
        const m = (M[b * w + a] ||= [9e9, 9e9, -9e9, -9e9, 9e9, -9e9]);
        for (const q of Q) {
          m[0] = Math.min(m[0], q[0]);
          m[1] = Math.min(m[1], q[2]);
          m[2] = Math.max(m[2], q[0]);
          m[3] = Math.max(m[3], q[2]);
          m[4] = Math.min(m[4], q[1]);
          m[5] = Math.max(m[5], q[1]);
        }
      }
  }
  return M.map((m, i): KusModelu | null => {
    const X = (i % w) - w / 2,
      Z = Math.floor(i / w) - h / 2;
    return dira[i] && !m ? [X, Z, X + 1, Z + 1, 0, 1] : m;
  }).filter((m): m is KusModelu => !!m && (m[2] - m[0] > 0.04 || m[3] - m[1] > 0.04));
}
interface Vec {
  k: PropKind;
  x: number;
  z: number;
  ry: number;
  /** už tu nestojí */ off?: unknown;
}
/** Tělo věci ve světě. Otočení jinak než po čtvrtkách se bere i s rohy. */
export const telaVeSvete = (p: Vec): Telo[] => telaNaMiste(telaVeci(p.k), p);
/** Těla posunutá a otočená na místo, kde věc stojí. */
export function telaNaMiste(T: Telo[], p: { x: number; z: number; ry: number }): Telo[] {
  const c = Math.cos(p.ry),
    s = Math.sin(p.ry);
  return T.map(t => {
    const X: number[] = [],
      Z: number[] = [];
    for (const [x, z] of [
      [t[0], t[1]],
      [t[2], t[1]],
      [t[0], t[3]],
      [t[2], t[3]]
    ]) {
      X.push(p.x + x * c + z * s);
      Z.push(p.z - x * s + z * c);
    }
    return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)];
  });
}
/** Překážky jednoho místa. Zapamatuje si je, dokud mu někdo neřekne, že se svět změnil. */
export class Telesa {
  private at = new Map<number, Vec[]>();
  private mem = new Map<number, Telo[]>();
  constructor(
    public L: Level,
    kde: { floor?: Pick<Floor, 'puts'> | null; city?: Pick<Estate, 'props'> },
    /** projde hráč těmihle zavřenými dveřmi? */ private moje: (d: Door) => boolean
  ) {
    const V: Vec[] = kde.floor ? kde.floor.puts : (kde.city?.props ?? []);
    for (const p of V) {
      const d = PROPS[p.k] as PropDef | undefined;
      if (!d || (!d.solid && !d.kraje && !d.podjezd)) continue;
      const { x, z, w, h } = propBox(p);
      for (let b = z; b < z + h; b++)
        for (let a = x; a < x + w; a++) {
          if (!L.in(a, b) || !stojiV(p, a, b)) continue;
          const i = L.i(a, b),
            q = this.at.get(i);
          if (q) q.push(p);
          else this.at.set(i, [p]);
        }
    }
  }
  /** Svět se mohl změnit: dlaždice se přečtou znovu. */
  znovu() {
    this.mem.clear();
  }
  private plne(x: number, z: number) {
    const L = this.L;
    if (!L.in(x, z)) return true;
    const i = L.i(x, z);
    return !!L.solid[i] && !L.soft?.[i];
  }
  private plot(x: number, z: number) {
    return this.L.in(x, z) && !!this.at.get(this.L.i(x, z))?.some(p => !p.off && PLOT.test(p.k));
  }
  /** Co na dlaždici stojí v cestě. Prázdné pole = volno. */
  tela(x: number, z: number): Telo[] {
    const L = this.L;
    if (!L.in(x, z)) return [[x, z, x + 1, z + 1]];
    const i = L.i(x, z),
      m = this.mem.get(i);
    if (m) return m;
    const o: Telo[] = [];
    if (this.plne(x, z)) {
      // stroj na dvoře a zeď domu přebijí věc, která pod nimi zůstala zapsaná
      const V = L.stroje?.[i] === 1 ? [] : (this.at.get(i) || []).filter(p => !p.off),
        vuz = L.stroje?.[i] === 1 ? undefined : L.vozy?.get(i);
      if (vuz?.length) o.push(...vuz);
      else if (V.length) {
        for (const p of V)
          for (const t of telaVeSvete(p)) {
            const q: Telo = [Math.max(x, t[0]), Math.max(z, t[1]), Math.min(x + 1, t[2]), Math.min(z + 1, t[3])];
            if (q[2] > q[0] && q[3] > q[1]) o.push(q);
          }
        if (V.some(p => PLOT.test(p.k))) this.spoj(x, z, o);
      } else {
        const k = (a: number, b: number) => (this.plne(x + a, z + b) ? 0 : L.stroje?.[i] === 1 ? 0.16 : OKRAJ);
        o.push([x + k(-1, 0), z + k(0, -1), x + 1 - k(1, 0), z + 1 - k(0, 1)]);
      }
    }
    this.mem.set(i, o);
    return o;
  }
  /** Ramena plotu k sousedním plotům a zdem. */
  private spoj(x: number, z: number, o: Telo[]) {
    const S = 0.08,
      cx = x + 0.5,
      cz = z + 0.5;
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const drzi = this.plot(x + a, z + b) || (this.plne(x + a, z + b) && !(this.L.in(x + a, z + b) && this.at.has(this.L.i(x + a, z + b))));
      if (!drzi) continue;
      o.push(
        a
          ? [Math.min(cx, cx + a * 0.5), cz - S, Math.max(cx, cx + a * 0.5), cz + S]
          : [cx - S, Math.min(cz, cz + b * 0.5), cx + S, Math.max(cz, cz + b * 0.5)]
      );
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        if (!this.plot(x + a, z + b) || this.plne(x + a, z) || this.plne(x, z + b)) continue;
        const X = a > 0 ? x + 1 : x,
          Z = b > 0 ? z + 1 : z;
        o.push([Math.min(X, X - a * 0.5), Math.min(Z, Z - b * 0.5), Math.max(X, X - a * 0.5), Math.max(Z, Z - b * 0.5)]);
      }
  }
  /** Zeď na hraně, kterou hráč neprojde. Zavřené dveře, které si otevře sám, mu nepřekážejí. */
  hrana(x: number, z: number, side: 'N' | 'W'): boolean {
    const L = this.L,
      e = side === 'N' ? L.edge(x, z, 0, -1) : L.edge(x, z, -1, 0);
    if (e === E_NONE || e === E_OPEN) return false;
    if (e !== E_SHUT && e !== E_LOCK) return true;
    const d = side === 'N' ? L.doorAt(x, z, 0, -1) : L.doorAt(x, z, -1, 0);
    return !d || !this.moje(d);
  }
  /** Všechno, co stojí v cestě kolem bodu, včetně zdí. */
  kolem(px: number, pz: number, r: number): Telo[] {
    const o: Telo[] = [],
      x0 = Math.floor(px - r),
      x1 = Math.floor(px + r),
      z0 = Math.floor(pz - r),
      z1 = Math.floor(pz + r);
    for (let z = z0; z <= z1 + 1; z++)
      for (let x = x0; x <= x1 + 1; x++) {
        if (x <= x1 && z <= z1) o.push(...this.tela(x, z));
        if (!this.L.in(x, z)) continue;
        if (x <= x1 && this.hrana(x, z, 'N')) o.push([x, z - ZED, x + 1, z + ZED]);
        if (z <= z1 && this.hrana(x, z, 'W')) o.push([x - ZED, z, x + ZED, z + 1]);
      }
    return o;
  }
  /** Vejde se sem člověk o poloměru r? */
  volno(px: number, pz: number, r: number): boolean {
    for (const t of this.kolem(px, pz, r)) {
      const dx = px - Math.max(t[0], Math.min(px, t[2])),
        dz = pz - Math.max(t[1], Math.min(pz, t[3]));
      if (dx * dx + dz * dz < r * r - 1e-6) return false;
    }
    return true;
  }
  /** Vytlačí bod z překážek nejkratší cestou ven. */
  ven(px: number, pz: number, r: number): [number, number] {
    for (let k = 0; k < 5; k++) {
      let hnul = false;
      for (const t of this.kolem(px, pz, r)) {
        const qx = Math.max(t[0], Math.min(px, t[2])),
          qz = Math.max(t[1], Math.min(pz, t[3])),
          dx = px - qx,
          dz = pz - qz,
          d = Math.hypot(dx, dz);
        if (d >= r - 1e-5) continue;
        hnul = true;
        if (d > 1e-5) {
          px = qx + (dx / d) * r;
          pz = qz + (dz / d) * r;
        } else {
          // střed je uvnitř: ven nejbližší stranou
          const s = [px - t[0], t[2] - px, pz - t[1], t[3] - pz],
            i = s.indexOf(Math.min(...s));
          if (i === 0) px = t[0] - r;
          else if (i === 1) px = t[2] + r;
          else if (i === 2) pz = t[1] - r;
          else pz = t[3] + r;
        }
      }
      if (!hnul) break;
    }
    return [px, pz];
  }
}

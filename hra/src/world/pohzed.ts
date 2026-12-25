// Zeď s fotkami: dvojice „tehdy“ a „teď“ visí doma na volných kusech zdi, od výšky očí na všechny strany.
// Čím víc jich je, tím menší rámečky, ale nejdřív se zaplní obývák, ať je celá sbírka vidět najednou.
import * as THREE from 'three';
import { E_WALL } from './level';
import { PROPS } from './props';
import type { Floor, Room } from './interior';
/** Kde visí jeden rámeček: střed, stěna a místnost. */
export interface Hreb {
  x: number;
  y: number;
  z: number;
  side: 'N' | 'W';
  room: number;
  /** který kus zdi */ u: number;
}
/** Poloviny fotek k sobě, mezera mezi nimi a šířka rámu, v metrech při měřítku 1. */
const A = 0.42,
  B = A / 1.5,
  MEZ = 0.02,
  RAM = 0.028,
  SIR = A * 2 + MEZ + RAM * 2,
  VYS = B + RAM * 2,
  /** výška očí */ OCI = 1.52,
  MERITKA = [1.75, 1.4, 1.1, 0.88, 0.72, 0.6, 0.5, 0.42],
  /** menší už se na jednu zeď nemačkají */ DROBNE = 0.72,
  /** po kolika dvojicích se zeď převěsí na menší rámečky */ STUPNE = [3, 6, 12, 24, 49];
/** Pořadí pokojů: nejdřív tam, kde se sedí. */
const POKOJ: Record<string, number> = { obyvak: 0, svetnice: 0, kuchyn_pec: 1, jurta: 0, loznice: 2, detsky: 3, kuchyn: 4, predsin: 5, sin: 5 };
/** Volné úseky zdí: pro každou dlaždici u zdi od jaké výšky na ní nic nestojí. */
function useky(F: Floor, R: Room, side: 'N' | 'W'): { x: number; z: number; od: number[] }[] {
  const L = F.lvl,
    n = side === 'N',
    O: { x: number; z: number; od: number[] }[] = [],
    odkud = (x: number, z: number) => {
      let y = 0.92;
      for (const p of F.puts) {
        const d = PROPS[p.k],
          sw = Math.abs(Math.round(Math.sin(p.ry))) === 1,
          w = (sw ? d.d : d.w) / 2,
          h = (sw ? d.w : d.d) / 2;
        if (p.room !== R.id || Math.abs(p.x - x - 0.5) >= w + 0.45 || Math.abs(p.z - z - 0.5) >= h + 0.45) continue;
        y = Math.max(y, d.h + 0.07);
      }
      return y;
    };
  // řady dlaždic podél zdi, které patří k téhle místnosti a mají za zády plnou zeď
  const T = new Map<string, number[]>();
  for (const [x, z] of R.cells)
    if (L.edge(x, z, n ? 0 : -1, n ? -1 : 0) === E_WALL)
      (T.get(n ? z + '' : x + '') || T.set(n ? z + '' : x + '', []).get(n ? z + '' : x + '')!).push(n ? x : z);
  for (const [k, S] of T) {
    S.sort((a, b) => a - b);
    let u: { x: number; z: number; od: number[] } | null = null,
      pred = -9;
    for (const s of S) {
      const x = n ? s : +k,
        z = n ? +k : s;
      if (!u || s !== pred + 1) O.push((u = { x, z, od: [] }));
      u.od.push(odkud(x, z));
      pred = s;
    }
  }
  return O;
}
/** Místa pro rámečky v daném měřítku, od nejlepšího: nejdřív kus zdi, kam se jich vejde nejvíc, a na něm od středu. */
function hreby(F: Floor, R: Room[], m: number): Hreb[] {
  const O: { por: number; kolik: number; L: (Hreb & { q: number })[] }[] = [],
    w = SIR * m,
    h = VYS * m,
    kx = w + 0.05 + 0.03 * m,
    ky = h + 0.05 + 0.03 * m;
  R.forEach((r, por) => {
    for (const side of ['N', 'W'] as const)
      for (const u of useky(F, r, side)) {
        const del = u.od.length,
          sloupcu = Math.floor((del - 0.24 - w) / kx) + 1;
        if (sloupcu < 1) continue;
        const od = (del - (sloupcu - 1) * kx) / 2,
          L: (Hreb & { q: number })[] = [];
        for (let j = -4; j <= 4; j++) {
          const y = OCI + j * ky;
          if (y + h / 2 > 2.46) continue;
          for (let i = 0; i < sloupcu; i++) {
            const s = od + i * kx;
            let volno = true;
            for (let t = Math.floor(s - w / 2 + 0.02); t <= Math.floor(s + w / 2 - 0.02); t++) if (!(y - h / 2 >= (u.od[t] ?? 9))) volno = false;
            if (!volno) continue;
            L.push({
              x: side === 'N' ? u.x + s : u.x + 0.08,
              y: F.y + y,
              z: side === 'N' ? u.z + 0.08 : u.z + s,
              side,
              room: r.id,
              u: O.length,
              q: Math.abs(s - del / 2) + Math.abs(j) * 1.35
            });
          }
        }
        // nad skříní je to z nouze: kus zdi ve výšce očí má přednost
        if (L.length) O.push({ por, kolik: L.length * (L.some(h => h.y - F.y < OCI + 0.1) ? 2 : 1) + (side === 'N' ? 0.5 : 0), L });
      }
  });
  return O.sort((a, b) => a.por - b.por || b.kolik - a.kolik).flatMap(o => o.L.sort((a, b) => a.q - b.q));
}
/** Rozvrhne zeď pro `n` dvojic. Dokud to jde, visí všechny v obýváku na očích; do dalších pokojů se chodí, až když je plný. */
export function rozvrh(F: Floor, byty: number[], n: number): { m: number; H: Hreb[] } {
  const R = F.rooms
      .filter(r => byty.includes(r.flat) && r.type in POKOJ)
      .sort((a, b) => POKOJ[a.type] - POKOJ[b.type] || b.cells.length - a.cells.length),
    chci = STUPNE.find(s => s >= n) || n;
  let naj: { m: number; H: Hreb[] } = { m: 1, H: [] };
  for (const [L, V] of [
    [R.slice(0, 1), MERITKA.filter(m => m >= DROBNE)],
    [R, MERITKA.filter(m => m <= DROBNE)]
  ] as [Room[], number[]][])
    for (const m of V) {
      const H = hreby(F, L, m);
      if (H.length >= chci) return { m, H };
      if (H.length > naj.H.length) naj = { m, H };
    }
  return naj;
}
const drevo = new THREE.MeshLambertMaterial({ color: 0x4a3018 });
/** Rámečky na zdi jednoho patra. Žijí s podlahou, na které visí. */
export class PohZed {
  readonly root = new THREE.Group();
  readonly mista: Hreb[];
  private m: number;
  private platno: HTMLCanvasElement;
  private tex: THREE.CanvasTexture;
  private sl: number;
  private bw: number;
  private bh: number;
  private M: { mat: THREE.MeshLambertMaterial; ram: THREE.MeshLambertMaterial }[] = [];
  /** co je ze které fotky vidět: rámeček se na zdi objeví, až má obě */ private K: {
    g: THREE.BufferGeometry;
    r: THREE.BufferGeometry;
    L: [number, number, number][];
  }[] = [];
  private ma = new Set<number>();
  constructor(
    readonly F: Floor,
    byty: number[],
    kolik: number,
    /** pro kolik se má udělat místo, i když ještě nevisí */ vse: number,
    /** visely tu už předtím, jen přibyla další */ private hned = false
  ) {
    const { m, H } = rozvrh(F, byty, Math.max(kolik, vse));
    this.m = m;
    this.mista = H;
    const n = Math.min(kolik, H.length);
    // buňka v atlasu: dvě fotky vedle sebe
    this.sl = n <= 12 ? 2 : n <= 24 ? 3 : 4;
    const rad = Math.max(1, Math.ceil(Math.max(n, 1) / this.sl));
    this.bw = Math.floor(2048 / this.sl);
    this.bh = Math.min(Math.floor(this.bw / 3), Math.floor(2048 / rad));
    this.platno = document.createElement('canvas');
    this.platno.width = 2048;
    this.platno.height = Math.max(64, this.bh * rad);
    const x = this.platno.getContext('2d')!;
    x.fillStyle = '#2a2419';
    x.fillRect(0, 0, 2048, this.platno.height);
    this.tex = new THREE.CanvasTexture(this.platno);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 8;
    for (const room of new Set(H.slice(0, n).map(h => h.room))) this.stena(room, n);
    F.root.add(this.root);
  }
  /** Všechny rámečky jedné místnosti v jednom kuse. */
  private stena(room: number, n: number) {
    const P: number[] = [],
      U: number[] = [],
      N: number[] = [],
      L: [number, number, number][] = [],
      rP: number[] = [],
      rN: number[] = [],
      m = this.m,
      H = this.platno.height;
    this.mista.slice(0, n).forEach((h, i) => {
      if (h.room !== room) return;
      L.push([i, P.length / 3, rP.length / 3]);
      // osa podél zdi tak, jak ji vidí kamera zleva doprava: na severní stěně po x, na západní proti z
      const o = h.side === 'N' ? [1, 0, 0] : [0, 0, -1],
        k = h.side === 'N' ? [0, 0, 1] : [1, 0, 0],
        bod = (a: number, b: number, d: number) => [h.x + o[0] * a + k[0] * d, h.y + b, h.z + o[2] * a + k[2] * d],
        u0 = (i % this.sl) * this.bw,
        v0 = Math.floor(i / this.sl) * this.bh;
      for (const p of [0, 1]) {
        const a0 = (p ? MEZ / 2 : -MEZ / 2 - A) * m,
          a1 = a0 + A * m,
          b1 = (B / 2) * m,
          x0 = u0 + (p * this.bw) / 2 + 1,
          x1 = u0 + ((p + 1) * this.bw) / 2 - 1;
        for (const [a, b] of [
          [a0, -b1],
          [a1, -b1],
          [a1, b1],
          [a0, b1]
        ]) {
          P.push(...bod(a, b, 0.016));
          N.push(...k);
          U.push((a === a0 ? x0 : x1) / 2048, 1 - (b < 0 ? v0 + this.bh - 1 : v0 + 1) / H);
        }
      }
      // rám: deska za fotkami a její hrany
      const W = (SIR / 2) * m,
        V = (VYS / 2) * m,
        D = 0.012,
        c = [
          [-W, -V],
          [W, -V],
          [W, V],
          [-W, V]
        ],
        tri = (...b: number[][]) => {
          for (const q of b) rP.push(...q);
        };
      tri(bod(-W, -V, D), bod(W, -V, D), bod(W, V, D), bod(-W, -V, D), bod(W, V, D), bod(-W, V, D));
      for (let j = 0; j < 6; j++) rN.push(...k);
      c.forEach(([a, b], j) => {
        const [a2, b2] = c[(j + 1) % 4],
          s = [(b2 - b) / Math.hypot(a2 - a, b2 - b), -(a2 - a) / Math.hypot(a2 - a, b2 - b)];
        tri(bod(a, b, -0.02), bod(a2, b2, -0.02), bod(a2, b2, D), bod(a, b, -0.02), bod(a2, b2, D), bod(a, b, D));
        for (let q = 0; q < 6; q++) rN.push(o[0] * s[0], s[1], o[2] * s[0]);
      });
    });
    const g = new THREE.BufferGeometry(),
      r = new THREE.BufferGeometry(),
      at = (G: THREE.BufferGeometry, k: string, L: number[], n: number) => G.setAttribute(k, new THREE.Float32BufferAttribute(L, n));
    at(g, 'position', P, 3);
    at(g, 'normal', N, 3);
    at(g, 'uv', U, 2);
    at(r, 'position', rP, 3);
    at(r, 'normal', rN, 3);
    this.K.push({ g, r, L });
    // fotky trochu svítí samy, ať je na ně vidět i při jedné svíčce
    const mat = new THREE.MeshLambertMaterial({
        map: this.tex,
        emissive: 0xffffff,
        emissiveMap: this.tex,
        emissiveIntensity: 0.16,
        transparent: true,
        opacity: +this.hned
      }),
      ram = drevo.clone();
    ram.transparent = true;
    ram.opacity = +this.hned;
    const a = new THREE.Mesh(g, mat),
      b = new THREE.Mesh(r, ram);
    b.castShadow = false;
    this.root.add(b, a);
    this.M.push({ mat, ram });
    // stěny ostatních pokojů jsou jen po kolena: co na nich visí, s nimi zmizí
    b.onBeforeRender = () => {
      const o = mat.opacity + ((this.F.cur === room ? 1 : 0) - mat.opacity) * 0.14;
      mat.opacity = ram.opacity = o < 0.01 ? 0 : o > 0.99 ? 1 : o;
    };
  }
  /** Vlepí do rámečku fotku; `ted` = pravou. Na kartu se nahraje až `hotovo()`, ať se to neděje po jedné. */
  vlep(i: number, ted: boolean, o: CanvasImageSource) {
    const x = this.platno.getContext('2d')!;
    x.imageSmoothingQuality = 'high';
    x.drawImage(o, (i % this.sl) * this.bw + (ted ? this.bw / 2 : 0), Math.floor(i / this.sl) * this.bh, this.bw / 2, this.bh);
    this.ma.add(i * 2 + +ted);
  }
  hotovo() {
    this.tex.needsUpdate = true;
    for (const { g, r, L } of this.K) {
      const V = L.filter(([i]) => this.ma.has(i * 2) && this.ma.has(i * 2 + 1));
      g.setIndex(V.flatMap(([, q]) => [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7].map(a => q + a)));
      r.setIndex(V.flatMap(([, , q]) => Array.from({ length: 30 }, (_, a) => q + a)));
    }
  }
  /** Kde je rámeček vidět, pro značku a nápis u něj. S `nad` až nad celou sbírkou na tom kusu zdi, ať ji značka nezakrývá. */
  bod(i: number, nad = 0): [number, number, number] | null {
    const h = this.mista[Math.max(0, Math.min(i, this.mista.length - 1))];
    if (!h) return null;
    const y = nad ? Math.max(...this.mista.slice(0, nad).map(q => (q.u === h.u && q.room === h.room ? q.y : h.y))) + (VYS / 2) * this.m + 0.2 : h.y;
    return [h.x + (h.side === 'W' ? 0.2 : 0), y, h.z + (h.side === 'N' ? 0.2 : 0)];
  }
  dispose() {
    this.root.removeFromParent();
    this.root.traverse((o: any) => o.geometry?.dispose());
    for (const q of this.M) {
      q.mat.dispose();
      q.ram.dispose();
    }
    this.tex.dispose();
  }
}

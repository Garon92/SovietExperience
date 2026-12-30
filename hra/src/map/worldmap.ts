// Mapa celé země: malovaný terén (WebGL, dlaždice pečené po úrovních přiblížení) a nad ním 2D plátno s městy, cestou a hráčem.
// Data dělá tools/build-map.mjs. Souřadnice světa jsou kilometry v rovině projekce: x doprava, y dolů.
import { Earcut } from 'three/src/extras/Earcut.js';
import M from '../../assets/ussr.json';
import { CITIES, BOMBED, City, MESTO } from '../data/cities';
import { rng, hash, clamp, lerp, smooth } from '../core/rng';
// @ts-ignore písmo se balí jako data
import ptLatin from '@fontsource/pt-sans-narrow/files/pt-sans-narrow-latin-700-normal.woff2';
// @ts-ignore
import ptExt from '@fontsource/pt-sans-narrow/files/pt-sans-narrow-latin-ext-700-normal.woff2';

export interface MapState {
  here: string;
  /** kde hráč byl a kolik tam svítí: 0 tma, 1 celé město */ visited: Record<string, number>;
}
/** Pohled mapy: střed v km, měřítko a převody na obrazovku. */
export interface Pohled {
  x: number;
  y: number;
  s: number;
  W: number;
  H: number;
  /** kde na obrazovce leží střed volné plochy */ cx: number;
  cy: number;
  /** kolik bodů obrazovky má jeden pixel */ D: number;
  now: number;
  X(x: number): number;
  Y(y: number): number;
}
/** Čára po mapě v kilometrech: bod a směr podle toho, kolik je ujeto (0 až 1). */
export interface Cara {
  L: number;
  at(t: number): [number, number];
  smer(t: number): [number, number];
}
export interface WorldMap {
  update(s: MapState): void;
  /** Znovu rozmístí jména: změnilo se, na která města se ukazuje. */ rozloz(): void;
  /** Místa, o kterých se hráč právě dozvěděl. */ pridej(L: City[]): void;
  /** Jak velká tečka město zrovna je (poloměr v pixelech). */ polomer(id: string): number;
  /** Kam je slyšet: [x, y, poloměr] v km. Tam je krajina vidět, jinde je tma. */ dosah(L: number[][]): void;
  /** Jak dobře je místo slyšet, 0 až 1. */ slyset(x: number, y: number): number;
  /** Co zakrývá kraje mapy (sloupec s přijímačem): střed se posune do volného místa. */ okraj(l: number, ms?: number): void;
  /** Vynoření z tmy: 0 = nic, 1 = celá mapa. */ svit(v: number, ms?: number): void;
  /** Kde je na obloze slunce: deklinace a hodinový úhel tam, kde hráč stojí. */ slunce(dek: number, uhel: number): void;
  focus(id: string, ms?: number, s?: number): void;
  /** Ukáže body (v km) tak, aby se vešly do volné plochy. */ vejdi(L: [number, number][], ms?: number, o?: { max?: number; min?: number }): void;
  /** Oddálí na celou zemi. */ whole(ms?: number): void;
  readonly far: boolean;
  /** Kamera pro vrstvy kreslené přes mapu. */ readonly view: Pohled;
  select(id: string | null): void;
  /** Cesta k městu: po čem se jede a jak se kreslí. */ trasa(id: string): Cara | null;
  /** stops: v kterém místě cesty (0 až 1) se zastaví a počká. */ travel(
    toId: string,
    ms: number,
    stops?: { k: number; f: () => Promise<void> }[],
    /** volá se každý snímek: kde na cestě se je (0 až 1) a jestli se stojí */ prubeh?: (k: number, stoji: boolean) => void
  ): Promise<void>;
  /** Zbytek cesty uběhne tolikrát rychleji. */ pospes(kolikrat: number): void;
  resize(): void;
  destroy(): void;
}

// ───────────────────────── projekce a vzdálenosti ─────────────────────────
const RAD = Math.PI / 180,
  PJ = M.proj,
  tn = (f: number) => Math.tan(Math.PI / 4 + (f * RAD) / 2);
const cn = Math.log(Math.cos(PJ.lat1 * RAD) / Math.cos(PJ.lat2 * RAD)) / Math.log(tn(PJ.lat2) / tn(PJ.lat1)),
  cF = ((Math.cos(PJ.lat1 * RAD) * tn(PJ.lat1) ** cn) / cn) * PJ.R,
  r0 = cF / tn(PJ.lat0) ** cn;
/** Zeměpisné souřadnice → kilometry na mapě. */
export function project(lat: number, lon: number): [number, number] {
  let l = lon - PJ.lon0;
  while (l < -180) l += 360;
  while (l > 180) l -= 360;
  const r = cF / tn(lat) ** cn,
    a = cn * l * RAD;
  return [r * Math.sin(a), r * Math.cos(a) - r0];
}
export const unproject = (x: number, y: number): [number, number] => {
  const Y = y + r0,
    r = Math.hypot(x, Y);
  return [(2 * Math.atan((cF / r) ** (1 / cn)) - Math.PI / 2) / RAD, PJ.lon0 + Math.atan2(x, Y) / cn / RAD];
};
const BY = MESTO;
/** Vzdušná čára krát 1,25 (silnice nejsou rovné), v celých kilometrech. */
export function kmBetween(a: string, b: string): number {
  const A = BY[a],
    B = BY[b];
  if (!A || !B || A === B) return 0;
  const q = Math.sin(((B.lat - A.lat) * RAD) / 2) ** 2 + Math.cos(A.lat * RAD) * Math.cos(B.lat * RAD) * Math.sin(((B.lon - A.lon) * RAD) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.min(1, Math.sqrt(q))) * 1.25);
}
const POS: Record<string, [number, number]> = Object.fromEntries(CITIES.map(c => [c.id, project(c.lat, c.lon)]));
const [BX, BY0, BX1, BY1] = M.box,
  BW = BX1 - BX,
  BH = BY1 - BY0;

// ───────────────────────── čáry a plochy z dat ─────────────────────────
type P2 = [number, number];
const dec = (o: number[], k = 0) => {
  const p: P2[] = [];
  let X = 0,
    Y = 0;
  for (let i = k; i < o.length; i += 2) {
    X += o[i];
    Y += o[i + 1];
    p.push([X, Y]);
  }
  return p;
};
let OBR: P2[][] | null = null;
/**
 * Obrys Svazu po skutečném břehu. Soubor ho má zkrácený na dlouhé rovné kusy, jejich konce ale leží v podrobných
 * čarách pevniny a hranic: každá rovná hrana se tak nahradí kusem té pravé čáry.
 */
export function obrysSvazu(): P2[][] {
  if (OBR) return OBR;
  const kl = (p: P2) => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10),
    C = [...M.land.map(r => ({ L: dec(r), kruh: true })), ...M.border.map(r => ({ L: dec(r), kruh: false }))],
    kde = new Map<string, [number, number][]>();
  C.forEach(({ L }, i) =>
    L.forEach((p, j) => {
      const k = kl(p),
        q = kde.get(k);
      q ? q.push([i, j]) : kde.set(k, [[i, j]]);
    })
  );
  /** Kus čáry i od bodu a k bodu b; delší než mez není ono. */
  const kus = (i: number, a: number, b: number, d: number, mez: number): [number, P2[]] | null => {
    const L = C[i].L,
      o: P2[] = [];
    let km = 0;
    for (let j = a; ;) {
      const q = (j + d + L.length) % L.length;
      km += Math.hypot(L[q][0] - L[j][0], L[q][1] - L[j][1]);
      if (km > mez) return null;
      if (q === b) return [km, o];
      o.push(L[(j = q)]);
    }
  };
  return (OBR = M.ussr.map(r => {
    const o: P2[] = [];
    dec(r).forEach((A, n, r) => {
      const B = r[(n + 1) % r.length];
      let mez = Math.hypot(A[0] - B[0], A[1] - B[1]) * 4 + 60,
        nej: P2[] = [];
      for (const [i, a] of kde.get(kl(A)) || [])
        for (const [j, b] of kde.get(kl(B)) || [])
          if (i === j && a !== b)
            for (const d of C[i].kruh ? [1, -1] : [a < b ? 1 : -1]) {
              const q = kus(i, a, b, d, mez);
              if (q) [mez, nej] = q;
            }
      o.push(A, ...nej);
    });
    return o;
  }));
}
/** Hladká křivka přes body, krok v km, wob = neposednost (km). */
function spline(p: P2[], step: number, wob: number, seed: number, closed = false) {
  const r = rng(seed),
    n = p.length,
    o: P2[] = [],
    g = (i: number) => (closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]),
    ph = [r() * 9, r() * 9, r() * 9, r() * 9];
  let L = 0;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1),
      b = g(i),
      c = g(i + 1),
      d = g(i + 2),
      D = Math.hypot(c[0] - b[0], c[1] - b[1]),
      k = Math.max(1, Math.round(D / step)),
      T = 0.5,
      l0 = Math.hypot(b[0] - a[0], b[1] - a[1]) || D,
      l2 = Math.hypot(d[0] - c[0], d[1] - c[1]) || D;
    const m1 = [(c[0] - a[0]) * T * Math.min(1, (2 * D) / (D + l0)), (c[1] - a[1]) * T * Math.min(1, (2 * D) / (D + l0))],
      m2 = [(d[0] - b[0]) * T * Math.min(1, (2 * D) / (D + l2)), (d[1] - b[1]) * T * Math.min(1, (2 * D) / (D + l2))];
    for (let j = 0; j < k; j++) {
      const t = j / k,
        t2 = t * t,
        t3 = t2 * t,
        h1 = 2 * t3 - 3 * t2 + 1,
        h2 = t3 - 2 * t2 + t,
        h3 = -2 * t3 + 3 * t2,
        h4 = t3 - t2,
        x = h1 * b[0] + h2 * m1[0] + h3 * c[0] + h4 * m2[0],
        y = h1 * b[1] + h2 * m1[1] + h3 * c[1] + h4 * m2[1],
        s = L + t * D;
      const w =
          wob *
          Math.min(1, D / 60) *
          Math.sin(t * Math.PI) ** 0.7 *
          (Math.sin(s / 19 + ph[0]) * 0.5 + Math.sin(s / 8.3 + ph[1]) * 0.32 + Math.sin(s / 37 + ph[2]) * 0.5),
        dx = (c[0] - b[0]) / (D || 1),
        dy = (c[1] - b[1]) / (D || 1);
      o.push([x - dy * w, y + dx * w]);
    }
    L += D;
  }
  if (!closed) o.push(p[n - 1]);
  return o;
}
const soft = (p: P2[], n: number) => {
  for (; n--;)
    p = p.map((q, i) =>
      i && i < p.length - 1 ? ([(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] as P2) : q
    );
  return p;
};
let JEZERA: [P2[][], P2[][]] | null = null;
const jezera = (): [P2[][], P2[][]] =>
  (JEZERA ||= [
    M.lakes.map((r, i) => {
      const p = dec(r);
      return p.length > 40 ? p : spline(p, 9, 2.2, 50 + i, true);
    }),
    M.isles.map((r, i) => spline(dec(r), 6, 1, 5 + i, true))
  ]);
const uvnitr = (R: P2[], [x, y]: P2) => {
  let v = false;
  for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
    const [a, b] = R[i],
      [c, d] = R[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) v = !v;
  }
  return v;
};
/** Je to místo na mapě v jezeře? `o` = kolik km od břehu ještě vadí. */
export const vJezere = (p: P2, o = 0): boolean => {
  const [J, I] = jezera(),
    jo = (q: P2) => J.some(r => uvnitr(r, q)) && !I.some(r => uvnitr(r, q));
  return (
    jo(p) ||
    (o > 0 &&
      [
        [o, 0],
        [-o, 0],
        [0, o],
        [0, -o]
      ].some(([x, y]) => jo([p[0] + x, p[1] + y])))
  );
};
/** Úsečky pro GPU: [ax, ay, aw, bx, by, bw] */
const segs = (f: (add: (a: P2, aw: number, b: P2, bw: number) => void) => void) => {
  const o: number[] = [];
  f((a, aw, b, bw) => {
    o.push(a[0], a[1], aw, b[0], b[1], bw);
  });
  return new Float32Array(o);
};
interface Geo {
  land: Float32Array;
  lake: Float32Array;
  isle: Float32Array;
  ussr: Float32Array;
  coast: Float32Array;
  river: Float32Array;
  ussrL: Float32Array;
  range: Float32Array;
  rail: Float32Array;
  dead: Float32Array;
  road: Float32Array;
  border: Float32Array;
  rep: Float32Array;
}
let GEO: Geo | null = null;
function geo(): Geo {
  if (GEO) return GEO;
  const [cx0, cy0, cx1, cy1] = M.clip;
  const tris = (rs: P2[][]) => {
    const o: number[] = [];
    for (const r of rs) {
      const f = r.flat(),
        t = Earcut.triangulate(f as any, null as any);
      for (const i of t) o.push(f[i * 2], f[i * 2 + 1]);
    }
    return new Float32Array(o);
  };
  const land = M.land.map(r => dec(r)),
    ussr = obrysSvazu(),
    [lakes, isles] = jezera();
  const edge = (a: P2, b: P2) => (a[0] === b[0] && (a[0] === cx0 || a[0] === cx1)) || (a[1] === b[1] && (a[1] === cy0 || a[1] === cy1)),
    rings = (rs: P2[][], w = 0) =>
      segs(add => {
        for (const r of rs)
          for (let i = 0; i < r.length; i++) {
            const a = r[i],
              b = r[(i + 1) % r.length];
            if (!edge(a, b)) add(a, w, b, w);
          }
      });
  const along = (ls: number[][], step: number, wob: number, seed: number) =>
    segs(add =>
      ls.forEach((l, i) => {
        const p = spline(dec(l), step, wob, seed + i);
        let u = 0;
        for (let j = 1; j < p.length; j++) {
          const d = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]);
          add(p[j - 1], u, p[j], u + d);
          u += d;
        }
      })
    );
  return (GEO = {
    land: tris(land),
    lake: tris(lakes),
    isle: tris(isles),
    ussr: tris(ussr),
    coast: rings([...land, ...lakes, ...isles]),
    ussrL: rings(ussr),
    river: segs(add => {
      M.rivers.forEach((l, i) => {
        const p = soft(spline(dec(l, 2), 6, 6.5, 900 + i), 7),
          n = p.length - 1;
        for (let j = 0; j < n; j++) add(p[j], lerp(l[0], l[1], (j / n) ** 0.8), p[j + 1], lerp(l[0], l[1], ((j + 1) / n) ** 0.8));
      });
      M.dams.forEach((l, i) => {
        const p = soft(spline(dec(l, 1), 6, 2, 300 + i), 7),
          n = p.length - 1,
          w = (j: number) => l[0] * (0.35 + 0.65 * Math.sin(Math.PI * clamp((j / n) * 0.86 + 0.07)) ** 0.6) * (0.86 + 0.28 * Math.sin(j * 1.7 + i));
        for (let j = 0; j < n; j++) add(p[j], w(j), p[j + 1], w(j + 1));
      });
    }),
    range: segs(add => {
      for (const l of M.ranges) {
        const p = dec(l, 2);
        for (let j = 1; j < p.length; j++) add(p[j - 1], l[0], p[j], l[1]);
      }
    }),
    rail: along(M.rails, 14, 3.4, 40),
    dead: along(M.dead, 14, 3, 8),
    road: along(M.roads, 12, 6, 400),
    border: along(M.border, 30, 0, 1),
    rep: along(M.rep, 30, 0, 1)
  });
}
/** Přírodní pásma podle zeměpisné šířky a délky: R les · G poušť · B chlad · A pole a step. */
function biomes(w: number, h: number) {
  const LO = [18, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 192],
    c = (t: number[]) => (lon: number) => {
      let i = 0;
      while (i < LO.length - 2 && lon > LO[i + 1]) i++;
      return lerp(t[i], t[i + 1], smooth(clamp((lon - LO[i]) / (LO[i + 1] - LO[i]))));
    };
  const tree = c([70, 69, 67, 66.6, 66.6, 66.6, 67.6, 69.2, 71.6, 72, 71.6, 70.8, 70, 69, 68.2, 66, 63.5, 62.5]),
    dense = c([59, 59, 58.6, 57.8, 57, 56.6, 56.4, 55.2, 51.4, 51, 50.4, 47.5, 45, 45, 45, 45, 45, 45]),
    wood = c([47, 50.4, 52.2, 53, 53.4, 54.6, 53.8, 52, 49.6, 49, 47.6, 43, 42, 42, 42, 42, 42, 42]);
  const S = (a: number, b: number, x: number) => smooth(clamp((x - a) / (b - a))),
    blob = (la: number, lo: number, a: number, b: number, sa: number, so: number) => Math.exp(-(((la - a) / sa) ** 2 + ((lo - b) / so) ** 2)),
    o = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [la, lo] = unproject(BX + ((x + 0.5) / w) * BW, BY0 + ((y + 0.5) / h) * BH),
        t = tree(lo),
        d = dense(lo),
        f = wood(lo),
        i = (y * w + x) * 4;
      let forest =
        la > t
          ? 0.5 * (1 - S(t, t + 2.2, la))
          : la > d
            ? lerp(0.8, 0.46, S(t - 3.4, t, la))
            : la > f
              ? lerp(0.34, 0.8, S(f, d, la) ** 1.7)
              : 0.28 * S(f - 2.6, f, la);
      forest -= 0.24 * blob(la, lo, 60.5, 74, 4.5, 11);
      if (lo > 153 && lo < 166 && la < 62) forest -= 0.25;
      const desert = clamp(
        1.25 * blob(la, lo, 41.4, 61, 5.2, 10.5) +
          0.95 * blob(la, lo, 45.4, 71, 2.7, 7) +
          0.55 * blob(la, lo, 47, 49.5, 1.9, 5.5) +
          1.1 * blob(la, lo, 42.6, 103, 4, 13) +
          1.1 * blob(la, lo, 39, 83, 3.4, 9) +
          0.8 * blob(la, lo, 32.5, 57, 5, 9) +
          0.5 * blob(la, lo, 46.6, 57, 1.8, 6)
      );
      forest *= 1 - desert;
      const cold = S(59, 77, la + (lo > 95 ? 3.4 * S(95, 128, lo) : lo < 50 ? -2.6 * S(50, 30, lo) : 0)),
        field = S(f + 4.5, f + 0.5, la) * S(43.5, 47, la) * (lo < 88 ? 1 : lo > 112 && lo < 134 ? 0.7 : 0.25) * (1 - desert);
      o[i] = 255 * clamp(forest);
      o[i + 1] = 255 * desert;
      o[i + 2] = 255 * cold;
      o[i + 3] = 255 * clamp(field);
    }
  return o;
}
/** Dlaždicový šum na mraky a mlhu: R, G = obláčky, B = zrno, A = cáry. */
let BIO: Uint8Array | null = null;
const bio = () => (BIO ??= biomes(240, 158));
let NOI: Uint8Array | null = null;
const noi = () => (NOI ??= noise());
function noise(n = 256) {
  const r = rng(1986),
    D = new Uint8Array(n * n * 4),
    oct = (fx: number, fy = fx) => {
      const g = Float32Array.from({ length: fx * fy }, () => r());
      return (x: number, y: number) => {
        const u = (x / n) * fx,
          v = (y / n) * fy,
          i = Math.floor(u),
          j = Math.floor(v),
          a = smooth(u - i),
          b = smooth(v - j),
          G = (p: number, q: number) => g[(q % fy) * fx + (p % fx)];
        return lerp(lerp(G(i, j), G(i + 1, j), a), lerp(G(i, j + 1), G(i + 1, j + 1), a), b);
      };
    };
  const f = (a: number) => {
      const o = [oct(a), oct(a * 2), oct(a * 4), oct(a * 8), oct(a * 16)];
      return (x: number, y: number) => o[0](x, y) * 0.4 + o[1](x, y) * 0.27 + o[2](x, y) * 0.17 + o[3](x, y) * 0.1 + o[4](x, y) * 0.06;
    },
    A = f(3),
    B = f(4),
    C = oct(128),
    E = [oct(6, 24), oct(12, 60)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      D[i] = 255 * A(x, y);
      D[i + 1] = 255 * B(x, y);
      D[i + 2] = 255 * C(x, y);
      D[i + 3] = 255 * (E[0](x, y) * 0.6 + E[1](x, y) * 0.4);
    }
  return D;
}

// ───────────────────────── shadery ─────────────────────────
const H = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`,
  HASH = `
vec2 h2(ivec2 p){ uvec2 v=uvec2(p+50000); v=v*1664525u+1013904223u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; return vec2(v)*(1./4294967295.); }
`,
  GRAD = (w: string) => `
float gn(vec2 x){ ivec2 i=ivec2(floor(x)); vec2 f=fract(x), u=f*f*f*(f*(f*6.-15.)+10.); vec2 a=h2(i${w})*2.-1., b=h2(i+ivec2(1,0)${w})*2.-1., c=h2(i+ivec2(0,1)${w})*2.-1., e=h2(i+ivec2(1,1)${w})*2.-1.; return mix(mix(dot(a,f),dot(b,f-vec2(1,0)),u.x),mix(dot(c,f-vec2(0,1)),dot(e,f-1.),u.x),u.y); }
`,
  NOISE =
    HASH +
    `
uniform sampler2D tQ; vec2 tn(vec2 x){ return texture(tQ,x*.03125).xy; }
const mat2 RO=mat2(.8,.6,-.6,.8);
float fb(vec2 p,float l,float m,float g,int n){ float s=0.,a=1.; for(int i=0;i<n;i++){ if(l<m) break; s+=a*tn(p/l+float(i)*17.3).x; p=RO*p; l*=.49; a*=g; } return s; }
`;
const VQ = H + `in vec2 q; out vec2 v; uniform vec4 V; void main(){ v=q*.5+.5; gl_Position=vec4(q*V.xy+V.zw,0,1); }`;
const S = {
  // úsečky: vzdálenost, pohoří, skvrny a vzor kolejí; skládá se přes MAX
  seg: [
    H +
      `in vec2 q; in vec3 a,b; uniform vec4 V; uniform float R,mn; uniform int mode; out vec2 p; flat out vec3 A,B;
    void main(){ vec2 d=b.xy-a.xy; float L=length(d); d=L>1e-3?d/L:vec2(1,0); float w=mode==0?R+max(max(a.z,b.z)*.5,mn):mode==1||mode==2?a.z:R; vec2 c=q.x<0.?a.xy-d*w:b.xy+d*w; c+=vec2(-d.y,d.x)*q.y*w; p=c; A=a; B=b; gl_Position=vec4(c*V.xy+V.zw,0,1); }`,
    H +
      `in vec2 p; flat in vec3 A,B; uniform float R,mn,px; uniform int mode; out vec4 o;
    void main(){ vec2 e=B.xy-A.xy,g=p-A.xy; float L=dot(e,e),t=L>1e-6?clamp(dot(g,e)/L,0.,1.):0.,d=length(g-e*t);
      if(mode==0) o=vec4(.5-.5*(d-(mn<0.?0.:max(mix(A.z,B.z,t)*.5,mn)))/R);
      else if(mode==1){ float x=d/A.z; o=vec4(B.z*pow(max(0.,1.-x*x),1.6)); }
      else if(mode==2){ float x=d/A.z; o=vec4(B.z*smoothstep(1.,0.,x)); }
      else { float al=dot(g,e)/max(L,1e-6),ov=max(-al,al-1.)*sqrt(L)/px,u=mix(A.z,B.z,al)/px, x=d/px;
        if(mode==3){ float c=abs(fract(u/9.)-.5)*9.; o=vec4(max(1.-smoothstep(.45,1.05,x),ov>.3?0.:(1.-smoothstep(.5,1.,c))*(1.-smoothstep(2.6,3.2,x)))); }
        else if(mode==4) o=vec4((1.-smoothstep(.4,1.,x))*step(fract(u/8.),.5)*.62);
        else if(mode==5) o=vec4(exp(-x*x/3.4));
        else if(mode==6){ float c=fract(u/15.); o=vec4((1.-smoothstep(.55,1.25,x))*max(step(c,.62),1.-smoothstep(.04,.07,abs(c-.81)))); }
        else o=vec4((1.-smoothstep(.3,.9,x))*step(fract(u/5.),.5)*.45); } }`
  ],
  fill: [
    H + `in vec2 a; uniform vec4 V; void main(){ gl_Position=vec4(a*V.xy+V.zw,0,1); }`,
    H + `uniform float c; out vec4 o; void main(){ o=vec4(c); }`
  ],
  // znaménko: + pevnina, − voda
  sign: [
    VQ,
    H +
      `uniform sampler2D t; out vec4 o; void main(){ vec4 a=texelFetch(t,ivec2(gl_FragCoord.xy),0); float d=(.5-a.r)*2.; o=vec4(.5+.5*(a.a>.5?d:-d),a.g,a.b,a.a); }`
  ],
  // opakovatelný šum: 32 × 32 buněk, dva nezávislé kanály
  noi: [VQ, H + HASH + GRAD('&31') + `in vec2 v; out vec4 o; void main(){ vec2 x=v*32.; o=vec4(gn(x),gn(fract(v+vec2(.37,.71))*32.),0,1); }`],
  // 1. průchod: hmota (výška, les, voda, sníh)
  mass: [
    VQ,
    H +
      NOISE +
      GRAD('') +
      `in vec2 v; out vec4 o; uniform vec4 rc,fr,bx; uniform float k,u,R; uniform sampler2D tF,tG,tB,tL;
    void main(){ vec2 p=rc.xy+v*rc.zw; float m=k*2.6;
      vec2 W=tn(p/190.)*90.+tn(p/58.+9.1)*30.;
      vec4 b=texture(tB,(p+W-bx.xy)*bx.zw), g=texture(tG,(p+W*.42+tn(p/24.+3.7)*17.+tn(p/7.3+1.3)*6.-bx.xy)*bx.zw);
      vec2 c=vec2(0); float l=38.,a=5.2; for(int i=0;i<6;i++){ if(l<k*3.) break; c+=tn(p/l+float(i)*7.3)*a; l*=.42; a*=.5; }
      c+=tn(p/(u*10.))*u*1.7;
      vec4 f=texture(tF,(p+c-fr.xy)/fr.zw); float sc=(f.r-.5)*2.*R, rv=(f.g-.5)*2.*R; if(rv>u*2.) rv=min(rv,(.30-tn(p/vec2(5.6,4.7)+3.3).x-tn(p/2.1).x*.25)*7.); float wet=max(-sc,rv);
      float env=g.g, h=0., pr=1., A=1.; l=150.; vec2 q=p+W*.25;
      if(env>.015){ for(int i=0;i<11;i++){ if(l<m) break; float r=1.-abs(gn(q/l+float(i)*11.9))*2.3; r=max(r,0.); r*=r; h+=l*.30*A*r*pr; pr=mix(1.,clamp(r*1.5,0.,1.),.8); q=RO*q; l*=.47; A*=.93; } h*=env; }
      float alt=h/40.; h+=fb(p,120.,m,.5,8)*7.*(1.-.6*b.g); h*=smoothstep(-6.,18.,-wet);
      float fn=0.; l=260.; a=.62; q=p; for(int i=0;i<12;i++){ if(l<m) break; fn+=a*tn(q/l+float(i)*5.7).x; q=RO*q; l*=.47; a*=.7; }
      float fo=fn*1.2+(b.r*2.-1.)*.62-smoothstep(.20,.56,alt)*1.5+smoothstep(.05,.25,env)*smoothstep(.62,.3,alt)*(1.-b.b)*.42*(1.-.8*b.g)-smoothstep(2.6,.6,-wet/u)*.8; fo-=1.7*smoothstep(.20,.46,texture(tL,v).a+tn(p/(u*9.)).x*.16)*smoothstep(3.2,1.7,u);
      float sn=b.b*1.75-1.02+fb(p+300.,150.,m,.68,10)*1.3*smoothstep(.24,.58,b.b)+alt*(.2+.8*b.b)+smoothstep(.44,.95,alt)*1.3*(1.-.25*b.g);
      if(wet>0.&&-sc>=rv-u*.8) fo=-3.; else if(wet>0.) fo=-1.;
      o=vec4(h,fo,wet,sn); }`
  ],
  // 2. průchod: malba
  paint: [
    VQ,
    H +
      NOISE +
      `in vec2 v; out vec4 o; uniform vec4 rc,ar,bx,cr[8]; uniform float k,u,ts,lv; uniform int nc; uniform sampler2D tA,tG,tB,tL;
    const vec2 LI=vec2(.67,.74);
    vec4 A(vec2 p){ return texture(tA,(p-ar.xy)/ar.zw); }
    float sst(float a,float b,float x){ return smoothstep(a,b,x); }
    // tah štětcem: střed, náhoda, poloha v tahu
    void brush(vec2 p,float sz,float an,vec2 shp,out vec2 c0,out vec2 r0,out vec2 l0){ vec2 q=p/sz,i=floor(q),ax=vec2(cos(an),sin(an)); float best=-1.; c0=p; r0=vec2(.5); l0=vec2(0);
      for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ vec2 g=i+vec2(x,y),r=h2(ivec2(g)),d=q-g-r,l=vec2(dot(d,ax),dot(d,vec2(-ax.y,ax.x)))/shp; l.y+=l.x*l.x*(r.x-.5)*.8; float m=dot(l,l),pr=fract(r.x*7.7+r.y*3.31); if(m<1.&&pr>best){ best=pr; c0=(g+r)*sz; r0=r; l0=l; } } }
    // nejbližší dvě buňky: vzdálenost k hraně, střed, náhoda
    vec4 cell(vec2 q,out vec2 id){ vec2 i=floor(q); float a=9.,b=9.; vec2 c0=vec2(0); id=vec2(0); for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=i+vec2(x,y),r=h2(ivec2(g)+311),c=g+.1+.8*r; float d=length(q-c); if(d<a){ b=a; a=d; c0=c; id=r; } else if(d<b) b=d; } return vec4(b-a,a,q-c0); }
    void main(){ vec2 p=rc.xy+v*rc.zw; vec4 m=A(p); float wet=m.b,sea=sst(-1.6,-2.6,m.g);
      vec2 W=tn(p/190.)*90.+tn(p/58.+9.1)*30.;
      vec4 b=texture(tB,(p+W-bx.xy)*bx.zw),g=texture(tG,(p-bx.xy)*bx.zw),L=texture(tL,(p-ar.xy)/ar.zw); float env=texture(tG,(p+W*.42+tn(p/24.+3.7)*17.+tn(p/7.3+1.3)*6.-bx.xy)*bx.zw).g,US=(g.r-.5)*1400.,lo=sst(2.6,.7,u);
      vec2 gr=vec2(A(p+vec2(k,0)).r-A(p-vec2(k,0)).r,A(p+vec2(0,k)).r-A(p-vec2(0,k)).r)/(2.*k); float lit=dot(gr,LI),s=lit/(.5+abs(lit)),wa=sst(-.5,.5,wet/k);
      float wn=tn(p/(u*80.)).x,an=mix(-.5+wn*2.6,wn*.5,wa); vec2 pc,rd,bl; brush(p,u*mix(4.6,7.,wa),an,mix(vec2(1.7,.62),vec2(1.9,.5),wa),pc,rd,bl); vec2 pm=mix(p,pc,.8);
      float g1=tn(p/(u*1.5)).x,g2=tn(p/(u*3.3)+9.).x,imp=(dot(bl,vec2(-.35,-.9))*sst(.25,1.,dot(bl,bl)))*.5+tn(vec2(bl.x*1.3+rd.x*40.,bl.y*4.+rd.y*40.)).x*.55;
      vec3 col; float bre=0.;
      if(wa<1.){
        float n1=fb(pm,170.,u*6.,.6,5),n2=fb(pm+500.,u*64.,u*5.,.62,4),n3=fb(pm-900.,u*30.,u*4.,.6,3),li=fb(mix(p,pc,.35)+77.,u*38.,u*2.4,.68,5),dm=fb(p-333.,u*17.,u*2.,.7,4);
        vec3 e=mix(vec3(.475,.435,.345),vec3(.325,.332,.238),sst(-.3,.34,n1+n2*.5)); e=mix(e,vec3(.262,.232,.182),sst(.05,.5,n2*.8-n3*.5)*.7);
        e=mix(e,mix(vec3(.515,.462,.315),vec3(.405,.375,.25),sst(-.25,.3,n2)),b.a*.6);
        // pole: shluky lánů, mezi nimi louky
        float lf=sst(1.6,.5,u); if(lf>0.&&b.a>.12){ vec2 rq=(p+W*.16)/54.,id; vec4 z=cell(rq,id); float has=step(id.y,.36+.34*b.a)*sst(.03,.30,z.x+n3*.35+g2*.03); if(has>0.){ float fa=id.x*3.14; vec2 q=mat2(cos(fa),sin(fa),-sin(fa),cos(fa))*z.zw*54.+tn(p/11.).x*1.1; vec2 fz=mix(vec2(6.,4.2),vec2(12.,6.4),fract(id.x*7.)); float row=floor(q.y/fz.y); q.x+=h2(ivec2(row,int(id.y*99.))).x*fz.x; vec2 fc=vec2(floor(q.x/fz.x),row),fr=h2(ivec2(fc)+int(id.y*999.)),ff=fract(vec2(q.x/fz.x,q.y/fz.y)),ed=min(ff,1.-ff)*fz/u; float on=step(.26,fr.x)*sst(.02,.20,b.a-.42+n1*.6)*lf*has;
          vec3 f1=fr.y<.24?vec3(.268,.226,.172):fr.y<.5?vec3(.505,.452,.30):fr.y<.76?vec3(.318,.345,.205):vec3(.43,.395,.285); f1*=1.+.12*sin(q.y/(u*.42))*sst(.9,.3,u)+(fr.x-.6)*.14; float ex=min(ed.x,ed.y); f1=mix(f1,e*1.05,.36); e=mix(e,f1,on*.66*sst(.0,1.3,ex+g2*.9)); e*=1.-.20*on*exp(-ex*ex*.8); } }
        // písek a takyry
        float dz=sst(.12,.6,b.g+n2*.18); vec3 ds=mix(vec3(.555,.495,.385),vec3(.415,.355,.275),sst(-.28,.34,n1+n3*.4)); ds=mix(ds,vec3(.65,.615,.52),sst(.12,.42,n2)*.6); float du=tn(vec2(dot(p+W*.4,vec2(.8,.6))/(u*6.),dot(p+W*.4,vec2(-.6,.8))/(u*34.))).x; ds*=1.+du*.42*sst(.0,.3,-n2+.15); e=mix(e,ds,dz);
        vec2 ci; float dry=max(dz*.9,b.a*.35)*sst(.12,.34,n2+n3*.4); if(dry>.02){ vec4 z=cell(p/(u*8.5)+g2*.12,ci); e=mix(e,vec3(.66,.61,.50)*(.9+ci.x*.2),dry*.55); e*=1.-.55*dry*sst(.13,.02,z.x); }
        // tundra
        float td=sst(.30,.62,b.b+n1*.14)*sst(.62,.3,b.r); e=mix(e,mix(vec3(.385,.38,.315),vec3(.335,.262,.195),sst(-.05,.4,n3+n2*.3)),td*.85); e=mix(e,vec3(.20,.265,.265),td*sst(.26,.33,li-n1*.2)*sst(.25,.05,env)*.85);
        float rk=sst(.06,.36,env+n3*.10+g2*.03); e=mix(e,mix(vec3(.415,.40,.37),vec3(.275,.262,.248),sst(-.2,.3,n3+g2*.3)),rk*.92);
        // lišejník, hlína, drobné skvrny
        e=mix(e,e*1.26+.03,sst(.13,.2,li)*(1.-td)*.75); e=mix(e,e*vec3(.60,.62,.56),sst(.15,.26,dm-li*.4)*.8); e*=1.+(rd.x-.5)*.17+imp*.20+g1*.13+g2*.10;
        e=mix(e*vec3(.44,.48,.58),e*vec3(1.5,1.42,1.24),.5+.5*s);
        // zástavba kolem měst
        float ur=sst(.22,.50,L.a+g2*.10+n3*.10)*sst(3.2,1.7,u); if(ur>0.){ float gs=mix(3.,5.2,sst(1.2,.2,u)); vec2 q=mat2(.93,.37,-.37,.93)*(p+W*.03)/(u*gs),hc=floor(q),hr=h2(ivec2(hc)+1961),hd=(q-hc-.5)*gs; e=mix(e,mix(vec3(.265,.248,.222),vec3(.185,.172,.158),sst(.4,.9,L.a)),ur*.82); if(hr.x<.18+.62*ur){ vec2 hs=gs*(hr.y<.35?vec2(.42,.17):hr.y<.6?vec2(.17,.42):vec2(.26+.12*hr.y,.30)); float si=max(abs(hd.x)-hs.x,abs(hd.y)-hs.y),sj=max(abs(hd.x-.9)-hs.x,abs(hd.y-1.)-hs.y); e*=1.-.55*sst(.5,-.2,sj)*ur; float rr=fract(hr.x*41.); vec3 rf=rr<.34?vec3(.44,.425,.39):rr<.62?vec3(.335,.32,.30):rr<.82?vec3(.40,.262,.195):vec3(.55,.525,.46); e=mix(e,rf*(hd.x*.6+hd.y<0.?1.16:.76),sst(.45,-.2,si)*ur); } }
        // osady
        if(u<1.1){ vec2 q=p/27.,i=floor(q); for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 c=i+vec2(x,y),r=h2(ivec2(c)+4242); if(r.x>.18+.42*b.a+.12*b.r-.3*b.b-.3*b.g) continue; c=(c+.2+.6*h2(ivec2(c)+99))*27.; vec4 ac=A(c); vec2 d=(p-c)/u; float D=length(d),RR=mix(5.,11.,sst(1.,.2,u))*(.7+.6*r.y); if(D>RR*1.5) continue; float a=r.y*6.28; d=mat2(cos(a),sin(a),-sin(a),cos(a))*d; float gs=mix(2.6,3.9,sst(1.,.2,u)); vec2 hc=floor(d/gs),hr=h2(ivec2(hc)+ivec2(r*999.)),hd=(d/gs-hc-.5)*gs; e*=1.-.30*sst(RR*1.5,RR*.3,D+g2*3.); if(hr.x<.62&&length((hc+.5)*gs)<RR){ vec2 hs=gs*vec2(.27+.17*hr.y,.22+.12*fract(hr.x*9.)); float si=max(abs(hd.x)-hs.x,abs(hd.y)-hs.y),sj=max(abs(hd.x-.7)-hs.x,abs(hd.y-.7)-hs.y); e*=1.-.55*sst(.45,-.1,sj); vec3 rf=hr.y<.4?vec3(.36,.33,.29):hr.y<.7?vec3(.40,.25,.185):vec3(.50,.47,.40); rf*=hd.x+hd.y<0.?1.18:.74; e=mix(e,rf,sst(.4,-.15,si)); } } }
        // krátery
        for(int i=0;i<nc;i++){ vec2 q=(p-cr[i].xy)/cr[i].z; float d=length(q)*(1.+.3*tn(normalize(q+1e-4)*2.4+cr[i].w).x+g2*.10); if(d<3.4){ float ry=tn(vec2(atan(q.y,q.x)*2.2+cr[i].w,d*.4)).x; e*=1.-.62*sst(3.2,.9,d+ry*1.7); e=mix(e,vec3(.12,.105,.09),sst(1.,.75,d)*.8); float bw=dot(q,LI); e+=vec3(.30,.26,.20)*sst(.45,.95,d)*sst(1.25,1.,d)*sst(-.1,.8,bw)+vec3(.17,.15,.12)*sst(.95,1.06,d)*sst(1.5,1.1,d)*sst(.2,-.8,bw); e=mix(e,vec3(.19,.24,.22),sst(.5,.36,d)*.8); } }
        // sníh
        float sn=sst(-.03,.10,m.a+g2*.16+(rd.y-.5)*.18+li*.34-sst(.35,1.1,abs(lit))*.5-max(s,0.)*.12); vec3 sc=mix(vec3(.335,.395,.455),vec3(.735,.742,.71),clamp(.5+.72*s,0.,1.))*(1.+g1*.08+(rd.x-.5)*.11+imp*.12); sc=mix(sc,vec3(.50,.495,.46),sst(.02,.45,n2)*.5); e=mix(e,sc,sn*.86);
        // bahno na břehu
        float ld=-wet/u; e=mix(e,vec3(.50,.462,.375)*(1.+g2*.25),sst(3.6,.3,ld)*(1.-sn)*.5*sst(1.8,.6,u)); e*=1.-.34*exp(-max(ld,0.)/1.);
        col=e;
        // cesty, koleje, hranice, saze kolem měst
        float wr=sst(-.55,.1,tn(p/(u*7.)).x+g1*.25); col=mix(col,vec3(.175,.158,.14),L.b*(.5+.3*wr)); col=mix(col,col*vec3(.50,.48,.47),L.a*.42*(1.-.5*sst(.2,-.3,li))); col=mix(col,vec3(.10,.088,.075),L.r*(.5+.42*wr)*mix(1.,.62,sst(2.,5.,u))); col=mix(col,vec3(.60,.20,.14),L.g*mix(.32+.45*wr,.55+.4*wr,sst(1.6,4.,u)));
        // stromy: smrky na severu, listnáče na jihu; řada za řadou odshora
        float cs=u*ts,sh=sst(-.03,.2,A(p-LI*u*ts*.75).g); col*=1.-.36*sh*(1.-L.r*.5); col=mix(col,vec3(.115,.125,.085),sst(.02,.22,m.g)*.72);
        float cm=fb(p+70.,u*54.,u*6.,.6,3),pc2=sst(.10,.5,b.b+b.r*.42+cm*.3); vec2 cq=p/cs,cc=floor(cq);
        vec3 fc=mix(vec3(.118,.135,.092),vec3(.20,.212,.128),sst(-.3,.36,cm)); fc=mix(fc,vec3(.255,.21,.145),sst(.16,.46,-cm+n1*.3)*.7); fc=mix(fc,vec3(.125,.158,.142),sst(.2,.6,b.b)*.55); fc*=1.+.55*tn(p/430.+3.).x+.4*tn(p/160.+8.).x; fc*=mix(vec3(.55,.60,.70),vec3(1.55,1.48,1.28),.5+.5*s);
        for(int y=-1;y<=2;y++)for(int x=-1;x<=1;x++){ vec2 c=cc+vec2(x,y),r=h2(ivec2(c)+7777); c+=.08+.84*r; float f=A(c*cs).g+(r.x-.5)*.26; if(f<0.) continue; vec2 q=cq-c; float big=.82+.42*fract(r.x*13.); q/=big; float aa=k/cs*1.1/big; vec3 tc=fc*(.80+.5*fract(r.y*17.));
          vec2 sq=(q-vec2(.42,-.02))/vec2(.62,.27); col*=1.-.42*sst(1.,.4,length(sq));
          if(fract(r.x*31.7)<pc2){ float ty=-q.y/1.62,hw=.45*(1.-ty)*(.78+.36*fract(ty*3.2)); if(ty>-.03&&ty<1.){ float al=sst(aa,-aa,abs(q.x)-hw); vec3 t2=tc*(q.x<-.03?1.30:.66)*(.72+.5*ty); t2=mix(t2,vec3(.66,.69,.69),sn*sst(.35,-.1,q.x/max(hw,.05))*sst(.25,.75,fract(ty*3.2+.2))*.8); col=mix(col,t2,al*.97); } }
          else { vec2 d=q-vec2(0,-.52); float R=.5+.1*tn(d*5.+r*50.).x,D=length(d); float al=sst(aa,-aa,D-R),li2=dot(d,-LI)/R; vec3 t2=tc*(.95+.62*li2)*vec3(1.08,1.04,.94); t2=mix(t2,vec3(.64,.66,.655),sn*sst(.0,.6,li2)*.75); col=mix(col,t2,al*.97); } }
      }
      if(wa>0.){ float w=wet/u,wm=A(pc).b/u,dp=clamp(1.-g.b*2.,0.,1.)*sea,st=fb(vec2(p.x,p.y*3.6)+W*.1,u*44.,u*3.4,.62,4),rv=1.-sea,thin=sst(1.6,.5,u);
        vec3 wc=mix(vec3(.335,.415,.40),vec3(.235,.335,.345),sst(0.,mix(5.,13.,sea),max(w,wm)+st*6.)); wc=mix(wc,vec3(.128,.198,.225),sst(.12,1.,dp+st*.2)*.92); wc=mix(wc,vec3(.33,.415,.405),rv*mix(.85,.35,thin));
        wc*=1.+st*.30+(rd.x-.5)*.16+imp*.15+g2*.05; wc=mix(wc,wc*1.32+.02,sst(.24,.42,st)*.35);
        vec2 id; float ic=sst(.84,1.04,b.b+st*.12+tn(p/170.).x*.34+tn(p/60.).x*.12)*sea; if(ic>.01){ float iz=.7+.6*step(0.,tn(p/(u*90.)).x); vec4 z=cell(p/(u*13.*iz)+W*.004+g2*.07,id); float fl=sst(.05,.13,z.x)*step(id.x,ic*.92); wc*=1.-.3*ic; wc=mix(wc,mix(vec3(.31,.385,.42),vec3(.50,.55,.555),.5-.5*dot(z.zw,LI)*1.4+(id.y-.5)*.4)*(1.+imp*.16+g2*.1),fl*.8); }
        // na severu stojí u břehu led: vcelku, místy prasklý, a dál od pevniny se láme na kry
        float fi=sst(.38,.54,b.b+st*.10)*sea; if(fi>.01){ float si=max(20.+38.*(.5+tn(p/52.+5.).x)+tn(p/11.).x*9.,5.),pa=fi*sst(1.14,.70,dp*160./si+g2*.10),ce=sst(.62,.92,pa); vec2 i2,i3;
          vec4 z2=cell(p/(u*88.)+tn(p/(u*46.))*.5+W*.004,i2),z3=cell(p/(u*17.)+tn(p/(u*30.))*.35+W*.004,i3); float kr=(1.-sst(.004,.020,z2.x))*sst(-.12,.25,tn(p/(u*130.)+7.).x);
          vec3 lc=mix(vec3(.47,.535,.575),vec3(.70,.725,.715),clamp(.5+tn(p/(u*30.)).x*1.1+(i2.y-.5)*.16,0.,1.))*(1.+g1*.06+imp*.10)*(1.-.36*kr*ce); wc=mix(wc,lc,max(ce,sst(.05,.14,z3.x)*step(i3.x,pa*1.1)*.9)*.86); }
        // tištěný břeh: tenká linka a zblízka dvě slabší dál na vodě
        bre=sea*(exp(-w*w/mix(2.4,.9,sst(0.,2.,lv)))+sst(1.,3.,lv)*(.34*exp(-pow((w-4.5)/.8,2.))+.17*exp(-pow((w-9.)/.9,2.))))*mix(1.,.3,sst(60.,320.,-US));
        wc*=1.-mix(.22,.60,max(sea,thin))*exp(-max(w,0.)/mix(.9,1.5,sea)); col=mix(col,wc,wa); }
      // sousedé mizí do tmy
      float nb=tn(p/170.).x*80.+tn(p/60.).x*30.,ou=sst(0.,1.,clamp((-US+nb)/620.,0.,1.)),ed=sst(8.,-30.,US)*(1.-wa); float lu=dot(col,vec3(.3,.55,.15)); col=mix(col,vec3(lu)*vec3(.98,.95,.92),ed*.5); col*=mix(1.,.72,ed)*mix(1.,mix(.10,.24,wa),ou);
      // papír: přehyby, pokrčení, kolečka od sklenic, zrno
      vec2 fo=(p-bx.xy)*bx.zw*vec2(4.,3.)+tn(p/340.)*.012; vec2 fi=round(fo),fd=(fo-fi)/vec2(4.,3.)/bx.zw/u; fi=step(vec2(.5),fi)*step(fi,vec2(3.5,2.5)); float wv=tn(p/(u*16.)).x*.6+tn(p/(u*4.)).x*.5; vec2 cz=exp(-fd*fd/1.5)*fi,cw=exp(-abs(fd)/30.)*sign(fd)*fi; col*=1.-(cw.x+cw.y)*.05; col=mix(col,vec3(.60,.55,.44)*(.35+.65*lu*1.8),clamp((cz.x+cz.y)*(.12+wv*1.5+tn(p/(u*120.)).x*.8),0.,1.)*.34);
      vec2 wi; vec4 wz=cell(p/(u*210.)+W*.001,wi); col*=1.+dot(wz.zw,wi-.5)*.26-.05*exp(-wz.x*wz.x*5200.);
      for(int i=0;i<3;i++){ vec3 c=i==0?vec3(-2650.,1250.,300.):i==1?vec3(1750.,-900.,350.):vec3(3150.,1500.,250.); vec2 q=p-c.xy; float d=length(q)+tn(p/90.).x*9.,a=.35+.65*sst(-.3,.3,tn(normalize(q)*1.7+float(i)*9.).x); col*=1.-vec3(.10,.15,.22)*(exp(-pow((d-c.z)/9.,2.))*a*1.3+sst(c.z,c.z-60.,d)*.22); }
      col*=1.+(h2(ivec2(floor(p/k))).x-.5)*.055; lu=dot(col,vec3(.3,.56,.14)); col=mix(vec3(lu),col,.90)*vec3(1.03,1.,.95);
      // v průhlednosti si dlaždice nese čáru břehu: svítí i tam, kam noc oko nepustí
      o=vec4(col,1.-bre*.9); }`
  ],
  // skládání na obrazovku: malovaný terén v noci. Vidět je jen to, kam dosáhne rádio, a barvy vrací krajině až svítící města.
  comp: [
    H +
      `in vec2 q; uniform vec4 V,tr,sr; out vec2 v,p; void main(){ vec2 a=q*.5+.5; p=tr.xy+a*tr.zw; v=sr.xy+a*sr.zw; gl_Position=vec4(p*V.xy+V.zw,0,1); }`,
    H +
      `in vec2 v,p; out vec4 o; uniform sampler2D tT,tN,tS,tO,tR; uniform vec4 bx,tk,pj,sl; uniform vec2 res; uniform float al,tm,ms,rm,z;
    float N(vec2 a,float f,vec2 d,int c){ return mix(texture(tN,a+d)[c],texture(tN,a*2.+d)[c],f); }
    void main(){ float lz=log2(z*1000.),f=fract(lz); vec2 q=p*exp2(floor(lz))/1000./760.,d=vec2(tm*.0040,tm*.0013),e=min(p-bx.xy,bx.xy+1./bx.zw-p),uv=(p-bx.xy)*bx.zw;
      vec4 t0=texture(tT,v); vec3 c=t0.rgb; float far=smoothstep(.62,.16,z);
      float wl=N(q*.37+.6,f,d*.35,0); mat2 r1=mat2(.80,.60,-.60,.80),r2=mat2(.36,-.93,.93,.36); float w0=N(r1*q*1.25+.31,f,-d*.7,1),w1=N(r2*q*2.7+(vec2(w0,wl)-.5)*.45+.17,f,d*.9,0),cl=N(r2*q*.9+(wl-.5)*.3,f,d,0);
      vec2 sp=uv+vec2(w0-.5,w1-.5)*.012; vec4 st=mix(texture(tO,sp),texture(tS,sp),ms); vec2 rf=texture(tR,uv).rg; float sg=mix(rf.g,rf.r,rm);
      // kde je zrovna den: slunce obchází zemi a mez noci jde s ním
      float R=length(vec2(p.x,p.y+pj.x)),la=2.*atan(pow(pj.y/R,pj.z))-1.5707963,lo=pj.w+atan(p.x,p.y+pj.x)*pj.z,sn=sin(la)*sl.x+cos(la)*sl.y*cos(sl.z+lo),den=smoothstep(-.09,.30,sn);
      // měsíční světlo: z barev zbude studený stín, reliéf zůstane
      float lu=dot(c,vec3(.3,.56,.14)),vi=smoothstep(0.,.60,sg); vec3 n=mix(vec3(lu),c,.34)*mix(vec3(.50,.68,1.05),vec3(.74,.86,1.02),den); n*=.60+1.05*lu;
      n*=mix(mix(.105,.20,den),mix(.50,.86,den),vi)*mix(1.,1.35,far);
      n+=vec3(.016,.027,.046)*vi*(1.-.5*den);
      // mraky a mlha tam, kam nic nedosáhne
      float fs=smoothstep(.42,.72,w0*.55+w1*.45+(wl-.5)*.85); n*=1.-.34*smoothstep(.46,.68,cl); n=mix(n,vec3(.022,.032,.047)*(1.+1.4*den),fs*(1.-vi)*.72);
      n+=vec3(.42,.36,.27)*(1.-t0.a)*(1.-.4*den);
      // rádiové vlny: řídké kruhy běží od každého zdroje ven a slábnou
      float w=pow(.5+.5*sin((1.-sg)*40.-tm*1.25),14.)*smoothstep(0.,.16,sg)*smoothstep(1.,.55,sg); n+=vec3(.085,.062,.028)*w*(1.-.6*den);
      // záření: mdlá zeleň, která dýchá
      float ra=st.r*(.35+1.1*smoothstep(.32,.70,w0*.6+w1*.4)); n+=vec3(.012,.040,.006)*ra*(.40+.60*vi)*(1.+.12*sin(tm*1.7+p.x*.01));
      // svítící města: pod lampami se krajině vrátí barvy
      float g=st.g*(1.-.45*den); n=mix(n,c*vec3(1.80,1.14,.62)*(.42+.80*g),clamp(g*1.15,0.,.92)); n+=vec3(.150,.072,.019)*g*g;
      // světlo toho, kdo je zrovna na cestě
      float td=length(p-tk.xy); n+=(c*vec3(1.5,1.02,.6)*.85+vec3(.05,.026,.008))*tk.w*exp(-td*td/(tk.z*tk.z));
      // okraj země se ztratí ve tmě
      float ed=smoothstep(-20.,420.,min(e.x,e.y)+(texture(tN,p/4200.).r-.5)*420.); n*=ed*ed; n+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
      o=vec4(n*al,al); }`
  ]
};

// ───────────────────────── terén ve WebGL ─────────────────────────
const T = 512,
  FM = 64,
  AM = 16,
  FS = T + 2 * FM,
  AS = T + 2 * AM,
  S0 = 0.16,
  LMAX = 6,
  GW = 1200,
  GH = Math.round((GW * BH) / BW),
  /** mřížka doslechu */ SW = 320,
  SH = Math.round((SW * BH) / BW);
type Rect = [number, number, number, number];
interface Tex {
  t: WebGLTexture;
  f: WebGLFramebuffer;
  w: number;
  h: number;
}
interface Tile {
  t: Tex;
  used: number;
  born: number;
  L: number;
}
interface Prog {
  p: WebGLProgram;
  u: Record<string, WebGLUniformLocation | null>;
  ok: boolean;
}
/** Krátery kolem vybombardovaných měst: [x, y, poloměr, semínko] v km. */
const CRAT = BOMBED.flatMap(id => {
  const r = rng('kráter ' + id),
    [x, y] = POS[id];
  return Array.from({ length: 4 }, (_, i) => {
    const a = r() * 6.28,
      d = r.f(16, 58);
    return [x + Math.cos(a) * d, y + Math.sin(a) * d, r.f(3.4, 7.5) * (i ? 1 : 1.35), r() * 90];
  });
});
/** Saze a zástavba kolem měst. */
const SOOT = new Float32Array(CITIES.flatMap(c => [...POS[c.id], 1, ...POS[c.id], 0.35 + c.pop * 0.11]));
class Terrain {
  gl: WebGL2RenderingContext;
  P = {} as Record<keyof typeof S, Prog>;
  free: Tex[] = [];
  g = geo();
  half: boolean;
  corner: WebGLBuffer;
  inst: WebGLBuffer;
  vq: WebGLVertexArrayObject;
  vs: WebGLVertexArrayObject;
  mesh: Record<string, [WebGLVertexArrayObject, number]> = {};
  F1: Tex;
  F2: Tex;
  FS: Tex;
  A: Tex;
  G: Tex;
  Q: Tex;
  B: WebGLTexture;
  N: WebGLTexture;
  tick = 0;
  baked = 0;
  par3: any;
  base = 0;
  constructor(
    public cv: HTMLCanvasElement,
    public dpr: number,
    public cap: number
  ) {
    const gl = (this.gl = cv.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance'
    })!);
    if (!gl) throw new Error('bez WebGL2');
    this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.par3 = gl.getExtension('KHR_parallel_shader_compile');
    for (const k in S) {
      const p = gl.createProgram()!;
      (S as any)[k].forEach((src: string, i: number) => {
        const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(p, s);
      });
      gl.bindAttribLocation(p, 0, 'q');
      gl.bindAttribLocation(p, 1, 'a');
      gl.bindAttribLocation(p, 2, 'b');
      gl.linkProgram(p);
      (this.P as any)[k] = { p, u: {}, ok: false };
    }
    const buf = (d: Float32Array) => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      return b;
    };
    this.corner = buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    this.vq = gl.createVertexArray()!;
    gl.bindVertexArray(this.vq);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.vs = gl.createVertexArray()!;
    gl.bindVertexArray(this.vs);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.inst = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
    for (const i of [1, 2]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, (i - 1) * 12);
      gl.vertexAttribDivisor(i, 1);
    }
    for (const k of ['land', 'lake', 'isle', 'ussr'] as const) {
      const v = gl.createVertexArray()!;
      gl.bindVertexArray(v);
      buf(this.g[k]);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
      this.mesh[k] = [v, this.g[k].length / 2];
    }
    gl.bindVertexArray(null);
    this.F1 = this.tex(FS, FS, true);
    this.FS = this.tex(FS, FS, true);
    this.F2 = this.tex(AS, AS);
    this.A = this.tex(AS, AS, true);
    this.G = this.tex(GW, GH, true);
    this.Q = this.tex(512, 512, true);
    gl.bindTexture(gl.TEXTURE_2D, this.Q.t);
    this.par(true);
    this.B = this.data(240, 158, bio(), false);
    this.N = this.data(256, 256, noi(), true);
  }
  /** Jsou shadery přeložené? (ptá se bez čekání) */
  ready() {
    return !this.par3 || Object.values(this.P).every(p => this.gl.getProgramParameter(p.p, this.par3.COMPLETION_STATUS_KHR));
  }
  /** Podklad pro celý svět: vzdálenost k hranici SSSR, pohoří, vzdálenost od pevniny. */
  start() {
    const gl = this.gl,
      R: Rect = [BX, BY0, BW, BH],
      G0 = this.tex(GW, GH, true);
    this.pass('noi', this.Q, {});
    this.to(G0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.fill('ussr', R, 1);
    this.segs('ussrL', R, 700, 0, -1, 1, 0);
    this.segs('range', R, 300, 1, 0, 2, 0);
    this.segs('coast', R, 160, 0, -1, 4, 0);
    this.pass('sign', this.G, { t: G0.t });
    gl.deleteTexture(G0.t);
    gl.deleteFramebuffer(G0.f);
  }
  use(k: keyof typeof S) {
    const gl = this.gl,
      P = this.P[k];
    if (!P.ok) {
      if (!gl.getProgramParameter(P.p, gl.LINK_STATUS))
        throw new Error(
          k +
            ': ' +
            (gl.getProgramInfoLog(P.p) || '') +
            gl
              .getAttachedShaders(P.p)!
              .map(s => gl.getShaderInfoLog(s))
              .join('\n')
        );
      for (let i = 0, n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const a = gl.getActiveUniform(P.p, i)!;
        P.u[a.name] = gl.getUniformLocation(P.p, a.name);
      }
      P.ok = true;
    }
    gl.useProgram(P.p);
    return P.u;
  }
  tex(w: number, h: number, half = false): Tex {
    const gl = this.gl,
      t = gl.createTexture()!,
      f = gl.createFramebuffer()!;
    half &&= this.half;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, half ? gl.RGBA16F : gl.RGBA8, w, h);
    this.par(false);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }
  par(rep: boolean, mip = false) {
    const gl = this.gl;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  }
  data(w: number, h: number, d: Uint8Array, rep: boolean) {
    const gl = this.gl,
      t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
    if (rep) gl.generateMipmap(gl.TEXTURE_2D);
    this.par(rep, rep);
    return t;
  }
  to(t: Tex) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f);
    gl.viewport(0, 0, t.w, t.h);
  }
  bindT(u: Record<string, any>, o: Record<string, any>) {
    const gl = this.gl;
    let n = 0;
    for (const k in o) {
      const v = o[k],
        l = u[k];
      if (l === undefined) continue;
      if (typeof v === 'number') gl.uniform1f(l, v);
      else if (Array.isArray(v)) (gl as any)['uniform' + v.length + 'fv'](l, v);
      else {
        gl.activeTexture(gl.TEXTURE0 + n);
        gl.bindTexture(gl.TEXTURE_2D, v);
        gl.uniform1i(l, n++);
      }
    }
  }
  pass(k: keyof typeof S, t: Tex, o: Record<string, any>) {
    const gl = this.gl;
    this.to(t);
    gl.disable(gl.BLEND);
    const u = this.use(k);
    gl.uniform4f(u.V, 1, 1, 0, 0);
    this.bindT(u, o);
    gl.bindVertexArray(this.vq);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  view(l: WebGLUniformLocation | null, R: Rect) {
    this.gl.uniform4f(l, 2 / R[2], 2 / R[3], -1 - (2 * R[0]) / R[2], -1 - (2 * R[1]) / R[3]);
  }
  fill(k: string, R: Rect, c: number) {
    const gl = this.gl,
      u = this.use('fill');
    gl.disable(gl.BLEND);
    gl.colorMask(false, false, false, true);
    this.view(u.V, R);
    gl.uniform1f(u.c, c);
    gl.bindVertexArray(this.mesh[k][0]);
    gl.drawArrays(gl.TRIANGLES, 0, this.mesh[k][1]);
    gl.colorMask(true, true, true, true);
  }
  tmp = new Float32Array(6 * 4000);
  /** Úsečky v dosahu obdélníku R nakreslí do kanálů mask (bity RGBA) přes MAX. */
  segs(k: keyof Geo | Float32Array, R: Rect, rg: number, mode: number, mn: number, mask: number, px: number) {
    const gl = this.gl,
      s = typeof k === 'string' ? this.g[k] : k,
      x0 = R[0] - rg,
      y0 = R[1] - rg,
      x1 = R[0] + R[2] + rg,
      y1 = R[1] + R[3] + rg;
    let n = 0,
      o = this.tmp;
    for (let i = 0; i < s.length; i += 6) {
      const ax = s[i],
        ay = s[i + 1],
        bx = s[i + 3],
        by = s[i + 4];
      if ((ax < x0 && bx < x0) || (ax > x1 && bx > x1) || (ay < y0 && by < y0) || (ay > y1 && by > y1)) continue;
      if (n + 6 > o.length) {
        const q = new Float32Array(o.length * 2);
        q.set(o);
        this.tmp = o = q;
      }
      for (let j = 0; j < 6; j++) o[n++] = s[i + j];
    }
    if (!n) return;
    const u = this.use('seg');
    this.view(u.V, R);
    gl.uniform1f(u.R, rg);
    gl.uniform1f(u.mn, mn);
    gl.uniform1f(u.px, px);
    gl.uniform1i(u.mode, mode);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.MAX);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.colorMask(!!(mask & 1), !!(mask & 2), !!(mask & 4), !!(mask & 8));
    gl.bindVertexArray(this.vs);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
    gl.bufferData(gl.ARRAY_BUFFER, o.subarray(0, n), gl.STREAM_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n / 6);
    gl.colorMask(true, true, true, true);
    gl.blendEquation(gl.FUNC_ADD);
  }
  /** Upeče jednu dlaždici terénu. */
  bake(L: number, i: number, j: number): Tile {
    const gl = this.gl,
      sc = S0 * 2 ** L,
      k = 1 / sc,
      u = k * this.dpr,
      w = T * k,
      X = BX + i * w,
      Y = BY0 + j * w,
      rc: Rect = [X, Y, w, w],
      fr: Rect = [X - FM * k, Y - FM * k, FS * k, FS * k],
      ar: Rect = [X - AM * k, Y - AM * k, AS * k, AS * k],
      bx = [BX, BY0, 1 / BW, 1 / BH],
      rg = (L < 2 ? 26 : L < 3 ? 40 : 60) * k;
    this.to(this.F1);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.fill('land', fr, 1);
    this.fill('lake', fr, 0);
    this.fill('isle', fr, 1);
    this.segs('coast', fr, rg, 0, -1, 1, 0);
    this.segs('river', fr, rg, 0, u * 0.62, 2, 0);
    this.pass('sign', this.FS, { t: this.F1.t });
    this.to(this.F2);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (let q = 0; q < CITIES.length; q++)
      SOOT[q * 6 + 2] = SOOT[q * 6 + 5] * 20 + Math.min(u, 1.2) * (9 + CITIES[q].pop * 7) + Math.max(0, u - 1.2) * (2 + CITIES[q].pop * 1.6);
    this.segs(SOOT, ar, 80, 2, 0, 8, 1);
    this.segs('road', ar, 6 * u, 5, 0, 4, u * clamp(0.5 + L * 0.22, 0.6, 1.7));
    this.segs('rail', ar, 6 * u, 3, 0, 1, u * clamp(0.52 + L * 0.12, 0.6, 1.2));
    this.segs('dead', ar, 6 * u, 4, 0, 1, u);
    this.segs('rep', ar, 4 * u, 7, 0, 2, u);
    this.segs('border', ar, 5 * u, 6, 0, 2, u * clamp(0.6 + L * 0.14, 0.7, 1.5));
    this.pass('mass', this.A, { rc: ar, fr, bx, k, u, R: rg, tF: this.FS.t, tQ: this.Q.t, tG: this.G.t, tB: this.B, tL: this.F2.t });
    const t = this.free.pop() || this.tex(T, T);
    const cr = CRAT.filter(c => c[0] > X - 60 && c[0] < X + w + 60 && c[1] > Y - 60 && c[1] < Y + w + 60).slice(0, 8),
      pu = this.use('paint');
    gl.uniform1i(pu.nc, cr.length);
    if (cr.length) gl.uniform4fv(pu['cr[0]'], new Float32Array(cr.flat()));
    this.pass('paint', t, { rc, ar, bx, k, u, ts: 2.7 + L * 0.55, lv: L, tQ: this.Q.t, tA: this.A.t, tG: this.G.t, tB: this.B, tL: this.F2.t });
    this.baked++;
    return { t, used: this.tick, born: 0, L };
  }
  /** Dlaždice, které je v okně vidět na úrovni L: [i, j] */
  cells(L: number, v: Rect) {
    const w = T / (S0 * 2 ** L),
      nx = Math.ceil(BW / w),
      ny = Math.ceil(BH / w),
      o: [number, number][] = [];
    for (let j = Math.max(0, Math.floor((v[1] - BY0) / w)); j < ny && BY0 + j * w < v[1] + v[3]; j++)
      for (let i = Math.max(0, Math.floor((v[0] - BX) / w)); i < nx && BX + i * w < v[0] + v[2]; i++) o.push([i, j]);
    return o;
  }
  St: [Tex, Tex] | null = null;
  /** Stav světa do malé textury: R záření, G teplo rozsvícených měst. */
  state(blobs: [Float32Array, Float32Array]) {
    const gl = this.gl,
      R: Rect = [BX, BY0, BW, BH];
    this.St ??= [this.tex(480, 316), this.tex(480, 316)];
    const [a, b] = this.St;
    this.St = [b, a];
    this.to(b);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    blobs.forEach((s, i) => this.segs(s, R, 900, 2, 0, 1 << i, 1));
  }
  Rt: WebGLTexture | null = null;
  /** Kam je slyšet: R teď, G předtím, ať se to prolne. */
  slech(d: Float32Array) {
    const gl = this.gl;
    if (!this.Rt) {
      this.Rt = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, this.Rt);
      this.par(false);
    } else gl.bindTexture(gl.TEXTURE_2D, this.Rt);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, SW, SH, 0, gl.RG, gl.FLOAT, d);
  }
  key = (L: number, i: number, j: number) => L * 1e6 + i * 1000 + j;
  get(L: number, i: number, j: number) {
    const t = this.map.get(this.key(L, i, j));
    if (t) t.used = this.tick;
    return t;
  }
  map = new Map<number, Tile>();
  put(L: number, i: number, j: number, now: number) {
    const t = this.bake(L, i, j);
    t.born = now;
    this.map.set(this.key(L, i, j), t);
    return t;
  }
  /** Uvolní nejdéle nepoužité dlaždice (základní úroveň zůstává). */
  trim() {
    if (this.map.size <= this.cap) return;
    const e = [...this.map].filter(([, t]) => t.L !== this.base && t.used < this.tick - 2).sort((a, b) => a[1].used - b[1].used);
    for (const [k, t] of e.slice(0, this.map.size - this.cap)) {
      this.map.delete(k);
      this.free.push(t.t);
    }
    while (this.free.length > 12) {
      const t = this.free.pop()!;
      this.gl.deleteTexture(t.t);
      this.gl.deleteFramebuffer(t.f);
    }
  }
  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

// ───────────────────────── jmenovky a světla měst (2D) ─────────────────────────
type Ctx = CanvasRenderingContext2D;
/** Obrázek z mezipaměti; ox, oy = bod, který sedí na zadaném místě. */
interface Spr {
  c: HTMLCanvasElement;
  w: number;
  h: number;
  ox: number;
  oy: number;
}
const mk = (w: number, h: number, d: number, f: (g: Ctx) => void, ox = w / 2, oy = h / 2): Spr => {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * d);
  c.height = Math.ceil(h * d);
  const g = c.getContext('2d')!;
  g.scale(d, d);
  f(g);
  return { c, w: c.width / d, h: c.height / d, ox, oy };
};
const PIS = '"PT Sans Narrow","Arial Narrow",sans-serif';
let mctx: Ctx | null = null;
const TW = new Map<string, number>();
/** Šířka jména; stačí změřit jednou pro 100 px. */
const textW = (s: string, f: number) => {
  let w = TW.get(s);
  if (w === undefined) {
    mctx ??= document.createElement('canvas').getContext('2d')!;
    mctx.font = `700 100px ${PIS}`;
    TW.set(s, (w = mctx.measureText(s).width / 100));
  }
  return w * f;
};
/** Jméno s tmavým obrysem, ať je čitelné nad světly i nad sněhem. */
const label = (txt: string, f: number, d: number, col: string) =>
  mk(textW(txt, f) + 10, f * 1.5, d, g => {
    g.font = `700 ${f}px ${PIS}`;
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = f * 0.26;
    g.strokeStyle = 'rgba(4,7,11,.86)';
    g.strokeText(txt, 5, f * 0.77);
    g.fillStyle = col;
    g.fillText(txt, 5, f * 0.77);
  });
/** Rozsvícené město z výšky: hrst teplých oken podél ulic, uprostřed hustěji. Velikost 1 až 5, šest podob. */
function mesto(u: number, sem: number): Spr {
  const Rr = 10 + u * 7,
    W = Rr * 5;
  return mk(W, W, 2, x => {
    const r = rng(sem * 31 + u * 7),
      gs = () => r() + r() + r() + r() - 2,
      n = 26 + u * 52,
      ulic = 3 + (sem % 3),
      a0 = r() * 3;
    x.translate(W / 2, W / 2);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, Rr * 2.4);
    g.addColorStop(0, `rgba(255,190,104,${0.32 + 0.06 * u})`);
    g.addColorStop(0.32, `rgba(255,156,66,${0.12 + 0.02 * u})`);
    g.addColorStop(1, 'rgba(255,140,50,0)');
    x.fillStyle = g;
    x.fillRect(-W / 2, -W / 2, W, W);
    for (let i = 0; i < n; i++) {
      const e = 0.5 + r() * 0.95,
        w = Math.abs(gs()) * 1.2,
        an = r() < 0.55 ? a0 + (r.int(0, ulic * 2 - 1) * Math.PI) / ulic + (gs() * 0.1) / (w + 0.3) : r() * 6.283;
      x.fillStyle =
        r() < 0.86 ? `rgba(255,${(190 + r() * 48) | 0},${(112 + r() * 70) | 0},${0.5 + r() * 0.5})` : `rgba(206,222,255,${0.35 + r() * 0.4})`;
      x.fillRect(Math.cos(an) * w * Rr, Math.sin(an) * w * Rr * 0.82, e, e);
    }
  });
}

// ───────────────────────── nárys: rychlý podklad, než se namaluje terén (a náhrada bez WebGL2) ─────────────────────────
function sketch(w: number) {
  const k = w / BW,
    h = Math.round(BH * k),
    c = document.createElement('canvas'),
    g = c.getContext('2d')!,
    B = bio(),
    r = rng(77);
  c.width = w;
  c.height = h;
  const path = (rs: number[][]) => {
    const p = new Path2D();
    for (const a of rs) {
      dec(a).forEach(([x, y], i) => (i ? p.lineTo((x - BX) * k, (y - BY0) * k) : p.moveTo((x - BX) * k, (y - BY0) * k)));
      p.closePath();
    }
    return p;
  };
  const land = path(M.land),
    lakes = path(M.lakes),
    small = (f: (i: number) => number[]) => {
      const q = document.createElement('canvas');
      q.width = 240;
      q.height = 158;
      const z = q.getContext('2d')!,
        D = z.createImageData(240, 158);
      for (let i = 0; i < 240 * 158; i++) {
        const v = f(i * 4);
        D.data[i * 4] = v[0];
        D.data[i * 4 + 1] = v[1];
        D.data[i * 4 + 2] = v[2];
        D.data[i * 4 + 3] = v[3] ?? 255;
      }
      z.putImageData(D, 0, 0);
      return q;
    };
  const col = (i: number) => {
    const f = smooth(clamp((B[i] / 255) * 1.9 - 0.45)),
      d = clamp(B[i + 1] / 170),
      n = smooth(clamp((B[i + 2] / 255) * 2.6 - 1.25));
    return [0, 1, 2].map(j => lerp(lerp(lerp([98, 92, 68][j], [112, 101, 80][j], d), [30, 34, 23][j], f), [112, 117, 119][j], n));
  };
  g.fillStyle = '#121b20';
  g.fillRect(0, 0, w, h);
  g.lineJoin = 'round';
  for (let q = 40; q > 2; q -= 4) {
    g.lineWidth = (q * w) / 1600;
    g.strokeStyle = 'rgba(66,98,100,.07)';
    g.stroke(land);
  }
  g.save();
  g.clip(land);
  g.drawImage(small(col), 0, 0, w, h);
  for (let i = 0; i < w * 4; i++) {
    const x = r(),
      y = r(),
      j = (Math.floor(y * 158) * 240 + Math.floor(x * 240)) * 4,
      v = col(j),
      m = r.f(0.55, 1.4),
      z = (r.f(1.2, 5.2) * w) / 1600;
    g.fillStyle = `rgba(${(v[0] * m) | 0},${(v[1] * m) | 0},${(v[2] * m) | 0},.42)`;
    g.beginPath();
    g.ellipse(x * w, y * h, z * 1.5, z * 0.55, r.f(-0.9, 0.3), 0, 7);
    g.fill();
  }
  for (const l of M.ranges)
    dec(l, 2).forEach(([x, y], i, p) => {
      if (!i) return;
      for (let q = 0; q < 14; q++) {
        const t = r(),
          X = (lerp(p[i - 1][0], x, t) - BX) * k + r.f(-1, 1) * l[0] * k * 0.4,
          Y = (lerp(p[i - 1][1], y, t) - BY0) * k + r.f(-1, 1) * l[0] * k * 0.4,
          z = (r.f(2, 6) * w) / 1600;
        g.fillStyle = 'rgba(150,140,120,.5)';
        g.beginPath();
        g.moveTo(X, Y - z);
        g.lineTo(X - z, Y + z * 0.6);
        g.lineTo(X, Y + z * 0.4);
        g.fill();
        g.fillStyle = 'rgba(38,36,36,.6)';
        g.beginPath();
        g.moveTo(X, Y - z);
        g.lineTo(X + z, Y + z * 0.6);
        g.lineTo(X, Y + z * 0.4);
        g.fill();
      }
    });
  g.strokeStyle = 'rgba(78,104,104,.8)';
  for (const l of M.rivers) {
    g.lineWidth = Math.max(0.8, l[1] * k * 0.8);
    g.beginPath();
    dec(l, 2).forEach(([x, y]) => g.lineTo((x - BX) * k, (y - BY0) * k));
    g.stroke();
  }
  g.fillStyle = '#3b5659';
  g.fill(lakes, 'evenodd');
  g.restore();
  g.lineWidth = 1;
  g.strokeStyle = 'rgba(10,14,16,.65)';
  g.stroke(land);
  const m = document.createElement('canvas');
  m.width = 240;
  m.height = 158;
  const z = m.getContext('2d')!;
  z.fillStyle = 'rgba(8,8,8,.86)';
  z.fillRect(0, 0, 240, 158);
  z.globalCompositeOperation = 'destination-out';
  z.scale(240 / w, 158 / h);
  z.lineWidth = w / 60;
  z.lineJoin = 'round';
  const U = path(M.ussr);
  z.stroke(U);
  z.fill(U);
  g.imageSmoothingQuality = 'high';
  g.save();
  g.clip(land);
  g.drawImage(m, 0, 0, w, h);
  g.restore();
  // stejná noc, jakou pak udělá shader
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = '#1c2836';
  g.fillRect(0, 0, w, h);
  return c;
}

// ───────────────────────── ovládání a kreslení ─────────────────────────
let fonts: Promise<unknown> | null = null,
  fontOk = false,
  SK: HTMLCanvasElement | null = null,
  SPRD = 0;
const SPR = new Map<string, Spr & { t: number }>();
/** Ve hře už písmo je; mapa sama (zkušebna) si ho natáhne. */
const loadFonts = () =>
  (fonts ??= Promise.all(
    [
      [ptLatin, 'U+0000-00FF,U+2000-206F'],
      [ptExt, 'U+0100-02BA,U+1E00-1EFF']
    ].map(async ([src, unicodeRange]) => {
      const f = new FontFace('PT Sans Narrow', `url(${src})`, { unicodeRange, weight: '700' });
      document.fonts.add(await f.load());
    })
  ).catch(() => 0));
/** Města, která zná každý: jejich jméno je vidět i z dálky. */
const FIRST = [
  'moskva',
  'leningrad',
  'kyjev',
  'novosibirsk',
  'taskent',
  'sverdlovsk',
  'vladivostok',
  'baku',
  'minsk',
  'alma-ata',
  'jakutsk',
  'murmansk',
  'norilsk',
  'irkutsk',
  'tbilisi',
  'magadan',
  'chabarovsk',
  'krasnojarsk',
  'petropavlovsk-kamcatskij',
  'archangelsk',
  'riga',
  'vorkuta',
  'magnitogorsk',
  'toljatti',
  'bajkonur',
  'pripjat'
];
const RAD_KM: Record<string, [number, number]> = {
  pripjat: [150, 1],
  cernobyl: [130, 0.9],
  'semipalatinsk-21': [170, 1],
  'belusja-guba': [170, 0.95],
  'celjabinsk-40': [150, 1]
};
/** Obdélník, do kterého se vejde celý Svaz (km). */
const UB = (() => {
  let a = 1e9,
    b = 1e9,
    c = -1e9,
    d = -1e9;
  for (const r of M.ussr)
    for (const [x, y] of dec(r)) {
      a = Math.min(a, x);
      b = Math.min(b, y);
      c = Math.max(c, x);
      d = Math.max(d, y);
    }
  return [a, b, c, d];
})();
interface Node {
  c: City;
  x: number;
  y: number;
  /** jak brzy se na mapě ukáže jméno */ imp: number;
  /** rozsvíceno 0–1, byl jsem tu, doslech 0–1 */ lit: number;
  byl: boolean;
  sg: number;
  /** poloměr tečky a její dojezd k cíli */ R: number;
  r: number;
  /** vidět jméno: cíl a skutečnost */ lt: number;
  la: number;
  side: number;
  f: number;
  ls: Spr | null;
  lf: number;
  /** jak hustě je kolem nasvíceno */ hus: number;
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2),
  out = (t: number) => 1 - (1 - t) ** 3,
  /** rozjezd a dojezd toho, kdo cestuje */ jizda = (t: number) =>
    t < 0.12 ? (t * t) / 0.24 / 0.88 : t > 0.88 ? 1 - (1 - t) ** 2 / 0.24 / 0.88 : (t - 0.06) / 0.88;
/** Čára přes body v km. */
export function lomena(P: P2[]): Cara {
  const D = [0];
  for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = D[D.length - 1] || 1,
    kde = (t: number) => {
      const d = clamp(t) * L;
      let a = 1,
        b = P.length - 1;
      while (a < b) {
        const m = (a + b) >> 1;
        if (D[m] < d) a = m + 1;
        else b = m;
      }
      return [a, (d - D[a - 1]) / (D[a] - D[a - 1] || 1)];
    };
  return {
    L,
    at(t) {
      const [i, u] = kde(t);
      return P.length < 2 ? P[0] : [lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u)];
    },
    smer(t) {
      const [i] = kde(t);
      if (P.length < 2) return [1, 0];
      const x = P[i][0] - P[i - 1][0],
        y = P[i][1] - P[i - 1][1],
        q = Math.hypot(x, y) || 1;
      return [x / q, y / q];
    }
  };
}
/** Mírně prohnutá cesta mezi dvěma místy: rovná čára by vypadala jako let. */
export function oblouk(a: P2, b: P2): Cara {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    k = 0.085 * (dx >= 0 ? 1 : -1),
    mx = (a[0] + b[0]) / 2 + dy * k,
    my = (a[1] + b[1]) / 2 - dx * k;
  return lomena(
    Array.from({ length: 33 }, (_, i) => {
      const t = i / 32,
        u = 1 - t;
      return [u * u * a[0] + 2 * u * t * mx + t * t * b[0], u * u * a[1] + 2 * u * t * my + t * t * b[1]] as P2;
    })
  );
}

export function createWorldMap(
  host: HTMLElement,
  o: {
    state: MapState;
    onPick(id: string, km: number): void;
    /** myš najela na město, nebo z něj sjela */ onHover?(id: string | null): void;
    /** malá místa navíc */ extra?: City[];
    /** města, která na mapě nejsou */ bez?(id: string): boolean;
    /** kde hráč bydlí: na mapě má svítící okno */ doma?(): string;
    /** obdélníky [x0,y0,x1,y1] v pixelech při daném měřítku, kam se nesmí psát jména měst */ stitky?(k: number): number[][];
    /** města, na která zrovna něco ukazuje (hlas, cena, zakázka): jsou vidět i se jménem při každém přiblížení */ treba?(k: number): Set<string>;
    /** pod městy: hranice, koleje, dosah */ pod?(g: Ctx, v: Pohled): void;
    /** nad městy: hlasy, trasy, odznaky */ nad?(g: Ctx, v: Pohled): void;
    /** vlastní věci na mapě, na které jde ukázat; vrátí jejich jméno */ zasah?(x: number, y: number): string | null;
    /** jak velké je to, co mapa nekreslí sama: o tolik se odsune jméno */ kolem?(id: string): number;
    /** po čem se tam jede */ cara?(from: string, to: string): P2[] | null;
    /** kdo cestuje: kreslí se do bodu 0,0 */ poutnik?(g: Ctx, smer: P2, now: number): void;
    /** patří šipky na klávesnici mapě? (u přijímače jimi hráč ladí) */ sipky?(): boolean;
  }
): WorldMap {
  performance.mark('mapa:start');
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  const root = document.createElement('div'),
    cg = document.createElement('canvas'),
    c2 = document.createElement('canvas'),
    css = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block';
  cg.style.cssText = c2.style.cssText = css;
  c2.style.pointerEvents = 'none';
  root.className = 'wmr';
  root.style.cssText =
    'position:absolute;inset:0;overflow:hidden;background:#04070b;cursor:grab;outline:none;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent';
  root.append(cg, c2);
  host.prepend(root);
  const g = c2.getContext('2d')!,
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
    touchy = matchMedia('(pointer: coarse)').matches;
  let W = 0,
    H = 0,
    D = 1,
    dG = 1,
    terr: Terrain | null = null,
    raw: Terrain | null = null,
    S: MapState = o.state,
    dead = false,
    raf = 0,
    tLast = 0,
    tDraw = 0,
    dirty = true,
    first = true,
    slow = 16;
  const cam = { x: 0, y: 0, s: 1 };
  let sMin = 0.1,
    sMax = 5,
    cur = -1,
    lay = 0,
    ms = 1,
    /** prolnutí doslechu */ rm = 1,
    /** co vlevo zakrývá mapu, a kam to dojíždí */ okL = 0,
    okA: null | { a: number; b: number; t0: number; ms: number } = null,
    slun = [0, 1, Math.PI, 0];
  let sel: string | null = null,
    selT = 0,
    hover: string | null = null,
    hovT = 0,
    trip: null | {
      from: string;
      to: string;
      t0: number;
      ms: number;
      k: number;
      c: Cara;
      res: () => void;
      st?: { k: number; f: () => Promise<void> }[];
      stoji?: boolean;
      prubeh?: (k: number, stoji: boolean) => void;
    } = null;
  let fly: null | { a: number[]; b: number[]; t0: number; ms: number } = null,
    zoom: null | { s: number; px: number; py: number } = null,
    vx = 0,
    vy = 0;
  const keys = new Set<string>(),
    pts = new Map<number, P2>();
  const uzel = (c: City): Node => {
    const f = FIRST.indexOf(c.id),
      p = (POS[c.id] ||= project(c.lat, c.lon));
    return {
      c,
      x: p[0],
      y: p[1],
      imp: c.id.includes('~') ? 0.4 : (f < 0 ? c.pop : Math.max(c.pop + 0.8, 4.8) - f * 0.004) + Math.min(0.9, (c.n || 4) / 230),
      lit: 0,
      byl: false,
      sg: 0,
      R: 0,
      r: 0,
      lt: 0,
      la: 0,
      side: 0,
      f: 13,
      ls: null,
      lf: 13,
      hus: 1
    };
  };
  const N: Node[] = [...CITIES.filter(c => !o.bez?.(c.id)), ...(o.extra || [])].map(uzel),
    ND: Record<string, Node> = Object.fromEntries(N.map(n => [n.c.id, n]));
  const spr = SPR,
    cap = touchy ? 340 : 620;
  let qEnd = 0;
  /** Obrázek z mezipaměti; když je na snímek vyčerpaný příděl, vrátí null. */
  const sprite = (k: string, make: () => Spr) => {
    let s = spr.get(k);
    if (!s) {
      if (performance.now() > qEnd) return null;
      s = Object.assign(make(), { t: 0 });
      spr.set(k, s);
      if (spr.size > cap) {
        const e = [...spr].sort((a, b) => a[1].t - b[1].t),
          old = tLast - 1500;
        for (const [q] of e.slice(0, (cap / 3) | 0)) if (q !== k) spr.delete(q);
        for (const n of N) if (n.ls && (n.ls as any).t < old) n.ls = null;
      }
    }
    s.t = tLast;
    return s;
  };
  /** Na celé body obrazovky, jinak by se písmo při posunu rozmazalo. */
  const px = (v: number) => Math.round(v * D) / D,
    put = (s: Spr, x: number, y: number, k = 1, a = 1) => {
      if (a <= 0.01) return;
      g.globalAlpha = a;
      if (k === 1) g.drawImage(s.c, px(x - s.ox), px(y - s.oy), s.w, s.h);
      else g.drawImage(s.c, x - s.ox * k, y - s.oy * k, s.w * k, s.h * k);
      g.globalAlpha = 1;
    };

  // — stav světa —
  let zdr: number[][] = [];
  /** Doslech v bodě: kužele zdrojů se sčítají hladce, ať mezi nimi nejsou hrany. */
  const slyset = (x: number, y: number) => {
    let q = 1;
    for (const [a, b, r] of zdr) q *= 1 - clamp(1.25 - (1.25 * Math.hypot(x - a, y - b)) / r);
    return 1 - q;
  };
  const pole = new Float32Array(SW * SH * 2);
  let poleOd = false;
  const dosah = (L: number[][]) => {
    zdr = L;
    const kx = BW / SW,
      ky = BH / SH;
    // co platilo doteď, se prolne do nového
    for (let i = 0; i < pole.length; i += 2) {
      pole[i + 1] = lerp(pole[i + 1], pole[i], rm);
      pole[i] = 1;
    }
    for (const [a, b, r] of L) {
      const x0 = Math.max(0, Math.floor((a - r - BX) / kx - 0.5)),
        x1 = Math.min(SW - 1, Math.ceil((a + r - BX) / kx)),
        y0 = Math.max(0, Math.floor((b - r - BY0) / ky - 0.5)),
        y1 = Math.min(SH - 1, Math.ceil((b + r - BY0) / ky));
      for (let j = y0; j <= y1; j++) {
        const dy = BY0 + (j + 0.5) * ky - b;
        for (let i = x0; i <= x1; i++) {
          const dx = BX + (i + 0.5) * kx - a,
            v = 1.25 - (1.25 * Math.sqrt(dx * dx + dy * dy)) / r;
          if (v > 0) pole[(j * SW + i) * 2] *= 1 - (v > 1 ? 1 : v);
        }
      }
    }
    for (let i = 0; i < pole.length; i += 2) pole[i] = 1 - pole[i];
    if (!poleOd) for (let i = 0; i < pole.length; i += 2) pole[i + 1] = pole[i];
    poleOd = true;
    rm = 0;
    for (const n of N) n.sg = slyset(n.x, n.y);
    terr?.slech(pole);
    lay = 0;
    wake();
  };
  const look = () => {
    for (const n of N) {
      const l = clamp(S.visited[n.c.id] || 0),
        b = n.c.id in S.visited;
      if (l !== n.lit || b !== n.byl) n.ls = null;
      n.lit = l;
      n.byl = b;
    }
    husS = 0;
    lay = 0;
    dirty = true;
    if (!terr) return;
    const rad: number[] = [],
      warm: number[] = [],
      add = (a: number[], id: string, r: number, v: number) => a.push(...POS[id], r, ...POS[id], v);
    for (const c of CITIES) if (c.tags.includes('jadro')) add(rad, c.id, ...(RAD_KM[c.id] || [95, 0.62]));
    for (const id of BOMBED) add(rad, id, 130, 0.85);
    // teplo jen tam, kde se svítí; čím větší město, tím dál dosáhne
    for (const n of N) if (n.lit > 0) add(warm, n.c.id, (70 + 16 * Math.sqrt(n.c.n || 4)) * (0.55 + 0.45 * n.lit), 0.25 + 0.75 * n.lit);
    terr.state([new Float32Array(rad), new Float32Array(warm)]);
  };

  // — kamera —
  const cx = () => okL + (W - okL) / 2,
    cy = () => H / 2,
    lim = () => {
      const ax = (c: number, v: number, a: number, b: number) => {
        const m = (a + b) / 2,
          q = Math.max(0, (b - a) / 2 - v * 0.27);
        return clamp(c, m - q, m + q);
      };
      cam.s = clamp(cam.s, sMin, sMax);
      cam.x = ax(cam.x, (W - okL) / cam.s, UB[0], UB[2]);
      cam.y = ax(cam.y, H / cam.s, UB[1], UB[3]);
    };
  const sx = (x: number) => (x - cam.x) * cam.s + cx(),
    sy = (y: number) => (y - cam.y) * cam.s + cy(),
    wx = (px: number) => (px - cx()) / cam.s + cam.x,
    wy = (py: number) => (py - cy()) / cam.s + cam.y;
  const zoomAt = (s: number, px: number, py: number) => {
      const X = wx(px),
        Y = wy(py);
      cam.s = clamp(s, sMin, sMax);
      cam.x = X - (px - cx()) / cam.s;
      cam.y = Y - (py - cy()) / cam.s;
      lim();
    },
    stop = () => {
      fly = zoom = null;
      vx = vy = 0;
    };
  const flyTo = (x: number, y: number, s: number, t: number) => {
    stop();
    const q = { ...cam };
    cam.x = x;
    cam.y = y;
    cam.s = s;
    lim();
    if (t <= 0 || calm) lay = 0;
    else {
      const b = [cam.x, cam.y, cam.s];
      Object.assign(cam, q);
      fly = { a: [cam.x, cam.y, cam.s], b, t0: performance.now(), ms: t };
    }
    wake();
  };
  /** Měřítko, při kterém je vidět celý Svaz, a obvyklý pohled na okolí. */
  const celek = () => Math.min((W - okL) / ((UB[2] - UB[0]) * 1.06), H / ((UB[3] - UB[1]) * 1.12)),
    homeS = () => clamp((W - okL) / 2400, sMin, sMax);
  const meze = () => {
    sMin = celek() * 0.86;
    sMax = clamp(Math.max(W, H) / 300, 2.2, 5.5);
  };

  // — tečky a jména: nic se nepřekrývá, nezávisí to na posunu —
  const bodR = (n: Node) => clamp(0.33 * Math.sqrt(n.c.n || 4) * (cam.s / 0.16) ** 0.42, 1, 8.5);
  const doma = () => o.doma?.() || '',
    /** odstup jména od středu */ lr = (n: Node) =>
      Math.max(
        n.c.id === S.here && !trip ? 17 : n.c.id === doma() ? 14 : (n.lit ? Math.max(n.R, 4) : n.R) + (n.c.id === sel || n.c.id === hover ? 9 : 4.5),
        o.kolem?.(n.c.id) || 0
      );
  const spot = (n: Node, r: number, i = n.side, f = n.f) => {
    const w = textW(n.c.cs, f) / 2,
      h = f * 0.56;
    return [i > 1 ? 0 : i ? -r - w : r + w, i < 2 ? 0 : i === 2 ? -r - h : r + h, w, h];
  };
  const layout = () => {
    lay = cam.s;
    const k = cam.s,
      z = Math.log2(k / 0.16),
      dm = doma(),
      tr = o.treba?.(k) || new Set<string>(),
      big = (n: Node) => n.c.id === S.here || n.c.id === sel || n.c.id === hover || n.c.id === dm,
      pr = (n: Node) =>
        (n.c.id === S.here ? 1e5 : 0) +
        (n.c.id === hover ? 9e4 : 0) +
        (n.c.id === sel ? 8e4 : 0) +
        (n.c.id === dm ? 7e4 : 0) +
        (tr.has(n.c.id) ? 100 : 0) +
        (n.lit ? 5 : n.byl ? 3 : 0) +
        n.imp +
        n.sg * 0.8,
      prah = 5.35 - z * 1.32,
      B: number[][] = [...(o.stitky?.(k) || [])],
      P: number[][] = [];
    for (const n of N) {
      n.R = bodR(n);
      n.lt = 0;
      if (n.c.id === S.here && !trip) P.push([n.x * k, n.y * k, 13, 0]);
      else P.push([n.x * k, n.y * k, n.lit ? Math.max(4, n.R) : n.R, n.R > 2.2 || n.lit ? 0 : 1]);
    }
    /** `jen`: 0 nesmí zakrýt ani tečku vedlejší vsi, 1 jen větší města, 2 hlídá se jen písmo */
    const vadi = (a: number[], n: Node, jen: number) => {
      for (const b of B) if (a[0] < b[2] + 5 && a[2] > b[0] - 5 && a[1] < b[3] + 2 && a[3] > b[1] - 2) return true;
      if (jen < 2)
        for (const q of P) {
          if (q[3] && jen) continue;
          if (q[0] === n.x * k && q[1] === n.y * k) continue;
          const dx = Math.max(a[0] - q[0], 0, q[0] - a[2]),
            dy = Math.max(a[1] - q[1], 0, q[1] - a[3]);
          if (dx * dx + dy * dy < q[2] * q[2]) return true;
        }
      return false;
    };
    for (const n of N.slice().sort((a, b) => pr(b) - pr(a))) {
      const v = big(n),
        c = tr.has(n.c.id);
      if (!v && !c && n.imp + (n.lit ? 1.2 : n.byl ? 1.8 : 0) + n.sg * 0.5 < prah) continue;
      const f = Math.round(v ? 17 : clamp(11.6 + n.imp * 0.5 + z * 0.55 + (n.lit || n.byl || c ? 1 : 0), 13, 16)),
        r = lr(n),
        box = (i: number) => {
          const d = spot(n, r, i, f);
          return [n.x * k + d[0] - d[2], n.y * k + d[1] - d[3], n.x * k + d[0] + d[2], n.y * k + d[1] + d[3]];
        };
      let ok = -1;
      for (let jen = 0; jen < 2 && ok < 0; jen++) ok = [n.side, 0, 1, 3, 2].find(i => !vadi(box(i), n, jen)) ?? -1;
      if (ok < 0 && v) ok = [0, 1, 3, 2].find(i => !vadi(box(i), n, 2)) ?? 0;
      if (ok < 0) continue;
      B.push(box(ok));
      n.lt = 1;
      if (ok !== n.side) {
        n.la = Math.min(n.la, 0.1);
        n.side = ok;
      }
      n.f = f;
    }
  };
  // Čím víc světel vedle sebe, tím slabší záře každého z nich: hustý kraj svítí, ale nezbělá.
  let husS = 0;
  const zhusti = (z: number) => {
    if (husS && Math.abs(cam.s / husS - 1) < 0.03) return;
    husS = cam.s;
    const L = N.filter(n => n.lit > 0),
      r2 = (30 * z) ** 2;
    for (const n of L) {
      let q = 0;
      for (const m of L) {
        if (m === n) continue;
        const d = (((n.x - m.x) * cam.s) ** 2 + ((n.y - m.y) * cam.s) ** 2) / r2;
        if (d < 5) q += Math.exp(-d) * (0.4 + m.c.pop * 0.3 * m.lit);
      }
      n.hus = 1 / (1 + q * 0.62);
    }
  };

  // — cesta: přerušovaná čára, po které se pojede —
  const CA = new Map<string, Cara>();
  const cara = (to: string): Cara | null => {
    const a = ND[S.here],
      b = ND[to];
    if (!a || !b || a === b) return null;
    let c = CA.get(S.here + '>' + to);
    if (!c) {
      const P = o.cara?.(S.here, to);
      c = P && P.length > 2 ? lomena(P) : oblouk([a.x, a.y], [b.x, b.y]);
      if (CA.size > 60) CA.clear();
      CA.set(S.here + '>' + to, c);
    }
    return c;
  };
  const tah = (c: Cara, t0: number, t1: number, a: number, now: number) => {
    const L = c.L * cam.s,
      z = t0 + 16 / L,
      e = t1 - 11 / L;
    if (e <= z) return;
    const n = clamp(Math.round((L * (e - z)) / 9), 6, 220);
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const p = c.at(lerp(z, e, i / n));
      g.lineTo(sx(p[0]), sy(p[1]));
    }
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = 4;
    g.strokeStyle = `rgba(4,7,11,${0.5 * a})`;
    g.stroke();
    g.setLineDash([5, 8]);
    g.lineDashOffset = calm ? 0 : -now / 42;
    g.lineWidth = 2.1;
    g.strokeStyle = `rgba(255,232,196,${0.82 * a})`;
    g.stroke();
    g.setLineDash([]);
  };

  const ring = (x: number, y: number, r: number, w: number, c: string) => {
    g.lineWidth = w;
    g.strokeStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.stroke();
  };
  const zare = mk(96, 96, 1, q => {
    q.translate(48, 48);
    const G = q.createRadialGradient(0, 0, 0, 0, 0, 48);
    G.addColorStop(0, 'rgba(255,196,110,.85)');
    G.addColorStop(0.2, 'rgba(255,168,78,.36)');
    G.addColorStop(0.55, 'rgba(255,140,56,.10)');
    G.addColorStop(1, 'rgba(255,120,30,0)');
    q.fillStyle = G;
    q.fillRect(-48, -48, 96, 96);
  });
  /** Okno, za kterým se svítí: tady hráč bydlí. */
  const okno = (x: number, y: number, now: number) => {
    const m = calm ? 1 : 0.92 + 0.08 * Math.sin(now / 620) * Math.sin(now / 233);
    g.globalCompositeOperation = 'lighter';
    put(zare, x, y, 0.92, 0.95 * m);
    g.globalCompositeOperation = 'source-over';
    const X = px(x - 7),
      Y = px(y - 8);
    g.fillStyle = '#1b0f04';
    g.fillRect(X - 1.5, Y - 1.5, 17, 19);
    g.fillStyle = '#ffd58a';
    g.fillRect(X, Y, 14, 16);
    g.fillStyle = 'rgba(255,246,214,.75)';
    g.fillRect(X, Y + 7, 6, 9);
    g.fillStyle = '#6b3f12';
    g.fillRect(X + 6, Y, 2, 16);
    g.fillRect(X, Y + 5, 14, 2);
  };
  const jmeno = (n: Node, x: number, y: number, a: number) => {
    const v = n.c.id === S.here || n.c.id === sel || n.c.id === hover,
      col = v ? '#fff3d6' : n.lit || n.c.id === doma() ? '#ffd590' : n.byl ? '#e6dabb' : n.sg > 0.04 ? '#a9b8c6' : '#6f7c88',
      nw = sprite('j' + n.c.cs + n.f + col, () => label(n.c.cs, n.f, D, col)),
      s = nw || n.ls;
    if (!s) return false;
    if (nw) {
      n.ls = nw;
      n.lf = n.f;
    }
    const d = spot(n, lr(n));
    put(s, x + d[0], y + d[1], n.f / n.lf, a);
    return !!nw;
  };
  const pohled = (now: number): Pohled => ({ ...cam, W, H, cx: cx(), cy: cy(), D, now, X: sx, Y: sy });
  const here = () => ND[S.here];
  /** Celá vrstva nad terénem. Vrátí true, dokud se něco hýbe nebo chybí obrázek. */
  const kresli = (now: number, dt: number) => {
    let busy = false;
    const V = pohled(now),
      dm = doma();
    g.setTransform(D, 0, 0, D, 0, 0);
    g.clearRect(0, 0, W, H);
    qEnd = performance.now() + (first ? 70 : pts.size || zoom || fly ? 3 : 6);
    if (Math.abs(Math.log(cam.s / (lay || 1e-9))) > 0.035) layout();
    g.save();
    o.pod?.(g, V);
    g.restore();
    g.setTransform(D, 0, 0, D, 0, 0);
    const e = 1 - Math.exp(-dt / 65),
      eL = 1 - Math.exp(-dt / 95),
      T: [Node, number, number][] = [],
      Z: [Node, number, number][] = [];
    // tmavá města: studené tečky, dál od rádia skoro neznatelné
    for (const n of N) {
      const x = sx(n.x),
        y = sy(n.y),
        off = x < -160 || y < -160 || x > W + 160 || y > H + 160;
      if (off || first) {
        n.r = n.R;
        n.la = n.lt;
      } else {
        if (Math.abs(n.r - n.R) > 0.05) {
          n.r += (n.R - n.r) * e;
          busy = true;
        } else n.r = n.R;
        if (Math.abs(n.la - n.lt) > 0.01) {
          n.la += (n.lt - n.la) * eL;
          busy = true;
        } else n.la = n.lt;
      }
      if (off) continue;
      if (n.la > 0.02) T.push([n, x, y]);
      if (n.lit > 0) Z.push([n, x, y]);
      if (n.lit >= 1 || (n.c.id === S.here && !trip) || n.c.id === dm) continue;
      const a = 0.2 + 0.62 * smooth(clamp(n.sg * 2.2));
      g.fillStyle = n.byl ? `rgba(232,214,170,${0.35 + 0.6 * a})` : `rgba(176,195,213,${a})`;
      g.beginPath();
      g.arc(x, y, n.r, 0, 7);
      g.fill();
      if (n.byl) ring(x, y, n.r + 3, 1.2, `rgba(232,214,170,${0.42 * a + 0.1})`);
    }
    // svítící města
    if (Z.length) {
      const z = clamp((cam.s / 0.16) ** 0.55, 0.7, 3.4);
      zhusti(z);
      g.globalCompositeOperation = 'lighter';
      for (const [n, x, y] of Z) {
        const u = clamp(Math.round(n.lit >= 1 ? n.c.pop : 1), 1, 5),
          se = hash(n.c.id) % 6,
          s = sprite('m' + u + '/' + se, () => mesto(u, se)),
          bl = calm ? 1 : 0.94 + 0.06 * Math.sin(now / 900 + n.x);
        if (!s) {
          busy = true;
          continue;
        }
        put(s, x, y, z * (n.lit < 1 ? 0.4 + 0.3 * n.lit : 0.5 + n.c.pop * 0.02), bl * Math.min(1, 0.6 + n.lit * 0.4) * n.hus);
        g.globalAlpha = bl * 0.9;
        g.fillStyle = '#ffe9b8';
        g.beginPath();
        g.arc(x, y, 0.8 + n.lit * (0.5 + n.c.pop * 0.22), 0, 7);
        g.fill();
        g.globalAlpha = 1;
      }
      g.globalCompositeOperation = 'source-over';
    }
    g.save();
    o.nad?.(g, V);
    g.restore();
    g.setTransform(D, 0, 0, D, 0, 0);
    // cesta k vybranému a k tomu, na co hráč zrovna ukazuje
    if (trip) {
      tah(trip.c, trip.k, 1, 0.9, now);
      busy = true;
    } else {
      const c = sel && sel !== hover ? cara(sel) : null,
        q = hover ? cara(hover) : null;
      if (c) tah(c, 0, out(clamp((now - selT) / 420)), hover ? 0.45 : 1, now);
      if (q) tah(q, 0, out(clamp((now - Math.max(hovT, hover === sel ? selT : 0)) / 300)), 1, now);
      if (c || q) busy = true;
    }
    // jména: důležitá naposled, ať jsou navrchu
    for (const [n, x, y] of T) if (n.c.id !== sel && n.c.id !== hover && n.c.id !== S.here) jmeno(n, x, y, n.la * (trip ? 0.45 : 1)) || (busy = true);
    for (const id of new Set([sel, hover]))
      if (id && ND[id] && id !== S.here) {
        const n = ND[id],
          x = sx(n.x),
          y = sy(n.y),
          r = Math.max(n.r, 4) + 5;
        ring(x, y, r, 3.4, 'rgba(4,7,11,.6)');
        ring(x, y, r, 1.7, id === sel ? '#ffd590' : 'rgba(255,240,204,.75)');
        jmeno(n, x, y, Math.max(n.la, 0.4)) || (busy = true);
      }
    const d = ND[dm];
    if (d) okno(sx(d.x), sy(d.y), now);
    const h = here();
    if (trip) {
      const p = trip.c.at(trip.k),
        x = sx(p[0]),
        y = sy(p[1]),
        q = trip.c.smer(trip.k);
      // světla před sebou: kužel, ve kterém je vidět cesta
      g.save();
      g.translate(x, y);
      g.save();
      g.rotate(Math.atan2(q[1], q[0]));
      const L = 92,
        G = g.createRadialGradient(0, 0, 4, 0, 0, L);
      G.addColorStop(0, 'rgba(255,214,140,.62)');
      G.addColorStop(0.4, 'rgba(255,196,110,.22)');
      G.addColorStop(1, 'rgba(255,180,90,0)');
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = G;
      g.beginPath();
      g.moveTo(6, 0);
      g.arc(0, 0, L, -0.3, 0.3);
      g.closePath();
      g.fill();
      put(zare, 0, 0, 0.8, 0.8);
      g.restore();
      if (o.poutnik) o.poutnik(g, q, now);
      else {
        g.fillStyle = '#ffd58a';
        g.beginPath();
        g.arc(0, 0, 5, 0, 7);
        g.fill();
      }
      g.restore();
      busy = true;
    } else if (h) {
      const x = sx(h.x),
        y = sy(h.y);
      if (S.here !== dm) {
        // na cestách: plamínek toho, kdo tu zrovna stojí
        g.globalCompositeOperation = 'lighter';
        put(zare, x, y, 0.8, 0.9);
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = '#ffe7b4';
        g.beginPath();
        g.arc(x, y, 4.4, 0, 7);
        g.fill();
      }
      const u = calm ? 0.4 : (now / 3200) % 1;
      ring(x, y, 12 + u * 5, 1.5, `rgba(255,224,160,${0.62 * (1 - u) + 0.12})`);
      jmeno(h, x, y, 1) || (busy = true);
    }
    return busy;
  };

  // — terén: co je vidět, to se peče; hotová úroveň se prolne přes starou —
  let prev = -9,
    fadeT = 0,
    Lb = 0,
    bakes = touchy ? 1.5 : 4,
    shown = false;
  const level = (s: number) => clamp(Math.round(Math.log2((s * dG) / S0)), Lb, LMAX),
    view = (c: { x: number; y: number; s: number }, m = 0): Rect => [
      c.x - (cx() + (W * m) / 2) / c.s,
      c.y - (cy() + (H * m) / 2) / c.s,
      (W * (1 + m)) / c.s,
      (H * (1 + m)) / c.s
    ];
  const aim = () => {
    if (fly) return { x: fly.b[0], y: fly.b[1], s: fly.b[2] };
    if (!zoom) return cam;
    const s = clamp(zoom.s, sMin, sMax);
    return { x: wx(zoom.px) - (zoom.px - cx()) / s, y: wy(zoom.py) - (zoom.py - cy()) / s, s };
  };
  const bakeSome = (now: number, idle: boolean) => {
    const t = terr!,
      q = aim(),
      L = level(q.s),
      no = (c: [number, number]) => !t.get(L, c[0], c[1]),
      need = t.cells(L, view(q));
    let miss = need.filter(no),
      n = bakes;
    const ok = !miss.length;
    if (L === cur && q !== cam) miss.push(...t.cells(L, view(cam)).filter(no));
    if (!miss.length) {
      n = idle ? 1 : 0;
      if (n) miss = t.cells(L, view(q, 0.36)).filter(no);
    }
    if (n && miss.length) {
      const w = T / (S0 * 2 ** L),
        d = (c: [number, number]) => Math.hypot(BX + (c[0] + 0.5) * w - q.x, (BY0 + (c[1] + 0.5) * w - q.y) * 1.3);
      miss.sort((a, b) => d(a) - d(b));
      for (const c of miss.slice(0, n)) t.put(L, c[0], c[1], ok ? now - 1e4 : now);
    }
    if (L !== cur && !need.some(no)) {
      prev = cur;
      cur = L;
      fadeT = now;
    }
    t.cap = need.length * 1.7 + 30;
    t.trim();
    return need.some(no) || now - fadeT < 260;
  };
  const drawGL = (now: number) => {
    const t = terr!,
      gl = t.gl,
      v = view(cam),
      u = t.use('comp'),
      ex = (i: number, w: number) => wx(Math.round(sx(BX + i * w) * dG) / dG),
      ey = (j: number, w: number) => wy(Math.round(sy(BY0 + j * w) * dG) / dG);
    let tk = [0, 0, 1, 0];
    if (trip) {
      const p = trip.c.at(trip.k);
      tk = [p[0], p[1], 105 / clamp(cam.s, 0.25, 1.6), 1];
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cg.width, cg.height);
    gl.clearColor(0.0157, 0.0275, 0.043, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform4f(u.V, 2 / v[2], -2 / v[3], -1 - (2 * v[0]) / v[2], 1 + (2 * v[1]) / v[3]);
    const h = here();
    t.bindT(u, {
      tN: t.N,
      tS: t.St![1].t,
      tO: t.St![0].t,
      tR: t.Rt,
      bx: [BX, BY0, 1 / BW, 1 / BH],
      res: [cg.width, cg.height],
      pj: [r0, cF, 1 / cn, (PJ.lon0 - (h?.c.lon ?? PJ.lon0)) * RAD],
      sl: slun,
      tk,
      tm: calm ? 20 : (now / 1000) % 5000,
      ms: smooth(clamp(ms)),
      rm: smooth(clamp(rm)),
      z: cam.s,
      al: 1
    });
    gl.uniform1i(u.tT, 6);
    gl.activeTexture(gl.TEXTURE6);
    gl.bindVertexArray(t.vq);
    const quad = (x: number, y: number, w: number, h: number, a: number, b: number, c: number, al: number) => {
      gl.uniform4f(u.tr, x, y, w, h);
      gl.uniform4f(u.sr, a, b, c, c);
      gl.uniform1f(u.al, al);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const lay1 = (L: number, al: number) => {
      const w = T / (S0 * 2 ** L);
      for (const [i, j] of t.cells(L, v)) {
        const x = ex(i, w),
          y = ey(j, w),
          W1 = ex(i + 1, w) - x,
          H1 = ey(j + 1, w) - y,
          a = t.get(L, i, j),
          f = a ? clamp((now - a.born) / 170) : 0;
        if (f < 1)
          for (let m = L - 1; m >= Lb; m--) {
            const d = L - m,
              b = t.get(m, i >> d, j >> d);
            if (b) {
              const r = 1 / 2 ** d;
              gl.bindTexture(gl.TEXTURE_2D, b.t.t);
              quad(x, y, W1, H1, (i - ((i >> d) << d)) * r, (j - ((j >> d) << d)) * r, r, al);
              break;
            }
          }
        if (a) {
          gl.bindTexture(gl.TEXTURE_2D, a.t.t);
          quad(x, y, W1, H1, 0, 0, 1, al * f);
        }
      }
    };
    const f = clamp((now - fadeT) / 240);
    if (f < 1 && prev > -9) lay1(prev, 1);
    lay1(cur, prev > -9 ? smooth(f) : 1);
  };

  // — smyčka: při pohybu naplno, v klidu třicetkrát za vteřinu, schovaná mapa stojí —
  const finish = () => {
    const t = trip;
    if (!t) return;
    trip = null;
    S = { ...S, here: t.to };
    sel = null;
    look();
    wake();
    t.res();
  };
  let sk: HTMLCanvasElement | null = null,
    vis = false,
    timer: any = 0;
  const wake = () => {
    dirty = true;
    if (!raf && !dead && W && H) raf = requestAnimationFrame(frame);
  };
  const frame = (now: number) => {
    raf = 0;
    if (dead || !W || !H) return;
    if (!root.offsetParent && getComputedStyle(root).position !== 'fixed' && !root.getClientRects().length) {
      W = 0;
      return;
    }
    const dt = Math.min(60, Math.max(1, now - (tLast || now - 16)));
    let act = false;
    tLast = now;
    if (okA) {
      const t = clamp((now - okA.t0) / okA.ms);
      okL = lerp(okA.a, okA.b, ease(t));
      if (t >= 1) okA = null;
      act = true;
    }
    if (keys.size && !trip) {
      const a = (k: string) => (keys.has(k) ? 1 : 0),
        f = Math.min(1, dt / 90),
        X = (a('ArrowRight') - a('ArrowLeft')) * 1.05,
        Y = (a('ArrowDown') - a('ArrowUp')) * 1.05;
      vx = lerp(vx, -X, f);
      vy = lerp(vy, -Y, f);
    }
    if (fly) {
      const t = clamp((now - fly.t0) / fly.ms),
        e = smooth(t) * 0.35 + ease(t) * 0.65,
        [a, b] = [fly.a, fly.b],
        d = (Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.min(a[2], b[2])) / Math.max(W * 0.8, 300),
        hop = Math.max(0, Math.log2(d + 0.001)) * 0.75 * Math.sin(Math.PI * t) ** 2;
      cam.x = lerp(a[0], b[0], e);
      cam.y = lerp(a[1], b[1], e);
      cam.s = Math.max(sMin, 2 ** (lerp(Math.log2(a[2]), Math.log2(b[2]), e) - hop));
      if (t >= 1) fly = null;
      act = true;
    } else {
      if (zoom) {
        const s = clamp(zoom.s, sMin, sMax),
          q = Math.exp(Math.log(cam.s) + (Math.log(s) - Math.log(cam.s)) * (1 - Math.exp(-dt / 70)));
        if (Math.abs(Math.log(s / cam.s)) < 0.002) {
          zoomAt(s, zoom.px, zoom.py);
          zoom = null;
        } else zoomAt(q, zoom.px, zoom.py);
        act = true;
      }
      if ((vx || vy) && !pts.size) {
        const x = cam.x,
          y = cam.y;
        cam.x -= (vx * dt) / cam.s;
        cam.y -= (vy * dt) / cam.s;
        lim();
        if (!keys.size) {
          const f = Math.exp(-dt / 340);
          vx *= f;
          vy *= f;
        }
        if (Math.hypot(vx, vy) < 0.012 || (cam.x === x && cam.y === y && !keys.size)) vx = vy = 0;
        act = true;
      }
    }
    if (trip) {
      act = true;
      if (!trip.stoji) {
        trip.k = jizda(clamp((now - trip.t0) / trip.ms));
        const z = trip.st?.[0];
        if (z && trip.k >= z.k) {
          const t = trip,
            od = now;
          t.st!.shift();
          t.stoji = true;
          z.f().then(() => {
            t.t0 += performance.now() - od;
            t.stoji = false;
            wake();
          });
        } else if (now - trip.t0 >= trip.ms) finish();
      }
      trip?.prubeh?.(trip.k, !!trip.stoji);
    }
    if (ms < 1) {
      ms = Math.min(1, ms + dt / 900);
      act = true;
    }
    if (rm < 1) {
      rm = Math.min(1, rm + dt / 700);
      act = true;
    }
    if (pts.size) act = true;
    if (!act && !dirty && now - tDraw < (touchy ? 47 : 31)) {
      raf = requestAnimationFrame(frame);
      return;
    }
    // když snímky drhnou, peče se po menších dávkách
    if (act) {
      slow = lerp(slow, dt, 0.1);
      if (slow > 23) bakes = 1;
      else if (slow > 18.5) bakes = 2;
      else bakes = Math.min(touchy ? 3 : 5, bakes + 0.1);
    }
    dirty = false;
    tDraw = now;
    if (terr) {
      if (bakeSome(now, !act)) act = true;
      drawGL(now);
    }
    if (sk) sk.style.transform = `translate(${sx(BX)}px,${sy(BY0)}px) scale(${(BW * cam.s) / sk.width})`;
    if (kresli(now, dt)) act = true;
    if (first) {
      first = false;
      performance.mark('mapa:nárys');
    }
    if (act || !calm) raf = requestAnimationFrame(frame);
  };

  // — myš, prsty, kolečko, klávesy —
  const at = (e: { clientX: number; clientY: number }): P2 => {
    const r = root.getBoundingClientRect();
    return [(e.clientX - r.left) * (W / (r.width || 1)), (e.clientY - r.top) * (H / (r.height || 1))];
  };
  /** Co je pod prstem: napřed vlastní věci mapy (hlasy), pak nejbližší město, pak jméno. */
  const near = (px: number, py: number, touch: boolean): string | null => {
    const q = o.zasah?.(px, py);
    if (q) return q;
    const h = here();
    if (h && !trip && Math.hypot(sx(h.x) - px, sy(h.y) - py) < 15) return h.c.id;
    /** nejbližší značka, která má bod v dosahu */
    const znacka = (prst: boolean): string | null => {
      let b: Node | null = null,
        m = 1;
      for (const n of N) {
        if (n.c.id === S.here || (n.r < 1.2 && !n.lt && cam.s < 0.24)) continue;
        const d = Math.hypot(sx(n.x) - px, sy(n.y) - py) / Math.max(n.r + (prst ? 14 : 6), prst ? 23 : n.lt ? 13 : 10);
        if (d < m) {
          m = d;
          b = n;
        }
      }
      return b && b.c.id;
    };
    const b = znacka(false);
    if (b) return b;
    for (const n of N)
      if (n.la > 0.5) {
        const d = spot(n, lr(n));
        if (Math.abs(sx(n.x) + d[0] - px) < d[2] + 2 && Math.abs(sy(n.y) + d[1] - py) < n.f * 0.8) return n.c.id === S.here ? null : n.c.id;
      }
    // velkorysý dosah prstu platí až na prázdné mapě: přes cizí jméno nesahá
    return touch ? znacka(true) : null;
  };
  let down: null | { x: number; y: number; t: number; far: boolean; tr: number[][] } = null,
    tap = { t: -1e9, x: 0, y: 0 },
    pinch: null | { d: number; s: number; x: number; y: number } = null;
  const two = () => {
      const [a, b] = [...pts.values()];
      return { d: Math.max(12, Math.hypot(a[0] - b[0], a[1] - b[1])), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
    },
    setHover = (id: string | null) => {
      if (hoverId === id) return;
      hoverId = id;
      hover = id && ND[id] && id !== S.here ? id : null;
      hovT = performance.now();
      o.onHover?.(id);
      root.style.cursor = id ? 'pointer' : pts.size ? 'grabbing' : 'grab';
      lay = 0;
      wake();
    };
  let hoverId: string | null = null;
  const L: [EventTarget, string, any, any?][] = [
    [
      root,
      'pointerdown',
      (e: PointerEvent) => {
        if (e.button > 0) return;
        const p = at(e);
        try {
          root.setPointerCapture(e.pointerId);
        } catch {}
        stop();
        pts.set(e.pointerId, p);
        if (pts.size === 1) down = { x: p[0], y: p[1], t: e.timeStamp, far: false, tr: [[p[0], p[1], e.timeStamp]] };
        else if (pts.size === 2) {
          const q = two();
          pinch = { d: q.d, s: cam.s, x: wx(q.x), y: wy(q.y) };
          if (down) down.far = true;
        }
        wake();
      }
    ],
    [
      root,
      'pointermove',
      (e: PointerEvent) => {
        const p = at(e),
          q = pts.get(e.pointerId);
        if (!q) {
          if (e.pointerType === 'mouse' && !trip) setHover(near(p[0], p[1], false));
          return;
        }
        if (pinch && pts.size >= 2) {
          pts.set(e.pointerId, p);
          const t = two();
          cam.s = clamp((pinch.s * t.d) / pinch.d, sMin, sMax);
          cam.x = pinch.x - (t.x - cx()) / cam.s;
          cam.y = pinch.y - (t.y - cy()) / cam.s;
          lim();
        } else if (down) {
          if (!down.far && Math.hypot(p[0] - down.x, p[1] - down.y) < (e.pointerType === 'mouse' ? 4 : 9)) return;
          if (!down.far) {
            down.far = true;
            setHover(null);
            root.style.cursor = 'grabbing';
          } else {
            cam.x -= (p[0] - q[0]) / cam.s;
            cam.y -= (p[1] - q[1]) / cam.s;
            lim();
          }
          pts.set(e.pointerId, p);
          down.tr.push([p[0], p[1], e.timeStamp]);
          if (down.tr.length > 12) down.tr.shift();
        }
        wake();
      }
    ],
    ...(['pointerup', 'pointercancel'] as const).map(
      k =>
        [
          root,
          k,
          (e: PointerEvent) => {
            if (!pts.delete(e.pointerId)) return;
            const p = at(e);
            wake();
            if (pinch) {
              pinch = null;
              const r = [...pts.values()][0];
              down = r ? { x: r[0], y: r[1], t: 0, far: true, tr: [[r[0], r[1], e.timeStamp]] } : null;
              return;
            }
            const d = down;
            down = null;
            root.style.cursor = 'grab';
            if (!d || k === 'pointercancel') return;
            if (d.far) {
              const a = d.tr.find(q => e.timeStamp - q[2] < 90);
              if (a && e.timeStamp - d.tr[d.tr.length - 1][2] < 60) {
                const t = Math.max(16, e.timeStamp - a[2]);
                vx = clamp((p[0] - a[0]) / t, -4, 4);
                vy = clamp((p[1] - a[1]) / t, -4, 4);
              }
              return;
            }
            const n = trip ? null : near(p[0], p[1], e.pointerType !== 'mouse'),
              again = !n && e.timeStamp - tap.t < 330 && Math.hypot(p[0] - tap.x, p[1] - tap.y) < 34;
            tap = again ? { t: -1e9, x: 0, y: 0 } : { t: e.timeStamp, x: p[0], y: p[1] };
            if (again) {
              zoom = { s: clamp(cam.s * 2.3, sMin, sMax), px: p[0], py: p[1] };
              return;
            }
            if (n) {
              if (ND[n] && n !== S.here) pickSel(n);
              o.onPick(n, ND[n] ? kmBetween(S.here, n) : 0);
            }
          }
        ] as [EventTarget, string, any]
    ),
    [
      root,
      'pointerleave',
      () => {
        if (!pts.size) setHover(null);
      }
    ],
    [
      root,
      'wheel',
      (e: WheelEvent) => {
        e.preventDefault();
        const p = at(e),
          d = clamp(e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 300 : 1), -260, 260);
        fly = null;
        vx = vy = 0;
        zoom = { s: clamp((zoom ? zoom.s : cam.s) * Math.exp(-d * (e.ctrlKey ? 0.011 : 0.0021)), sMin, sMax), px: p[0], py: p[1] };
        wake();
      },
      { passive: false }
    ],
    [root, 'contextmenu', (e: Event) => e.preventDefault()],
    [root, 'dragstart', (e: Event) => e.preventDefault()],
    [root, 'gesturestart', (e: Event) => e.preventDefault()],
    [
      window,
      'keydown',
      (e: KeyboardEvent) => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !W || trip || !root.getClientRects().length) return;
        const a = document.activeElement as HTMLElement | null;
        if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
        if (e.key.startsWith('Arrow') && o.sipky && !o.sipky()) return;
        if (sipka(e).startsWith('Arrow')) {
          e.preventDefault();
          if (!keys.size) stop();
          keys.add(sipka(e));
          wake();
        } else if ('+=-'.includes(e.key) && e.key.length === 1) {
          fly = null;
          zoom = { s: clamp((zoom ? zoom.s : cam.s) * (e.key === '-' ? 1 / 1.5 : 1.5), sMin, sMax), px: cx(), py: cy() };
          wake();
        }
      }
    ],
    [window, 'keyup', (e: KeyboardEvent) => keys.delete(sipka(e))],
    [window, 'blur', () => keys.clear()],
    [
      document,
      'visibilitychange',
      () => {
        keys.clear();
        tLast = 0;
        wake();
      }
    ],
    [
      cg,
      'webglcontextlost',
      (e: Event) => {
        e.preventDefault();
        terr = null;
        cur = prev = -9;
        cg.style.opacity = '0';
        if (sk) sk.style.display = 'block';
        wake();
      }
    ],
    [cg, 'webglcontextrestored', () => paint3()]
  ];
  const pickSel = (id: string | null) => {
    if (id && !ND[id]) id = null;
    if (sel === id) return;
    sel = id;
    selT = performance.now();
    lay = 0;
    wake();
  };
  const resize = () => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (dead || !w || !h) {
      W = 0;
      return;
    }
    const d = Math.min(3, (window.devicePixelRatio || 1) * (host.getBoundingClientRect().width / w || 1)),
      old = W;
    if (w === W && h === H && d === D) {
      wake();
      return;
    }
    const f0 = cam.s;
    W = w;
    H = h;
    if (d !== SPRD) {
      spr.clear();
      SPRD = d;
      for (const n of N) n.ls = null;
    }
    D = d;
    dG = Math.min(2, d);
    c2.width = Math.round(W * D);
    c2.height = Math.round(H * D);
    cg.width = Math.round(W * dG);
    cg.height = Math.round(H * dG);
    meze();
    if (!old && !vis) {
      vis = true;
      const h = here();
      cam.s = homeS();
      cam.x = h ? h.x : 0;
      cam.y = h ? h.y : -600;
    } else cam.s = f0;
    lim();
    lay = 0;
    if (terr) base();
    wake();
  };
  /** Základní úroveň celé země: vždy v paměti, nikdy pod ní není díra. */
  const base = () => {
    const t = terr!;
    Lb = clamp(Math.round(Math.log2((sMin * dG) / S0)), -1, 2);
    t.base = Lb;
    for (const [i, j] of t.cells(Lb, [BX, BY0, BW, BH])) if (!t.get(Lb, i, j)) t.put(Lb, i, j, -1e4);
    if (cur < Lb) {
      cur = Lb;
      prev = -9;
    }
  };
  const paint3 = () => {
    if (dead) return;
    try {
      const t = (raw = new Terrain(cg, Math.min(2, window.devicePixelRatio || 1), 90));
      let n = 0;
      const poll = () => {
        if (dead || t.gl.isContextLost()) return;
        if (!t.ready() && n++ < 900) {
          timer = setTimeout(poll, 12);
          return;
        }
        try {
          t.start();
          terr = t;
          t.slech(pole);
          look();
          look();
          ms = 1;
          if (W) base();
          else Lb = 0;
          const go = (k: number) => {
            if (dead) return;
            if (k) {
              wake();
              requestAnimationFrame(() => go(k - 1));
              return;
            }
            shown = true;
            cg.style.transition = calm ? '' : 'opacity .5s ease';
            cg.style.opacity = '1';
            performance.mark('mapa:terén');
            setTimeout(() => {
              if (sk && shown && terr) sk.style.display = 'none';
            }, 700);
          };
          wake();
          go(3);
        } catch (e) {
          console.warn('mapa bez terénu:', e);
          terr = null;
        }
      };
      timer = setTimeout(poll, 0);
    } catch (e) {
      console.warn('mapa bez terénu:', e);
    }
  };
  for (const [t, k, f, q] of L) t.addEventListener(k, f, q);
  const ro = new ResizeObserver(() => resize());
  ro.observe(host);
  // nejdřív rychlý nárys, terén se domaluje, jakmile jsou hotové shadery
  sk = SK = SK && !SK.isConnected ? SK : sketch(touchy ? 1000 : 1600);
  sk.style.cssText = 'display:block;position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform';
  root.prepend(sk);
  const vg = document.createElement('div');
  vg.style.cssText = css + ';background:radial-gradient(78% 92% at 52% 48%,transparent 42%,rgba(3,5,8,.72));pointer-events:none';
  c2.before(vg);
  cg.style.opacity = '0';
  look();
  resize();
  loadFonts().then(() => {
    if (!fontOk) {
      fontOk = true;
      TW.clear();
      for (const k of [...spr.keys()]) if (k[0] === 'j') spr.delete(k);
    }
    if (dead) return;
    for (const n of N) n.ls = null;
    lay = 0;
    wake();
  });
  const steps = [geo, noi, paint3],
    next = () => {
      if (dead) return;
      steps.shift()!();
      if (steps.length) timer = setTimeout(next, 0);
    };
  timer = setTimeout(
    () =>
      requestAnimationFrame(() => {
        timer = setTimeout(next, 0);
      }),
    0
  );
  return {
    update(s) {
      const h = S.here;
      S = { ...s, visited: { ...s.visited } };
      if (sel === S.here) sel = null;
      if (trip && h !== S.here) {
        const t = trip;
        trip = null;
        t.res();
      }
      look();
      if (terr) ms = 0;
      wake();
    },
    pridej(L) {
      for (const c of L)
        if (!ND[c.id]) {
          const n = uzel(c);
          n.sg = slyset(n.x, n.y);
          N.push((ND[c.id] = n));
        }
      lay = 0;
      wake();
    },
    dosah,
    slyset,
    slunce(d, u) {
      slun = [Math.sin(d), Math.cos(d), u, 0];
      wake();
    },
    okraj(l, t = 0) {
      const s0 = celek();
      if (t <= 0 || calm) {
        okL = l;
        okA = null;
        meze();
        lim();
      } else {
        okA = { a: okL, b: l, t0: performance.now(), ms: t };
        const q = okL;
        okL = l;
        meze();
        okL = q;
        // kdo se díval na celou zemi, ten ji vidí celou i po odsunutí sloupce
        if (cam.s < s0 * 1.1) {
          okL = l;
          flyTo((UB[0] + UB[2]) / 2, (UB[1] + UB[3]) / 2, celek(), t);
          okL = q;
        }
      }
      wake();
    },
    svit(v, t = 0) {
      root.style.transition = t > 0 && !calm ? `opacity ${t}ms ease-in-out` : '';
      root.style.opacity = String(v);
    },
    polomer: id => (id === S.here ? 15 : Math.max(ND[id]?.R || 0, ND[id]?.lit ? 5 : 0) + (id === sel || id === hover ? 6 : 0)),
    rozloz() {
      lay = 0;
      wake();
    },
    focus(id, t = 750, s) {
      const n = ND[id];
      if (n) flyTo(n.x, n.y, s ?? Math.max(cam.s, homeS()), t);
    },
    vejdi(P, t = 900, q = {}) {
      if (!P.length) return;
      const x0 = Math.min(...P.map(p => p[0])),
        x1 = Math.max(...P.map(p => p[0])),
        y0 = Math.min(...P.map(p => p[1])),
        y1 = Math.max(...P.map(p => p[1])),
        s = Math.min((W - okL - 260) / Math.max(1, x1 - x0), (H - 300) / Math.max(1, y1 - y0));
      flyTo((x0 + x1) / 2, (y0 + y1) / 2, clamp(s, q.min ?? sMin, q.max ?? homeS() * 1.5), t);
    },
    whole(t = 900) {
      flyTo((UB[0] + UB[2]) / 2, (UB[1] + UB[3]) / 2, celek(), t);
    },
    get view() {
      return pohled(performance.now());
    },
    get far() {
      return (fly ? fly.b[2] : cam.s) < celek() * 1.12;
    },
    select(id) {
      // mohlo se změnit, čím se jede, a s tím i kudy
      CA.clear();
      if (!trip) pickSel(id === S.here ? null : id);
    }, // při cestě zůstává vybraný cíl
    trasa: cara,
    pospes(q) {
      if (!trip || trip.stoji) return;
      const ted = performance.now(),
        p = (ted - trip.t0) / trip.ms;
      trip.ms /= q;
      trip.t0 = ted - p * trip.ms;
    },
    travel(to, t, stops, prubeh) {
      if (trip) finish();
      CA.clear();
      const a = here(),
        b = ND[to],
        c = cara(to);
      if (!a || !b || !c) {
        if (b) {
          S = { ...S, here: to };
          look();
          wake();
        }
        return Promise.resolve();
      }
      return new Promise<void>(res => {
        pickSel(to);
        setHover(null);
        const me = (trip = { from: a.c.id, to, t0: performance.now(), ms: Math.max(1, t), k: 0, c, res, st: stops?.slice(), prubeh });
        lay = 0;
        // celá cesta se musí vejít do okna, krátká zblízka
        const P = [...Array(17)].map((_, i) => c.at(i / 16)),
          x0 = Math.min(...P.map(p => p[0])),
          x1 = Math.max(...P.map(p => p[0])),
          y0 = Math.min(...P.map(p => p[1])),
          y1 = Math.max(...P.map(p => p[1])),
          s = Math.min(((W - okL) * 0.62) / Math.max(1, x1 - x0), (H * 0.5) / Math.max(1, y1 - y0), homeS() * 2);
        flyTo((x0 + x1) / 2, (y0 + y1) / 2, s, clamp(t * 0.35, 350, 1300));
        wake();
        if (!stops?.length)
          setTimeout(() => {
            if (trip === me) finish();
          }, t + 250);
      });
    },
    resize,
    destroy() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      ro.disconnect();
      for (const [t, k, f, q] of L) t.removeEventListener(k, f, q);
      const t = trip;
      trip = null;
      t?.res();
      (terr || raw)?.dispose();
      terr = raw = null;
      root.remove();
      c2.width = c2.height = cg.width = cg.height = 0;
      for (const n of N) n.ls = null;
      for (const [k] of [...spr].sort((a, b) => b[1].t - a[1].t).slice(140)) spr.delete(k);
    }
  };
}
/** Mapa se posouvá šipkami i WASD, stejně jako kamera na dvoře. */
const sipka = (e: KeyboardEvent): string => ({ KeyW: 'ArrowUp', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyD: 'ArrowRight' })[e.code] || e.key;

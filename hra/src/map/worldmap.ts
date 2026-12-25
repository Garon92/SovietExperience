// Mapa celé země: malovaný terén (WebGL, dlaždice pečené po úrovních přiblížení) a nad ním 2D plátno s městy, šipkou a hráčem.
// Data dělá tools/build-map.mjs. Souřadnice světa jsou kilometry v rovině projekce: x doprava, y dolů.
import { Earcut } from 'three/src/extras/Earcut.js';
import M from '../../assets/ussr.json';
import { CITIES, BOMBED, City, MESTO } from '../data/cities';
import { rng, hash, clamp, lerp, smooth } from '../core/rng';
// @ts-ignore písmo se balí jako data
import ptLatin from '@fontsource/pt-mono/files/pt-mono-latin-400-normal.woff2';
// @ts-ignore
import ptExt from '@fontsource/pt-mono/files/pt-mono-latin-ext-400-normal.woff2';

export interface MapState {
  here: string;
  visited: Record<string, number>;
  known?: string[];
}
export interface WorldMap {
  update(s: MapState): void;
  /** Znovu rozmístí jména: změnilo se, na která města se ukazuje. */ rozloz(): void;
  /** Jak velký odznak město zrovna má (poloměr v pixelech). */ polomer(id: string): number;
  focus(id: string, ms?: number): void;
  /** Oddálí na celou zemi. */ whole(ms?: number): void;
  readonly far: boolean;
  /** Kamera (střed v km a měřítko) pro vrstvy kreslené přes mapu. */ readonly view: { x: number; y: number; s: number };
  select(id: string | null): void;
  /** stops: v kterém místě cesty (0 až 1) se zastaví a počká. */ travel(
    toId: string,
    ms: number,
    stops?: { k: number; f: () => Promise<void> }[]
  ): Promise<void>;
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
    ussr = M.ussr.map(r => dec(r)),
    lakes = M.lakes.map((r, i) => {
      const p = dec(r);
      return p.length > 40 ? p : spline(p, 9, 2.2, 50 + i, true);
    }),
    isles = M.isles.map((r, i) => spline(dec(r), 6, 1, 5 + i, true));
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
      vec3 col;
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
        wc*=1.-mix(.22,.60,max(sea,thin))*exp(-max(w,0.)/mix(.9,1.5,sea)); col=mix(col,wc,wa); }
      // sousedé mizí do tmy
      float nb=tn(p/170.).x*80.+tn(p/60.).x*30.,ou=sst(0.,1.,clamp((-US+nb)/620.,0.,1.)),ed=sst(8.,-30.,US)*(1.-wa); float lu=dot(col,vec3(.3,.55,.15)); col=mix(col,vec3(lu)*vec3(.98,.95,.92),ed*.5); col*=mix(1.,.72,ed)*mix(1.,mix(.10,.24,wa),ou);
      // papír: přehyby, pokrčení, kolečka od sklenic, zrno
      vec2 fo=(p-bx.xy)*bx.zw*vec2(4.,3.)+tn(p/340.)*.012; vec2 fi=round(fo),fd=(fo-fi)/vec2(4.,3.)/bx.zw/u; fi=step(vec2(.5),fi)*step(fi,vec2(3.5,2.5)); float wv=tn(p/(u*16.)).x*.6+tn(p/(u*4.)).x*.5; vec2 cz=exp(-fd*fd/1.5)*fi,cw=exp(-abs(fd)/30.)*sign(fd)*fi; col*=1.-(cw.x+cw.y)*.05; col=mix(col,vec3(.60,.55,.44)*(.35+.65*lu*1.8),clamp((cz.x+cz.y)*(.12+wv*1.5+tn(p/(u*120.)).x*.8),0.,1.)*.34);
      vec2 wi; vec4 wz=cell(p/(u*210.)+W*.001,wi); col*=1.+dot(wz.zw,wi-.5)*.26-.05*exp(-wz.x*wz.x*5200.);
      for(int i=0;i<3;i++){ vec3 c=i==0?vec3(-2650.,1250.,300.):i==1?vec3(1750.,-900.,350.):vec3(3150.,1500.,250.); vec2 q=p-c.xy; float d=length(q)+tn(p/90.).x*9.,a=.35+.65*sst(-.3,.3,tn(normalize(q)*1.7+float(i)*9.).x); col*=1.-vec3(.10,.15,.22)*(exp(-pow((d-c.z)/9.,2.))*a*1.3+sst(c.z,c.z-60.,d)*.22); }
      col*=1.+(h2(ivec2(floor(p/k))).x-.5)*.055; lu=dot(col,vec3(.3,.56,.14)); col=mix(vec3(lu),col,.90)*vec3(1.03,1.,.95);
      o=vec4(col,1); }`
  ],
  // skládání na obrazovku
  comp: [
    H +
      `in vec2 q; uniform vec4 V,tr,sr; out vec2 v,p; void main(){ vec2 a=q*.5+.5; p=tr.xy+a*tr.zw; v=sr.xy+a*sr.zw; gl_Position=vec4(p*V.xy+V.zw,0,1); }`,
    H +
      `in vec2 v,p; out vec4 o; uniform sampler2D tT,tN,tS,tO; uniform vec4 bx; uniform vec2 res; uniform vec4 tk; uniform float al,tm,ms,dim,z,tab;
    float N(vec2 a,float f,vec2 d,int c){ return mix(texture(tN,a+d)[c],texture(tN,a*2.+d)[c],f); }
    void main(){ float lz=log2(z*1000.),f=fract(lz); vec2 q=p*exp2(floor(lz))/1000./760.,d=vec2(tm*.0040,tm*.0013); vec2 e=min(p-bx.xy,bx.xy+1./bx.zw-p)*z; vec3 c; float a=1.;
      vec2 sc=gl_FragCoord.xy/res; float vg=length((sc-vec2(.46,.56))*vec2(1.,.86)),far=smoothstep(.62,.16,z),lamp=mix(mix(1.20,1.45,far),mix(.52,.76,far),smoothstep(.18,.90,vg));
      if(tab>.5){ vec2 w=p*z/vec2(1500.,92.)+vec2(0,.37); float r=fract(sin(floor(w.y)*91.7)*437.5),r2=fract(r*17.3); w.x+=r*5.; float gr=texture(tN,vec2(w.x*.55+r*.7,w.y*.21+r2)).a*.65+texture(tN,vec2(w.x*1.7+r2,w.y*.62+r)).a*.35; c=mix(vec3(.225,.158,.106),vec3(.082,.057,.040),smoothstep(.25,.72,gr)*.8+r*.28); c*=.62+.75*texture(tN,p*z/620.).r; float gp=abs(fract(w.y)-.5); c*=1.-.8*smoothstep(.485,.497,gp); vec2 h=max(-e-vec2(-5.,-9.),0.); c*=1.-.86*exp(-length(h)/30.); c*=lamp*1.25*(1.-.35*dim); o=vec4(c,1); return; }
      c=texture(tT,v).rgb; float wl=N(q*.37+.6,f,d*.35,0); mat2 r1=mat2(.80,.60,-.60,.80),r2=mat2(.36,-.93,.93,.36); float w0=N(r1*q*1.25+.31,f,-d*.7,1),w1=N(r2*q*2.7+(vec2(w0,wl)-.5)*.45+.17,f,d*.9,0),cl=N(r2*q*.9+(wl-.5)*.3,f,d,0); vec2 sp=(p-bx.xy)*bx.zw+vec2(w0-.5,w1-.5)*.016; vec4 st=mix(texture(tO,sp),texture(tS,sp),ms); float td=length(p-tk.xy)+(w0-.5)*tk.z*.5; st.b=max(st.b,tk.w*smoothstep(tk.z,tk.z*.25,td)); float tq=length(p-tk.xy)*z,rr=fract(tm*.38);
      // radiace a teplo navštívených měst
      float ra=st.r*(.35+1.1*smoothstep(.32,.70,w0*.6+w1*.4)); c=mix(c,c*vec3(.80,.95,.56)+mix(vec3(.020,.044,.0),vec3(.075,.115,.010),far),ra*(.55+.08*sin(tm*1.7+p.x*.01)+.05*sin(tm*4.3))); c=c*(1.+st.g*.42)+vec3(.115,.062,.016)*st.g;
      // stíny mraků, mlha neprobádaného
      c*=1.-.27*smoothstep(.47,.66,cl)*(1.-.5*st.g); float un=1.-st.b,fs=smoothstep(.43,.70,w0*.55+w1*.45+(wl-.5)*.85),lu=dot(c,vec3(.3,.56,.14)); c=mix(c,mix(vec3(lu),c,.80)*mix(vec3(.76,.795,.83),vec3(.88,.91,.94),far),un); c=mix(c,mix(vec3(.078,.088,.096),vec3(.250,.262,.256),smoothstep(.42,.68,w1)),un*fs*mix(.60,.54,far));
      c+=vec3(.105,.165,.035)*tk.w*(exp(-tq*tq/1500.)*.55+(1.-rr)*(1.-rr)*smoothstep(3.4,.4,abs(tq-19.-rr*40.)));
      // okraj papíru
      float tr=min(e.x,e.y)+(texture(tN,p*z/700.).r-.5)*22.+(texture(tN,p*z/170.+.4).g-.5)*8.+(texture(tN,p*z/60.).r-.5)*3.; a=smoothstep(0.,1.2,tr-5.); c=mix(c,c*.45+vec3(.27,.235,.17)*(.6+.7*w1),smoothstep(26.,2.,tr-5.)*.55); c=mix(c,vec3(.50,.45,.35)*(.75+.5*w1),smoothstep(4.4,1.,tr-5.)*.85);
      c*=lamp*(1.-.42*dim); a*=al; o=vec4(c*a,a); }`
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
  GH = Math.round((GW * BH) / BW);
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
  /** Stav světa do malé textury: R radiace, G teplo domova, B kam mlha nesahá. */
  state(blobs: [Float32Array, Float32Array, Float32Array]) {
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

// ───────────────────────── odznaky měst, jmenovky, hráč (2D) ─────────────────────────
type Ctx = CanvasRenderingContext2D;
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
const PAINT = '#d3c8a6',
  WARM = '#ffb35a';
/** Co má město ve znaku: nanejvýš dvě zvláštnosti podle značek. */
const sigOf = (c: City) => {
  const pr = ['jadro', 'vesmir', 'uhli', 'ropa', 'ocel', 'armada', 'pristav', 'poust', 'hory', 'zima'],
    t = pr.filter(x => c.tags.includes(x)).slice(0, c.pop > 3 ? 1 : 2),
    cz = c.id === 'pripjat' ? ['jadro', 'kolo'] : t;
  return { pop: c.pop, t: cz, v: hash(c.id) % 3 };
};
/** Obrys města v jednotkovém kruhu (x −1..1, y dolů), g má měřítko poloměru. */
function skyline(g: Ctx, s: ReturnType<typeof sigOf>, lit: boolean, fine: boolean, seed: number) {
  const r = rng(seed),
    y0 = 0.46,
    win = (x: number, y: number, w: number, h: number) => {
      if (!fine) return;
      const nx = Math.max(2, Math.round(w / 0.1)),
        ny = Math.max(2, Math.round(h / 0.13)),
        a = w / nx,
        b = h / ny;
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const on = lit && r() < 0.38;
          g.fillStyle = on ? WARM : 'rgba(20,19,16,.78)';
          g.fillRect(x + a * (i + 0.24), y + b * (j + 0.26), a * 0.54, b * 0.5);
        }
      g.fillStyle = PAINT;
    };
  const block = (x: number, w: number, h: number) => {
    g.fillStyle = PAINT;
    g.fillRect(x - w / 2, y0 - h, w, h);
    g.fillStyle = 'rgba(30,26,20,.30)';
    g.fillRect(x + w * 0.3, y0 - h, w * 0.2, h);
    g.fillStyle = PAINT;
    win(x - w / 2, y0 - h + 0.03, w, h - 0.05);
    g.fillRect(x - w * 0.12, y0 - h - 0.06, w * 0.2, 0.07);
  };
  const poly = (...p: number[]) => {
      g.beginPath();
      for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
      g.closePath();
      g.fill();
    },
    bar = (x0: number, y0: number, x1: number, y1: number, w = 0.045) => {
      g.lineWidth = w;
      g.strokeStyle = PAINT;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    },
    disc = (x: number, y: number, q: number) => {
      g.beginPath();
      g.arc(x, y, q, 0, 7);
      g.fill();
    },
    circ = (x: number, y: number, q: number, w = 0.045) => {
      g.lineWidth = w;
      g.strokeStyle = PAINT;
      g.beginPath();
      g.arc(x, y, q, 0, 7);
      g.stroke();
    };
  const smoke = (x: number, y: number) => {
    g.save();
    g.globalAlpha = 0.42;
    disc(x + 0.05, y - 0.07, 0.06);
    disc(x + 0.14, y - 0.15, 0.085);
    disc(x + 0.27, y - 0.22, 0.11);
    g.restore();
  };
  const special: Record<string, (x: number) => void> = {
    jadro: x => {
      g.beginPath();
      g.moveTo(x - 0.24, y0);
      g.quadraticCurveTo(x - 0.1, y0 - 0.3, x - 0.15, y0 - 0.56);
      g.lineTo(x + 0.15, y0 - 0.56);
      g.quadraticCurveTo(x + 0.1, y0 - 0.3, x + 0.24, y0);
      g.fill();
      g.fillStyle = 'rgba(30,26,20,.32)';
      poly(x + 0.03, y0, x + 0.05, y0 - 0.56, x + 0.15, y0 - 0.56, x + 0.24, y0);
      g.fillStyle = PAINT;
      smoke(x, y0 - 0.56);
      bar(x + 0.33, y0, x + 0.33, y0 - 0.82, 0.05);
      if (fine) {
        g.fillStyle = '#a8322a';
        g.fillRect(x + 0.305, y0 - 0.8, 0.05, 0.1);
        g.fillRect(x + 0.305, y0 - 0.58, 0.05, 0.1);
        g.fillStyle = PAINT;
      }
    },
    vesmir: x => {
      g.beginPath();
      g.moveTo(x, y0 - 1.04);
      g.quadraticCurveTo(x + 0.13, y0 - 0.74, x + 0.1, y0 - 0.1);
      g.lineTo(x - 0.1, y0 - 0.1);
      g.quadraticCurveTo(x - 0.13, y0 - 0.74, x, y0 - 1.04);
      g.fill();
      poly(x - 0.1, y0 - 0.4, x - 0.22, y0, x - 0.06, y0);
      poly(x + 0.1, y0 - 0.4, x + 0.22, y0, x + 0.06, y0);
      bar(x + 0.33, y0, x + 0.33, y0 - 0.8, 0.04);
      bar(x + 0.33, y0 - 0.62, x + 0.1, y0 - 0.62, 0.035);
      bar(x + 0.33, y0 - 0.3, x + 0.12, y0 - 0.3, 0.035);
    },
    uhli: x => {
      bar(x - 0.2, y0, x - 0.03, y0 - 0.74, 0.05);
      bar(x + 0.28, y0, x + 0.03, y0 - 0.74, 0.05);
      bar(x - 0.12, y0 - 0.3, x + 0.15, y0 - 0.3, 0.035);
      circ(x, y0 - 0.76, 0.13, 0.045);
      bar(x - 0.13, y0 - 0.76, x + 0.13, y0 - 0.76, 0.025);
      bar(x, y0 - 0.89, x, y0 - 0.63, 0.025);
      poly(x + 0.2, y0, x + 0.5, y0, x + 0.36, y0 - 0.2);
    },
    ropa: x => {
      bar(x - 0.19, y0, x, y0 - 0.9, 0.045);
      bar(x + 0.19, y0, x, y0 - 0.9, 0.045);
      for (let i = 1; i < 4; i++) {
        const k = (i / 4) * 0.95,
          w = 0.19 * (1 - k);
        bar(x - w, y0 - 0.9 * k, x + w, y0 - 0.9 * k, 0.03);
      }
      if (fine) {
        g.fillStyle = lit ? WARM : '#c9643a';
        poly(x - 0.05, y0 - 0.9, x + 0.02, y0 - 1.08, x + 0.06, y0 - 0.9);
        g.fillStyle = PAINT;
      }
    },
    ocel: x => {
      bar(x - 0.24, y0, x - 0.22, y0 - 0.84, 0.085);
      bar(x - 0.02, y0, x, y0 - 0.7, 0.085);
      bar(x + 0.2, y0, x + 0.2, y0 - 0.56, 0.085);
      g.fillRect(x - 0.32, y0 - 0.26, 0.66, 0.26);
      smoke(x - 0.22, y0 - 0.84);
      smoke(x + 0.2, y0 - 0.56);
    },
    armada: x => {
      g.beginPath();
      g.arc(x, y0 - 0.5, 0.27, 0.5, 3.65);
      g.fill();
      bar(x + 0.02, y0 - 0.5, x + 0.2, y0 - 0.76, 0.035);
      bar(x - 0.12, y0, x - 0.06, y0 - 0.36, 0.05);
      bar(x + 0.14, y0, x + 0.02, y0 - 0.34, 0.05);
    },
    pristav: x => {
      bar(x - 0.2, y0, x - 0.1, y0 - 0.52, 0.05);
      bar(x + 0.1, y0, x + 0.02, y0 - 0.52, 0.05);
      g.fillRect(x - 0.14, y0 - 0.64, 0.2, 0.15);
      bar(x, y0 - 0.58, x + 0.4, y0 - 0.94, 0.05);
      bar(x + 0.38, y0 - 0.92, x + 0.38, y0 - 0.5, 0.02);
      g.fillRect(x + 0.32, y0 - 0.5, 0.12, 0.08);
    },
    poust: x => {
      g.beginPath();
      g.moveTo(x - 0.21, y0);
      g.lineTo(x - 0.21, y0 - 0.3);
      g.quadraticCurveTo(x - 0.24, y0 - 0.5, x, y0 - 0.68);
      g.quadraticCurveTo(x + 0.24, y0 - 0.5, x + 0.21, y0 - 0.3);
      g.lineTo(x + 0.21, y0);
      g.fill();
      bar(x + 0.34, y0, x + 0.33, y0 - 0.74, 0.08);
      disc(x + 0.33, y0 - 0.76, 0.06);
      if (fine) {
        g.fillStyle = lit ? WARM : 'rgba(20,19,16,.75)';
        g.beginPath();
        g.arc(x, y0 - 0.16, 0.08, Math.PI, 0);
        g.lineTo(x + 0.08, y0);
        g.lineTo(x - 0.08, y0);
        g.fill();
        g.fillStyle = PAINT;
      }
    },
    hory: x => {
      g.save();
      g.globalAlpha = 0.55;
      poly(x - 0.5, y0, x - 0.12, y0 - 0.62, x + 0.06, y0 - 0.36, x + 0.22, y0 - 0.54, x + 0.55, y0);
      g.restore();
    },
    zima: x => {
      for (const [a, h] of [
        [-0.16, 0.42],
        [0.1, 0.56]
      ]) {
        poly(x + a, y0 - h, x + a + 0.13, y0 - 0.06, x + a - 0.13, y0 - 0.06);
        poly(x + a, y0 - h - 0.12, x + a + 0.09, y0 - h * 0.5, x + a - 0.09, y0 - h * 0.5);
      }
    },
    kolo: x => {
      circ(x, y0 - 0.5, 0.3, 0.04);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        bar(x, y0 - 0.5, x + Math.cos(a) * 0.3, y0 - 0.5 + Math.sin(a) * 0.3, 0.02);
        disc(x + Math.cos(a) * 0.3, y0 - 0.5 + Math.sin(a) * 0.3, 0.045);
      }
      bar(x, y0 - 0.5, x - 0.16, y0, 0.035);
      bar(x, y0 - 0.5, x + 0.16, y0, 0.035);
    }
  };
  g.fillStyle = PAINT;
  const [a, b] = s.t,
    side = s.v % 2 ? 1 : -1;
  if (a === 'hory' || b === 'hory') special.hory(side * 0.1);
  const T = s.t.filter(t => t !== 'hory');
  if (s.pop === 5) {
    const x = -side * 0.12;
    g.fillRect(x - 0.3, y0 - 0.42, 0.6, 0.42);
    g.fillRect(x - 0.19, y0 - 0.7, 0.38, 0.3);
    g.fillRect(x - 0.1, y0 - 0.88, 0.2, 0.2);
    poly(x - 0.06, y0 - 0.86, x + 0.06, y0 - 0.86, x, y0 - 1.2);
    win(x - 0.28, y0 - 0.4, 0.56, 0.36);
    win(x - 0.17, y0 - 0.68, 0.34, 0.24);
    block(-side * 0.62, 0.26, 0.5);
    T[0] ? special[T[0]](side * 0.48) : block(side * 0.5, 0.3, 0.62);
  } else if (s.pop === 4) {
    block(-side * 0.5, 0.3, 0.7);
    block(-side * 0.14, 0.3, 0.48);
    T[0] ? special[T[0]](side * 0.36) : (block(side * 0.26, 0.26, 0.84), block(side * 0.6, 0.3, 0.42));
  } else if (s.pop === 3) {
    block(-side * 0.36, 0.38, 0.56);
    T[0] ? special[T[0]](side * 0.28) : (block(side * 0.12, 0.3, 0.76), block(side * 0.52, 0.3, 0.4));
  } else if (s.pop === 2) {
    T[0]
      ? (special[T[0]](side * 0.18), T[1] ? special[T[1]](-side * 0.42) : block(-side * 0.42, 0.32, 0.4))
      : (block(-side * 0.2, 0.44, 0.46), block(side * 0.32, 0.26, 0.3));
  } else {
    if (T[0]) special[T[0]](side * (T[1] ? 0.3 : 0.12));
    if (T[1]) special[T[1]](-side * 0.34);
    if (!T[1])
      for (const x of T[0] ? [-side * 0.44] : [-0.3, 0.22]) {
        g.fillStyle = PAINT;
        g.fillRect(x - 0.15, y0 - 0.22, 0.3, 0.22);
        poly(x - 0.2, y0 - 0.2, x, y0 - 0.42, x + 0.2, y0 - 0.2);
        g.fillRect(x + 0.06, y0 - 0.46, 0.06, 0.16);
        if (fine) {
          g.fillStyle = lit ? WARM : 'rgba(20,19,16,.75)';
          g.fillRect(x - 0.06, y0 - 0.16, 0.1, 0.1);
          g.fillStyle = PAINT;
        }
      }
  }
}
/** home = něco tam svítí, znam = hráč tam byl, ale je tam tma, dark = jen o něm ví, hidden = ani to ne */
type Look = 'dark' | 'home' | 'znam' | 'hidden';
/** Kovový odznak o poloměru R. */
function badge(R: number, d: number, c: City, look: Look) {
  const pad = R * 0.5 + 3,
    sig = sigOf(c),
    r = rng('odznak' + c.id);
  return mk(2 * (R + pad), 2 * (R + pad), d, g => {
    g.translate(R + pad, R + pad);
    let q = g.createRadialGradient(0, R * 0.16, R * 0.7, 0, R * 0.16, R * 1.38);
    q.addColorStop(0, 'rgba(0,0,0,.85)');
    q.addColorStop(0.45, 'rgba(0,0,0,.42)');
    q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, R * 0.16, R * 1.38, 0, 7);
    g.fill();
    const L = g.createLinearGradient(-R * 0.7, -R, R * 0.7, R);
    if (look === 'home') {
      L.addColorStop(0, '#c9a56a');
      L.addColorStop(0.35, '#7c5a34');
      L.addColorStop(0.7, '#3a2817');
      L.addColorStop(1, '#6b4c2c');
    } else {
      const zn = look === 'znam';
      L.addColorStop(0, look === 'hidden' ? '#6a6a62' : zn ? '#ded5b8' : '#9b9584');
      L.addColorStop(0.35, look === 'hidden' ? '#3d3e3a' : zn ? '#8d8671' : '#57544a');
      L.addColorStop(0.72, zn ? '#38352d' : '#1d1c19');
      L.addColorStop(1, look === 'hidden' ? '#33342f' : zn ? '#7b7461' : '#474337');
    }
    g.fillStyle = L;
    g.beginPath();
    g.arc(0, 0, R, 0, 7);
    g.fill();
    g.fillStyle = '#0c0b0a';
    g.beginPath();
    g.arc(0, 0, R * 0.855, 0, 7);
    g.fill();
    g.save();
    g.beginPath();
    g.arc(0, 0, R * 0.81, 0, 7);
    g.clip();
    q = g.createRadialGradient(-R * 0.25, -R * 0.45, 0, 0, 0, R * 0.95);
    if (look === 'home') {
      q.addColorStop(0, '#5c4a33');
      q.addColorStop(0.6, '#33281b');
      q.addColorStop(1, '#17110b');
    } else {
      q.addColorStop(0, look === 'hidden' ? '#3a3e3f' : look === 'znam' ? '#66645a' : '#4b4a42');
      q.addColorStop(0.6, look === 'hidden' ? '#22262a' : look === 'znam' ? '#3a3932' : '#2a2a26');
      q.addColorStop(1, '#121211');
    }
    g.fillStyle = q;
    g.fillRect(-R, -R, 2 * R, 2 * R);
    if (R > 8) {
      for (let i = 0; i < 7; i++) {
        const a = r() * 6.28,
          m = R * r.f(0.45, 0.85),
          z = R * r.f(0.08, 0.3);
        g.fillStyle = `rgba(${r.ch(0.6) ? '104,58,32' : '10,10,9'},${r.f(0.12, 0.38)})`;
        g.beginPath();
        g.ellipse(Math.cos(a) * m, Math.sin(a) * m, z, z * r.f(0.4, 0.9), a, 0, 7);
        g.fill();
      }
      g.lineWidth = 0.5;
      for (let i = 0; i < 9; i++) {
        const x = r.f(-R, R),
          y = r.f(-R, R),
          a = r.f(-0.9, -0.4),
          l = r.f(0.2, 0.8) * R;
        g.strokeStyle = `rgba(${r.ch(0.5) ? '220,210,180' : '0,0,0'},${r.f(0.06, 0.2)})`;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        g.stroke();
      }
    }
    if (look === 'hidden') {
      g.fillStyle = 'rgba(178,186,184,.72)';
      g.font = `bold ${R * 1.15}px "PT Mono",monospace`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('?', 0, R * 0.06);
    } else {
      g.fillStyle = look === 'home' ? 'rgba(20,12,5,.55)' : 'rgba(8,8,7,.5)';
      g.fillRect(-R, R * 0.36, 2 * R, R);
      g.save();
      g.translate(0, R * 0.05);
      g.scale(R * 1.02, R * 1.02);
      g.shadowColor = 'rgba(0,0,0,.6)';
      g.shadowOffsetX = R * 0.05 * d;
      g.shadowOffsetY = R * 0.05 * d;
      g.globalAlpha = look === 'home' ? 1 : 0.92;
      skyline(g, sig, look === 'home', R > 10.5, hash(c.id));
      g.restore();
      g.fillStyle = look === 'home' ? 'rgba(255,190,110,.20)' : 'rgba(211,200,166,.16)';
      g.fillRect(-R, R * 0.375, 2 * R, Math.max(0.7, R * 0.035));
    }
    q = g.createLinearGradient(0, -R, 0, R * 0.3);
    q.addColorStop(0, 'rgba(255,250,225,.20)');
    q.addColorStop(1, 'rgba(255,250,225,0)');
    g.fillStyle = q;
    g.beginPath();
    g.ellipse(0, -R * 0.62, R * 0.78, R * 0.5, 0, 0, 7);
    g.fill();
    g.restore();
    g.lineWidth = Math.max(0.6, R * 0.035);
    g.strokeStyle = 'rgba(255,248,220,.30)';
    g.beginPath();
    g.arc(0, 0, R * 0.965, 3.4, 5.2);
    g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.75)';
    g.beginPath();
    g.arc(0, 0, R * 1.01, 0, 7);
    g.stroke();
    if (R > 11)
      for (let i = 0; i < (c.pop > 3 ? 8 : 4); i++) {
        const a = (i * Math.PI * 2) / (c.pop > 3 ? 8 : 4) + 0.39,
          x = Math.cos(a) * R * 0.925,
          y = Math.sin(a) * R * 0.925,
          z = R * 0.042;
        g.fillStyle = 'rgba(0,0,0,.6)';
        g.beginPath();
        g.arc(x + z * 0.4, y + z * 0.5, z * 1.15, 0, 7);
        g.fill();
        g.fillStyle = look === 'home' ? '#d8b27a' : '#a8a18d';
        g.beginPath();
        g.arc(x, y, z, 0, 7);
        g.fill();
      }
    if (c.pop === 5 && R > 7.5 && look !== 'hidden') {
      const Y = -R * 0.93,
        z = R * 0.25;
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5,
          m = i % 2 ? z * 0.42 : z;
        g.lineTo(Math.cos(a) * m, Y + Math.sin(a) * m);
      }
      g.closePath();
      g.fillStyle = '#a8322a';
      g.strokeStyle = 'rgba(15,8,6,.9)';
      g.lineWidth = R * 0.07;
      g.stroke();
      g.fill();
      g.fillStyle = 'rgba(255,190,160,.25)';
      g.beginPath();
      g.arc(-z * 0.2, Y - z * 0.2, z * 0.35, 0, 7);
      g.fill();
    }
  });
}
/** Malé město zdálky: jen nýt. */
const rivet = (R: number, d: number, look: Look) =>
  mk(2 * R + 8, 2 * R + 8, d, g => {
    g.translate(R + 4, R + 4);
    let q = g.createRadialGradient(0, 1, R * 0.6, 0, 1, R + 3.4);
    q.addColorStop(0, 'rgba(0,0,0,.9)');
    q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 1, R + 3.4, 0, 7);
    g.fill();
    q = g.createRadialGradient(-R * 0.35, -R * 0.4, 0, 0, 0, R);
    const c =
      look === 'home' ? ['#ffd9a0', '#d98a3a', '#5a3214'] : look === 'hidden' ? ['#7d837f', '#4b504e', '#1d1f1f'] : ['#d5cdb4', '#8a836f', '#2c2a23'];
    q.addColorStop(0, c[0]);
    q.addColorStop(0.5, c[1]);
    q.addColorStop(1, c[2]);
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 0, R, 0, 7);
    g.fill();
  });
/** Tmavé máznutí štětcem pod jméno. */
function smear(w: number, h: number, seed: number, g: Ctx, a = 1) {
  const r = rng(seed),
    n = Math.round(h * 3.3);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1),
      v = 1 - Math.abs(t * 2 - 1) ** 2.6,
      e = h * (0.2 + 1.5 * r() * r()),
      x0 = -e * (0.4 + r()),
      x1 = w + e * (0.4 + r()),
      y = t * h + r.f(-0.5, 0.5),
      q = g.createLinearGradient(x0, 0, x1, 0),
      k = a * v * r.f(0.16, 0.56),
      m = Math.min(0.3, (h * 1.2) / w);
    q.addColorStop(0, 'rgba(12,11,9,0)');
    q.addColorStop(m, `rgba(12,11,9,${k})`);
    q.addColorStop(1 - m, `rgba(12,11,9,${k})`);
    q.addColorStop(1, 'rgba(12,11,9,0)');
    g.fillStyle = q;
    g.fillRect(x0, y, x1 - x0, r.f(0.7, 1.9));
  }
}
let mctx: Ctx | null = null;
const TW = new Map<string, number>();
/** Šířka strojopisu (písmo má pevnou šířku, stačí změřit jednou pro 100 px). */
const textW = (s: string, f: number) => {
  let w = TW.get(s);
  if (w === undefined) {
    mctx ??= document.createElement('canvas').getContext('2d')!;
    mctx.font = 'bold 100px "PT Mono","Courier New",monospace';
    TW.set(s, (w = mctx.measureText(s).width / 100));
  }
  return w * f;
};
/** Jmenovka: strojopis na máznutí, ox/oy = střed textu. */
function label(txt: string, f: number, d: number, col: string, seed: number, strong = 1) {
  const w = textW(txt, f),
    h = f * 1.46,
    px = f * 1.9;
  return mk(
    w + 2 * px,
    h + 6,
    d,
    g => {
      g.save();
      g.translate(px, 3);
      smear(w, h, seed, g, strong);
      g.restore();
      g.font = `bold ${f}px "PT Mono","Courier New",monospace`;
      g.textBaseline = 'middle';
      const y = 3 + h * 0.53;
      g.fillStyle = 'rgba(0,0,0,.85)';
      g.fillText(txt, px + 0.8, y + 1);
      g.fillStyle = col;
      g.fillText(txt, px, y);
      g.globalCompositeOperation = 'source-atop';
      const r = rng(seed + 5);
      for (let i = 0; i < w / 5; i++) {
        g.fillStyle = `rgba(20,17,12,${r.f(0.05, 0.3)})`;
        g.fillRect(px + r() * w, 3 + r() * h, r.f(0.6, 2.4), r.f(0.4, 1.1));
      }
    },
    w / 2 + px,
    3 + h * 0.53
  );
}
/** Hráč: zelený smaltovaný žeton s poutníkem v ušance. */
const token = (R: number, d: number) =>
  mk(2 * R + 14, 2 * R + 14, d, g => {
    g.translate(R + 7, R + 7);
    let q = g.createRadialGradient(0, 2, R * 0.7, 0, 2, R + 6);
    q.addColorStop(0, 'rgba(0,0,0,.9)');
    q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 2, R + 6, 0, 7);
    g.fill();
    g.fillStyle = '#12170c';
    g.beginPath();
    const n = 18;
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n,
        m = i % 2 ? R * 0.93 : R * 1.03;
      g.lineTo(Math.cos(a - 0.05) * m, Math.sin(a - 0.05) * m);
      g.lineTo(Math.cos(a + 0.05) * m, Math.sin(a + 0.05) * m);
    }
    g.closePath();
    g.fill();
    q = g.createRadialGradient(-R * 0.3, -R * 0.5, 0, 0, 0, R * 0.95);
    q.addColorStop(0, '#c4ec7c');
    q.addColorStop(0.45, '#7cb236');
    q.addColorStop(1, '#2f5512');
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 0, R * 0.84, 0, 7);
    g.fill();
    g.save();
    g.clip();
    const r = rng(4);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(${r.ch(0.5) ? '20,34,8' : '226,255,170'},${r.f(0.05, 0.16)})`;
      g.fillRect(r.f(-R, R), r.f(-R, R), r.f(1, R * 0.8), r.f(0.4, 1.3));
    }
    // ramena, obličej, šála, ušanka
    const dk = '#16210b',
      oval = (x: number, y: number, a: number, b: number, t = 0) => {
        g.beginPath();
        g.ellipse(x * R, y * R, a * R, b * R, t, 0, 7);
        g.fill();
      };
    g.fillStyle = dk;
    g.beginPath();
    g.moveTo(-R * 0.7, R);
    g.quadraticCurveTo(-R * 0.68, R * 0.42, -R * 0.24, R * 0.34);
    g.lineTo(R * 0.24, R * 0.34);
    g.quadraticCurveTo(R * 0.68, R * 0.42, R * 0.7, R);
    g.fill();
    g.fillStyle = '#b6dc7a';
    oval(0, 0.04, 0.27, 0.3);
    g.fillStyle = dk;
    oval(-0.1, 0.015, 0.035, 0.045);
    oval(0.1, 0.015, 0.035, 0.045);
    g.fillStyle = '#2a3d14';
    g.beginPath();
    g.moveTo(-R * 0.36, R * 0.2);
    g.quadraticCurveTo(0, R * 0.1, R * 0.36, R * 0.2);
    g.lineTo(R * 0.38, R * 0.46);
    g.quadraticCurveTo(0, R * 0.6, -R * 0.38, R * 0.46);
    g.fill();
    g.strokeStyle = 'rgba(182,220,122,.35)';
    g.lineWidth = R * 0.035;
    g.beginPath();
    g.moveTo(-R * 0.3, R * 0.31);
    g.quadraticCurveTo(0, R * 0.23, R * 0.3, R * 0.31);
    g.stroke();
    g.fillStyle = dk;
    for (const k of [-1, 1]) oval(k * 0.36, 0.06, 0.125, 0.27, k * -0.12);
    g.beginPath();
    g.moveTo(-R * 0.37, -R * 0.14);
    g.quadraticCurveTo(-R * 0.4, -R * 0.62, 0, -R * 0.63);
    g.quadraticCurveTo(R * 0.4, -R * 0.62, R * 0.37, -R * 0.14);
    g.closePath();
    g.fill();
    g.fillStyle = '#2c4115';
    g.beginPath();
    g.moveTo(-R * 0.44, -R * 0.08);
    g.quadraticCurveTo(-R * 0.46, -R * 0.32, -R * 0.3, -R * 0.32);
    g.quadraticCurveTo(0, -R * 0.4, R * 0.3, -R * 0.32);
    g.quadraticCurveTo(R * 0.46, -R * 0.32, R * 0.44, -R * 0.08);
    g.quadraticCurveTo(0, -R * 0.17, -R * 0.44, -R * 0.08);
    g.fill();
    g.fillStyle = '#d6f09c';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        m = R * (i % 2 ? 0.05 : 0.118);
      g.lineTo(Math.cos(a) * m, -R * 0.245 + Math.sin(a) * m);
    }
    g.closePath();
    g.fill();
    g.restore();
    g.strokeStyle = 'rgba(235,255,190,.55)';
    g.lineWidth = R * 0.05;
    g.beginPath();
    g.arc(0, 0, R * 0.8, 3.5, 5.3);
    g.stroke();
    g.strokeStyle = 'rgba(8,14,3,.8)';
    g.beginPath();
    g.arc(0, 0, R * 0.85, 0, 7);
    g.stroke();
  });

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
  return c;
}

// ───────────────────────── ovládání a kreslení ─────────────────────────
let fonts: Promise<unknown> | null = null,
  fontOk = false,
  SK: HTMLCanvasElement | null = null,
  SPRD = 0;
const SPR = new Map<string, Spr & { t: number }>();
const loadFonts = () =>
  (fonts ??= Promise.all(
    [
      [ptLatin, 'U+0000-00FF,U+2000-206F'],
      [ptExt, 'U+0100-02BA,U+1E00-1EFF']
    ].map(async ([src, unicodeRange]) => {
      const f = new FontFace('PT Mono', `url(${src})`, { unicodeRange });
      document.fonts.add(await f.load());
    })
  ).catch(() => 0));
const STEPS = [7, 8.4, 10, 12, 14.4, 17.2, 20.6, 24.6, 29],
  FIRST = [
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
interface Node {
  c: City;
  x: number;
  y: number;
  ord: number;
  imp: number;
  r: number;
  R: number;
  la: number;
  lt: number;
  side: number;
  f: number;
  look: Look;
  sel: boolean;
  ls: Spr | null;
  lf: number;
  bs: (Spr & { t: number }) | null;
  bq: number;
}
const fmt = (km: number) => String(km).replace(/\B(?=(\d{3})+$)/g, '\u2009') + ' km',
  ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2),
  out = (t: number) => 1 - (1 - t) ** 3;

export function createWorldMap(
  host: HTMLElement,
  o: {
    state: MapState;
    onPick(id: string, km: number): void;
    /** myš najela na město, nebo z něj sjela */ onHover?(id: string | null): void;
    /** malá místa navíc */ extra?: City[];
    /** města, která na mapě nejsou */ bez?(id: string): boolean;
    /** noční podoba: terén ztmavne a mezi něj a jména se kreslí vrstva */ noc?: boolean;
    /** obdélníky [x0,y0,x1,y1] v pixelech při daném měřítku, kam se nesmí psát jména měst */ stitky?(k: number): number[][];
    /** města, na která zrovna něco ukazuje (cena, zakázka, problém): kreslí se i se jménem při každém přiblížení */ treba?(k: number): Set<string>;
    vrstva?(x: CanvasRenderingContext2D, v: { x: number; y: number; s: number }, W: number, H: number, D: number, now: number): boolean;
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
  const cv = o.vrstva ? document.createElement('canvas') : null,
    xv = cv?.getContext('2d') || null;
  root.style.cssText =
    'position:absolute;inset:0;overflow:hidden;background:#0d0a08;cursor:grab;outline:none;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent';
  root.append(cg);
  if (o.noc) {
    cg.style.filter = 'brightness(.62) contrast(1.16) saturate(.5)';
    const n = document.createElement('div');
    n.style.cssText = 'position:absolute;inset:0;background:#8296c8;mix-blend-mode:multiply;pointer-events:none';
    root.append(n);
  }
  if (cv) {
    cv.style.cssText = css;
    cv.style.pointerEvents = 'none';
    root.append(cv);
  }
  root.append(c2);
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
    dim = 0,
    dimT = 0;
  let sel: string | null = null,
    selT = 0,
    hover: string | null = null,
    trip: null | {
      from: string;
      to: string;
      t0: number;
      ms: number;
      k: number;
      res: () => void;
      st?: { k: number; f: () => Promise<void> }[];
      stoji?: boolean;
    } = null;
  let fly: null | { a: number[]; b: number[]; t0: number; ms: number } = null,
    zoom: null | { s: number; px: number; py: number } = null,
    vx = 0,
    vy = 0;
  const keys = new Set<string>(),
    pts = new Map<number, P2>();
  for (const c of o.extra || []) POS[c.id] ||= project(c.lat, c.lon);
  const N: Node[] = [...CITIES.filter(c => !o.bez?.(c.id)), ...(o.extra || [])].map((c, i) => {
      const f = FIRST.indexOf(c.id);
      return {
        c,
        x: POS[c.id][0],
        y: POS[c.id][1],
        ord: -c.pop * 1000 - (f < 0 ? 0 : f < 9 ? 1600 - f : 900 - f) - c.tags.length * 9 + i / 400,
        imp: c.tags[0] === 'male' ? 0.55 : f < 0 ? c.pop : Math.max(c.pop + 0.7, 4.7),
        r: 0,
        R: 0,
        la: 0,
        lt: 0,
        side: 0,
        f: 12,
        look: 'dark' as Look,
        sel: false,
        ls: null,
        lf: 12,
        bs: null,
        bq: 7
      };
    }),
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
        for (const n of N) {
          if (n.ls && (n.ls as any).t < old) n.ls = null;
          if (n.bs && n.bs.t < old) n.bs = null;
        }
      }
    }
    s.t = tLast;
    return s;
  };
  const put = (s: Spr, x: number, y: number, k = 1, a = 1) => {
    if (a <= 0.01) return;
    g.globalAlpha = a;
    g.drawImage(s.c, x - s.ox * k, y - s.oy * k, s.w * k, s.h * k);
    g.globalAlpha = 1;
  };

  // — stav světa —
  const known = (id: string) => !S.known || S.known.includes(id) || id in S.visited || id === S.here;
  const look = () => {
    for (const n of N) {
      const l: Look = S.visited[n.c.id] > 0 ? 'home' : n.c.id in S.visited ? 'znam' : known(n.c.id) ? 'dark' : 'hidden';
      if (l !== n.look) {
        n.look = l;
        n.ls = n.bs = null;
      }
    }
    lay = 0;
    dirty = true;
    if (!terr) return;
    const rad: number[] = [],
      warm: number[] = [],
      clear: number[] = [],
      add = (a: number[], id: string, r: number, v: number) => a.push(...POS[id], r, ...POS[id], v);
    for (const c of CITIES) {
      if (c.tags.includes('jadro')) add(rad, c.id, ...(RAD_KM[c.id] || [95, 0.62]));
      if (S.known?.includes(c.id)) add(clear, c.id, 330, 0.62);
    }
    for (const id of BOMBED) add(rad, id, 130, 0.85);
    for (const id in S.visited)
      if (POS[id]) {
        const v = clamp(S.visited[id]);
        // teplo jen tam, kde se svítí; navštívené město ve tmě zůstane tmavé
        if (v > 0) add(warm, id, 95 + 130 * v, 0.4 + 0.6 * v);
        add(clear, id, 640 + 220 * v, 1);
      }
    if (POS[S.here]) add(clear, S.here, 700, 1);
    terr.state([rad, warm, clear].map(a => new Float32Array(a)) as any);
  };

  // — kamera —
  const lim = () => {
    const kk = clamp(Math.log2(Math.max(cam.s, sMin) / sMin) * 0.9 + 0.06),
      sl = (v: number) => Math.min(v * 0.16, 420) * kk,
      ax = (c: number, v: number, a: number, b: number) => {
        const lo = a + v / 2 - sl(v),
          hi = b - v / 2 + sl(v);
        return lo > hi ? clamp(c, (a + b) / 2 - sl(v), (a + b) / 2 + sl(v)) : clamp(c, lo, hi);
      };
    cam.s = clamp(cam.s, sMin, sMax);
    cam.x = ax(cam.x, W / cam.s, BX, BX1);
    cam.y = ax(cam.y, H / cam.s, BY0, BY1);
  };
  const sx = (x: number) => (x - cam.x) * cam.s + W / 2,
    sy = (y: number) => (y - cam.y) * cam.s + H / 2,
    wx = (px: number) => (px - W / 2) / cam.s + cam.x,
    wy = (py: number) => (py - H / 2) / cam.s + cam.y;
  const zoomAt = (s: number, px: number, py: number) => {
      const X = wx(px),
        Y = wy(py);
      cam.s = clamp(s, sMin, sMax);
      cam.x = X - (px - W / 2) / cam.s;
      cam.y = Y - (py - H / 2) / cam.s;
      lim();
    },
    stop = () => {
      fly = zoom = null;
      vx = vy = 0;
    };
  const flyTo = (x: number, y: number, s: number, t: number) => {
    stop();
    if (t <= 0) {
      cam.x = x;
      cam.y = y;
      cam.s = s;
      lim();
      lay = 0;
    } else {
      const q = { ...cam };
      cam.x = x;
      cam.y = y;
      cam.s = s;
      lim();
      const b = [cam.x, cam.y, cam.s];
      Object.assign(cam, q);
      fly = { a: [cam.x, cam.y, cam.s], b, t0: performance.now(), ms: t };
    }
    wake();
  };
  const homeS = () => clamp(W / clamp(W * 1.6, 850, 2500), sMin, sMax);

  // — rozmístění odznaků a jmen: nic se nepřekrývá, nezávisí na posunu —
  const radius = (n: Node, z: number) =>
    Math.min(
      5.4 + (n.imp + (n.look === 'home' ? 1.1 : n.look === 'znam' ? 0.7 : n.look === 'hidden' ? -0.4 : 0) + Math.max(z, -0.55) * 1.12 - 3.9) * 5,
      15.5 + n.c.pop * 2.9
    );
  const nm = (n: Node) => (n.look === 'hidden' ? '???' : n.c.cs);
  /** Vzdálenost jména od středu odznaku a samotné jméno: posun středu, půlka šířky a výšky. */
  const lr = (n: Node, R: number) =>
    n.c.id === S.here && !trip ? 24 : n.sel ? Math.max(R, 6) + 10 : R + (n.look === 'home' ? 6 : n.look === 'znam' ? 4 : 2);
  const spot = (n: Node, r: number, i = n.side, f = n.f) => {
    const w = textW(nm(n), f) / 2 + 3,
      h = f * 0.62;
    return [i < 2 ? 0 : i === 2 ? r + w : -r - w, i === 0 ? -r - h : i === 1 ? r + h + 1 : 0, w, h];
  };
  const boxed = (n: Node, x: number, y: number, r: number, i?: number, f?: number) => {
      const d = spot(n, r, i, f);
      return [x + d[0] - d[2], y + d[1] - d[3], x + d[0] + d[2], y + d[1] + d[3]];
    },
    covers = (B: number[][]) => (x: number, y: number) => B.some(q => x > q[0] - 8 && x < q[2] + 8 && y > q[1] - 8 && y < q[3] + 8);
  let kmI = 0,
    kmOn = true;
  const goal = () => {
    const t = trip ? trip.to : sel;
    return t && t !== S.here && ND[S.here] ? ND[t] : null;
  };
  const layout = () => {
    lay = cam.s;
    const z = Math.log2(cam.s / 0.15),
      k = cam.s,
      P: number[][] = [],
      B: number[][] = [],
      tr = o.treba?.(k) || new Set<string>(),
      pr = (n: Node) =>
        n.c.id === S.here ? -1e6 : n.c.id === sel ? -9e5 : tr.has(n.c.id) ? -8e5 + n.ord : n.c.id in S.visited ? n.ord - 2500 : n.ord,
      L = N.slice().sort((a, b) => pr(a) - pr(b)),
      free = (x: number, y: number, r: number) => {
        for (const q of P) {
          const a = q[0] - x,
            b = q[1] - y,
            m = q[2] + r;
          if (a * a + b * b < m * m) return false;
        }
        return true;
      };
    for (const n of L) {
      const me = n.c.id === S.here && !trip,
        x = n.x * k,
        y = n.y * k;
      let r = me ? 19 : radius(n, z);
      n.sel = n.c.id === sel;
      if (n.sel) r = Math.max(r, 13);
      else if (tr.has(n.c.id)) r = Math.max(r, 9);
      else if (n.look === 'home') r = Math.max(r, 9);
      else if (n.look === 'znam') r = Math.max(r, 8);
      n.lt = 0;
      if (r < 2.6) {
        n.R = 0;
        continue;
      }
      if (r >= 7 && !free(x, y, r + 2)) r = Math.min(r * 0.72, 9) >= 7 && free(x, y, Math.min(r * 0.72, 9) + 1.5) ? Math.min(r * 0.72, 9) : 3.4;
      if (r < 7) {
        r = Math.min(r, 4.6);
        if (!free(x, y, r + 1.4)) {
          n.R = 0;
          continue;
        }
      }
      n.R = r;
      P.push([x, y, r]);
    }
    const gap = z < 1 ? 5 : 2.5,
      Q: number[][] = [],
      touch = (a: number[], q: number[]) => {
        const dx = Math.max(a[0] - q[0], 0, q[0] - a[2]),
          dy = Math.max(a[1] - q[1], 0, q[1] - a[3]);
        return dx * dx + dy * dy < (q[2] + 0.5) ** 2;
      };
    const hit = (a: number[], own: Node | null, big = false) => {
      for (const b of B) if (a[0] < b[2] + gap && a[2] > b[0] - gap && a[1] < b[3] + gap * 0.6 && a[3] > b[1] - gap * 0.6) return true;
      for (const q of P) if (!(big && q[2] < 7) && !(own && q[0] === own.x * k && q[1] === own.y * k) && touch(a, q)) return true;
      if (!big) for (const q of Q) if (touch(a, q)) return true;
      return false;
    };
    // jména startu a cíle, pak kilometry, pak teprve ostatní jména: šipce i číslu se vyhnou
    const E = goal(),
      M = ND[S.here];
    let todo = !!E;
    for (const q of o.stitky?.(k) || []) B.push(q);
    kmI = 0;
    kmOn = true;
    if (M && !trip) Q.push([M.x * k, M.y * k, 23]);
    if (sel) Q.push([ND[sel].x * k, ND[sel].y * k, Math.max(ND[sel].R, 13) + 10]);
    const reserve = () => {
      const a = ND[S.here],
        b = E!,
        A: P2 = [a.x * k, a.y * k],
        C: P2 = [b.x * k, b.y * k],
        rB = Math.max(b.R, 13) + 7,
        G = span(A, C, 0, 1, 23, rB),
        txt = fmt(kmBetween(S.here, b.c.id)),
        w = textW(txt, 14.5) / 2 + 4;
      kmOn = onArrow(G, txt, covers(B)) >= 0;
      if (!kmOn || trip) {
        const F = trip ? span(A, C, Math.max(0, 1 - (84 + rB) / G.q.L), 1, 24, rB) : G,
          at = (i: number) => {
            const [X, Y] = beside(F, (F.s0 + F.e1) / 2, w * 2 - 8, i);
            return [X - w, Y - 10, X + w, Y + 10];
          };
        for (let i = 9; i >= 0; i--) if (!hit(at(i), null, true)) kmI = i;
        B.push(at(kmI));
      }
      if (G.len > 8)
        for (let i = 0, m = Math.min(80, 2 + ((G.len / 14) | 0)); i <= m; i++) {
          const p = G.q.at(lerp(G.s0, G.e1, i / m));
          Q.push([p[0], p[1], i > m - 3 ? 15 : 9]);
        }
    };
    for (const n of L) {
      const me = n.c.id === S.here,
        big = n.sel || me || n.c.id === hover;
      if (todo && !me && !n.sel) {
        todo = false;
        reserve();
      }
      if (!n.R && !big) continue;
      if (n.R < 7 && !big && !(n.R >= 3.8 && n.c.pop > 3 && z > -0.2) && !(n.R && tr.has(n.c.id))) continue;
      if (n.look === 'hidden' && !big && z < 2.4) continue;
      const f = Math.round(clamp(10.4 + n.c.pop * 0.55 + z * 0.95, 11, 17) + (big ? 1.4 : 0)),
        r = lr(n, n.R),
        x = n.x * k,
        y = n.y * k,
        box = (i: number) => boxed(n, x, y, r, i, f),
        ord = [0, 1, 2, 3];
      // jméno startu a cíle uhne na stranu od šipky
      if (E && (me || n === E)) {
        const t = me ? E : M,
          X = t.x - n.x,
          Y = t.y - n.y,
          q = Math.hypot(X, Y) || 1,
          bad = (i: number) => i + ([-Y, Y, X, -X][i] / q > 0.3 ? 10 : 0);
        ord.sort((a, b) => bad(a) - bad(b));
      }
      let ok = -1;
      for (const i of ord)
        if (!hit(box(i), n, big)) {
          ok = i;
          break;
        }
      if (big && ok < 0) ok = ord[0];
      if (ok >= 0) B.push(box(ok));
      if (ok < 0) continue;
      n.lt = 1;
      if (ok !== n.side || f !== n.f) {
        if (ok !== n.side) n.la = Math.min(n.la, 0.15);
        n.side = ok;
        n.f = f;
      }
    }
  };

  // — šipka: ohnutá, u hráče úzká a průhledná, na ní kilometry —
  const bez = (a: P2, b: P2) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      L = Math.hypot(dx, dy) || 1,
      k = Math.min(0.11, 26 / L + 0.06) * L * (dx >= 0 ? 1 : -1),
      m: P2 = [(a[0] + b[0]) / 2 + (dy / L) * k, (a[1] + b[1]) / 2 - (dx / L) * k];
    return {
      L,
      at: (t: number): P2 => {
        const u = 1 - t;
        return [u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]];
      },
      dir: (t: number): P2 => {
        const x = 2 * (1 - t) * (m[0] - a[0]) + 2 * t * (b[0] - m[0]),
          y = 2 * (1 - t) * (m[1] - a[1]) + 2 * t * (b[1] - m[1]),
          q = Math.hypot(x, y) || 1;
        return [x / q, y / q];
      }
    };
  };
  type Span = ReturnType<typeof span>;
  const span = (A: P2, E: P2, t0: number, t1: number, rA: number, rB: number) => {
    const q = bez(A, E),
      s0 = clamp(t0 + rA / q.L),
      e1 = clamp(t1 - rB / q.L),
      len = Math.max(0, (e1 - s0) * q.L),
      hl = Math.min(34, len * 0.5);
    return { q, s0, e1, len, hl, eb: e1 - hl / q.L };
  };
  /** Nejdelší kus šipky, kde nic nevadí (od–do), nebo null. */
  const run = (G: Span, end: number, bad: (x: number, y: number) => boolean) => {
    const no = (u: number) => {
        const p = G.q.at(lerp(G.s0, end, u / 60));
        return bad(p[0], p[1]);
      },
      edge = (ok: number, ko: number) => {
        for (let i = 0; i < 5; i++) {
          const m = (ok + ko) / 2;
          if (no(m)) ko = m;
          else ok = m;
        }
        return ok;
      };
    let a = -1,
      b = -1,
      c = -1;
    for (let i = 0; i <= 60; i++)
      if (no(i)) c = -1;
      else {
        if (c < 0) c = i;
        if (i - c > b - a) {
          a = c;
          b = i;
        }
      }
    if (a < 0) return null;
    if (a > 0) a = edge(a, a - 1);
    if (b < 60) b = edge(b, b + 1);
    return [lerp(G.s0, end, a / 60), lerp(G.s0, end, b / 60)];
  };
  /** Kde na šipce mají být kilometry; −1 = nevejdou se. */
  const onArrow = (G: Span, txt: string, bad: (x: number, y: number) => boolean) => {
    const r = G.len > 40 ? run(G, G.eb, bad) : null;
    return r && ((r[1] - r[0]) / (G.eb - G.s0)) * G.len > textW(txt, 16.5) + 26 ? lerp(r[0], r[1], 0.56) : -1;
  };
  /** Místo vedle šipky: sudé i = obvyklá strana, liché druhá, dál od šipky s rostoucím i. */
  const beside = (G: Span, t: number, w: number, i: number): P2 => {
    const c = G.q.at(t),
      e = G.q.dir(t),
      s = (Math.abs(e[0]) > 0.5 ? (e[0] > 0 ? -1 : 1) : e[1] > 0 ? 1 : -1) * (i & 1 ? -1 : 1),
      nx = e[1] * s,
      ny = -e[0] * s,
      o = Math.abs(nx) * (w / 2 + 16) + Math.abs(ny) * 26 + (G.len < 40 ? 12 : 0) + (i >> 1) * 13;
    return [c[0] + nx * o, c[1] + ny * o];
  };
  /** Kilometry: tmavě na šipce, nebo zeleně vedle ní. False = obrázek ještě není hotový. */
  const kmText = (txt: string, G: Span, t: number, p: P2, a: number) => {
    if (t < 0 && !trip) {
      const L = sprite('km' + txt, () => label(txt, 14.5, D, '#c3ea84', 3, 1.2));
      if (L) put(L, p[0], p[1], 1, a);
      return !!L;
    }
    g.save();
    g.globalAlpha = a;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 3.6;
    if (t < 0) {
      g.font = 'bold 14.5px "PT Mono",monospace';
      g.strokeStyle = 'rgba(8,12,4,.8)';
      g.strokeText(txt, p[0], p[1]);
      g.fillStyle = '#c3ea84';
      g.fillText(txt, p[0], p[1]);
    } else {
      const c = G.q.at(t),
        e = G.q.dir(t);
      let an = Math.atan2(e[1], e[0]);
      if (an > 1.58 || an < -1.56) an += Math.PI;
      g.translate(c[0], c[1]);
      g.rotate(an);
      g.font = 'bold 16.5px "PT Mono",monospace';
      g.strokeStyle = 'rgba(176,226,92,.50)';
      g.strokeText(txt, 0, 0.8);
      g.fillStyle = '#0a1204';
      g.fillText(txt, 0, 0.8);
    }
    g.restore();
    return true;
  };
  const arrow = (Z: Span, a: number) => {
    const { q, s0, e1, len, hl, eb } = Z;
    if (len < 8) return;
    const hw = Math.min(21, 7 + hl * 0.42),
      n = Math.min(90, 12 + Math.round(len / 24)),
      fat = Math.min(1, len / 120 + 0.3),
      w = (u: number) => lerp(5.2, 11.5, Math.min(1, u * 1.35)) * fat,
      no = (i: number) => {
        const h = Math.sin(i * 127.1 + 3) * 43758.5;
        return h - Math.floor(h);
      };
    const off = (u: number, m: number): P2 => {
        const t = lerp(s0, eb, u),
          p = q.at(t),
          d = q.dir(t);
        return [p[0] - d[1] * m, p[1] + d[0] * m];
      },
      l: P2[] = [],
      r: P2[] = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        m = w(u);
      l.push(off(u, m * (0.93 + 0.13 * no(i))));
      r.push(off(u, -m * (0.93 + 0.13 * no(i + 500))));
    }
    const p = q.at(eb),
      d = q.dir(eb),
      tip = q.at(e1),
      H: P2[] = [
        [-5, hw],
        [hl * 0.42, hw * 0.52],
        [hl, 0],
        [hl * 0.42, -hw * 0.52],
        [-5, -hw]
      ],
      path = (ox: number, oy: number) => {
        g.beginPath();
        for (const v of l) g.lineTo(v[0] + ox, v[1] + oy);
        for (const [x, y] of H) g.lineTo(p[0] + d[0] * x - d[1] * y + ox, p[1] + d[1] * x + d[0] * y + oy);
        for (let i = r.length - 1; i >= 0; i--) g.lineTo(r[i][0] + ox, r[i][1] + oy);
        g.closePath();
      };
    g.save();
    g.globalAlpha = a;
    g.lineJoin = 'round';
    const P0 = q.at(s0),
      G = g.createLinearGradient(P0[0], P0[1], tip[0], tip[1]),
      K = g.createLinearGradient(P0[0], P0[1], tip[0], tip[1]);
    G.addColorStop(0, 'rgba(116,160,48,.10)');
    G.addColorStop(0.22, 'rgba(126,176,46,.42)');
    G.addColorStop(1, 'rgba(140,196,48,.60)');
    K.addColorStop(0, 'rgba(6,10,2,0)');
    K.addColorStop(0.25, 'rgba(6,10,2,.30)');
    K.addColorStop(1, 'rgba(6,10,2,.44)');
    path(1.5, 3.5);
    g.fillStyle = K;
    g.fill();
    path(0, 0);
    g.fillStyle = G;
    g.fill();
    g.lineWidth = 1.4;
    g.strokeStyle = K;
    g.stroke();
    path(0, 0);
    g.clip();
    // jednotlivé štětiny: každá začíná a končí jinde
    for (let k = 0; k < 13; k++) {
      const v = no(k * 7 + 1),
        o2 = lerp(-0.96, 0.96, k / 12),
        b0 = no(k + 40) ** 2 * 0.5,
        b1 = 1 - no(k + 80) * 0.16,
        c0 = off(b0, 0),
        c1 = off(b1, 0),
        Q = g.createLinearGradient(c0[0], c0[1], c1[0], c1[1]),
        c = k % 3 === 1 ? '24,44,6' : v > 0.6 ? '196,238,120' : '144,198,56',
        m = k % 3 === 1 ? 0.16 + v * 0.2 : 0.1 + v * 0.2;
      Q.addColorStop(0, `rgba(${c},0)`);
      Q.addColorStop(0.12, `rgba(${c},${m})`);
      Q.addColorStop(0.85, `rgba(${c},${m})`);
      Q.addColorStop(1, `rgba(${c},0)`);
      g.beginPath();
      for (let i = 0; i <= n; i++) {
        const u = lerp(b0, b1, i / n),
          e = off(u, w(u) * o2 + (no(i + k * 31) - 0.5) * 1.1);
        g.lineTo(e[0], e[1]);
      }
      g.lineWidth = 0.7 + v * 3.1;
      g.strokeStyle = Q;
      g.stroke();
    }
    g.restore();
  };

  // — města a jména —
  const stepOf = (r: number) => {
      for (const q of STEPS) if (q >= r * 0.95) return q;
      return STEPS[STEPS.length - 1];
    },
    here = () => ND[S.here],
    glow = mk(96, 96, 1, q => {
      q.translate(48, 48);
      const G = q.createRadialGradient(0, 0, 6, 0, 0, 48);
      G.addColorStop(0, 'rgba(255,170,80,.62)');
      G.addColorStop(0.4, 'rgba(255,140,50,.22)');
      G.addColorStop(1, 'rgba(255,120,30,0)');
      q.fillStyle = G;
      q.fillRect(-48, -48, 96, 96);
    });
  const ring = (x: number, y: number, r: number, w: number, c: string, a = 0, b = 7) => {
    g.lineWidth = w;
    g.strokeStyle = c;
    g.beginPath();
    g.arc(x, y, r, a, b);
    g.stroke();
  };
  const tag = (n: Node, x: number, y: number, r: number, a: number) => {
    const big = n.sel || n.c.id === S.here || n.c.id === hover,
      txt = nm(n),
      col = big ? '#f7edca' : n.look === 'home' ? '#ffcb86' : n.look === 'hidden' ? '#9ba29d' : n.look === 'znam' ? '#f3e9cb' : '#c6bea2',
      nw = sprite('j' + txt + n.f + col, () => label(txt, n.f, D, col, hash(n.c.id), big ? 1.25 : 1)),
      s = nw || n.ls;
    if (!s) return false;
    if (nw) {
      n.ls = nw;
      n.lf = n.f;
    }
    const d = spot(n, r);
    put(s, x + d[0], y + d[1], n.f / n.lf, a);
    return !!nw;
  };
  const token2 = (x: number, y: number, k = 1, rot = 0) => {
    const s = sprite('já', () => token(20, D));
    if (!s) return;
    if (rot) {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      put(s, 0, 0, k);
      g.restore();
    } else put(s, x, y, k);
  };
  let hop: null | { x: number; y: number; t: number } = null;
  const drawTop = (now: number, dt: number) => {
    let busy = false;
    g.setTransform(D, 0, 0, D, 0, 0);
    g.clearRect(0, 0, W, H);
    qEnd = performance.now() + (first ? 70 : pts.size || zoom || fly ? 3 : 6);
    if (Math.abs(Math.log(cam.s / (lay || 1e-9))) > 0.035) layout();
    const e = 1 - Math.exp(-dt / 65),
      eL = 1 - Math.exp(-dt / 95),
      da = 1 - 0.5 * dim,
      T: [Node, number, number][] = [];
    let S1: [Node, number, number] | null = null;
    for (const n of DR) {
      const me = n.c.id === S.here && !trip,
        x = sx(n.x),
        y = sy(n.y),
        off = x < -90 || y < -50 || x > W + 90 || y > H + 50;
      if (off || first) {
        n.r = n.R;
        n.la = n.lt;
      } else {
        if (Math.abs(n.r - n.R) > 0.06) {
          n.r += (n.R - n.r) * e;
          busy = true;
        } else n.r = n.R;
        if (Math.abs(n.la - n.lt) > 0.01) {
          n.la += (n.lt - n.la) * eL;
          busy = true;
        } else n.la = n.lt;
      }
      if (off) continue;
      if (n.r < 0.7 && n.la < 0.02) continue;
      if (n.la > 0.02) T.push([n, x, y]);
      if (me) continue;
      if (n.sel) {
        S1 = [n, x, y];
        continue;
      }
      if (n.r >= 0.7) disc(n, x, y, da) || (busy = true);
    }
    // šipka a místo pro kilometry se spočítají první, jména pod nimi zeslábnou
    const h = here(),
      hp: P2 = h ? [sx(h.x), sy(h.y)] : [0, 0],
      ar: P2[] = [];
    let G: Span | null = null,
      kmS = '',
      kmT = -1,
      kmP: P2 = [0, 0],
      grow = 1;
    const b = goal();
    if (b && h) {
      const bp: P2 = [sx(b.x), sy(b.y)],
        rB = Math.max(b.r, 13) + 7,
        away = (x: number, y: number) => x < 50 || x > W - 50 || y < 34 || y > H - 34,
        full = span(hp, bp, trip ? trip.k : 0, 1, trip ? 24 : 23, rB),
        names = [boxed(b, bp[0], bp[1], lr(b, b.r))];
      if (!trip) names.push(boxed(h, hp[0], hp[1], 24));
      const over = covers(names);
      grow = trip || calm ? 1 : clamp((now - selT) / 420);
      G = grow < 1 ? span(hp, bp, 0, Math.max(0.02, out(grow)), 23, lerp(0, rB, grow)) : full;
      kmS = fmt(Math.round(kmBetween(S.here, b.c.id) * (trip ? 1 - trip.k : 1)));
      kmT = onArrow(G, kmS, (x, y) => away(x, y) || over(x, y));
      if (kmT < 0) {
        const r = run(full, full.e1, away),
          w = textW(kmS, 14.5);
        kmP = beside(full, r ? (r[0] + r[1]) / 2 : (full.s0 + full.e1) / 2, w, kmI);
        if (grow < 1 && kmOn) kmS = '';
        else for (let x = 6 - w / 2; x < w / 2; x += 9) ar.push([kmP[0] + x, kmP[1]]);
      }
      if (G.len > 8) for (let i = 0, n = Math.min(60, (6 + G.len / 26) | 0); i <= n; i++) ar.push(G.q.at(lerp(G.s0, G.e1, i / n)));
    }
    const under = (n: Node, x: number, y: number) => {
      if (!ar.length) return 1;
      const [X, Y, w, h] = spot(n, lr(n, n.r));
      for (const p of ar) if (Math.abs(p[0] - x - X) < w + 8 && Math.abs(p[1] - y - Y) < h + 9) return 0.22;
      return 1;
    };
    T.sort((a, b) => b[0].ord - a[0].ord);
    for (const [n, x, y] of T)
      if (!n.sel && n.c.id !== S.here && n.c.id !== hover) tag(n, x, y, lr(n, n.r), n.la * da * under(n, x, y)) || (busy = true);
    const hn = hover && hover !== sel && hover !== S.here ? ND[hover] : null;
    if (hn && hn.r > 0.7) {
      const x = sx(hn.x),
        y = sy(hn.y);
      disc(hn, x, y, da, 1.08);
      ring(x, y, hn.r * 1.08 + 2.5, 1.4, 'rgba(247,237,202,.75)');
      tag(hn, x, y, hn.r + 4, Math.max(hn.la, 0.4) * da) || (busy = true);
    }
    let tp = hp;
    if (trip && G) {
      const q = G.q;
      tp = q.at(trip.k);
      const p0 = Math.max(0, trip.k - 20 / q.L);
      g.fillStyle = 'rgba(168,220,84,.55)';
      for (let d = 14; d < p0 * q.L; d += 11) {
        const c = q.at(d / q.L);
        g.beginPath();
        g.arc(c[0], c[1], 1.9, 0, 7);
        g.fill();
      }
      if (h && trip.k > 0.02) disc(h, hp[0], hp[1], da * clamp(trip.k * 8));
      busy = true;
    }
    if (G) {
      arrow(G, clamp(grow * 3));
      if (grow < 1) busy = true;
    }
    if (S1) {
      const [n, x, y] = S1,
        r = Math.max(n.r, 6),
        a = calm ? 0 : now / 2600;
      disc(n, x, y, 1);
      for (let i = 0; i < 4; i++) {
        ring(x, y, r + 7.5, 4.6, 'rgba(8,14,3,.55)', a + i * 1.5708, a + i * 1.5708 + 1.02);
        ring(x, y, r + 7.5, 2.4, '#a9dc4c', a + i * 1.5708 + 0.02, a + i * 1.5708 + 1);
      }
      tag(n, x, y, lr(n, n.r), 1) || (busy = true);
    }
    if (G && kmS && !kmText(kmS, G, kmT, kmP, clamp(grow * 3))) busy = true;
    if (hop) {
      const t = (now - hop.t) / 700;
      if (t >= 1) hop = null;
      else {
        ring(sx(hop.x), sy(hop.y), 20 + out(t) * 46, 3 * (1 - t), `rgba(180,230,90,${0.8 * (1 - t)})`);
        busy = true;
      }
    }
    if (h || trip) {
      const w = trip ? Math.sin(now / 90) : 0;
      token2(tp[0], tp[1] - Math.abs(w) * 2.4, 1, w * 0.07);
      if (h && !trip) tag(h, hp[0], hp[1], 24, 1) || (busy = true);
    }
    return busy;
  };
  /** Odznak nebo nýt; false = obrázek ještě není hotový. */
  const disc = (n: Node, x: number, y: number, a: number, k = 1) => {
    const home = n.look === 'home',
      r = n.r * k;
    if (home && r > 4) {
      g.globalCompositeOperation = 'lighter';
      put(glow, x, y, r / 17, a * 0.8);
      g.globalCompositeOperation = 'source-over';
    }
    let q = r >= 6.2 ? stepOf(n.r) : 0,
      s = q && sprite(n.c.id + q + n.look, () => badge(q, D, n.c, n.look));
    const ok = !!s || !q;
    if (s) {
      n.bs = s;
      n.bq = q;
    } else if (q && n.bs) {
      s = n.bs;
      q = n.bq;
    }
    if (!s) {
      const w = Math.max(2, Math.round(Math.min(r, 6) * 2) / 2),
        v = spr.get('n' + w + n.look) || sprite('n' + w + n.look, () => rivet(w, D, n.look));
      if (v) put(v, x, y, r / w, a);
      return ok;
    }
    put(s, x, y, r / q, a);
    if (n.look === 'znam') {
      // tady už hráč byl
      g.globalAlpha = a;
      ring(x, y, r + 2.4, 1.5, 'rgba(243,233,203,.62)');
      g.globalAlpha = 1;
    }
    if (home) {
      const v = clamp(S.visited[n.c.id] || 0),
        R = r + 3.1,
        w = clamp(r * 0.17, 2, 3.8);
      g.globalAlpha = a;
      ring(x, y, R, w + 1.8, 'rgba(10,8,5,.74)');
      ring(x, y, R, w, 'rgba(255,179,90,.20)');
      if (v > 0.004) {
        g.lineCap = 'round';
        ring(x, y, R, w, v > 0.995 ? '#ffdf9c' : '#ffb35a', -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(v, 0.02));
        g.lineCap = 'butt';
      }
      g.globalAlpha = 1;
    }
    return ok;
  };
  const DR = N.slice().sort((a, b) => a.imp - b.imp);

  // — terén: co je vidět, to se peče; hotová úroveň se prolne přes starou —
  let prev = -9,
    fadeT = 0,
    Lb = 0,
    bakes = touchy ? 1.5 : 4,
    shown = false;
  const level = (s: number) => clamp(Math.round(Math.log2((s * dG) / S0)), Lb, LMAX),
    view = (c: { x: number; y: number; s: number }, m = 0): Rect => {
      const w = (W / c.s) * (1 + m),
        h = (H / c.s) * (1 + m);
      return [c.x - w / 2, c.y - h / 2, w, h];
    };
  const aim = () => {
    if (fly) return { x: fly.b[0], y: fly.b[1], s: fly.b[2] };
    if (!zoom) return cam;
    const s = clamp(zoom.s, sMin, sMax);
    return { x: wx(zoom.px) - (zoom.px - W / 2) / s, y: wy(zoom.py) - (zoom.py - H / 2) / s, s };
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
      ey = (j: number, w: number) => wy(Math.round(sy(BY0 + j * w) * dG) / dG),
      h = trip ? null : here();
    let tk = [0, 0, 1, 0];
    if (h) tk = [h.x, h.y, 700, 1];
    else if (trip) {
      const b = ND[trip.to],
        a = ND[trip.from],
        p = bez([sx(a.x), sy(a.y)], [sx(b.x), sy(b.y)]).at(trip.k);
      tk = [wx(p[0]), wy(p[1]), 640, 1];
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cg.width, cg.height);
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform4f(u.V, 2 / v[2], -2 / v[3], -1 - (2 * v[0]) / v[2], 1 + (2 * v[1]) / v[3]);
    t.bindT(u, {
      tN: t.N,
      tS: t.St![1].t,
      tO: t.St![0].t,
      bx: [BX, BY0, 1 / BW, 1 / BH],
      res: [cg.width, cg.height],
      tk,
      tm: calm ? 20 : (now / 1000) % 5000,
      ms: smooth(clamp(ms)),
      dim,
      z: cam.s,
      al: 1,
      tab: 0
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
    if (v[0] < BX + 60 / cam.s || v[1] < BY0 + 60 / cam.s || v[0] + v[2] > BX1 - 60 / cam.s || v[1] + v[3] > BY1 - 60 / cam.s) {
      gl.bindTexture(gl.TEXTURE_2D, t.N);
      gl.uniform1f(u.tab, 1);
      quad(v[0], v[1], v[2], v[3], 0, 0, 1, 1);
      gl.uniform1f(u.tab, 0);
    }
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
    hop = { x: ND[t.to].x, y: ND[t.to].y, t: performance.now() };
    look();
    wake();
    t.res();
  };
  let sk: HTMLCanvasElement | null = null,
    vis = false,
    timer: any = 0,
    ambient = 0;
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
        trip.k = ease2(clamp((now - trip.t0) / trip.ms));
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
    }
    dimT = trip ? 1 : 0;
    if (Math.abs(dim - dimT) > 0.004) {
      dim += (dimT - dim) * (1 - Math.exp(-dt / 160));
      act = true;
    } else dim = dimT;
    if (ms < 1) {
      ms = Math.min(1, ms + dt / 900);
      act = true;
    }
    if (pts.size) act = true;
    const quiet = !act && !dirty;
    if (quiet && now - tDraw < (touchy ? 47 : 31)) {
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
    const w = act || dirty || ambient > 0 || (sel && !calm);
    dirty = false;
    tDraw = now;
    if (terr) {
      if (bakeSome(now, !act)) act = true;
      drawGL(now);
    }
    if (sk) sk.style.transform = `translate(${sx(BX)}px,${sy(BY0)}px) scale(${(BW * cam.s) / sk.width})`;
    if (w) {
      ambient = drawTop(now, dt) ? 2 : Math.max(0, ambient - 1);
      if (ambient > 0) act = true;
    }
    if (xv && cv) {
      xv.setTransform(D, 0, 0, D, 0, 0);
      xv.clearRect(0, 0, W, H);
      if (o.vrstva!(xv, cam, W, H, D, now)) act = true;
    }
    if (first) {
      first = false;
      performance.mark('mapa:nárys');
    }
    if (act || (terr && !calm) || (sel && !calm)) raf = requestAnimationFrame(frame);
  };
  const ease2 = (t: number) => (t < 0.12 ? (t * t) / 0.24 / 0.88 : t > 0.88 ? 1 - (1 - t) ** 2 / 0.24 / 0.88 : (t - 0.06) / 0.88);

  // — myš, prsty, kolečko, šipky —
  const at = (e: { clientX: number; clientY: number }): P2 => {
    const r = root.getBoundingClientRect();
    return [(e.clientX - r.left) * (W / (r.width || 1)), (e.clientY - r.top) * (H / (r.height || 1))];
  };
  const near = (px: number, py: number, touch: boolean) => {
    let b: Node | null = null,
      m = 1;
    const h = here();
    if (h && !trip && Math.hypot(sx(h.x) - px, sy(h.y) - py) < 21) return h;
    for (const n of N) {
      if (n.R < 1 || n.c.id === S.here) continue;
      const d = Math.hypot(sx(n.x) - px, sy(n.y) - py) / Math.max(n.R + (touch ? 12 : 5), touch ? 23 : 12);
      if (d < m) {
        m = d;
        b = n;
      }
    }
    if (b) return b;
    for (const n of N)
      if (n.la > 0.5 && n.R) {
        const d = spot(n, lr(n, n.r)),
          w = d[2] + 2,
          h = n.f * 0.8;
        if (Math.abs(sx(n.x) + d[0] - px) < w && Math.abs(sy(n.y) + d[1] - py) < h) return n;
      }
    return null;
  };
  let down: null | { x: number; y: number; t: number; far: boolean; tr: number[][] } = null,
    tap = { t: -1e9, x: 0, y: 0 },
    pinch: null | { d: number; s: number; x: number; y: number } = null;
  const two = () => {
      const [a, b] = [...pts.values()];
      return { d: Math.max(12, Math.hypot(a[0] - b[0], a[1] - b[1])), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
    },
    setHover = (id: string | null) => {
      if (hover === id) return;
      hover = id;
      o.onHover?.(id);
      root.style.cursor = id ? 'pointer' : pts.size ? 'grabbing' : 'grab';
      lay = 0;
      wake();
    };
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
          if (e.pointerType === 'mouse' && !trip) setHover(near(p[0], p[1], false)?.c.id || null);
          return;
        }
        if (pinch && pts.size >= 2) {
          pts.set(e.pointerId, p);
          const t = two();
          cam.s = clamp((pinch.s * t.d) / pinch.d, sMin, sMax);
          cam.x = pinch.x - (t.x - W / 2) / cam.s;
          cam.y = pinch.y - (t.y - H / 2) / cam.s;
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
            const again = e.timeStamp - tap.t < 330 && Math.hypot(p[0] - tap.x, p[1] - tap.y) < 34;
            tap = again ? { t: -1e9, x: 0, y: 0 } : { t: e.timeStamp, x: p[0], y: p[1] };
            if (again) {
              zoom = { s: clamp(cam.s * 2.3, sMin, sMax), px: p[0], py: p[1] };
              return;
            }
            const n = trip ? null : near(p[0], p[1], e.pointerType !== 'mouse');
            if (n) {
              if (n.c.id !== S.here) pickSel(n.c.id);
              o.onPick(n.c.id, kmBetween(S.here, n.c.id));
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
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !W || !root.getClientRects().length) return;
        const a = document.activeElement as HTMLElement | null;
        if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
        if (sipka(e).startsWith('Arrow')) {
          e.preventDefault();
          if (!keys.size) stop();
          keys.add(sipka(e));
          wake();
        } else if ('+=-'.includes(e.key) && e.key.length === 1) {
          fly = null;
          zoom = { s: clamp((zoom ? zoom.s : cam.s) * (e.key === '-' ? 1 / 1.5 : 1.5), sMin, sMax), px: W / 2, py: H / 2 };
          wake();
        }
      }
    ],
    [
      window,
      'keyup',
      (e: KeyboardEvent) => {
        keys.delete(sipka(e));
      }
    ],
    [
      window,
      'blur',
      () => {
        keys.clear();
      }
    ],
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
      for (const n of N) n.ls = n.bs = null;
    }
    D = d;
    dG = Math.min(2, d);
    c2.width = Math.round(W * D);
    c2.height = Math.round(H * D);
    if (cv) {
      cv.width = c2.width;
      cv.height = c2.height;
    }
    cg.width = Math.round(W * dG);
    cg.height = Math.round(H * dG);
    sMin = Math.min(W / (BW * 1.03), H / (BH * 1.03));
    if (sMin * BW < W * 0.72) sMin = Math.min((W * 0.72) / BW, H / (BH * 0.9));
    sMax = clamp(Math.max(W, H) / 300, 2.2, 5.5);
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
  vg.style.cssText = css + ';background:radial-gradient(75% 90% at 46% 44%,transparent 30%,rgba(5,5,6,.62));pointer-events:none';
  sk.after(vg);
  cg.style.opacity = '0';
  look();
  resize();
  loadFonts().then(() => {
    if (!fontOk) {
      fontOk = true;
      TW.clear();
      for (const k of [...spr.keys()]) if (/^j|^km/.test(k)) spr.delete(k);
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
    polomer: id => (id === S.here ? 21 : (ND[id]?.R || 0) + (id === sel ? 9 : 0)),
    rozloz() {
      lay = 0;
      dirty = true;
      wake();
    },
    focus(id, t = 750) {
      const n = ND[id];
      if (n) flyTo(n.x, n.y, Math.max(cam.s, homeS()), calm ? 0 : t);
    },
    whole(t = 900) {
      flyTo(0, 0, sMin, calm ? 0 : t);
    },
    get view() {
      return { ...cam };
    },
    get far() {
      return (fly ? fly.b[2] : cam.s) < sMin * 1.25;
    },
    select(id) {
      if (!trip) pickSel(id === S.here ? null : id);
    }, // při cestě zůstává vybraný cíl
    travel(to, t, stops) {
      if (trip) finish();
      const a = here(),
        b = ND[to];
      if (!a || !b || a === b) {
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
        const me = (trip = { from: a.c.id, to, t0: performance.now(), ms: Math.max(1, t), k: 0, res, st: stops?.slice() });
        lay = 0;
        const out = [a, b].some(n => sx(n.x) < 70 || sy(n.y) < 70 || sx(n.x) > W - 70 || sy(n.y) > H - 70);
        if (out) {
          const s = Math.min(cam.s, (W - 150) / Math.max(1, Math.abs(a.x - b.x)), (H - 190) / Math.max(1, Math.abs(a.y - b.y)));
          flyTo((a.x + b.x) / 2, (a.y + b.y) / 2, s, calm ? 0 : clamp(t * 0.3, 250, 900));
        }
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
      for (const n of N) n.ls = n.bs = null;
      for (const [k] of [...spr].sort((a, b) => b[1].t - a[1].t).slice(140)) spr.delete(k);
    }
  };
}
/** Mapa se posouvá šipkami i WASD, stejně jako kamera na dvoře. */
const sipka = (e: KeyboardEvent): string => ({ KeyW: 'ArrowUp', KeyA: 'ArrowLeft', KeyS: 'ArrowDown', KeyD: 'ArrowRight' })[e.code] || e.key;

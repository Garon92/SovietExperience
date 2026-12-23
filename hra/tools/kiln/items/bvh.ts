// Zapečení three.js scény do trojúhelníků + strom obálek (BVH) pro sledování paprsků na grafice.
import * as THREE from 'three';
import type { Mt } from './mat';

export type Baked = {
  n: number; // počet trojúhelníků
  tri: Float32Array; // 12/tri: v0,mat | e1,flag | e2,part
  att: Float32Array; // 12/tri: (oktaN.xy, uv) × 3
  obj: Float32Array; // 12/tri: (místní souřadnice, světové y) × 3
  col: Uint8Array; // 12/tri: barva vrcholu × 3
  nodes: Float32Array;
  nn: number;
  mats: Mt[];
  min: THREE.Vector3;
  max: THREE.Vector3;
  k: number;
  pts: Float32Array; // světové vrcholy (na výřez kamery)
};

const oct = (x: number, y: number, z: number, o: Float32Array, i: number) => {
  const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let a = x / s,
    b = y / s;
  if (z < 0) {
    const c = (1 - Math.abs(b)) * (a >= 0 ? 1 : -1),
      d = (1 - Math.abs(a)) * (b >= 0 ? 1 : -1);
    a = c;
    b = d;
  }
  o[i] = a;
  o[i + 1] = b;
};

/** Sloučí scénu, znormuje ji na velikost 2 a postaví nad ní BVH. */
export function bake(root: THREE.Object3D, size = 2): Baked {
  root.updateMatrixWorld(true);
  const ms: THREE.Mesh[] = [];
  root.traverse(o => {
    if ((o as any).isMesh && o.visible) ms.push(o as THREE.Mesh);
  });
  let n = 0;
  const v = new THREE.Vector3(),
    min = new THREE.Vector3(1e9, 1e9, 1e9),
    max = min.clone().negate();
  for (const m of ms) {
    const g = m.geometry,
      p = g.attributes.position;
    n += ((g.index ? g.index.count : p.count) / 3) | 0;
    if ((m.material as any as Mt).nofit) continue;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p as any, i).applyMatrix4(m.matrixWorld);
      min.min(v);
      max.max(v);
    }
  }
  const d = max.clone().sub(min),
    k = size / Math.max(d.x, d.y, d.z),
    cx = (min.x + max.x) / 2,
    cz = (min.z + max.z) / 2,
    oy = min.y;
  let pos = new Float32Array(n * 9),
    nor = new Float32Array(n * 9),
    uv = new Float32Array(n * 6),
    ob = new Float32Array(n * 9),
    cl = new Uint8Array(n * 9),
    mi = new Int32Array(n),
    pi = new Int32Array(n);
  const mats: Mt[] = [];
  let t = 0,
    part = 0;
  const nm = new THREE.Matrix3(),
    sc = new THREE.Vector3(),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3();
  for (const m of ms) {
    const g = m.geometry;
    if (!g.attributes.normal) g.computeVertexNormals();
    const p = g.attributes.position,
      N = g.attributes.normal,
      U = g.attributes.uv,
      C = g.attributes.color,
      I = g.index,
      cnt = ((I ? I.count : p.count) / 3) | 0,
      W = m.matrixWorld;
    nm.getNormalMatrix(W);
    sc.setFromMatrixScale(W);
    const mt = m.material as any as Mt;
    let vol = 0,
      x0 = 0,
      y0 = 0,
      z0 = 0;
    const V = p.array as Float32Array;
    for (let i = 0; i < p.count; i++) {
      x0 += V[i * 3];
      y0 += V[i * 3 + 1];
      z0 += V[i * 3 + 2];
    }
    x0 /= p.count;
    y0 /= p.count;
    z0 /= p.count;
    for (let i = 0; i < cnt; i++) {
      const q = [0, 1, 2].map(j => 3 * (I ? I.getX(i * 3 + j) : i * 3 + j)),
        [A, B, C] = q,
        ax = V[A] - x0,
        ay = V[A + 1] - y0,
        az = V[A + 2] - z0,
        bx = V[B] - x0,
        by = V[B + 1] - y0,
        bz = V[B + 2] - z0,
        cx = V[C] - x0,
        cy = V[C + 1] - y0,
        cz = V[C + 2] - z0;
      vol += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    }
    const flip = W.determinant() < 0 !== (vol < 0 && !(mt.t! > 0)); // naruby otočené díly srovnat ven (sonda na odřené hrany podle toho pozná vnitřek)
    let id = mats.indexOf(mt);
    if (id < 0) {
      id = mats.length;
      mats.push(mt);
    }
    part++;
    const sd = (m.userData.seed ?? part) * 1.618,
      sx = (sd * 7.13) % 19,
      sy = (sd * 3.71) % 23,
      sz = (sd * 5.37) % 17,
      un = m.userData.noseed;
    for (let i = 0; i < cnt; i++) {
      mi[t] = id;
      pi[t] = m.userData.part ?? part;
      for (let j = 0; j < 3; j++) {
        const jj = flip ? 2 - j : j,
          q = I ? I.getX(i * 3 + jj) : i * 3 + jj,
          w = t * 9 + j * 3;
        v.fromBufferAttribute(p as any, q);
        ob[w] = v.x * sc.x * k + (un ? 0 : sx);
        ob[w + 1] = v.y * sc.y * k + (un ? 0 : sy);
        ob[w + 2] = v.z * sc.z * k + (un ? 0 : sz);
        v.applyMatrix4(W);
        pos[w] = (v.x - cx) * k;
        pos[w + 1] = (v.y - oy) * k;
        pos[w + 2] = (v.z - cz) * k;
        v.fromBufferAttribute(N as any, q)
          .applyMatrix3(nm)
          .normalize();
        nor[w] = v.x;
        nor[w + 1] = v.y;
        nor[w + 2] = v.z;
        if (U) {
          uv[t * 6 + j * 2] = U.getX(q);
          uv[t * 6 + j * 2 + 1] = U.getY(q);
        }
        if (C) {
          cl[w] = Math.min(255, C.getX(q) * 255);
          cl[w + 1] = Math.min(255, C.getY(q) * 255);
          cl[w + 2] = Math.min(255, C.getZ(q) * 255);
        } else cl[w] = cl[w + 1] = cl[w + 2] = 255;
      }
      t++;
    }
  }
  n = t;
  {
    // dlouhé třísky rozpůlit, jinak mají obrovské obálky a paprsky se v nich topí
    const LIM = 0.11 * 0.11,
      src: number[] = [],
      bar: number[] = [];
    const cut = (o: number, a: number[], b: number[], c: number[], dep: number) => {
      const P = (w: number[], x: number) => w[0] * pos[o * 9 + x] + w[1] * pos[o * 9 + 3 + x] + w[2] * pos[o * 9 + 6 + x],
        q = (u: number[], v: number[]) => (P(u, 0) - P(v, 0)) ** 2 + (P(u, 1) - P(v, 1)) ** 2 + (P(u, 2) - P(v, 2)) ** 2,
        ab = q(a, b),
        bc = q(b, c),
        ca = q(c, a),
        m = Math.max(ab, bc, ca);
      if (m < LIM || dep > 9) {
        src.push(o);
        bar.push(...a, ...b, ...c);
        return;
      }
      const h = (u: number[], v: number[]) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2, (u[2] + v[2]) / 2];
      if (m === ab) {
        const w = h(a, b);
        cut(o, a, w, c, dep + 1);
        cut(o, w, b, c, dep + 1);
      } else if (m === bc) {
        const w = h(b, c);
        cut(o, a, b, w, dep + 1);
        cut(o, a, w, c, dep + 1);
      } else {
        const w = h(c, a);
        cut(o, a, b, w, dep + 1);
        cut(o, w, b, c, dep + 1);
      }
    };
    const big: number[] = [];
    for (let i = 0; i < n; i++) {
      const o = i * 9,
        e = (a: number, b: number) =>
          (pos[o + a] - pos[o + b]) ** 2 + (pos[o + a + 1] - pos[o + b + 1]) ** 2 + (pos[o + a + 2] - pos[o + b + 2]) ** 2;
      if (Math.max(e(0, 3), e(3, 6), e(6, 0)) >= LIM) big.push(i);
    }
    if (big.length) {
      for (const i of big) cut(i, [1, 0, 0], [0, 1, 0], [0, 0, 1], 0);
      const m = src.length,
        bs = new Uint8Array(n);
      for (const i of big) bs[i] = 1;
      const k = n - big.length,
        N = k + m,
        g = <T extends Float32Array | Uint8Array>(A: T, w: number): T => {
          const B = new (A.constructor as any)(N * w * 3) as T;
          let t = 0;
          for (let i = 0; i < n; i++)
            if (!bs[i]) {
              B.set(A.subarray(i * w * 3, i * w * 3 + w * 3) as any, t);
              t += w * 3;
            }
          for (let i = 0; i < m; i++)
            for (let j = 0; j < 3; j++) {
              const o = src[i] * w * 3,
                b = i * 9 + j * 3;
              for (let x = 0; x < w; x++) B[t++] = bar[b] * A[o + x] + bar[b + 1] * A[o + w + x] + bar[b + 2] * A[o + 2 * w + x];
            }
          return B;
        },
        gi = (A: Int32Array) => {
          const B = new Int32Array(N);
          let t = 0;
          for (let i = 0; i < n; i++) if (!bs[i]) B[t++] = A[i];
          for (let i = 0; i < m; i++) B[t++] = A[src[i]];
          return B;
        };
      pos = g(pos, 3);
      nor = g(nor, 3);
      uv = g(uv, 2);
      ob = g(ob, 3);
      cl = g(cl, 3);
      mi = gi(mi);
      pi = gi(pi);
      n = N;
    }
  }
  // ---- BVH (SAH, koše)
  const bb = new Float32Array(n * 6),
    ce = new Float32Array(n * 3),
    id = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    id[i] = i;
    for (let x = 0; x < 3; x++) {
      const p0 = pos[i * 9 + x],
        p1 = pos[i * 9 + 3 + x],
        p2 = pos[i * 9 + 6 + x],
        lo = Math.min(p0, p1, p2),
        hi = Math.max(p0, p1, p2);
      bb[i * 6 + x] = lo;
      bb[i * 6 + 3 + x] = hi;
      ce[i * 3 + x] = (lo + hi) / 2;
    }
  }
  const nodes = new Float32Array(Math.max(1, n) * 16 + 16);
  let nn = 1;
  const BINS = 14;
  const range = (s: number, e: number, o: Float32Array, at: number) => {
    let a0 = 1e9,
      a1 = 1e9,
      a2 = 1e9,
      b0 = -1e9,
      b1 = -1e9,
      b2 = -1e9;
    for (let i = s; i < e; i++) {
      const q = id[i] * 6;
      if (bb[q] < a0) a0 = bb[q];
      if (bb[q + 1] < a1) a1 = bb[q + 1];
      if (bb[q + 2] < a2) a2 = bb[q + 2];
      if (bb[q + 3] > b0) b0 = bb[q + 3];
      if (bb[q + 4] > b1) b1 = bb[q + 4];
      if (bb[q + 5] > b2) b2 = bb[q + 5];
    }
    o[at] = a0;
    o[at + 1] = a1;
    o[at + 2] = a2;
    o[at + 4] = b0;
    o[at + 5] = b1;
    o[at + 6] = b2;
  };
  const cntB = new Int32Array(BINS),
    bbB = new Float32Array(BINS * 6),
    rA = new Float32Array(BINS),
    rC = new Int32Array(BINS);
  const area = (q: Float32Array, i: number) => {
    const x = q[i + 3] - q[i],
      y = q[i + 4] - q[i + 1],
      z = q[i + 5] - q[i + 2];
    return x < 0 ? 0 : x * y + y * z + z * x;
  };
  const split = (s: number, e: number): number => {
    // vrátí hranici, nebo -1 = list
    const c = e - s;
    if (c <= 2) return -1;
    let best = 1e30,
      bx = -1,
      bs = 0,
      bl = 0,
      bh = 0;
    for (let x = 0; x < 3; x++) {
      let lo = 1e9,
        hi = -1e9;
      for (let i = s; i < e; i++) {
        const w = ce[id[i] * 3 + x];
        if (w < lo) lo = w;
        if (w > hi) hi = w;
      }
      if (hi - lo < 1e-7) continue;
      cntB.fill(0);
      for (let i = 0; i < BINS; i++) {
        bbB[i * 6] = bbB[i * 6 + 1] = bbB[i * 6 + 2] = 1e9;
        bbB[i * 6 + 3] = bbB[i * 6 + 4] = bbB[i * 6 + 5] = -1e9;
      }
      const kk = (BINS * 0.9999) / (hi - lo);
      for (let i = s; i < e; i++) {
        const q = id[i],
          w = ((ce[q * 3 + x] - lo) * kk) | 0;
        cntB[w]++;
        for (let y = 0; y < 3; y++) {
          if (bb[q * 6 + y] < bbB[w * 6 + y]) bbB[w * 6 + y] = bb[q * 6 + y];
          if (bb[q * 6 + 3 + y] > bbB[w * 6 + 3 + y]) bbB[w * 6 + 3 + y] = bb[q * 6 + 3 + y];
        }
      }
      const ac = new Float32Array([1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
      let c1 = 0;
      const join = (i: number) => {
        for (let y = 0; y < 3; y++) {
          if (bbB[i * 6 + y] < ac[y]) ac[y] = bbB[i * 6 + y];
          if (bbB[i * 6 + 3 + y] > ac[y + 3]) ac[y + 3] = bbB[i * 6 + 3 + y];
        }
      };
      for (let i = BINS - 1; i > 0; i--) {
        join(i);
        c1 += cntB[i];
        rA[i] = area(ac, 0);
        rC[i] = c1;
      }
      ac.set([1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
      c1 = 0;
      for (let i = 0; i < BINS - 1; i++) {
        join(i);
        c1 += cntB[i];
        if (!c1 || !rC[i + 1]) continue;
        const w = area(ac, 0) * c1 + rA[i + 1] * rC[i + 1];
        if (w < best) {
          best = w;
          bx = x;
          bs = i;
          bl = lo;
          bh = kk;
        }
      }
    }
    if (bx < 0) return c <= 6 ? -1 : (s + e) >> 1;
    let i = s,
      j = e - 1;
    while (i <= j) {
      if ((((ce[id[i] * 3 + bx] - bl) * bh) | 0) <= bs) i++;
      else {
        const w = id[i];
        id[i] = id[j];
        id[j] = w;
        j--;
      }
    }
    return i === s || i === e ? (c <= 6 ? -1 : (s + e) >> 1) : i;
  };
  const st: number[] = [];
  const put = (s: number, e: number, at: number) => {
    range(s, e, nodes, at);
    const m = split(s, e);
    if (m < 0) {
      nodes[at + 3] = s;
      nodes[at + 7] = e - s;
    } else {
      const q = nn++;
      nodes[at + 3] = q;
      nodes[at + 7] = 0;
      st.push(s, m, q * 16, m, e, q * 16 + 8);
    }
  };
  {
    const m = split(0, n);
    if (m < 0) {
      put(0, n, 0);
      if (nodes[7] === 0) nodes[7] = n;
      nodes.set([1e9, 1e9, 1e9, 0, -1e9, -1e9, -1e9, 0], 8);
    } else {
      put(0, m, 0);
      put(m, n, 8);
    }
  }
  while (st.length) {
    const at = st.pop()!,
      e = st.pop()!,
      s = st.pop()!;
    put(s, e, at);
  }
  // ---- přerovnat trojúhelníky podle listů
  const tri = new Float32Array(n * 12),
    att = new Float32Array(n * 12),
    obj = new Float32Array(n * 12),
    col = new Uint8Array(n * 12);
  for (let i = 0; i < n; i++) {
    const q = id[i],
      p = q * 9,
      o = i * 12,
      mt = mats[mi[q]];
    tri[o] = pos[p];
    tri[o + 1] = pos[p + 1];
    tri[o + 2] = pos[p + 2];
    tri[o + 3] = mi[q];
    tri[o + 4] = pos[p + 3] - pos[p];
    tri[o + 5] = pos[p + 4] - pos[p + 1];
    tri[o + 6] = pos[p + 5] - pos[p + 2];
    tri[o + 7] = (mt.t ?? 0) > 0.5 || (mt.al ?? 1) < 1 ? 1 : mt.tex != null && mt.tm === 2 ? 2 : 0;
    tri[o + 8] = pos[p + 6] - pos[p];
    tri[o + 9] = pos[p + 7] - pos[p + 1];
    tri[o + 10] = pos[p + 8] - pos[p + 2];
    tri[o + 11] = pi[q];
    for (let j = 0; j < 3; j++) {
      oct(nor[p + j * 3], nor[p + j * 3 + 1], nor[p + j * 3 + 2], att, o + j * 4);
      att[o + j * 4 + 2] = uv[q * 6 + j * 2];
      att[o + j * 4 + 3] = uv[q * 6 + j * 2 + 1];
      for (let x = 0; x < 3; x++) {
        obj[o + j * 4 + x] = ob[p + j * 3 + x];
        col[o + j * 4 + x] = cl[p + j * 3 + x];
      }
      obj[o + j * 4 + 3] = pos[p + j * 3 + 1];
      col[o + j * 4 + 3] = 255;
    }
  }
  const nf = new Set(mats.map((m, i) => (m.nofit ? i : -1)));
  let np = 0;
  const pts = new Float32Array(n * 9);
  for (let i = 0; i < n; i++)
    if (!nf.has(mi[i])) {
      pts.set(pos.subarray(i * 9, i * 9 + 9), np);
      np += 9;
    }
  return {
    n,
    tri,
    att,
    obj,
    col,
    nodes: nodes.subarray(0, nn * 16),
    nn,
    mats,
    min: new THREE.Vector3((min.x - cx) * k, 0, (min.z - cz) * k),
    max: new THREE.Vector3((max.x - cx) * k, (max.y - oy) * k, (max.z - cz) * k),
    k,
    pts: pts.subarray(0, np)
  };
}

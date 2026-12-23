// Dílna: tvary, provazy, látky, SDF hmota, etikety. Vše vrací THREE.BufferGeometry nebo plátno.
import * as THREE from 'three';
import { rng, type Rng } from '../../../src/core/rng';
export { rng, type Rng };
export type P2 = [number, number];
export type P3 = [number, number, number];
export type Geo = THREE.BufferGeometry;
export const TAU = Math.PI * 2,
  PI = Math.PI,
  D2R = PI / 180;
export const cl = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
  mix = (a: number, b: number, t: number) => a + (b - a) * t,
  ss = (a: number, b: number, v: number) => {
    const t = cl((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
export const v3 = (p: P3 | THREE.Vector3) => (p instanceof THREE.Vector3 ? p : new THREE.Vector3(p[0], p[1], p[2]));
export const grp = () => new THREE.Group();
/** Přidá díl do skupiny. */
export function put(g: THREE.Object3D, geo: Geo | Geo[], mat: any, p: P3 = [0, 0, 0], r: P3 = [0, 0, 0], s: number | P3 = 1, ud: any = {}) {
  let last!: THREE.Mesh;
  for (const q of Array.isArray(geo) ? geo : [geo]) {
    const m = (last = new THREE.Mesh(q, mat));
    m.position.set(...p);
    m.rotation.set(...r);
    typeof s === 'number' ? m.scale.setScalar(s) : m.scale.set(...s);
    Object.assign(m.userData, ud);
    g.add(m);
  }
  return last;
}
export function sub(g: THREE.Object3D, p: P3 = [0, 0, 0], r: P3 = [0, 0, 0], s: number | P3 = 1, order: THREE.EulerOrder = 'XYZ') {
  const h = new THREE.Group();
  h.position.set(...p);
  h.rotation.set(r[0], r[1], r[2], order);
  typeof s === 'number' ? h.scale.setScalar(s) : h.scale.set(...s);
  g.add(h);
  return h;
}

// ---------- šum
const HT = new Uint32Array(1);
const hsh = (x: number, y: number, z: number) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 2147483647 ^ 0x5bd1e995)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  HT[0] = h;
  return HT[0] / 4294967296;
};
export function n3(x: number, y: number, z = 0) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z);
  let a = x - i,
    b = y - j,
    c = z - k;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  c = c * c * (3 - 2 * c);
  const l = (p: number, q: number, t: number) => p + (q - p) * t;
  return l(
    l(l(hsh(i, j, k), hsh(i + 1, j, k), a), l(hsh(i, j + 1, k), hsh(i + 1, j + 1, k), a), b),
    l(l(hsh(i, j, k + 1), hsh(i + 1, j, k + 1), a), l(hsh(i, j + 1, k + 1), hsh(i + 1, j + 1, k + 1), a), b),
    c
  );
}
export function fb(x: number, y: number, z = 0, o = 4) {
  let a = 0.5,
    s = 0,
    n = 0;
  for (let i = 0; i < o; i++) {
    s += a * n3(x, y, z);
    n += a;
    a *= 0.5;
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.2;
    z = z * 2.03 + 5.7;
  }
  return s / n;
}
export const rd = (x: number, y: number, z = 0) => 1 - Math.abs(2 * n3(x, y, z) - 1);

// ---------- geometrie z polí
export function geo(pos: ArrayLike<number>, uv?: ArrayLike<number>, idx?: ArrayLike<number>, col?: ArrayLike<number>): Geo {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos instanceof Float32Array ? pos : new Float32Array(pos), 3));
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  if (idx) g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  return g;
}
/** Normály s ostrými hranami nad daný úhel. */
export function crease(g: Geo, deg = 38): Geo {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position.array as Float32Array,
    nv = p.length / 3,
    nt = nv / 3,
    fn = new Float32Array(nt * 3),
    ar = new Float32Array(nt);
  g.computeBoundingSphere();
  const q = 2e4 / (g.boundingSphere!.radius || 1),
    c0 = g.boundingSphere!.center;
  for (let i = 0; i < nt; i++) {
    const o = i * 9,
      ax = p[o + 3] - p[o],
      ay = p[o + 4] - p[o + 1],
      az = p[o + 5] - p[o + 2],
      bx = p[o + 6] - p[o],
      by = p[o + 7] - p[o + 1],
      bz = p[o + 8] - p[o + 2],
      x = ay * bz - az * by,
      y = az * bx - ax * bz,
      z = ax * by - ay * bx,
      l = Math.hypot(x, y, z);
    ar[i] = l;
    if (l > 0) {
      fn[i * 3] = x / l;
      fn[i * 3 + 1] = y / l;
      fn[i * 3 + 2] = z / l;
    }
  }
  const H = 1 << Math.ceil(Math.log2(nv * 2 + 16)),
    tab = new Int32Array(H).fill(-1),
    id = new Int32Array(nv),
    qx = new Int32Array(nv),
    qy = new Int32Array(nv),
    qz = new Int32Array(nv),
    cnt = new Int32Array(nv + 1);
  for (let i = 0; i < nv; i++) {
    const x = (qx[i] = Math.round((p[i * 3] - c0.x) * q)),
      y = (qy[i] = Math.round((p[i * 3 + 1] - c0.y) * q)),
      z = (qz[i] = Math.round((p[i * 3 + 2] - c0.z) * q));
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (H - 1);
    for (;;) {
      const t = tab[h];
      if (t < 0) {
        tab[h] = i;
        id[i] = i;
        break;
      }
      if (qx[t] === x && qy[t] === y && qz[t] === z) {
        id[i] = t;
        break;
      }
      h = (h + 1) & (H - 1);
    }
    cnt[id[i] + 1]++;
  }
  for (let i = 0; i < nv; i++) cnt[i + 1] += cnt[i];
  const at = cnt.slice(),
    li = new Int32Array(nv);
  for (let i = 0; i < nv; i++) li[at[id[i]]++] = (i / 3) | 0;
  const co = Math.cos(deg * D2R),
    N = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) {
    const f = ((i / 3) | 0) * 3,
      a = fn[f],
      b = fn[f + 1],
      c = fn[f + 2];
    let x = 0,
      y = 0,
      z = 0;
    for (let k = cnt[id[i]]; k < cnt[id[i] + 1]; k++) {
      const w = li[k],
        u = fn[w * 3],
        v = fn[w * 3 + 1],
        e = fn[w * 3 + 2];
      if (u * a + v * b + e * c >= co) {
        x += u * ar[w];
        y += v * ar[w];
        z += e * ar[w];
      }
    }
    const l = Math.hypot(x, y, z) || 1;
    N[i * 3] = x / l;
    N[i * 3 + 1] = y / l;
    N[i * 3 + 2] = z / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return g;
}
/** Posune vrcholy funkcí a přepočítá normály. */
export function warp(g: Geo, f: (x: number, y: number, z: number, i: number) => P3, deg = 38) {
  const h = g.index ? g : g.clone(),
    p = h.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = f(p.getX(i), p.getY(i), p.getZ(i), i);
    p.setXYZ(i, v[0], v[1], v[2]);
  }
  return crease(h, deg);
}
/** Barva vrcholů (hex nebo [r,g,b] v sRGB 0..1). */
export function paint(g: Geo, f: (x: number, y: number, z: number, i: number) => string | P3) {
  const p = g.attributes.position,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = f(p.getX(i), p.getY(i), p.getZ(i), i),
      a = typeof v === 'string' ? rgb(v) : v;
    c.set(a, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
export const rgb = (h: string): P3 => {
  const s = h.replace('#', ''),
    f = s.length === 3 ? [...s].map(x => x + x).join('') : s;
  return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16) / 255) as P3;
};
export const mixc = (a: string | P3, b: string | P3, t: number): P3 => {
  const x = typeof a === 'string' ? rgb(a) : a,
    y = typeof b === 'string' ? rgb(b) : b;
  return [mix(x[0], y[0], t), mix(x[1], y[1], t), mix(x[2], y[2], t)];
};
export const css = (c: P3) => `rgb(${c.map(v => Math.round(cl(v) * 255)).join(',')})`;
export function merge(gs: Geo[]): Geo {
  const L = gs.map(g => {
    const h = g.index ? g.toNonIndexed() : g;
    if (!h.attributes.normal) h.computeVertexNormals();
    return h;
  });
  let n = 0;
  for (const g of L) n += g.attributes.position.count;
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    U = new Float32Array(n * 2),
    hc = L.some(g => g.attributes.color),
    C = hc ? new Float32Array(n * 3).fill(1) : null;
  let o = 0;
  for (const g of L) {
    P.set(g.attributes.position.array as any, o * 3);
    N.set(g.attributes.normal.array as any, o * 3);
    if (g.attributes.uv) U.set(g.attributes.uv.array as any, o * 2);
    if (C && g.attributes.color) C.set(g.attributes.color.array as any, o * 3);
    o += g.attributes.position.count;
  }
  const g = geo(P);
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return g;
}
export const move = (g: Geo, p: P3 = [0, 0, 0], r: P3 = [0, 0, 0], s: number | P3 = 1) =>
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...p),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)
    )
  );

// ---------- křivky a tvary
/** Hladká křivka body → n bodů. */
export const cr = (pts: (P3 | THREE.Vector3)[], n = 48, closed = false, tension = 0.5) =>
  new THREE.CatmullRomCurve3(pts.map(v3), closed, tension === 0.5 ? 'centripetal' : 'catmullrom', tension)
    .getSpacedPoints(n)
    .slice(0, closed ? n : n + 1);
/** Lomená čára [x,y,zaoblení?] → zaoblené body. */
export function fil(pts: number[][], closed = false, k = 6): P2[] {
  const o: P2[] = [],
    n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i],
      f = p[2] ?? 0;
    if (!f || (!closed && (i === 0 || i === n - 1))) {
      o.push([p[0], p[1]]);
      continue;
    }
    const a = pts[(i + n - 1) % n],
      b = pts[(i + 1) % n],
      la = Math.hypot(a[0] - p[0], a[1] - p[1]),
      lb = Math.hypot(b[0] - p[0], b[1] - p[1]),
      fa = Math.min(f, la * 0.499),
      fb_ = Math.min(f, lb * 0.499),
      A = [p[0] + ((a[0] - p[0]) / la) * fa, p[1] + ((a[1] - p[1]) / la) * fa],
      B = [p[0] + ((b[0] - p[0]) / lb) * fb_, p[1] + ((b[1] - p[1]) / lb) * fb_];
    for (let j = 0; j <= k; j++) {
      const t = j / k,
        u = 1 - t;
      o.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]);
    }
  }
  return o;
}
/** Rotační těleso z profilu [poloměr, výška, zaoblení?]. u = kolem, v = po délce profilu. */
export function lathe(pts: number[][], o: { seg?: number; arc?: number; a0?: number; cr?: number; k?: number; raw?: boolean } = {}): Geo {
  const P = o.raw ? (pts as P2[]) : fil(pts, false, o.k ?? 6),
    seg = o.seg ?? 96,
    arc = o.arc ?? TAU,
    a0 = o.a0 ?? 0,
    L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const T = L[L.length - 1] || 1,
    pos: number[] = [],
    uv: number[] = [],
    ix: number[] = [],
    m = P.length;
  for (let i = 0; i <= seg; i++) {
    const a = a0 + (arc * i) / seg,
      s = Math.sin(a),
      c = Math.cos(a);
    for (let j = 0; j < m; j++) {
      pos.push(P[j][0] * s, P[j][1], P[j][0] * c);
      uv.push(i / seg, L[j] / T);
    }
  }
  for (let i = 0; i < seg; i++)
    for (let j = 0; j < m - 1; j++) {
      const a = i * m + j,
        b = a + m;
      if (P[j][0] > 1e-6) ix.push(a, b, a + 1);
      if (P[j + 1][0] > 1e-6) ix.push(a + 1, b, b + 1);
    }
  return crease(geo(pos, uv, ix), o.cr ?? 38);
}
/** SVG cesta (y nahoru) → THREE.Shape; další podcesty jsou díry. */
export function shp(d: string): THREE.Shape {
  const tk = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g)!,
    out: THREE.Path[] = [];
  let i = 0,
    c = '',
    x = 0,
    y = 0,
    sx = 0,
    sy = 0,
    qx = 0,
    qy = 0,
    p!: THREE.Path;
  const N = () => +tk[i++];
  while (i < tk.length) {
    if (/[a-zA-Z]/.test(tk[i])) c = tk[i++];
    const r = c === c.toLowerCase(),
      bx = r ? x : 0,
      by = r ? y : 0;
    switch (c.toUpperCase()) {
      case 'M':
        x = bx + N();
        y = by + N();
        p = out.length ? new THREE.Path() : new THREE.Shape();
        out.push(p);
        p.moveTo(x, y);
        sx = x;
        sy = y;
        c = r ? 'l' : 'L';
        break;
      case 'L':
        x = bx + N();
        y = by + N();
        p.lineTo(x, y);
        break;
      case 'H':
        x = bx + N();
        p.lineTo(x, y);
        break;
      case 'V':
        y = by + N();
        p.lineTo(x, y);
        break;
      case 'C': {
        const a = bx + N(),
          b = by + N();
        qx = bx + N();
        qy = by + N();
        x = bx + N();
        y = by + N();
        p.bezierCurveTo(a, b, qx, qy, x, y);
        break;
      }
      case 'S': {
        const a = 2 * x - qx,
          b = 2 * y - qy;
        qx = bx + N();
        qy = by + N();
        x = bx + N();
        y = by + N();
        p.bezierCurveTo(a, b, qx, qy, x, y);
        break;
      }
      case 'Q':
        qx = bx + N();
        qy = by + N();
        x = bx + N();
        y = by + N();
        p.quadraticCurveTo(qx, qy, x, y);
        break;
      case 'T':
        qx = 2 * x - qx;
        qy = 2 * y - qy;
        x = bx + N();
        y = by + N();
        p.quadraticCurveTo(qx, qy, x, y);
        break;
      case 'A': {
        // jen kruhový oblouk
        const R = N();
        N();
        N();
        const lg = N(),
          sw = N(),
          x1 = bx + N(),
          y1 = by + N(),
          dx = x1 - x,
          dy = y1 - y,
          q = Math.hypot(dx, dy),
          rr = Math.max(R, q / 2),
          h = Math.sqrt(Math.max(0, rr * rr - (q * q) / 4)) * (lg === sw ? -1 : 1),
          cx = (x + x1) / 2 - (dy / q) * -h * -1,
          cy = (y + y1) / 2 + (dx / q) * -h * -1;
        p.absarc(cx, cy, rr, Math.atan2(y - cy, x - cx), Math.atan2(y1 - cy, x1 - cx), sw === 0);
        x = x1;
        y = y1;
        break;
      }
      case 'Z':
        p.lineTo(sx, sy);
        x = sx;
        y = sy;
        break;
    }
  }
  const s = out[0] as THREE.Shape;
  s.holes = out.slice(1);
  return s;
}
export const pshape = (pts: number[][], k = 5) => {
  const s = new THREE.Shape();
  fil(pts, true, k).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};
export const circ = (x: number, y: number, r: number) => {
  const p = new THREE.Path();
  p.absarc(x, y, r, 0, TAU, true);
  return p;
};
/** Vytažený obrys se zkosenou hranou, střed hloubky v z=0. UV = x,y v rozsahu obrysu. */
export function ext(s: THREE.Shape | string, depth: number, bev = 0.01, o: { bs?: number; cs?: number; cr?: number } = {}): Geo {
  const S = typeof s === 'string' ? shp(s) : s,
    b = Math.min(bev, depth * 0.49),
    g = new THREE.ExtrudeGeometry(S, {
      depth: depth - 2 * b,
      bevelEnabled: b > 0,
      bevelThickness: b,
      bevelSize: b,
      bevelOffset: -b,
      bevelSegments: o.bs ?? 3,
      curveSegments: o.cs ?? 14
    });
  g.translate(0, 0, -depth / 2 + b);
  g.clearGroups();
  g.computeBoundingBox();
  const B = g.boundingBox!,
    p = g.attributes.position,
    u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - B.min.x) / (B.max.x - B.min.x), (p.getY(i) - B.min.y) / (B.max.y - B.min.y));
  return crease(g, o.cr ?? 32);
}
/** Ohne díl podle křivky: x = délka po křivce, y = do strany (osa z), z = kolmo k ní. */
export function along(g: Geo, P: P3[], deg = 38) {
  const C = new THREE.CatmullRomCurve3(
      P.map(p => new THREE.Vector3(...p)),
      false,
      'centripetal'
    ),
    L = C.getLength(),
    Z = new THREE.Vector3(0, 0, 1),
    n = 200,
    Q = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        T = C.getTangentAt(t);
      return [C.getPointAt(t), T, new THREE.Vector3().crossVectors(Z, T).normalize()];
    });
  return warp(
    g,
    (x, y, z) => {
      const [p, T, N] = Q[Math.round(cl(x / L) * n)],
        e = x - (Math.round(cl(x / L) * n) / n) * L;
      return [p.x + T.x * e + N.x * z, p.y + T.y * e + N.y * z, p.z + y];
    },
    deg
  );
}
/** Zaoblený kvádr; UV 0..1 na každé stěně. n = dělení (pro promáčknutí). */
export function rbox(w: number, h: number, d: number, r = 0.02, n = 3, o: { cr?: number; f?: (x: number, y: number, z: number) => P3 } = {}): Geo {
  const k = 3,
    ed = (L: number) => {
      const a: number[] = [];
      for (let i = 0; i <= k; i++) a.push(-L / 2 + r * (1 - Math.cos(((i / k) * PI) / 2)));
      for (let i = 1; i < n; i++) a.push(-L / 2 + r + ((L - 2 * r) * i) / n);
      for (let i = k; i >= 0; i--) a.push(L / 2 - r * (1 - Math.cos(((i / k) * PI) / 2)));
      return a;
    };
  const X = ed(w),
    Y = ed(h),
    Z = ed(d),
    pos: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  const face = (A: number[], B: number[], f: (a: number, b: number) => P3, fl: boolean) => {
    const o0 = pos.length / 3;
    for (const b of B)
      for (const a of A) {
        const p = f(a, b),
          c = [cl(p[0], -w / 2 + r, w / 2 - r), cl(p[1], -h / 2 + r, h / 2 - r), cl(p[2], -d / 2 + r, d / 2 - r)],
          q = [p[0] - c[0], p[1] - c[1], p[2] - c[2]],
          l = Math.hypot(q[0], q[1], q[2]) || 1;
        let P: P3 = r > 0 ? [c[0] + (q[0] / l) * r, c[1] + (q[1] / l) * r, c[2] + (q[2] / l) * r] : p;
        if (o.f) P = o.f(...P);
        pos.push(...P);
        const u = (a - A[0]) / (A[A.length - 1] - A[0]),
          v = (b - B[0]) / (B[B.length - 1] - B[0]);
        uv.push(fl ? 1 - u : u, v);
      }
    const m = A.length;
    for (let j = 0; j < B.length - 1; j++)
      for (let i = 0; i < m - 1; i++) {
        const a = o0 + j * m + i;
        fl ? ix.push(a, a + m, a + 1, a + 1, a + m, a + m + 1) : ix.push(a, a + 1, a + m, a + 1, a + m + 1, a + m);
      }
  };
  face(X, Y, (a, b) => [a, b, d / 2], false);
  face(X, Y, (a, b) => [a, b, -d / 2], true);
  face(Z, Y, (a, b) => [w / 2, b, a], true);
  face(Z, Y, (a, b) => [-w / 2, b, a], false);
  face(X, Z.slice().reverse(), (a, b) => [a, h / 2, b], false);
  face(X, Z, (a, b) => [a, -h / 2, b], false);
  return crease(geo(pos, uv, ix), o.cr ?? 50);
}
/** Plocha f(u,v) → bod; th = tloušťka (uzavře hrany). */
export function surf(
  f: (u: number, v: number) => P3,
  nu: number,
  nv: number,
  o: { th?: number; cu?: boolean; cv?: boolean; cr?: number; uv?: (u: number, v: number) => P2 } = {}
): Geo {
  const p: THREE.Vector3[] = [],
    uv: number[] = [],
    ix: number[] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      p.push(v3(f(i / nu, j / nv)));
      uv.push(...(o.uv ? o.uv(i / nu, j / nv) : ([i / nu, j / nv] as P2)));
    }
  const m = nu + 1;
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * m + i;
      ix.push(a, a + 1, a + m, a + 1, a + m + 1, a + m);
    }
  const pos = p.flatMap(q => [q.x, q.y, q.z]);
  if (o.th) {
    const g = geo(pos, uv, ix);
    g.computeVertexNormals();
    const N = g.attributes.normal,
      n = p.length,
      t = o.th;
    for (let i = 0; i < n; i++) {
      pos.push(p[i].x - N.getX(i) * t, p[i].y - N.getY(i) * t, p[i].z - N.getZ(i) * t);
      uv.push(uv[i * 2], uv[i * 2 + 1]);
    }
    for (let q = 0, c = ix.length; q < c; q += 3) ix.push(ix[q] + n, ix[q + 2] + n, ix[q + 1] + n);
    const e = (a: number, b: number) => ix.push(a, a + n, b, b, a + n, b + n);
    if (!o.cv)
      for (let i = 0; i < nu; i++) {
        e(i, i + 1);
        e(nv * m + i + 1, nv * m + i);
      }
    if (!o.cu)
      for (let j = 0; j < nv; j++) {
        e((j + 1) * m, j * m);
        e(j * m + nu, (j + 1) * m + nu);
      }
  }
  return crease(geo(pos, uv, ix), o.cr ?? 50);
}
/** Protažení průřezu po dráze. ring = poloměr nebo body [x,y]; s(t) měřítko; tw(t) kroucení; up = pevný směr (popruhy). */
export function sweep(
  path: (P3 | THREE.Vector3)[],
  ring: number | P2[],
  o: {
    rs?: number;
    closed?: boolean;
    s?: (t: number) => number | P2;
    tw?: (t: number) => number;
    up?: P3;
    cap?: 'flat' | 'round' | 'none';
    cr?: number;
    col?: (t: number, a: number) => string | P3;
  } = {}
): Geo {
  const p = path.map(v3),
    n = p.length,
    rs = o.rs ?? 10,
    R: P2[] =
      typeof ring === 'number' ? Array.from({ length: rs }, (_, i) => [Math.cos((i / rs) * TAU) * ring, Math.sin((i / rs) * TAU) * ring]) : ring,
    m = R.length,
    T: THREE.Vector3[] = [],
    L = [0];
  for (let i = 0; i < n; i++) {
    const a = p[o.closed ? (i + n - 1) % n : Math.max(0, i - 1)],
      b = p[o.closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    T.push(b.clone().sub(a).normalize());
    if (i) L.push(L[i - 1] + p[i].distanceTo(p[i - 1]));
  }
  const tot = L[n - 1] + (o.closed ? p[0].distanceTo(p[n - 1]) : 0) || 1;
  const N: THREE.Vector3[] = [];
  const pick = (t: THREE.Vector3) => {
    const u = Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    return u.sub(t.clone().multiplyScalar(u.dot(t))).normalize();
  };
  if (o.up)
    for (const t of T) {
      const u = v3(o.up).clone();
      u.sub(t.clone().multiplyScalar(u.dot(t)));
      N.push(u.lengthSq() < 1e-6 ? (N[N.length - 1] ?? pick(t)).clone() : u.normalize());
    }
  else {
    N.push(pick(T[0]));
    for (let i = 1; i < n; i++) {
      const q = new THREE.Quaternion().setFromUnitVectors(T[i - 1], T[i]);
      N.push(N[i - 1].clone().applyQuaternion(q));
    }
    if (o.closed) {
      const q = new THREE.Quaternion().setFromUnitVectors(T[n - 1], T[0]),
        e = N[n - 1].clone().applyQuaternion(q),
        an = Math.atan2(new THREE.Vector3().crossVectors(e, N[0]).dot(T[0]), e.dot(N[0]));
      for (let i = 0; i < n; i++) N[i].applyAxisAngle(T[i], (an * i) / n);
    }
  }
  const pos: number[] = [],
    uv: number[] = [],
    ix: number[] = [],
    col: number[] = [];
  const add = (c: THREE.Vector3, t: THREE.Vector3, nn: THREE.Vector3, k: number, sc: P2, w: number) => {
    const b = new THREE.Vector3().crossVectors(t, nn),
      cs = Math.cos(w),
      sn = Math.sin(w);
    for (let j = 0; j <= m; j++) {
      const [x0, y0] = R[j % m],
        x1 = x0 * sc[0],
        y1 = y0 * sc[1],
        x = x1 * cs - y1 * sn,
        y = x1 * sn + y1 * cs;
      pos.push(c.x + b.x * x + nn.x * y, c.y + b.y * x + nn.y * y, c.z + b.z * x + nn.z * y);
      uv.push(k, j / m);
      if (o.col) {
        const q = o.col(k, j / m);
        col.push(...(typeof q === 'string' ? rgb(q) : q));
      }
    }
  };
  const S = (t: number): P2 => {
      const q = o.s ? o.s(t) : 1;
      return typeof q === 'number' ? [q, q] : q;
    },
    W = (t: number) => (o.tw ? o.tw(t) : 0);
  let rows = 0;
  const cap = o.cap ?? 'flat',
    rad = typeof ring === 'number' ? ring : 0;
  if (!o.closed && cap === 'round')
    for (let k = 0; k < 4; k++) {
      const a = ((k / 4) * PI) / 2,
        s = S(0),
        e = Math.max(0.02, Math.sin(a));
      add(p[0].clone().addScaledVector(T[0], -Math.cos(a) * rad * s[0]), T[0], N[0], 0, [s[0] * e, s[1] * e], W(0));
      rows++;
    }
  for (let i = 0; i < n + (o.closed ? 1 : 0); i++) {
    const q = i % n,
      t = i === n ? 1 : L[i] / tot;
    add(p[q], T[q], N[q], t, S(t), W(t));
    rows++;
  }
  if (!o.closed && cap === 'round')
    for (let k = 3; k >= 0; k--) {
      const a = ((k / 4) * PI) / 2,
        s = S(1),
        e = Math.max(0.02, Math.sin(a));
      add(p[n - 1].clone().addScaledVector(T[n - 1], Math.cos(a) * rad * s[0]), T[n - 1], N[n - 1], 1, [s[0] * e, s[1] * e], W(1));
      rows++;
    }
  const M = m + 1;
  for (let i = 0; i < rows - 1; i++)
    for (let j = 0; j < m; j++) {
      const a = i * M + j;
      ix.push(a, a + 1, a + M, a + 1, a + M + 1, a + M);
    }
  if (!o.closed && cap !== 'none')
    for (const e of [0, 1]) {
      const b = e ? (rows - 1) * M : 0;
      let x = 0,
        y = 0,
        z = 0;
      for (let j = 0; j < m; j++) {
        x += pos[(b + j) * 3];
        y += pos[(b + j) * 3 + 1];
        z += pos[(b + j) * 3 + 2];
      }
      const c = pos.length / 3;
      pos.push(x / m, y / m, z / m);
      uv.push(e, 0.5);
      if (o.col) {
        const q = o.col(e, 0);
        col.push(...(typeof q === 'string' ? rgb(q) : q));
      }
      for (let j = 0; j < m; j++) e ? ix.push(b + j, b + j + 1, c) : ix.push(b + j + 1, b + j, c);
    }
  return crease(geo(pos, uv, ix, o.col ? col : undefined), o.cr ?? 42);
}
export const rect = (w: number, h: number, r = 0.2): P2[] =>
  fil(
    [
      [-w / 2, -h / 2, r * h],
      [w / 2, -h / 2, r * h],
      [w / 2, h / 2, r * h],
      [-w / 2, h / 2, r * h]
    ],
    true,
    3
  );
export const cyl = (r: number, h: number, bev = 0.02, o: { r2?: number; seg?: number } = {}) =>
  lathe(
    [
      [0, -h / 2],
      [r, -h / 2, bev],
      [o.r2 ?? r, h / 2, bev],
      [0, h / 2]
    ],
    { seg: o.seg ?? 48 }
  );
export const sph = (r: number, seg = 40) => {
  const g = new THREE.SphereGeometry(r, seg, (seg * 0.7) | 0);
  return g;
};
export const tor = (R: number, r: number, a = 72, b = 14, arc = TAU) => new THREE.TorusGeometry(R, r, b, a, arc);
/** Kroucený provaz ze skutečných pramenů. */
export function rope(
  path: (P3 | THREE.Vector3)[],
  R: number,
  o: { n?: number; pitch?: number; closed?: boolean; rs?: number; dens?: number; fuzz?: number } = {}
): Geo {
  const p = path.map(v3),
    c = new THREE.CatmullRomCurve3(p, !!o.closed, 'centripetal'),
    len = c.getLength(),
    pit = o.pitch ?? R * 5,
    turns = Math.round(len / pit),
    N = Math.max(8, turns * (o.dens ?? 11)),
    P = c.getSpacedPoints(N);
  if (o.closed) P.pop();
  const n = P.length,
    T = P.map((_, i) =>
      P[o.closed ? (i + 1) % n : Math.min(n - 1, i + 1)]
        .clone()
        .sub(P[o.closed ? (i + n - 1) % n : Math.max(0, i - 1)])
        .normalize()
    );
  let nn = Math.abs(T[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  nn.sub(T[0].clone().multiplyScalar(nn.dot(T[0]))).normalize();
  const F: THREE.Vector3[] = [nn];
  for (let i = 1; i < n; i++) {
    const q = new THREE.Quaternion().setFromUnitVectors(T[i - 1], T[i]);
    F.push(F[i - 1].clone().applyQuaternion(q));
  }
  const k = o.n ?? 3,
    r1 = k === 2 ? R * 0.52 : R * 0.54,
    off = R * (k === 2 ? 0.48 : 0.5);
  return merge(
    Array.from({ length: k }, (_, s) =>
      sweep(
        P.map((q, i) => {
          const a = (i / n) * turns * TAU + (s / k) * TAU,
            b = new THREE.Vector3().crossVectors(T[i], F[i]);
          return q
            .clone()
            .addScaledVector(F[i], Math.cos(a) * off)
            .addScaledVector(b, Math.sin(a) * off);
        }),
        r1,
        { rs: o.rs ?? 7, closed: o.closed, cap: 'round' }
      )
    )
  );
}

// ---------- SDF hmota
export const sd = {
  sph: (x: number, y: number, z: number, r: number) => Math.hypot(x, y, z) - r,
  ell: (x: number, y: number, z: number, a: number, b: number, c: number) => {
    const k = Math.hypot(x / a, y / b, z / c),
      l = Math.hypot(x / a / a, y / b / b, z / c / c);
    return l < 1e-9 ? -Math.min(a, b, c) : (k * (k - 1)) / l;
  },
  box: (x: number, y: number, z: number, a: number, b: number, c: number, r = 0) => {
    const p = Math.abs(x) - a + r,
      q = Math.abs(y) - b + r,
      s = Math.abs(z) - c + r;
    return Math.hypot(Math.max(p, 0), Math.max(q, 0), Math.max(s, 0)) + Math.min(Math.max(p, q, s), 0) - r;
  },
  cap: (x: number, y: number, z: number, a: P3, b: P3, r: number, r2 = r) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      px = x - a[0],
      py = y - a[1],
      pz = z - a[2],
      t = cl((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz));
    return Math.hypot(px - ux * t, py - uy * t, pz - uz * t) - mix(r, r2, t);
  },
  cyl: (x: number, y: number, z: number, r: number, h: number, e = 0) => {
    const p = Math.hypot(x, z) - r + e,
      q = Math.abs(y) - h + e;
    return Math.min(Math.max(p, q), 0) + Math.hypot(Math.max(p, 0), Math.max(q, 0)) - e;
  },
  tor: (x: number, y: number, z: number, R: number, r: number) => Math.hypot(Math.hypot(x, z) - R, y) - r,
  u: (a: number, b: number, k: number) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  },
  s: (a: number, b: number, k: number) => {
    const h = Math.max(k - Math.abs(-b - a), 0) / k;
    return Math.max(a, -b) + h * h * k * 0.25;
  }, // a bez b
  i: (a: number, b: number, k: number) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.max(a, b) + h * h * k * 0.25;
  }
};
/** Síť z funkce vzdálenosti (surface nets + dotažení na povrch, normály z gradientu). */
export function sdf(
  f: (x: number, y: number, z: number) => number,
  b: [number, number, number, number, number, number],
  res: number | P3 = 90,
  o: { lip?: number; ne?: number; col?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => string | P3; it?: number } = {}
): Geo {
  const S = [b[3] - b[0], b[4] - b[1], b[5] - b[2]],
    mxS = Math.max(...S),
    n = typeof res === 'number' ? S.map(s => Math.max(4, Math.ceil((s / mxS) * res))) : res,
    h = S.map((s, i) => s / n[i]),
    [nx, ny, nz] = n,
    X = nx + 1,
    Y = ny + 1,
    V = new Float32Array(X * Y * (nz + 1)).fill(NaN),
    at = (i: number, j: number, k: number) => i + X * (j + Y * k),
    Q = 6,
    lip = o.lip ?? 1.25,
    hb = ((Math.hypot(...h) * Q) / 2) * lip,
    act: number[] = [];
  for (let k = 0; k < nz; k += Q)
    for (let j = 0; j < ny; j += Q)
      for (let i = 0; i < nx; i += Q) {
        const d = f(b[0] + (i + Q / 2) * h[0], b[1] + (j + Q / 2) * h[1], b[2] + (k + Q / 2) * h[2]);
        if (Math.abs(d) > hb) continue;
        act.push(i, j, k);
        for (let c = k; c <= Math.min(nz, k + Q); c++)
          for (let r = j; r <= Math.min(ny, j + Q); r++)
            for (let a = i; a <= Math.min(nx, i + Q); a++) {
              const w = at(a, r, c);
              if (V[w] !== V[w]) V[w] = f(b[0] + a * h[0], b[1] + r * h[1], b[2] + c * h[2]);
            }
      }
  const vi = new Int32Array(V.length).fill(-1),
    pos: number[] = [],
    cells: number[] = [],
    co = [0, 0, 0, 0, 0, 0, 0, 0],
    ED = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7]
    ];
  for (let q = 0; q < act.length; q += 3)
    for (let k = act[q + 2]; k < Math.min(nz, act[q + 2] + Q); k++)
      for (let j = act[q + 1]; j < Math.min(ny, act[q + 1] + Q); j++)
        for (let i = act[q]; i < Math.min(nx, act[q] + Q); i++) {
          let m = 0;
          for (let c = 0; c < 8; c++) {
            co[c] = V[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
            if (co[c] < 0) m |= 1 << c;
          }
          if (m === 0 || m === 255) continue;
          let x = 0,
            y = 0,
            z = 0,
            e = 0;
          for (const [a, c] of ED) {
            const u = co[a],
              w = co[c];
            if (u < 0 === w < 0) continue;
            const t = u / (u - w);
            x += (a & 1) + t * ((c & 1) - (a & 1));
            y += ((a >> 1) & 1) + t * (((c >> 1) & 1) - ((a >> 1) & 1));
            z += (a >> 2) + t * ((c >> 2) - (a >> 2));
            e++;
          }
          vi[at(i, j, k)] = pos.length / 3;
          cells.push(i, j, k);
          pos.push(b[0] + (i + x / e) * h[0], b[1] + (j + y / e) * h[1], b[2] + (k + z / e) * h[2]);
        }
  const ix: number[] = [],
    quad = (a: number, c: number, d: number, e: number, fl: boolean) => {
      if (a < 0 || c < 0 || d < 0 || e < 0) return;
      fl ? ix.push(a, c, d, a, d, e) : ix.push(a, d, c, a, e, d);
    };
  for (let q = 0; q < cells.length; q += 3) {
    const i = cells[q],
      j = cells[q + 1],
      k = cells[q + 2],
      s = V[at(i, j, k)] < 0;
    if (j && k && s !== V[at(i + 1, j, k)] < 0) quad(vi[at(i, j, k)], vi[at(i, j - 1, k)], vi[at(i, j - 1, k - 1)], vi[at(i, j, k - 1)], !s);
    if (i && k && s !== V[at(i, j + 1, k)] < 0) quad(vi[at(i, j, k)], vi[at(i, j, k - 1)], vi[at(i - 1, j, k - 1)], vi[at(i - 1, j, k)], !s);
    if (i && j && s !== V[at(i, j, k + 1)] < 0) quad(vi[at(i, j, k)], vi[at(i - 1, j, k)], vi[at(i - 1, j - 1, k)], vi[at(i, j - 1, k)], !s);
  }
  const N = new Float32Array(pos.length),
    P = new Float32Array(pos),
    hm = Math.min(...h),
    ne = o.ne ?? hm * 0.4,
    C = o.col ? new Float32Array(pos.length) : null;
  for (let q = 0; q < P.length; q += 3) {
    let x = P[q],
      y = P[q + 1],
      z = P[q + 2],
      gx = 0,
      gy = 0,
      gz = 0;
    const x0 = x,
      y0 = y,
      z0 = z;
    for (let t = 0; t <= (o.it ?? 1); t++) {
      gx = (f(x + ne, y, z) - f(x - ne, y, z)) / 2 / ne;
      gy = (f(x, y + ne, z) - f(x, y - ne, z)) / 2 / ne;
      gz = (f(x, y, z + ne) - f(x, y, z - ne)) / 2 / ne;
      if (t === (o.it ?? 1)) break;
      const g2 = gx * gx + gy * gy + gz * gz || 1,
        d = cl(f(x, y, z) / g2, -hm, hm);
      x -= gx * d;
      y -= gy * d;
      z -= gz * d;
    }
    if (Math.hypot(x - x0, y - y0, z - z0) > hm * 2.5) {
      x = x0;
      y = y0;
      z = z0;
    }
    P[q] = x;
    P[q + 1] = y;
    P[q + 2] = z;
    const l = Math.hypot(gx, gy, gz) || 1;
    N[q] = gx / l;
    N[q + 1] = gy / l;
    N[q + 2] = gz / l;
    if (C) {
      const c = o.col!(x, y, z, N[q], N[q + 1], N[q + 2]);
      C.set(typeof c === 'string' ? rgb(c) : c, q);
    }
  }
  const g = geo(P, undefined, ix);
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return g;
}
/** UV z polohy: pravoúhlý průmět do obdélníku [x0,y0,x1,y1] rovinou os a,b. */
export function puv(g: Geo, a: 0 | 1 | 2, b: 0 | 1 | 2, r: [number, number, number, number]) {
  const p = g.attributes.position,
    u = new Float32Array(p.count * 2),
    q = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    q[0] = p.getX(i);
    q[1] = p.getY(i);
    q[2] = p.getZ(i);
    u[i * 2] = (q[a] - r[0]) / (r[2] - r[0]);
    u[i * 2 + 1] = (q[b] - r[1]) / (r[3] - r[1]);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  return g;
}
/** Natočení etikety ležící lahve: osa na zemi pod úhlem yaw (°), kamera s výškou el (°). */
export const roll = (yaw: number, el: number) => {
  const y = yaw * D2R,
    e = el * D2R,
    v = [0, Math.sin(e), Math.cos(e)],
    a = [Math.sin(y), 0, -Math.cos(y)],
    d = v[2] * a[2],
    w = [v[0] - a[0] * d, v[1], v[2] - a[2] * d];
  return Math.atan2(w[0] * Math.cos(y) + w[2] * Math.sin(y), w[1]);
};
/** Dopad paprsku na SDF hmotu (řemeny, provazy a knoflíky přesně na povrch). */
export const hitS = (f: (x: number, y: number, z: number) => number, o: P3, d: P3, off = 0, n = 90): P3 => {
  const l = Math.hypot(...d);
  let t = 0;
  for (let i = 0; i < n; i++) {
    const e = f(o[0] + (d[0] / l) * t, o[1] + (d[1] / l) * t, o[2] + (d[2] / l) * t) - off;
    if (e < 0.0015) break;
    t += e * 0.8;
  }
  return [o[0] + (d[0] / l) * t, o[1] + (d[1] / l) * t, o[2] + (d[2] / l) * t];
};
/** Rozdělí síť podle čísla materiálu v těžišti trojúhelníku. */
export function split(g: Geo, f: (x: number, y: number, z: number) => number, n: number): Geo[] {
  const h = g.index ? g.toNonIndexed() : g,
    p = h.attributes.position.array as Float32Array,
    k = p.length / 9,
    ids = Array.from({ length: n }, () => [] as number[]);
  for (let i = 0; i < k; i++) {
    const o = i * 9;
    ids[f((p[o] + p[o + 3] + p[o + 6]) / 3, (p[o + 1] + p[o + 4] + p[o + 7]) / 3, (p[o + 2] + p[o + 5] + p[o + 8]) / 3)].push(i);
  }
  return ids.map(L => {
    const o = new THREE.BufferGeometry();
    for (const [nm, a] of Object.entries(h.attributes)) {
      const w = (a as any).itemSize * 3,
        d = new Float32Array(L.length * w);
      L.forEach((t, i) => d.set((a.array as Float32Array).subarray(t * w, t * w + w), i * w));
      o.setAttribute(nm, new THREE.BufferAttribute(d, (a as any).itemSize));
    }
    return o;
  });
}
/** Znaménková vzdálenost k 2D obrysu (záporná uvnitř), uložená v mřížce. */
export function d2(s: THREE.Shape | string, pad = 0.15, res = 320, cs = 16) {
  const S = typeof s === 'string' ? shp(s) : s,
    E: number[] = [];
  for (const c of [S, ...S.holes]) {
    const p = c.getPoints(cs);
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        b = p[(i + 1) % p.length];
      if (a.distanceTo(b) > 1e-7) E.push(a.x, a.y, b.x, b.y);
    }
  }
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (let i = 0; i < E.length; i += 4) {
    x0 = Math.min(x0, E[i]);
    x1 = Math.max(x1, E[i]);
    y0 = Math.min(y0, E[i + 1]);
    y1 = Math.max(y1, E[i + 1]);
  }
  x0 -= pad;
  y0 -= pad;
  x1 += pad;
  y1 += pad;
  const st = Math.max(x1 - x0, y1 - y0) / res,
    nx = Math.ceil((x1 - x0) / st) + 1,
    ny = Math.ceil((y1 - y0) / st) + 1,
    G = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * st,
        y = y0 + j * st;
      let d = 1e9,
        w = false;
      for (let q = 0; q < E.length; q += 4) {
        const ax = E[q],
          ay = E[q + 1],
          bx = E[q + 2],
          by = E[q + 3],
          ex = bx - ax,
          ey = by - ay,
          px = x - ax,
          py = y - ay,
          t = cl((px * ex + py * ey) / (ex * ex + ey * ey)),
          dx = px - ex * t,
          dy = py - ey * t;
        d = Math.min(d, dx * dx + dy * dy);
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) w = !w;
      }
      G[j * nx + i] = Math.sqrt(d) * (w ? -1 : 1);
    }
  const F = (x: number, y: number) => {
    const u = cl((x - x0) / st, 0, nx - 1.001),
      v = cl((y - y0) / st, 0, ny - 1.001),
      i = u | 0,
      j = v | 0,
      a = u - i,
      b = v - j,
      o = j * nx + i,
      e = Math.max(x0 - x, x - x1, y0 - y, y - y1, 0);
    return mix(mix(G[o], G[o + 1], a), mix(G[o + nx], G[o + nx + 1], a), b) + e;
  };
  return Object.assign(F, { b: [x0, y0, x1, y1] as [number, number, number, number] });
}
/** Nafouknutý obrys: h(d,x,y) = půltloušťka podle vzdálenosti od kraje. */
export function puff(
  s: THREE.Shape | string,
  h: (d: number, x: number, y: number) => number,
  H: number,
  res: number | P3 = 120,
  o: { k?: number; mid?: (x: number, y: number) => number; col?: any; nz?: number; lip?: number } = {}
): Geo {
  const D = d2(s, 0.12),
    [x0, y0, x1, y1] = D.b,
    k = o.k ?? 0.01,
    w = Math.max(x1 - x0, y1 - y0),
    nn: P3 =
      typeof res === 'number'
        ? [Math.ceil(((x1 - x0) / w) * res), Math.ceil(((y1 - y0) / w) * res), o.nz ?? Math.max(10, Math.ceil(((H * 2.3) / w) * res))]
        : res;
  return sdf(
    (x, y, z) => {
      const d = D(x, y),
        m = o.mid ? o.mid(x, y) : 0;
      return sd.i(d, Math.abs(z - m) - h(Math.max(0, -d), x, y), k);
    },
    [x0, y0, -H * 1.15, x1, y1, H * 1.15],
    nn,
    { col: o.col, lip: o.lip ?? 3.2 }
  );
}
/** Oblý průřez: tloušťka H, zaoblení z kraje na šířce w. */
export const round = (H: number, w: number) => (d: number) => {
  const t = cl(d / w);
  return H * Math.sqrt(1 - (1 - t) * (1 - t));
};

// ---------- plátna a etikety
export const F = { r: '"Russo One"', o: 'Oswald', n: '"PT Sans Narrow"', m: '"PT Mono"', s: '"Times New Roman"', a: '"Arial Black"', c: 'Georgia' };
export type Ctx = CanvasRenderingContext2D;
export function cnv(w: number, h: number, f: (c: Ctx, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.lineCap = 'round';
  x.lineJoin = 'round';
  x.textBaseline = 'middle';
  x.textAlign = 'center';
  f(x, w, h);
  return c;
}
export function txt(
  c: Ctx,
  s: string,
  x: number,
  y: number,
  size: number,
  col: string,
  o: {
    f?: string;
    w?: number;
    sx?: number;
    sp?: number;
    al?: CanvasTextAlign;
    st?: string;
    sw?: number;
    rot?: number;
    sk?: number;
    b?: boolean;
    i?: boolean;
    max?: number;
  } = {}
) {
  c.save();
  c.translate(x, y);
  if (o.rot) c.rotate(o.rot);
  if (o.sk) c.transform(1, 0, o.sk, 1, 0, 0);
  c.font = `${o.i ? 'italic ' : ''}${o.w ?? (o.b ? 700 : 400)} ${size}px ${o.f ?? F.r}`;
  (c as any).letterSpacing = (o.sp ?? 0) + 'px';
  c.textAlign = o.al ?? 'center';
  let sx = o.sx ?? 1;
  if (o.max) {
    const w = c.measureText(s).width * sx;
    if (w > o.max) sx *= o.max / w;
  }
  c.scale(sx, 1);
  if (o.st) {
    c.strokeStyle = o.st;
    c.lineWidth = o.sw ?? size * 0.08;
    c.strokeText(s, 0, 0);
  }
  c.fillStyle = col;
  c.fillText(s, 0, 0);
  c.restore();
}
export function arcTxt(
  c: Ctx,
  s: string,
  x: number,
  y: number,
  R: number,
  size: number,
  col: string,
  o: { f?: string; w?: number; a?: number; sp?: number; inn?: boolean } = {}
) {
  c.save();
  c.translate(x, y);
  c.font = `${o.w ?? 400} ${size}px ${o.f ?? F.r}`;
  c.fillStyle = col;
  const W = [...s].map(q => c.measureText(q).width + (o.sp ?? 0)),
    T = W.reduce((a, b) => a + b, 0) / R;
  let a = (o.a ?? 0) - ((o.inn ? -1 : 1) * T) / 2;
  [...s].forEach((q, i) => {
    const d = W[i] / R;
    a += ((o.inn ? -1 : 1) * d) / 2;
    c.save();
    c.rotate(a);
    c.fillText(q, 0, o.inn ? R : -R);
    c.restore();
    a += ((o.inn ? -1 : 1) * d) / 2;
  });
  c.restore();
}
/** Skvrny, fleky, škrábance a zašlost na etiketě. */
export function age(
  c: Ctx,
  w: number,
  h: number,
  seed: number,
  o: { st?: number; scr?: number; fade?: number; col?: string; holes?: number; fold?: number; edge?: number; spots?: number } = {}
) {
  const r = rng(seed),
    T = c.getTransform();
  c.setTransform(1, 0, 0, 1, 0, 0);
  const im = c.getImageData(0, 0, w, h),
    d = im.data,
    fa = o.fade ?? 0.3,
    sx = 7 / Math.max(w, h),
    ed = o.edge ?? 0.5,
    sc = rgb(o.col ?? '#6b4a26');
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!d[i + 3]) continue;
      const a = fb(x * sx + seed, y * sx, 1, 4),
        b = fb(x * sx * 5 + seed, y * sx * 5, 7, 3),
        e = Math.min(x, y, w - x, h - y) / Math.min(w, h),
        k = cl(ss(0.5, 0.75, a) * fa + ss(0.12, 0, e + (b - 0.5) * 0.12) * ed);
      const g = 1 + (b - 0.5) * 0.16;
      for (let q = 0; q < 3; q++) d[i + q] = cl((d[i + q] / 255) * g * mix(1, sc[q] * 0.9 + 0.35, k)) * 255;
    }
  c.putImageData(im, 0, 0);
  c.setTransform(T);
  c.save();
  for (let i = 0; i < (o.st ?? 4); i++) {
    const x = r() * w,
      y = r() * h,
      q = r.f(0.03, 0.16) * w;
    c.globalCompositeOperation = 'multiply';
    const g = c.createRadialGradient(x, y, q * 0.2, x, y, q),
      a = r.f(0.1, 0.35);
    g.addColorStop(0, `rgba(120,85,45,${a * 0.6})`);
    g.addColorStop(0.86, `rgba(105,70,35,${a})`);
    g.addColorStop(1, 'rgba(120,85,45,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, q, q * r.f(0.6, 1), r() * 3, 0, TAU);
    c.fill();
  }
  for (let i = 0; i < (o.spots ?? 30); i++) {
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = `rgba(70,45,25,${r.f(0.15, 0.6)})`;
    c.beginPath();
    c.arc(r() * w, r() * h, r.f(0.001, 0.006) * w, 0, TAU);
    c.fill();
  }
  if (o.fold)
    for (let i = 0; i < o.fold; i++) {
      const v = r.ch(0.5),
        p = r.f(0.1, 0.9) * (v ? w : h);
      c.globalCompositeOperation = 'source-atop';
      for (const [k, s] of [
        [0, 'rgba(255,250,235,.4)'],
        [3, 'rgba(50,32,15,.35)']
      ] as const) {
        c.strokeStyle = s;
        c.lineWidth = 3;
        c.beginPath();
        for (let t = 0; t <= 12; t++) {
          const q = (t / 12) * (v ? h : w),
            e = p + Math.sin(t * 1.3 + i) * w * 0.006 + k;
          v ? c.lineTo(e, q) : c.lineTo(q, e);
        }
        c.stroke();
      }
    }
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < (o.scr ?? 10); i++) {
    c.strokeStyle = `rgba(0,0,0,${r.f(0.3, 1)})`;
    c.lineWidth = r.f(0.6, 3);
    const x = r() * w,
      y = r() * h,
      a = r.f(-0.8, 0.8) + (r.ch(0.3) ? 1.57 : 0),
      l = r.f(0.03, 0.25) * w;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + r.f(-8, 8), y + Math.sin(a) * l * 0.5 + r.f(-8, 8), x + Math.cos(a) * l, y + Math.sin(a) * l);
    c.stroke();
  }
  for (let i = 0; i < (o.holes ?? 0); i++) {
    const x = r() * w,
      y = r() * h,
      q = r.f(0.01, 0.045) * w;
    c.fillStyle = '#000';
    c.beginPath();
    for (let t = 0; t < 14; t++) {
      const a = (t / 14) * TAU,
        k = q * r.f(0.5, 1.2);
      c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k * 0.8);
    }
    c.fill();
  }
  c.restore();
}
/** Roztržený okraj: vymaže nepravidelný pruh podél strany. */
export function tear(c: Ctx, w: number, h: number, side: 'l' | 'r' | 't' | 'b', depth: number, seed: number) {
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.beginPath();
  const V = side === 'l' || side === 'r',
    L = V ? h : w,
    W = V ? w : h,
    pt = (a: number, b: number) => {
      const q = side === 'l' || side === 't' ? b : W - b;
      V ? c.lineTo(q, a) : c.lineTo(a, q);
    };
  pt(0, -5);
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    pt(t * L, W * depth * (0.35 + 1.1 * fb(t * 5 + seed, seed, 0, 5)));
  }
  pt(L, -5);
  c.closePath();
  c.fill();
  c.restore();
}
export function blot(c: Ctx, x: number, y: number, r: number, col: string, seed: number, j = 0.25) {
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * TAU,
      k = r * (1 - j + 2 * j * fb(Math.cos(a) * 1.5 + seed, Math.sin(a) * 1.5, seed));
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  c.closePath();
  c.fill();
}
export function star(c: Ctx, x: number, y: number, r: number, col: string, q = 0.4, rot = 0) {
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -PI / 2 + (i * PI) / 5 + rot,
      k = i % 2 ? r * q : r;
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  c.closePath();
  c.fill();
}

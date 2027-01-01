// GB = stavebnice geometrie. Všechno ve hře je složené z tvarů s barvou ve vrcholech, spojených do jednoho kusu
// (málo kreslicích volání, jednotný „malovaný“ vzhled přes wmat). 1 jednotka = 1 metr, Y nahoru.
import * as THREE from 'three';
import { rng, Rng } from '../core/rng';
export type Col = number | string;
/** j = náhodné rozjasnění ploch, ao = ztmavení ke spodku tvaru, top = jiná barva horních ploch, e = svítí (0..1) */
export interface GO {
  j?: number;
  ao?: number;
  top?: Col;
  e?: number;
  seg?: number;
  open?: boolean;
  bottom?: boolean;
}
export type V3 = [number, number, number];
const cc = new THREE.Color(),
  tm = new THREE.Matrix4(),
  v = new THREE.Vector3(),
  nm = new THREE.Matrix3();
/** Geometrie v původní poloze: body, normály, barvy a svit. */
export interface Odlitek {
  p: Float32Array;
  n: Float32Array;
  c: Float32Array;
  e: Float32Array;
}
/** Koule kolem bodů; stejná jako computeBoundingSphere, jen bez vektoru pro každý bod. */
function obal(P: Float32Array): THREE.Sphere {
  let ax = Infinity,
    ay = Infinity,
    az = Infinity,
    bx = -Infinity,
    by = -Infinity,
    bz = -Infinity,
    R = 0;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i],
      y = P[i + 1],
      z = P[i + 2];
    if (x < ax) ax = x;
    if (x > bx) bx = x;
    if (y < ay) ay = y;
    if (y > by) by = y;
    if (z < az) az = z;
    if (z > bz) bz = z;
  }
  const S = new THREE.Sphere(new THREE.Vector3(), -1);
  if (!P.length) return S;
  S.center.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  const { x: cx, y: cy, z: cz } = S.center;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i] - cx,
      y = P[i + 1] - cy,
      z = P[i + 2] - cz,
      d = x * x + y * y + z * z;
    if (d > R) R = d;
  }
  S.radius = Math.sqrt(R);
  return S;
}
export class GB {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  emi: number[] = [];
  M = new THREE.Matrix4();
  private st: THREE.Matrix4[] = [];
  r: Rng;
  constructor(seed: number | string = 1) {
    this.r = rng(seed);
  }
  push() {
    this.st.push(this.M.clone());
    return this;
  }
  pop() {
    this.M.copy(this.st.pop()!);
    return this;
  }
  t(x: number, y = 0, z = 0) {
    this.M.multiply(tm.makeTranslation(x, y, z));
    return this;
  }
  rx(a: number) {
    this.M.multiply(tm.makeRotationX(a));
    return this;
  }
  ry(a: number) {
    this.M.multiply(tm.makeRotationY(a));
    return this;
  }
  rz(a: number) {
    this.M.multiply(tm.makeRotationZ(a));
    return this;
  }
  s(x: number, y = x, z = x) {
    this.M.multiply(tm.makeScale(x, y, z));
    return this;
  }
  /** Uloží posun, provede f a vrátí se zpátky. */
  at(x: number, y: number, z: number, f: (g: GB) => void, ry = 0) {
    this.push().t(x, y, z);
    if (ry) this.ry(ry);
    f(this);
    return this.pop();
  }
  /** Nejčastější řádky celé stavby: počítá se rovnou nad čísly, pomocné vektory by čtvrť zdržely o stovky ms. */
  private vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, r: number, g: number, b: number, e: number) {
    const m = this.M.elements,
      n = nm.elements,
      a = n[0] * nx + n[3] * ny + n[6] * nz,
      c = n[1] * nx + n[4] * ny + n[7] * nz,
      d = n[2] * nx + n[5] * ny + n[8] * nz,
      l = Math.sqrt(a * a + c * c + d * d) || 1;
    this.pos.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
    this.nor.push(a / l, c / l, d / l);
    this.col.push(r, g, b);
    this.emi.push(e);
  }
  /** Co se za jízdy točí: od kterého vrcholu po který, střed kola (nebo klika od něj), poloměr a druh. Otáčí to až materiál s `kola`. */
  kola: { a: number; b: number; s: number; y: number; R: number; d: number; z?: [number, number] }[] = [];
  /** Jede se podél X, nebo je model natočený podél Z? */
  private podelZ() {
    return Math.abs(this.M.elements[2]) > Math.abs(this.M.elements[0]);
  }
  /** Všechno nakreslené v `f` se točí s kolem o poloměru R, které má střed v počátku. */
  kolo(R: number, f: () => void) {
    const a = this.emi.length,
      m = this.M.elements,
      z = this.podelZ(),
      k = { a, b: a, s: m[z ? 14 : 12], y: m[13], R: z ? -R : R, d: 1 };
    f();
    k.b = this.emi.length;
    this.kola.push(k);
    return this;
  }
  /** Ojnice jede s klikou (x, y od středu kola). Mezi x0 a x1 přechází v táhlo, které už chodí jen sem a tam. */
  ojnice(R: number, x: number, y: number, f: () => void, x0?: number, x1?: number) {
    const a = this.emi.length,
      m = this.M.elements,
      z = this.podelZ(),
      p = (q: number) => (z ? m[2] * q + m[14] : m[0] * q + m[12]);
    f();
    this.kola.push({
      a,
      b: this.emi.length,
      s: z ? m[2] * x + m[6] * y : m[0] * x + m[4] * y,
      y: m[1] * x + m[5] * y,
      R: z ? -R : R,
      d: 2,
      z: x0 === undefined ? undefined : [p(x0), p(x1 ?? x0)]
    });
    return this;
  }
  /** Páka drezíny: kývá se kolem počátku. */
  paka(f: () => void) {
    this.kolo(1, f);
    this.kola[this.kola.length - 1].d = 4;
    return this;
  }
  /** Čtyřúhelník a-b-c-d proti směru hodin při pohledu zvenku. shade = 4 násobky jasu ve vrcholech. */
  quad(a: V3, b: V3, c: V3, d: V3, col: Col, o: GO = {}, shade: [number, number, number, number] = [1, 1, 1, 1]) {
    nm.getNormalMatrix(this.M);
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      wx = d[0] - a[0],
      wy = d[1] - a[1],
      wz = d[2] - a[2];
    let nx = uy * wz - uz * wy,
      ny = uz * wx - ux * wz,
      nz = ux * wy - uy * wx;
    if (!nx && !ny && !nz) {
      // dva rohy splývají: směr dají úhlopříčky, bez směru by plocha svítila bíle
      const [p, q, r] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        [k, l, m] = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
      nx = q * m - r * l;
      ny = r * k - p * m;
      nz = p * l - q * k;
    }
    const q = 1 + (this.r() - 0.5) * 2 * (o.j ?? 0.05);
    cc.set(col as any);
    const { r, g, b: B } = cc,
      e = o.e ?? 0;
    const P = [a, b, c, a, c, d],
      S = [0, 1, 2, 0, 2, 3];
    for (let i = 0; i < 6; i++) {
      const s = shade[S[i]] * q;
      this.vert(P[i][0], P[i][1], P[i][2], nx, ny, nz, r * s, g * s, B * s, e);
    }
    return this;
  }
  tri(a: V3, b: V3, c: V3, col: Col, o: GO = {}) {
    nm.getNormalMatrix(this.M);
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      wx = c[0] - a[0],
      wy = c[1] - a[1],
      wz = c[2] - a[2],
      nx = uy * wz - uz * wy,
      ny = uz * wx - ux * wz,
      nz = ux * wy - uy * wx,
      q = 1 + (this.r() - 0.5) * 2 * (o.j ?? 0.05);
    cc.set(col as any);
    for (const p of [a, b, c]) this.vert(p[0], p[1], p[2], nx, ny, nz, cc.r * q, cc.g * q, cc.b * q, o.e ?? 0);
    return this;
  }
  /** Kvádr: střed v x,z, spodek v y=0. */
  box(w: number, h: number, d: number, col: Col, o: GO = {}) {
    const x = w / 2,
      z = d / 2,
      a = 1 - (o.ao ?? 0.22),
      s: [number, number, number, number] = [a, a, 1, 1];
    this.quad([-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z], col, o, s)
      .quad([x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z], col, o, s)
      .quad([x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z], col, o, s)
      .quad([-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z], col, o, s)
      .quad([-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z], o.top ?? col, o);
    if (o.bottom) this.quad([-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], col, o, [a, a, a, a]);
    return this;
  }
  /** Válec / komolý kužel, spodek v y=0. */
  cyl(rTop: number, rBot: number, h: number, col: Col, o: GO = {}) {
    return this.lathe(
      [
        [rBot, 0],
        [rTop, h]
      ],
      col,
      o,
      !o.open
    );
  }
  /** Rotační těleso z profilu [poloměr, výška]. caps = zavřít nahoře. */
  lathe(pts: [number, number][], col: Col, o: GO = {}, caps = true) {
    nm.getNormalMatrix(this.M);
    const seg = o.seg ?? 10,
      H = pts.at(-1)![1] - pts[0][1] || 1,
      y0 = pts[0][1],
      ao = o.ao ?? 0.22,
      e = o.e ?? 0;
    cc.set(col as any);
    const { r, g, b } = cc;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2,
        a1 = ((i + 1) / seg) * Math.PI * 2,
        q = 1 + (this.r() - 0.5) * 2 * (o.j ?? 0.05);
      for (let k = 0; k < pts.length - 1; k++) {
        const [r0, h0] = pts[k],
          [r1, h1] = pts[k + 1],
          dy = h1 - h0,
          dr = r0 - r1,
          L = Math.hypot(dy, dr) || 1,
          ny = dr / L,
          nr = dy / L,
          s0 = (1 - ao * (1 - (h0 - y0) / H)) * q,
          s1 = (1 - ao * (1 - (h1 - y0) / H)) * q;
        const c0 = Math.cos(a0),
          z0 = Math.sin(a0),
          c1 = Math.cos(a1),
          z1 = Math.sin(a1);
        const A = () => this.vert(c0 * r0, h0, z0 * r0, c0 * nr, ny, z0 * nr, r * s0, g * s0, b * s0, e),
          B = () => this.vert(c1 * r0, h0, z1 * r0, c1 * nr, ny, z1 * nr, r * s0, g * s0, b * s0, e),
          C = () => this.vert(c1 * r1, h1, z1 * r1, c1 * nr, ny, z1 * nr, r * s1, g * s1, b * s1, e),
          D = () => this.vert(c0 * r1, h1, z0 * r1, c0 * nr, ny, z0 * nr, r * s1, g * s1, b * s1, e);
        if (r0 > 1e-5) {
          A();
          C();
          B();
        }
        if (r1 > 1e-5) {
          A();
          D();
          C();
        }
      }
    }
    if (caps) {
      const [R, y] = pts.at(-1)!;
      if (R > 1e-4) {
        cc.set((o.top ?? col) as any);
        for (let i = 0; i < seg; i++) {
          const a0 = (i / seg) * Math.PI * 2,
            a1 = ((i + 1) / seg) * Math.PI * 2;
          for (const [x, z] of [
            [0, 0],
            [Math.cos(a1), Math.sin(a1)],
            [Math.cos(a0), Math.sin(a0)]
          ])
            this.vert(x * R, y, z * R, 0, 1, 0, cc.r, cc.g, cc.b, e);
        }
      }
    }
    return this;
  }
  /** Koule se středem v počátku (tvar měň přes s()). */
  sph(rad: number, col: Col, o: GO = {}) {
    const n = Math.max(4, Math.round((o.seg ?? 10) * 0.7)),
      p: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const a = -Math.PI / 2 + (i / n) * Math.PI;
      p.push([Math.cos(a) * rad, Math.sin(a) * rad]);
    }
    return this.lathe(p, col, o, false);
  }
  /** Trubka podél bodů. */
  tube(pts: V3[], rad: number, col: Col, o: GO = {}) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = new THREE.Vector3(...pts[i]),
        b = new THREE.Vector3(...pts[i + 1]),
        d = b.clone().sub(a),
        L = d.length();
      if (L < 1e-5) continue;
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      this.push();
      this.M.multiply(new THREE.Matrix4().compose(a, q, new THREE.Vector3(1, 1, 1)));
      this.cyl(rad, rad, L, col, { seg: 5, ao: 0, open: true, ...o });
      this.pop();
    }
    return this;
  }
  /** Přidá libovolnou three.js geometrii (třeba ExtrudeGeometry). */
  geom(g: THREE.BufferGeometry, col: Col, o: GO = {}) {
    const G = g.index ? g.toNonIndexed() : g;
    if (!G.attributes.normal) G.computeVertexNormals();
    nm.getNormalMatrix(this.M);
    cc.set(col as any);
    const p = G.attributes.position,
      n = G.attributes.normal;
    G.computeBoundingBox();
    const y0 = G.boundingBox!.min.y,
      H = G.boundingBox!.max.y - y0 || 1;
    let q = 1;
    for (let i = 0; i < p.count; i++) {
      if (i % 6 == 0) q = 1 + (this.r() - 0.5) * 2 * (o.j ?? 0.04);
      const s = q * (1 - (o.ao ?? 0.2) * (1 - (p.getY(i) - y0) / H));
      this.vert(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), cc.r * s, cc.g * s, cc.b * s, o.e ?? 0);
    }
    return this;
  }
  /** Ústí komínů (x, y, z, síla, kouří?). Kouř sám kreslí `kour.ts`. */ koure: [number, number, number, number, boolean][] = [];
  kour(x: number, y: number, z: number, k: number, on = true) {
    v.set(x, y, z).applyMatrix4(this.M);
    this.koure.push([v.x, v.y, v.z, k, on]);
    return this;
  }
  /** Živý plamen: obdélník čelem ke kameře, hoří v shaderu (viz `materials.ts`). Spodek je v bodě x, y, z. */
  plamen(x: number, y: number, z: number, w: number, h: number, seed = 0) {
    v.set(x, y, z).applyMatrix4(this.M);
    const k = this.M.getMaxScaleOnAxis(),
      s = Math.abs(seed * 7.31) % 19;
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(v.x, v.y, v.z);
      this.nor.push(0, 1, 0);
      this.col.push(w * k, h * k, 1);
      this.emi.push(100 + i * 20 + s);
    }
    return this;
  }
  get tris() {
    return this.pos.length / 9 + this.kusy.reduce((a, k) => a + k.p.length / 9, 0);
  }
  /** Hotové kusy, které se jen přiloží: polohu mají už ve světě. */ kusy: Odlitek[] = [];
  /** Přiloží odlitek tam, kde geometrie zrovna je. Jen pro posun a otočení, měřítko by pokřivilo normály. */
  otiskni(o: Odlitek): Odlitek {
    const m = this.M.elements,
      { p, n } = o,
      P = new Float32Array(p.length),
      N = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i],
        y = p[i + 1],
        z = p[i + 2],
        a = n[i],
        b = n[i + 1],
        c = n[i + 2];
      P[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
      P[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      P[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      N[i] = m[0] * a + m[4] * b + m[8] * c;
      N[i + 1] = m[1] * a + m[5] * b + m[9] * c;
      N[i + 2] = m[2] * a + m[6] * b + m[10] * c;
    }
    const k = { p: P, n: N, c: o.c, e: o.e };
    this.kusy.push(k);
    return k;
  }
  /** Odlije hotovou geometrii, aby šla otiskovat. */
  /* Totéž, ale tvar se stane součástí téhle stavby, takže ho odnese i její odlitek. */
  pridej(o: Odlitek) {
    const k = this.otiskni(o);
    this.kusy.pop();
    for (const [a, b] of [
      [this.pos, k.p],
      [this.nor, k.n],
      [this.col, k.c],
      [this.emi, k.e]
    ] as [number[], Float32Array][])
      for (let i = 0; i < b.length; i++) a.push(b[i]);
  }
  odlij(): Odlitek {
    return { p: Float32Array.from(this.pos), n: Float32Array.from(this.nor), c: Float32Array.from(this.col), e: Float32Array.from(this.emi) };
  }
  build(kola = false): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(),
      K = this.kusy,
      n = this.emi.length + K.reduce((a, k) => a + k.e.length, 0),
      pole = (a: number[], q: 'p' | 'n' | 'c' | 'e', s: number) => {
        const A = new Float32Array(n * s);
        A.set(a);
        let i = a.length;
        for (const k of K) {
          A.set(k[q], i);
          i += k[q].length;
        }
        return new THREE.BufferAttribute(A, s);
      };
    g.setAttribute('position', pole(this.pos, 'p', 3));
    g.setAttribute('normal', pole(this.nor, 'n', 3));
    g.setAttribute('color', pole(this.col, 'c', 3));
    g.setAttribute('emi', pole(this.emi, 'e', 1));
    if (kola) {
      const A = new Float32Array(n * 4);
      for (const k of this.kola)
        for (let i = k.a; i < k.b; i++) {
          const v = this.pos[i * 3 + (k.R < 0 ? 2 : 0)],
            t = !k.z ? 0 : k.z[0] === k.z[1] ? 1 : Math.min(1, Math.max(0, (v - k.z[0]) / (k.z[1] - k.z[0])));
          A.set([k.s, k.y, k.R, k.d + t], i * 4);
        }
      g.setAttribute('kol', new THREE.BufferAttribute(A, 4));
    }
    g.boundingSphere = obal(g.attributes.position.array as Float32Array);
    return g;
  }
}

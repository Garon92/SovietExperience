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
type V3 = [number, number, number];
const cc = new THREE.Color(),
  tm = new THREE.Matrix4(),
  v = new THREE.Vector3(),
  nm = new THREE.Matrix3();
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
  private vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, r: number, g: number, b: number, e: number) {
    v.set(x, y, z).applyMatrix4(this.M);
    this.pos.push(v.x, v.y, v.z);
    v.set(nx, ny, nz).applyMatrix3(nm).normalize();
    this.nor.push(v.x, v.y, v.z);
    this.col.push(r, g, b);
    this.emi.push(e);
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
    const nx = uy * wz - uz * wy,
      ny = uz * wx - ux * wz,
      nz = ux * wy - uy * wx,
      q = 1 + (this.r() - 0.5) * 2 * (o.j ?? 0.05);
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
    return this.pos.length / 9;
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('emi', new THREE.Float32BufferAttribute(this.emi, 1));
    g.computeBoundingSphere();
    return g;
  }
}

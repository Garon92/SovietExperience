// Pec: předmět (three.js skupina) → sledování paprsků → malířské dokončení → dlaždice 192×192.
import * as THREE from 'three';
import { bake, type Baked } from './bvh';
import { packMats, MW, hex } from './mat';
import { VS, PT, TONE, TENS, BLUR, KUW, FIN, DOWN, FILLN } from './glsl';

export type View = {
  az?: number;
  el?: number;
  roll?: number;
  fov?: number;
  fill?: number;
  dx?: number;
  dy?: number;
  ex?: number;
  key?: number;
  rim?: number;
  fil?: number;
  env?: number;
  paint?: number;
  edge?: number;
  loc?: number;
  br?: number;
  sat?: number;
  nosh?: boolean;
  ground?: string;
  pt?: { p: [number, number, number]; c: string; i: number };
  kw?: number;
  B?: number;
};
const DEG = Math.PI / 180,
  TW = 2048;

export class Kiln {
  gl: WebGL2RenderingContext;
  prog: Record<string, WebGLProgram> = {};
  loc = new Map<string, WebGLUniformLocation | null>();
  fbs = new Map<string, any>();
  S: number;
  n3: WebGLTexture;
  v3: WebGLTexture;
  vao: WebGLVertexArrayObject;
  constructor(
    public cell = 192,
    public ss = 4
  ) {
    this.S = cell * ss;
    const c = document.createElement('canvas');
    c.width = c.height = 8;
    const gl = (this.gl = c.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })!);
    for (const e of ['EXT_color_buffer_float', 'EXT_float_blend', 'OES_texture_float_linear']) gl.getExtension(e);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    for (const [k, f] of Object.entries({ FILLN, PT, TONE, TENS, BLUR, KUW, FIN, DOWN })) this.prog[k] = this.link(k, f);
    this.n3 = this.vol(64, 0);
    this.v3 = this.vol(128, 1);
  }
  link(name: string, fs: string) {
    const gl = this.gl,
      p = gl.createProgram()!;
    for (const [t, s] of [
      [gl.VERTEX_SHADER, VS],
      [gl.FRAGMENT_SHADER, fs]
    ] as const) {
      const h = gl.createShader(t)!;
      gl.shaderSource(h, s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(name + ': ' + gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ' link: ' + gl.getProgramInfoLog(p));
    return p;
  }
  vol(n: number, k: number) {
    const gl = this.gl,
      t = gl.createTexture()!,
      fb = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_3D, t);
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA16F, n, n, n);
    for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, q, gl.LINEAR);
    for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, q, gl.REPEAT);
    gl.bindTexture(gl.TEXTURE_3D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, n, n);
    gl.useProgram(this.prog.FILLN);
    gl.uniform1i(this.u('FILLN', 'uK'), k);
    for (let z = 0; z < n; z++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, z);
      gl.uniform1i(this.u('FILLN', 'uZ'), z);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    return t;
  }
  u(p: string, n: string) {
    const k = p + '.' + n;
    if (!this.loc.has(k)) this.loc.set(k, this.gl.getUniformLocation(this.prog[p], n));
    return this.loc.get(k)!;
  }
  fb(name: string, w: number, n = 1, ty: 'f32' | 'u8' = 'f32') {
    const gl = this.gl,
      k = name + w;
    let f = this.fbs.get(k);
    if (f) return f;
    f = { fb: gl.createFramebuffer(), tx: [] as WebGLTexture[], w };
    gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb);
    for (let i = 0; i < n; i++) {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, ty === 'f32' ? gl.RGBA32F : gl.RGBA8, w, w);
      for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST);
      for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
      f.tx.push(t);
    }
    gl.drawBuffers(f.tx.map((_: any, i: number) => gl.COLOR_ATTACHMENT0 + i));
    this.fbs.set(k, f);
    return f;
  }
  data(a: Float32Array | Uint8Array, w = TW) {
    const gl = this.gl,
      n = a.length / 4,
      h = Math.max(1, Math.ceil(n / w)),
      t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    const f = a instanceof Float32Array;
    let d: any = a;
    if (a.length !== w * h * 4) {
      d = f ? new Float32Array(w * h * 4) : new Uint8Array(w * h * 4);
      d.set(a);
    }
    gl.texStorage2D(gl.TEXTURE_2D, 1, f ? gl.RGBA32F : gl.RGBA8, w, h);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, f ? gl.FLOAT : gl.UNSIGNED_BYTE, d);
    for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST);
    return t;
  }
  pass(p: string, out: any, tex: Record<string, WebGLTexture>, un: Record<string, number | number[]> = {}) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb);
    gl.viewport(0, 0, out.w, out.w);
    gl.useProgram(this.prog[p]);
    let i = 0;
    for (const [k, t] of Object.entries(tex)) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(this.u(p, k), i++);
    }
    for (const [k, v] of Object.entries(un))
      typeof v === 'number'
        ? gl.uniform1f(this.u(p, k), v)
        : v.length === 2
          ? gl.uniform2f(this.u(p, k), v[0], v[1])
          : gl.uniform3f(this.u(p, k), v[0], v[1], v[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Vykreslí předmět; vrátí dlaždici a (na přání) velký náhled. */
  render(root: THREE.Object3D, view: View = {}, spp = 48, big = false) {
    const gl = this.gl,
      S = this.S,
      t0 = performance.now(),
      B: Baked = bake(root),
      t1 = performance.now();
    // textury obrázků
    const cv: HTMLCanvasElement[] = [],
      mats = packMats(B.mats, c => {
        let i = cv.indexOf(c);
        if (i < 0) {
          i = cv.length;
          cv.push(c);
        }
        return i;
      });
    const TS = 1024,
      arr = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.SRGB8_ALPHA8, TS, TS, Math.max(1, cv.length));
    const tmp = document.createElement('canvas');
    tmp.width = tmp.height = TS;
    const cx = tmp.getContext('2d', { willReadFrequently: true })!;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    cv.forEach((c, i) => {
      cx.clearRect(0, 0, TS, TS);
      cx.drawImage(c, 0, 0, TS, TS);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TS, TS, 1, gl.RGBA, gl.UNSIGNED_BYTE, tmp);
    });
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, q, gl.LINEAR);
    for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, q, gl.REPEAT);
    const D: Record<string, WebGLTexture> = {
      tB: this.data(B.nodes),
      tT: this.data(B.tri),
      tA: this.data(B.att),
      tO: this.data(B.obj),
      tC: this.data(B.col),
      tM: this.data(mats, MW)
    };
    // kamera: dlouhé sklo, výřez podle skutečných vrcholů
    const az = (view.az ?? 28) * DEG,
      el = (view.el ?? 26) * DEG,
      fov = (view.fov ?? 17) * DEG,
      ce = B.max.clone().add(B.min).multiplyScalar(0.5),
      dist = 1.55 / Math.tan(fov / 2),
      eye = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist).add(ce);
    const cam = new THREE.PerspectiveCamera();
    cam.position.copy(eye);
    cam.up.set(0, 1, 0);
    cam.lookAt(ce);
    cam.rotateZ((view.roll ?? 0) * DEG);
    cam.updateMatrixWorld(true);
    const R = new THREE.Matrix3().setFromMatrix4(cam.matrixWorld),
      inv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert(),
      v = new THREE.Vector3();
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9;
    for (let i = 0; i < B.pts.length; i += 3) {
      v.set(B.pts[i], B.pts[i + 1], B.pts[i + 2]).applyMatrix4(inv);
      const a = v.x / -v.z,
        b = v.y / -v.z;
      if (a < x0) x0 = a;
      if (a > x1) x1 = a;
      if (b < y0) y0 = b;
      if (b > y1) y1 = b;
    }
    const half = Math.max(x1 - x0, y1 - y0) / 2 / (view.fill ?? 0.885),
      ox = (x0 + x1) / 2 + (view.dx ?? 0.02) * half * 2,
      oy = (y0 + y1) / 2 - (view.dy ?? 0.012) * half * 2;
    // světla v prostoru kamery: teplé hlavní zleva shora, studený obrys zprava zezadu, chladné doplňkové
    const Ls: [number[], number, number, number, string, number][] = [
      [[-0.6, 0.66, 0.5], 0.4, 0.44, 0, '#ffeed8', 8.0 * (view.key ?? 1)],
      [[0.8, 0.42, -0.46], 0.16, 0.55, 0, '#d8e8ff', 5.2 * (view.rim ?? 1)],
      [[0.86, 0.02, 0.62], 0.45, 0.55, 0, '#a9c3e4', 0.62 * (view.fil ?? 1)],
      [[-0.72, 0.25, -0.62], 0.12, 0.5, 0, '#ffe9cf', 2.6 * (view.rim ?? 1)]
    ];
    const LC: number[] = [],
      LU: number[] = [],
      LV: number[] = [],
      LE: number[] = [],
      LP: number[] = [];
    let ps = 0;
    for (const [d, a, b, , c, i] of Ls) {
      const C = new THREE.Vector3(...(d as [number, number, number])).normalize(),
        U = new THREE.Vector3(0, 1, 0).cross(C).normalize(),
        W = C.clone().cross(U),
        h = hex(c);
      C.applyMatrix3(R);
      U.applyMatrix3(R).multiplyScalar(a);
      W.applyMatrix3(R).multiplyScalar(b);
      LC.push(...C.toArray());
      LU.push(...U.toArray());
      LV.push(...W.toArray());
      LE.push(h[0] * i, h[1] * i, h[2] * i);
      const w = i * a * b;
      LP.push(w);
      ps += w;
    }
    // ---- sledování paprsků
    const acc = this.fb('acc', S, 2),
      gb = this.fb('gb', S, 2),
      P = 'PT';
    gl.useProgram(this.prog[P]);
    let ti = 1;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, arr);
    gl.uniform1i(this.u(P, 'tX'), 0);
    const bindD = () => {
      ti = 1;
      for (const [k, t] of Object.entries(D)) {
        gl.activeTexture(gl.TEXTURE0 + ti);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.uniform1i(this.u(P, k), ti++);
      }
      for (const [k, t] of [
        ['tN', this.n3],
        ['tV', this.v3]
      ] as const) {
        gl.activeTexture(gl.TEXTURE0 + ti);
        gl.bindTexture(gl.TEXTURE_3D, t);
        gl.uniform1i(this.u(P, k), ti++);
      }
    };
    bindD();
    gl.uniformMatrix3fv(this.u(P, 'uR'), false, R.elements);
    gl.uniform3f(this.u(P, 'uE'), eye.x, eye.y, eye.z);
    gl.uniform4f(this.u(P, 'uW'), half, half, ox, oy);
    gl.uniform2f(this.u(P, 'uS'), S, S);
    gl.uniform1i(this.u(P, 'uMaxB'), view.B ?? 3);
    gl.uniform4f(this.u(P, 'uPl'), 0, 1, 0, view.nosh ? -50 : -0.002);
    const g = hex(view.ground ?? '#8a6f4c');
    gl.uniform3f(this.u(P, 'uPc'), g[0], g[1], g[2]);
    gl.uniform1f(this.u(P, 'uEnv'), view.env ?? 1);
    gl.uniform3fv(this.u(P, 'uLc'), LC);
    gl.uniform3fv(this.u(P, 'uLu'), LU);
    gl.uniform3fv(this.u(P, 'uLv'), LV);
    gl.uniform3fv(this.u(P, 'uLe'), LE);
    gl.uniform1fv(
      this.u(P, 'uLp'),
      LP.map(x => x / ps)
    );
    if (view.pt) {
      const w = new THREE.Vector3(...view.pt.p),
        bb = new THREE.Box3().setFromObject(root),
        k = B.k;
      w.set((w.x - (bb.min.x + bb.max.x) / 2) * k, (w.y - bb.min.y) * k, (w.z - (bb.min.z + bb.max.z) / 2) * k);
      const c = hex(view.pt.c);
      gl.uniform4f(this.u(P, 'uPt'), w.x, w.y, w.z, 0.02);
      gl.uniform3f(this.u(P, 'uPe'), c[0] * view.pt.i, c[1] * view.pt.i, c[2] * view.pt.i);
    } else gl.uniform3f(this.u(P, 'uPe'), 0, 0, 0);
    gl.viewport(0, 0, S, S);
    gl.bindFramebuffer(gl.FRAMEBUFFER, gb.fb);
    gl.uniform1i(this.u(P, 'tMk'), ti);
    gl.activeTexture(gl.TEXTURE0 + ti);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.uniform1i(this.u(P, 'uMode'), 1);
    gl.uniform1i(this.u(P, 'uF'), 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.uniform1i(this.u(P, 'uMode'), 0);
    gl.bindTexture(gl.TEXTURE_2D, gb.tx[1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, acc.fb);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    const px = new Float32Array(4);
    for (let i = 0; i < spp; i++) {
      gl.uniform1i(this.u(P, 'uF'), i);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (i % 4 === 3) {
        gl.readBuffer(gl.COLOR_ATTACHMENT0);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px);
      }
    }
    gl.disable(gl.BLEND);
    const t2 = performance.now();
    // ---- malba
    const A = this.fb('a', S),
      SH = this.fb('sh', S),
      K = this.fb('k', S),
      T1 = this.fb('t1', S),
      T2 = this.fb('t2', S),
      L1 = this.fb('l1', S),
      L2 = this.fb('l2', S),
      F = this.fb('f', S),
      z = this.ss / 4;
    this.pass('BLUR', T2, { tI: acc.tx[1] }, { uD: [1, 0], uG: 3.2 * z });
    this.pass('BLUR', SH, { tI: T2.tx[0] }, { uD: [0, 1], uG: 3.2 * z });
    this.pass('TONE', A, { tC: acc.tx[0] }, { uN: spp, uX: view.ex ?? 1 });
    this.pass('TENS', T1, { tI: A.tx[0] });
    this.pass('BLUR', T2, { tI: T1.tx[0] }, { uD: [1, 0], uG: 5 * z });
    this.pass('BLUR', T1, { tI: T2.tx[0] }, { uD: [0, 1], uG: 5 * z });
    this.pass('KUW', K, { tI: A.tx[0], tS: T1.tx[0] }, { uR: (view.kw ?? 5.5) * z });
    this.pass('BLUR', L2, { tI: K.tx[0] }, { uD: [1, 0], uG: 16 * z });
    this.pass('BLUR', L1, { tI: L2.tx[0] }, { uD: [0, 1], uG: 16 * z });
    this.pass(
      'FIN',
      F,
      { tI: A.tx[0], tK: K.tx[0], tL: L1.tx[0], tS: T1.tx[0], tSh: SH.tx[0], tG: gb.tx[0], tGi: gb.tx[1] },
      {
        uPaint: view.paint ?? 0.78,
        uLoc: view.loc ?? 0.42,
        uEdge: view.edge ?? 0.62,
        uBr: view.br ?? 0.34,
        uShN: spp,
        uSat: view.sat ?? 1.0,
        uSeed: (B.n % 97) + 1
      }
    );
    const out = this.shot(F, this.cell, this.ss),
      bg = big ? this.shot(F, S, 1) : null;
    for (const t of Object.values(D)) gl.deleteTexture(t);
    gl.deleteTexture(arr);
    return { cell: out, big: bg, tris: B.n, ms: [t1 - t0, t2 - t1, performance.now() - t2].map(Math.round) };
  }
  shot(src: any, w: number, k: number) {
    const gl = this.gl,
      o = this.fb('out', w, 1, 'u8');
    this.pass('DOWN', o, { tI: src.tx[0] }, { uK: k, uO: [0, 0] });
    const d = new Uint8ClampedArray(w * w * 4),
      r = new Uint8ClampedArray(w * w * 4);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.readPixels(0, 0, w, w, gl.RGBA, gl.UNSIGNED_BYTE, d as any);
    for (let y = 0; y < w; y++) r.set(d.subarray((w - 1 - y) * w * 4, (w - y) * w * 4), y * w * 4);
    return new ImageData(r, w, w);
  }
}

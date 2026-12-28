// Pec na portréty: poprsí modelovaná matematicky (SDF) v shaderu, nasvícená ohněm nebo lampou, vlasy a kožešiny
// malované tahy, pak olejová vrstva (tahy štětce, Kuwahara), zrno a vinětace.
// Ve hře maluje fotku do pasu, v nástrojích celé obsazení (tools/kiln/portraits.html).
import { LIB } from './lib';
import { POST } from './post';
import type { Cast } from './odevy';
export function pec(S = 2) {
  const W = 384,
    H = 480,
    RW = W * S,
    RH = H * S,
    PX = 100; /* bodů na jednotku (10 cm) v hotovém obrázku */
  const cv = document.createElement('canvas');
  cv.width = RW;
  cv.height = RH;
  const gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false }) as WebGL2RenderingContext;
  if (!gl) return null;
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('OES_texture_float_linear');
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const VS = `#version 300 es\nvoid main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;
  const HEAD = `#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n#define RES vec2(${RW}.,${RH}.)\n#define S ${S}.\n#define PX ${PX}.\n`;
  type Tex = WebGLTexture;
  interface RT {
    f: WebGLFramebuffer;
    t: Tex[];
    w: number;
    h: number;
  }
  function rt(n: number, w = RW, h = RH, mip = false): RT {
    const f = gl.createFramebuffer()!,
      t: Tex[] = [];
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    for (let i = 0; i < n; i++) {
      const x = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, x);
      gl.texStorage2D(gl.TEXTURE_2D, mip ? 8 : 1, gl.RGBA16F, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0);
      t.push(x);
    }
    gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return { f, t, w, h };
  }
  interface Prog {
    p: WebGLProgram;
    vs: WebGLShader;
    fs: WebGLShader;
    src: string;
    name: string;
  }
  const cache = new Map<string, Prog>();
  function start(name: string, fs: string, vs = VS): Prog {
    const k = vs + fs,
      c = cache.get(k);
    if (c) return c;
    const mk = (t: number, s: string) => {
        const x = gl.createShader(t)!;
        gl.shaderSource(x, s);
        gl.compileShader(x);
        return x;
      },
      p = gl.createProgram()!,
      a = mk(gl.VERTEX_SHADER, vs),
      b = mk(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, a);
    gl.attachShader(p, b);
    gl.linkProgram(p);
    const r = { p, vs: a, fs: b, src: fs, name };
    cache.set(k, r);
    return r;
  }
  function use(g: Prog, u: Record<string, any>) {
    if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) {
      const l = (gl.getShaderInfoLog(g.fs) || '') + (gl.getShaderInfoLog(g.vs) || '') + gl.getProgramInfoLog(g.p),
        n = +(l.match(/ERROR: \d+:(\d+)/)?.[1] || 0),
        L = g.src.split('\n');
      throw new Error(
        'SHADER ' +
          g.name +
          '\n' +
          l.slice(0, 900) +
          '\n' +
          L.slice(Math.max(0, n - 2), n + 1)
            .map((x, i) => n - 1 + i + ': ' + x.slice(0, 400))
            .join('\n')
      );
    }
    gl.useProgram(g.p);
    let unit = 0;
    for (const k in u) {
      const l = gl.getUniformLocation(g.p, k),
        v = u[k];
      if (l === null) continue;
      if (v instanceof WebGLTexture) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, v);
        gl.uniform1i(l, unit++);
      } else if (typeof v === 'number') gl.uniform1f(l, v);
      else if (v.length == 2) gl.uniform2fv(l, v);
      else if (v.length == 3) gl.uniform3fv(l, v);
      else gl.uniform4fv(l, v);
    }
  }
  function pass(g: Prog, u: Record<string, any>, to: RT | null) {
    for (const _ of poKusech(g, u, to, 1));
  }
  /** Kreslí po dlaždicích; mezi nimi se dá počkat, ať hra vedle běží dál. */
  function* poKusech(g: Prog, u: Record<string, any>, to: RT | null, tiles: number, cekat = true): Generator<void> {
    use(g, u);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null);
    const w = to ? to.w : cv.width,
      h = to ? to.h : cv.height;
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    if (tiles === 1) {
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return;
    }
    gl.enable(gl.SCISSOR_TEST);
    const px = new Float32Array(4);
    for (let j = 0; j < tiles; j++)
      for (let i = 0; i < tiles; i++) {
        if (i || j) yield;
        gl.scissor(Math.floor((i * w) / tiles), Math.floor((j * h) / tiles), Math.ceil(w / tiles) + 1, Math.ceil(h / tiles) + 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.flush();
        if (cekat && i == tiles - 1) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px);
      }
    gl.disable(gl.SCISSOR_TEST);
  }
  const G = rt(2),
    L = rt(3),
    A = rt(1, RW, RH, true),
    B = rt(1, RW, RH, true),
    C = rt(1, RW, RH, true),
    D = rt(1);
  const f = (x: number) => {
      const s = String(+x.toFixed(5));
      return /[.e]/.test(s) ? s : s + '.';
    },
    v3 = (a: number[]) => `vec3(${a.map(f).join(',')})`;
  /** Otočení y (stočení), x (předklon), z (náklon) jako mat3 pro GLSL, inverzní: svět → místní prostor. */
  function rot([y, x, z]: number[]) {
    const c = Math.cos,
      s = Math.sin,
      m = (a: number[][], b: number[][]) => a.map(r => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j])),
      Y = [
        [c(y), 0, s(y)],
        [0, 1, 0],
        [-s(y), 0, c(y)]
      ],
      X = [
        [1, 0, 0],
        [0, c(x), -s(x)],
        [0, s(x), c(x)]
      ],
      Z = [
        [c(z), -s(z), 0],
        [s(z), c(z), 0],
        [0, 0, 1]
      ],
      R = m(m(Y, X), Z);
    return `mat3(${R.flat().map(f).join(',')})`;
  } // GLSL je po sloupcích, takže R zapsané po řádcích = transpozice = inverze
  const MIRY = {
    FW: 1,
    JW: 1,
    CK: 0,
    AGE: 0.3,
    NL: 1,
    NW: 1,
    NB: 0,
    BR: 1,
    EO: 1,
    LF: 1,
    MC: 0,
    CH: 1,
    FAT: 0,
    GX: 0,
    GY: 0,
    BT: 0,
    MW: 1,
    SL: 0,
    EPI: 0
  };
  /** Hodnoty pro shader: míry obličeje a barvy. */
  const hodnoty = (c: Cast): Record<string, any> => ({ ...MIRY, ...c.face, ...c.uni });
  function sources(c: Cast) {
    const def = Object.entries(hodnoty(c))
      .map(([k, v]) => `uniform ${typeof v === 'number' ? 'float' : 'vec' + v.length} ${k};`)
      .join('\n');
    const com =
      HEAD +
      def +
      `\nconst mat3 RH=${rot(c.head)},RB=${rot(c.body)}; const vec3 KEY=${v3(c.key ?? [-5.4, 2.3, 2.7])},KEYC=${v3(c.keyc ?? [1, 0.66, 0.38])},RIMD=normalize(${v3(c.rim ?? [3.2, 1.3, -2.4])}),RIMC=${v3(c.rimc ?? [0.3, 0.52, 0.95])},FILL=${v3(c.fill ?? [0.024, 0.032, 0.046])};\n` +
      LIB.common +
      LIB.head +
      LIB.wear +
      `\n${c.defs ?? ''}\nvec2 map(vec3 w){ gId=0.; vec3 p=RH*(w-NECK)+NECK, b=RB*(w-vec3(0.,0.,-.35))+vec3(0.,0.,-.35); vec2 r=vec2(1e3,0.);\n${c.map}\n return r; }\n`;
    return {
      march: com + LIB.march,
      light: com + LIB.material + `void matl(int id,vec3 w,vec3 p,vec3 b,vec3 n,inout Mt m){\n${c.mat}\n}\n` + LIB.light
    };
  }
  const P0 = Object.fromEntries(
    Object.entries(POST).map(([k, s]) => [k, start(k, HEAD + (Array.isArray(s) ? s[1] : s), Array.isArray(s) ? HEAD + s[0] : VS)])
  );
  const mips = (r: RT) => {
    gl.bindTexture(gl.TEXTURE_2D, r.t[0]);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  let seed = 1;
  function strokes(g: Prog, u: Record<string, any>, to: RT, n: number) {
    use(g, u);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.f);
    gl.viewport(0, 0, to.w, to.h);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 14, n);
    gl.disable(gl.BLEND);
  }
  /** mode: 0 hotový obraz, 1 jen nasvícená plastika bez malby, 2 hliněný model. */
  function render(c: Cast, sd = 1, o: { mode?: number } = {}) {
    const T = performance.now();
    for (const _ of kroky(c, sd, o, 5, true));
    gl.finish();
    return Math.round(performance.now() - T);
  }
  /** Totéž vedle běžící hry: každý kousek zvlášť, další až když je předchozí hotový. Vrátí false, když už fotka není potřeba. */
  async function klidne(c: Cast, sd: number, plati: () => boolean): Promise<boolean> {
    const snimek = () => new Promise<void>(r => (document.hidden ? setTimeout(r, 30) : requestAnimationFrame(() => r())));
    for (const _ of kroky(c, sd, {}, 8, false)) {
      const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      for (let i = 0; i < 120; i++) {
        await snimek();
        if (!plati()) return false;
        if (!f || gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED) break;
      }
      if (f) gl.deleteSync(f);
    }
    return true;
  }
  function* kroky(c: Cast, sd: number, o: { mode?: number }, tiles: number, cekat: boolean): Generator<void> {
    const s = sources(c),
      h = hodnoty(c);
    seed = sd;
    const m = o.mode ?? 0,
      clay = m == 2 ? 1 : 0;
    yield* poKusech(start('march', s.march), h, G, tiles, cekat);
    yield;
    yield* poKusech(start('light', s.light), { ...h, g0: G.t[0], g1: G.t[1], uClay: clay }, L, tiles, cekat);
    yield;
    const bg = {
      uSeed: seed,
      uCold: c.cold ?? [0.095, 0.135, 0.165],
      uWarm: c.warm ?? [0.28, 0.115, 0.048],
      uSide: c.side ?? 1,
      uKind: c.bg ?? 0,
      uFire: c.fire ?? 1
    };
    pass(P0.back, bg, D);
    pass(P0.comp, { bgT: D.t[0], c0: L.t[0], c1: L.t[1], uClay: clay }, A);
    if (m < 2 && c.hair !== 0) strokes(P0.hair, { c0: L.t[0], c1: L.t[1], c2: L.t[2], g0: G.t[0], uSeed: seed, uN: 1 }, A, 260000);
    yield;
    const vz = { uBreath: c.breath ?? [0, 0, 0], uSnow: c.snow ?? 1, KEYC: c.keyc ?? [1, 0.66, 0.38] };
    pass(P0.air, { src: A.t[0], g0: G.t[0], ...bg, ...vz, uPart: m ? 0 : 1 }, B);
    mips(B);
    let out = B;
    if (m == 0) {
      pass(P0.flow, { src: B.t[0], c1: L.t[1], g0: G.t[0], uSeed: seed }, D);
      pass(P0.copy, { src: B.t[0], uK: 1 }, C);
      yield;
      for (const [n, len, wid, lod, thr] of [
        [3800, 46, 11, 3.2, 0],
        [14000, 24, 5.5, 2.0, 0.01],
        [42000, 13, 2.7, 0.8, 0.022]
      ])
        strokes(P0.stroke, { src: B.t[0], flowT: D.t[0], g0: G.t[0], c1: L.t[1], uL: [len, wid], uLod: lod, uThr: thr, uSeed: seed + len }, C, n);
      yield;
      pass(P0.kuwa, { src: C.t[0], ref: B.t[0], flowT: D.t[0], c1: L.t[1] }, A);
      pass(P0.air, { src: A.t[0], g0: G.t[0], ...bg, ...vz, uPart: 2 }, B);
      out = B;
    }
    gl.canvas.width = W;
    gl.canvas.height = H;
    pass(P0.fin, { src: out.t[0], uSeed: seed, uRaw: m ? 1 : 0, uExp: c.exp ?? 1 }, null);
  }
  /** Začne překládat shadery obličeje na pozadí. */
  const chystej = (c: Cast) => {
    const s = sources(c);
    return [start('march', s.march), start('light', s.light)];
  };
  /** Jsou shadery přeložené? Bez rozšíření se neví, tak se rovnou kreslí. */
  const hotovo = (c: Cast) => !par || chystej(c).every(g => gl.getProgramParameter(g.p, par.COMPLETION_STATUS_KHR));
  return { cv, W, H, render, klidne, chystej, hotovo, konec: () => gl.getExtension('WEBGL_lose_context')?.loseContext() };
}
export type Pec = NonNullable<ReturnType<typeof pec>>;

// Stopy ve sněhu. Každý krok se otiskne do jedné velké textury města, zem podle ní sníh promáčkne.
// Čerstvý sníh stopy pomalu zavane, ve vánici rychle.
import * as THREE from 'three';

const MAX = 96;

/** Otisk a závoj sněhu jsou pro všechna města stejné: překládají se jen jednou za hru. */
const SHAPE = new THREE.ShaderMaterial({
  transparent: true,
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide,
  forceSinglePass: true,
  blending: THREE.CustomBlending,
  blendEquation: THREE.MaxEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  vertexShader: `varying vec2 u; varying float ty; void main(){ u=position.xy; ty=instanceMatrix[2][2]; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
  // podrážka: špička, zúžení a pata
  fragmentShader: `varying vec2 u; varying float ty; void main(){ if(ty>1.5){ gl_FragColor=vec4(smoothstep(.5,.24,abs(u.x))*smoothstep(.5,.34,abs(u.y))*(ty-1.)); return; } float w=mix(.30,.44,smoothstep(-.1,.25,u.y))-.07*smoothstep(.1,-.12,abs(u.y+.08)); float d=length(vec2(u.x/w,max(abs(u.y)-.16,0.)/.34)); gl_FragColor=vec4(smoothstep(1.,.55,d)); }`
});
const VEIL = new THREE.ShaderMaterial({
  transparent: true,
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide,
  forceSinglePass: true,
  blending: THREE.CustomBlending,
  blendEquation: THREE.ReverseSubtractEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  vertexShader: `void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
  fragmentShader: `void main(){ gl_FragColor=vec4(1./255.); }`
});
export class Stopy {
  rt: THREE.WebGLRenderTarget;
  private scene = new THREE.Scene();
  private cam: THREE.OrthographicCamera;
  private im: THREE.InstancedMesh;
  private veil: THREE.Mesh;
  private wait: number[][] = [];
  private last = new Map<object, { x: number; z: number; l: number }>();
  private snow = 0;

  constructor(
    public w: number,
    public h: number,
    ppm: number
  ) {
    this.rt = new THREE.WebGLRenderTarget(Math.round(w * ppm), Math.round(h * ppm), {
      depthBuffer: false,
      format: THREE.RedFormat,
      type: THREE.UnsignedByteType,
      generateMipmaps: false
    });
    this.cam = new THREE.OrthographicCamera(0, w, h, 0, -1, 1);
    this.im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), SHAPE, MAX);
    this.im.frustumCulled = false;
    this.veil = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(w / 2, h / 2, 0), VEIL);
    this.scene.add(this.im, this.veil);
  }

  /** Otisk na místě x, z ve směru a; size = délka v metrech. */
  stamp(x: number, z: number, a: number, size = 0.34, wide = 0.24, ty = 1) {
    if (this.wait.length < 6000) this.wait.push([x, z, a, size, wide, ty]);
  }
  /** Vyjetá kolej z bodu do bodu; k 0–1 = jak hluboká. */
  rut(x0: number, z0: number, x1: number, z1: number, k = 0.8, wide = 0.62) {
    const L = Math.hypot(x1 - x0, z1 - z0),
      a = Math.atan2(x1 - x0, z1 - z0),
      n = Math.ceil(L / 1.5);
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        w = Math.sin(i * 0.37 + x0 + z0) * 0.16;
      this.stamp(
        x0 + (x1 - x0) * t + Math.cos(a) * w,
        z0 + (z1 - z0) * t - Math.sin(a) * w,
        a,
        3.4,
        wide,
        1 + k * (0.72 + 0.28 * Math.sin(i * 0.9 + z0))
      );
    }
  }

  /** Postava se pohnula: po každém kroku přidá otisk, střídá levou a pravou. */
  walk(id: object, x: number, z: number, kind: 'clovek' | 'zvire' = 'clovek', k = 1) {
    const q = this.last.get(id);
    if (!q) {
      this.last.set(id, { x, z, l: 1 });
      return;
    }
    const dx = x - q.x,
      dz = z - q.z,
      d = Math.hypot(dx, dz),
      step = kind === 'clovek' ? 0.56 * k : 0.34;
    if (d > 3) {
      q.x = x;
      q.z = z;
      return;
    }
    if (d < step) return;
    // delší skok (třeba starý šlápanec po dlaždicích) se rozdělí na jednotlivé kroky
    if (d > step * 1.8) {
      const n = Math.floor(d / step),
        ox = q.x,
        oz = q.z;
      for (let i = 1; i <= n; i++) this.walk(id, ox + (dx / d) * step * 1.001 * i, oz + (dz / d) * step * 1.001 * i, kind, k);
      return;
    }
    const a = Math.atan2(dx, dz),
      s = q.l,
      o = kind === 'clovek' ? 0.115 * k : 0.075;
    this.stamp(
      q.x + dx * 0.5 + Math.cos(a) * o * s,
      q.z + dz * 0.5 - Math.sin(a) * o * s,
      a + s * 0.12,
      kind === 'clovek' ? 0.36 * k : 0.15,
      kind === 'clovek' ? 0.27 * k : 0.15
    );
    q.x = x;
    q.z = z;
    q.l = -s;
  }

  /** Dokreslí nové otisky; storm 0–1 určuje, jak rychle je zavane. */
  flush(r: THREE.WebGLRenderer, dt: number, storm: number) {
    this.snow += dt * (0.055 + storm * 2.2);
    const fade = this.snow >= 1;
    if (fade) this.snow = 0;
    if (!this.wait.length && !fade) return;
    const M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      Z = new THREE.Vector3(0, 0, 1),
      P = new THREE.Vector3(),
      S = new THREE.Vector3();
    const now = this.wait.splice(0, MAX);
    now.forEach(([x, z, a, l, w, ty], i) => this.im.setMatrixAt(i, M.compose(P.set(x, z, 0), Q.setFromAxisAngle(Z, -a), S.set(w, l, ty))));
    this.im.count = now.length;
    this.im.visible = now.length > 0;
    this.im.instanceMatrix.needsUpdate = true;
    this.veil.visible = fade;
    const old = r.getRenderTarget(),
      ac = r.autoClear,
      sh = r.shadowMap.autoUpdate;
    r.autoClear = false;
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rt);
    r.render(this.scene, this.cam);
    r.setRenderTarget(old);
    r.autoClear = ac;
    r.shadowMap.autoUpdate = sh;
  }
  /** Poprvé se kreslí do tmy: otisk mimo mapu, ať první krok ve sněhu hru nezastaví. */
  zahrej(r: THREE.WebGLRenderer) {
    const s = this.snow,
      v = this.veil;
    // i závoj, co stopy zavane: ale vedle, ať z nich nic neubere
    v.position.x = 1e4;
    v.frustumCulled = false;
    this.snow = 1;
    this.wait.unshift([-9, -9, 0, 0.1, 0.1, 1]);
    this.flush(r, 0, 0);
    v.position.x = 0;
    v.updateMatrixWorld();
    this.snow = s;
  }
  clear(r: THREE.WebGLRenderer) {
    const o = r.getRenderTarget();
    r.setRenderTarget(this.rt);
    r.setClearColor(0, 0);
    r.clear();
    r.setRenderTarget(o);
    this.last.clear();
  }
  dispose() {
    this.rt.dispose();
    this.im.dispose();
    this.im.geometry.dispose();
    this.veil.geometry.dispose();
  }
}

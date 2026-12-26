// Drobný život ve vzduchu: pára od úst, kouř a jiskry nad ohněm, sníh, prach a voda pod nohama, listí ve větru.
// Jeden objekt a jeden draw call; počítá se na procesoru, naráz jich je nejvýš 420.
import * as THREE from 'three';
import type { Engine } from './engine';
import { FL, FOG_LAMPS } from './volum';

export type Cast = 'dech' | 'kour' | 'jiskra' | 'snih' | 'prach' | 'voda' | 'para' | 'krev' | 'zrno' | 'dym' | 'list';
interface C {
  k: Cast;
  x: number;
  y: number;
  z: number;
  a: number;
  b: number;
  c: number;
  t: number;
  d: number;
  s: number;
  r: number;
}
/** barva, krytí, velikost na začátku a na konci, tíha, odpor vzduchu, kolik svítí samo */
const D: Record<Cast, [THREE.Color, number, number, number, number, number, number]> = {
  dech: [new THREE.Color(0.8, 0.86, 0.92), 0.34, 0.12, 0.52, -0.16, 1.7, 0],
  para: [new THREE.Color(0.78, 0.82, 0.86), 0.26, 0.35, 1.5, -0.5, 0.7, 0],
  kour: [new THREE.Color(0.075, 0.074, 0.076), 0.42, 0.3, 1.55, -0.75, 0.5, 0],
  jiskra: [new THREE.Color(1, 0.56, 0.18), 1, 0.075, 0.03, -0.6, 0.9, 1],
  snih: [new THREE.Color(0.78, 0.84, 0.9), 0.6, 0.12, 0.34, 1.6, 2.4, 0],
  prach: [new THREE.Color(0.62, 0.52, 0.38), 0.34, 0.2, 0.75, -0.06, 2.2, 0],
  voda: [new THREE.Color(0.55, 0.64, 0.7), 0.6, 0.07, 0.05, 6.5, 0.4, 0],
  krev: [new THREE.Color(0.3, 0.025, 0.018), 1, 0.11, 0.07, 6.2, 0.5, 0],
  // televizní zrnění z obyvatel, kteří nejsou tak docela lidé
  zrno: [new THREE.Color(0.55, 0.78, 1), 0.9, 0.05, 0.04, 0.4, 2.4, 1],
  // listí na podzim
  list: [new THREE.Color(0.5, 0.24, 0.05), 0.95, 0.1, 0.09, 0.62, 0.9, 0],
  // prachový dým z hlavně
  dym: [new THREE.Color(0.5, 0.5, 0.49), 0.6, 0.16, 1.1, -0.3, 1.9, 0]
};
const N = 420;
export class Castice {
  private L: C[] = [];
  /** Kde stojí hráč (střed těla); w = 1, když se před ním má kouř rozestoupit. */ hrac = new THREE.Vector4(0, 0, 0, 0);
  private g = new THREE.BufferGeometry();
  private pts: THREE.Points;
  private P: Float32Array;
  private A: Float32Array;
  private S: Float32Array;
  /** max = kolik jich smí být naráz; start rakety chce víc než ulice */
  constructor(
    private e: Engine,
    private max = N,
    /** velké obláčky zblízka: každý je jinak natočený a má vlastní kudrliny */ kudrny = false
  ) {
    this.P = new Float32Array(max * 3);
    this.A = new Float32Array(max * 4);
    this.S = new Float32Array(max * 3);
    const at = (a: Float32Array, n: number) => new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage);
    this.g.setAttribute('position', at(this.P, 3));
    this.g.setAttribute('c4', at(this.A, 4));
    this.g.setAttribute('sz', at(this.S, 3));
    this.pts = new THREE.Points(
      this.g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          pp: { value: 30 },
          me: { value: new THREE.Vector4(0, 0, 0, 0) },
          amb: { value: new THREE.Color() },
          lP: FL.pos,
          lC: FL.col,
          lD: FL.dir
        },
        defines: { NL: FOG_LAMPS, ...(kudrny ? { KUDRNY: 1 } : {}) },
        vertexShader: `uniform vec4 lP[NL]; uniform vec3 lC[NL]; uniform float lD[NL]; uniform float pp; uniform vec4 me; uniform vec3 amb; attribute vec4 c4; attribute vec3 sz; varying vec4 K; varying vec2 Q;
        void main(){ vec3 G=vec3(0.); for(int i=0;i<NL;i++){ vec3 d=position-lP[i].xyz; float r=length(d),k=max(0.,1.-r/lP[i].w); G+=lC[i]*k*k/(1.+r*r*.55)*mix(1.,smoothstep(-.1,.6,-d.y/max(r,.01)),lD[i]); }
          vec3 o=(viewMatrix*vec4(position-me.xyz,0.)).xyz; float pr=me.w*(1.-sz.y)*step(0.,o.z)*(1.-smoothstep(.45,1.1+sz.x*.8,length(o.xy)));
          K=vec4(mix(c4.rgb*(amb+min(G*.26,vec3(2.2))),c4.rgb*3.4,sz.y),c4.a*(1.-.86*pr)); Q=vec2(sz.z,sz.y); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); gl_PointSize=max(1.6,sz.x*pp); }`,
        fragmentShader: `varying vec4 K; varying vec2 Q;
        #ifdef KUDRNY
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec2 p=gl_PointCoord-.5; float a=Q.x*6.283,d=length(p); vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p*5.+Q.x*41.; float n=vn(q)*.52+vn(q*2.1)*.3+vn(q*4.3)*.18;
          float k=smoothstep(.5,.1,d+(n-.5)*.34*(1.-Q.y)); gl_FragColor=vec4(K.rgb*mix(1.,.72+n*.5-p.y*.34,1.-Q.y),k*K.a*(.75+.25*n)); }
        #else
        void main(){ vec2 p=gl_PointCoord-.5; float d=length(p),n=(sin(p.x*17.+Q.x*9.)*sin(p.y*15.+Q.x*5.)*.07+sin(p.x*31.-Q.x*7.)*sin(p.y*27.+Q.x*3.)*.035)*(1.-Q.y); float k=smoothstep(.5,.06,d+n); gl_FragColor=vec4(K.rgb,k*K.a); }
        #endif`
      })
    );
    this.pts.frustumCulled = false;
    this.pts.renderOrder = 45;
    e.scene.add(this.pts);
  }
  /** Přidá částici; rozptyl v m, rychlost v m/s. */
  dej(
    k: Cast,
    x: number,
    y: number,
    z: number,
    o: { n?: number; roz?: number; v?: [number, number, number]; rv?: number; d?: number; s?: number } = {}
  ) {
    const n = o.n || 1,
      R = () => Math.random() - 0.5;
    for (let i = 0; i < n && this.L.length < this.max; i++) {
      const v = o.v || [0, 0, 0],
        q = o.rv ?? 0.2,
        r = o.roz ?? 0.1;
      this.L.push({
        k,
        x: x + R() * r * 2,
        y: y + R() * r,
        z: z + R() * r * 2,
        a: v[0] + R() * q * 2,
        b: v[1] + Math.random() * q,
        c: v[2] + R() * q * 2,
        t: 0,
        d: (o.d || 1) * (0.75 + Math.random() * 0.5),
        s: (o.s || 1) * (0.8 + Math.random() * 0.4),
        r: Math.random()
      });
    }
  }
  dispose() {
    this.pts.removeFromParent();
    this.g.dispose();
  }
  tick(dt: number) {
    const L = this.L,
      e = this.e,
      vx = 0.35 + e.wind * 5,
      vz = 0.12 + e.wind * 1.8,
      m = e.mood;
    let n = 0;
    for (const c of L) {
      c.t += dt;
      if (c.t >= c.d) continue;
      const [q, al, s0, s1, tiha, odpor, sv] = D[c.k],
        k = c.t / c.d,
        o = Math.exp(-dt * odpor),
        lehke = tiha < 0;
      c.b -= tiha * dt;
      c.a = c.a * o + (lehke ? vx * dt * 0.9 : 0);
      c.b *= o;
      c.c = c.c * o + (lehke ? vz * dt * 0.9 : 0);
      c.x += c.a * dt;
      c.y += c.b * dt;
      c.z += c.c * dt;
      if (c.y < 0.02 && !lehke) c.t = c.d;
      L[n] = c;
      this.P.set([c.x, c.y, c.z], n * 3);
      this.A.set([q.r, q.g, q.b, al * Math.min(1, k * 7) * (1 - k) * (sv ? 0.6 + 0.4 * Math.sin(c.t * 40 + c.r * 9) : 1)], n * 4);
      this.S.set([(s0 + (s1 - s0) * Math.sqrt(k)) * c.s, sv, c.r], n * 3);
      n++;
    }
    L.length = n;
    this.pts.visible = n > 0;
    if (!n) return;
    this.g.setDrawRange(0, n);
    for (const k of ['position', 'c4', 'sz']) this.g.getAttribute(k).needsUpdate = true;
    const u = (this.pts.material as THREE.ShaderMaterial).uniforms;
    u.pp.value = e.ppm * e.dpr;
    // hráč musí být vidět i v kouři: co je před ním, zřídne
    u.me.value.copy(this.hrac);
    // okolní světlo: obloha a slunce dohromady, aby kouř ve tmě nesvítil
    u.amb.value.setHex(m.sky, THREE.LinearSRGBColorSpace).multiplyScalar(m.hemI * 0.34);
    const s = new THREE.Color().setHex(m.sun, THREE.LinearSRGBColorSpace).multiplyScalar(m.sunI * 0.13);
    u.amb.value.add(s);
  }
}

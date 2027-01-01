// Živý kouř z komínů: jeden draw call pro celé město. Stoupá, trhá se na chomáče a táhne po větru.
import * as THREE from 'three';
import type { Engine } from './engine';
import { SMK, WU } from './materials';
/** ústí komína ve světě, dům a jeho vchod, síla; `stale` = kouří se z něj, kdykoliv v domě někdo topí */
export interface Komin {
  x: number;
  y: number;
  z: number;
  dum: number;
  sec: number;
  k: number;
  stale: boolean;
}
/** číslo domu pro chladicí věž: jde z ní bílá pára, a pořád */
export const PARA = -9;
/** číslo domu pro vagon, ve kterém se bydlí: topí se v něm, dokud v něm někdo spí */
export const VAGON = 9999;
const VS = `attribute vec4 aP; attribute vec3 aS; uniform float uDum; uniform vec3 uViewDir; varying vec2 U; varying float S,K,B; varying vec3 W;
void main(){ B=step(aS.y,-5.); K=aS.z*(abs(aS.y-uDum)<.5?0.:1.); S=aS.x; U=position.xy; vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  float k=aP.w*mix(.55,1.,K); W=aP.xyz+R*(U.x+.72)*3.1*k+vec3(0.,U.y*6.6*k,0.)+uViewDir*.35; gl_Position=K<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(W,1.); }`;
const FS = `uniform sampler2D uNoise,uMask; uniform vec4 uMaskInfo; uniform vec3 uFogCol,uAmb,uP,uViewDir; ${SMK} uniform float uTime,uVitr,uRano; varying vec2 U; varying float S,K,B; varying vec3 W;
void main(){ float y=U.y,t=uTime*(.75+uVitr*.9)+S*9.;
  float ax=-.72+(.95*(1.-.85*uRano)+.5*uVitr)*pow(y,1.55)+(texture2D(uNoise,vec2(S*.37+.1,y*.22-t*.020)).r-.5)*.8*y, hw=mix(.075+.40*pow(y,.85),.30+.30*y,B), d=(U.x-ax)/hw;
  float n1=texture2D(uNoise,vec2(d*.05+S*.31,y*.36-t*.036)).r, n2=texture2D(uNoise,vec2(d*.11-S*.17,y*.80-t*.080)).r, n3=texture2D(uNoise,vec2(d*.23+S*.53,y*1.9-t*.17)).r;
  /* chomáče: kulaté boule místo rovného pruhu */
  float b2=1.-abs(2.*n2-1.), b3=1.-abs(2.*n3-1.), n=n1*.40+b2*.38+b3*.22, h=1.02-abs(d)+(n1-.5)*1.5*y+(b2-.62)*(.35+1.1*y)+(b3-.62)*(.2+.6*y), a=smoothstep(.0,.42,h);
  a*=smoothstep(-.004,.03,y+(b3-.5)*.02)*(1.-smoothstep(.46,1.,y+(n1-.5)*.6))*(.96-.30*y*(1.-uRano))*K;
  /* spodek je tmavý od sazí, nahoru se ředí; z boku na chomáče svítí slunce */
  vec3 c=mix(vec3(.040,.040,.043),vec3(.29,.305,.325),smoothstep(0.,.8,y+(n-.6)*.6))*(.18+1.35*n)*(1.+.6*smoothstep(-.2,.9,-d+(b2-.6)*1.6))*uAmb;
  c=mix(c,vec3(.30,.315,.33)*(.55+.75*n)*(1.+.5*smoothstep(-.3,.9,-d+(b2-.6)*1.4))*uAmb,B); a*=mix(1.,.8,B); vec4 mk=texture2D(uMask,(W.xz-uMaskInfo.xy)*uMaskInfo.zw); float vis=max(mk.r,mk.g*.5); c=mix(uFogCol+c*.3,c,vis); a*=mix(.55,1.,vis);
  /* před hráčem se rozestoupí */ vec3 q=W-uP,k=smK(uP); float s=dot(q,k); if(s>0.) a*=smoothstep(.7,1.7,length(q-k*s));
  if(a<.004) discard; gl_FragColor=vec4(c,a); }`;
export class Kour {
  mesh: THREE.Mesh;
  /** úvodní obrazovka je tmavší než hra a kouř by se na ní ztratil */ jas = 1;
  /** 0–1: za svítání vzduch stojí a kouř jde rovně vzhůru */ rano = 0;
  private cil: Float32Array;
  private S: THREE.InstancedBufferAttribute;
  private t = 0;
  constructor(
    private e: Engine,
    private L: Komin[]
  ) {
    const g = new THREE.InstancedBufferGeometry(),
      n = L.length;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap(q => [q.x, q.y, q.z, q.k])), 4));
    this.S = new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((q, i) => [((q.x * 7.13 + q.z * 3.71 + i) % 11) / 11, q.dum, 0])), 3);
    this.S.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aS', this.S);
    g.instanceCount = n;
    this.cil = new Float32Array(n);
    const { uNoise, uMask, uMaskInfo, uFogCol, uP, uViewDir, uKam, uTime } = WU;
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uNoise,
        uMask,
        uMaskInfo,
        uFogCol,
        uP,
        uViewDir,
        uKam,
        uTime,
        uDum: { value: -1 },
        uVitr: { value: 0 },
        uRano: { value: 0 },
        uAmb: { value: new THREE.Color(1, 1, 1) }
      },
      vertexShader: VS,
      fragmentShader: FS
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 44;
    const s = new THREE.Color();
    this.mesh.onBeforeRender = () => {
      const q = this.e.mood,
        dt = Math.min(0.1, uTime.value - this.t);
      this.t = uTime.value;
      m.uniforms.uVitr.value = this.e.wind * (1 - this.rano * 0.8);
      m.uniforms.uRano.value = this.rano;
      // okolní světlo: obloha a slunce, aby kouř ve tmě nesvítil
      m.uniforms.uAmb.value.setHex(q.sky, THREE.LinearSRGBColorSpace).multiplyScalar(q.hemI * 0.34);
      const a = m.uniforms.uAmb.value as THREE.Color;
      a.add(s.setHex(q.sun, THREE.LinearSRGBColorSpace).multiplyScalar(q.sunI * 0.13));
      a.multiplyScalar(this.jas * (1 + this.rano * 0.45));
      if (dt > 0) this.nabeh(dt);
    };
  }
  /** Kde se topí: dům, vchod a jak moc (1 = jen v kamínkách, 2 = naplno i ve velkém komíně). `hned`: bez náběhu, třeba po načtení. */
  topi(kde: Iterable<[number, number, number]>, hned = false) {
    this.L.forEach((q, i) => (this.cil[i] = q.dum === PARA || q.dum === VAGON ? 1 : 0));
    for (const [d, sec, on] of kde) {
      const I = this.L.map((q, i) => ({ q, i })).filter(({ q }) => q.dum === d && (on > 1 || q.k < 1.35)),
        blizko = Math.min(...I.map(({ q }) => Math.abs(q.sec - sec))),
        // kouří komín nad tím vchodem; když tam žádný není, ten nejbližší
        M = I.filter(({ q }) => Math.abs(q.sec - sec) === blizko),
        st = M.filter(({ q }) => q.stale);
      for (const { i } of st.length ? st : M.slice(0, 1)) this.cil[i] = 1;
    }
    if (hned) this.nabeh(99);
  }
  private nabeh(dt: number) {
    const A = this.S.array as Float32Array;
    let z = false;
    for (let i = 0; i < this.cil.length; i++) {
      const a = A[i * 3 + 2],
        b = this.cil[i];
      if (a === b) continue;
      const d = dt * 0.4;
      A[i * 3 + 2] = a < b ? Math.min(b, a + d) : Math.max(b, a - d);
      z = true;
    }
    if (z) this.S.needsUpdate = true;
  }
  /** Dům, do kterého se hráč dívá, je rozříznutý a jeho komín není vidět. */
  rez(dum: number | null) {
    (this.mesh.material as THREE.ShaderMaterial).uniforms.uDum.value = dum ?? -1;
  }
}

// Světlo v mlze: sloupce pod lampami, kužel baterky a přízemní opar.
// Počítá se v poloviční velikosti z hloubky obrazu, takže domy i postavy světlo opravdu zastíní.
import * as THREE from 'three';
import { WU } from './materials';

/** Kolik lamp umí mlha a vločky prosvítit najednou. */
export const FOG_LAMPS = 9;
/** Kolik baterek a světlometů umí při pohledu z očí. */
export const KUZELU = 3;

/** Světla sdílená mlhou a vločkami. pos.w = dosah, dir = 1 svítí dolů, 0 do všech stran. */
export const FL = {
  pos: { value: Array.from({ length: FOG_LAMPS }, () => new THREE.Vector4(0, -999, 0, 1)) },
  col: { value: Array.from({ length: FOG_LAMPS }, () => new THREE.Vector3()) },
  dir: { value: new Float32Array(FOG_LAMPS) }
};

const VERT = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;

const FOG = `precision highp float;
varying vec2 v;
uniform sampler2D tD, uNoise;
uniform vec3 cO, cR, cU, cD, fogCol, tP, tN, tC, eye;
uniform vec2 rng, tA, drift;
uniform vec4 lP[NL], uRez;
uniform vec3 lC[NL];
uniform float lD[NL];
uniform float dens, vol, floorY, tR, tS, seed, per;
uniform vec2 nf;
uniform vec3 kP[NK], kN[NK], kC[NK], kA[NK];

float mist(vec3 p){
  vec2 q=p.xz*.021+drift*.010, r=p.xz*.067-drift*.017+p.y*.03;
  return texture2D(uNoise,q).r*.62+texture2D(uNoise,r).r*.38;
}
void main(){
  float z0=texture2D(tD,v).r, tE; vec3 O, dd; if(per>.5){ dd=normalize(cD+cR*(v.x-.5)+cU*(v.y-.5)); O=cO; tE=nf.x*nf.y/(nf.y-z0*(nf.y-nf.x))/dot(dd,cD); } else { dd=cD; O=cO+cR*(v.x-.5)+cU*(v.y-.5); tE=rng.x+z0*rng.y; }
  vec3 P=O+dd*tE;
  float n=smoothstep(.28,.72,mist(per>1.5?O+dd*min(tE,26.):P));

  // přízemní opar: kolik ho paprsek protne, než narazí na povrch
  float len; if(per>1.5){ float top=floorY+2.4,a_=0.,b_=min(tE,90.); if(abs(dd.y)>1e-4){ float th=(top-O.y)/dd.y; if(dd.y>0.) b_=min(b_,max(th,0.)); else a_=max(0.,th); } else if(O.y>top) b_=0.; len=max(0.,b_-a_)*.42; } else len=max(0.,2.4-max(P.y-floorY,0.))/max(.2,-dd.y);
  float f=(1.-exp(-len*dens*(.10+1.8*n)))*(.22+.78*smoothstep(5.,24.,length(P.xz-eye.xz)));
  vec3 add=fogCol*f;

  // lampy: přesný součet rozptýleného světla podél paprsku; hodně lamp u sebe se nasytí
  vec3 lm=vec3(0.);
  for(int i=0;i<NL;i++){
    float R=lP[i].w; vec3 w=lP[i].xyz-O; float t0=dot(w,dd), h2=dot(w,w)-t0*t0;
    if(h2>R*R||lC[i].r+lC[i].g+lC[i].b<=0.) continue;
    float h=sqrt(h2+.10), a=(atan((tE-t0)/h)-atan(per>1.5?max(-R,-t0)/h:-R/h))/h, s=1.-h2/(R*R); a*=s*s;
    vec3 cp=O+dd*min(t0,tE), d=(cp-lP[i].xyz)/h;
    float cone=mix(1.,smoothstep(.12,.70,-d.y)*.95+.05*smoothstep(1.2,.2,h),lD[i]);
    lm+=lC[i]*max(a,0.)*cone*(.45+1.1*smoothstep(.2,.8,mist(cp*1.7+3.)))*.0105*vol;
  }
  float lx=max(lm.r,max(lm.g,lm.b)); if(lx>.22) lm*=(.22+.30*(1.-exp(-(lx-.22)/.30)))/lx;
  add+=lm;

  // baterka: pár kroků kuželem
  if(tC.r>0.){
    vec3 w=tP-O; float t0=dot(w,dd), h2=dot(w,w)-t0*t0;
    if(h2<tR*tR){
      float half_=sqrt(tR*tR-h2), a=max(0.,t0-half_), b=min(tE,t0+half_), st=(b-a)/float(NS);
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+seed), sum=0.;
      if(st>0.) for(int i=0;i<NS;i++){
        vec3 q=O+dd*(a+(float(i)+j)*st)-tP; float r=length(q), c=dot(q/r,tN);
        // uvnitř domu paprsek skončí na obvodové zdi
        vec2 m=q.xz+tP.xz;
        if(uRez.z>uRez.x&&(m.x<uRez.x||m.y<uRez.y||m.x>uRez.z||m.y>uRez.w)) continue;
        sum+=smoothstep(tA.x,tA.y,c)*pow(max(0.,1.-r/tR),1.6)/(1.+r*r*.16)*smoothstep(tS+.5,tS,length(q.xz)); // za zeď ani za dveře nevidí
      }
      add+=tC*sum*st*(.5+n)*.0105*vol;
    }
  }
  // baterky a světlomety při pohledu z očí
  if(per>1.5) for(int k=0;k<NK;k++){
    if(kC[k].r<=0.) continue;
    float R=kA[k].z; vec3 w=kP[k]-O; float t0=dot(w,dd), h2=dot(w,w)-t0*t0;
    if(h2>R*R) continue;
    float half_=sqrt(R*R-h2), a=max(0.,t0-half_), b=min(tE,t0+half_), st=(b-a)/float(NS*2);
    float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+seed), sum=0.;
    if(st>0.) for(int i=0;i<NS*2;i++){
      vec3 q=O+dd*(a+(float(i)+j)*st)-kP[k]; float r=length(q);
      sum+=smoothstep(kA[k].x,kA[k].y,dot(q/r,kN[k]))*pow(max(0.,1.-r/R),1.4)/(1.+r*r*.022);
    }
    add+=kC[k]*sum*st*(.45+n)*.0105*vol;
  }
  gl_FragColor=vec4(add,f);
}`;

const BLUR = `precision highp float; varying vec2 v; uniform sampler2D t; uniform vec2 px;
void main(){ vec4 s=vec4(0.); for(int y=-2;y<2;y++)for(int x=-2;x<2;x++)s+=texture2D(t,v+(vec2(x,y)+.5)*px); gl_FragColor=s/16.; }`;

const quad = (frag: string, uniforms: Record<string, THREE.IUniform>, defines = {}) =>
  new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false });

export class Volum {
  fog: THREE.ShaderMaterial;
  blur = quad(BLUR, { t: { value: null }, px: { value: new THREE.Vector2() } });
  a!: THREE.WebGLRenderTarget;
  b!: THREE.WebGLRenderTarget;

  constructor(steps: number) {
    const v3 = () => ({ value: new THREE.Vector3() }),
      v2 = () => ({ value: new THREE.Vector2() }),
      n = (x = 0) => ({ value: x });
    this.fog = quad(
      FOG,
      {
        tD: { value: null },
        uNoise: WU.uNoise,
        uRez: WU.uRez,
        cO: v3(),
        cR: v3(),
        cU: v3(),
        cD: v3(),
        fogCol: { value: new THREE.Color() },
        tP: v3(),
        tN: v3(),
        tC: v3(),
        eye: v3(),
        rng: v2(),
        tA: v2(),
        drift: v2(),
        lP: FL.pos,
        lC: FL.col,
        lD: FL.dir,
        dens: n(),
        vol: n(1),
        floorY: n(),
        tR: n(1),
        tS: n(99),
        seed: n()
      },
      { NL: FOG_LAMPS, NK: KUZELU, NS: steps }
    );
  }

  resize(w: number, h: number) {
    this.a?.dispose();
    this.b?.dispose();
    const o = { depthBuffer: false, type: THREE.HalfFloatType };
    this.a = new THREE.WebGLRenderTarget(w >> 1, h >> 1, o);
    this.b = new THREE.WebGLRenderTarget(w >> 1, h >> 1, o);
  }
}

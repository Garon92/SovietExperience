// Engine: izometrická kamera, světla, „malovaný“ obraz (AO + záře + Kuwahara + barevné ladění), sníh, výběr ukazatelem.
import * as THREE from 'three';
import { WU } from './materials';
import { Volum, FL, FOG_LAMPS } from './volum';
import type { Stopy } from './stopy';
import { clamp, lerp } from '../core/rng';
export interface Lamp {
  x: number;
  y: number;
  z: number;
  color: number;
  int: number;
  dist: number;
  flicker?: number;
  on?: boolean;
  prio?: number;
  /** pomocné světlo u hráče, v mlze není vidět */ quiet?: boolean;
}
/** Nálada: barva a síla světel, mlha, ladění. */
export interface Mood {
  sun: number;
  sunI: number;
  sky: number;
  gnd: number;
  hemI: number;
  haze: number;
  hazeA: number;
  bg: number;
  expo: number;
  sat: number;
  warm: number;
  cold: number;
  snow: number;
  vig: number;
  /** přízemní opar a světlo v mlze */ fog: number;
  vol: number;
  /** stíny mraků na zemi; bez udání jen tam, kde poletuje sníh */ mraky?: number;
}
const mraky = (m: Mood) => m.mraky ?? (m.snow > 0 ? 0.32 : 0);
export const MOODS: Record<string, Mood> = {
  den: {
    sun: 0xffddb2,
    sunI: 4.7,
    sky: 0x9ab0c4,
    gnd: 0x544e44,
    hemI: 2.2,
    haze: 0x9fa29a,
    hazeA: 0.62,
    bg: 0x62635c,
    expo: 0.84,
    sat: 0.84,
    warm: 0.055,
    cold: 0.07,
    snow: 0.5,
    vig: 0.46,
    fog: 0.05,
    vol: 0.5
  },
  usvit: {
    sun: 0xffb184,
    sunI: 3.7,
    sky: 0x7f94ac,
    gnd: 0x42352f,
    hemI: 2.1,
    haze: 0xa38f88,
    hazeA: 0.75,
    bg: 0x5a5356,
    expo: 0.95,
    sat: 0.8,
    warm: 0.08,
    cold: 0.1,
    snow: 0.5,
    vig: 0.6,
    fog: 0.17,
    vol: 0.9
  },
  soumrak: {
    sun: 0xffb489,
    sunI: 2.7,
    sky: 0x55779a,
    gnd: 0x26262b,
    hemI: 2.15,
    haze: 0x747682,
    hazeA: 0.82,
    bg: 0x353a45,
    expo: 1.0,
    sat: 0.78,
    warm: 0.07,
    cold: 0.2,
    snow: 0.75,
    vig: 0.72,
    fog: 0.13,
    vol: 0.8
  },
  noc: {
    sun: 0x86a9d6,
    sunI: 1.7,
    sky: 0x2f4a68,
    gnd: 0x12151b,
    hemI: 1.75,
    haze: 0x23364a,
    hazeA: 0.8,
    bg: 0x0c131b,
    expo: 1.05,
    sat: 0.84,
    warm: 0.04,
    cold: 0.26,
    snow: 0.85,
    vig: 0.82,
    fog: 0.12,
    vol: 0.8
  },
  dum: {
    sun: 0xa9c0d8,
    sunI: 1.7,
    sky: 0x74899c,
    gnd: 0x4a4038,
    hemI: 3.7,
    haze: 0x0c1218,
    hazeA: 0.3,
    bg: 0x06080a,
    expo: 1.12,
    sat: 0.86,
    warm: 0.07,
    cold: 0.16,
    snow: 0,
    vig: 0.66,
    fog: 0,
    vol: 0.55
  }
};
const cA = new THREE.Color(),
  cB = new THREE.Color();
const mix = (a: number, b: number, t: number) =>
  cA.setHex(a, THREE.LinearSRGBColorSpace).lerp(cB.setHex(b, THREE.LinearSRGBColorSpace), t).getHex(THREE.LinearSRGBColorSpace);
export const mixMood = (a: Mood, b: Mood, t: number): Mood => ({
  sun: mix(a.sun, b.sun, t),
  sky: mix(a.sky, b.sky, t),
  gnd: mix(a.gnd, b.gnd, t),
  haze: mix(a.haze, b.haze, t),
  bg: mix(a.bg, b.bg, t),
  sunI: lerp(a.sunI, b.sunI, t),
  hemI: lerp(a.hemI, b.hemI, t),
  hazeA: lerp(a.hazeA, b.hazeA, t),
  expo: lerp(a.expo, b.expo, t),
  sat: lerp(a.sat, b.sat, t),
  warm: lerp(a.warm, b.warm, t),
  cold: lerp(a.cold, b.cold, t),
  snow: lerp(a.snow, b.snow, t),
  vig: lerp(a.vig, b.vig, t),
  fog: lerp(a.fog, b.fog, t),
  vol: lerp(a.vol, b.vol, t),
  mraky: lerp(mraky(a), mraky(b), t)
});
const FS = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const pass = (frag: string, u: Record<string, any>, def: any = {}) =>
  new THREE.ShaderMaterial({
    vertexShader: FS,
    fragmentShader: `precision highp float; varying vec2 v;\n` + frag,
    uniforms: Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])),
    depthTest: false,
    depthWrite: false,
    defines: def
  });
const DIR = new THREE.Vector3(1, 0.92, 1).normalize();
export class Engine {
  r: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
  target = new THREE.Vector3();
  goal = new THREE.Vector3();
  ppm = 34;
  ppmGoal = 34;
  w = 1;
  h = 1;
  dpr = 1;
  t = 0;
  q: 0 | 1 | 2 = 2;
  sun = new THREE.DirectionalLight(0xffffff, 2);
  hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 1);
  pool: THREE.PointLight[] = [];
  spots: THREE.SpotLight[] = [];
  private slot: (Lamp | null)[] = [];
  private fno = 0;
  private vo!: Volum;
  /** Stopy ve sněhu; v domě null. */ trail: Stopy | null = null;
  lamps: Lamp[] = [];
  torch = new THREE.SpotLight(0xffe0b0, 0, 17, 0.62, 0.6, 0.6);
  /** Jak daleko před baterkou je první zeď: kužel v mlze za ní končí. */ torchStop = 99;
  mood: Mood = MOODS.den;
  private mTo: Mood = MOODS.den;
  private mFrom: Mood = MOODS.den;
  private mT = 1;
  private mD = 1;
  snow!: THREE.Points;
  snowRect = { value: new THREE.Vector4(0, 0, -1, -1) };
  snowY = { value: 0 };
  shake = 0;
  lampK = 1;
  fade = { value: 0 };
  flash = 0;
  /** Jas podle hráče. */ jas = 1;
  /** Síla polární záře 0–1; na snímku se přelévá plynule. */ zare = 0;
  private blT = 9;
  /** Blesk: na okamžik posvítí celá obloha i se stíny, a hned ještě jednou slaběji. */
  blesk() {
    this.blT = 0;
  }
  focus = 0;
  private rt!: THREE.WebGLRenderTarget;
  private ao!: THREE.WebGLRenderTarget[];
  private bl: THREE.WebGLRenderTarget[] = [];
  private c1!: THREE.WebGLRenderTarget;
  private fsq: THREE.Mesh;
  private fsc = new THREE.Scene();
  private fcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private pAO;
  private pBlur;
  private pDown;
  private pUp;
  private pMix;
  private pPaint;
  offset = new THREE.Vector2();
  right = new THREE.Vector3(1, 0, -1).normalize();
  up = new THREE.Vector3();
  mobile = false;
  shadowSize = 0;
  constructor(
    public host: HTMLElement,
    q?: 0 | 1 | 2
  ) {
    this.mobile = matchMedia('(pointer:coarse)').matches;
    this.q = q ?? (this.mobile ? 1 : 2);
    const r = (this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }));
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.info.autoReset = false;
    host.append(r.domElement);
    r.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none';
    this.up.crossVectors(DIR, this.right).normalize();
    WU.uViewDir.value.copy(DIR);
    this.sun.castShadow = true;
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.06;
    this.vo = new Volum(this.q > 1 ? 12 : 6);
    for (let i = 0; i < [0, 1, 3][this.q]; i++) {
      const p = new THREE.SpotLight(0xffb060, 0, 16, 1.22, 0.55, 1.6);
      p.castShadow = true;
      p.shadow.mapSize.set(1024, 1024);
      p.shadow.camera.near = 0.75;
      p.shadow.bias = -0.0025;
      p.shadow.normalBias = 0.05;
      p.shadow.radius = 2.4;
      p.shadow.autoUpdate = false;
      this.spots.push(p);
      this.slot.push(null);
      this.scene.add(p, p.target);
    }
    for (let i = 0; i < [5, 6, 6][this.q]; i++) {
      const p = new THREE.PointLight(0xffb060, 0, 10, 1.6);
      this.pool.push(p);
      this.scene.add(p);
    }
    if (this.q > 1) {
      const p = (this.ohen = new THREE.PointLight(0xff8436, 0, 10, 1.6));
      p.castShadow = true;
      p.shadow.mapSize.set(512, 512);
      p.shadow.camera.near = 0.3;
      p.shadow.bias = -0.004;
      p.shadow.normalBias = 0.06;
      p.shadow.radius = 3;
      p.shadow.autoUpdate = false;
      this.scene.add(p);
    }
    this.torch.castShadow = this.q > 0;
    this.torch.shadow.mapSize.set(this.q > 1 ? 1024 : 512, this.q > 1 ? 1024 : 512);
    this.torch.shadow.camera.near = 0.3;
    this.torch.shadow.bias = -0.002;
    this.torch.shadow.normalBias = 0.04;
    this.scene.add(this.torch, this.torch.target);
    this.fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.fsq.frustumCulled = false;
    this.fsc.add(this.fsq);
    this.pAO = pass(
      `uniform sampler2D tD; uniform vec2 px; uniform vec4 sz; uniform float ppm,seed;
      float D(vec2 u){ return texture2D(tD,u).r*sz.w; }
      void main(){ float d=D(v); vec3 p=vec3((v-.5)*sz.xy,-d); vec2 e=px; vec3 a=vec3((v+vec2(e.x,0.)-.5)*sz.xy,-D(v+vec2(e.x,0.)))-p,b=vec3((v+vec2(0.,e.y)-.5)*sz.xy,-D(v+vec2(0.,e.y)))-p,a2=p-vec3((v-vec2(e.x,0.)-.5)*sz.xy,-D(v-vec2(e.x,0.))),b2=p-vec3((v-vec2(0.,e.y)-.5)*sz.xy,-D(v-vec2(0.,e.y))); if(abs(a2.z)<abs(a.z))a=a2; if(abs(b2.z)<abs(b.z))b=b2; vec3 n=normalize(cross(a,b));
        float o=0.,W=0.,rnd=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283; for(int i=0;i<N;i++){ float f=float(i)+.5,R=i<N/2?1.1:3.4,k=sqrt(fract(f*2./float(N)))*R,g=f*2.39996+rnd; vec2 u=vec2(cos(g),sin(g))*k; vec2 q=v+u/sz.xy; vec3 s=vec3((q-.5)*sz.xy,-D(q))-p; float l=length(s)+1e-4; float c=max(0.,dot(n,s)/l-.12)*smoothstep(R*2.2,0.,l); o+=c; W+=1.; } gl_FragColor=vec4(vec3(clamp(1.-o/W*2.35,0.,1.)),1.); }`,
      { tD: null, px: new THREE.Vector2(), sz: new THREE.Vector4(), ppm: 1, seed: 0 },
      { N: this.q > 1 ? 14 : 8 }
    );
    this.pBlur = pass(
      `uniform sampler2D t; uniform vec2 px; void main(){ float s=0.; for(int y=-2;y<2;y++)for(int x=-2;x<2;x++)s+=texture2D(t,v+(vec2(x,y)+.5)*px).r; gl_FragColor=vec4(vec3(s/16.),1.); }`,
      { t: null, px: new THREE.Vector2() }
    );
    this.pDown = pass(
      `uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=texture2D(t,v+px*vec2(-1.,-1.)).rgb+texture2D(t,v+px*vec2(1.,-1.)).rgb+texture2D(t,v+px*vec2(-1.,1.)).rgb+texture2D(t,v+px*vec2(1.,1.)).rgb; c*=.25; if(th>0.){ c=min(c,vec3(9.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th,th*1.9,l);} gl_FragColor=vec4(c,1.); }`,
      { t: null, px: new THREE.Vector2(), th: 0 }
    );
    this.pUp = pass(
      `uniform sampler2D t,b; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=w*texture2D(t,v+vec2(x,y)*px).rgb; } gl_FragColor=vec4(texture2D(b,v).rgb+c/16.*k,1.); }`,
      { t: null, b: null, px: new THREE.Vector2(), k: 1 }
    );
    this.pMix = pass(
      `uniform sampler2D t,ao,bl,tD,fog; uniform vec4 sz; uniform vec3 haze; uniform float hazeA,expo,sat,warm,cold,dT,span,flash,focus; uniform vec2 px;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec3 c=texture2D(t,v).rgb; float o=texture2D(ao,v).r, l0=max(c.r,max(c.g,c.b)); c*=mix(o*o*.35+o*.65,1.,smoothstep(1.,3.,l0)); c=mix(c,c*vec3(.9,.95,1.06),1.-o);
        float d=texture2D(tD,v).r*sz.w-dT; float hz=smoothstep(-.12*span,1.05*span,d)*hazeA; hz*=hz*.55+.6; c=mix(c,haze,clamp(hz,0.,.86)*smoothstep(3.2,.5,l0)); vec4 fg=texture2D(fog,v); c=c*(1.-fg.a*.8*smoothstep(4.,.6,l0))+fg.rgb; c+=texture2D(bl,v).rgb*.62; c+=flash*vec3(1.,.8,.55)*.35;
        c=aces(c*expo*.92); float l=dot(c,vec3(.27,.6,.13)); c=mix(vec3(l),c,sat); c+=vec3(-.018,.006,.03)*cold*(1.-l)*2.4*smoothstep(0.,.2,l+.06); c*=mix(vec3(1.),vec3(1.09,1.0,.84),warm*4.*smoothstep(.12,.85,l)); c=mix(c,smoothstep(vec3(-.015),vec3(1.02),c),.42);
        gl_FragColor=vec4(pow(max(c,0.),vec3(1./2.2)),1.); }`,
      {
        t: null,
        ao: null,
        bl: null,
        fog: null,
        tD: null,
        sz: new THREE.Vector4(),
        haze: new THREE.Color(),
        hazeA: 0,
        expo: 1,
        sat: 1,
        warm: 0,
        cold: 0,
        dT: 0,
        span: 40,
        flash: 0,
        focus: 0,
        px: new THREE.Vector2()
      }
    );
    this.pPaint = pass(
      `uniform sampler2D t; uniform vec2 px,res; uniform float time,vig,fade,k,wnd,wt; uniform vec2 pan,wd; uniform vec3 veil;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
      void main(){ vec3 m[4],s[4]; for(int i=0;i<4;i++){m[i]=vec3(0.);s[i]=vec3(0.);} 
        for(int y=0;y<=R;y++)for(int x=0;x<=R;x++){ vec2 o=(vec2(x,y)*1.5+.25)*px*k; /* odběr mezi body = průměr čtyř, stačí jich míň */ vec3 a=texture2D(t,v+vec2(-o.x,-o.y)).rgb,b=texture2D(t,v+vec2(o.x,-o.y)).rgb,c=texture2D(t,v+vec2(-o.x,o.y)).rgb,d=texture2D(t,v+o).rgb; m[0]+=a;s[0]+=a*a;m[1]+=b;s[1]+=b*b;m[2]+=c;s[2]+=c*c;m[3]+=d;s[3]+=d*d; }
        float N=float((R+1)*(R+1)); vec3 acc=vec3(0.); float W=0.; for(int i=0;i<4;i++){ m[i]/=N; vec3 q=abs(s[i]/N-m[i]*m[i]); float w=1./(1.+pow((q.r+q.g+q.b)*900.,2.2)); acc+=m[i]*w; W+=w; } vec3 p=acc/W, c0=texture2D(t,v).rgb; vec3 c=mix(c0,p,.8); vec3 bl=(texture2D(t,v+px*vec2(2.2,0.)).rgb+texture2D(t,v-px*vec2(2.2,0.)).rgb+texture2D(t,v+px*vec2(0.,2.2)).rgb+texture2D(t,v-px*vec2(0.,2.2)).rgb)*.25; c+=(c-bl)*.34;
        vec2 q=(gl_FragCoord.xy)/res.y*900.; float cv=(n2(q*vec2(.35,1.4))+n2(q*vec2(1.5,.4)))*.5; c*=.955+.09*cv; c+=(h(q+fract(time)*61.)-.5)*.028;
        if(wnd>.003){ vec2 a=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/res.y, b=vec2(dot(a,wd),dot(a,vec2(-wd.y,wd.x))); float f=n2(vec2(b.x*1.5-wt*1.9,b.y*4.6+wt*.12))*.62+n2(vec2(b.x*3.4-wt*3.1,b.y*13.+4.))*.38; f=smoothstep(.3,.86,f); float m2=n2(vec2(b.x*.9-wt*.75,b.y*1.6+9.)); c=mix(c,veil,wnd*clamp(.16+.52*f*(.45+.75*m2),0.,.8)); }
        vec2 u=(v-.5)*vec2(min(1.35,res.x/res.y),1.15); float vg=smoothstep(.28,1.0,length(u)*1.12); c*=1.-vg*vig; c=mix(c,c*vec3(.92,.97,1.05),vg*.6); c*=1.-fade; gl_FragColor=vec4(c,1.); }`,
      {
        t: null,
        px: new THREE.Vector2(),
        res: new THREE.Vector2(),
        time: 0,
        vig: 0.6,
        fade: 0,
        k: 1,
        wnd: 0,
        wt: 0,
        wd: new THREE.Vector2(1, 0),
        veil: new THREE.Color(),
        pan: new THREE.Vector2()
      },
      { R: this.q > 1 ? 2 : 1 }
    );
    this.mkSnow();
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  /** Vítr 0–1: vánice zrychlí a protáhne vločky a přes obraz žene sněhové závoje. */ wind = 0;
  /** Co padá: 0 sníh, 1 déšť, 2 prach. */ pada = 0;
  private wn = 0;
  private wT = 0;
  private wdir = new THREE.Vector2(1, 0);
  private mkSnow() {
    const n = this.q > 1 ? 6200 : 2600,
      p = new Float32Array(n * 3),
      s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      p[i * 3] = Math.random();
      p[i * 3 + 1] = Math.random();
      p[i * 3 + 2] = Math.random();
      s[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        t: { value: 0 },
        c: { value: new THREE.Vector3() },
        box: { value: 60 },
        sz: { value: 3 },
        a: { value: 1 },
        col: { value: new THREE.Color(0xc9d4dc) },
        rect: this.snowRect,
        ry: this.snowY,
        w: { value: 0 },
        /** 0 sníh, 1 déšť, 2 prach */ dr: { value: 0 },
        wt: { value: 0 },
        wd: { value: new THREE.Vector2(1, 0) },
        lP: FL.pos,
        lC: FL.col,
        lD: FL.dir
      },
      defines: { NL: FOG_LAMPS },
      vertexShader: `uniform vec4 lP[NL]; uniform vec3 lC[NL]; uniform float lD[NL]; varying vec3 G; attribute float s; uniform float t,box,sz,w,wt,dr; uniform vec3 c; uniform vec4 rect; uniform float ry; varying float A; void main(){ vec3 q=position*vec3(box,box*.62,box); float ra=step(.5,dr)*step(dr,1.5),du=step(1.5,dr); q.x+=t*(1.1+s*.9)+sin(t*.7+s*40.)*.5*(1.-ra)+du*t*(8.+s*7.); q.z+=t*(.35+s*.4)+cos(t*.6+s*31.)*.4*(1.-ra)+du*t*(2.+s*2.); q.y-=t*(1.5+s*1.6)*(1.-du*.9)*(1.+ra*9.); q.x+=wt*(15.+s*9.); q.z+=wt*(5.+s*3.); q.y-=wt*(1.5+s*2.); q=mod(q-c,vec3(box,box*.62,box))-vec3(box*.5,2.,box*.5)+c; A=(.35+.65*s); vec2 pq=q.xz-vec2((q.y-ry)/.92); if((pq.x>rect.x&&pq.x<rect.z&&pq.y>rect.y&&pq.y<rect.w)||(q.x>rect.x&&q.x<rect.z&&q.z>rect.y&&q.z<rect.w))A=0.; G=vec3(0.); for(int i=0;i<NL;i++){ vec3 d=q-lP[i].xyz; float r=length(d),k=max(0.,1.-r/lP[i].w); G+=lC[i]*k*k/(1.+r*r*.55)*mix(1.,smoothstep(-.1,.6,-d.y/max(r,.01)),lD[i]); } gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); gl_PointSize=sz*(.6+s*1.1)*(1.+w*3.2)*(1.+ra*4.2)*(1.+du*7.); A*=1.-du*.86*(.5+.5*s); }`,
      fragmentShader: `uniform vec3 col; uniform float a,w,dr; uniform vec2 wd; varying float A; varying vec3 G; void main(){ vec2 p=gl_PointCoord-.5; float d=length(vec2(dot(p,wd),dot(p,vec2(-wd.y,wd.x))*(1.+w*4.5))); if(dr>.5&&dr<1.5)d=length(vec2((p.x-p.y*.10)*15.,p.y)); if(dr>1.5)d=length(p); if(A<=0.)discard; gl_FragColor=vec4(col+min(G*.30,vec3(3.)),smoothstep(.5,.12,d)*A*a); }`
    });
    this.snow = new THREE.Points(g, m);
    this.snow.frustumCulled = false;
    this.snow.renderOrder = 50;
    this.scene.add(this.snow);
  }
  /** Jemnost obrazu 0.64–1: když počítač nestíhá 60 snímků, ubere se nejdřív tady, na efektech se neušetří. */ res = 1;
  setRes(r: number) {
    this.res = clamp(r, 0.64, 1);
    this.resize(true);
  }
  setQ(q: 0 | 1 | 2) {
    this.q = q;
    this.resize(true);
  }
  resize(force = false) {
    const w = this.host.clientWidth || innerWidth,
      h = this.host.clientHeight || innerHeight,
      dpr = Math.min(devicePixelRatio || 1, this.q === 2 ? 1.6 : this.q === 1 ? 1.35 : 1) * this.res;
    if (!force && w === this.w && h === this.h && dpr === this.dpr && this.rt) return;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.r.setPixelRatio(dpr);
    this.r.setSize(w, h, false);
    const W = Math.round(w * dpr),
      H = Math.round(h * dpr);
    for (const x of [this.rt, this.c1, ...(this.ao || []), ...this.bl]) x?.dispose();
    const dt = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    this.rt = new THREE.WebGLRenderTarget(W, H, {
      type: THREE.HalfFloatType,
      samples: this.q === 2 ? 4 : this.q === 1 ? 2 : 0,
      depthTexture: dt,
      stencilBuffer: false
    });
    const o = { depthBuffer: false, type: THREE.UnsignedByteType };
    this.c1 = new THREE.WebGLRenderTarget(W, H, o);
    this.ao = [0, 1].map(() => new THREE.WebGLRenderTarget(W >> 1, H >> 1, o));
    this.vo.resize(W, H);
    this.bl = [];
    for (let i = 1; i <= 5; i++)
      this.bl.push(new THREE.WebGLRenderTarget(Math.max(1, W >> i), Math.max(1, H >> i), { depthBuffer: false, type: THREE.HalfFloatType }));
  }
  setMood(m: Mood, sec = 1.2) {
    if (this.mTo === m) return;
    this.mFrom = { ...this.mood };
    this.mTo = m;
    this.mT = 0;
    this.mD = sec;
  }
  /** Skočí kamerou bez plynulého přejezdu. */
  snap(x: number, y: number, z: number) {
    this.goal.set(x, y, z);
    this.target.copy(this.goal);
  }
  worldToScreen(x: number, y: number, z: number) {
    const p = new THREE.Vector3(x, y, z).project(this.cam);
    return { x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h };
  }
  screenToPlane(sx: number, sy: number, y = 0) {
    const p = new THREE.Vector3((sx / this.w) * 2 - 1, -((sy / this.h) * 2 - 1), -1).unproject(this.cam),
      t = (p.y - y) / DIR.y;
    return p.addScaledVector(DIR, -t);
  }
  /** Posunutí záběru při posledním nakresleném snímku. */
  private bylo = new THREE.Vector2();
  /** Kamera stojí, nic se netřese ani neblýská: hýbe se jen sníh a postavy. */
  get klidna() {
    return (
      !this.film &&
      this.shake <= 0 &&
      this.blT > 1.2 &&
      Math.abs(this.ppm - this.ppmGoal) < this.ppmGoal * 0.004 &&
      this.target.distanceToSquared(this.goal) < 1e-4 &&
      this.bylo.equals(this.offset)
    );
  }
  frame(dt: number) {
    this.t += dt;
    if (this.film) return this.filmovy(dt);
    this.bylo.copy(this.offset);
    WU.uTime.value = this.t;
    WU.uFlick.value = 0.85 + 0.15 * Math.sin(this.t * 13) * Math.sin(this.t * 7.3);
    if (this.mT < 1) {
      this.mT = Math.min(1, this.mT + dt / this.mD);
      this.mood = mixMood(this.mFrom, this.mTo, this.mT);
      if (this.mT >= 1) this.mood = this.mTo;
    }
    const m = this.mood,
      k = 1 - Math.exp(-dt * 5.5);
    this.target.lerp(this.goal, k);
    this.ppm = lerp(this.ppm, this.ppmGoal, 1 - Math.exp(-dt * 6));
    const hw = this.w / this.ppm / 2,
      hh = this.h / this.ppm / 2,
      c = this.cam,
      sh = this.shake;
    if (sh > 0) this.shake = Math.max(0, sh - dt * 2.4);
    const ox = this.offset.x / this.ppm + (Math.random() - 0.5) * sh * 0.5,
      oy = this.offset.y / this.ppm + (Math.random() - 0.5) * sh * 0.5,
      T = this.target.clone().addScaledVector(this.right, ox).addScaledVector(this.up, oy);
    c.left = -hw;
    c.right = hw;
    c.top = hh;
    c.bottom = -hh;
    c.near = 1;
    c.far = 520;
    c.position.copy(T).addScaledVector(DIR, 260);
    c.lookAt(T);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    // slunce a jeho stín sledují záběr
    const span = Math.max(hw, hh * 1.35) * 1.12 + 14,
      S = this.sun;
    S.color.setHex(m.sun);
    S.intensity = m.sunI;
    this.blT += dt;
    const bl = this.blT < 1.2 ? Math.exp(-this.blT * 13) + (this.blT > 0.13 ? 0.75 * Math.exp(-(this.blT - 0.13) * 8) : 0) : 0;
    WU.uAur.value.x += (this.zare * 0.72 - WU.uAur.value.x) * (1 - Math.exp(-dt * 0.8));
    WU.uAur.value.y = this.t;
    this.hemi.color.setHex(m.sky);
    this.hemi.groundColor.setHex(m.gnd);
    this.hemi.intensity = m.hemI;
    if (bl > 0.01) {
      S.color.lerp(cA.setHex(0xcfe2ff), Math.min(1, bl));
      S.intensity += bl * 11;
      this.hemi.intensity += bl * 3.4;
    }
    const ms = this.shadowSize || (this.q === 2 ? 2560 : this.q === 1 ? 1536 : 1024);
    if (S.shadow.mapSize.x !== ms) {
      S.shadow.mapSize.set(ms, ms);
      S.shadow.map?.dispose();
      S.shadow.map = null;
    }
    const step = ((span * 2) / ms) * 8,
      tx = Math.round(this.target.x / step) * step,
      tz = Math.round(this.target.z / step) * step;
    S.target.position.set(tx, this.target.y, tz);
    S.position.set(tx - 46, this.target.y + 74, tz + 58);
    const sc = S.shadow.camera;
    sc.left = sc.bottom = -span;
    sc.right = sc.top = span;
    sc.near = 1;
    sc.far = 230;
    sc.updateProjectionMatrix();
    S.shadow.radius = 2.2;
    // nejbližší lampy dostanou skutečné světlo
    this.ztlum();
    const L = this.lamps
      .filter(l => l.on !== false)
      .map(l => ({ l, d: Math.hypot(l.x - this.target.x, l.z - this.target.z) + Math.abs(l.y - this.target.y) * 1.5 - (l.prio || 0) }))
      .filter(e => e.d < Math.max(hw, hh * 1.7) + e.l.dist)
      .sort((a, b) => a.d - b.d);
    this.lights(L.map(e => e.l));
    this.plamen(L);
    const F = L.filter(e => !this.slot.includes(e.l) && e.l !== this.ohL);
    this.pool.forEach((p, i) => {
      const e = F[i]?.l;
      p.userData.quiet = !!e?.quiet;
      p.userData.pole = !!e && e.y > 2.6 && e.dist >= 6 && !e.prio ? 1 : 0;
      if (!e) {
        p.intensity = 0;
        return;
      }
      p.position.set(e.x, e.y, e.z);
      p.color.setHex(e.color);
      p.distance = e.dist;
      p.intensity =
        e.int *
        (this.tl.get(e) ?? 1) *
        (e.prio === undefined ? this.lampK : 1) *
        (1 - (e.flicker || 0) * (0.5 + 0.5 * Math.sin(this.t * 11 + e.x * 7) * Math.sin(this.t * 5.7 + e.z * 3)));
    });
    this.glows();
    this.scene.background = null;
    this.r.setClearColor(cA.setHex(m.bg), 1);
    const u = (this.snow.material as THREE.ShaderMaterial).uniforms;
    u.t.value = this.t;
    u.c.value.copy(this.target);
    u.box.value = Math.max(hw * 1.5, hh * 2.4, 20) * 1.55;
    u.sz.value = clamp(this.ppm * 0.075, 1.5, 6) * this.dpr;
    u.a.value = clamp(m.snow, 0, 1);
    u.dr.value = this.pada;
    u.col.value
      .setHex(this.pada === 1 ? mix(0xa9bccb, m.haze, 0.35) : this.pada === 2 ? mix(0xb8945c, m.haze, 0.3) : mix(0xd6e0e6, m.haze, 0.25))
      .multiplyScalar(this.pada === 1 ? 0.55 : this.pada === 2 ? 0.5 : 0.8);
    this.snow.visible = m.snow > 0.02;
    this.wn += (this.wind - this.wn) * (1 - Math.exp(-dt * 1.4));
    if (this.wn < 0.004) this.wn = 0;
    this.wT = (this.wT + dt * this.wn * (0.8 + 0.35 * Math.sin(this.t * 0.9) + 0.2 * Math.sin(this.t * 2.3))) % 4000;
    u.w.value = this.wn;
    u.wt.value = this.wT;
    {
      const n = this.snow.geometry.getAttribute('position').count;
      this.snow.geometry.setDrawRange(0, Math.round(n * (0.42 + 0.58 * this.wn)));
      const a = this.worldToScreen(0, 0, 0),
        b = this.worldToScreen(19, -2.5, 6.5),
        l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      this.wdir.set((b.x - a.x) / l, (b.y - a.y) / l);
      u.wd.value.copy(this.wdir);
    }
    WU.uFogCol.value.setHex(mix(m.bg, 0x040506, 0.35));
    WU.uSky.value.setHex(m.sky).multiplyScalar(m.hemI * 0.42);
    WU.uCloud.value = mraky(m);
    this.trail?.flush(this.r, dt, this.wn);
    this.r.info.reset();
    this.render(span);
  }
  private tl = new Map<Lamp, number>();
  private tlL: Lamp[] | null = null;
  private tlN = 0;
  /** Lampy venku, které svítí na stejné místo, se o něj podělí: osvětlený dvůr zůstane čitelný a nezbělá. */
  private ztlum() {
    const L = this.lamps;
    if (this.tlL === L && this.tlN === L.length) return;
    this.tlL = L;
    this.tlN = L.length;
    this.tl.clear();
    const V = L.filter(l => !l.quiet && (l as any).room === undefined);
    for (const a of V) {
      let s = 0;
      for (const b of V) {
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        if (a !== b && d < 8 && Math.abs(a.y - b.y) < 5) s += (1 - d / 8) * Math.min(1.5, (b.int * b.dist) / Math.max(1, a.int * a.dist));
      }
      if (s > 0.05) this.tl.set(a, 1 / (1 + 0.36 * s));
    }
  }
  /** Sloupové lampy blízko kamery dostanou světlo se skutečným stínem. Lampa si místo drží, aby stíny neblikaly. */
  private lights(near: Lamp[]) {
    const S = this.spots,
      pole = near.filter(l => l.y > 2.6 && l.dist >= 6 && !l.prio),
      keep = new Set(pole.slice(0, S.length + 1));
    this.fno++;
    this.slot = this.slot.map(l => (l && keep.has(l) ? l : null));
    for (const l of pole.slice(0, S.length))
      if (!this.slot.includes(l)) {
        const i = this.slot.indexOf(null);
        if (i < 0) break;
        this.slot[i] = l;
        S[i].shadow.needsUpdate = true;
      }
    S.forEach((s, i) => {
      const l = this.slot[i];
      if (!l) {
        s.intensity = 0;
        return;
      }
      s.position.set(l.x, l.y - 0.1, l.z);
      s.target.position.set(l.x + 0.02, l.y - 6, l.z + 0.02);
      s.color.setHex(l.color);
      s.distance = l.dist * 1.3;
      s.intensity = l.int * (this.tl.get(l) ?? 1) * 0.82 * this.lampK * (1 - (l.flicker || 0) * (0.5 + 0.5 * Math.sin(this.t * 11 + l.x * 7)));
      if (this.fno % S.length === i) s.shadow.needsUpdate = true;
    });
  }
  /** Nejbližší oheň vrhá skutečné, poskakující stíny. */
  private plamen(L: { l: Lamp; d: number }[]) {
    const p = this.ohen;
    if (!p) return;
    const je = (l: Lamp) => (l.flicker || 0) >= 0.25 && l.y < 2.7 && l.color >> 16 > 0xe0 && (l.color & 255) < 0x70 && l.int > 1;
    if (!this.ohL || !L.some(e => e.l === this.ohL && e.d < 22)) {
      this.ohL = L.find(e => e.d < 17 && je(e.l))?.l || null;
      if (this.ohL) p.shadow.needsUpdate = true;
    }
    const l = this.ohL;
    p.visible = !!l;
    p.intensity = 0;
    if (!l) return;
    const t = this.t,
      a = Math.sin(t * 9.1) * 0.5 + Math.sin(t * 15.7 + 1) * 0.3 + Math.sin(t * 23 + 2) * 0.2;
    p.position.set(l.x + Math.sin(t * 7.3) * 0.05, l.y + a * 0.05, l.z + Math.cos(t * 8.9) * 0.05);
    p.color.setHex(l.color);
    p.distance = l.dist * 1.15;
    // skutečný oheň svítí daleko víc než žárovka; lampy dvora mají sílu už nastavenou
    p.intensity = l.int * (this.tl.get(l) ?? 1) * (l.prio === undefined ? Math.max(0.45, this.lampK) * 2.3 : 1) * (1.12 + a * (l.flicker || 0) * 0.5);
    p.userData.pole = 0;
    if (this.fno % 2 === 0) p.shadow.needsUpdate = true;
  }
  private ohen: THREE.PointLight | null = null;
  /** Jak blízko živého ohně to je: 1 = u něj, 0 = dál než osm metrů. */
  uOhne(x: number, z: number) {
    const l = this.ohL;
    return l ? 1 - clamp((Math.hypot(l.x - x, l.z - z) - 2.5) / 5.5, 0, 1) : 0;
  }
  private ohL: Lamp | null = null;
  /** Záře lampy mezi kamerou a hráčem se stáhne, ať ho nepřekryje. */
  private clona(l: THREE.Vector3) {
    const o = WU.uP.value as THREE.Vector3,
      a = this.worldToScreen(l.x, l.y, l.z),
      ax = a.x,
      ay = a.y,
      b = this.worldToScreen(o.x, o.y + 0.2, o.z);
    if (l.x + l.z <= o.x + o.z + 0.4) return 1;
    const d = Math.hypot(ax - b.x, ay - b.y) / this.ppm;
    return 0.1 + 0.9 * clamp((d - 0.9) / 2.2, 0, 1);
  }
  /** Tatáž světla předá mlze a vločkám. */
  private glows() {
    let n = 0;
    const add = (p: THREE.Light & { distance: number }, dir: number) => {
      if (n >= FOG_LAMPS || p.intensity <= 0 || p.userData.quiet) return;
      FL.pos.value[n].set(p.position.x, p.position.y, p.position.z, p.distance * 0.9);
      FL.col.value[n].set(p.color.r, p.color.g, p.color.b).multiplyScalar(p.intensity * this.clona(p.position));
      FL.dir.value[n++] = dir;
    };
    for (const s of this.spots) add(s, 1);
    if (this.ohen?.visible) add(this.ohen, 0);
    for (const p of this.pool) add(p, p.userData.pole || 0);
    for (; n < FOG_LAMPS; n++) {
      FL.pos.value[n].set(0, -999, 0, 1);
      FL.col.value[n].set(0, 0, 0);
    }
  }
  /** Opar a světlo ve vzduchu do poloviční textury. */
  private fogPass(span: number) {
    void span;
    const V = this.vo,
      u = V.fog.uniforms,
      c = this.cam,
      m = this.mood,
      T = this.torch,
      W = this.rt.width,
      H = this.rt.height;
    u.tD.value = this.rt.depthTexture;
    u.cO.value.copy(c.position);
    u.cR.value.copy(this.right).multiplyScalar(c.right - c.left);
    u.cU.value.copy(this.up).multiplyScalar(c.top - c.bottom);
    u.cD.value.copy(DIR).negate();
    u.rng.value.set(c.near, c.far - c.near);
    u.fogCol.value.setHex(m.haze).multiplyScalar(1.15);
    u.dens.value = m.fog * (1 + this.wn);
    u.vol.value = m.vol;
    u.floorY.value = this.floorY;
    u.drift.value.set(this.t * 0.55 + this.wT * 2, this.t * 0.2 + this.wT);
    u.seed.value = (this.fno * 0.618) % 1;
    u.eye.value.copy(this.target);
    u.tP.value.copy(T.position);
    u.tN.value.copy(T.target.position).sub(T.position).normalize();
    u.tC.value.set(T.color.r, T.color.g, T.color.b).multiplyScalar(T.visible ? T.intensity : 0);
    u.tR.value = T.distance || 17;
    u.tS.value = this.torchStop;
    u.tA.value.set(Math.cos(T.angle), Math.cos(T.angle * (1 - T.penumbra)));
    this.q2(V.fog, V.a);
    V.blur.uniforms.t.value = V.a.texture;
    V.blur.uniforms.px.value.set(2 / W, 2 / H);
    this.q2(V.blur, V.b);
    return V.b.texture;
  }
  /** Výška podlahy, nad kterou leží opar. */ floorY = 0;
  private q2(m: THREE.ShaderMaterial, t: THREE.WebGLRenderTarget | null) {
    this.fsq.material = m;
    this.r.setRenderTarget(t);
    this.r.render(this.fsc, this.fcam);
  }
  private render(span: number) {
    const r = this.r,
      m = this.mood,
      W = this.rt.width,
      H = this.rt.height,
      c = this.cam;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(this.scene, c);
    r.shadowMap.autoUpdate = true;
    const sz = new THREE.Vector4(c.right - c.left, c.top - c.bottom, 1, c.far - c.near);
    let u = this.pAO.uniforms;
    u.tD.value = this.rt.depthTexture;
    u.px.value.set(2 / W, 2 / H);
    u.sz.value.copy(sz);
    this.q2(this.pAO, this.ao[0]);
    u = this.pBlur.uniforms;
    u.t.value = this.ao[0].texture;
    u.px.value.set(2 / W, 2 / H);
    this.q2(this.pBlur, this.ao[1]);
    const src = this.kvet();
    const fog = this.fogPass(span);
    u = this.pMix.uniforms;
    u.fog.value = fog;
    u.t.value = this.rt.texture;
    u.ao.value = this.ao[1].texture;
    u.bl.value = src.texture;
    u.tD.value = this.rt.depthTexture;
    u.sz.value.copy(sz);
    u.haze.value.setHex(m.haze);
    u.hazeA.value = m.hazeA;
    u.expo.value = m.expo * this.jas;
    u.sat.value = m.sat;
    u.warm.value = m.warm;
    u.cold.value = m.cold;
    u.dT.value = 260 - c.near;
    u.span.value = Math.max(22, (c.top - c.bottom) * 0.95);
    this.flash = Math.max(0, this.flash - 0.08);
    u.flash.value = this.flash;
    this.q2(this.pMix, this.c1);
    u = this.pPaint.uniforms;
    u.t.value = this.c1.texture;
    u.px.value.set(1 / W, 1 / H);
    u.res.value.set(W, H);
    u.time.value = this.t % 100;
    u.vig.value = m.vig;
    u.wnd.value = this.wn;
    u.wt.value = this.wT;
    u.wd.value.copy(this.wdir);
    u.veil.value.setHex(mix(m.haze, 0xc9d6e2, 0.3), THREE.LinearSRGBColorSpace);
    u.fade.value = this.fade.value;
    u.k.value = Math.max(0.75, this.dpr * 0.8);
    this.q2(this.pPaint, null);
  }
  /** Kvetení světel: obraz se po půlkách zmenší a zase složí. */
  private kvet() {
    let u = this.pDown.uniforms;
    let src = this.rt as THREE.WebGLRenderTarget;
    for (let i = 0; i < this.bl.length; i++) {
      u.t.value = src.texture;
      u.px.value.set((0.5 / src.width) * 2, (0.5 / src.height) * 2);
      u.th.value = i === 0 ? 0.85 : 0;
      this.q2(this.pDown, this.bl[i]);
      src = this.bl[i];
    }
    u = this.pUp.uniforms;
    const tmp = (this.up2 ||= []);
    for (let i = this.bl.length - 2; i >= 0; i--) {
      const b = this.bl[i];
      if (!tmp[i] || tmp[i].width !== b.width || tmp[i].height !== b.height) {
        tmp[i]?.dispose();
        tmp[i] = b.clone();
      }
      u.t.value = src.texture;
      u.b.value = b.texture;
      u.px.value.set(1 / src.width, 1 / src.height);
      u.k.value = 1.05;
      this.q2(this.pUp, tmp[i]);
      src = tmp[i];
    }
    return src;
  }
  /** Film: místo města se kreslí jiná scéna s vlastní kamerou. */ film: {
    scene: THREE.Scene;
    cam: THREE.Camera;
    tik(dt: number, w: number, h: number): void;
  } | null = null;
  private pFilm?: THREE.ShaderMaterial;
  private filmovy(dt: number) {
    const F = this.film!,
      r = this.r,
      p = (this.pFilm ||= pass(
        `uniform sampler2D t,bl; uniform float fade,time; uniform vec2 res; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
        void main(){ vec3 c=texture2D(t,v).rgb+texture2D(bl,v).rgb*.16; c=pow(aces(c*1.05),vec3(1./2.2)); vec2 u=(v-.5)*vec2(min(1.5,res.x/res.y),1.1);
        c*=1.-.42*smoothstep(.35,1.05,length(u)); c+=(h(gl_FragCoord.xy+fract(time)*91.)-.5)*.030; gl_FragColor=vec4(c*(1.-fade),1.); }`,
        { t: null, bl: null, fade: 0, time: 0, res: new THREE.Vector2() }
      ));
    F.tik(dt, this.w, this.h);
    r.info.reset();
    r.setRenderTarget(this.rt);
    r.setClearColor(0x000000, 1);
    r.clear();
    r.render(F.scene, F.cam);
    const b = this.kvet(),
      u = p.uniforms;
    u.t.value = this.rt.texture;
    u.bl.value = b.texture;
    u.fade.value = this.fade.value;
    u.time.value = this.t;
    u.res.value.set(this.w, this.h);
    this.q2(p, null);
  }
  private up2?: THREE.WebGLRenderTarget[];
}

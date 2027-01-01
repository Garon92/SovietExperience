// Engine: izometrická kamera, světla, „malovaný“ obraz (AO + záře + Kuwahara + barevné ladění), sníh, výběr ukazatelem.
import * as THREE from 'three';
import { WU } from './materials';
import { Volum, FL, FOG_LAMPS, KUZELU } from './volum';
import { Nove } from './nove';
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
  /** věc, ze které svítí: když zmizí ona, zmizí i světlo, a žádné jiné */ od?: object;
  prio?: number;
  /** úzký kužel světlometu místo širokého kruhu lampy */ uhel?: number;
  /** pomocné světlo u hráče, v mlze není vidět */ quiet?: boolean;
  /** plamen, který má vrhat skutečné stíny, i když nehoří na zemi */ plamen?: boolean;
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
  /** odkud svítí slunce nebo měsíc (jednotkový směr); bez udání zleva a dost shora */ smer?: [number, number, number];
}
const ODKUD: [number, number, number] = [-0.44, 0.707, 0.554];
/** Pohled z očí: místo shora se svět kreslí odsud. */
export interface Oko {
  /** kde je oko a kam se dívá */ p: V3;
  l: V3;
  /** svislý úhel záběru ve stupních */ f: number;
  /** naklonění hlavy */ roll?: number;
  /** o kolik výšek obrazu níž leží střed pohledu: když horní část obrazovky zakrývá něco jiného */ niz?: number;
  /** co je blíž nebo dál, nekreslí se */ near?: number;
  far?: number;
  /** odkud svítí měsíc nebo slunce; bez udání jako při pohledu shora */ svit?: V3;
  /** od kolika metrů začíná opar a na jaké délce v něm všechno zmizí */ opar?: number;
  dal?: number;
  /** nebe: hvězdy, kolik je v něm denního světla, mraky (vše 0–1) */ hvezdy?: number;
  den?: number;
  mraky?: number;
  /** světlo venku, když se hráč dívá zevnitř: nebe za oknem má barvu podle něj */ venku?: Mood;
  /** jak velké jsou vločky a z jakého prostoru kolem oka se berou */ vlocky?: number;
  box?: number;
}
type V3 = [number, number, number];
/** Baterka nebo světlomet před očima; na rozdíl od lamp je vidět i jeho kužel ve vzduchu. */
export interface Kuzel {
  p: V3;
  l: V3;
  barva: number;
  int: number;
  /** poloviční úhel v radiánech */ uhel: number;
  dal: number;
  /** jak silně je kužel vidět v mlze */ mlha: number;
}
/** Jak daleko z očí ještě dosáhne kliknutí na zem. */
const DOHLED_OCI = 60;
/** Ruční baterka hráče. */
const BATERKA = { barva: 0xffe0b0, uhel: 0.62, okraj: 0.6, utlum: 0.6 };
const mraky = (m: Mood) => m.mraky ?? (m.snow > 0 ? 0.32 : 0);
/** Pět tváří dne (rozbřesk a úsvit jsou jedna, jen se přelévají): jdou za sebou podle výšky slunce, viz nebe.ts. */
export const MOODS: Record<string, Mood> = {
  // práce: čistý vzduch, bledé světlo, všechno je vidět
  den: {
    sun: 0xfff0da,
    sunI: 4.9,
    sky: 0xa4bace,
    gnd: 0x56514a,
    hemI: 2.15,
    haze: 0xaab2b2,
    hazeA: 0.5,
    bg: 0x676b6b,
    expo: 0.86,
    sat: 0.88,
    warm: 0.02,
    cold: 0.09,
    snow: 0.45,
    vig: 0.38,
    fog: 0.035,
    vol: 0.45
  },
  // rozbřesk: ještě modro, ale už se dá dýchat
  svitani: {
    sun: 0x8ea2cc,
    sunI: 0.4,
    sky: 0x54709a,
    gnd: 0x23252e,
    hemI: 2.0,
    haze: 0x66769a,
    hazeA: 0.86,
    bg: 0x262f42,
    expo: 1.0,
    sat: 0.86,
    warm: 0.03,
    cold: 0.24,
    snow: 0.6,
    vig: 0.68,
    fog: 0.21,
    vol: 1
  },
  // úsvit: růžová na sněhu, mlha u země a kouř z komínů
  usvit: {
    sun: 0xffa592,
    sunI: 4.4,
    sky: 0x8b9ac2,
    gnd: 0x45373a,
    hemI: 1.95,
    haze: 0xc39c9e,
    hazeA: 0.72,
    bg: 0x5c525c,
    expo: 0.96,
    sat: 0.92,
    warm: 0.05,
    cold: 0.12,
    snow: 0.5,
    vig: 0.54,
    fog: 0.19,
    vol: 1
  },
  // před setměním: dlouhé stíny a jantarové hrany, je čas se vracet
  podvecer: {
    sun: 0xff9a48,
    sunI: 5.4,
    sky: 0x76819f,
    gnd: 0x46352c,
    hemI: 1.6,
    haze: 0xb98058,
    hazeA: 0.62,
    bg: 0x56463f,
    expo: 0.95,
    sat: 0.98,
    warm: 0.1,
    cold: 0.1,
    snow: 0.5,
    vig: 0.62,
    fog: 0.07,
    vol: 0.9
  },
  // večer: sníh je modrý a okna teplá
  soumrak: {
    sun: 0x8ea4d6,
    sunI: 0.35,
    sky: 0x4a72ac,
    gnd: 0x1c2029,
    hemI: 1.95,
    haze: 0x43587e,
    hazeA: 0.74,
    bg: 0x1a2334,
    expo: 1.0,
    sat: 0.96,
    warm: 0.05,
    cold: 0.24,
    snow: 0.7,
    vig: 0.74,
    fog: 0.12,
    vol: 0.95
  },
  // noc: skoro černá, svítí jen lampy, okna a měsíc
  noc: {
    sun: 0xa4bce2,
    sunI: 1.5,
    sky: 0x223a58,
    gnd: 0x0c0e13,
    hemI: 1.15,
    haze: 0x101a28,
    hazeA: 0.8,
    bg: 0x05080c,
    expo: 1.05,
    sat: 0.86,
    warm: 0.05,
    cold: 0.2,
    snow: 0.85,
    vig: 0.84,
    fog: 0.1,
    vol: 1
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
  mraky: lerp(mraky(a), mraky(b), t),
  smer: [0, 1, 2].map(i => lerp((a.smer || ODKUD)[i], (b.smer || ODKUD)[i], t)) as [number, number, number]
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
/** Odkud se kamera dívá: šikmo, jak je hra zvyklá, nebo skoro kolmo shora. Natočení mapy zůstává v obou stejné. */
const SIKMO = new THREE.Vector3(1, 0.92, 1).normalize(),
  SHORA = new THREE.Vector3(1, 6.4, 1).normalize(),
  DIR = SIKMO.clone(),
  VPRAVO = new THREE.Vector3(1, 0, -1).normalize(),
  SVISLE = new THREE.Vector3(0, 1, 0),
  v3 = new THREE.Vector3();
/** Kolik z jemnosti plátna má scéna pod malbou. Štětec stejně rozmaže všechno menší než dva body, takže se scéna kreslí
 *  hrubší a plnou jemnost dostane až malba: na obrazu to není znát a grafika má skoro o polovinu míň práce. */
const MALBA = [1, 0.85, 0.75];
/** Při jakém přiblížení má štětec plnou šířku; ulice má na velké obrazovce 52, byt 86. */
const STETEC = 62;
export class Engine {
  r: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
  target = new THREE.Vector3();
  /** Pohled shora: kam se kamera sklání (0 šikmo, 1 kolmo). */ shora = 0;
  /** Na chvíli se kreslí vždycky šikmo (pohlednice). */ sikmo = false;
  private sklonK = 0;
  /** Jak rychle ubývá výška zakrytého s každým krokem od kamery: šikmo 0,92 na pole, shora mnohem víc. Měří se podle ní sklon. */
  get strmost() {
    return DIR.y / DIR.x;
  }
  /** O kolik se scéna natočí kolem svislé osy, v radiánech: krám se obsluhuje zepředu, ať stojí kterýmkoli směrem. */ natoc = 0;
  private natocK = 0;
  /** Pohled z očí; null = díváme se shora. */ oko: Oko | null = null;
  /** Kdo pohled z očí zrovna režíruje: zavolá se těsně před každým snímkem, až když hra nastavila svoje. */ reziser: ((dt: number) => void) | null =
    null;
  /** Baterky a světlomety pro pohled z očí, nejvýš tři. Půjčí si stínová světla lamp, ať se kvůli nim nic nepřekládá. */ kuzely: Kuzel[] = [];
  /** Kamera pohledu z očí. */ okoCam = new THREE.PerspectiveCamera(50, 1, 0.1, 620);
  /** Kamera pohledu shora: visí nad záběrem, takže domy i věci se od středu obrazu naklánějí ven. */ private vysCam = new THREE.PerspectiveCamera(
    20,
    1,
    1,
    600
  );
  /** Jak vysoko sahá nejvyšší dům nebo věž kolem záběru: kamera shora musí zůstat nad ní. */ vyska = 0;
  private vyskaK = 0;
  /** Kolikrát dál, než je půlka výšky obrazu, kamera shora visí: míň = větší náklon. V bytě jsou věci nízké, tak visí níž. */ nadhled = 9;
  private vysD = 260;
  /** Hodnoty pohledu z očí a z výšky společné pro obraz, stíny v koutech, mlhu i vločky. */
  private U = {
    /** 0 = rovnoběžně (šikmo), 1 = z výšky (shora), 2 = z očí */ per: { value: 0 },
    /** 0 = ještě shora, 1 = už z očí */ bliz: { value: 0 },
    nf: { value: new THREE.Vector2(1, 600) },
    vF: { value: new THREE.Vector3() },
    vR: { value: new THREE.Vector3() },
    vU: { value: new THREE.Vector3() },
    nebe: { value: new THREE.Color() },
    /** barva kouře z lokomotivy */ dymC: { value: new THREE.Color() },
    svit: { value: new THREE.Color() },
    svD: { value: new THREE.Vector3().fromArray(ODKUD).normalize() },
    /** hvězdy, mraky, polární záře, čas */ neb: { value: new THREE.Vector4() },
    kP: { value: Array.from({ length: KUZELU }, () => new THREE.Vector3(0, -99, 0)) },
    kN: { value: Array.from({ length: KUZELU }, () => new THREE.Vector3(0, 0, 1)) },
    kC: { value: Array.from({ length: KUZELU }, () => new THREE.Vector3()) },
    /** kosinus okraje a středu kužele, dosah */ kA: { value: Array.from({ length: KUZELU }, () => new THREE.Vector3(0.86, 0.985, 34)) }
  };
  goal = new THREE.Vector3();
  ppm = 34;
  ppmGoal = 34;
  w = 1;
  h = 1;
  /** jemnost, ve které se kreslí scéna; plátno samo je jemnější (viz MALBA) */ dpr = 1;
  /** jemnost plátna */ private odpr = 1;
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
  torch = new THREE.SpotLight(BATERKA.barva, 0, 17, BATERKA.uhel, BATERKA.okraj, BATERKA.utlum);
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
  /** průměr okolí a jak je pestré: podklad pro malbu */ private c2!: THREE.WebGLRenderTarget;
  private fsq: THREE.Mesh;
  private fsc = new THREE.Scene();
  private fcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private pAO;
  private pBlur;
  private pDown;
  private pUp;
  private pMix;
  private pTahy;
  private pPaint;
  offset = new THREE.Vector2();
  right = VPRAVO.clone();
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
      `uniform sampler2D tD; uniform vec2 px; uniform vec4 sz; uniform float ppm,seed,per; uniform vec2 nf; float LD(float z){ return per>.5? nf.x*nf.y/(nf.y-z*(nf.y-nf.x)) : z*sz.w; }
      float D(vec2 u){ return LD(texture2D(tD,u).r); } vec3 PP(vec2 u){ float d=D(u); return vec3((u-.5)*sz.xy*(per>.5?d:1.),-d); }
      void main(){ float d=D(v); vec3 p=PP(v); vec2 e=px; vec3 a=PP(v+vec2(e.x,0.))-p,b=PP(v+vec2(0.,e.y))-p,a2=p-PP(v-vec2(e.x,0.)),b2=p-PP(v-vec2(0.,e.y)); if(abs(a2.z)<abs(a.z))a=a2; if(abs(b2.z)<abs(b.z))b=b2; vec3 n=normalize(cross(a,b));
        float o=0.,W=0.,rnd=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283; for(int i=0;i<N;i++){ float f=float(i)+.5,R=i<N/2?1.1:3.4,k=sqrt(fract(f*2./float(N)))*R,g=f*2.39996+rnd; if(per>1.5){ float m=clamp(d/7.,.05,1.); k*=m; R*=m; } vec2 u=vec2(cos(g),sin(g))*k; vec2 q=v+u/(sz.xy*(per>.5?d:1.)); vec3 s=PP(q)-p; float l=length(s)+1e-4; float c=max(0.,dot(n,s)/l-.12)*smoothstep(R*2.2,0.,l); o+=c; W+=1.; } gl_FragColor=vec4(vec3(clamp(1.-o/W*2.35,0.,1.)),1.); }`,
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
      `uniform sampler2D t,ao,bl,tD,fog; uniform vec4 sz,neb; uniform vec3 haze; uniform float hazeA,expo,sat,warm,cold,dT,span,flash,focus,per; uniform vec2 px,nf; uniform vec3 vF,vR,vU,nebe,svit,svD,dymC;
      float LD(float z){ return per>.5? nf.x*nf.y/(nf.y-z*(nf.y-nf.x)) : z*sz.w; }
      float hh(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+vec2(1.,1.)),f.x),f.y); }
      /* nebe při pohledu z očí: soumrak u obzoru, hvězdy, měsíc, mraky a polární záře */
      vec3 obloha(vec3 w){ float e=max(w.y,0.); vec3 s=mix(haze*1.15,nebe,smoothstep(0.,.42,e)); float m=max(dot(w,svD),0.);
        vec2 q=w.xz/(e+.16); float c=n2(q*1.1+vec2(neb.w*.012,0.))*.55+n2(q*2.7+vec2(neb.w*.020,3.))*.29+n2(q*6.3+vec2(neb.w*.03,7.))*.16, k=smoothstep(.70-.55*neb.y,.95-.40*neb.y,c)*smoothstep(0.,.16,e)*step(.01,neb.y);
        vec2 g=vec2(atan(w.x,w.z)*90.,w.y*110.),gi=floor(g); float st=hh(gi); vec2 o=fract(g)-.5-.35*(vec2(hh(gi+3.),hh(gi+7.))-.5);
        s+=neb.x*(1.-k)*step(.93,st)*smoothstep(.10,0.,length(o))*(.25+1.6*fract(st*77.))*smoothstep(.06,.3,e);
        s+=svit*((smoothstep(.99930,.99955,m)*5.*(.75+.25*n2(w.xy*70.))+pow(m,420.)*.55)*(1.-k*.8)+pow(m,26.)*.09);
        s=mix(s,mix(haze,nebe,.35)*(.45+.75*c)+svit*pow(m,40.)*.22*(1.-k),k*.78);
        if(neb.z>.01){ float a=atan(w.x,w.z),b=a*2.3+n2(vec2(a*2.1,neb.w*.04))*1.9,f=pow(.5+.5*sin(b*3.1+neb.w*.07),3.),r=n2(vec2(a*64.+neb.w*.25,neb.w*.4))*.6+.5; s+=mix(vec3(.05,.85,.42),vec3(.42,.16,.80),smoothstep(.12,.50,e))*f*r*smoothstep(.03,.13,e)*exp(-max(e-.10,0.)*5.2)*neb.z*.62*(1.-k*.7); }
        return s; }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      /* kouř z očí: v alfě obrazu je, kolik toho za ním ještě prosvítá; nebe a opar se tak dostanou jen za něj, ne přes něj */
      void main(){ vec4 c4=texture2D(t,v); /* těsně u žárovky je světla nekonečno: bez stropu by z něj vyšla černá */ vec3 c=min(c4.rgb,vec3(200.)); float za=per>1.5?clamp(c4.a,0.,1.):1., o=texture2D(ao,v).r, l0=max(c.r,max(c.g,c.b)); c*=mix(o*o*.35+o*.65,1.,smoothstep(1.,3.,l0)); c=mix(c,c*vec3(.9,.95,1.06),1.-o);
        float z0=texture2D(tD,v).r, d=LD(z0)-dT; bool pryc=per>1.5&&z0>.99999; if(pryc){ c+=obloha(normalize(vF+vR*(v.x-.5)+vU*(v.y-.5)))*za; l0=0.; } float hz=smoothstep(-.12*span,1.05*span,d)*hazeA; hz*=hz*.55+.6; float hk=clamp(hz,0.,.86)*smoothstep(3.2,.5,l0)*(pryc?0.:1.); c=c*(1.-hk)+hk*(haze*za+dymC*(1.-za)); vec4 fg=texture2D(fog,v); c=c*(1.-fg.a*.8*smoothstep(4.,.6,l0))+fg.rgb; c+=texture2D(bl,v).rgb*(per>1.5?.44:.62); c+=flash*vec3(1.,.8,.55)*.35;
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
    this.pTahy = pass(
      `uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 m=vec3(0.),s=m; for(int y=0;y<=R;y++)for(int x=0;x<=R;x++){ vec3 c=texture2D(t,v+(vec2(x,y)-float(R)*.5)*1.5*px*k).rgb; m+=c; s+=c*c; }
      float N=float((R+1)*(R+1)); m/=N; vec3 q=abs(s/N-m*m); gl_FragColor=vec4(m,q.r+q.g+q.b); }`,
      { t: null, px: new THREE.Vector2(), k: 1 },
      { R: this.q > 1 ? 2 : 1 }
    );
    this.pPaint = pass(
      `uniform sampler2D t,tah; uniform vec2 px,res; uniform float time,vig,fade,k,wnd,wt; uniform vec2 pan,wd; uniform vec3 veil;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y); }
      void main(){ /* štětec: ze čtyř sousedních tahů vyhraje ten nejklidnější */ vec3 acc=vec3(0.); float W=0.; for(int i=0;i<4;i++){ vec4 a=texture2D(tah,v+vec2(i%2==0?-1.:1.,i<2?-1.:1.)*KUS*px*k); float w=1./(1.+pow(a.a*900.,2.2)); acc+=a.rgb*w; W+=w; } vec3 p=acc/W, c0=texture2D(t,v).rgb; vec3 c=mix(c0,p,.8); vec3 bl=(texture2D(t,v+px*vec2(2.2,0.)).rgb+texture2D(t,v-px*vec2(2.2,0.)).rgb+texture2D(t,v+px*vec2(0.,2.2)).rgb+texture2D(t,v-px*vec2(0.,2.2)).rgb)*.25; c+=(c-bl)*.34;
        vec2 q=(gl_FragCoord.xy)/res.y*900.; float cv=(n2(q*vec2(.35,1.4))+n2(q*vec2(1.5,.4)))*.5; c*=.955+.09*cv; c+=(h(q+fract(time)*61.)-.5)*.028;
        if(wnd>.003){ vec2 a=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/res.y, b=vec2(dot(a,wd),dot(a,vec2(-wd.y,wd.x))); float f=n2(vec2(b.x*1.5-wt*1.9,b.y*4.6+wt*.12))*.62+n2(vec2(b.x*3.4-wt*3.1,b.y*13.+4.))*.38; f=smoothstep(.3,.86,f); float m2=n2(vec2(b.x*.9-wt*.75,b.y*1.6+9.)); c=mix(c,veil,wnd*clamp(.16+.52*f*(.45+.75*m2),0.,.8)); }
        vec2 u=(v-.5)*vec2(min(1.35,res.x/res.y),1.15); float vg=smoothstep(.28,1.0,length(u)*1.12); c*=1.-vg*vig; c=mix(c,c*vec3(.92,.97,1.05),vg*.6); c*=1.-fade; gl_FragColor=vec4(c,1.); }`,
      {
        t: null,
        tah: null,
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
      { KUS: this.q > 1 ? '1.75' : '1.' }
    );
    // pohled z očí mění obraz, stíny v koutech, mlhu i vločky podle jedněch hodnot
    for (const p of [this.pAO, this.pMix, this.vo.fog]) Object.assign(p.uniforms, this.U);
    this.mkSnow();
    this.zaklad = new Set(this.scene.children);
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  /** Světla a vločky: to jediné, co ve scéně zůstává, i když je v ní zrovna něco jiného než město. */ zaklad: Set<THREE.Object3D>;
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
      defines: { NL: FOG_LAMPS, NK: KUZELU },
      vertexShader: `uniform vec4 lP[NL]; uniform vec3 lC[NL]; uniform float lD[NL]; varying vec3 G; attribute float s; uniform float t,box,sz,w,wt,dr,per,bliz; uniform vec3 c,kP[NK],kN[NK],kC[NK],kA[NK]; uniform vec4 rect; uniform float ry; varying float A; void main(){ vec3 q=position*vec3(box,box*.62,box); float ra=step(.5,dr)*step(dr,1.5),du=step(1.5,dr); q.x+=t*(1.1+s*.9)+sin(t*.7+s*40.)*.5*(1.-ra)+du*t*(8.+s*7.); q.z+=t*(.35+s*.4)+cos(t*.6+s*31.)*.4*(1.-ra)+du*t*(2.+s*2.); q.y-=t*(1.5+s*1.6)*(1.-du*.9)*(1.+ra*9.); q.x+=wt*(15.+s*9.); q.z+=wt*(5.+s*3.); q.y-=wt*(1.5+s*2.); q=mod(q-c,vec3(box,box*.62,box))-vec3(box*.5,2.,box*.5)+c; A=(.35+.65*s); vec2 pq=q.xz-vec2((q.y-ry)/.92); if((pq.x>rect.x&&pq.x<rect.z&&pq.y>rect.y&&pq.y<rect.w)||(q.x>rect.x&&q.x<rect.z&&q.z>rect.y&&q.z<rect.w))A=0.; G=vec3(0.); for(int i=0;i<NL;i++){ vec3 d=q-lP[i].xyz; float r=length(d),k=max(0.,1.-r/lP[i].w); G+=lC[i]*k*k/(1.+r*r*.55)*mix(1.,smoothstep(-.1,.6,-d.y/max(r,.01)),lD[i]); } gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); gl_PointSize=sz*(.6+s*1.1)*(1.+w*3.2)*(1.+ra*4.2)*(1.+du*7.); A*=1.-du*.86*(.5+.5*s); if(per>1.5){ float dz=-(viewMatrix*vec4(q,1.)).z; gl_PointSize=mix(gl_PointSize,clamp(sz*(.5+s)*20./max(dz,.3),sz*.8,sz*9.)*(1.+ra*2.6)*(1.+w*1.2),bliz); A*=mix(1.,smoothstep(1.,3.6,dz)*mix(.85,.5,smoothstep(8.,40.,dz)),bliz); for(int k=0;k<NK;k++){ if(kC[k].r<=0.) continue; vec3 d=q-kP[k]; float r=length(d); G+=kC[k]*smoothstep(kA[k].x,kA[k].y,dot(d/max(r,.01),kN[k]))*pow(max(0.,1.-r/kA[k].z),1.4)/(1.+r*r*.03)*4.5; } } }`,
      fragmentShader: `uniform vec3 col; uniform float a,w,dr; uniform vec2 wd; varying float A; varying vec3 G; void main(){ vec2 p=gl_PointCoord-.5; float d=length(vec2(dot(p,wd),dot(p,vec2(-wd.y,wd.x))*(1.+w*4.5))); if(dr>.5&&dr<1.5)d=length(vec2((p.x-p.y*.10)*15.,p.y)); if(dr>1.5)d=length(p); if(A<=0.)discard; gl_FragColor=vec4(col+min(G*.30,vec3(3.)),smoothstep(.5,.12,d)*A*a); }`
    });
    Object.assign(m.uniforms, this.U);
    this.snow = new THREE.Points(g, m);
    this.snow.frustumCulled = false;
    this.snow.renderOrder = 50;
    this.scene.add(this.snow);
  }
  /** Jemnost scény 0,8–1: když počítač nestíhá 60 snímků, ubere se nejdřív tady, na efektech se neušetří. */ res = 1;
  setRes(r: number) {
    this.res = clamp(r, 0.8, 1);
    this.resize(true);
  }
  /** Kvalitu si vybral hráč: hlídač plynulosti ji nemění. */ userQ = false;
  setQ(q: 0 | 1 | 2) {
    this.q = q;
    this.resize(true);
  }
  private drzim = new WeakSet<object>();
  private drzimN = 0;
  /** Přeložené shadery zůstávají: jinak by je odchod z města zahodil a každý příjezd překládal znovu. Různých je jen pár desítek.
   *  Kdo má shader celý vlastní (klíč začíná číslem), dostává s každým novým kusem nový: ten se nedrží, jinak by přibývaly bez konce. */
  private drzPreklady() {
    const P = this.r.info.programs;
    if (!P || P.length === this.drzimN) return;
    for (const p of P as any[])
      if (!this.drzim.has(p)) {
        this.drzim.add(p);
        if (!/^\d+,\d+,/.test(p.cacheKey)) p.usedTimes++;
      }
    this.drzimN = P.length;
  }
  /** Shadery nového místa se právě překládají: obraz je stejně černý, tak se zatím nekreslí a hra neztuhne. */ hreje = false;
  /** Věci, které se ukážou až za hry; poprvé se nakreslí do tmy. Zůstávají schované, ať jejich překlad nikdo nezahodí. */
  vzorky: (() => THREE.Group) | null = null;
  private vzor: THREE.Group | null = null;
  private nove?: Nove;
  /** Přeloží vedle hry všechno, co ve scéně přibylo; volá se do úplné tmy, než se obraz rozsvítí. */
  async zahrej(nejdyl = 2500) {
    if (this.hreje) return;
    this.hreje = true;
    const g = this.vzor ? null : (this.vzor = this.vzorky?.() || null);
    if (g) {
      // čtyři sta metrů bokem: do záběru nedosáhne ani stín
      g.position.copy(this.goal).addScaledVector(this.right, 400);
      this.scene.add(g);
    }
    // stín od plamene má vlastní shadery: jednou se do tmy spočítá i bez ohně, ať hra neztuhne až u prvního sudu
    if (this.ohen && !this.ohL) {
      this.ohen.position.set(this.goal.x, this.goal.y + 0.8, this.goal.z);
      this.ohen.shadow.needsUpdate = true;
    }
    try {
      this.r.compile(this.scene, this.cam);
    } catch {
      /* co nejde přeložit předem, přeloží se při kreslení */
    }
    // čeká se na všechny překlady: jeden materiál jich může mít víc, třeba když je na věci i na jejích kopiích
    await this.prelozeno(nejdyl);
    this.hreje = false;
    // samotný překlad nestačí, karta dopočítává i první kreslení: to proběhne taky ještě potmě
    this.trail?.zahrej(this.r);
    const stiny = () => {
      for (const l of [this.sun, this.torch, this.ohen, ...this.spots]) if (l) l.shadow.needsUpdate = true;
    };
    stiny();
    this.frame(0.001);
    if (g) {
      g.removeFromParent();
      stiny();
    }
    await Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), new Promise(r => setTimeout(r, 400))]);
  }
  /** Přeloží vedle hry, co se teprve bude kreslit, a počká na to. */
  async nachystej(L: THREE.Object3D[], nejdyl = 3000) {
    try {
      const S = { traverse: (f: (o: THREE.Object3D) => void) => L.forEach(o => o.traverse(f)), traverseVisible: () => {} };
      this.r.compile(S as unknown as THREE.Object3D, this.cam, this.scene);
    } catch {
      /* co nejde přeložit předem, přeloží se při kreslení */
    }
    await this.prelozeno(nejdyl);
  }
  private async prelozeno(nejdyl: number) {
    for (const t = performance.now(); performance.now() - t < nejdyl;) {
      if ((this.r.info.programs || []).every(p => (p as any).isReady())) break;
      await new Promise(r => setTimeout(r, 12));
    }
  }
  resize(force = false) {
    const w = this.host.clientWidth || innerWidth,
      h = this.host.clientHeight || innerHeight,
      odpr = Math.min(devicePixelRatio || 1, [1, 1.35, 1.6][this.q]),
      // film nikdo nepřemalovává, ten potřebuje celou jemnost; obyčejná obrazovka nemá kde ubírat
      dpr = Math.max(Math.min(1, odpr), odpr * (this.film ? 1 : MALBA[this.q])) * this.res;
    if (!force && w === this.w && h === this.h && dpr === this.dpr && odpr === this.odpr && this.rt) return;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.odpr = odpr;
    this.r.setPixelRatio(odpr);
    this.r.setSize(w, h, false);
    const W = Math.round(w * dpr),
      H = Math.round(h * dpr);
    for (const x of [this.rt, this.c1, this.c2, ...(this.ao || []), ...this.bl]) x?.dispose();
    const dt = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    this.rt = new THREE.WebGLRenderTarget(W, H, {
      type: THREE.HalfFloatType,
      samples: this.q === 2 ? 4 : this.q === 1 ? 2 : 0,
      depthTexture: dt,
      stencilBuffer: false
    });
    const o = { depthBuffer: false, type: THREE.UnsignedByteType };
    this.c1 = new THREE.WebGLRenderTarget(W, H, o);
    this.c2 = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, type: THREE.HalfFloatType });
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
  /** Rozběhnutý přechod nálady rovnou dokončí. */
  naladaHned() {
    this.nalada(this.mTo);
  }
  /** Náladu změní hned, bez přechodu. */
  nalada(m: Mood) {
    this.mood = this.mFrom = this.mTo = m;
    this.mT = 1;
  }
  /** Skočí kamerou bez plynulého přejezdu. */
  snap(x: number, y: number, z: number) {
    this.goal.set(x, y, z);
    this.target.copy(this.goal);
  }
  /** Jakou barvu má kouř, přes který se dívá pohled z očí. */
  barvaKoure(c: THREE.Color) {
    this.U.dymC.value.copy(c);
  }
  worldToScreen(x: number, y: number, z: number) {
    if (this.hraOci) return this.naObraz(x, y, z);
    const p = new THREE.Vector3(x, y, z).project(this.kamera);
    return { x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h };
  }
  screenToPlane(sx: number, sy: number, y = 0) {
    if (this.hraOci) {
      // paprsek nad obzor zem nikdy nepotká: bere se místo daleko před očima
      const { o, d: s } = this.paprsekOka(sx, sy),
        t = (y - o.y) / (Math.abs(s.y) < 1e-4 ? 1e-4 : s.y);
      return t > 0 && t < DOHLED_OCI ? s.multiplyScalar(t).add(o) : s.setY(0).normalize().multiplyScalar(DOHLED_OCI).add(o).setY(y);
    }
    const p = new THREE.Vector3((sx / this.w) * 2 - 1, -((sy / this.h) * 2 - 1), -1).unproject(this.kamera),
      d = this.zVysky ? this.vysCam.position.clone().sub(p).normalize() : DIR;
    return p.addScaledVector(d, -(p.y - y) / d.y);
  }
  private get zVysky() {
    return this.U.per.value === 1;
  }
  /** Hráč se dívá vlastníma očima: kamera je u něj v hlavě, ale jinak platí všechno jako shora: lampy, baterka i myš. */ zOci = false;
  private get hraOci() {
    return this.zOci && !!this.oko;
  }
  /** Přenastaví kameru z očí hned, ať se podle ní srovnají i značky ještě před kreslením. */
  srovnejOko() {
    this.kameraOci(0, 0);
  }
  /** Paprsek z očí bodem na obrazovce. */
  paprsekOka(sx: number, sy: number): { o: THREE.Vector3; d: THREE.Vector3 } {
    const o = this.okoCam.position;
    return { o, d: new THREE.Vector3((sx / this.w) * 2 - 1, -((sy / this.h) * 2 - 1), 0.5).unproject(this.okoCam).sub(o).normalize() };
  }
  /** Kam se hráč dívá: směr pohledu z očí. */
  get smerOka(): THREE.Vector3 {
    return this.U.vF.value;
  }
  /** Kamera, kterou se hra zrovna kreslí, když to není pohled z očí. */
  private get kamera() {
    return this.zVysky ? this.vysCam : this.cam;
  }
  /** Směr z místa ke kameře: šikmo je všude stejný, shora v každém místě jiný. */
  keKamere(x: number, y: number, z: number, o = new THREE.Vector3()): THREE.Vector3 {
    return this.zVysky || this.hraOci
      ? o
          .copy(this.zVysky ? this.vysCam.position : this.okoCam.position)
          .sub(v3.set(x, y, z))
          .normalize()
      : o.copy(DIR);
  }
  /** Kamera se skloní nad hlavu nebo zpátky. Živá mapa, pohlednice a filmové záběry počítají s šikmým pohledem a mají ho hned. */
  private sklon(dt: number, cela: boolean) {
    // `sikmo` platí jen pro ten jeden snímek na fotku: i kdyby ho někdo zapomněl vrátit, hráčův pohled tím nezamkne
    const hned = (this.sikmo && cela) || !!this.reziser || !!this.oko,
      cil = hned ? 0 : this.shora,
      uhel = hned ? 0 : this.natoc;
    if (this.sklonK === cil && this.natocK === uhel && !hned) return;
    let k = hned ? 0 : this.sklonK + (cil - this.sklonK) * (1 - Math.exp(-dt * 7));
    if (Math.abs(k - cil) < 0.002) k = cil;
    let n = hned ? 0 : this.natocK + (uhel - this.natocK) * (1 - Math.exp(-dt * 6));
    if (Math.abs(n - uhel) < 0.004) n = uhel;
    if (hned && DIR.equals(SIKMO)) return void (this.sklonK = this.natocK = 0);
    this.sklonK = k;
    this.natocK = n;
    DIR.lerpVectors(SIKMO, SHORA, k).normalize().applyAxisAngle(SVISLE, n);
    this.right.copy(VPRAVO).applyAxisAngle(SVISLE, n);
    this.up.crossVectors(DIR, this.right).normalize();
    if (!this.oko) WU.uViewDir.value.copy(DIR);
  }
  /** Posunutí záběru při posledním nakresleném snímku. */
  private bylo = new THREE.Vector2();
  /** Kamera stojí, nic se netřese ani neblýská: hýbe se jen sníh a postavy. */
  get klidna() {
    return (
      !this.film &&
      (!this.oko || this.zOci) &&
      !this.reziser &&
      this.shake <= 0 &&
      this.sklonK === this.shora &&
      this.natocK === this.natoc &&
      this.blT > 1.2 &&
      Math.abs(this.ppm - this.ppmGoal) < this.ppmGoal * 0.004 &&
      this.target.distanceToSquared(this.goal) < 1e-4 &&
      this.bylo.equals(this.offset)
    );
  }
  /** `cela`: jeden snímek pro fotku. Je na něm všechno hned a nečeká ani na to, co se zrovna chystá do tmy. */
  frame(dt: number, cela = false) {
    if (this.hreje && !cela) return;
    this.t += dt;
    if (!!this.film !== this.bylFilm) {
      this.bylFilm = !!this.film;
      this.resize();
    }
    if (this.film) return this.filmovy(dt);
    this.reziser?.(dt);
    this.bylo.copy(this.offset);
    WU.uTime.value = this.t;
    WU.uFlick.value = 0.85 + 0.15 * Math.sin(this.t * 13) * Math.sin(this.t * 7.3);
    if (this.mT < 1) {
      this.mT = Math.min(1, this.mT + dt / this.mD);
      this.mood = mixMood(this.mFrom, this.mTo, this.mT);
      if (this.mT >= 1) this.mood = this.mTo;
    }
    this.sklon(dt, cela);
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
    c.up.copy(this.up);
    c.lookAt(T);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    this.kameraOci(hw, hh);
    this.kameraVysky(T, hh, dt);
    // slunce a jeho stín sledují záběr
    const span = Math.max(hw, hh * 1.35) * 1.12 + 14,
      S = this.sun;
    S.color.setHex(m.sun);
    S.intensity = m.sunI;
    this.blT += dt;
    const bl = this.blT < 1.2 ? Math.exp(-this.blT * 13) + (this.blT > 0.13 ? 0.75 * Math.exp(-(this.blT - 0.13) * 8) : 0) : 0;
    WU.uAur.value.x += (this.zare * 0.42 - WU.uAur.value.x) * (1 - Math.exp(-dt * 0.8));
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
    // z očí svítí měsíc podle pohledu, shora podle denní doby
    const sv = this.oko?.svit || m.smer || ODKUD;
    S.position.set(tx + sv[0] * 105, this.target.y + sv[1] * 105, tz + sv[2] * 105);
    this.U.svD.value.fromArray(sv).normalize();
    const sc = S.shadow.camera;
    sc.left = sc.bottom = -span;
    sc.right = sc.top = span;
    sc.near = 1;
    sc.far = 230;
    sc.updateProjectionMatrix();
    S.shadow.radius = 2.2;
    // nejbližší lampy dostanou skutečné světlo
    this.ztlum();
    // z očí je důležité, co svítí kolem hráče a kus před ním
    const zo = this.hraOci ? this.okoCam.position : null,
      lx = zo ? zo.x + this.U.vF.value.x * 4 : this.target.x,
      lz = zo ? zo.z + this.U.vF.value.z * 4 : this.target.z,
      L = this.lamps
        .filter(l => l.on !== false)
        .map(l => ({ l, d: Math.hypot(l.x - lx, l.z - lz) + Math.abs(l.y - this.target.y) * 1.5 - (l.prio || 0) }))
        .filter(e => e.d < (zo ? 42 : Math.max(hw, hh * 1.7)) + e.l.dist)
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
    // z očí se nebe přikresluje až nakonec: pod ním musí být tma, ať na něm zůstane záře, která nic nezakrývá
    this.r.setClearColor(this.oko ? 0x000000 : cA.setHex(m.bg), 1);
    const u = (this.snow.material as THREE.ShaderMaterial).uniforms;
    u.t.value = this.t;
    u.c.value.copy(this.target);
    const oko = this.oko;
    u.box.value = oko ? (oko.box ?? 44) : Math.max(hw * 1.5, hh * 2.4, 20) * 1.55;
    u.sz.value = clamp(this.ppm * 0.075, 1.5, 6) * this.dpr * (oko?.vlocky ?? 1);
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
      this.snow.geometry.setDrawRange(0, Math.round(n * (oko ? 1 : 0.42 + 0.58 * this.wn)));
      // kudy vločky letí po obrazu; z očí se to měří kus před kamerou
      const K = this.okoCam.position,
        q = this.U.vF.value,
        [a, b] = oko
          ? [
              this.naObraz(K.x + q.x * 20, K.y + q.y * 20, K.z + q.z * 20),
              this.naObraz(K.x + q.x * 20 + 1.9, K.y + q.y * 20 - 0.25, K.z + q.z * 20 + 0.65)
            ]
          : [this.worldToScreen(0, 0, 0), this.worldToScreen(19, -2.5, 6.5)],
        l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      this.wdir.set((b.x - a.x) / l, (b.y - a.y) / l);
      u.wd.value.copy(this.wdir);
    }
    WU.uFogCol.value.setHex(mix(m.bg, 0x040506, 0.35));
    WU.uSky.value.setHex(m.sky).multiplyScalar(m.hemI * 0.42);
    WU.uCloud.value = mraky(m);
    this.trail?.flush(this.r, dt, this.wn);
    this.r.info.reset();
    this.render(span, cela);
  }
  /** Nastaví kameru z očí a všechno, co se jí řídí. */
  private kameraOci(hw: number, hh: number) {
    const o = this.oko,
      U = this.U,
      m = this.mood;
    void hw;
    if (!o) {
      if (U.per.value > 1) {
        U.per.value = 0;
        WU.uViewDir.value.copy(DIR);
      }
      return;
    }
    const q = this.okoCam,
      f = Math.tan((o.f * Math.PI) / 360),
      D = Math.hypot(o.p[0] - o.l[0], o.p[1] - o.l[1], o.p[2] - o.l[2]);
    q.fov = o.f;
    q.aspect = this.w / this.h;
    q.position.fromArray(o.p);
    q.near = o.near ?? clamp((o.opar ?? D) * 0.15, 0.06, 60);
    q.far = o.far ?? 620;
    q.lookAt(o.l[0], o.l[1], o.l[2]);
    if (o.roll) q.rotateZ(o.roll);
    if (o.niz) q.setViewOffset(this.w, this.h, 0, -o.niz * this.h, this.w, this.h);
    else if (q.view) q.clearViewOffset();
    q.updateProjectionMatrix();
    q.updateMatrixWorld();
    U.per.value = 2;
    // než kamera sjede, je pohled skoro stejný jako shora; vločky a mlha se podle toho přelijí
    U.bliz.value = 1 - THREE.MathUtils.smoothstep(D * f, 6, Math.max(12, hh));
    U.nf.value.set(q.near, q.far);
    q.getWorldDirection(U.vF.value);
    U.vR.value.setFromMatrixColumn(q.matrixWorld, 0).multiplyScalar(2 * f * q.aspect);
    U.vU.value.setFromMatrixColumn(q.matrixWorld, 1).multiplyScalar(2 * f);
    WU.uViewDir.value.copy(U.vF.value).negate();
    if (o.niz) U.vF.value.addScaledVector(U.vU.value, o.niz);
    const den = o.den ?? 0,
      n = o.venku || m;
    U.nebe.value.setHex(n.haze).multiplyScalar(0.1).lerp(cB.setHex(n.sky).multiplyScalar(0.62), den);
    U.svit.value.setHex(n.sun).multiplyScalar((1 - (o.mraky ?? 0) * 0.55) * (den > 0.5 ? 1.5 : 0.55));
    U.neb.value.set(o.hvezdy ?? 0, o.mraky ?? 0, WU.uAur.value.x, this.t);
  }
  /** Čím víc se kamera sklání nad hlavu, tím je blíž: z rovnoběžného pohledu se plynule stane pohled z výšky. Měřítko u země zůstává stejné. */
  private kameraVysky(T: THREE.Vector3, hh: number, dt: number) {
    // posunutý střed záběru zůstává ve stejné výšce, jinak by se při posouvání měnilo měřítko
    T = T.clone().addScaledVector(DIR, (this.target.y - T.y) / DIR.y);
    const U = this.U,
      k = this.oko ? 0 : this.sklonK,
      K = WU.uKam.value;
    this.vyskaK = k < 0.03 || Math.abs(this.vyskaK - this.vyska) > 90 ? this.vyska : lerp(this.vyskaK, this.vyska, 1 - Math.exp(-dt * 1.6));
    if (k < 0.02) {
      if (this.zVysky) U.per.value = 0;
      K.w = this.hraOci ? -1 : 0;
      return;
    }
    const q = this.vysCam,
      // nad věžáky se vznese výš, jinak by se kácely přes půl obrazu
      D = Math.max(hh * this.nadhled, (this.vyskaK - T.y) * 2.4) / k,
      f = hh / D;
    this.vysD = D;
    q.fov = (Math.atan(f) * 360) / Math.PI;
    q.aspect = this.w / this.h;
    q.near = Math.max(1, D - Math.max(250, this.vyskaK + 40));
    q.far = D + 200;
    q.position.copy(T).addScaledVector(DIR, D);
    q.up.copy(this.up);
    q.lookAt(T);
    q.updateProjectionMatrix();
    q.updateMatrixWorld();
    U.per.value = 1;
    U.nf.value.set(q.near, q.far);
    U.vF.value.copy(DIR).negate();
    U.vR.value.copy(this.right).multiplyScalar(2 * f * q.aspect);
    U.vU.value.copy(this.up).multiplyScalar(2 * f);
    K.set(q.position.x, q.position.y, q.position.z, 1);
  }
  /** Bod světa na obrazu při pohledu z očí. */
  private naObraz(x: number, y: number, z: number) {
    v3.set(x, y, z);
    if (this.zOci) {
      // co je za zády, to se promítne daleko na tu stranu, na kterou se k tomu otočí
      const q = v3.clone().applyMatrix4(this.okoCam.matrixWorldInverse);
      if (q.z > -0.05) return { x: this.w / 2 + (q.x < 0 ? -1 : 1) * this.w * 4, y: this.h * 0.55 };
    }
    v3.project(this.okoCam);
    return { x: (v3.x * 0.5 + 0.5) * this.w, y: (-v3.y * 0.5 + 0.5) * this.h };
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
    let n = 0;
    if (this.kuzely.length || this.meliKuzel) {
      // při pohledu z očí patří všechna stínová světla baterkám; shora si světlomet vlaku vezme jen svoje a zbytek zůstane lampám
      if (this.oko && !this.zOci) return this.svetlomety();
      this.svetlomety((n = Math.min(this.kuzely.length, Math.max(0, this.spots.length - 1))));
    }
    const S = n ? this.spots.slice(n) : this.spots;
    if (this.slot.length !== S.length) this.slot = S.map((_, i) => this.slot[i] ?? null);
    const pole = near.filter(l => l.y > 2.6 && l.dist >= 6 && !l.prio),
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
      if (s.angle !== (l.uhel ?? 1.22)) ((s.angle = l.uhel ?? 1.22), (s.penumbra = l.uhel ? 0.3 : 0.55));
      s.intensity = l.int * (this.tl.get(l) ?? 1) * 0.82 * this.lampK * (1 - (l.flicker || 0) * (0.5 + 0.5 * Math.sin(this.t * 11 + l.x * 7)));
      if (this.fno % S.length === i) s.shadow.needsUpdate = true;
    });
  }
  private meliKuzel = false;
  /** Při pohledu z očí svítí stínová světla jako baterky a světlomety; po něm se zase vrátí lampám. */
  private svetlomety(jen = 99) {
    const K = this.kuzely,
      U = this.U;
    this.meliKuzel = K.length > 0;
    this.fno++;
    if (jen > 9) this.slot.fill(null);
    // slabší obraz nemá pro lampy stínová světla žádná: tam z očí svítí ruční baterka, shora ji hráč drží dál
    const pole = this.spots.length > 0,
      S = pole ? this.spots : jen > 9 || !K.length ? [this.torch] : [];
    S.forEach((s, i) => {
      const q = i < jen ? K[i] : undefined;
      if (jen > 9 || q) s.intensity = q?.int ?? 0;
      s.angle = q?.uhel ?? (pole ? 1.22 : BATERKA.uhel);
      s.penumbra = q ? 0.75 : pole ? 0.55 : BATERKA.okraj;
      s.decay = q ? 0.9 : pole ? 1.6 : BATERKA.utlum;
      if (!q) return;
      s.position.set(...q.p);
      s.target.position.set(...q.l);
      s.color.setHex(q.barva);
      s.distance = q.dal;
      if (q.int > 0 && (this.fno + i) % 2 === 0) s.shadow.needsUpdate = true;
    });
    if (!pole && !K.length) this.torch.color.setHex(BATERKA.barva);
    for (let i = 0; i < KUZELU; i++) {
      const q = K[i],
        c = U.kC.value[i];
      if (!q || q.mlha <= 0 || q.int <= 0) {
        c.set(0, 0, 0);
        continue;
      }
      U.kP.value[i].set(...q.p);
      U.kN.value[i].set(q.l[0] - q.p[0], q.l[1] - q.p[1], q.l[2] - q.p[2]).normalize();
      cA.setHex(q.barva);
      c.set(cA.r, cA.g, cA.b).multiplyScalar(17 * q.mlha);
      U.kA.value[i].set(Math.cos(q.uhel * 1.25), Math.cos(q.uhel * 0.42), Math.min(q.dal, 44));
    }
  }
  /** Nejbližší oheň vrhá skutečné, poskakující stíny. */
  private plamen(L: { l: Lamp; d: number }[]) {
    const p = this.ohen;
    if (!p) return;
    const je = (l: Lamp) => l.plamen || ((l.flicker || 0) >= 0.25 && l.y < 2.7 && l.color >> 16 > 0xe0 && (l.color & 255) < 0x70 && l.int > 1);
    if (!this.ohL || !L.some(e => e.l === this.ohL && e.d < 22)) {
      this.ohL = L.find(e => e.d < 17 && je(e.l))?.l || null;
      if (this.ohL) p.shadow.needsUpdate = true;
    }
    const l = this.ohL;
    // světlo ze scény nemizí, jen zhasne: s jiným počtem světel by se musel znovu přeložit každý materiál a hra by na vteřinu ztuhla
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
    if (this.zOci) return 1;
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
    if (!this.meliKuzel) for (const s of this.spots) add(s, 1);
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
    u.cO.value.copy(this.oko ? this.okoCam.position : this.kamera.position);
    u.cR.value.copy(this.right).multiplyScalar(c.right - c.left);
    u.cU.value.copy(this.up).multiplyScalar(c.top - c.bottom);
    u.cD.value.copy(DIR).negate();
    if (this.U.per.value) {
      u.cR.value.copy(this.U.vR.value);
      u.cU.value.copy(this.U.vU.value);
      u.cD.value.copy(this.U.vF.value);
    }
    u.rng.value.set(c.near, c.far - c.near);
    u.fogCol.value.setHex(m.haze).multiplyScalar(1.15);
    u.dens.value = m.fog * (1 + this.wn);
    // z očí se kouká skrz celou délku světla, ne napříč: stejná mlha by z žárovky udělala bílou stěnu
    u.vol.value = m.vol * (this.zOci ? 0.42 : 1);
    u.floorY.value = this.floorY;
    u.drift.value.set(this.t * 0.55 + this.wT * 2, this.t * 0.2 + this.wT);
    u.seed.value = (this.fno * 0.618) % 1;
    u.eye.value.copy(this.target);
    u.tP.value.copy(T.position);
    u.tN.value.copy(T.target.position).sub(T.position).normalize();
    u.tC.value.set(T.color.r, T.color.g, T.color.b).multiplyScalar(T.visible && (!this.oko || this.zOci) ? T.intensity : 0);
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
  private render(span: number, cela = false) {
    const r = this.r,
      m = this.mood,
      W = this.rt.width,
      H = this.rt.height,
      c = this.cam;
    const nove = (this.nove ||= new Nove(r, this.scene));
    // ve tmě se připravuje všechno najednou a záběr z očí musí být celý hned od začátku
    if (cela || this.fade.value > 0.99 || (this.oko && !this.zOci) || this.reziser) nove.zapomen();
    else nove.tik(this.oko ? this.okoCam : this.kamera, performance.now());
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(this.scene, this.oko ? this.okoCam : this.kamera);
    r.shadowMap.autoUpdate = true;
    this.drzPreklady();
    const oko = this.oko,
      per = oko ? this.okoCam : this.zVysky ? this.vysCam : null,
      T2 = per ? 2 * Math.tan((per.fov * Math.PI) / 360) : 0,
      sz = per ? new THREE.Vector4(T2 * per.aspect, T2, 1, 1) : new THREE.Vector4(c.right - c.left, c.top - c.bottom, 1, c.far - c.near);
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
    u.dT.value = oko ? (oko.opar ?? 9) : per ? this.vysD : 260 - c.near;
    u.span.value = oko ? (oko.dal ?? 75) : Math.max(22, (c.top - c.bottom) * 0.95);
    this.flash = Math.max(0, this.flash - 0.08);
    u.flash.value = this.flash;
    this.q2(this.pMix, this.c1);
    // malba má plnou jemnost plátna; tahy pod ní se počítají ve velikosti scény
    const pw = this.r.domElement.width,
      ph = this.r.domElement.height,
      // tah štětce patří k věcem ve světě: z dálky je užší, jinak by přejel celé stroje a lidi a obraz by se rozmazal
      tk = Math.max(0.75, this.odpr * 0.8) * (this.U.per.value > 1.5 ? 1 : clamp(this.ppm / STETEC, 0.4, 1));
    u = this.pTahy.uniforms;
    u.t.value = this.c1.texture;
    u.px.value.set(1 / pw, 1 / ph);
    u.k.value = tk;
    this.q2(this.pTahy, this.c2);
    u = this.pPaint.uniforms;
    u.t.value = this.c1.texture;
    u.tah.value = this.c2.texture;
    u.px.value.set(1 / pw, 1 / ph);
    u.res.value.set(pw, ph);
    u.time.value = this.t % 100;
    u.vig.value = m.vig;
    u.wnd.value = this.wn;
    u.wt.value = this.wT;
    u.wd.value.copy(this.wdir);
    u.veil.value.setHex(mix(m.haze, 0xc9d6e2, 0.3), THREE.LinearSRGBColorSpace);
    u.fade.value = this.fade.value;
    u.k.value = tk;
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
  private bylFilm = false;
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

// Zem: jedna plocha, povrch se míchá ve shaderu podle mapy povrchů (R asfalt, G hlína/pěšina, B dlažba, A spálená zem a krátery).
import * as THREE from 'three';
import { wmat, WU } from '../render/materials';
import { BREH } from './breh';
import { KRATER } from './kratery';
export class Splat {
  d: Uint8Array;
  constructor(
    public w: number,
    public h: number,
    public s = 2
  ) {
    this.d = new Uint8Array(w * s * h * s * 4);
  }
  /** Kde v mapě povrchů je střed políčka. Bere se odtud všechno, co se ptá, na čem hráč stojí: dávka, bláto i plánek. */
  pole(x: number, z: number) {
    return (Math.floor((z + 0.5) * this.s) * this.w * this.s + Math.floor((x + 0.5) * this.s)) * 4;
  }
  /** Obdélník v metrech; ch 0..3, v 0..255, f = měkkost okraje v metrech. */
  rect(x0: number, z0: number, x1: number, z1: number, ch: number, v = 255, f = 0.4) {
    const s = this.s,
      W = this.w * s,
      H = this.h * s;
    for (let j = Math.max(0, Math.floor((z0 - f) * s)); j < Math.min(H, (z1 + f) * s); j++)
      for (let i = Math.max(0, Math.floor((x0 - f) * s)); i < Math.min(W, (x1 + f) * s); i++) {
        const x = (i + 0.5) / s,
          z = (j + 0.5) / s,
          d = Math.min(x - x0, x1 - x, z - z0, z1 - z),
          k = Math.min(1, Math.max(0, (d + f) / (2 * f))),
          q = (j * W + i) * 4 + ch;
        this.d[q] = Math.max(this.d[q], v * k);
      }
  }
  blob(x: number, z: number, r: number, ch: number, v = 255, mode: 'max' | 'min' = 'max') {
    const s = this.s,
      W = this.w * s,
      H = this.h * s;
    for (let j = Math.max(0, Math.floor((z - r) * s)); j < Math.min(H, (z + r) * s); j++)
      for (let i = Math.max(0, Math.floor((x - r) * s)); i < Math.min(W, (x + r) * s); i++) {
        const d = Math.hypot((i + 0.5) / s - x, (j + 0.5) / s - z) / r;
        if (d > 1) continue;
        const k = 1 - d * d,
          q = (j * W + i) * 4 + ch;
        this.d[q] = mode === 'max' ? Math.max(this.d[q], v * k) : Math.min(this.d[q], 255 - (255 - v) * k);
      }
  }
  line(p: [number, number][], r: number, ch: number, v = 255) {
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = p[i],
        [c, d] = p[i + 1],
        n = Math.ceil(Math.hypot(c - a, d - b) / (r * 0.6));
      for (let k = 0; k <= n; k++) this.blob(a + ((c - a) * k) / n, b + ((d - b) * k) / n, r, ch, v);
    }
  }
  tex() {
    const t = new THREE.DataTexture(this.d, this.w * this.s, this.h * this.s);
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.needsUpdate = true;
    return t;
  }
}
export interface Biome {
  grass: string;
  grass2: string;
  dirt: string;
  snow: number;
}
export const BIOMES: Record<string, Biome> = {
  stred: { grass: '#4d4a34', grass2: '#6a6040', dirt: '#5a4a38', snow: 0.62 },
  sever: { grass: '#4a4c42', grass2: '#5c5a48', dirt: '#4c443a', snow: 1 },
  jih: { grass: '#6b6040', grass2: '#8a7448', dirt: '#7a6244', snow: 0.1 },
  poust: { grass: '#8a7450', grass2: '#a08658', dirt: '#8d7048', snow: 0 }
};
/** Čím se zem kreslí: stejný povrch má mapa i svahy krajiny za ní. Hotová barva je v `q`. */
function zemVolby(
  sp: Splat,
  bi: Biome,
  voda: [number, number, number, number][],
  led: boolean,
  kr: [number, number, number][],
  povrch: THREE.Texture,
  /** pruhy volné vody proražené v ledu */ kanal: [number, number, number, number][] = []
) {
  const c = (s: string) => new THREE.Color(s);
  return {
    key: (voda.length ? 'zem' + voda.length + (led ? 'L' + (kanal.length || '') : 'V') : 'ground') + (kr.length ? 'k' + kr.length : ''),
    uni: {
      ...(voda.length ? { uV: { value: voda.map(v => new THREE.Vector4(...v)) } } : {}),
      ...(kanal.length ? { uK: { value: kanal.map(v => new THREE.Vector4(...v)) } } : {}),
      ...(kr.length ? { uKr: { value: kr.map(v => new THREE.Vector3(...v)) } } : {}),
      uSp: { value: povrch },
      uSpS: { value: new THREE.Vector2(1 / sp.w, 1 / sp.h) },
      cG: { value: c(bi.grass) },
      cG2: { value: c(bi.grass2) },
      cD: { value: c(bi.dirt) },
      uSn: { value: bi.snow },
      uTrail: WU.uTrail,
      uJama: WU.uJama
    },
    decl: `uniform sampler2D uSp,uTrail; uniform vec4 uJama; uniform vec2 uSpS; uniform vec3 cG,cG2,cD; uniform float uSn; float hh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+1.),f.x),f.y); }${voda.length ? ` uniform vec4 uV[${voda.length}];` : ''}${kanal.length ? ` uniform vec4 uK[${kanal.length}];` : ''}${kr.length ? ` uniform vec3 uKr[${kr.length}];` : ''}`,
    pre: `vec2 W=vWp.xz; if(W.x>uJama.x&&W.y>uJama.y&&W.x<uJama.z&&W.y<uJama.w) discard; ${voda.length ? BREH(voda.length) + (led ? (kanal.length ? BREH(kanal.length, 'uK', 'vK') + ' if(vK<0.) discard;' : '') : ' if(vD<0.) discard;') : ''} ${kr.length ? KRATER(kr.length) : ''} vec4 sp=texture2D(uSp,W*uSpS); vec2 ot=max(max(-W,W-1./uSpS),0.); float out1=max(ot.x,ot.y); if(out1>0.) sp.ga=vec2(0.);
    vec4 n3=texture2D(uNoise,W*.71+.11), n1=texture2D(uNoise,mat2(.8,-.6,.6,.8)*W*.031), n2=n1; float big=vn(W*.045)*.6+vn(W*.11+9.)*.4; n1.r=clamp((vn(W*.13+3.)*.5+vn(W*.29+17.)*.3+vn(W*.61+5.)*.2-.5)*1.5+.5+(big-.5)*.5,0.,1.); n1.g=n1.r; n1.a=smoothstep(.45,.65,vn(W*.2+40.)); n2.r=clamp((vn(W*.37+31.)*.5+vn(W*.83+11.)*.3+vn(W*1.7+2.)*.2-.5)*1.6+.5,0.,1.); n2.a=vn(W*.23+70.); float nn=(n1.r*.45+n2.r*.35+n3.g*.2)-.5;
    vec3 gr=mix(cG,cG2,smoothstep(.35,.7,n2.r)); gr=mix(gr,cD,smoothstep(.52,.78,n1.g*.6+n3.r*.4)); gr*=.72+.55*n3.g; 
    float asf=smoothstep(.42,.58,sp.r+nn*.5), pth=smoothstep(.34,.92,sp.g+nn*.95+(n3.r-.5)*.5)*.86, pav=smoothstep(.44,.56,sp.b+nn*.35), brn=clamp(sp.a+nn*.6*step(.02,sp.a),0.,1.);
    vec3 as=vec3(.155,.155,.150)*(.75+.5*n2.r)*(.8+.4*n3.g); float cr=smoothstep(.028,.0,abs(texture2D(uNoise,W*.083+7.).r-.5))+smoothstep(.02,.0,abs(texture2D(uNoise,W*.21+3.).r-.47))*.7; as*=1.-.55*clamp(cr,0.,1.); as=mix(as,cD*.6,smoothstep(.66,.8,n1.a*.5+n2.r*.5)*.5);
    vec2 tl=fract(W*1.0+vec2(0.,step(1.,mod(W.x,2.))*.5)); float jt=max(smoothstep(.05,.0,min(tl.x,1.-tl.x)),smoothstep(.05,.0,min(tl.y,1.-tl.y))); vec3 pv=vec3(.30,.285,.255)*(.72+.5*texture2D(uNoise,floor(W+vec2(0.,step(1.,mod(W.x,2.))*.5))*.137).r)*(1.-.5*jt);
    vec3 q=mix(gr,cD*(.7+.5*n3.g),pth); q=mix(q,pv,pav); q=mix(q,as,asf); q=mix(q,vec3(.055,.05,.045)*(.6+.9*n3.g),smoothstep(.25,.85,brn));
    float hard=max(asf,pav), s=uSn*(1.-.72*pth)*(1.-.20*asf-.50*pav)*(1.-smoothstep(.2,.7,brn)); float sm=smoothstep(1.-s*1.05,1.13-s*.82,n1.r*.45+n2.r*.33+mix(n3.r,.5,.8*max(pav,asf))*.24+.16); vec3 sc=vec3(.585,.63,.675)*(.90+.17*n3.g)*(.95+.10*n1.r); q=mix(q,sc,sm*.93);
    float ice=hard*smoothstep(.6,.74,n2.a*.5+n1.r*.5)*(1.-sm)*uSn; q=mix(q,vec3(.13,.17,.20),ice*.7);
    // závěje: vítr je táhne jedním směrem; stopy sníh promáčknou a trochu ušpiní
    vec2 R=vec2(W.x*.93+W.y*.37,W.y*.93-W.x*.37); float dr=vn(R*vec2(.20,.78)+vn(R*.23)*1.3)*.65+vn(R*vec2(.55,1.9)+7.)*.35, tr=out1>0.?0.:texture2D(uTrail,W*uSpS).r;
    float rut=tr*asf; q=mix(q,as*1.25,rut*.8*sm); tr*=sm*(1.-asf*.6); gH+=sm*(.05+(n1.r-.5)*.16+dr*dr*.40+n3.r*.04+n3.g*.012)-pth*.10-tr*.10; q*=1.-tr*.36*(1.-.4*n3.g); q=mix(q,q*vec3(.90,.97,1.06),(1.-dr)*sm*.55);
    gGl=max(ice*.85,asf*(1.-sm)*uSn*.16);
    // mokro: asfalt a hlína ztmavnou a drží louže, tráva jen trochu
    float tv=max(max(asf,pav),pth); gMo=mix(.34,1.05,tv); gLo=smoothstep(.625,.665,vn(W*.15+60.)*.6+vn(W*.46+21.)*.3+n3.g*.10+.09*asf+.05*pth-.02*pav-.09*(1.-tv))*(1.-sm);
    ${
      voda.length
        ? led
          ? `{ float ld=smoothstep(.5,-.3,vD); float pr=smoothstep(.022,.0,abs(vn(W*.17+3.)-.5))+smoothstep(.016,.0,abs(vn(W*.41+31.)-.5))*.7+smoothstep(.02,.0,abs(vn(W*.9+11.)-.5))*.25; vec3 li=mix(vec3(.085,.165,.215),vec3(.19,.31,.37),n2.r)*(.85+.3*n3.g); li=mix(li,vec3(.60,.72,.78),clamp(pr,0.,1.)*.75); float zs=smoothstep(.60,.84,dr*.7+n1.r*.45); li=mix(li,sc,zs*.8); q=mix(q,li,ld); gGl=mix(gGl,(1.-zs)*.9,ld); gH=mix(gH,zs*.05-pr*.02,ld); float kr=smoothstep(1.6,.0,abs(vD-.4)); q=mix(q,sc*.92,kr*.55*uSn); gH+=kr*.12; ${kanal.length ? 'float kk=smoothstep(1.5,.1,vK+n3.r*.5); q=mix(q,sc*(.94+.2*n3.g),kk*.85); gGl*=1.-kk; gH+=kk*.16;' : ''} }`
          : `{ float br=smoothstep(3.4,.0,vD); q=mix(q,cD*(.42+.3*n3.g),br*.8); gH-=br*br*.25; gGl=max(gGl,smoothstep(1.2,.0,vD)*.35); }`
        : ''
    } q*=1.-smoothstep(4.,60.,out1)*.5; `
  };
}
/**
 * Kopce, duny a pole za hranou mapy. U země vypadají přesně jako ona, vlastní barvu dostanou, teprve když vystoupají:
 * `od` a `do_` jsou metry, mezi kterými se to prolne. Bez toho by kolem města ležely obdélníky jiného sněhu.
 */
export function makeKopce(
  sp: Splat,
  bi: Biome,
  voda: [number, number, number, number][],
  led: boolean,
  povrch: THREE.Texture,
  o: { snow: number; od: number; do_: number; kanal?: [number, number, number, number][] }
) {
  const z = zemVolby(sp, bi, voda, led, [], povrch, o.kanal);
  return wmat({
    okraj: true,
    snow: o.snow,
    grunge: 1,
    ...z,
    key: 'kopce' + z.key,
    uni: { ...z.uni, uProl: { value: new THREE.Vector2(o.od, o.do_) } },
    decl: z.decl + ' uniform vec2 uProl;',
    frag: `{ float kK=smoothstep(uProl.x,uProl.y,vWp.y+(n1.r-.5)*uProl.y*.7); /* v zimě leží na svazích stejný sníh jako ve městě, vlastní barvu mají jen skály */ kK*=1.-clamp(uSn*1.5,0.,1.)*smoothstep(.62,.84,vWn.y); vec3 zQ=q*mix(1.,.66+a.r*.68,g)*mix(1.,.80+b.g*.40,g); zQ=mix(zQ,zQ*vec3(.62,.55,.46),a.a*.55*g)*mix(1.,.86+.28*b.b,g*.6); diffuseColor.rgb=mix(zQ*uTint,diffuseColor.rgb,kK); }`
  });
}
export function makeGround(
  sp: Splat,
  bi: Biome,
  voda: [number, number, number, number][] = [],
  led = false,
  kr: [number, number, number][] = [],
  povrch: THREE.Texture = sp.tex(),
  kanal: [number, number, number, number][] = []
) {
  const pad = 130,
    g = new THREE.PlaneGeometry(sp.w + pad * 2, sp.h + pad * 2).rotateX(-Math.PI / 2).translate(sp.w / 2, 0, sp.h / 2),
    n = g.attributes.position.count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.setAttribute('emi', new THREE.BufferAttribute(new Float32Array(n), 1));
  const z = zemVolby(sp, bi, voda, led, kr, povrch, kanal),
    m = wmat({ mask: true, snow: 0, grunge: 1, ...z, pre: z.pre + ' diffuseColor.rgb=q;' });
  const o = new THREE.Mesh(g, m);
  o.receiveShadow = true;
  o.userData.povrch = povrch;
  return o;
}

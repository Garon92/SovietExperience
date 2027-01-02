// wmat = jediný materiál světa: barvy z vrcholů + zrno a špína podle polohy + sníh na vodorovných plochách
// + mlha neprozkoumaného + průřezy domů. Sdílené hodnoty jsou ve WU.
import * as THREE from 'three';
import { rng } from '../core/rng';
/** Dlaždicový šum: R = hrubý, G = jemný, B = škrábance, A = skvrny. */
function noiseTex(n = 256) {
  const r = rng(77),
    D = new Uint8Array(n * n * 4),
    oct = (f: number, sx = 1, sy = 1) => {
      const g = Array.from({ length: f * f }, () => r());
      return (x: number, y: number) => {
        const u = (x / n) * f * sx,
          v = (y / n) * f * sy,
          i = Math.floor(u),
          j = Math.floor(v),
          a = u - i,
          b = v - j,
          s = a * a * (3 - 2 * a),
          t = b * b * (3 - 2 * b),
          G = (p: number, q: number) => g[(((q % f) + f) % f) * f + (((p % f) + f) % f)];
        return (G(i, j) * (1 - s) + G(i + 1, j) * s) * (1 - t) + (G(i, j + 1) * (1 - s) + G(i + 1, j + 1) * s) * t;
      };
    };
  const A = [oct(4), oct(8), oct(16), oct(32), oct(64), oct(128)],
    scr = oct(64, 1, 0.06),
    st = [oct(5), oct(11), oct(23)];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4,
        a = A.map(f => f(x, y));
      D[i] = 255 * (a[0] * 0.42 + a[1] * 0.28 + a[2] * 0.18 + a[3] * 0.12);
      D[i + 1] = 255 * (a[3] * 0.3 + a[4] * 0.35 + a[5] * 0.35);
      D[i + 2] = 255 * scr(x, y);
      const q = st[0](x, y) * 0.5 + st[1](x, y) * 0.3 + st[2](x, y) * 0.2;
      D[i + 3] = 255 * Math.max(0, Math.min(1, (q - 0.42) * 5));
    }
  const t = new THREE.DataTexture(D, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
black.needsUpdate = true;
const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
white.needsUpdate = true;
/** GLSL: jak hluboko je bod před patrem, do kterého se hráč dívá (m > 0 = překrývá ho). Počítá se s celou místností až po hlavu:
 *  co stojí před budovou, by jinak schovalo toho, kdo je u zadní zdi, a zbyla by po něm jen značka. */
export const rezM = (
  v: string
) => `vec3 kR=smK(${v}); vec2 q=${v}.xz-kR.xz*((${v}.y-uRezY)/kR.y); float m=min(min(q.x-uRez.x,q.y-uRez.y),min(uRez.z-q.x,uRez.w-q.y));
        if(uKam.w>.5){ q=${v}.xz-kR.xz*(max(${v}.y-uRezY-2.4,0.)/kR.y); m=max(m,min(min(q.x-uRez.x,q.y-uRez.y),min(uRez.z-q.x,uRez.w-q.y))); }
        else if(${v}.x>uRez.z||${v}.z>uRez.w){ float a=uViewDir.x,I=min(uRez.z-${v}.x,uRez.w-${v}.z),O=min(${v}.x-uRez.x,${v}.z-uRez.y),s=clamp((O-I)/(2.*a),max(0.,(${v}.y-uRezY-2.4)/uViewDir.y),(${v}.y-uRezY)/uViewDir.y); m=max(m,min(I+a*s,O-a*s)); }`;
/** GLSL: směr z místa ke kameře. Šikmo je všude stejný, shora se díváme z výšky, a tak je v každém místě jiný. */
export const SMK = 'uniform vec4 uKam; vec3 smK(vec3 p){ return uKam.w>.5?normalize(uKam.xyz-p):uViewDir; }';
export const WU = {
  uNoise: { value: noiseTex() as THREE.Texture },
  uMask: { value: white as THREE.Texture },
  uMaskInfo: { value: new THREE.Vector4(-1e4, -1e4, 1 / 2e4, 1 / 2e4) },
  uTime: { value: 0 },
  uSnow: { value: 0.4 },
  /** Z velké výšky by se opakoval vzorek sněhu a hlíny: 1 = místo něj velké plochy. */ uDalka: { value: 0 },
  /** Polární záře: síla a fáze. */ uAur: { value: new THREE.Vector2(0, 0) },
  uFogCol: { value: new THREE.Color(0x07090b) },
  uP: { value: new THREE.Vector3(0, -999, 0) },
  /** Kruh, ve kterém se dům před hráčem (nebo před těmi, kdo se perou) rozestoupí: poloměr a střed. */ uCutR: { value: 0 },
  uCutP: { value: new THREE.Vector3(0, -999, 0) },
  /** Je tím, co zaclání, dům (1), nebo jen stroj či vrak (0)? Díra se dělá jen do domu, menší věci zprůhlední. */ uCutD: { value: 0 },
  /** Půdorys patra, do kterého se hráč dívá (x0, z0, x1, z1), a jeho výška: co stojí před ním, se nekreslí. */ uRez: {
    value: new THREE.Vector4(0, 0, -1, -1)
  },
  uRezY: { value: 0 },
  /** díra do sklepa: schody dolů z přízemí by jinak zakrývala zem z ulice */ uJama: { value: new THREE.Vector4(0, 0, -1, -1) },
  uViewDir: { value: new THREE.Vector3(1, 1, 1).normalize() },
  /** Pohled shora: kde je kamera; w = 1, když se svět kreslí z výšky s perspektivou. */ uKam: { value: new THREE.Vector4(0, 0, 0, 0) },
  uFlick: { value: 1 },
  /** Obloha za oknem, když je hráč uvnitř (vrcholy s emi 9). */ uOkno: { value: new THREE.Color(0) },
  /** Barva oblohy pro odlesky, otisky stop, síla mraků (0–1). */ uSky: { value: new THREE.Color(0x223344) },
  uTrail: { value: black as THREE.Texture },
  uCloud: { value: 0.4 },
  /** Jak je venku mokro (0–1). */ uWet: { value: 0 },
  /** Staví se: stromy, lampy a boudy zprůhlední, ať je vidět na zem (0–1). */ uStav: { value: 0 },
  /** Kdo se právě pere (x, y, z, jak moc je průhled otevřený): stromy a lampy před nimi se rozestoupí jako před hráčem. */
  uBoj: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -999, 0, 0)) }
};
/** Plamen: tělo se vlní vzhůru, nahoře se trhá na jazyky. Vrací barvu a žár (≤ 0 = nic). */
const PLAMEN = `
vec4 plamen(vec3 q,vec2 wh){
  float s=q.z,t=uTime*(.92+.05*mod(s,5.))+s*7.; vec2 u=vec2(q.x*.5*wh.x,q.y*wh.y)/max(.3,sqrt(wh.x*wh.y));
  float n1=texture2D(uNoise,vec2(u.x*.12+s*.37,u.y*.10-t*.16)).r, n2=texture2D(uNoise,vec2(u.x*.36-s*.21,u.y*.17-t*.36)).r, n3=texture2D(uNoise,vec2(u.x*.85+s*.11,u.y*.34-t*.70)).r;
  float y=q.y, x=q.x+((n1-.5)*2.7+sin(t*1.7+y*3.)*.12)*y;
  float w=(.66*pow(1.-y,.8)+.03)*smoothstep(-.12,.14,y);
  float h=1.-abs(x)/w; h=h*(1.-.35*y)+(n2-.5)*(1.1+2.3*y)+(n3-.5)*(.25+.8*y)-y*.34+.06;
  vec3 c=mix(vec3(.36,.016,.001),vec3(.98,.105,.004),smoothstep(.0,.20,h)); c=mix(c,vec3(1.36,.33,.014),smoothstep(.20,.58,h)); c=mix(c,vec3(1.62,.78,.12),smoothstep(.62,1.15,h)*(1.-.8*y));
  return vec4(c,h); }
`;
/** Lesk: sklo, led a kov mají ve vrcholech záporné „emi“ (−1 = sklo, −0.3 = matný kov). */
const LESK = `
float gGl=0.,gH=0.,gCl=1.,gVo=0.,gLo=-1.,gMo=1.,gOb=1.;
`;
const LAMB = THREE.ShaderChunk.lights_lambert_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
  `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  if(gGl>0.){ float sp=pow(saturate(dot(geometryNormal,normalize(directLight.direction+geometryViewDir))),mix(14.,190.,gGl*gGl)); reflectedLight.directDiffuse+=directLight.color*saturate(dotNL*3.)*sp*gGl*mix(.16,1.5,gGl); }`
);
/** Lampa, která zrovna nesvítí, sem nedosáhne nebo má plochu za zády, nestojí nic. Přidala by nulu, ale počítal by se i její stín. */
const zhas = (s: string, l: 'pointLight' | 'spotLight' | 'directionalLight', kde: string) => {
  const info = `get${l[0].toUpperCase()}${l.slice(1)}Info`;
  return s
    .replace(`${l} = ${l}s[ i ];`, `${l} = ${l}s[ i ]; if( ${l}.color.r + ${l}.color.g + ${l}.color.b > 0.${kde} ){`)
    .replace(
      new RegExp(`(${info}\\([^;]*;)([\\s\\S]*?RE_Direct\\([^;]*;)`),
      '$1 if( directLight.visible && dot( geometryNormal, directLight.direction ) > 0. ){ $2 } }'
    );
};
const dosah = (l: string) => ` && ( ${l}.distance <= 0. || distance( ${l}.position, geometryPosition ) < ${l}.distance )`;
const LFB = zhas(
  zhas(zhas(THREE.ShaderChunk.lights_fragment_begin, 'pointLight', dosah('pointLight')), 'spotLight', dosah('spotLight')),
  'directionalLight',
  ''
).replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=gCl;'
);
/** Kola a ojnice vlaku se točí přímo na grafice: `kol` = střed kola (nebo klika), poloměr (záporný = jede se podél Z) a druh: 1 kolo, 2–3 ojnice, 4 páka. */
const KOLA = `
attribute vec4 kol; uniform float uKola;
vec2 kOtoc(vec2 p,float a){ float c=cos(a),s=sin(a); return vec2(p.x*c-p.y*s,p.x*s+p.y*c); }
float kUhel(){ return kol.w>3.5?.2*sin(uKola*.62):-uKola/abs(kol.z); }
vec3 kToci(vec3 v){ vec2 p=kol.z>0.?v.xy:v.zy; float a=kUhel();
  if(kol.w<1.5||kol.w>3.5) p=kol.xy+kOtoc(p-kol.xy,a); else p+=(kOtoc(kol.xy,a)-kol.xy)*vec2(1.,3.-kol.w);
  return kol.z>0.?vec3(p,v.z):vec3(v.x,p.y,p.x); }`;
export interface WO {
  color?: THREE.ColorRepresentation;
  grunge?: number;
  snow?: number;
  mask?: boolean;
  /** krajina za hranou mapy: navazuje na tmu, kterou hráč ještě neprošel */ okraj?: boolean;
  /** průhled na hráče: 1 = v domě díra, menší číslo = užší kruh, ve kterém stroj jen zprůhlední */ occl?: boolean | number;
  /** při stavění zprůhlední */ stav?: boolean;
  /** nábytek: co z vedlejší místnosti zakrývá tu, ve které hráč stojí, se rozplyne (půdorys v `uPred`) */ pred?: boolean;
  double?: boolean;
  /** věc se hýbe: špína a sníh drží na ní, ne na místě, kudy projíždí */ pevne?: boolean;
  /** stroj s koly: kolik metrů ujel, podle toho se točí kola a chodí ojnice (viz `GB.kolo`) */ kola?: { value: number };
  /** totéž pro věc, která jede městem: jen se posouvá a mapa viděného i výřez kolem hráče platí dál */ jede?: boolean;
  emiBoost?: number;
  transparent?: boolean;
  opacity?: number;
  defines?: Record<string, any>;
  vert?: string;
  pre?: string;
  decl?: string;
  /** totéž pro vertexový shader */ declV?: string;
  frag?: string;
  /** poslední slovo po osvětlení: třeba mlha, `outgoingLight` je hotová barva */ zaver?: string;
  uni?: Record<string, { value: any }>;
  key?: string;
}
/** cutY: nad touto výškou se dům nekreslí · dim: 0 = neviděná místnost, 1 = vidím ji */
export type WMat = THREE.MeshLambertMaterial & {
  u: {
    uCutY: { value: number };
    uDim: { value: number };
    uTint: { value: THREE.Color };
    uEmi: { value: number };
    /** půdorys místnosti s hráčem (x0, z0, x1, z1), prázdný = nic nerozplývat */ uPred: { value: THREE.Vector4 };
  };
};
export function wmat(o: WO = {}): WMat {
  const m = new THREE.MeshLambertMaterial({
    vertexColors: true,
    color: o.color ?? 0xffffff,
    side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    transparent: !!o.transparent,
    opacity: o.opacity ?? 1
  }) as WMat;
  m.u = {
    uCutY: { value: 1e4 },
    uDim: { value: 1 },
    uTint: { value: new THREE.Color(1, 1, 1) },
    uEmi: { value: o.emiBoost ?? 1 },
    uPred: { value: new THREE.Vector4(0, 0, -1, -1) }
  };
  // kolik špíny a sněhu na věci je, to se předává číslem: s hodnotou přímo v shaderu by měla každá vrstva sněhu vlastní překlad
  // a první taková věc v záběru by hru zastavila
  const spina = { value: +(o.grunge ?? 1).toFixed(3) },
    snih = { value: +(o.snow ?? 0).toFixed(3) },
    key = [
      o.mask ? 1 : o.okraj ? 2 : 0,
      +(o.occl || 0),
      o.stav ? 1 : 0,
      o.pred ? 1 : 0,
      o.pevne ? 1 : o.jede ? 2 : 0,
      o.kola ? 1 : 0,
      o.vert ? o.vert.length : 0,
      o.frag ? o.frag.length : 0,
      o.pre ? o.pre.length : 0,
      o.zaver ? o.zaver.length : 0,
      o.key || ''
    ].join('|');
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, WU, m.u, { uSpina: spina, uSnih: snih }, o.kola ? { uKola: o.kola } : {}, o.uni || {});
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute float emi; uniform float uCutY; varying float vEmi; varying vec3 vWp; ${o.jede ? 'varying vec3 vWl; varying vec3 vLn; ' : ''}varying vec3 vWn; varying vec3 vPl; varying vec2 vPw;${o.kola ? KOLA : ''}${o.declV || ''}`
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>${o.kola ? '\n if(abs(kol.z)>.01&&(kol.w<1.5||kol.w>3.5)){ if(kol.z>0.) objectNormal.xy=kOtoc(objectNormal.xy,kUhel()); else objectNormal.zy=kOtoc(objectNormal.zy,kUhel()); }' : ''}`
      )
      .replace(
        '#include <begin_vertex>',
        // závěj, které uříznutý dům vzal zeď, se sesune: bez zdi by trčela jako ledovec
        `#include <begin_vertex>${o.kola ? '\n if(abs(kol.z)>.01) transformed=kToci(transformed);' : ''}\n vEmi=emi; if(emi<-6.5&&uCutY<999.) transformed.y*=.38; ${o.vert || ''}`
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>\n{ vec4 w=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          w=instanceMatrix*w;
        #endif
        w=modelMatrix*w; vWp=w.xyz; vec3 nn=objectNormal;
        #ifdef USE_INSTANCING
          nn=mat3(instanceMatrix)*nn;
        #endif
        vWn=normalize(mat3(modelMatrix)*nn);
        vPl=vec3(0.); vPw=vec2(1.);
        if(emi>90.){ float q=floor((emi-100.)/20.); vec2 c=vec2(q<.5||q>2.5?-1.:1.,q<1.5?0.:1.); vPw=color.xy;
          #ifdef USE_INSTANCING
            vPw*=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
          #endif
          vPl=vec3(c,1.+emi-100.-q*20.+fract(dot(vWp.xz,vec2(.371,.737)))*9.);
          vec3 o=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*c.x*vPw.x*.5+vec3(0.,c.y*vPw.y,0.)+vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])*(projectionMatrix[3][3]>.5?.18:.004);
          vWp+=o; mvPosition=viewMatrix*vec4(vWp,1.); gl_Position=projectionMatrix*mvPosition; } ${o.pevne ? 'vWp=transformed;' : o.jede ? 'vWl=transformed; vLn=objectNormal;' : ''} }`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      varying float vEmi; varying vec3 vWp; ${o.jede ? 'varying vec3 vWl; varying vec3 vLn; ' : ''}varying vec3 vWn; varying vec3 vPl; varying vec2 vPw; vec3 gPl=vec3(0.); uniform sampler2D uNoise,uMask; uniform vec3 uSky,uOkno; uniform vec2 uAur; uniform float uCloud,uWet; ${LESK} uniform vec4 uMaskInfo; uniform float uStav,uTime,uSnow,uDalka,uCutY,uDim,uCutR,uCutD,uEmi,uRezY; uniform float uSpina,uSnih; uniform vec4 uPred; uniform vec4 uRez; uniform vec3 uFogCol,uP,uCutP,uViewDir,uTint; ${SMK} ${o.stav ? 'uniform vec4 uBoj[6];' : ''}
      ${PLAMEN}
      ${o.decl || ''}
      vec4 tri3(float k){ vec3 a=abs(${o.jede ? 'vLn' : 'vWn'}); a*=a*a; a/=a.x+a.y+a.z; return texture2D(uNoise,${o.jede ? 'vWl' : 'vWp'}.zy*k)*a.x+texture2D(uNoise,${o.jede ? 'vWl' : 'vWp'}.xz*k)*a.y+texture2D(uNoise,${o.jede ? 'vWl' : 'vWp'}.xy*k)*a.z; }`
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
      if(vWp.y>uCutY&&!(vEmi<-5.&&uCutY>-.5)) discard; /* závěj u zdi (emi −7) se s domem neřeže */
      if(vPl.z>.5){ vec4 f=plamen(vPl,vPw); if(f.a<.16*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; gPl=f.rgb; }
      ${
        o.pred
          ? // paprsek za tímhle bodem protíná místnost s hráčem do výšky postavy: bod by v ní někoho schoval
            'if(uPred.z>uPred.x&&vWp.y>uRezY+.66){ vec3 kQ=smK(vWp); vec2 k=kQ.xz/kQ.y,b=vWp.xz-k*max(vWp.y-uRezY-1.9,0.),d=vWp.xz-k*(vWp.y-uRezY)-b,p=(uPred.xy-b)/d,q=(uPred.zw-b)/d,lo=min(p,q),hi=max(p,q); float s=min(min(hi.x,hi.y),1.)-max(max(lo.x,lo.y),0.); if(smoothstep(-.02,.16,s)>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }'
          : ''
      }
      ${o.stav ? 'if(uStav>.01&&vWp.y>.8&&uStav*.8*smoothstep(.8,1.8,vWp.y)>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;' : ''}
      ${
        o.occl
          ? `if(uRez.z>uRez.x&&vEmi>-5.&&vWp.y>uRezY+.06){ ${rezM('vWp')} if(m>-1.4&&smoothstep(-1.4,0.,m)>=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; } if(uCutR>.05){ vec3 d=vWp-uCutP,kC=smK(uCutP); float t=dot(d,kC),r=length(d-kC*t); if(t>1.2 && r<uCutR*${+(o.occl || 0) < 1 ? (+(o.occl || 0)).toFixed(2) : 'uCutD'} && dot(d.xz,kC.xz)>.55){ float k=${+o.occl < 1 ? `mix(.36,1.,smoothstep(uCutR*${(+o.occl * 0.6).toFixed(3)},uCutR*${(+o.occl).toFixed(2)},r))` : 'smoothstep(uCutR*uCutD*.86,uCutR*uCutD,r)'}; if(k<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; } } ${
              // listí, lampa nebo plachta přímo před hráčem se rozestoupí, ať je na něj pořád vidět; vrak a boudička jen zprůhlední, ať z nich nezbudou cáry
              o.stav
                ? '{ vec3 d=vWp-uP,kP=smK(uP); float t=dot(d,kP),r=length(d-kP*t); if(t>.45&&vWp.y>uP.y+.25&&mix(.34-.34*smoothstep(1.7,2.5,vWp.y-uP.y),1.,smoothstep(.72,1.4,r))<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; for(int i=0;i<6;i++) if(uBoj[i].w>.01){ vec3 e=vWp-uBoj[i].xyz,kB=smK(uBoj[i].xyz); float s=dot(e,kB); if(s>.45&&vWp.y>uBoj[i].y+.1&&1.-uBoj[i].w*(1.-smoothstep(.62,1.25,length(e-kB*s)))*(.66+.34*smoothstep(1.7,2.5,vWp.y-uBoj[i].y))<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; } }'
                : ''
            }`
          : ''
      }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      { vec4 a=tri3(.115), b=tri3(.62); if(uDalka>.01) a=mix(a,tri3(.0173)*.62+tri3(.0411).gbra*.38,uDalka); float g=uSpina; if(vEmi>5.) diffuseColor.rgb*=.05; ${o.pre || ''}
        diffuseColor.rgb*=mix(1.,.66+a.r*.68,g)*mix(1.,.80+b.g*.40,g);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.55,.46),a.a*.55*g);
        diffuseColor.rgb*=mix(1.,.86+.28*b.b,g*.6); /* zhaslý neon: bledé trubice, ať jde nápis přečíst */ if(uEmi<.01&&vEmi>.2&&vEmi<5.) diffuseColor.rgb=diffuseColor.rgb*1.8+vec3(.115,.108,.095); gGl=max(gGl,vEmi<-5.?0.:-vEmi); gH+=(b.g*.012+b.b*.008)*g;
        float ksn=0.; float sn=uSnih*uSnow; if(sn>0.){ float up=smoothstep(.45,.85,vWn.y); float k=up*smoothstep(1.-sn*1.25,1.12-sn*.95,a.r*.62+b.r*.38+.12); /* led, který někdo zametl (emi −0.92) */ if(abs(vEmi+.92)<.006) k*=.3*a.r; ksn=k; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.75,.80)*(.86+.2*b.g),k); gGl*=1.-k; gH=mix(gH,.05*smoothstep(0.,1.,k)+a.r*.10+b.g*.012,k); }
        diffuseColor.rgb*=uTint; ${o.frag || ''}
        if(uWet>0.){ float up=smoothstep(.5,.92,vWn.y),pd=up*(gLo<0.?smoothstep(.50,.64,a.g*.62+a.b*.2+b.r*.14+uWet*.06):gLo),w=uWet*(1.-ksn); diffuseColor.rgb*=1.-w*(.20+.20*up)*gMo; gGl=max(gGl,w*mix((.10+.16*up)*gMo,.92,pd)); gH*=1.-w*pd*.92; } }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n if(vPl.z>.5) totalEmissiveRadiance+=gPl; else if(vEmi>5.) totalEmissiveRadiance+=vColor.rgb*uOkno; else totalEmissiveRadiance+=vColor.rgb*max(vEmi,0.)*uEmi*2.4;`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
 /* z očí je zeď na dosah: zrno, které shora splyne, by zblízka trčelo jako hrubá omítka */ if(uKam.w<-.5) gH*=mix(.16,1.,smoothstep(.6,16.,length(vViewPosition)));
 { vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1); vec3 g=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2); if(dt!=0.) normal=normalize(abs(dt)*normal-g); }
 gCl=1.-uCloud*smoothstep(.40,.60,texture2D(uNoise,vWp.xz*.0036+vec2(uTime*.0011,uTime*.0005)).r);`
      )
      .replace('#include <lights_lambert_pars_fragment>', LAMB)
      .replace('#include <lights_fragment_begin>', LFB)
      .replace(
        '#include <opaque_fragment>',
        `
      if(uAur.x>.004){ float q=(vWp.x*.8+vWp.z*.55)*.034, n1=texture2D(uNoise,vec2(vWp.x-vWp.z,uAur.y*1.6)*.0046).r, w=q+n1*1.7+sin(uAur.y*.13+(vWp.x-vWp.z)*.05)*.22; float b=pow(.5+.5*sin(w*6.283),4.)*(.35+1.1*texture2D(uNoise,vec2(w*.22,uAur.y*.011)).g); vec3 ac=mix(vec3(.08,.95,.44),vec3(.46,.20,.95),smoothstep(.30,.95,.5+.5*sin(w*2.7+uAur.y*.05))); outgoingLight+=(diffuseColor.rgb*saturate(vWn.y*.7+.3)+vec3(.35*max(gGl,0.)))*ac*b*uAur.x; }
      if(gGl>0.){ float fr=.10+.90*pow(1.-saturate(normal.z),2.6),cl=smoothstep(.36,.66,texture2D(uNoise,gVo>0.?vWp.xz*.0085+vec2(uTime*.0011,uTime*.0007)+gH*.05:vec2(vWp.x-vWp.z,vWp.y*1.4)*.031+vWp.xz*.012).r); outgoingLight+=uSky*gGl*gOb*fr*(.35+1.5*cl); }
      ${
        o.mask
          ? `{ vec4 mk=texture2D(uMask,(vWp.xz-uMaskInfo.xy)*uMaskInfo.zw); float vis=mk.r,ex=mk.g; float gl=dot(totalEmissiveRadiance,vec3(.333)); vec3 mem=mix(vec3(dot(outgoingLight,vec3(.3,.59,.11))),outgoingLight,.55)*vec3(.50,.54,.60); float hi=clamp((vWp.y-1.)/16.,0.,1.);
        vec3 unk=uFogCol+mem*(.05+.16*hi)+totalEmissiveRadiance*.35; outgoingLight=mix(mix(unk,mem+totalEmissiveRadiance*.4,ex),outgoingLight,vis); }`
          : o.okraj
            ? /* krajina za hranou mapy: tma neuvidaného místa v ní doznívá, nekončí ostrou čarou */ `{ vec2 uvM=(vWp.xz-uMaskInfo.xy)*uMaskInfo.zw, uvC=clamp(uvM,vec2(.004),vec2(.996)); float dO=length((uvM-uvC)/uMaskInfo.zw); if(uMaskInfo.z>.001){ vec4 mk=texture2D(uMask,uvC); float vis=max(max(mk.r,mk.g*.45),smoothstep(0.,26.,dO+6.*(texture2D(uNoise,vWp.xz*.011).r-.5))); outgoingLight=mix(uFogCol+outgoingLight*.12,outgoingLight,vis); } }`
            : ''
      }
      { vec3 em=totalEmissiveRadiance, dl=clamp(outgoingLight-em,0.,1e4); float m=max(dl.r,max(dl.g,dl.b)); /* víc lamp u sebe povrch nespálí do bíla */ if(m>.62) outgoingLight=em+dl*((.62+.62*(1.-exp(-(m-.62)/.62)))/m); }
      outgoingLight*=uDim; ${o.zaver || ''}
      #include <opaque_fragment>`
      );
  };
  return m;
}

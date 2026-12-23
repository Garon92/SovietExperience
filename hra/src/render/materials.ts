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
export const WU = {
  uNoise: { value: noiseTex() as THREE.Texture },
  uMask: { value: white as THREE.Texture },
  uMaskInfo: { value: new THREE.Vector4(-1e4, -1e4, 1 / 2e4, 1 / 2e4) },
  uTime: { value: 0 },
  uSnow: { value: 0.4 },
  /** Polární záře: síla a fáze. */ uAur: { value: new THREE.Vector2(0, 0) },
  uFogCol: { value: new THREE.Color(0x07090b) },
  uP: { value: new THREE.Vector3(0, -999, 0) },
  uCutR: { value: 0 },
  uViewDir: { value: new THREE.Vector3(1, 1, 1).normalize() },
  uFlick: { value: 1 },
  /** Barva oblohy pro odlesky, otisky stop, síla mraků (0–1). */ uSky: { value: new THREE.Color(0x223344) },
  uTrail: { value: black as THREE.Texture },
  uCloud: { value: 0.4 },
  /** Jak je venku mokro (0–1). */ uWet: { value: 0 }
};
/** Lesk: sklo, led a kov mají ve vrcholech záporné „emi“ (−1 = sklo, −0.3 = matný kov). */
const LESK = `
float gGl=0.,gH=0.,gCl=1.,gVo=0.;
`;
const LAMB = THREE.ShaderChunk.lights_lambert_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
  `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  if(gGl>0.){ float sp=pow(saturate(dot(geometryNormal,normalize(directLight.direction+geometryViewDir))),mix(14.,190.,gGl*gGl)); reflectedLight.directDiffuse+=directLight.color*saturate(dotNL*3.)*sp*gGl*mix(.16,1.5,gGl); }`
);
const LFB = THREE.ShaderChunk.lights_fragment_begin.replace(
  'getDirectionalLightInfo( directionalLight, directLight );',
  'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=gCl;'
);
export interface WO {
  color?: THREE.ColorRepresentation;
  grunge?: number;
  snow?: number;
  mask?: boolean;
  /** průhled na hráče: 1 = v domě díra, menší číslo = užší kruh, ve kterém stroj jen zprůhlední */ occl?: boolean | number;
  double?: boolean;
  emiBoost?: number;
  transparent?: boolean;
  opacity?: number;
  defines?: Record<string, any>;
  vert?: string;
  pre?: string;
  decl?: string;
  frag?: string;
  uni?: Record<string, { value: any }>;
  key?: string;
}
/** cutY: nad touto výškou se dům nekreslí · dim: 0 = neviděná místnost, 1 = vidím ji */
export type WMat = THREE.MeshLambertMaterial & {
  u: { uCutY: { value: number }; uDim: { value: number }; uTint: { value: THREE.Color }; uEmi: { value: number } };
};
export function wmat(o: WO = {}): WMat {
  const m = new THREE.MeshLambertMaterial({
    vertexColors: true,
    color: o.color ?? 0xffffff,
    side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    transparent: !!o.transparent,
    opacity: o.opacity ?? 1
  }) as WMat;
  m.u = { uCutY: { value: 1e4 }, uDim: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) }, uEmi: { value: o.emiBoost ?? 1 } };
  const gr = (o.grunge ?? 1).toFixed(3),
    sn = (o.snow ?? 0).toFixed(3),
    key = [
      gr,
      sn,
      o.mask ? 1 : 0,
      +(o.occl || 0),
      o.vert ? o.vert.length : 0,
      o.frag ? o.frag.length : 0,
      o.pre ? o.pre.length : 0,
      o.key || ''
    ].join('|');
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, WU, m.u, o.uni || {});
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float emi; varying float vEmi; varying vec3 vWp; varying vec3 vWn;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vEmi=emi; ${o.vert || ''}`)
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
        vWn=normalize(mat3(modelMatrix)*nn); }`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
      varying float vEmi; varying vec3 vWp; varying vec3 vWn; uniform sampler2D uNoise,uMask; uniform vec3 uSky; uniform vec2 uAur; uniform float uCloud,uWet; ${LESK} uniform vec4 uMaskInfo; uniform float uTime,uSnow,uCutY,uDim,uCutR,uEmi; uniform vec3 uFogCol,uP,uViewDir,uTint;
      ${o.decl || ''}
      vec4 tri3(float k){ vec3 a=abs(vWn); a/=a.x+a.y+a.z; return texture2D(uNoise,vWp.zy*k)*a.x+texture2D(uNoise,vWp.xz*k)*a.y+texture2D(uNoise,vWp.xy*k)*a.z; }`
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
      if(vWp.y>uCutY) discard;
      ${o.occl ? `{ vec3 d=vWp-uP; float t=dot(d,uViewDir); vec3 q=d-uViewDir*t; float r=length(q); if(t>1.2 && r<uCutR*${(+(o.occl || 0)).toFixed(2)} && dot(d.xz,uViewDir.xz)>.55){ float k=${+o.occl < 1 ? `mix(.36,1.,smoothstep(uCutR*${(+o.occl * 0.6).toFixed(3)},uCutR*${(+o.occl).toFixed(2)},r))` : 'smoothstep(uCutR*.86,uCutR,r)'}; if(k<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; } }` : ''}`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      { vec4 a=tri3(.115), b=tri3(.62); float g=${gr}; ${o.pre || ''}
        diffuseColor.rgb*=mix(1.,.66+a.r*.68,g)*mix(1.,.80+b.g*.40,g);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.55,.46),a.a*.55*g);
        diffuseColor.rgb*=mix(1.,.86+.28*b.b,g*.6); gGl=max(gGl,-vEmi); gH+=(b.g*.012+b.b*.008)*g;
        float ksn=0.; float sn=${sn}*uSnow; if(sn>0.){ float up=smoothstep(.45,.85,vWn.y); float k=up*smoothstep(1.-sn*1.25,1.12-sn*.95,a.r*.62+b.r*.38+.12); ksn=k; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.75,.80)*(.86+.2*b.g),k); gGl*=1.-k; gH=mix(gH,.05*smoothstep(0.,1.,k)+a.r*.10+b.g*.012,k); }
        diffuseColor.rgb*=uTint; ${o.frag || ''}
        if(uWet>0.){ float up=smoothstep(.5,.92,vWn.y),pd=up*smoothstep(.50,.64,a.g*.62+a.b*.2+b.r*.14+uWet*.06),w=uWet*(1.-ksn); diffuseColor.rgb*=1.-w*(.20+.20*up); gGl=max(gGl,w*mix(.10+.16*up,.92,pd)); gH*=1.-w*pd*.92; } }`
      )
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*max(vEmi,0.)*uEmi*2.4;`)
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
 { vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1); vec3 g=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2); if(dt!=0.) normal=normalize(abs(dt)*normal-g); }
 gCl=1.-uCloud*smoothstep(.40,.60,texture2D(uNoise,vWp.xz*.0036+vec2(uTime*.0011,uTime*.0005)).r);`
      )
      .replace('#include <lights_lambert_pars_fragment>', LAMB)
      .replace('#include <lights_fragment_begin>', LFB)
      .replace(
        '#include <opaque_fragment>',
        `
      if(uAur.x>.004){ float q=(vWp.x*.8+vWp.z*.55)*.034, n1=texture2D(uNoise,vec2(vWp.x-vWp.z,uAur.y*1.6)*.0046).r, w=q+n1*1.7+sin(uAur.y*.13+(vWp.x-vWp.z)*.05)*.22; float b=pow(.5+.5*sin(w*6.283),4.)*(.35+1.1*texture2D(uNoise,vec2(w*.22,uAur.y*.011)).g); vec3 ac=mix(vec3(.08,.95,.44),vec3(.46,.20,.95),smoothstep(.30,.95,.5+.5*sin(w*2.7+uAur.y*.05))); outgoingLight+=(diffuseColor.rgb*saturate(vWn.y*.7+.3)+vec3(.35*max(gGl,0.)))*ac*b*uAur.x; }
      if(gGl>0.){ float fr=.10+.90*pow(1.-saturate(normal.z),2.6),cl=smoothstep(.36,.66,texture2D(uNoise,gVo>0.?vWp.xz*.0085+vec2(uTime*.0011,uTime*.0007)+gH*.05:vec2(vWp.x-vWp.z,vWp.y*1.4)*.031+vWp.xz*.012).r); outgoingLight+=uSky*gGl*fr*(.35+1.5*cl); }
      ${
        o.mask
          ? `{ vec4 mk=texture2D(uMask,(vWp.xz-uMaskInfo.xy)*uMaskInfo.zw); float vis=mk.r,ex=mk.g; float gl=dot(totalEmissiveRadiance,vec3(.333)); vec3 mem=mix(vec3(dot(outgoingLight,vec3(.3,.59,.11))),outgoingLight,.55)*vec3(.50,.54,.60); float hi=clamp((vWp.y-1.)/16.,0.,1.);
        vec3 unk=uFogCol+mem*(.05+.16*hi)+totalEmissiveRadiance*.35; outgoingLight=mix(mix(unk,mem+totalEmissiveRadiance*.4,ex),outgoingLight,vis); }`
          : ''
      }
      { vec3 em=totalEmissiveRadiance, dl=max(outgoingLight-em,0.); float m=max(dl.r,max(dl.g,dl.b)); /* víc lamp u sebe povrch nespálí do bíla */ if(m>.62) outgoingLight=em+dl*((.62+.62*(1.-exp(-(m-.62)/.62)))/m); }
      outgoingLight*=uDim;
      #include <opaque_fragment>`
      );
  };
  return m;
}

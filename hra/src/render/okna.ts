// Pokoje za rozsvícenými okny. Za sklem není model: shader v každém bodě okna dopočítá,
// kam by paprsek v pokoji dopadl (podlaha, stěna, koberec, stůl, člověk). Stojí to jako obyčejná ploška.
import * as THREE from 'three';
import { WU } from './materials';

const VERT = `
attribute vec3 w1; attribute vec4 w2; attribute vec3 w3;
varying vec3 L; varying vec3 W1; varying vec4 W2; varying vec3 W3; varying vec3 V;
void main(){ L=vec3(uv,0.); W1=w1; W2=w2; W3=w3; vec4 p=modelMatrix*vec4(position,1.); V=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`;

// W1 = šířka okna, výška okna, natočení · W2 = semínko, teplé/studené, nábytek, člověk · W3 = barva světla
const FRAG = `precision highp float;
varying vec3 L; varying vec3 W1; varying vec4 W2; varying vec3 W3; varying vec3 V;
uniform sampler2D uNoise; uniform vec3 D,uCutP,uViewDir; uniform float uTime,uK,uCutY,uCutR,uCutD,uRezY; uniform vec4 uRez;
float h1(float n){ return fract(sin(n*127.1+11.7)*43758.5453); }
vec3 pick(float s,vec3 a,vec3 b,vec3 c,vec3 d){ return s<.25?a:s<.5?b:s<.75?c:d; }

// koberec: lem, medailon a drobný vzor (u, v v rozsahu -1..1)
vec3 rug(vec2 q,float s){
  vec3 base=pick(h1(s+3.),vec3(.42,.07,.05),vec3(.36,.05,.09),vec3(.10,.17,.24),vec3(.30,.12,.04)), alt=vec3(.72,.55,.30);
  vec2 a=abs(q); float e=max(a.x,a.y), m=length(q*vec2(1.,1.5)), z=abs(q.x)+abs(q.y)*1.4;
  float k=step(.80,e)*step(e,.86)+step(.93,e)*.6+(step(.40,z)*step(z,.50))+step(m,.16)+step(.62,z)*step(z,.67)*.7;
  k+=step(.5,fract(q.x*7.))*step(.5,fract(q.y*7.))*.22;
  return mix(base,alt,clamp(k,0.,1.));
}
// kvádr v pokoji: vrací vzdálenost a normálu
vec4 box(vec3 o,vec3 d,vec3 c,vec3 r){
  vec3 m=1./d,n=m*(o-c),k=abs(m)*r,a=-n-k,b=-n+k; float tn=max(max(a.x,a.y),a.z),tf=min(min(b.x,b.y),b.z);
  if(tn>tf||tf<0.) return vec4(1e5); return vec4(tn,-sign(d)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz));
}
void main(){
  if(V.y>uCutY) discard;
  // když hráč stojí za domem, zmizí okna ve stejném kruhu jako zeď (materials.ts, occl)
  if(uCutR*uCutD>.05){ vec3 d=V-uCutP; float t=dot(d,uViewDir),r=length(d-uViewDir*t); if(t>1.2&&r<uCutR*uCutD&&dot(d.xz,uViewDir.xz)>.55&&smoothstep(uCutR*uCutD*.86,uCutR*uCutD,r)<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }
  if(uRez.z>uRez.x&&V.y>uRezY+.06){ vec2 q=V.xz-uViewDir.xz*((V.y-uRezY)/uViewDir.y); float m=min(min(q.x-uRez.x,q.y-uRez.y),min(uRez.z-q.x,uRez.w-q.y)); if(m>-1.4&&smoothstep(-1.4,0.,m)>=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }
  float s=W2.x, warm=W2.y, w=W1.x, h=W1.y;
  vec3 d=W1.z<.5?D:vec3(-D.z,D.y,D.x), o=vec3((L.x-.5)*w,(L.y-.5)*h,0.);
  float fl=-h*.5-.86, ce=h*.5+.36, dp=3.1+h1(s+1.)*.9, xl=-w*.5-.35-h1(s+2.)*.9, xr=w*.5+.35+h1(s+5.)*.9;

  // stěny
  float tb=-dp/d.z, tf=(fl-o.y)/d.y, tx=d.x<0.?(xl-o.x)/d.x:(xr-o.x)/d.x, t=min(tb,min(tf,tx)); vec3 n,p,c;
  p=o+d*t;
  vec3 wall=pick(h1(s+7.),vec3(.50,.40,.22),vec3(.26,.40,.30),vec3(.52,.24,.18),vec3(.28,.36,.46));
  if(t==tf){ n=vec3(0.,1.,0.); float pl=fract(p.x*3.2); c=vec3(.20,.11,.05)*(.8+.4*h1(floor(p.x*3.2)+s))*(.75+.25*smoothstep(.0,.09,pl));
    vec2 q=vec2((p.x-(xl+xr)*.5)/((xr-xl)*.36),(p.z+dp*.46)/(dp*.38)); if(max(abs(q.x),abs(q.y))<1.) c=rug(q,s+9.); }
  else if(t==tx){ n=vec3(-sign(d.x),0.,0.); float st=step(.5,fract(p.z*4.)); c=wall*(.92+.13*st);
    vec2 q=vec2((p.z+dp*.5)/(dp*.33),(p.y-fl-1.42)/.62); if(h1(s+4.)<.62&&max(abs(q.x),abs(q.y))<1.) c=rug(q,s+21.); }
  else { n=vec3(0.,0.,1.); c=wall*(.92+.13*step(.5,fract(p.x*4.)));
    if(h1(s+6.)<.6&&abs(p.x-(xl+xr)*.5+.3)<.55&&p.y<fl+2.) c=vec3(.33,.20,.10)*(.8+.3*step(.5,fract(p.x*2.))); }

  // nábytek: skříň nebo stěna u zadní zdi, stůl, postel
  float sd=d.x<0.?1.:-1., near=sd>0.?xl:xr;
  for(int i=0;i<3;i++){
    vec3 bc,br,k; float q=h1(s+30.+float(i)*3.7);
    if(i==0){ br=vec3(.55+.35*q,.95+.2*q,.26); bc=vec3(mix(xl+br.x,xr-br.x,h1(s+13.)),fl+br.y,-dp+br.z); k=vec3(.29,.17,.08); }
    else if(i==1){ br=vec3(.48,.37,.36); bc=vec3(mix(xl+.9,xr-.8,h1(s+14.)),fl+br.y,-dp*.42); k=vec3(.38,.24,.12); }
    else { br=vec3(.45,.24,.95); bc=vec3(near+sd*.47,fl+br.y,-dp*.56); k=pick(q,vec3(.40,.13,.10),vec3(.16,.22,.30),vec3(.30,.28,.16),vec3(.42,.36,.28)); }
    if(h1(s+40.+float(i))<.28) continue;
    vec4 b=box(o,d,bc,br); if(b.x<t&&b.x>0.){ t=b.x; n=b.yzw; p=o+d*t; c=k*(.85+.3*step(.5,fract((p.x+p.y)*3.1))); if(i==1&&n.y>.5) c=mix(vec3(.72,.68,.58),c,step(.34,max(abs(p.x-bc.x)*.75,abs(p.z-bc.z)))); }
  }
  // člověk: plochá silueta otočená ke kameře, pomalu se houpe nebo přechází
  float who=W2.w, body=0.;
  if(who>0.){ float ph=h1(s+50.)*40., px=mix(xl+.6,xr-.6,h1(s+15.))+(who>1.5?0.:sin(uTime*.13+ph)*.7), pz=-dp*(who>1.5?.62:.5), tp=(pz-o.z)/d.z;
    if(tp<t&&tp>0.){ vec3 q=o+d*tp; float sit=who>1.5?.42:0.; vec2 u=vec2(q.x-px+sin(uTime*.7+ph)*.012,q.y-fl+sit);
      float head=length((u-vec2(0.,1.63))/vec2(.115,.145)), sh=length((u-vec2(0.,1.20))/vec2(.27,.33)), leg=max(abs(u.x)/.19,abs(u.y-.55)/.62);
      if(min(head,min(sh,leg))<1.&&q.y>fl){ body=1.; t=tp; p=q; n=normalize(vec3(-.3,.35,.9)); vec3 coat=pick(h1(s+51.),vec3(.20,.20,.17),vec3(.30,.13,.11),vec3(.17,.22,.27),vec3(.34,.29,.20)); c=head<1.?(u.y>1.68?vec3(.14,.09,.06):vec3(.56,.37,.26)):coat; } } }

  // světlo: lustr u stropu, u studených oken jen televize
  float fk=warm>.5?1.:.62+.38*step(.35,fract(sin(floor(uTime*9.+s*7.)*12.9)*437.5));
  vec3 lp=warm>.5?vec3((xl+xr)*.5,ce-.42,-dp*.46):vec3(mix(xl+.4,xr-.4,h1(s+16.)),fl+.85,-.55), lv=lp-p; float r2=dot(lv,lv), nl=max(0.,dot(n,normalize(lv)));
  vec3 lc=warm>.5?mix(vec3(1.),W3,.62):W3; float lum=(.16+1.5*nl)/(1.+r2*(warm>.5?.50:.85)); if(body>.5) lum*=.55;
  vec3 col=c*lc*lum*(warm>.5?3.6:2.6)*fk;
  if(warm>.5){ float g=length(cross(d,lp-o)); col+=W3*(smoothstep(.13,.05,g)*2.4+.07/(1.+g*g*12.)); }
  else col+=W3*.05;
  // záclona a špinavé sklo
  float cu=h1(s+60.); vec2 g=L.xy; float cs=cu<.55?max(smoothstep(.27,.20,g.x+.018*sin(g.y*9.+s)),smoothstep(.73,.80,g.x+.018*sin(g.y*8.+s))):cu<.72?.72:0.;
  vec3 cc=pick(h1(s+61.),vec3(.62,.38,.19),vec3(.50,.20,.13),vec3(.55,.50,.36),vec3(.33,.36,.25))*lc*(.50+.26*sin(g.x*w*42.+s))*(.55+.7*g.y);
  col=mix(col,cc*(warm>.5?1.:.30)*fk,cs*.92);
  float ice=smoothstep(.42,.75,texture2D(uNoise,vec2(L.x*w,L.y*h)*.35+s*.37).r+max(0.,.30-L.y)*1.5); col=mix(col,W3*.42*lum+.02,ice*.45);
  gl_FragColor=vec4(col*uK,1.);
}`;

/** Popis jednoho okna: střed, natočení (0 = ke kameře vlevo, 1 = vpravo), rozměr, barva a semínko. */
export interface Pokoj {
  x: number;
  y: number;
  z: number;
  n: 0 | 1;
  w: number;
  h: number;
  color: number;
  warm: boolean;
  seed: number;
}

export const pokojMat = () =>
  new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uNoise: WU.uNoise,
      uTime: WU.uTime,
      uCutP: WU.uCutP,
      uCutR: WU.uCutR,
      uCutD: WU.uCutD,
      uRez: WU.uRez,
      uRezY: WU.uRezY,
      uViewDir: WU.uViewDir,
      D: { value: WU.uViewDir.value.clone().negate() },
      uK: { value: 1 },
      uCutY: { value: 1e4 }
    }
  });

/** Jeden kus geometrie pro všechna okna domu. */
export function pokoje(list: Pokoj[], depth = 0.1): THREE.BufferGeometry {
  const n = list.length,
    pos = new Float32Array(n * 18),
    uv = new Float32Array(n * 12),
    w1 = new Float32Array(n * 18),
    w2 = new Float32Array(n * 24),
    w3 = new Float32Array(n * 18),
    c = new THREE.Color();
  list.forEach((o, i) => {
    const a = o.w / 2 - 0.05,
      b = o.h / 2 - 0.05,
      cs = o.n ? 0 : 1,
      sn = o.n ? 1 : 0,
      r = (k: number) => {
        const x = Math.sin((o.seed + k) * 12.9898) * 43758.5453;
        return x - Math.floor(x);
      };
    c.setHex(o.color);
    const who = o.warm ? (r(1) < 0.42 ? 1 : 0) : r(2) < 0.8 ? 2 : 0;
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1]
    ].forEach(([u, v], j) => {
      const q = i * 6 + j;
      pos.set([o.x + u * a * cs - depth * sn, o.y + v * b, o.z - u * a * sn - depth * cs], q * 3);
      uv.set([(u + 1) / 2, (v + 1) / 2], q * 2);
      w1.set([a * 2, b * 2, o.n], q * 3);
      w2.set([o.seed % 997, o.warm ? 1 : 0, 0, who], q * 4);
      w3.set([c.r, c.g, c.b], q * 3);
    });
  });
  const g = new THREE.BufferGeometry(),
    A = (k: string, d: Float32Array, s: number) => g.setAttribute(k, new THREE.BufferAttribute(d, s));
  A('position', pos, 3);
  A('uv', uv, 2);
  A('w1', w1, 3);
  A('w2', w2, 4);
  A('w3', w3, 3);
  g.computeBoundingSphere();
  return g;
}

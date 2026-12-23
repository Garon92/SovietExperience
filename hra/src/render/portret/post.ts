// Obrazové průchody: pozadí, složení, vlasy, dech a sníh, směr štětce, tahy, Kuwahara, dokončení.
const N = /* glsl */ `
float h11(float x){ return fract(sin(x*127.1)*43758.5453); } vec2 h12(float x){ return fract(sin(vec2(x*127.1,x*269.5+1.7))*43758.5453); } uvec4 pcg(uvec4 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z; v^=v>>16u; v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z; return v; }
vec4 h14(float x){ return vec4(pcg(uvec4(floatBitsToUint(x),uint(abs(x)*17.)+3u,7u,11u))>>8u)/16777216.; }
vec4 hi4(int i,float s){ return vec4(pcg(uvec4(uint(i),uint(s*31.)+1u,uint(s*7.)+5u,9u))>>8u)/16777216.; }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(3.1,7.7); a*=.5; } return s; }
float lum(vec3 c){ return dot(c,vec3(.30,.59,.11)); }
#define sst smoothstep
`,
  F = N + 'out vec4 o;\n';
/** Rozostřené pozadí: studená a teplá strana, panelák s okny, mlha, záře ohně. uSide = kde je teplo (−1 vlevo, 1 vpravo). */
const back =
  F +
  /* glsl */ `uniform float uSeed,uSide,uKind,uFire; uniform vec3 uCold,uWarm;
void main(){
  vec2 p=gl_FragCoord.xy/RES,q=vec2(p.x-.5,(p.y-.5)*RES.y/RES.x); float s=uSeed*7.13; float n=fbm(q*2.6+s),n2=fbm(q*6.+s*2.);
  float side=q.x*uSide+(n-.5)*.55; vec3 c=mix(uCold,uWarm*.55,sst(-.25,.40,side))*(.55+.75*n); c*=.75+.5*sst(-.6,.5,q.y);
  if(uKind<.5||uKind>5.5){ // panelák
    vec2 w=q; w.x*=-uSide; w.x+=.03*w.y; float x0=.02,x1=.62,top=.44+.05*h11(s); float b=sst(x0-.02,x0+.02,w.x)*sst(top+.02,top-.02,w.y+.10*w.x); vec3 wall=mix(uCold*.42,uCold*.75,n2)*(.7+.3*sst(-.6,.3,w.y)); vec2 g=vec2((w.x-x0)/.085,(w.y+.7)/.092),id=floor(g),f=fract(g)-.5; float wi=sst(.36,.22,abs(f.x))*sst(.33,.18,abs(f.y)); float r=h21(id+s*3.); vec3 lit=r>.88?vec3(1.0,.55,.20)*.85:r>.82?vec3(.35,.62,1.)*.65:uCold*.12; wall=mix(wall,lit*(.7+.5*h21(id+9.)),wi*.9); wall*=1.-.35*sst(.42,.5,abs(f.x)); c=mix(c,wall,b*.85); c=mix(c,uCold*1.25,sst(.05,-.62,q.y)*.55*(.6+.8*n)); }
  else if(uKind<1.5){ // místnost: pruh světla ze dveří
    vec2 w=q; w.x*=-uSide; float d=sst(.24,.28,w.x)*sst(.48,.44,w.x)*sst(.52,.46,w.y); c=c*.62+uCold*.9*d+uCold*.25*sst(.35,.0,abs(w.x-.36)); c+=uWarm*.06*sst(.5,.9,vn(q*vec2(40.,3.))); }
  else if(uKind<2.5){ // les ve sněhu
    for(int i=0;i<9;i++){ float k=float(i),x=(h11(k*3.1+s)-.5)*1.15,wd=.012+.028*h11(k+s*2.),dp=h11(k*5.+s); float t=sst(wd,wd*.55,abs(q.x-x-.03*sin(q.y*3.+k))); c=mix(c,mix(uCold*.10,uCold*.55,dp),t*.85); } c=mix(c,uCold*1.5,sst(-.18,-.62,q.y)*.6); }
  else if(uKind<3.5){ // tržiště: žárovky a plachty
    c=mix(c,uWarm*.16+uCold*.12,sst(.20,.32,q.y+.05*sin(q.x*9.+s))*.7); for(int i=0;i<7;i++){ float k=float(i); vec2 l=vec2(-.50+k*.17+.04*h11(k+s),.34-.10*sin(k*.9+1.)); float d=length(q-l); c+=vec3(1.,.55,.20)*(sst(.030,.012,d)*1.1+.022/(d*d*40.+.12)); } }
  else if(uKind<4.5){ // štola: výdřeva a lampa
    float r=length(q*vec2(1.,.9)-vec2(0.,-.05)); c*=sst(.75,.1,r)*.9+.12; for(int i=0;i<3;i++){ float k=float(i),R=.62-.15*k; vec2 a=abs(q-vec2(0.,-.05)); float f=max(a.x*1.1,a.y); c=mix(c,vec3(.050,.032,.020)*(1.-.2*k),sst(.030,.018,abs(f-R))*.9); } vec2 l=vec2(-uSide*-.30,.20); float d=length(q-l); c+=vec3(1.,.62,.28)*(sst(.034,.014,d)*1.4+.030/(d*d*26.+.10)); }
  else { // kostel: svíčky
    c*=.55; for(int i=0;i<13;i++){ float k=float(i); vec2 l=vec2((h11(k*1.7+s)-.5)*1.05,-.10+.26*h11(k*4.3+s)-.25*h11(k+3.)); float d=length((q-l)*vec2(1.3,.8)); c+=vec3(1.,.50,.16)*(sst(.020,.006,d)*1.3+.0045/(d*d*22.+.020)); } }
  float fx=length((q-vec2(uSide*.52,-.40))*vec2(1.,.8)); c+=uWarm*uFire*(.34/(fx*fx*7.+.22))*(.55+.8*fbm(q*vec2(5.,3.)-vec2(0.,s)));
  o=vec4(max(c*.52,0.),1.); }`;
const comp =
  F +
  `uniform sampler2D bgT,c0,c1; uniform float uClay; void main(){ ivec2 i=ivec2(gl_FragCoord.xy); vec4 a=texelFetch(c0,i,0); vec3 b=uClay>.5?vec3(.05):texelFetch(bgT,i,0).rgb; if(uClay<.5){ vec2 q=gl_FragCoord.xy/RES; vec3 s=vec3(0.); float n=0.; for(int k=0;k<20;k++){ float a=float(k)*2.4,r=sqrt(float(k)+.5)*3.2*S; s+=texelFetch(bgT,clamp(i+ivec2(cos(a)*r,sin(a)*r),ivec2(0),ivec2(RES)-1),0).rgb; n+=1.; } b=s/n; } o=vec4(mix(b,a.rgb,a.a),1.); }`;
/** Vlasy, vousy, kožešina, obočí: tenké tahy podél směru z G-bufferu, barva z nasvícení u kořene. */
const hair = [
  N +
    /* glsl */ `uniform sampler2D c0,c1,c2,g0; uniform float uSeed; out vec4 vC; out vec2 vU; flat out float vT;
void main(){
  float id=float(gl_InstanceID); vec4 h=hi4(gl_InstanceID,uSeed),h2=hi4(gl_InstanceID,uSeed+300.); vec2 P=h.xy*RES; ivec2 i=ivec2(P); vec4 f=texelFetch(c1,i,0),c=texelFetch(c2,i,0); float t=texelFetch(g0,i,0).w; vC=vec4(0.); vU=vec2(0.); vT=t;
  gl_Position=vec4(2.); if(f.z<.5||h2.x>c.a*(f.z>2.5?1.:1.)) return;
  float K=f.z,L=length(f.xy)*PX*S*(K<1.5?.75+.7*h.z:K<2.5?.55+.9*h.z:.7+.6*h.z); if(L<1.) return; vec2 d=normalize(f.xy+1e-5); float a=(h.w-.5)*(K<1.5?.30:K<2.5?.85:.5)+(vn(P*.040+uSeed)-.5)*(K<1.5?.8:K<2.5?1.1:.3); d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;
  float v=float(gl_VertexID/2)/6.,s=float(gl_VertexID&1)*2.-1.,cu=(h2.y-.5)*(K<1.5?.5:.8); vec2 nn=vec2(-d.y,d.x); float x=v-.08; vec2 q=P+d*L*x+nn*L*cu*x*x; vec2 tg=normalize(d+nn*cu*2.*x),m=vec2(-tg.y,tg.x); float w=S*(K<1.5?.42+.50*h2.z:K<2.5?.36+.52*h2.z:.42+.3*h2.z)*pow(max(1.-v,0.),.55)*sst(-.02,.12,v+.05);
  q+=m*s*(w+.4); vU=vec2(s*(w+.4)/max(w,.01),v); float cl=vn(P*.16/S*2.+3.); float br=(K<2.5?mix(.42,1.65,h2.w*.6+cl*.4):.8+.4*h2.w)*(.72+.55*v); vC=vec4(c.rgb*br,(K<1.5?.80:K<2.5?.72:.75)); gl_Position=vec4(q/RES*2.-1.,0.,1.);
}`,
  F +
    `uniform sampler2D g0; in vec4 vC; in vec2 vU; flat in float vT; void main(){ float t=texelFetch(g0,ivec2(gl_FragCoord.xy),0).w; if(t>0.&&t<vT-.16) discard; float a=vC.a*sst(1.,.55,abs(vU.x))*sst(1.,.75,vU.y); o=vec4(vC.rgb,1.)*a; }`
];
/** Vzduch: opar dechu, sníh, kouř. */
const air =
  F +
  /* glsl */ `uniform sampler2D src,g0; uniform float uSeed,uSide,uSnow,uKind,uFire,uPart; uniform vec3 uBreath,KEYC,uCold,uWarm;
void main(){ vec2 P=gl_FragCoord.xy; vec3 c=texelFetch(src,ivec2(P),0).rgb; bool pred=uPart<1.5,po=uPart!=1.; vec2 q=(P-vec2(RES.x*.5,RES.y*.62))/(S*PX); float t=texelFetch(g0,ivec2(P),0).w;
  if(pred&&uBreath.z>0.){ vec2 b=q-uBreath.xy; float dir=uBreath.x<0.?-1.:1.; b.x*=dir; float x=max(b.x,0.),sp=.10+.42*x; vec2 w=b+vec2(fbm(b*2.2+uSeed*3.)-.5,fbm(b*2.2+uSeed*5.+9.)-.5)*(.25+.55*x); float a=exp(-pow((w.y-.16*x)/sp,2.))*sst(-.12,.25,w.x)*sst(2.1,.5,w.x); a*=.35+1.1*pow(fbm(w*vec2(2.6,3.4)+uSeed),1.4); c+=(uCold*.9+KEYC*.16)*a*uBreath.z; }
  if(po&&uFire>.3) for(int i=0;i<13;i++){ float k=float(i); vec2 l=vec2(uSide*(2.0-2.1*h11(k*2.3+uSeed)*h11(k*7.1+uSeed)),-2.9+4.6*h11(k*5.7+uSeed*3.)); if(t>0.&&h11(k*3.)<.8) continue; float r=.009+.017*h11(k*9.1),an=h11(k*4.7+uSeed)*3.; vec2 e=(q-l)*mat2(cos(an),-sin(an),sin(an),cos(an)); float w=vn(q*60.+k)*.5+.75; c+=vec3(1.,.40,.10)*(sst(r,r*.45,length(e*vec2(1.,.5))*w)*.85+.00030/(dot(e,e)+.0016))*(.25+.9*h11(k+.5))*min(uFire,1.); }
  float lo=sst(-1.9,-3.4,q.y); if(pred) c=mix(c,c*.35,lo*.75);
  if(po&&uSnow>0.) for(int i=0;i<60;i++){ vec4 h=h14(float(i)*1.31+uSeed*11.); vec2 l=(h.xy-vec2(.5,.62))*RES/(S*PX); float r=mix(.008,.040,h.z*h.z*h.z),d=length((q-l)*mat2(.95,.3,-.3,.95)*vec2(1.,.62))*(.75+.5*vn(q*45.+h.xy*90.)); if(t>0.&&h.w<.72&&r<.03) continue; c+=(uCold*1.2+vec3(.10,.10,.11)+KEYC*.10)*sst(r,r*.25,d)*uSnow*(.18+.45*h.w)*(r>.02?.45:1.); }
  o=vec4(max(c,0.),1.); }`;
/** Směr štětce: vyhlazený tenzor struktury, u vlasů jejich směr, v pozadí široké vlny. xy = směr, z = detail, w = maska. */
const flow =
  F +
  /* glsl */ `uniform sampler2D src,c1,g0; uniform float uSeed;
vec3 st(vec2 P,float l){ vec2 e=vec2(exp2(l),0.)*1.2; vec2 r=1./RES; float x=sqrt(lum(textureLod(src,(P+e.xy)*r,l).rgb))-sqrt(lum(textureLod(src,(P-e.xy)*r,l).rgb)),y=sqrt(lum(textureLod(src,(P+e.yx)*r,l).rgb))-sqrt(lum(textureLod(src,(P-e.yx)*r,l).rgb)); return vec3(x*x,y*y,x*y); }
void main(){ vec2 P=gl_FragCoord.xy; vec3 s=vec3(0.); for(int j=-3;j<=3;j++) for(int i=-3;i<=3;i++){ vec2 d=vec2(i,j)*2.6*S; s+=st(P+d,2.)*exp(-dot(vec2(i,j),vec2(i,j))*.14); } float D=sqrt(max(0.,(s.x-s.y)*(s.x-s.y)+4.*s.z*s.z)),l1=.5*(s.x+s.y+D),l2=.5*(s.x+s.y-D),an=l1>1e-7?(l1-l2)/(l1+l2):0.; float th=.5*atan(2.*s.z,s.x-s.y)+1.5708;
  float t=texelFetch(g0,ivec2(P),0).w,bg=t<0.?1.:0.; float a0=.6+2.2*(fbm(P/RES*2.3+uSeed)-.5)*2.; vec2 v=vec2(cos(th),sin(th)),u=vec2(cos(a0),sin(a0)); float k=sst(.12,.45,an)*sst(.00002,.0009,l1); if(dot(u,v)<0.) v=-v; vec2 d=normalize(mix(u,v,mix(k,k*.6,bg))+1e-4); vec4 h=texelFetch(c1,ivec2(P),0); if(h.z>.5&&h.z<2.5) d=normalize(h.xy+1e-4);
  vec3 g=st(P,1.); o=vec4(d,sqrt(g.x+g.y),bg); }`;
const copy = F + `uniform sampler2D src; uniform float uK; void main(){ o=vec4(texelFetch(src,ivec2(gl_FragCoord.xy),0).rgb*uK,1.); }`;
/** Tah štětce: obdélník s vlákny, barva z rozmazané předlohy pod středem tahu. */
const stroke = [
  N +
    /* glsl */ `uniform sampler2D src,flowT,g0,c1; uniform vec2 uL; uniform float uLod,uThr,uSeed; out vec2 vU; flat out vec4 vC; flat out vec2 vS;
void main(){ float id=float(gl_InstanceID); vec4 h=hi4(gl_InstanceID,uSeed),h2=hi4(gl_InstanceID,uSeed+300.); vec2 P=h.xy*RES; vec4 f=textureLod(flowT,P/RES,0.); gl_Position=vec4(2.); vU=vec2(0.); vC=vec4(0.); vS=h2.xy; float bg=f.w,im=texelFetch(c1,ivec2(P),0).w; if(uThr<=0.&&im>.7||im>.93&&h2.y>.25) return; if(f.z<uThr*(.5+h2.z)&&uThr>0.) return;
  float L=uL.x*S*.5*(.6+.8*h.z)*(bg>.5?1.45:1.-.45*im)*(uThr>0.?1.:mix(1.,.62,sst(.01,.05,f.z))),W=uL.y*S*.5*(.65+.7*h.w)*(bg>.5?1.4:1.-.45*im); float a=(h2.w-.5)*.55; vec2 d=mat2(cos(a),-sin(a),sin(a),cos(a))*f.xy,n=vec2(-d.y,d.x);
  vec3 c=textureLod(src,P/RES,uLod).rgb; float t0=texelFetch(g0,ivec2(P),0).w; c*=1.+(h2.x-.5)*.26; c*=vec3(1.+(h2.y-.5)*.10,1.,1.-(h2.y-.5)*.12);
  float v=float(gl_VertexID/2)/6.*2.-1.,s=float(gl_VertexID&1)*2.-1.,cu=(h2.z-.5)*.35; vec2 q=P+d*L*v+n*L*cu*(v*v-.4)+n*s*W; vU=vec2(s,v); vC=vec4(c,(uThr>0.?.62:.88)*(1.-.6*im)); gl_Position=vec4(q/RES*2.-1.,0.,1.); }`,
  F +
    /* glsl */ `in vec2 vU; flat in vec4 vC; flat in vec2 vS; void main(){ float br=vn(vec2(vU.x*5.+vS.x*90.,vU.y*1.3+vS.y*70.)),b2=vn(vec2(vU.x*13.+vS.y*50.,vU.y*2.+vS.x*31.)); float e=sst(1.,.62,abs(vU.x)+(b2-.5)*.4)*sst(1.,.70,abs(vU.y)+(br-.5)*.55); float a=vC.a*e*(.55+.55*br); o=vec4(vC.rgb*(.88+.24*b2),1.)*a; }`
];
/** Anizotropní Kuwahara: osm výsečí protažených podél směru tahu, vyhrává nejklidnější. */
const kuwa =
  F +
  /* glsl */ `uniform sampler2D src,ref,flowT,c1;
void main(){ vec2 P=gl_FragCoord.xy; ivec2 I=ivec2(P); vec4 f=texelFetch(flowT,I,0); vec2 d=f.xy; mat2 R=mat2(d.x,-d.y,d.y,d.x); vec4 M[8]; vec3 V[8]; for(int k=0;k<8;k++){ M[k]=vec4(0.); V[k]=vec3(0.); } vec3 rf=texelFetch(ref,I,0).rgb,sc=texelFetch(src,I,0).rgb;
  const int r=5; for(int j=-r;j<=r;j++) for(int i=-r;i<=r;i++){ vec2 v=R*vec2(i,j)*vec2(.78,1.25)/float(r); float q=dot(v,v); if(q>1.) continue; vec3 c=sqrt(max(texelFetch(src,clamp(I+ivec2(i,j),ivec2(0),ivec2(RES)-1),0).rgb,0.)); float an=atan(v.y,v.x)/6.2831853*8.+8.; int k0=int(floor(an))%8; float fk=fract(an),g=exp(-q*1.6); float w=g*(1.-fk); int k1=(k0+1)%8; M[k0]+=vec4(c,1.)*w; V[k0]+=c*c*w; w=g*fk; M[k1]+=vec4(c,1.)*w; V[k1]+=c*c*w; }
  vec4 s=vec4(0.); for(int k=0;k<8;k++){ if(M[k].w<1e-4) continue; vec3 m=M[k].rgb/M[k].w,v=abs(V[k]/M[k].w-m*m); float w=1./(1.+pow(900.*(v.r+v.g+v.b),3.)); s+=vec4(m,1.)*w; } vec3 k=s.w>0.?s.rgb/s.w:sqrt(sc); k*=k; float dt=sst(.02,.10,f.z),im=texelFetch(c1,I,0).w; o=vec4(mix(k,mix(sc,rf,.45+.40*im),clamp(.26+.26*dt+.42*im,0.,.92)),1.); }`;
const fin =
  F +
  /* glsl */ `uniform sampler2D src; uniform float uSeed,uRaw,uExp; vec3 aces(vec3 x){ x*=.82; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ ivec2 i=ivec2(gl_FragCoord.xy)*int(S); vec2 p=gl_FragCoord.xy/vec2(RES/S); vec3 c=vec3(0.); for(int y=0;y<int(S);y++) for(int x=0;x<int(S);x++) c+=aces(max(texelFetch(src,i+ivec2(x,y),0).rgb,0.)*uExp); c/=S*S; c=pow(c,vec3(1./2.2)); if(uRaw<.5) c=mix(c,c*c*(3.-2.*c),.35);
  if(uRaw<.5){ // plátno, zrno, vinětace, lehké vyblednutí stínů do modra
    vec2 P=gl_FragCoord.xy; float cv=(vn(P*vec2(.9,.25))+vn(P*vec2(.25,.9))-1.)*.030+(h21(P+uSeed)-.5)*.038; float l=lum(c); c+=cv*(.35+l); c=mix(vec3(l),c,.92); c+=vec3(.010,.014,.020)*(1.-l); vec2 v=(p-vec2(.5,.54))*vec2(1.,1.08); c*=1.-.62*sst(.38,.86,length(v)); }
  o=vec4(c,1.); }`;
export const POST: Record<string, string | string[]> = { back, comp, hair, air, flow, copy, stroke, kuwa, fin };

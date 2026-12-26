// Shadery pece: sledování paprsků (PT) a malířské dokončení (KUW, FIN…).
export const VS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;

export const PT = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;
#define PI 3.14159265
uniform sampler2D tB,tT,tA,tO,tC,tM;uniform sampler2DArray tX;uniform highp sampler3D tN,tV;uniform sampler2D tMk;
uniform mat3 uR;uniform vec3 uE;uniform vec4 uW;uniform vec2 uS;uniform int uF,uMode,uMaxB;uniform vec4 uPl;uniform vec3 uPc;uniform float uEnv;
uniform vec3 uLc[4],uLu[4],uLv[4],uLe[4];uniform float uLp[4];uniform vec4 uPt;uniform vec3 uPe;
layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
#define TF(s,i) texelFetch(s,ivec2((i)&2047,(i)>>11),0)
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// ---- náhoda
uvec4 S;
vec4 rnd(){S=S*1664525u+1013904223u;S.x+=S.y*S.w;S.y+=S.z*S.x;S.z+=S.x*S.y;S.w+=S.y*S.z;S^=S>>16u;S.x+=S.y*S.w;S.y+=S.z*S.x;S.z+=S.x*S.y;S.w+=S.y*S.z;return vec4(S>>8)*(1./16777216.);}
// ---- šum
uint H(ivec3 p){uvec3 v=uvec3(p);v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v.x;}
float h1(ivec3 p){return float(H(p)>>8)*(1./16777216.);}
vec3 h3(ivec3 p){uint h=H(p);return vec3(float(h&1023u),float((h>>10)&1023u),float((h>>20)&1023u))*(1./1023.);}
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return textureLod(tN,(i+f+.5)/64.,0.).x;}
float fbm(vec3 p,int o){float a=.5,s=0.,n=0.;for(int i=0;i<o;i++){s+=a*vn(p);n+=a;a*=.5;p=p*2.03+vec3(17.1,9.2,5.7);}return s/n;}
float nrm(float x){return clamp((x-.28)*2.27,0.,1.);}              // roztáhne fbm na celý rozsah
float ridg(vec3 p,int o){float a=.5,s=0.,n=0.;for(int i=0;i<o;i++){s+=a*(1.-abs(2.*vn(p)-1.));n+=a;a*=.5;p=p*2.03+vec3(7.1,19.2,3.7);}return s/n;}
vec3 voro(vec3 p){vec3 f=floor(p);ivec3 i=ivec3(f);f=p-f;float a=9.,b=9.,c=0.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec3 g=ivec3(x,y,z);vec3 h=h3(i+g);vec3 r=vec3(g)+h-f;float d=dot(r,r);if(d<a){b=a;a=d;c=h.x;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),c);}
vec2 vor(vec3 p){return textureLod(tV,p/16.,0.).xy;}   // F1, F2 z předpočítané mřížky
vec2 pl2(vec3 q,vec3 n){vec3 a=abs(n);return a.z>=a.x&&a.z>=a.y?q.xy:a.x>=a.y?q.zy:q.xz;}
// výška povrchu (hrboly)
float hgt(int ty,vec3 q,vec3 n){
 if(ty==1)return fbm(q,4);
 if(ty==2){vec2 v=vor(q);return smoothstep(0.,.3,v.y-v.x)*.8+.2*vn(q*3.);}
 if(ty==3){vec2 p=pl2(q,n);vec2 c=floor(p);float k=mod(c.x+c.y,2.);vec2 s=abs(sin(p*PI));return mix(s.x*(.55+.45*s.y),s.y*(.55+.45*s.x),k)+.25*vn(q*.7);}
 if(ty==4)return fbm(vec3(q.x*.06,q.y,q.z),4);
 if(ty==5)return abs(vn(q)-.5)+.5*abs(vn(q*2.1+4.)-.5)+.25*abs(vn(q*4.3+9.)-.5);
 if(ty==6)return vor(q).x;
 if(ty==7)return fbm(vec3(q.x*.03,q.yz),3);
 if(ty==8)return ridg(q*vec3(1.,1.,1.),3)*.6+ridg(q.zxy*vec3(.35,2.,2.),2)*.4;
 if(ty==9){vec2 p=pl2(q,n);return abs(sin((p.x+p.y)*PI))*abs(sin((p.x-p.y)*PI));}
 if(ty==10)return .5+.5*sin(q.x*PI*2.);
 if(ty==11)return ridg(vec3(q.x*.22,q.y,q.z),4);
 if(ty==12)return .5+.5*sin(length(q.xz)*PI*2.);
 if(ty==13)return smoothstep(.35,.6,vor(q).x)*.7+.3*fbm(q*2.,3);         // póry
 if(ty==14)return .5+.5*sin(q.y*PI*2.);
 return 0.;}
// vzor (podíl druhé barvy)
float patt(int ty,vec3 p,vec3 n,float pc){
 if(ty==1)return smoothstep(.5-pc,.5+pc,nrm(fbm(p,4)));
 if(ty==2){vec2 w=vec2(vn(vec3(p.x*.12,p.y*.5,p.z*.5)),vn(vec3(p.x*.12+9.,p.z*.5,p.y*.5)));float r=length(p.yz*.6+w*1.6);float g=.5+.5*sin(r*6.28+2.*vn(p*vec3(.3,1.,1.)));return clamp(g*.55+.6*nrm(fbm(vec3(p.x*.25,p.y*6.,p.z*6.),3))-.1,0.,1.);}
 if(ty==3){vec2 q=pl2(p,n);vec2 c=floor(q);return mod(c.x+c.y,2.);}
 if(ty==4){vec3 v=voro(p);return v.z;}
 if(ty==5)return smoothstep(.5-pc,.5+pc,nrm(fbm(vec3(p.x,p.y*.09,p.z),4)));
 if(ty==6)return smoothstep(-pc,pc,sin(p.x*PI*2.));
 if(ty==7){vec2 q=pl2(p,n);vec2 s=step(.5,fract(q));return (s.x+s.y)*.5;}
 if(ty==8)return smoothstep(1.-pc,1.,ridg(p,3));
 if(ty==9){vec2 v=vor(p);return smoothstep(pc,0.,v.y-v.x);}
 if(ty==10)return smoothstep(-pc,pc,sin(p.y*PI*2.));
 if(ty==11)return smoothstep(.5-pc,.5+pc,nrm(fbm(vec3(p.x*.12,p.y,p.z),4)));
 return 0.;}
float scr(vec2 p){float m=0.;for(int i=0;i<4;i++){vec2 q=p*(.8+float(i)*.55)+float(i)*vec2(3.7,8.1);ivec3 c=ivec3(floor(q),i*31+5);vec3 h=h3(c),g=h3(c+77);if(g.x>.62)continue;vec2 f=fract(q)-.5-(h.xy-.5)*.5;float a=h.z*3.14159+(i==0?.0:.6);vec2 d=vec2(cos(a),sin(a));float x=dot(f,d),y=dot(f,vec2(-d.y,d.x))+x*x*(g.z-.5)*1.4;m=max(m,smoothstep(.020,.004,abs(y))*smoothstep(.36*g.y+.08,.1*g.y,abs(x))*(.35+.65*g.z));}return m;}
// ---- průsečíky
vec2 bx(vec3 lo,vec3 hi,vec3 ro,vec3 iv){vec3 a=(lo-ro)*iv,b=(hi-ro)*iv,mn=min(a,b),mx=max(a,b);return vec2(max(max(mn.x,mn.y),mn.z),min(min(mx.x,mx.y),mx.z));}
vec3 safe(vec3 d){return 1./mix(d,vec3(1e-9),lessThan(abs(d),vec3(1e-9)));}
bool trace(vec3 ro,vec3 rd,inout float t,out int tri,out vec2 uv){
 vec3 iv=safe(rd);int st[40];int sp=0,cur=0;tri=-1;uv=vec2(0.);
 for(int g=0;g<1500;g++){int b=cur*4;vec4 l0=TF(tB,b),l1=TF(tB,b+1),r0=TF(tB,b+2),r1=TF(tB,b+3);
  vec2 A=bx(l0.xyz,l1.xyz,ro,iv),B=bx(r0.xyz,r1.xyz,ro,iv);bool hl=A.y>=max(A.x,0.)&&A.x<t,hr=B.y>=max(B.x,0.)&&B.x<t;
  for(int s=0;s<2;s++){bool on=s==0?hl:hr;int c=int(s==0?l1.w:r1.w);if(on&&c>0){int f=int(s==0?l0.w:r0.w);for(int i=f;i<f+c;i++){vec3 a=TF(tT,i*3).xyz,e1=TF(tT,i*3+1).xyz,e2=TF(tT,i*3+2).xyz,p=cross(rd,e2);float det=dot(e1,p);if(abs(det)<1e-14)continue;float q=1./det;vec3 k=ro-a;float u=dot(k,p)*q;if(u<0.||u>1.)continue;vec3 m=cross(k,e1);float v=dot(rd,m)*q;if(v<0.||u+v>1.)continue;float tt=dot(e2,m)*q;if(tt>1e-5&&tt<t){t=tt;tri=i;uv=vec2(u,v);}}if(s==0)hl=false;else hr=false;}}
  if(hl&&hr){bool n=A.x<=B.x;if(sp<39)st[sp++]=int(n?r0.w:l0.w);cur=int(n?l0.w:r0.w);}else if(hl)cur=int(l0.w);else if(hr)cur=int(r0.w);else{if(sp==0)break;cur=st[--sp];}}
 return tri>=0;}
// propustnost k světlu; fl=true → sklo a výřezy propouštějí; gB = počítat jen výstupy z hmoty přes hranu (ne protější stěnu tenkého plechu či papíru)
bool gB=false;vec3 gN=vec3(0.);
vec3 vis(vec3 ro,vec3 rd,float tm,bool fl){
 vec3 iv=safe(rd),T=vec3(1.);int st[40];int sp=0,cur=0;
 for(int g=0;g<1500;g++){int b=cur*4;vec4 l0=TF(tB,b),l1=TF(tB,b+1),r0=TF(tB,b+2),r1=TF(tB,b+3);
  vec2 A=bx(l0.xyz,l1.xyz,ro,iv),B=bx(r0.xyz,r1.xyz,ro,iv);bool hl=A.y>=max(A.x,0.)&&A.x<tm,hr=B.y>=max(B.x,0.)&&B.x<tm;
  for(int s=0;s<2;s++){bool on=s==0?hl:hr;int c=int(s==0?l1.w:r1.w);if(on&&c>0){int f=int(s==0?l0.w:r0.w);for(int i=f;i<f+c;i++){vec4 a=TF(tT,i*3),e=TF(tT,i*3+1);vec3 e1=e.xyz,e2=TF(tT,i*3+2).xyz,p=cross(rd,e2);float det=dot(e1,p);if(abs(det)<1e-14)continue;float q=1./det;vec3 k=ro-a.xyz;float u=dot(k,p)*q;if(u<0.||u>1.)continue;vec3 m=cross(k,e1);float v=dot(rd,m)*q;if(v<0.||u+v>1.)continue;float tt=dot(e2,m)*q;
     if(tt>1e-5&&tt<tm&&(!gB||det<0.&&dot(normalize(cross(e1,e2)),gN)>-.72)){if(e.w<.5||!fl)return vec3(0.);int mi=int(a.w);if(e.w<1.5){vec4 c0=texelFetch(tM,ivec2(0,mi),0),ab=texelFetch(tM,ivec2(11,mi),0);float al=texelFetch(tM,ivec2(10,mi),0).w;T*=al<1.?vec3(1.-al*.3):mix(vec3(.86)*exp(-ab.rgb*.22),sqrt(c0.rgb)*.9,ab.w);}
      else{vec2 w0=TF(tA,i*3).zw,w1=TF(tA,i*3+1).zw,w2=TF(tA,i*3+2).zw;vec2 w=w0*(1.-u-v)+w1*u+w2*v;if(textureLod(tX,vec3(w,texelFetch(tM,ivec2(9,mi),0).x),0.).a>.5)return vec3(0.);}}}if(s==0)hl=false;else hr=false;}}
  if(hl&&hr){bool n=A.x<=B.x;if(sp<39)st[sp++]=int(n?r0.w:l0.w);cur=int(n?l0.w:r0.w);}else if(hl)cur=int(l0.w);else if(hr)cur=int(r0.w);else{if(sp==0)break;cur=st[--sp];}}
 return T;}
// ---- okolí a světla
vec3 envB(vec3 d){vec3 c=d*uR;float y=c.y*.5+.5;vec3 e=mix(vec3(.085,.068,.05),vec3(.27,.31,.37),smoothstep(.3,.95,y));e+=vec3(.12,.105,.085)*smoothstep(.1,.9,-c.x*.55+c.y*.35+.35);e*=.55+.45*smoothstep(-.6,.5,c.z+.25*c.y);return e*uEnv;}
vec3 lightE(vec3 d,out float pdf){vec3 e=vec3(0.);pdf=0.;for(int i=0;i<4;i++){float cc=dot(uLc[i],uLc[i]),dc=dot(d,uLc[i]);if(uLp[i]<=0.||dc<=0.)continue;float s=cc/dc;vec3 p=d*s-uLc[i];float uu=dot(uLu[i],uLu[i]),vv=dot(uLv[i],uLv[i]),u=dot(p,uLu[i])/uu,v=dot(p,uLv[i])/vv;if(abs(u)>=1.||abs(v)>=1.)continue;
  float w=smoothstep(1.,.82,abs(u))*smoothstep(1.,.82,abs(v));if(i==0)w*=.25+.75*smoothstep(.02,.055,abs(u))*smoothstep(.02,.055,abs(v+.1));e+=uLe[i]*w;pdf+=uLp[i]*s*s/(4.*sqrt(uu*vv)*dc/sqrt(cc));}return e;}
vec3 lightS(vec4 r,out vec3 d,out float pdf){float a=0.;int k=0;for(int i=0;i<4;i++){a+=uLp[i];if(r.z<a){k=i;break;}}d=normalize(uLc[k]+uLu[k]*(r.x*2.-1.)+uLv[k]*(r.y*2.-1.));return lightE(d,pdf);}
// ---- povrch
struct Surf{vec3 alb;float rough,metal,trans,ior,coat,coatR,alpha;vec3 N,Ng,emi,ab;bool thin;float id;};
vec3 od(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
vec3 cosH(vec3 n,vec2 u){float r=sqrt(u.x),f=6.2831853*u.y;vec3 a=abs(n.z)<.9?normalize(cross(n,vec3(0,0,1))):normalize(cross(n,vec3(1,0,0))),b=cross(n,a);return normalize(a*r*cos(f)+b*r*sin(f)+n*sqrt(max(0.,1.-u.x)));}
#define MT(k) texelFetch(tM,ivec2(k,mi),0)
Surf surf(int tri,vec2 bc,vec3 rd,vec3 P,bool det){
 Surf s;int i3=tri*3;vec4 a=TF(tT,i3);vec4 e1w=TF(tT,i3+1),e2w=TF(tT,i3+2);vec3 e1=e1w.xyz,e2=e2w.xyz;int mi=int(a.w);vec3 w=vec3(1.-bc.x-bc.y,bc);
 vec3 Ng=normalize(cross(e1,e2));vec4 A0=TF(tA,i3),A1=TF(tA,i3+1),A2=TF(tA,i3+2);vec3 N=normalize(od(A0.xy)*w.x+od(A1.xy)*w.y+od(A2.xy)*w.z);if(dot(N,Ng)<0.)N=-N;
 vec2 uv=A0.zw*w.x+A1.zw*w.y+A2.zw*w.z;vec4 O0=TF(tO,i3),O1=TF(tO,i3+1),O2=TF(tO,i3+2);vec3 q=O0.xyz*w.x+O1.xyz*w.y+O2.xyz*w.z,l1=O1.xyz-O0.xyz,l2=O2.xyz-O0.xyz;vec3 ln=cross(l1,l2);
 vec3 vc=TF(tC,i3).rgb*w.x+TF(tC,i3+1).rgb*w.y+TF(tC,i3+2).rgb*w.z;vc=pow(vc,vec3(2.2));
 vec4 m0=MT(0),m1=MT(1),m2=MT(2),m3=MT(3),m4=MT(4),m5=MT(5),m6=MT(6),m7=MT(7),m8=MT(8),m9=MT(9),mA=MT(10),mB=MT(11),mC=MT(12),mD=MT(13);
 s.id=e2w.w;s.alb=m0.rgb*vc;s.rough=m0.a;s.metal=m1.x;s.trans=m1.y;s.ior=m1.z;s.coat=m1.w;s.coatR=m4.z;s.alpha=mA.w;s.emi=mA.rgb*vc;s.ab=mB.rgb;s.thin=mB.w>.5;
 // tečny pro hrboly
 float L1=length(e1);vec3 T=e1/L1;float ta=1./L1;vec3 pp=e2-T*dot(e2,T);float L2=length(pp);vec3 B=pp/L2;float bb=1./L2,ba=-dot(e2,T)*ta*bb;vec3 qT=l1*ta,qB=l1*ba+l2*bb;
 // vzor
 int pt=int(m2.a);if(pt>0)s.alb=mix(s.alb,m2.rgb*vc,patt(pt,q*m3.xyz,ln,mC.w)*m3.w);
 // tónové skvrny (teplo/chlad), malířská nerovnost
 float v1=nrm(fbm(q*1.6+3.,det?3:1)),v2=det?nrm(fbm(q*7.+11.,3)):.5;float va=m5.w;s.alb*=1.+va*((v1-.5)*.9+(v2-.5)*.7);s.alb*=mix(vec3(1.),mix(vec3(.93,.98,1.07),vec3(1.07,1.,.9),v1),va*1.4);s.rough=clamp(s.rough+(v2-.5)*va*.5,.02,1.);
 if(m9.x>=0.){vec4 x=textureLod(tX,vec3(uv,m9.x),0.);if(m9.y<.5){s.alb=mix(s.alb,x.rgb*(1.+va*(v2-.5)),x.a);s.metal*=1.-x.a;s.rough=mix(s.rough,max(s.rough,.55),x.a);}else if(m9.y<1.5)s.alb*=x.rgb;else{s.alb*=x.rgb;s.alpha*=x.a>.5?1.:0.;}}
 vec3 g=vec3(0.);
 if(m9.z>=0.){float e=.0022;vec2 uT=((A1.zw-A0.zw)*ta)*e,uB=((A1.zw-A0.zw)*ba+(A2.zw-A0.zw)*bb)*e;float h0=textureLod(tX,vec3(uv,m9.z),0.).r;g+=(T*(textureLod(tX,vec3(uv+uT,m9.z),0.).r-h0)+B*(textureLod(tX,vec3(uv+uB,m9.z),0.).r-h0))/e*m9.w*.012;}
 if(det){
  int b1=int(m4.x);if(b1>0){vec3 sc=m5.xyz;float mx=max(sc.x,max(sc.y,sc.z)),e=.3/mx;float h0=hgt(b1,q*sc,ln);g+=(T*(hgt(b1,(q+qT*e)*sc,ln)-h0)+B*(hgt(b1,(q+qB*e)*sc,ln)-h0))/.3*m4.y;if(b1==5||b1==11||b1==8||b1==13)s.alb*=.72+.5*clamp(h0,0.,1.);}
  int b2=int(mD.x);if(b2>0){float sc=mD.y,e=.3/sc;float h0=hgt(b2,q*sc+5.,ln);g+=(T*(hgt(b2,(q+qT*e)*sc+5.,ln)-h0)+B*(hgt(b2,(q+qB*e)*sc+5.,ln)-h0))/.3*mD.z;s.alb*=1.+(h0-.5)*mD.z*.8;}
 }
 N=normalize(N-g);
 if(det){
  float n2=nrm(fbm(q*5.5+31.,4)),n3=nrm(fbm(q*2.3+53.,4));
  bool bf=dot(rd,Ng)>0.;vec3 No=bf?-Ng:Ng;vec4 r=rnd();float ed=0.,cv=0.;
  if(m6.x>0.){gB=true;gN=No;ed=1.-vis(P-No*.002,cosH(-No,r.xy),.026,false).x;gB=false;}
  if(m6.w>0.||m7.w>0.)cv=1.-vis(P+No*.002,cosH(No,r.zw),.13,false).x;
  if(m8.w>0.){float k=scr(pl2(q,ln)*3.4)*m8.w*(.4+.6*n3);s.alb=mix(s.alb,m7.rgb,k*.8);s.rough=mix(s.rough,.5,k*.5);N=normalize(N+T*k*.25);}
  if(m6.x>0.){float pw=1.13-m6.x*.42+.2*smoothstep(.74,.5,m6.x),k=max(ed*smoothstep(1.02-m6.x,1.14-m6.x,n2*.7+.45),smoothstep(pw,pw+.03,n2*.5+n3*.62));s.alb=mix(s.alb,m7.rgb*(.75+.5*v2),k);s.metal=mix(s.metal,m6.z,k);s.rough=mix(s.rough,m6.y,k);s.coat*=1.-k;}
  if(mD.w>0.){gB=true;gN=No;vec4 r2=rnd();float R=.035+.03*mD.w,k=1.-vis(P-No*.002,cosH(-No,r2.xy),R,false).x,k2=1.-vis(P-No*.002,cosH(-No,r2.zw),R,false).x;gB=false;k=mD.w>1.?mix(k*k2,max(k,k2),min(1.,mD.w-1.)):k*k2*mD.w;s.alb=mix(s.alb,m7.rgb,k);s.metal=mix(s.metal,1.,k);s.rough=mix(s.rough,m6.y,k);s.coat*=1.-k;}
  if(m7.w>0.){float ru=m7.w,gr=nrm(fbm(q*24.,3)),x=n3*.42+n2*.46+gr*.12+cv*.2+ed*.1,k=smoothstep(1.-ru,1.09-ru,x);vec3 rc=mix(vec3(.040,.018,.011),vec3(.150,.060,.026),gr);rc=mix(rc,vec3(.022,.012,.009),smoothstep(1.16-ru,1.42-ru,x)*.75);s.alb=mix(s.alb,rc,k);s.metal*=1.-k;s.rough=mix(s.rough,.93,k);s.coat*=1.-k;float e=.012;float h0=fbm(q*30.,2);N=normalize(N-k*.35*(T*(fbm((q+qT*e)*30.,2)-h0)+B*(fbm((q+qB*e)*30.,2)-h0))/.36);}
  if(m6.w>0.){float k=m6.w*clamp(cv*(.35+.9*n2)+smoothstep(.62,1.,n3)*.42*(.4+.6*v2),0.,1.);s.alb=mix(s.alb,m8.rgb,k*.85);s.rough=mix(s.rough,.85,k*.7);s.coat*=1.-k*.7;s.metal*=1.-k*.75;}
 }
 vec3 V=-rd;if(!(s.trans>0.&&!s.thin)&&dot(Ng,V)<0.){Ng=-Ng;N=-N;}
 if(s.trans<.5){float nv=dot(N,V);if(nv<.04)N=normalize(N+V*(.04-nv));if(m4.w>0.)s.alb+=mC.rgb*vc*m4.w*pow(1.-max(dot(N,V),0.),2.5);}
 s.N=N;s.Ng=Ng;s.alb=clamp(s.alb,vec3(0.),vec3(.95));return s;}
// ---- odraz světla
float DG(float nh,float a2){float d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
float G1(float nx,float a2){return 2.*nx/(nx+sqrt(a2+(1.-a2)*nx*nx));}
vec3 vndf(vec3 N,vec3 V,float a,vec2 u){vec3 X=abs(N.z)<.9?normalize(cross(N,vec3(0,0,1))):normalize(cross(N,vec3(1,0,0))),Y=cross(N,X);vec3 v=normalize(vec3(a*dot(V,X),a*dot(V,Y),dot(V,N)));
 float f=6.2831853*u.x,z=(1.-u.y)*(1.+v.z)-v.z,st=sqrt(clamp(1.-z*z,0.,1.));vec3 h=vec3(st*cos(f),st*sin(f),z)+v;h=normalize(vec3(a*h.xy,max(h.z,1e-6)));return normalize(X*h.x+Y*h.y+N*h.z);}
void probs(Surf s,float nv,out float pc,out float ps){vec3 F0=mix(vec3(.04),s.alb,s.metal);float fk=pow(1.-nv,5.);float f=lum(F0+(1.-F0)*fk),d=lum(s.alb)*(1.-s.metal);ps=clamp(f/(f+d+1e-4),.12,.95);if(s.metal>.99)ps=1.;pc=s.coat>0.?clamp(s.coat*(.04+.96*fk)*2.,.15,.6):0.;}
vec3 ev(Surf s,vec3 V,vec3 L,out float pdf){float nl=dot(s.N,L),nv=max(dot(s.N,V),1e-3);pdf=0.;if(nl<=0.||dot(s.Ng,L)<=0.)return vec3(0.);vec3 h=normalize(V+L);float nh=max(dot(s.N,h),0.),vh=max(dot(V,h),1e-4),a=max(s.rough*s.rough,.0025),a2=a*a;
 vec3 F0=mix(vec3(.04),s.alb,s.metal),F=F0+(1.-F0)*pow(1.-vh,5.);float D=DG(nh,a2),gv=G1(nv,a2),gl=G1(nl,a2);vec3 f=F*D*gv*gl/(4.*nv*nl)+s.alb*(1.-s.metal)/PI*(1.-F);
 float pc,ps;probs(s,nv,pc,ps);float p=(1.-ps)*nl/PI+ps*D*gv/(4.*nv);
 if(s.coat>0.){float ac=max(s.coatR*s.coatR,.0025),c2=ac*ac,Dc=DG(nh,c2),Fc=s.coat*(.04+.96*pow(1.-vh,5.)),g1=G1(nv,c2);f=f*(1.-Fc)+Dc*g1*G1(nl,c2)*Fc/(4.*nv*nl);p=mix(p,Dc*g1/(4.*nv),pc);}
 pdf=p;return f*nl;}
float frD(float c,float eta){float s2=eta*eta*(1.-c*c);if(s2>=1.)return 1.;float t=sqrt(1.-s2),a=(eta*c-t)/(eta*c+t),b=(c-eta*t)/(c+eta*t);return .5*(a*a+b*b);} // eta=n1/n2
void main(){
 ivec2 px=ivec2(gl_FragCoord.xy);S=uvec4(uvec2(px),uint(uF),uint(px.x*7919+px.y));rnd();vec4 r=rnd();
 vec4 qmc=fract(rnd()*0.+vec4(h3(ivec3(px,3)),h1(ivec3(px,4)))+float(uF)*vec4(.7548776662,.5698402910,.8191725134,.6710436067)); // pěkně rozprostřené vzorky pro první zásah
 vec2 j=uMode==1?vec2(.5):.5+vec2(r.x<.5?sqrt(2.*r.x)-1.:1.-sqrt(2.-2.*r.x),r.y<.5?sqrt(2.*r.y)-1.:1.-sqrt(2.-2.*r.y));
 vec2 uv=(vec2(px)+j)/uS*2.-1.;vec3 ro=uE,rd=uR*normalize(vec3(uW.zw+uv*uW.xy,-1.));
 vec3 L=vec3(0.),T=vec3(1.),ab=vec3(0.);float A=0.,pb=0.;bool prim=true,nee=false;int df=0;vec2 sh=vec2(0.);
 if(uMode==1){o0=vec4(0.,0.,0.,1e3);o1=vec4(0.,0.,0.,-1.);for(int i=0;i<5;i++){float t=1e8;int tri;vec2 bc;if(!trace(ro,rd,t,tri,bc))break;vec3 P=ro+rd*t;Surf s=surf(tri,bc,rd,P,false);if(s.alpha<.5){ro=P+rd*1e-3;continue;}o0=vec4(s.N*uR,dot(P-uE,uR*vec3(0.,0.,-1.)));o1=vec4(s.alb,s.id);break;}return;}
 {bool bg=true;for(int k=0;k<9&&bg;k++)bg=texelFetch(tMk,clamp(px+ivec2(k%3-1,k/3-1)*2,ivec2(0),ivec2(uS)-1),0).a<-.5;
  if(bg){o0=vec4(0.);o1=vec4(0.);if(((px.x+px.y*2+uF)&3)!=0)return;float dn=dot(rd,uPl.xyz),tp=dn<-1e-5?(uPl.w-dot(ro,uPl.xyz))/dn:-1.;if(tp<0.||tp>1e6)return;vec3 P=ro+rd*tp+uPl.xyz*1e-3,d;if(dot(P,P)>40.){o1=vec4(1.,1.,0.,1.);return;}float pd;vec4 u=rnd();vec3 e=lightS(vec4(qmc.xy,u.z,0.),d,pd);float k=pd>0.?lum(e)*max(dot(uPl.xyz,d),0.)/pd:0.;sh.y=k;if(k>0.)sh.x=k*lum(vis(P,d,1e8,true));vec3 g=cosH(uPl.xyz,qmc.zw);float b=lum(envB(g))*PI;sh.y+=b;sh.x+=b*lum(vis(P,g,1e8,true));o1=vec4(sh,0.,1.);return;}}
 for(int i=0;i<14;i++){
  float t=1e8;int tri;vec2 bc;bool h=trace(ro,rd,t,tri,bc);float dn=dot(rd,uPl.xyz),tp=dn<-1e-5?(uPl.w-dot(ro,uPl.xyz))/dn:1e9;if(tp<1e-4)tp=1e9;
  bool pl=tp<t&&tp<1e6;if(ab.x+ab.y+ab.z>0.&&(h||pl))T*=exp(-ab*min(t,tp));
  if(!h&&!pl){float lp;vec3 e=lightE(rd,lp);L+=T*(envB(rd)+e*(nee?pb*pb/(pb*pb+lp*lp):1.));break;}
  vec3 V=-rd,P;Surf s;bool first=prim;
  if(pl){P=ro+rd*tp;
   if(prim){vec3 n=uPl.xyz,d;P+=n*1e-3;float pd;vec4 u=rnd();vec3 e=lightS(vec4(qmc.xy,u.z,0.),d,pd);float c=max(dot(n,d),0.),k=pd>0.?lum(e)*c/pd:0.;sh.y+=k;if(k>0.)sh.x+=k*lum(vis(P,d,1e8,true));vec3 g=cosH(n,qmc.zw);float b=lum(envB(g))*PI;sh.y+=b;sh.x+=b*lum(vis(P,g,1e8,true));break;}
   s.alb=uPc;s.rough=1.;s.metal=0.;s.trans=0.;s.coat=0.;s.coatR=1.;s.alpha=1.;s.N=s.Ng=uPl.xyz;s.emi=vec3(0.);s.thin=false;s.ab=vec3(0.);s.ior=1.5;
  }else{P=ro+rd*t;s=surf(tri,bc,rd,P,first);vec4 q=rnd();if(q.x>=s.alpha){ro=P+rd*2e-3;continue;}if(prim){A=1.;prim=false;}L+=T*s.emi;if(s.alpha<1.)break;
   if(q.y<s.trans){vec3 n=dot(rd,s.N)<0.?s.N:-s.N;float c=clamp(-dot(rd,n),1e-3,1.);nee=false;
    if(s.thin){float F=frD(c,1./s.ior);F=2.*F/(1.+F);if(q.z<F){rd=reflect(rd,n);ro=P+n*2e-3;}else{T*=pow(s.alb,vec3(min(.75/c+.25,5.)));ro=P+rd*2e-3;}}
    else{bool en=dot(rd,s.Ng)<0.;float eta=en?1./s.ior:s.ior;if(s.rough>.03){n=vndf(n,-rd,s.rough*s.rough,rnd().xy);c=clamp(-dot(rd,n),1e-3,1.);}float F=frD(c,eta);vec3 o=refract(rd,n,eta);if(q.z<F||dot(o,o)<.1){rd=reflect(rd,n);ro=P+(en?s.Ng:-s.Ng)*1e-3;}else{rd=normalize(o);ro=P+(en?-s.Ng:s.Ng)*1e-3;ab=en?s.ab:vec3(0.);T*=en?s.alb:vec3(1.);}}
    continue;}
  }
  if(df>=uMaxB)break;df++;
  vec3 Po=P+s.Ng*1.5e-3;
  {vec3 d;float lp,p2;vec4 u=rnd();if(first)u.xy=qmc.xy;vec3 e=lightS(u,d,lp);if(lp>0.&&e.x+e.y+e.z>0.){vec3 f=ev(s,V,d,p2);if(p2>0.&&f.x+f.y+f.z>1e-5)L+=T*f*e*vis(Po,d,1e8,true)*lp/(lp*lp+p2*p2);}}
  if(uPe.x>0.){vec3 d=uPt.xyz-P;float l=length(d);d/=l;float p2;vec3 f=ev(s,V,d,p2);if(p2>0.)L+=T*min(f,vec3(3.))*uPe/(l*l+uPt.w)*vis(Po,d,l-.03,true);}
  float nv=max(dot(s.N,V),1e-3),pc,ps;probs(s,nv,pc,ps);vec4 u=rnd();if(first)u.xy=qmc.zw;vec3 d;
  if(u.z<pc)d=reflect(-V,vndf(s.N,V,max(s.coatR*s.coatR,.0025),u.xy));else if(u.w<ps)d=reflect(-V,vndf(s.N,V,max(s.rough*s.rough,.0025),u.xy));else d=cosH(s.N,u.xy);
  float p;vec3 f=ev(s,V,d,p);if(p<1e-6)break;T*=f/p;pb=p;nee=true;rd=d;ro=Po;
  if(df>1){float k=clamp(max(T.x,max(T.y,T.z)),.05,1.);if(rnd().x>k)break;T/=k;}
 }
 if(any(isnan(L))||any(isinf(L)))L=vec3(0.);float m=max(L.x,max(L.y,L.z));if(m>14.)L*=14./m;
 o0=vec4(L,A);o1=vec4(sh,0.,1.);
}`;

const H = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
layout(location=0) out vec4 o0;
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
// světlo → barvy obrazovky (premultiplikované, gama)
export const TONE =
  H +
  `uniform sampler2D tC;uniform float uN,uX;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec4 c=texelFetch(tC,ivec2(gl_FragCoord.xy),0)/uN;vec3 x=c.rgb/max(c.a,1e-4)*uX;vec3 y=aces(x);float l=lum(x);y=mix(y,aces(vec3(l))*x/max(l,1e-4),.35);o0=vec4(pow(clamp(y,0.,1.),vec3(1./2.2))*c.a,c.a);}`;
// tenzor struktury: kam jdou tahy štětce
export const TENS =
  H +
  `uniform sampler2D tI;vec3 G(ivec2 p){vec4 c=texelFetch(tI,clamp(p,ivec2(0),textureSize(tI,0)-1),0);return c.rgb+(1.-c.a)*vec3(.42,.36,.28);}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);
#define A(x,y) G(p+ivec2(x,y))
vec3 u=(-A(-1,-1)-2.*A(-1,0)-A(-1,1)+A(1,-1)+2.*A(1,0)+A(1,1))/4.,v=(-A(-1,-1)-2.*A(0,-1)-A(1,-1)+A(-1,1)+2.*A(0,1)+A(1,1))/4.;o0=vec4(dot(u,u),dot(u,v),dot(v,v),1.);}`;
export const BLUR =
  H +
  `uniform sampler2D tI;uniform vec2 uD;uniform float uG;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(tI,0)-1;vec4 s=vec4(0.);float n=0.;int r=int(ceil(uG*2.6));for(int i=-r;i<=r;i++){float w=exp(-.5*float(i*i)/(uG*uG));s+=w*texelFetch(tI,clamp(p+ivec2(uD)*i,ivec2(0),m),0);n+=w;}o0=s/n;}`;
// anizotropní Kuwahara (Kyprianidis) – ploché tahy, ostré hrany
export const KUW =
  H +
  `uniform sampler2D tI,tS;uniform float uR;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),mxs=textureSize(tI,0)-1;vec4 c0=texelFetch(tI,p,0);vec3 g=texelFetch(tS,p,0).xyz;float dl=sqrt(max((g.x-g.z)*(g.x-g.z)+4.*g.y*g.y,0.)),l1=.5*(g.x+g.z+dl),l2=.5*(g.x+g.z-dl);vec2 v=vec2(l1-g.x,-g.y);vec2 d=dot(v,v)>1e-12?normalize(v):vec2(0.,1.);float An=l1+l2>1e-9?(l1-l2)/(l1+l2):0.;
 float a=uR*clamp(1.+An,.5,2.),b=uR*clamp(1./(1.+An),.5,2.);float cs=d.x,sn=d.y;mat2 SR=mat2(.5/a*cs,-.5/b*sn,.5/a*sn,.5/b*cs);int mx=int(ceil(sqrt(a*a*cs*cs+b*b*sn*sn))),my=int(ceil(sqrt(a*a*sn*sn+b*b*cs*cs)));
 vec4 m[8];vec3 s[8];for(int k=0;k<8;k++){m[k]=vec4(0.);s[k]=vec3(0.);}float ze=2./uR,zc=.58,et=(ze+cos(zc))/(sin(zc)*sin(zc));
 for(int j=-my;j<=my;j++)for(int i=-mx;i<=mx;i++){vec2 q=SR*vec2(i,j);if(dot(q,q)>.25)continue;vec4 t=texelFetch(tI,clamp(p+ivec2(i,j),ivec2(0),mxs),0);if(t.a<.02)continue;vec3 c=t.rgb/t.a;float w[8];float x=ze-et*q.x*q.x,y=ze-et*q.y*q.y,z,su=0.;
  z=max(0.,q.y+x);w[0]=z*z;z=max(0.,-q.x+y);w[2]=z*z;z=max(0.,-q.y+x);w[4]=z*z;z=max(0.,q.x+y);w[6]=z*z;vec2 e=.70710678*vec2(q.x-q.y,q.x+q.y);x=ze-et*e.x*e.x;y=ze-et*e.y*e.y;z=max(0.,e.y+x);w[1]=z*z;z=max(0.,-e.x+y);w[3]=z*z;z=max(0.,-e.y+x);w[5]=z*z;z=max(0.,e.x+y);w[7]=z*z;
  for(int k=0;k<8;k++)su+=w[k];float gg=exp(-3.125*dot(q,q))/max(su,1e-6)*t.a;for(int k=0;k<8;k++){float f=w[k]*gg;m[k]+=vec4(c*f,f);s[k]+=c*c*f;}}
 vec4 o=vec4(0.);for(int k=0;k<8;k++){if(m[k].w<1e-5)continue;vec3 u=m[k].rgb/m[k].w,r=abs(s[k]/m[k].w-u*u);float f=1./(1.+pow(9000.*(r.r+r.g+r.b),4.));o+=vec4(u*f,f)*min(1.,m[k].w*60.);}
 vec3 r=o.w>0.?o.rgb/o.w:(c0.a>0.?c0.rgb/c0.a:vec3(0.));o0=vec4(r*c0.a,c0.a);}`;
// složení: malba + detail, místní kontrast, tmavší hrany, tahy, stín
export const FIN =
  H +
  `uniform sampler2D tI,tK,tL,tS,tSh,tG,tGi;uniform float uPaint,uLoc,uEdge,uBr,uShN,uSat,uSeed;
float eg(ivec2 p){vec4 a=texelFetch(tG,p,0);float i0=texelFetch(tGi,p,0).a;if(i0<-.5)return 0.;float e=0.;ivec2 m=textureSize(tG,0)-1;for(int k=0;k<8;k++){float an=float(k)*.7854;ivec2 q=clamp(p+ivec2(round(vec2(cos(an),sin(an))*1.6)),ivec2(0),m);vec4 b=texelFetch(tG,q,0);float i1=texelFetch(tGi,q,0).a;if(i1<-.5){e+=.85;continue;}float dz=b.w-a.w;e+=smoothstep(.02,.07,-dz)*.9;e+=smoothstep(.45,1.1,length(a.xyz-b.xyz))*.35;e+=(i0!=i1?.22:0.);}return clamp(e/3.,0.,1.);}
void main(){vec2 fc=gl_FragCoord.xy;ivec2 p=ivec2(fc),mm=textureSize(tI,0)-1;vec4 o=texelFetch(tI,p,0),k=texelFetch(tK,p,0),bl=texelFetch(tL,p,0);vec4 out0=vec4(0.);
 if(o.a>.003){vec3 c=o.rgb/o.a,kk=k.rgb/max(k.a,1e-3),lb=bl.rgb/max(bl.a,1e-3);
  c=mix(c,kk,uPaint);c+=(c-lb)*uLoc;
  // vlákna štětce podél tvaru
  vec3 g=texelFetch(tS,p,0).xyz;float dl=sqrt(max((g.x-g.z)*(g.x-g.z)+4.*g.y*g.y,0.));vec2 v=vec2(.5*(g.x+g.z+dl)-g.x,-g.y);vec2 d=dot(v,v)>1e-12?normalize(v):vec2(.7,.7);d=vec2(-d.y,d.x);d=vec2(d.y,-d.x);
  float n=0.,wn=0.;for(int i=-9;i<=9;i++){vec2 q=fc+d*float(i)*1.7;float w=1.-abs(float(i))/10.;n+=w*(vn2(q*.42+uSeed)*.6+vn2(q*.19+7.+uSeed)*.4);wn+=w;}n=n/wn-.5;
  float l=lum(c);c*=1.+n*uBr*(1.2-l);c+=(h21(fc+uSeed*17.)-.5)*.022;
  // hrany
  float e=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)e+=eg(clamp(p+ivec2(x,y),ivec2(0),mm));e/=9.;e*=.65+.7*vn2(fc*.05+uSeed);c*=1.-clamp(e*uEdge,0.,.85);
  // barvy: S-křivka, teplá světla, studené stíny
  c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.38);l=lum(c);c=mix(vec3(l),c,uSat);c+=vec3(.012,.004,-.012)*smoothstep(.35,.9,l)+vec3(-.004,0.,.008)*(1.-smoothstep(0.,.35,l));c=max(c,vec3(.018,.015,.013));
  out0=vec4(clamp(c,0.,1.)*o.a,o.a);}
 vec2 q=fc/vec2(mm+1)*2.-1.;vec4 s=texelFetch(tSh,p,0);float bh=1.-clamp(s.x/max(s.y,1e-5),0.,1.);
 vec2 q4=q*q;float vg=smoothstep(1.,.52,sqrt(q4.x*q4.x+q4.y*q4.y));float sa=clamp(pow(bh,1.25)*.95,0.,.82)*vg*(1.-out0.a);out0+=vec4(vec3(.055,.038,.026)*sa,sa);
 o0=out0;}`;
export const DOWN =
  H +
  `uniform sampler2D tI;uniform float uK;uniform vec2 uO;float lz(float x){x=abs(x);if(x<1e-4)return 1.;if(x>=2.)return 0.;float a=3.14159265*x;return 2.*sin(a)*sin(a*.5)/(a*a);}
void main(){vec2 c=gl_FragCoord.xy*uK;ivec2 m=textureSize(tI,0)-1;vec4 s=vec4(0.);float n=0.;int r=int(uK*2.);for(int y=-r;y<r;y++)for(int x=-r;x<r;x++){vec2 q=floor(c)+vec2(x,y)+.5;vec2 d=(q-c)/uK;float w=lz(d.x)*lz(d.y);ivec2 i=ivec2(q);if(i.x<0||i.y<0||i.x>m.x||i.y>m.y)continue;s+=w*texelFetch(tI,i,0);n+=w;}s/=n;s=clamp(s,0.,1.);o0=vec4(s.a>.002?clamp(s.rgb/s.a,0.,1.):vec3(0.),s.a);}`;

// jednorázové naplnění 3D textur: bílý šum 64³ a Voroného vzdálenosti 128³ (16 buněk)
export const FILLN = `#version 300 es
precision highp float;precision highp int;uniform int uZ,uK;layout(location=0) out vec4 o0;
uint H(ivec3 p){uvec3 v=uvec3(p);v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v.x;}
vec3 h3(ivec3 p){uint h=H(p&15);return vec3(float(h&1023u),float((h>>10)&1023u),float((h>>20)&1023u))*(1./1023.);}
void main(){ivec3 c=ivec3(ivec2(gl_FragCoord.xy),uZ);if(uK==0){o0=vec4(float(H(c)>>8)*(1./16777216.),0.,0.,1.);return;}
 vec3 p=(vec3(c)+.5)/8.,f=floor(p);ivec3 i=ivec3(f);f=p-f;float a=9.,b=9.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec3 g=ivec3(x,y,z);vec3 r=vec3(g)+h3(i+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}o0=vec4(sqrt(a),sqrt(b),0.,1.);}`;

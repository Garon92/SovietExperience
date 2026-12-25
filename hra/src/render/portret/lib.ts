// Stavebnice poprsí v GLSL. Jednotka = 10 cm, počátek = střed hlavy, +Z k divákovi, +Y nahoru, vše v prostoru hlavy (p) nebo těla (b).
const common = /* glsl */ `
#define PI 3.14159265
float gId; vec3 gV; const vec3 NECK=vec3(0.,-1.20,-.28);
float h11(float x){ return fract(sin(x*127.1)*43758.5453); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return vn(p)*.55+vn(p*2.1+3.1)*.28+vn(p*4.3+7.7)*.17; }
float el(vec3 p,vec3 r){ float a=length(p/r),b=length(p/(r*r)); return a*(a-1.)/max(b,1e-4); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float cap(vec3 p,vec3 a,vec3 b,float ra,float rb){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(ra,rb,h); }
float bx(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cy(vec3 p,float r,float h,float k){ vec2 d=vec2(length(p.xz)-r+k,abs(p.y)-h+k); return min(max(d.x,d.y),0.)+length(max(d,0.))-k; }
mat2 r2(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
vec2 U(vec2 a,vec2 b){ return a.x<b.x?a:b; }
float gs(float x,float s){ return exp(-x*x/(s*s)); }
#define sst smoothstep
`;
const head = /* glsl */ `
const vec3 EC=vec3(.315,-.005,.655);
float lidUp(float x){ return (.064*EO)*(1.-x*x*.92); } float lidLo(float x){ return (-.053*sqrt(EO+.05))*(1.-x*x*.95); }
float neckS(vec3 p,vec3 b){ vec3 q=vec3(abs(p.x),p.yz),c=vec3(abs(b.x),b.yz); float d=cap(q,vec3(0.,-.55,-.24),vec3(0.,-1.35,-.27),.46+.06*FAT,.48+.08*FAT); d=smin(d,cap(q,vec3(.44,-.45,-.22),vec3(.13,-1.60,.12),.10,.09),.14); d=smin(d,cap(c,vec3(0.,-1.2,-.30),vec3(0.,-2.1,-.42),.50+.07*FAT,.66),.2); return d; }
/** Hlava: x = vzdálenost, y = 1 kůže / 2 oko. */
vec2 head(vec3 p){
  vec3 q=vec3(sqrt(p.x*p.x+.0007)/FW,p.y,p.z);
  float d=el(q-vec3(0.,.36,-.12),vec3(.755,.79,.94));
  if(d>1.1) return vec2(d-.3,1.);
  d=smin(d,el(q-vec3(0.,.31,.26),vec3(.605,.60,.60)),.22);
  d=smin(d,el(q-vec3(0.,-.34,.21),vec3(.525+.09*FAT,.76,.60)),.24);
  d=smin(d,cap(q,vec3(.49*JW+.06*FAT,-.52,-.04),vec3(.15*JW,-1.0,.59),.115+.09*FAT,.125+.03*FAT),.20);
  d=smin(d,cap(q,vec3(.60,-.08,.10),vec3(.50*JW,-.54,.06),.115,.125+.05*FAT),.20);
  d=smin(d,el(q-vec3(0.,-1.0,.69),vec3(.19*JW,.145*CH,.165+.03*(CH-1.))),.13);
  if(FAT>.3) d=smin(d,el(q-vec3(0.,-1.02,.28),vec3(.42,.20,.42)*FAT),.25);
  d=smin(d,cap(q,vec3(.40,-.12,.61),vec3(.665,-.04,.08),.125+.028*EPI,.080+.018*EPI),.16);
  d=smin(d,el(q-vec3(.35,-.38,.59),vec3(.21,.23,.20)*(1.+.25*FAT-.25*CK)),.16);
  if(CK>0.) d=smax(d,-el(q-vec3(.66,-.52,.66),vec3(.17,.30,.40)*(.7+.5*CK)),.34*CK+.01);
  // nadočnicové oblouky, očnice
  d=smin(d,cap(q,vec3(.06,.185,.835),vec3(.48,.205,.645),.085*BR,.078*BR),.14);
  d=smax(d,-el(q-vec3(.318,.000,.905),vec3(.200,.125,.200)),.11);
  d=smax(d,-el(q-vec3(.100,.02,.92),vec3(.060,.11,.115)),.11);
  // víčka
  vec3 e=q-EC; e.y-=(.012+SL)*(e.x/.155); float x=clamp(e.x/.158,-1.2,1.2),up=lidUp(x),lo=lidLo(x),re=length(e);
  float lid=smax(re-.157,-max(e.y-up,lo-e.y),.012);
  d=smin(d,lid,.045);
  d=smax(d,-(length(vec2(e.y-up-.045,re-.172))-.012),.028);
  if(BT>0.) d=smin(d,el(e-vec3(.01,-.125,.090),vec3(.15,.045,.055)*BT),.05);
  // stepní oko: plné horní víčko, které překrývá vnitřní koutek
  if(EPI>0.){ d=smin(d,cap(e,vec3(-.150,.018,.150),vec3(.015,.098,.172),.026*EPI,.020*EPI),.045); d=smin(d,cap(e,vec3(.015,.098,.172),vec3(.165,.060,.055),.020*EPI,.014*EPI),.045); }
  // nos
  float ny=-.28*NL; float n=cap(q,vec3(0.,.15,.785-.040*EPI),vec3(0.,ny+.06,.975),.070*NW,.088*NW);
  n=smin(n,el(q-vec3(0.,-.06*NL,.915+NB*.05),vec3(.066*NW,.10,.06)),.08);
  n=smin(n,el(q-vec3(0.,ny,.995),vec3(.102*NW,.094,.102)),.08);
  n=smin(n,el(q-vec3(.112*NW,ny-.032,.905),vec3(.070*NW,.066,.100)),.055);
  n=smax(n,-el(q-vec3(.056*NW,ny-.098,.955),vec3(.031*NW,.032,.055)),.03);
  d=smin(d,n,.10);
  // ústa
  float my=-.665; vec3 m=q; m.y-=MC*.05*(q.x*q.x*9.); d=smin(d,el(m-vec3(0.,my+.03,.69),vec3(.30,.26,.225)),.15);
  d=smax(d,-(cap(q,vec3(0.,ny-.13,.965),vec3(0.,my+.09,.955),.014,.022)),.045);
  d=smin(d,el(m-vec3(.085*MW,my+.044,.870),vec3(.172*MW,.034+.012*LF,.045+.018*LF)),.035);
  d=smin(d,el(m-vec3(0.,my-.050,.862),vec3(.195*MW,.042+.013*LF,.055+.018*LF)),.035);
  d=smax(d,-el(m-vec3(0.,my+.004-.010*cos(m.x*17.),.955),vec3(.285*MW,.0085,.10)),.020);
  d=smax(d,-(length(m-vec3(.300*MW,my-.006,.810+.04*(1.-MW)))-.024*AGE+.006*max(0.,1.-AGE*2.)),.02+.04*min(AGE,1.));
  d=smax(d,-el(m-vec3(0.,my-.168,.955),vec3(.13,.030,.07)),.09);
  // rýha od nosu k ústům
  d=smax(d,-(cap(q,vec3(.175*NW,ny-.02,.925),vec3(.370*MW,my-.03,.800+.05*(1.-MW)),.012-.05*max(0.,.35-AGE),.014-.06*max(0.,.35-AGE))),.035+.05*AGE);
  if(AGE>.5) d=smax(d,-(cap(q,vec3(.33,my-.05,.80),vec3(.29,-.93,.76),.006,.010)),.06*AGE);
  // stáří: povislé tváře u čelisti, propadlé spánky, víčko přeložené přes koutek
  if(AGE>.7){ float o=clamp(AGE*1.1-.5,0.,1.2); d=smin(d,el(q-vec3(.405*JW,-.80,.50),vec3(.150,.135,.170)*(.55+.55*o)*(1.-.42*CK)),.13+.05*CK); d=smax(d,-el(q-vec3(.82,.27,.34),vec3(.17,.24,.30)*(.4+.6*o)),.20);
    d=smin(d,cap(q,vec3(.24,.122,.800),vec3(.475,.040,.668),.012+.010*o,.016+.018*o),.05); }
  // uši
  vec3 a=q-vec3(.765,-.04,-.12); a.yz*=r2(.20); a.xz*=r2(-.35); float er=el(a,vec3(.055,.285,.170)); er=smax(er,-el(a-vec3(.055,.02,.02),vec3(.050,.19,.105)),.04); er=smin(er,el(a-vec3(.01,-.03,.075),vec3(.045,.07,.035)),.04); d=smin(d,er,.05);
  float ey=re-.132; return ey<d?vec2(ey,2.):vec2(d,1.);
}
`;
const wear = /* glsl */ `
float fold(vec3 b,float s){ float x=abs(b.x),n=vn(b*vec3(.9,.7,.9)+s*1.7),m=vn(b*1.7+s*3.1),u=x*1.7+b.y*.62+n*1.5+s,v=b.y*1.25-x*.75+m*1.2+s*2.; float a=.5+.5*sin(u*3.3),c=.5+.5*sin(v*3.9); a*=a; c*=c; return (a*.085*(.4+n)+c*.060*(.3+m))+(fbm(b*2.6+s)-.5)*.07; }
/** Trup s rameny a pažemi, k = tloušťka oblečení. */
float torso(vec3 b,float k){ vec3 q=vec3(abs(b.x),b.yz); float d=el(q-vec3(0.,-3.5,-.35),vec3(1.80,1.80,1.12)); d=smin(d,cap(q,vec3(.42,-1.80,-.45),vec3(1.88,-2.20,-.42),.38,.48),.55); d=smin(d,cap(q,vec3(1.98,-2.35,-.40),vec3(2.34,-4.8,-.25),.48,.42),.20); return d-k; }
/** Prošívaný vatník: svislé kanálky, zvrásněné švy, všitý rukáv, légа s knoflíky. */
float quilt(vec3 b){ float x=b.x+.03*sin(b.y*2.6)+.02*vn(b*3.),w=abs(sin(PI*x/.40)),ax=abs(b.x); float h=.075*pow(w,.60)+(fbm(b*1.7)-.5)*.15+.012*(1.-w)*sin(b.y*27.+6.*vn(b*4.))+(vn(b*vec3(2.4,5.,2.4))-.5)*.035*w; return h-.07*gs(ax-1.70+.16*(b.y+2.1),.05); }
float lega(vec3 b,float t,float w){ return smax(t-.045-.02*vn(b*5.),abs(b.x-.04)-w,.03); }
float knof(vec3 b,float t,float x,float y0,float dy,float r){ float k=clamp(floor((y0-b.y)/dy+.5),0.,3.),e=length(vec2(b.x-x,b.y-y0+k*dy)); return smax(t-.085,e-r,.02); }
/** Stojáček: a = poloměr, h = půlvýška, op = rozevření vpředu. */
float stand(vec3 b,float y,float h,float a,float th,float op){ vec3 c=b-vec3(0.,y,-.30); c.y+=.20*c.z; float r=length(c.xz*vec2(1.,.96))-a-.16*c.y; vec2 d=vec2(abs(r)-th,abs(c.y)-h); float o=length(max(d+.04,0.))+min(max(d.x+.04,d.y+.04),0.)-.04; return smax(o,mix(-1.,op+(c.y+h)*.55-abs(c.x),step(0.,c.z)),.05); }
/** Ležatý límec: yt = horní hrana, ln = délka klopy, op = rozevření vpředu. */
float flap(vec3 b,float yt,float ln,float a,float sl,float op,float th){ vec3 c=b-vec3(0.,0.,-.30); float t=yt-.24*c.z-b.y,r=length(c.xz*vec2(1.,.96)),R=a+sl*t-.10*exp(-max(t,0.)*9.),d=(abs(r-R)-th)*.80; float f=sst(-.1,.6,c.z); d=smax(d,max(-t-.02,t-ln-.30*f*sst(.25,.7,abs(c.x))),.05); d=smax(d,mix(-1.,op+t*.42-abs(c.x),step(0.,c.z)),.04); return d; }
/** Kožešinový val kolem krku. */
float furc(vec3 b,float y,float a,float rr,float op){ vec3 c=b-vec3(0.,y,-.30); c.y+=.34*c.z; float r=length(c.xz*vec2(1.,.95)); float d=length(vec2(r-a,c.y*.80))-rr-(fbm(b*4.5)-.5)*.20; return smax(d,mix(-1.,op-abs(c.x)-c.y*.25,step(0.,c.z)),.10); }
/** Klopa dopředu: pruh od krku k pasu. */
float lapel(vec3 b,float body,float x0,float x1,float w,float th){ float t=clamp((-1.55-b.y)/1.75,0.,1.),x=abs(b.x)-mix(x0,x1,t),e=abs(x-w*.5)-w*.5*(1.-.35*t); return smax(body-th*(1.+.6*sst(w,0.,x)),e,.05); }
float knitR(vec3 p,float f){ float a=atan(p.x,p.z)*f; return abs(sin(a))*.022; }
/** Šála: tři nakřivo namotané závity. */
float scarf(vec3 b,float y,float a){ float d=1e3; for(int i=0;i<3;i++){ float k=float(i); vec3 c=b-vec3(.03*sin(k*3.),y-k*.23,-.20-.05*k); c.y+=.12*sin(atan(c.x,c.z)*1.+k*2.1)+.16*c.z; float r=length(c.xz*vec2(1.,.92)); d=smin(d,(length(vec2((r-a-.10*k),c.y*.78))-.165-.02*k),.05); } float an=atan(b.x,b.z+.2); return d-.020*sin(an*11.+b.y*7.+3.*vn(b*3.))-(vn(b*3.)-.5)*.10; }
// ── pokrývky hlavy
/** Ušanka: x = kožešina, y = dýnko; dn = klapky dolů, jinak svázané nahoře. */
vec2 usanka(vec3 p,float dn){ vec3 q=vec3(abs(p.x),p.yz); float cr=smax(el(p-vec3(0.,.66,-.14),vec3(.88,.80,1.00)),-(p.y-.40),.08); vec3 a=p-vec3(0.,.80,.70); a.yz*=r2(-.24); a.z+=.30*a.x*a.x; float f=bx(a,vec3(.70,.42,.17),.16); f=smin(f,el(q-vec3(.66,.72,.38),vec3(.30,.34,.42)),.18); if(dn>.5){ vec3 e=q-vec3(.90,.10,-.10); e.xy*=r2(.07); f=smin(f,bx(e,vec3(.19,.80,.48-.14*sst(0.,-.8,e.y)),.19),.16); } else { vec3 e=q-vec3(.80,.86,-.12); e.xy*=r2(-.30); f=smin(f,bx(e,vec3(.17,.60,.50),.17),.16); } f=smin(f,el(p-vec3(0.,.30,-1.0),vec3(.80,.50,.28)),.2); f-=(fbm(p*3.4)-.5)*.15+(vn(p*9.)-.5)*.045; return vec2(f,cr-(fbm(p*2.6)-.5)*.08); }
float papacha(vec3 p){ vec3 a=p-vec3(0.,1.02,-.10); a.yz*=r2(-.08); float r=length(a.xz*vec2(1.,.88)); vec2 d=vec2(r-.92-.10*a.y,abs(a.y)-.56); return length(max(d+.26,0.))+min(max(d.x+.26,d.y+.26),0.)-.26-(fbm(p*4.)-.5)*.26-(vn(p*11.)-.5)*.07; }
/** Pletená čepice: x = kopule, y = ohrnutý lem. */
vec2 knitcap(vec3 p,float lw){ vec3 a=p; a.y+=.16*a.z-lw; float an=atan(p.x,p.z+.12),rb=abs(sin(an*21.)); float d=smax(el(p-vec3(0.,.44,-.13),vec3(.835,.90,1.01)),-(a.y-.40),.05)-.020*rb-(vn(p*3.)-.5)*.06; float c=smax(el(p-vec3(0.,.40,-.12),vec3(.885,.94,1.06)),abs(a.y-.50)-.17,.07)-.026*rb-(vn(p*4.)-.5)*.05; return vec2(d,c); }
float kapuce(vec3 p,float z0,float w){ vec3 a=p-vec3(0.,.10,-.16); a.x*=1.+.10*sst(.2,1.2,a.y); float o=el(a,vec3(1.04*w,1.28,1.20)); o=smin(o,cap(p,vec3(0.,-.9,-.45),vec3(0.,-1.6,-.55),.85,1.05),.35); o-=fold(p*1.1,4.)*.7; float i=el(a-vec3(0.,-.04,.06),vec3(.90*w,1.13,1.10)); o=smax(o,-i,.05); float rim=p.z-z0-.16*sst(.2,1.1,p.y)+.10*sst(-.3,-1.2,p.y); return smax(o,rim,.07); }
float lem(vec3 p,float z0,float w,float r){ vec3 a=p-vec3(0.,.10,0.); float e=(length(a.xy/vec2(.97*w,1.22))-1.)*1.05; float z=p.z-z0-.16*sst(.2,1.1,p.y)+.10*sst(-.3,-1.2,p.y); return length(vec2(e,z))-r-(fbm(p*5.)-.5)*.20; }
/** Šátek na hlavě s otvorem pro obličej; záhyby se sbíhají do uzlu pod bradou. */
float satek(vec3 p,vec3 b,float w){ float d=el(p-vec3(0.,.17,-.15),vec3(.94,1.18,1.09)); d=smin(d,cap(p,vec3(0.,-.75,-.12),vec3(0.,-1.20,-.05),.66,.70),.22); d=smin(d,smax(el(b-vec3(0.,-2.05,-.40),vec3(1.62,.72,1.10)),b.y+1.45,.2),.30); vec3 k=p-vec3(0.,-1.22,.45); float an=atan(k.x,k.y*.8+.25),r=length(k); d-=(.5+.5*sin(an*13.+vn(p*1.6)*4.+r*1.2))*.075*sst(2.3,.5,r)*sst(.05,.35,r)+(.5+.5*sin(p.z*5.5+p.y*2.2+vn(p*1.4)*4.))*.050*sst(.4,-.2,p.z); vec2 f=vec2(p.x/(.62*w),(p.y+.10-max(0.,w-1.15)*.5)/(.90+max(0.,w-1.15)*.6)); float h=(length(vec2(f.x*(1.+.10*f.y),f.y))-1.)*.62; return smax(d,mix(-1.,-h,sst(-.05,.25,p.z)),.06); }
/** Přilba SŠ-40. */
float helma(vec3 p){ vec3 a=p-vec3(0.,.30,-.10); float y=a.y+.12*a.z-.08*sst(.4,1.,abs(a.x)),fl=.085*exp(-max(y+.06,0.)*7.); float o=el(a,vec3(.985,1.10,1.14))-fl,i=el(a,vec3(.925,1.04,1.08))-fl; return smax(smax(o,-i,.02),-y-.06,.03); }
vec2 kepka(vec3 p){ vec3 a=p-vec3(0.,.70,.02); a.yz*=r2(-.12); float c=el(a,vec3(1.00,.34,1.14)); c=smin(c,el(p-vec3(0.,.50,-.12),vec3(.84,.40,.99)),.10)-fold(p*1.6,2.)*.4; vec3 v=p-vec3(0.,.42,.92); v.yz*=r2(.26); float k=smax(el(v,vec3(.66,.26,.50)),abs(v.y+.10*v.x*v.x*2.)-.028,.02); return vec2(smax(c,-(p.y-.36-.05*p.z),.05),k); }
// ── obličejové věci
float obrys(vec3 p){ vec3 q=vec3(sqrt(p.x*p.x+.006)/FW,p.y,p.z); float d=el(q-vec3(0.,.36,-.12),vec3(.755,.79,.94)); d=smin(d,el(q-vec3(0.,.31,.26),vec3(.605,.60,.60)),.22); d=smin(d,el(q-vec3(0.,-.34,.24),vec3(.56,.78,.64)),.26); d=smin(d,cap(q,vec3(.50*JW,-.52,-.04),vec3(.15*JW,-1.0,.59),.13,.14),.22); return smin(d,cap(q,vec3(.40,-.12,.60),vec3(.665,-.04,.08),.13,.09),.18); }
/** Látka přes nos a ústa: sleduje obličej, th = tloušťka, top = horní okraj. */
float rouska(vec3 p,float th,float top){ float d=smin(obrys(p)-th,head(p).x-th*.75,.10); d=smin(d,el(vec3(abs(p.x),p.yz)-vec3(0.,-.34,.84),vec3(.24,.34,.30)),.16); return smax(d,p.y-top-.16*p.x*p.x+.10*(p.z-.9),.04); }
float reminek(vec3 p){ float o=smin(obrys(p)-.015,head(p).x-.018,.05),s=abs(dot(p.yz-vec2(.30,.12),vec2(.276,.961)))-.050; return max(max(abs(o-.012)-.014,s),p.y-.45); }
/** GP-5: x = guma, y = obruby, z = skla, w = filtr. */
vec4 gp5(vec3 p){ vec3 q=vec3(abs(p.x),p.yz); float d=obrys(p)-.060; d=smin(d,el(q-vec3(0.,-.30,.90),vec3(.22,.34,.18)),.20); d=smin(d,cap(q,vec3(0.,-.58,.80),vec3(0.,-.74,1.02),.27,.25),.14); d-=(.5+.5*sin(p.y*9.+vn(p*2.)*5.))*.022*sst(.45,.9,abs(p.x))+(fbm(p*2.4)-.5)*.07; vec3 l=q-vec3(.365,.045,.800); l.xz*=r2(.40); l.yz*=r2(-.05); float r=length(l.xy); d=smin(d,length(vec2(r-.262,l.z-.01))-.055,.07); d=smax(d,-max(r-.245,-l.z-.20),.02); float ob=length(max(vec2(abs(r-.262)-.024,abs(l.z-.055)-.040),0.))-.014,sk=max(r-.250,abs(length(l-vec3(0.,0.,-.55))-.615)-.012); vec3 f=p-vec3(0.,-.82,1.14); f.yz*=r2(-1.10); float fi=cy(f-vec3(0.,.07,0.),.315,.20,.035)-.012*step(.5,fract(f.y*8.))*step(abs(f.y-.07),.17); float R=length(f.xz); fi=smax(fi,-max(abs(R-.20)-.030,.235-f.y),.015); fi=smax(fi,-max(R-.07,.22-f.y),.015); fi=min(fi,cy(f+vec3(0.,.18,0.),.18,.10,.02)); return vec4(d,ob,sk,fi); }
/** Polomaska: x = guma, y = filtry. */
vec2 resp(vec3 p){ vec3 q=vec3(abs(p.x),p.yz); float d=smin(el(q-vec3(0.,-.60,.70),vec3(.47,.50,.43)),el(q-vec3(0.,-.30,.94),vec3(.155,.24,.17)),.22); d=smin(d,el(q-vec3(0.,-.66,1.10),vec3(.15,.13,.10)),.08); d=smax(d,-(obrys(p)-.0),.05); d-=.018*gs(abs(length((q-vec3(0.,-.60,.70)).xy/vec2(.47,.50))-.90),.05); vec3 f=q-vec3(.44,-.66,.90); f.xz*=r2(.72); f.yz*=r2(1.42); float R=length(f.xz),fi=cy(f,.245,.13,.03)-.012*step(.5,fract(f.y*11.)); fi=smax(fi,-max(abs(R-.165)-.018,.10-f.y),.01); fi=smax(fi,-max(abs(R-.09)-.018,.10-f.y),.01); float so=smin(obrys(p)-.02,head(p).x-.02,.05),st=max(abs(so-.012)-.016,min(abs(p.y+.33+.42*(p.z-.6))-.050,abs(p.y+.74-.34*(p.z-.6))-.050)); st=max(st,p.z-.70); return vec2(min(d,st),fi); }
/** Brýle: x = obroučky, y = skla. */
vec2 bryle(vec3 p,float r0){ vec3 q=vec3(abs(p.x),p.yz),l=q-vec3(.335,-.035,.985); l.xz*=r2(.16); float r=length(l.xy*vec2(1.,1.08)); float f=length(vec2(r-r0,l.z))-.020; f=min(f,cap(q,vec3(0.,.03,1.06),vec3(.335-r0*.97,.01,1.02),.017,.017)); f=min(f,cap(q,vec3(.335+r0*.93,.02,.94),vec3(.80,.04,-.05),.018,.018)); return vec2(f,max(r-r0,abs(l.z+.02-r*r*.25)-.006)); }
float vousy(vec3 p,float L,float t){ vec3 q=vec3(abs(p.x)/FW,p.yz); float d=min(obrys(p)-t,head(p).x-t*.8); d=smax(d,max(p.y+.44-.34*sst(.36,.62,q.x),-(p.z+.10)),.05); d=smax(d,-el(p-vec3(0.,-.655,1.0),vec3(.27*MW,.085,.30)),.05); if(L>-.5){ d=smin(d,cap(q,vec3(0.,-.98,.62),vec3(0.,-1.05-L,.62+.12*L),.17+.5*t,.10+.07*L),.20); if(L>.2) d=smin(d,cap(q,vec3(.20,-.95,.50),vec3(.16,-.98-L*.86,.52+.10*L),.24,.13+.05*L),.18); } return d-(fbm(p*vec3(6.,2.,6.))-.5)*(.05+t); }
float knir(vec3 p,float w,float dr){ vec3 q=vec3(sqrt(p.x*p.x+.0004),p.yz); float d=cap(q,vec3(.05,-.515,.935),vec3(.20,-.560,.900),.060*w,.070*w); d=smin(d,cap(q,vec3(.20,-.560,.900),vec3(.40,-.66-dr,.760),.066*w,.028*w),.05); return d-(vn(p*vec3(16.,5.,8.))-.5)*.03; }
/** Vlasy na hlavě: h = výška vlasové čáry, t = tloušťka. */
float vlasy(vec3 p,float h,float t){ float a=abs(p.x),ln=p.y-h-.09*gs(a-.36,.15)+.04*gs(a,.12)+max(-(p.z+.02),0.)*1.6; float yl=mix(mix(-.70,.27,sst(-.42,-.32,p.z)),-.20,sst(.05,.12,p.z)),k=sst(.50,.62,a),cut=mix(-ln,max(yl-p.y,(p.z-.30-.12*(p.y-.2))*.8),k); float d=obrys(p)-t*mix(1.,.30,sst(-.30,.0,cut))-(fbm(p*5.)-.5)*t*.9; return smax(d,cut,.03); }
// ── předměty
/** Pěst v rukavici, prsty kolem osy X. */
float pest(vec3 p){ float d=el(p-vec3(0.,0.,-.10),vec3(.40,.34,.30)); for(int i=0;i<4;i++){ float x=-.27+.18*float(i); d=smin(d,cap(p,vec3(x,.20,.10),vec3(x,.02,.27),.105,.10),.035); d=smin(d,cap(p,vec3(x,.02,.27),vec3(x*.95,-.17,.14),.10,.09),.035); } return smin(d,cap(p,vec3(.36,.16,-.05),vec3(.20,.0,.33),.12,.10),.05); }
/** Samopal: osa hlavně +Y, x = kov, y = dřevo. */
vec2 ak(vec3 p){ float m=cap(p,vec3(0.,.4,0.),vec3(0.,3.1,0.),.052,.048); m=min(m,cap(p,vec3(0.,.4,.17),vec3(0.,1.75,.17),.055,.05)); m=min(m,bx(p-vec3(0.,1.80,.09),vec3(.06,.10,.13),.02)); m=min(m,bx(p-vec3(0.,2.78,.10),vec3(.035,.07,.15),.02)); m=min(m,cap(p,vec3(0.,3.0,0.),vec3(0.,3.2,0.),.064,.064)); m=min(m,bx(p-vec3(0.,-.55,.02),vec3(.13,.95,.20),.05)-.01*step(.5,fract(p.y*7.))*step(.05,p.z)); vec3 a=p-vec3(0.,-.10,-.55); a.yz*=r2(.22-.18*a.z); m=min(m,bx(a,vec3(.085,.20,.55),.04)); m=min(m,bx(p-vec3(0.,.42,.26),vec3(.05,.08,.06),.01)); float w=bx(p-vec3(0.,1.0,-.03),vec3(.125,.50,.13),.07); w=min(w,bx(p-vec3(0.,1.02,.17),vec3(.095,.46,.09),.06)); return vec2(m,w); }
/** Páčidlo: osa +Y, zahnutý rozštěpený konec nahoře. */
float pacidlo(vec3 p){ float hx=max(max(abs(p.x)-.095,abs(p.z)-.095),(abs(p.x)+abs(p.z))*.7071-.108),d=smax(hx,abs(p.y)-1.80,.03); vec3 a=p-vec3(.24,1.79,0.); float r=length(vec2(length(a.xy)-.24,a.z*.95)); d=smin(d,smax(r-.098,-a.y,.02),.02); vec3 c=p-vec3(.555,1.56,0.); c.xy*=r2(.30); float tl=sst(.30,-.36,c.y),k=bx(c,vec3(mix(.085,.030,tl),.33,mix(.095,.19,tl)),.02); k=smax(k,-max(abs(c.z)-.050*sst(.05,-.33,c.y),c.y-.02),.015); return smin(d,k,.03); }
/** Kruh s klíči. */
float klice(vec3 p){ float d=length(vec2(length(p.xy)-.62,p.z))-.035; for(int i=0;i<7;i++){ float a=(float(i)-3.)*.27+.1*sin(float(i)*2.),L=.62+.22*h11(float(i)+3.); vec3 q=p-vec3(sin(a)*.62,-cos(a)*.62,0.); q.xy*=r2(-a*.35); q.xz*=r2(.5*sin(float(i)*2.4)); q.y+=.12; d=min(d,smax(length(vec2(length(q.xy)-.13,q.z))-.035,-1.,.01)); d=min(d,cap(q,vec3(0.,-.14,0.),vec3(0.,-.14-L,0.),.034,.032)); d=min(d,bx(q-vec3(.09,-.06-L,0.),vec3(.075,.075,.022),.01)); } return d; }
float natacky(vec3 p,out float id){ float d=1e3; id=0.; vec3 c=vec3(0.,.34,-.12); for(int j=0;j<3;j++){ float e0=j==0?.44:j==1?.86:1.26; for(int i=0;i<5;i++){ if(j==2&&(i==0||i==2||i==4)) continue; float az=(float(i)-2.)*(j==0?.62:j==1?.80:.95); vec3 u=vec3(sin(az)*cos(e0),sin(e0),cos(az)*cos(e0)),o=c+u*vec3(.89,.95,1.07); vec3 t=normalize(cross(vec3(0.,1.,0.),u)+vec3(0.,.02,0.)); vec3 q=p-o; float h=dot(q,t),r=length(q-t*h); vec2 e=vec2(abs(r-.135)-.030,abs(h)-.235); float k=length(max(e+.02,0.))+min(max(e.x+.02,e.y+.02),0.)-.02-.012*sin(h*50.)*sin(atan(dot(q,u),dot(q,cross(u,t)))*8.); if(k<d){ d=k; id=float(j*5+i); } } } return d; }
// ── zvířata: x = tělo, y = látka (4 srst, 2 oko, 5 čenich, 6 zuby, 7 tlama)
vec2 psisko(vec3 p,float w){ vec3 q=vec3(sqrt(p.x*p.x+.0006),p.yz); float d=el(q-vec3(0.,.34,-.18),vec3(.62+.12*w,.56+.06*w,.84)); d=smin(d,el(q-vec3(.24+.10*w,.02-.02*w,.02+.04*w),vec3(.36+.20*w,.40+.10*w,.56)),.25); float mz=el(vec3(q.x*1.10,q.yz)-vec3(0.,-.10,.52),vec3(.36+.06*w,.34+.04*w,.52)); mz=smin(mz,cap(vec3(q.x*1.08,q.yz),vec3(0.,-.06,.62),vec3(0.,-.17,1.34),.27+.04*w,.215+.02*w),.14); d=smin(d,mz,.16);
  d=smin(d,cap(q,vec3(.13,.40,.56),vec3(.46,.36,.38),.105,.09),.14); d=smax(d,-(cap(q,vec3(0.,.52,.72),vec3(0.,.16,.88),.03,.03)),.16); d=smax(d,-el(q-vec3(.30,.20,.80),vec3(.13,.09,.14)),.08); d=smax(d,-(cap(q,vec3(.04,-.335,1.46),vec3(.44,-.30,.60),.012,.016)),.06); float jw=cap(vec3(q.x*1.05,q.yz),vec3(0.,-.33-.19*w,.35),vec3(0.,-.375-.205*w,1.16),.21+.04*w,.150+.015*w); d=smin(d,jw,.05);
  d=smin(d,cap(p,vec3(0.,-.25,-.55),vec3(0.,-2.3,-.95),.60+.40*w,1.02+.38*w),.35); d=smin(d,el(p-vec3(0.,-3.2,-.75),vec3(1.70,1.7,1.4)),.4); d-=(fbm(p*3.6)-.5)*(.10+.14*w)*sst(1.,.1,p.z)+(vn(p*9.)-.5)*.03;
  if(w<.5){ d=smin(d,cap(q,vec3(.10,.40,.74),vec3(.40,.25,.62),.085,.075),.10); d=smin(d,el(q-vec3(.24,-.02,.80),vec3(.14,.10,.16)),.10); } vec3 e=q-mix(vec3(.255,.175,.735),vec3(.290,.200,.690),w); float ye=e.y+(.30*w-.35*(1.-w))*(-e.x),re=length(e),op=max(ye-mix(.085,.040,w)*(1.-e.x*e.x*50.),-mix(.062,.050,w)*(1.-e.x*e.x*50.)-ye); d=smin(d,smax(re-.135,-op,.012),mix(.09,.04,w)); vec2 r=vec2(d,4.); r=U(r,vec2(re-.114,2.)); float n=el(q-vec3(0.,-.075,1.545),vec3(.150,.110,.095)); n=smax(n,-el(q-vec3(.075,-.085,1.64),vec3(.034,.028,.05)),.03); r=U(r,vec2(n,5.));
  if(w>.5){ float z=cap(q,vec3(.135,-.30,1.40),vec3(.130,-.50,1.42),.042,.006); for(int i=0;i<4;i++) z=min(z,cap(q,vec3(.20+.02*float(i),-.30,1.24-.15*float(i)),vec3(.20+.02*float(i),-.39,1.24-.15*float(i)),.034,.010)); r=U(r,vec2(z,6.)); } return r; }
float ucho(vec3 p,vec3 a,vec3 b,float r,float th){ vec3 u=normalize(b-a),q=p-a; float h=dot(q,u)/length(b-a),e; vec3 c=q-u*dot(q,u); float rr=r*sqrt(max(0.,1.-h))*sst(-.35,.12,h); e=length(c*vec3(1.,1.,1.25))-max(rr,.01); vec3 o=c-vec3(0.,0.,.10); return smax(smax(e,(h-1.02)*.8,.03),-(length(o)-max(rr-th,0.)),.03); }
vec2 potkan(vec3 p){ vec3 q=vec3(sqrt(p.x*p.x+.0004),p.yz); float d=el(p-vec3(0.,-1.00,-1.10),vec3(.96,.92,1.45)); d=smin(d,el(p-vec3(0.,-.42,-.35),vec3(.60,.54,.85)),.40); d=smin(d,cap(p,vec3(0.,-.10,.05),vec3(0.,-.33,1.12),.40,.105),.25); d=smin(d,el(q-vec3(.17,-.20,.42),vec3(.23,.20,.36)),.12); float l=cap(q,vec3(.40,-.85,-.05),vec3(.44,-1.18,.22),.24,.13); l=smin(l,cap(q,vec3(.44,-1.18,.22),vec3(.34,-1.46,.42),.12,.075),.08); d=smin(d,l,.14); d-=(fbm(p*5.)-.5)*.10; vec2 r=vec2(d,4.); vec3 e=q-vec3(.37,.25,-.10); e.xz*=r2(-.55); e.xy*=r2(.35); float er=smax(length(e*vec3(1.12,.88,1.))-.205,abs(e.z+.35*dot(e.xy,e.xy))-.022,.02); r=U(r,vec2(er,5.)); r=U(r,vec2(length(q-vec3(.246,.022,.448))-.077,2.)); r=U(r,vec2(el(q-vec3(0.,-.32,1.21),vec3(.060,.050,.045)),6.)); float t=cap(q,vec3(.030,-.44,1.03),vec3(.026,-.57,1.02),.026,.018); r=U(r,vec2(t,7.)); float a=1e3; for(int i=0;i<4;i++) a=smin(a,cap(q,vec3(.27+.045*float(i),-1.50,.44),vec3(.22+.075*float(i),-1.57,.64),.038,.018),.03); r=U(r,vec2(a,6.)); return r; }
/** Ocas visící přes hranu: x0 = kde, f = fáze vlnění, L = délka. */
float ocas(vec3 w,float x0,float f,float L){ float d=1e3; vec3 a=vec3(x0,-1.95,.6); for(int i=1;i<9;i++){ float k=float(i)/8.; vec3 b=vec3(x0+.30*sin(k*5.+f)*k+.12*k,-1.98-max(k-.32,0.)*L*1.45,.6+1.45*sst(0.,.40,k)-.25*max(k-.5,0.)); d=min(d,cap(w,a,b,mix(.085,.018,k-.125),mix(.085,.018,k))); a=b; } return d; }
`;
const march = /* glsl */ `
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){
  vec2 q=(gl_FragCoord.xy-vec2(RES.x*.5,RES.y*.62))/(S*PX); vec3 ro=vec3(0.,.4,34.),rd=normalize(vec3(q,0.)-ro); float t=(ro.z-4.4)/-rd.z,te=(ro.z+3.5)/-rd.z; vec2 r=vec2(1.); int i;
  for(i=0;i<190;i++){ r=map(ro+rd*t); if(r.x<.0009||t>te) break; t+=min(r.x,.4)*.70; }
  o1=vec4(0.); if(t>te||(i==190&&r.x>.03)){ o0=vec4(0.,0.,1.,-1.); return; }
  vec3 p=ro+rd*t,n=vec3(0.); for(int k=min(0,i);k<4;k++){ vec3 e=.5773*(2.*vec3((((k+3)>>1)&1),((k>>1)&1),(k&1))-1.); n+=e*map(p+e*.0022).x; }
  o0=vec4(normalize(n),t); vec2 m=map(p); o1=vec4(m.y,gId,0.,0.);
}`;
const material = /* glsl */ `
struct Mt{ vec3 al; float sp,gl,ss; vec3 em; vec3 hd; float hl,hk; vec3 hc; float hn; int bk; float bs; vec3 q; float im; };
float ln2(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
/** Vrásky stáří, 1 = dno rýhy: čelo, mezi obočím, kolem očí, od nosu k ústům, koutky, tváře, nad rtem. */
float vras(vec3 q){ vec2 p=q.xy; float ny=-.28*NL,my=-.665,v=0.;
  for(int i=0;i<3;i++){ float k=float(i),y=.385+.105*k+.022*sin(p.x*(5.+k)+k*2.)-.10*p.x*p.x; v=max(v,gs(p.y-y,.014)*sst(.58-.05*k,.34,p.x)*(.65+.55*vn(vec3(p*6.,k)))); }
  v=max(v,.9*gs(ln2(p,vec2(.050,.16),vec2(.064,.33)),.014));
  for(int i=0;i<3;i++){ float a=.42-.45*float(i); vec2 c=vec2(.500,.012),h=vec2(cos(a),sin(a)*1.25); v=max(v,.95*gs(ln2(p,c+h*.02,c+h*.18),.012)); }
  vec2 u=p-EC.xy; v=max(v,.9*gs(length(u*vec2(.86,1.05))-.205,.014)*sst(-.02,-.10,u.y));
  v=max(v,gs(ln2(p,vec2(.185*NW,ny-.01),vec2(.350*MW+.02,my+.05)),.018));
  v=max(v,.9*gs(ln2(p,vec2(.325*MW,my-.04),vec2(.290,-.88)),.016));
  v=max(v,.55*gs(ln2(p,vec2(.44,-.38),vec2(.475,-.70)),.015)); v=max(v,.45*gs(ln2(p,vec2(.53,-.33),vec2(.555,-.60)),.014));
  return max(v,.5*pow(abs(sin(p.x*44.)),6.)*gs(p.y-my-.105,.045)*sst(.24,.16,p.x)); }
float bmp(int k,vec3 p){
  if(k==1){ // kůže: póry, vrásky na čele, u očí, mezi obočím
    vec3 q=vec3(abs(p.x)/FW,p.yz); float h=(vn(p*46.)-.5)*.0028+(vn(p*17.)-.5)*.004; float a=AGE;
    h-=a*.012*pow(abs(sin(p.y*17.+vn(p*vec3(3.,1.5,3.))*3.4+q.x*q.x*2.2)),6.)*sst(.27,.40,p.y)*sst(.80,.62,p.y)*sst(.55,.25,q.x)*step(0.,p.z);
    vec2 c=q.xy-vec2(.475,.01); float r=length(c),an=atan(c.y,c.x); h-=a*.010*pow(abs(sin(an*5.5+vn(p*9.)*1.2)),5.)*sst(.04,.09,r)*sst(.26,.14,r)*sst(1.7,1.1,abs(an));
    h-=a*.012*gs(q.x-.045-.02*(p.y-.2),.014)*sst(.08,.16,p.y)*sst(.36,.26,p.y); vec2 u=q.xy-EC.xy; h-=a*.008*(gs(length(u*vec2(.9,1.))-.215,.012)+.6*gs(length(u*vec2(.9,1.))-.262,.012))*sst(0.,-.08,u.y);
    h-=a*.006*pow(abs(sin(p.x*52.+vn(p*8.)*3.)),4.)*gs(p.y+.665,.10)*sst(.26,.18,q.x)*(1.-.7*sst(.05,.0,abs(p.y+.665))); if(a>.7) h-=clamp(a*1.1-.5,0.,1.2)*.016*vras(q)*sst(.0,.35,p.z); return h; }
  if(k==2) return (vn(p*vec3(60.,24.,60.))-.5)*.010+(vn(p*vec3(22.,60.,22.))-.5)*.008+(fbm(p*7.)-.5)*.03; // vlna
  if(k==4) return (fbm(p*9.)-.5)*.045+(vn(p*38.)-.5)*.006; // kůže bundy
  if(k==6) return (fbm(p*vec3(4.,7.,4.))-.5)*.04; // guma
  if(k==7) return (vn(p*vec3(90.,20.,60.))+vn(p*vec3(20.,90.,60.))-1.)*.006+(fbm(p*5.)-.5)*.05; // plátno
  if(k==8) return (vn(p*24.)-.5)*.006+(vn(p*vec3(6.,70.,6.))-.5)*.003; // kov
  return 0.;
}
vec3 gn(float a){ return vec3(1.-a*.6,1.-a,1.-a*1.1); }
/** Kůže: r = červeň nosu a tváří, st = strniště, di = špína nebo uhelný prach, bc = barva obočí. */
void skin(inout Mt m,vec3 p,vec3 n,vec3 base,float r,float st,float di,vec3 bc,float bw){
  vec3 q=vec3(abs(p.x)/FW,p.yz),e=q-EC; float ny=-.28*NL,my=-.665,f=fbm(p*6.),fr=sst(.0,.35,p.z); vec3 c=base*(.84+.32*f);
  float red=gs(length((q-vec3(0.,ny,.98))*vec3(1.,1.1,1.)),.20)*1.1+gs(length((q-vec3(.42,-.26,.66))*vec3(1.,1.2,1.)),.24)*.8+gs(length(q-vec3(.80,-.04,-.1)),.30)*.8+.15; c=mix(c,c*vec3(1.22,.72,.64),clamp(red*r,0.,1.)*(.7+.6*vn(p*19.)));
  float eo=length(e.xy*vec2(1.,1.25)); c=mix(c,c*vec3(.72,.52,.50),gs(eo-.10,.12)*fr*.75); c*=1.-.35*gs(e.y-lidUp(clamp(e.x/.158,-1.,1.))-.012,.016)*sst(.19,.14,abs(e.x))*fr;
  c=mix(c,c*vec3(1.05,.95,.80),gs(q.y-.55,.25)*fr*.5);
  // stáří: tmavé dno vrásek, stařecké skvrny
  if(AGE>.7){ float o=clamp(AGE*1.1-.5,0.,1.2); c*=mix(vec3(1.),vec3(.48,.37,.34),clamp(vras(q)*fr*o*.9,0.,1.)); c=mix(c,c*vec3(.74,.60,.50),sst(.62,.76,vn(p*8.+2.)*.6+vn(p*19.)*.4)*o*.7); }
  vec3 ml=q; ml.y-=MC*.05*(q.x*q.x*9.); float l=p.z<.5?1.:.045*(min(length((ml.xy-vec2(.085*MW,my+.044))/vec2(.182*MW,.037+.013*LF)),length((ml.xy-vec2(0.,my-.050))/vec2(.205*MW,.046+.014*LF)))-1.); { float zr=sst(.95,1.35,LF); c=mix(c,mix(c*mix(vec3(.84,.63,.57),vec3(.80,.46,.41),zr),vec3(.23,.055,.050),.18+.34*zr),sst(.010,-.010,l)*(.70+.18*zr)); } c*=1.-.6*gs(ml.y-my-.002,.014)*sst(.32*MW,.27*MW,q.x)*fr;
  float be=sst(-.36,-.52,p.y+.25*sst(.35,.62,q.x)*-1.)*sst(-1.35,-1.05,p.y)*sst(-.25,.05,p.z)*(1.-sst(.02,-.01,l)); be=max(be,gs(p.y+.50,.055)*sst(.30,.2,q.x)*fr); c=mix(c,c*vec3(.50,.50,.52),be*st*(.55+.7*vn(p*60.)));
  float d=sst(.42,.72,fbm(p*2.7+5.)+.18*di)*di; c=mix(c,vec3(.030,.027,.025)*(.8+.6*f),d*(1.-.8*gs(eo,.13))*.85); c=mix(c,c*.35,di*.5*(gs(eo-.19,.05)+gs(length(q-vec3(.17,ny-.03,.9)),.05)));
  m.im=clamp(sst(.34,.12,eo)+.75*sst(.36,.16,length((q-vec3(0.,my,.9))*vec3(.7,1.3,.5)))+.45*sst(.30,.12,length(q-vec3(0.,ny,1.))),.25,1.)*fr; m.al=c; m.ss=1.; m.sp=.30*(1.-.5*d)*(1.-.6*sst(.02,-.01,l)); m.gl=17.; m.bk=1; m.bs=1.;
  // obočí jako krátké tahy
  float bx=(q.x-.095)/.42,by=.232+.035*sin(clamp(bx,0.,1.)*2.6)+BT*0.-(q.x-.1)*.03,bm=sst(-.02,.06,bx)*sst(1.05,.82,bx)*sst(.052*bw,.012*bw,abs(q.y-by)*(1.+bx*.8))*fr; if(bm>.05){ m.al=mix(m.al,bc,bm*.55); m.hk=3.; m.hl=.085; m.hn=bm; m.hc=bc; m.hd=normalize(vec3(sign(p.x)*(.8+bx*.4),mix(.75,-.25,bx),-.2)); }
}
/** Zorník plynové masky: tmavé sklo, zespodu oheň, malé studené okno, teplý srpek. */
void okular(inout Mt m,vec3 p){ float sd=p.x<0.?-1.:1.; vec2 u=vec2(p.x-sd*.365,p.y-.045)/.25; float r=length(u); vec2 ld=normalize(KEY.xy+vec2(0.,.5)); float ar=sst(.58,.74,r)*sst(.98,.84,r)*pow(max(dot(u/max(r,.01),ld),0.),2.5); vec2 w=(u-vec2(.30,.30))*mat2(.97,.22,-.22,.97); float ok=sst(.19,.15,abs(w.x))*sst(.23,.19,abs(w.y))*sst(.015,.04,abs(w.x))*sst(.015,.04,abs(w.y+.03)); float fl=vn(vec3(u*vec2(5.,2.2)+sd*3.,2.))*sst(.35,-.85,u.y); m.al=vec3(.007); m.sp=.55; m.gl=60.; m.im=.9; m.em=KEYC*vec3(1.,.72,.42)*fl*fl*1.0+KEYC*ar*1.05+RIMC*ok*.55+RIMC*.030*(1.-r*.6); }
void wool(inout Mt m,vec3 b,vec3 c){ float f=fbm(b*3.),g=vn(b*vec3(50.,18.,50.)); m.al=c*(.72+.40*f+.26*(g-.5)); m.al=mix(m.al,m.al*vec3(.55,.48,.42),sst(.5,.8,fbm(b*1.6+9.))*.6); m.sp=.03; m.gl=6.; m.bk=2; m.q=b; m.bs=1.; }
void leather(inout Mt m,vec3 b,vec3 c){ float f=fbm(b*4.); m.al=c*(.65+.7*f); m.al=mix(m.al,m.al*1.7+.006,sst(.60,.80,fbm(b*6.+3.))*.5); m.sp=.30; m.gl=18.; m.bk=4; m.q=b; m.bs=1.; }
void rubber(inout Mt m,vec3 p,vec3 c){ m.al=c*(.78+.45*fbm(p*3.)); m.al=mix(m.al,vec3(.05,.045,.038),sst(.52,.80,fbm(p*2.2+4.))*.55); m.sp=.40; m.gl=18.; m.bk=6; m.q=p; m.bs=.8; }
void metal(inout Mt m,vec3 p,vec3 c,float rust){ float r=sst(.50,.72,fbm(p*4.)+.15*vn(p*18.)-.08)*rust; m.al=mix(c*(.6+.7*vn(p*9.)),vec3(.16,.062,.026)*(.6+.8*vn(p*22.)),r); m.sp=1.3*(1.-.8*r); m.gl=30.*(1.-.6*r)+4.; m.bk=8; m.q=p; m.bs=1.; }
void knit(inout Mt m,vec3 p,vec3 c,float fr){ float an=atan(p.x,p.z+.12)*fr,r=p.y*26.; float k=abs(fract(an/PI)-.5)*2.,w=sst(.0,.45,k); m.al=c*(.40+.62*w)*(.82+.30*vn(vec3(an*1.3,r,p.z*3.)))*(.85+.3*fbm(p*4.)); m.sp=.04; m.gl=6.; m.bk=2; m.q=p; m.bs=.7; }
/** Kožešina: d = směr srsti, L = délka tahu v jednotkách. */
void fur(inout Mt m,vec3 q,vec3 n,vec3 d,vec3 c,float L,float dn){ float f=fbm(q*5.),g=vn(q*16.); m.al=c*(.22+.45*f); m.sp=.02; m.gl=6.; m.hk=2.; m.hl=L; m.hn=dn; m.hc=c*(.55+.55*f+.45*g); m.hd=normalize(d); }
void hairy(inout Mt m,vec3 q,vec3 d,vec3 c,float L,float dn){ float f=vn(q*vec3(9.,3.,9.)); m.al=c*(.30+.4*f); m.sp=.10; m.gl=12.; m.hk=1.; m.hl=L; m.hn=dn; m.hc=c*(.6+.8*f); m.hd=normalize(d); }
/** Květovaný šátek: růže a listy na podkladu c. */
vec3 kvet(vec3 b,vec3 n,vec3 c,vec3 f1,vec3 f2,float sc){ vec2 u=(abs(n.x)>.75?b.zy:b.xy)*sc+vec2(vn(b*2.),vn(b*2.+5.))*.25; vec3 o=c*(.8+.4*fbm(b*3.)); for(int l=0;l<2;l++){ vec2 g=u*(l==0?1.:1.9)+float(l)*4.7,id=floor(g),f=fract(g)-.5; float h=h21(id+float(l)*9.),h2=h21(id+3.3); f+=(vec2(h,h2)-.5)*.34; float r=length(f),a=atan(f.y,f.x)+h*6.28; float pe=(l==0?.30:.22)*(.82+.18*cos(a*5.)); vec3 fc=h2>.5?f1:f2; float le=sst(.10,.04,length(vec2(abs(f.x*cos(h*6.)+f.y*sin(h*6.))-.34,(-f.x*sin(h*6.)+f.y*cos(h*6.))*2.2)));
  o=mix(o,vec3(.045,.085,.040),le*.85); o=mix(o,fc*(.45+.75*sst(0.,.3,r))*(.75+.5*abs(sin(a*2.5+r*20.))),sst(pe,pe*.82,r)); o=mix(o,vec3(.30,.17,.04),sst(.075,.04,r)); } return o; }
/** Televizní šum místo obličeje: řádky, sníh, matný náznak očí a úst, okraj se drolí do kůže. */
void sum(inout Mt m,vec3 p,vec3 n){ vec2 u=vec2(p.x/.70,(p.y+.13)/.92); float r=pow(pow(abs(u.x),2.6)+pow(abs(u.y),2.6),.3846)+(vn(vec3(u*6.,3.))-.5)*.16+(h21(floor(p.xy*vec2(9.,38.)))-.5)*.10,on=sst(-.12,.10,p.z)*sst(1.02,.90,r); vec2 c=floor(p.xy*vec2(22.,38.)); float s=h21(c+7.),s2=h21(floor(p.xy*vec2(44.,76.))+3.),b=fbm(vec3(p.xy*vec2(1.5,2.6),2.)),ln=.62+.38*sst(.2,.6,abs(fract(p.y*19.)-.5)*2.); s=mix(s,s2,.45); s=pow(s,2.4)*(.35+1.5*b)+.16*b; s+=gs(p.y+.20+.07*p.x,.075)*(.35+.5*h21(c.yy))+.3*gs(p.y-.55,.04);
  vec2 e=vec2(abs(p.x)-.31,p.y-.02); s*=1.-.90*sst(1.35,.45,length(e/vec2(.20,.135))); s*=1.-.85*sst(1.25,.5,length((p.xy+vec2(-.02,.68))/vec2(.27,.080))); s*=1.-.45*gs(abs(p.x)-.075,.035)*sst(-.42,-.25,p.y)*sst(.08,-.1,p.y); m.em=mix(vec3(.030,.095,.23),vec3(.74,.92,1.06),clamp(s*1.5,0.,1.))*(.10+2.5*s)*ln*on; m.al=mix(m.al,vec3(.015,.02,.025),on); m.al*=mix(1.,.55,sst(1.5,1.,r)*step(-.1,p.z)); m.sp=mix(m.sp,.25,on); m.im=max(m.im,on); }
/** Semiš a vyválená kůže kožichu. */
void semis(inout Mt m,vec3 b,vec3 c){ float f=fbm(b*2.6),g=vn(b*vec3(40.,34.,40.)); m.al=c*(.62+.62*f+.16*(g-.5)); m.al=mix(m.al,m.al*vec3(.42,.36,.32),sst(.50,.74,fbm(b*1.7+7.))*.7); m.sp=.07; m.gl=7.; m.bk=2; m.q=b; m.bs=.8; }
/** Skla brýlí: přes kůži a oči se přidá šikmý odlesk. */
void cocky(inout Mt m,vec3 p,float r0){ vec3 v=RH*gV,h=p+v*(.985-p.z)/max(v.z,.2); vec2 l=vec2(abs(h.x)-.335,h.y+.035); float r=length(l*vec2(1.,1.08)); if(r>r0||p.z>.98) return; float e=h.x*.75+h.y,k=sst(.05,.11,e+.02)*sst(.27,.21,e)+.55*sst(-.20,-.17,e)*sst(-.10,-.13,e); float s=h.x<0.?1.:.55; m.al*=.82; m.em+=KEYC*k*.30*s+RIMC*.05*(1.+sst(-.2,.2,h.y))+KEYC*.10*sst(r0*.80,r0,r); }
/** Oko: duhovka, zornička, odlesk. */
void eye(inout Mt m,vec3 p,vec3 ir){
  float sd=p.x<0.?-1.:1.; vec3 q=vec3(abs(p.x)/FW,p.yz),e=(q-EC)/.132; vec3 g=normalize(vec3(sd*GX,GY,1.)); float a=acos(clamp(dot(normalize(e),g),-1.,1.)),r=length(e.xy);
  vec3 c=vec3(.36,.305,.255)*(1.-.35*sst(.3,.9,r)); c=mix(c,vec3(.42,.13,.09),sst(.45,1.,r)*.45*vn(p*70.)); float an=atan(e.y-g.y,e.x-g.x); vec3 i=ir*(.55+.9*vn(vec3(an*5.,a*9.,1.)))*(1.+.5*sst(.18,.42,a)); c=mix(i,c,sst(.44,.52,a)); c*=1.-.75*gs(a-.47,.055); c=mix(vec3(.006),c,sst(.17,.22,a)); c*=1.-.55*sst(.05,.62,e.y);
  vec2 h=e.xy-g.xy-vec2(sd*-.17,.20); m.im=1.; m.al=c; m.sp=1.2; m.gl=90.; m.em=KEYC*sst(.105,.05,length(h))*.62*sst(.0,.2,dot(normalize(KEY),vec3(0.,0.,1.)));
}
`;
const light = /* glsl */ `
uniform sampler2D g0,g1; uniform float uClay; layout(location=0) out vec4 c0; layout(location=1) out vec4 c1; layout(location=2) out vec4 c2;
float shd(vec3 p,vec3 l,float mx,float k){ float r=1.,t=.035; for(int i=0;i<46;i++){ float d=map(p+l*t).x; r=min(r,k*d/t); if(r<.005||t>mx) break; t+=clamp(d*.85,.022,.32); } r=clamp(r,0.,1.); return r*r*(3.-2.*r); }
float occ(vec3 p,vec3 n){ float o=0.,w=1.; for(int i=0;i<6;i++){ float h=.03+.17*float(i)*(1.+.12*float(i)); o+=(h-map(p+n*h).x)*w; w*=.66; } return clamp(1.-1.15*o,0.,1.); }
void main(){
  ivec2 ip=ivec2(gl_FragCoord.xy); vec4 a=texelFetch(g0,ip,0),b1=texelFetch(g1,ip,0); if(a.w<0.){ c0=vec4(0.); c1=vec4(0.); c2=vec4(0.); return; }
  vec2 q=(gl_FragCoord.xy-vec2(RES.x*.5,RES.y*.62))/(S*PX); vec3 ro=vec3(0.,.4,34.),rd=normalize(vec3(q,0.)-ro),w=ro+rd*a.w,n=a.xyz,ng=n,v=-rd; int id=int(b1.x+.5); gId=b1.y;
  vec3 p=RH*(w-NECK)+NECK,b=RB*(w-vec3(0.,0.,-.35))+vec3(0.,0.,-.35); Mt m=Mt(vec3(.4),.1,16.,0.,vec3(0.),vec3(0.),0.,0.,vec3(0.),1.,0,1.,p,0.); gV=v; matl(id,w,p,b,n,m);
  if(uClay>.5){ m.al=id==2?vec3(.5):vec3(.42,.38,.35); m.em=vec3(0.); m.sp=.08; m.gl=14.; }
  if(m.bk>0){ bool hb=m.q==p; mat3 R=hb?RH:RB; vec3 g=vec3(0.); for(int k=0;k<4;k++){ vec3 e=.5773*(2.*vec3((((k+3)>>1)&1),((k>>1)&1),(k&1))-1.); g+=e*bmp(m.bk,m.q+e*.006); } g=transpose(R)*g/(.006*4.*.5773*.5773*3.)*3.; g-=n*dot(n,g); n=normalize(n-g*m.bs*.55); }
  vec3 kv=KEY-w,kl=normalize(kv); float at=26./(dot(kv,kv)+4.),ks=shd(w+ng*.012,kl,5.,7.),ao=occ(w,ng),rs=shd(w+ng*.02,RIMD,4.,9.);
  float nk=dot(n,kl),nr=dot(n,RIMD),nv=max(dot(n,v),0.),fr=pow(1.-nv,4.);
  vec3 wr=mix(vec3(0.),vec3(.24,.12,.08),m.ss),dk=clamp((nk+wr)/(1.+wr),0.,1.); vec3 sh=mix(vec3(ks),pow(vec3(ks),vec3(.74,.95,1.05)),m.ss);
  at*=mix(.30,1.,sst(-3.1,-1.0,w.y)); vec3 col=m.al*KEYC*2.7*at*dk*sh; vec3 hk=normalize(kl+v),hr=normalize(RIMD+v);
  float D=pow(max(dot(n,hk),0.),m.gl)*(m.gl+6.)*.05; col+=KEYC*2.7*at*ks*max(nk,0.)*D*m.sp*(1.+5.*pow(1.-max(dot(v,hk),0.),5.));
  col+=m.al*RIMC*1.9*max(nr,0.)*rs*(.4+.6*fr)+RIMC*1.9*rs*max(nr+.1,0.)*(pow(max(dot(n,hr),0.),max(m.gl*.6,4.))*m.sp*1.6+fr*.22*(.3+m.sp*2.));
  vec3 am=FILL*(.65+.45*n.y)+KEYC*.045*max(0.,dot(n,normalize(vec3(-.6,-.5,.5)))+.35); col+=m.al*am*ao*2.4+am*m.sp*fr*ao; col+=m.em;
  float hl=max(nk*.7+.3,0.)*mix(ks,1.,.12); vec3 hd=transpose(id>=20&&id<40?RB:RH)*m.hd; vec2 sc=hd.xy; vec3 T=normalize(hd+1e-5); float th=sqrt(max(0.,1.-pow(dot(T,hk),2.))),tr=sqrt(max(0.,1.-pow(dot(T,hr),2.)));
  vec3 hc=m.hc*(KEYC*2.7*at*(hl+.55*pow(th,18.)*ks)+RIMC*1.9*rs*(max(nr+.25,0.)*.6+.5*pow(tr,10.)*fr*1.5)+am*2.6*ao)*mix(.35,1.,ao);
  c0=vec4(max(col,0.),1.); c1=vec4(sc*m.hl,m.hk,m.im); c2=vec4(max(hc,0.),m.hn);
}`;
export const LIB = { common, head, wear, march, material, light };

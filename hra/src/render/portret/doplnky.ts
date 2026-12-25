// Další čepice a drobnosti pro skládačku obličejů. Každá je kus GLSL, který se do shaderu přidá, jen když ji podoba má.
// Prostory a tvary jako v lib.ts: p = hlava, b = tělo. Čísla látek: 5 a 6 čepice, 15 guma, 16 kov, 17 sklo, 18 plátno, 19 řemen, 25 šála.
export interface Kus {
  defs?: string;
  map: string;
  mat?: string;
  /** odkud nahoru nejsou pod čepicí vidět vlasy */ hat?: string;
}
export type Cepice2 =
  | 'malachaj' /* kožešinová s klapkami na ramena */
  | 'usankaD' /* ušanka s klapkami dolů */
  | 'kapuceK' /* kapuce s kožešinovým lemem */
  | 'calma' /* ovinutá plachetka */
  | 'baret'
  | 'furazka'
  | 'hornicka' /* přilba s lampou */
  | 'satek2' /* šátek uvázaný vzadu */
  | 'celenka'
  | 'obvaz'
  | 'bila'; /* kuchařská nebo lékařská */
export type Navic = 'sluchatka' | 'celovka' | 'nacele' | 'sala' | 'paska';
/** vl = o kolik vlasy nebo čepice odstávají od hlavy; popruhy a šátky musí být nad nimi. */
export const CEPICE2: Record<Cepice2, (vl: string) => Kus> = {
  malachaj: () => ({
    defs: `vec2 malachaj(vec3 p){ vec3 q=vec3(abs(p.x),p.yz); float cr=el(p-vec3(0.,.80,-.16),vec3(.80,.90,.92)); cr=smin(cr,el(p-vec3(0.,1.62,-.24),vec3(.26,.34,.30)),.45); cr=smax(cr,-(p.y-.50),.06)-.020*abs(sin(atan(p.x,p.z+.16)*4.))-(vn(p*3.)-.5)*.05;
      vec3 a=p-vec3(0.,.66,.70); a.yz*=r2(-.16); a.z+=.40*a.x*a.x; float f=el(a,vec3(.86,.29,.27)); f=smin(f,cap(q,vec3(.88,.60,.10),vec3(.95,-.45,.02),.27,.25),.24); f=smin(f,cap(q,vec3(.95,-.45,.02),vec3(.86,-1.35,.24),.25,.17),.22); f=smin(f,el(p-vec3(0.,.20,-1.0),vec3(.84,.80,.30)),.25);
      f-=(fbm(p*4.2)-.5)*.22+(vn(p*11.)-.5)*.05; return vec2(f,cr); }`,
    map: '{ vec2 u=malachaj(p); r=U(r,vec2(u.x*.75,5.)); r=U(r,vec2(u.y*.9,6.)); }',
    mat: 'if(id==5) fur(m,p,n,n*.6+vec3(0.,-.6,.15),uKoz,.23,1.); else if(id==6){ wool(m,p,uCep); m.al*=.75+.45*sst(.0,.5,abs(sin(atan(p.x,p.z+.16)*4.))); } else ',
    hat: 'p.y-.40'
  }),
  usankaD: () => ({
    map: '{ vec2 u=usanka(p+vec3(0.,.09,0.),1.); r=U(r,vec2(u.x*.8,5.)); r=U(r,vec2(u.y,6.)); }',
    mat: 'if(id==5) fur(m,p,n,n*.55+vec3(0.,-.75,.15),uKoz,.200,1.); else if(id==6) leather(m,p,uCep); else ',
    hat: 'p.y-.34'
  }),
  kapuceK: () => ({
    map: 'r=U(r,vec2(kapuce(p,.36,.98)*.8,5.)); r=U(r,vec2(lem(p,.40,.98,.20)*.75,6.));',
    mat: 'if(id==5){ wool(m,p,uCep); m.bk=7; } else if(id==6) fur(m,p,n,n*.7+vec3(0.,-.2,.7),uKoz,.24,1.); else '
  }),
  calma: () => ({
    defs: `float calma(vec3 p){ vec3 a=p-vec3(0.,.84,-.10); a.yz*=r2(-.12); float d=el(p-vec3(0.,.80,-.12),vec3(.76,.62,.86)),an=atan(a.x,a.z),R=length(a.xz*vec2(1.,.90)); for(int i=0;i<4;i++){ float k=float(i),y=a.y+.20-.185*k+.085*sin(an+k*2.1+.6); d=smin(d,length(vec2(R-.88+.075*k*k*.55,y*.95))-.165+.012*k,.05); } return d-(fbm(p*5.)-.5)*.05-.013*sin(an*13.+a.y*24.+3.*vn(p*3.)); }`,
    map: 'r=U(r,vec2(calma(p)*.8,5.));',
    mat: 'if(id==5){ wool(m,p,uCep); m.al*=.72+.42*sst(-.6,.7,sin(atan(p.x,p.z)*13.+p.y*24.)); m.im=.35; } else ',
    hat: 'p.y-.44'
  }),
  baret: () => ({
    defs: `float baret(vec3 p){ vec3 a=p-vec3(.13,.90,-.10); a.xy*=r2(-.24); a.yz*=r2(-.12); float d=el(a,vec3(1.10,.27,1.12))-fold(p*1.3,3.)*.45; d=smin(d,smax(el(p-vec3(0.,.44,-.12),vec3(.86,.62,1.00)),abs(p.y-.60-.06*p.z)-.12,.04),.07); return smax(d,-(p.y-.46-.08*p.z),.05); }`,
    map: 'r=U(r,vec2(baret(p)*.9,5.));',
    mat: 'if(id==5) wool(m,p,uCep); else ',
    hat: 'p.y-.46'
  }),
  furazka: () => ({
    defs: `vec2 furazka(vec3 p){ vec3 a=p-vec3(0.,1.04,.02); a.yz*=r2(-.20); float t=el(a,vec3(1.10,.25,1.15))-(fbm(p*2.)-.5)*.05; t=smin(t,smax(el(p-vec3(0.,.52,-.11),vec3(.88,.66,1.02)),abs(p.y-.70-.08*p.z)-.21,.04),.07); vec3 v=p-vec3(0.,.48,.94); v.yz*=r2(.46); float k=smax(el(v,vec3(.64,.30,.44)),abs(v.y+.17*v.x*v.x*2.)-.022,.02); return vec2(smax(t,-(p.y-.48-.08*p.z),.04),k); }`,
    map: '{ vec2 k=furazka(p); r=U(r,vec2(k.x*.9,5.)); r=U(r,vec2(k.y,6.)); }',
    mat: 'if(id==5){ wool(m,p,uCep); m.al*=mix(1.,.45,sst(.05,.0,abs(p.y-.70-.08*p.z)-.16)); } else if(id==6){ leather(m,p,vec3(.022,.021,.022)); m.sp=.55; m.gl=34.; } else ',
    hat: 'p.y-.46'
  }),
  hornicka: () => ({
    defs: `vec3 hornicka(vec3 p){ vec3 a=p-vec3(0.,.44,-.08); float y=a.y+.10*a.z,o=el(a,vec3(.98,.92,1.12))-.030*gs(a.x,.09)*sst(-.7,.3,a.y),i=el(a,vec3(.92,.86,1.06)); o=smax(smax(o,-i,.02),-y-.03,.03); o=smin(o,smax(smax(el(a,vec3(1.17,1.06,1.36)),abs(y+.03)-.026,.02),-i,.02),.05); vec3 l=p-vec3(0.,.86,1.02); l.yz*=r2(.14); return vec3(o,min(cy(l.xzy,.190,.12,.04),bx(l-vec3(0.,-.05,-.14),vec3(.12,.17,.06),.03)),cy((l-vec3(0.,0.,.105)).xzy,.152,.030,.02)); }`,
    map: '{ vec3 h=hornicka(p); r=U(r,vec2(h.x,5.)); r=U(r,vec2(h.y,16.)); r=U(r,vec2(h.z,17.)); } r=U(r,vec2(reminek(p)*.8,6.));',
    mat: 'if(id==5){ metal(m,p,uCep,.16); m.sp*=.42; m.gl=16.; } else if(id==6) leather(m,p,vec3(.10,.065,.04)); else ',
    hat: 'p.y-.34'
  }),
  satek2: vl => ({
    defs: `float satek2(vec3 p){ vec3 q=vec3(abs(p.x),p.yz); float h=smin(obrys(p)-${vl}-.050,el(q-vec3(.74,.12,-.22),vec3(.17,.34,.30)),.12),e=p.y-(.16+.52*p.z); h-=(.5+.5*sin(e*17.+vn(p*2.)*4.))*.030*sst(.9,.2,e)*sst(.0,.12,e)+(fbm(p*3.)-.5)*.05; return smax(h,-e,.05); }`,
    map: 'r=U(r,vec2(satek2(p)*.85,5.));',
    mat: 'if(id==5){ wool(m,p,uCep); vec2 u=fract(p.xy*4.2+vec2(.5*floor(mod(p.y*4.2,2.)),0.))-.5; m.al=mix(m.al,vec3(.42,.39,.32),sst(.17,.12,length(u))*.75); m.im=.45; } else '
  }),
  celenka: vl => ({
    defs: `float celenka(vec3 p){ vec3 q=vec3(abs(p.x),p.yz); float h=smin(obrys(p)-${vl}-.045,el(q-vec3(.78,-.02,-.10),vec3(.17,.36,.30)),.12)-.020*abs(sin(p.y*34.)); return smax(h,abs(p.y-(.12+.46*(p.z+.10)))-.20,.05); }`,
    map: 'r=U(r,vec2(celenka(p)*.85,5.));',
    mat: 'if(id==5) knit(m,p,mix(uCep,vec3(.34,.31,.25),sst(.05,.02,abs(abs(p.y-(.12+.46*(p.z+.10)))-.10))),20.); else '
  }),
  obvaz: vl => ({
    defs: `float obvaz(vec3 p){ float h=obrys(p)-${vl}-.050-.014*sin(p.y*30.+p.x*6.+vn(p*3.)*3.); float a=smax(h,abs(p.y-.55-.13*p.x+.16*(p.z-.5))-.20,.04); return smin(a,smax(h-.012,abs(p.y-.60+.30*p.x+.10*(p.z-.5))-.12,.04),.02); }`,
    map: 'r=U(r,vec2(obvaz(p)*.85,5.));',
    mat: 'if(id==5){ wool(m,p,vec3(.40,.37,.31)); m.al*=.72+.4*sst(-.8,.6,sin(p.y*30.+p.x*6.+vn(p*3.)*3.)); m.al=mix(m.al,vec3(.17,.085,.060),sst(.62,.80,fbm(p*3.+uSk))*.6); m.im=.35; } else '
  }),
  bila: () => ({
    defs: `float bila(vec3 p){ vec3 a=p-vec3(0.,.92,-.10); a.yz*=r2(-.10); float R=length(a.xz*vec2(1.,.89)); vec2 d=vec2(R-.90-.09*a.y,abs(a.y)-.38); return length(max(d+.10,0.))+min(max(d.x+.10,d.y+.10),0.)-.10-fold(p*1.5,6.)*.40*sst(.70,.95,p.y); }`,
    map: 'r=U(r,vec2(bila(p)*.9,5.));',
    mat: 'if(id==5){ wool(m,p,vec3(.40,.39,.36)); m.al*=.82+.25*fbm(p*2.); m.al=mix(m.al,m.al*.45,sst(.03,.0,abs(p.y-.70-.10*p.z))); m.im=.3; } else ',
    hat: 'p.y-.50'
  })
};
/** Věci navíc: mají vlastní čísla látek, takže se snesou s jakoukoliv čepicí. pov = povrch pod popruhem. */
export const NAVIC: Record<Navic, (pov: string) => Kus> = {
  sluchatka: pov => ({
    map: `{ vec3 q=vec3(abs(p.x),p.yz); float h=${pov}; r=U(r,vec2(smax(smax(abs(h-.030)-.026,abs(p.z+.10)-.085,.02),.10-p.y,.03)*.8,19.));
      float x=.93+max(0.,.80-(.80+h-obrys(p))); vec3 c=q-vec3(x,-.02,-.08); float u=cy(c.yxz,.290,.10,.05); u=smin(u,cy((c+vec3(.10,0.,0.)).yxz,.335,.085,.06),.03); r=U(r,vec2(u*.9,15.)); r=U(r,vec2(min(cap(q,vec3(x+.09,.02,-.10),vec3(x+.02,.34,-.10),.034,.034),cy((q-vec3(x+.10,-.02,-.08)).yxz,.150,.020,.015)),16.)); }`
  }),
  celovka: pov => ({
    map: `{ float h=${pov}; r=U(r,vec2(smax(abs(h-.014)-.016,abs(p.y-.60-.05*p.z)-.065,.01)*.8,19.)); vec3 l=p-vec3(0.,.64,.72); l.yz*=r2(.10); float t=h; l.z-=.30+.07*sst(-.1,.1,-t); r=U(r,vec2(min(cy(l.xzy,.165,.10,.03),bx(l-vec3(0.,0.,-.12),vec3(.20,.12,.05),.03)),16.)); r=U(r,vec2(cy((l-vec3(0.,0.,.088)).xzy,.132,.030,.02),17.)); }`
  }),
  nacele: pov => ({
    map: `{ float h=${pov}; vec3 q=vec3(abs(p.x),p.yz); r=U(r,vec2(smax(abs(h-.014)-.018,abs(p.y-.62-.06*p.z)-.060,.01)*.8,19.)); vec3 l=q-vec3(.285,.66,.90); l.yz*=r2(-.34); l.xz*=r2(.24); float R=length(l.xy); r=U(r,vec2(min(max(abs(R-.205)-.040,abs(l.z)-.085)-.014,cap(q,vec3(0.,.67,1.00),vec3(.12,.67,.98),.034,.034))*.85,15.)); r=U(r,vec2(max(R-.190,abs(l.z-.040)-.010),17.)); }`
  }),
  sala: () => ({
    map: 'r=U(r,vec2(scarf(b,-1.34,.60)*.8,25.));',
    mat: 'if(id==25) knit(m,b,mix(uSala,uSala*.35+vec3(.17,.155,.125),step(.70,fract(b.x*1.1+b.y*.5+.35))),19.); else '
  }),
  paska: () => ({
    map: '{ vec3 q=p-vec3(-.325,.005,.92); float h=obrys(p); r=U(r,vec2(smax(h-.050,(length(q.xy/vec2(.225,.195))-1.)*.18,.03)*.8,19.)); r=U(r,vec2(smax(smax(abs(h-.018)-.016,abs(p.y-.13-.42*(p.x+.33))-.030,.01),-p.z-.2,.02)*.8,19.)); }'
  })
};
/** Látky věcí navíc; sklo čelovky a lampy svítí podle uSvit. */
export const NAVIC_MAT =
  'if(id==15){ rubber(m,p,vec3(.050,.047,.044)); m.sp=.24; } else if(id==16) metal(m,p,vec3(.17,.16,.145),.35); else if(id==17){ m.al=vec3(.016,.024,.024); m.sp=.6; m.gl=60.; m.im=.8; m.em=mix(KEYC*.10*sst(.4,-.5,p.y-.8),vec3(2.3,1.75,1.05),uSvit); } else if(id==18) wool(m,p,vec3(.36,.33,.28)); else if(id==19) leather(m,p,vec3(.040,.033,.028)); else ';

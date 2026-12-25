// Obsazení: 23 postav. map = tvary (r = U(r, vec2(vzdálenost, látka))), mat = barvy látek, zbytek póza, světlo a pozadí.
// Látky 1 kůže, 2 oko, 3 krk, 4–19 na hlavě (prostor p), 20–39 na těle (prostor b). Úhly hlavy a těla: stočení, předklon, náklon.
import { Cast, VATNIK, KABAT, KOZICH, PARKA, PLAST, BUNDA } from '../../../src/render/portret/odevy';
export type { Cast };
const HM = 'r=head(p); r=U(r,vec2(neckS(p,b),3.));\n';
// ── střihy: 20 látka, 21 límec, 22 knoflíky, 23 spodní vrstva, 24 kožešina
const ANORAK = `{ float t=torso(b,.15)-fold(b,5.)*1.0; r=U(r,vec2(t*.82,20.)); r=U(r,vec2((furc(b,-1.34,.92,.24,.30)-fold(b*1.5,3.)*.6)*.8,20.)); float s=max(t-.06,abs(abs(b.x)-1.02+.10*(b.y+2.))-.17); r=U(r,vec2(s,23.)); vec3 q=vec3(abs(b.x+.02),b.yz); for(int i=0;i<2;i++){ vec3 k=q-vec3(.30+.56*float(i),-3.02,.80-.10*float(i)); k.xz*=r2(.10+.22*float(i)); float x=bx(k,vec3(.25,.48,.20),.07)-.02*gs(k.y-.16,.03); r=U(r,vec2(x,23.)); } }`;
const MAT_VAT = (c: string) =>
  `if(id==20||id==21){ wool(m,b,${c}); m.al*=.62+.55*sst(.0,.55,abs(sin(PI*(b.x+.03*sin(b.y*2.6))/.40))); if(id==21) m.al*=.82; } else if(id==22) metal(m,b,vec3(.16,.14,.10),.5);`;
const oci = (c = '.10,.13,.13') => `if(id==2) eye(m,p,vec3(${c})); else `,
  kuze = (base: string, r: number, st: number, di: number, bc: string, bw: number) =>
    `if(id==1||id==3) skin(m,p,n,vec3(${base}),${r.toFixed(2)},${st.toFixed(2)},${di.toFixed(2)},vec3(${bc}),${bw.toFixed(2)}); else `;
const srst = (id: number, c: string, L = 0.2, q = 'p') => `if(id==${id}) fur(m,${q},n,n*.55+vec3(0.,-.75,.15),vec3(${c}),${L.toFixed(3)},1.); else `;
const STUDENA = { key: [-0.3, -0.55, 2.9], keyc: [0.055, 0.125, 0.26], rimc: [0.8, 0.36, 0.13], rim: [3.4, 1.2, -1.7] };
export const CAST: Record<string, Cast> = {
  hornik: {
    face: { AGE: 0.9, BR: 1.08, NW: 1.12, JW: 1.05, BT: 0.9, CK: 0.25, EO: 0.8 },
    head: [0.24, 0.03, -0.04],
    body: [0.12, 0, 0],
    bg: 4,
    side: -1,
    snow: 0,
    key: [-4.7, 2.0, 3.9],
    keyc: [1.12, 0.76, 0.45],
    fill: [0.032, 0.04, 0.054],
    warm: [0.4, 0.2, 0.08],
    map:
      HM +
      `{ vec2 u=usanka(p,1.); r=U(r,vec2(u.x*.8,5.)); r=U(r,vec2(u.y,6.)); } r=U(r,vec2(knir(p,1.5,.07),7.)); r=U(r,vec2(scarf(b,-1.36,.56)*.8,23.));` +
      VATNIK,
    mat:
      oci() +
      kuze('.48,.325,.235', 0.7, 0.8, 0.52, '.030,.022,.016', 1.4) +
      srst(5, '.095,.066,.047', 0.2) +
      `if(id==6) leather(m,p,vec3(.10,.07,.05)); else if(id==7) hairy(m,p,vec3(sign(p.x)*.8,-.7,.1),vec3(.060,.044,.032),.17,1.); else if(id==23) wool(m,b,vec3(.12,.12,.13)); else ` +
      MAT_VAT('vec3(.165,.160,.120)') +
      ` if(id==1){ float u=max(max(gs(length((p-vec3(-.46,-.20,.62))*vec3(1.,1.5,.7)),.25),gs(length((p-vec3(.10,.40,.80))*vec3(.8,1.7,.7)),.21)),max(gs(length((p-vec3(.40,-.30,.68))*vec3(1.,1.3,.7)),.20),gs(length((p-vec3(-.22,-.98,.75))*vec3(.9,1.4,.7)),.20))); u=max(u,.55*gs(length(p-vec3(-.03,-.10,.98)),.12)); m.al=mix(m.al,vec3(.034,.031,.029),clamp(u*(.35+1.1*vn(p*vec3(8.,13.,8.))),0.,1.)*.80); }`
  },
  doktorka: {
    face: {
      AGE: 0.42,
      FW: 0.98,
      BR: 0.58,
      NW: 0.76,
      JW: 0.8,
      CH: 0.78,
      LF: 1.22,
      BT: 0.4,
      NL: 0.9,
      MW: 0.72,
      MC: 0.42,
      EO: 0.9,
      GY: -0.03,
      FAT: 0.16
    },
    head: [-0.32, 0.03, 0.06],
    body: [-0.14, 0, 0],
    bg: 1,
    side: 1,
    fire: 0.35,
    fill: [0.038, 0.047, 0.062],
    key: [-4.5, 2.5, 4.0],
    keyc: [0.8, 0.56, 0.35],
    map:
      HM +
      `r=U(r,vec2(smax(vlasy(p,.36,.085),p.y-.80,.05),7.)); { float c=smax(el(p-vec3(0.,.42,-.06),vec3(.86,.84,1.05)),-(p.y+.18*p.z-.74),.05)-.010*sin(atan(p.x,p.z)*16.)*sst(1.0,.7,p.y); r=U(r,vec2(c,4.)); } { float h=satek(p-vec3(0.,.05,-.02),b,1.28); h=smin(h,cap(p,vec3(-.62,-1.18,.22),vec3(.46,-1.62,.52),.20,.27)-fold(p*1.8,3.)*.5,.10); h=smin(h,cap(p,vec3(.60,-1.10,.15),vec3(-.10,-1.50,.42),.20,.22)-fold(p*1.8,5.)*.5,.06); r=U(r,vec2(h*.8,8.)); } { vec2 g=bryle(p,.205); r=U(r,vec2(g.x,9.)); }` +
      KABAT(2, true),
    mat:
      oci('.10,.16,.20').replace('else ', '') +
      kuze('.53,.385,.31', 0.85, 0, 0, '.085,.06,.045', 0.5) +
      `if(id==7) hairy(m,p,vec3(sign(p.x+.10)*(.75+.5*abs(p.x)),-.55,-.1),vec3(.120,.074,.044),.26,1.); else if(id==4){ wool(m,p,vec3(.52,.52,.49)); m.im=.35; if(p.z>.4&&(abs(p.x)<.028&&abs(p.y-.72)<.085||abs(p.x)<.085&&abs(p.y-.72)<.028)){ m.al=vec3(.34,.040,.035); m.im=.9; } } else if(id==8){ vec3 c=vec3(.29,.285,.285)*(.75+.5*vn(p*vec3(4.,5.,4.))); fur(m,p,n,n+vec3(p.x*.5,-.5,.1),c,.075,.75); m.al=c*.62; } else if(id==9){ metal(m,p,vec3(.16,.12,.07),0.); m.sp*=.6; } else if(id==23) wool(m,b,vec3(.36,.36,.34)); else if(id>3) wool(m,b,vec3(.17,.165,.150)); if(id<3) cocky(m,p,.205);`
  },
  zlodejka: {
    face: { AGE: 0, BR: 0.72, NW: 0.74, NL: 0.88, JW: 0.82, CH: 0.8, LF: 1.4, EO: 1.0, GX: 0.22, MW: 0.85 },
    head: [0.5, 0.07, 0.07],
    body: [0.22, 0, 0],
    bg: 0,
    side: 1,
    fire: 0.6,
    map:
      HM +
      `r=U(r,vec2(smax(vlasy(p,.50,.05),p.y-.30,.05),7.)); { vec2 k=knitcap(p,.06); r=U(r,vec2(k.x,5.)); r=U(r,vec2(k.y,6.)); } { float k=rouska(p,.13,-.25)-.045*abs(sin(p.y*6.5+p.x*1.6+vn(p*2.)*2.))-.014*abs(sin(atan(p.x,p.z)*22.)); k=smin(k,scarf(b,-1.18,.70),.10); r=U(r,vec2(k*.75,8.)); }` +
      BUNDA,
    mat:
      oci('.13,.16,.07') +
      kuze('.55,.37,.28', 0.8, 0, 0.12, '.045,.03,.022', 0.75) +
      `if(id==7) hairy(m,p,vec3(sign(p.x)*.35,-1.,.1),vec3(.060,.042,.030),.34,1.); else if(id==5||id==6) knit(m,p,vec3(.060,.075,.095),21.); else if(id==8) knit(m,p,vec3(.205,.046,.040),16.); else if(id==22) metal(m,b,vec3(.3,.29,.26),.2); else leather(m,b,vec3(.080,.052,.038));`
  },
  veteran: {
    face: { AGE: 0.8, BR: 1.15, NW: 1.02, JW: 1.12, CH: 1.1, CK: 0.55, BT: 0.7, EO: 0.7, MC: -0.3 },
    head: [-0.42, 0.06, 0.02],
    body: [-0.18, 0, 0],
    bg: 0,
    side: -1,
    defs: `float jizva(vec3 p){ float x=p.x+.022*sin(p.y*15.); vec3 a=vec3(x,p.yz); return min(cap(a,vec3(.12,.60,.88),vec3(.30,.13,.88),.0,.0),cap(a,vec3(.36,-.17,.82),vec3(.47,-.46,.70),.0,.0)); }`,
    map:
      HM +
      `r.x=smax(r.x,-(jizva(p)-.024),.070); r=U(r,vec2(vlasy(p,.58,.06),7.)); r=U(r,vec2(vousy(p,-.6,.012)*.85,8.)); r=U(r,vec2(knir(p,.8,.02),8.));` +
      KABAT(4, true),
    mat:
      oci('.13,.17,.20') +
      `if(id==1){ skin(m,p,n,vec3(.44,.29,.205),.55,1.1,.25,vec3(.035,.026,.02),1.25); float j=jizva(p); if(j<.10) m.hk=0.; m.al=mix(m.al,vec3(.62,.33,.27),sst(.085,.045,j)*.9); m.al=mix(m.al,vec3(.17,.035,.03),sst(.030,.008,j)*.85); m.im=max(m.im,sst(.12,.06,j)*.9); } else if(id==3) skin(m,p,n,vec3(.44,.29,.205),.55,1.1,.25,vec3(.035,.026,.02),0.); else if(id==7) hairy(m,p,vec3(p.x*.7+.2,.10-.9*sst(.45,.7,abs(p.x)),-.7),mix(vec3(.065,.05,.038),vec3(.17,.16,.15),sst(.5,.75,abs(p.x))*.6),.15,1.); else if(id==8) hairy(m,p,vec3(p.x*.4,-1.,.2),mix(vec3(.080,.060,.045),vec3(.17,.16,.15),sst(.55,.8,vn(p*vec3(5.,2.,5.)))*.7),.085,.9); else if(id==23){ wool(m,b,vec3(.46,.45,.41)); m.al=mix(m.al,vec3(.030,.045,.085),sst(.44,.52,fract(b.y*4.6+.1*sin(b.x*3.)))*sst(1.,.92,fract(b.y*4.6+.1*sin(b.x*3.)))); m.im=.35; } else if(id==22) metal(m,b,vec3(.35,.27,.12),.4); else wool(m,b,vec3(.150,.145,.100));`
  },
  babka: {
    face: {
      AGE: 1.5,
      FW: 1.02,
      BR: 0.74,
      NW: 1.12,
      NL: 1.02,
      JW: 0.84,
      CH: 0.84,
      LF: 0.35,
      BT: 1.2,
      EO: 0.58,
      CK: 0.18,
      MW: 0.8,
      MC: 0.55,
      FAT: 0.38
    },
    head: [0.34, 0.1, 0.05],
    body: [0.12, 0, 0],
    bg: 0,
    side: 1,
    breath: [-0.62, -0.6, 0.3],
    map:
      HM +
      `r=U(r,vec2(smax(vlasy(p,.66,.045),p.y-.86,.05),7.)); r=U(r,vec2(satek(p-vec3(0.,-.04,0.),b,1.13)*.8,8.)); { float k=el(p-vec3(.02,-1.33,.60),vec3(.19,.14,.14)); k=smin(k,smax(cap(p,vec3(-.06,-1.40,.62),vec3(-.34,-2.35,.88),.05,.26),abs(p.z-.68-.10*sin(p.x*9.))-.09,.05),.06); k=smin(k,smax(cap(p,vec3(.08,-1.40,.62),vec3(.30,-2.25,.90),.05,.25),abs(p.z-.72-.10*sin(p.x*8.))-.09,.05),.06); r=U(r,vec2(k*.85,8.)); }` +
      VATNIK,
    mat:
      oci('.14,.17,.18') +
      kuze('.50,.335,.25', 1.25, 0, 0, '.30,.28,.25', 0.6) +
      `if(id==7) hairy(m,p,vec3(sign(p.x),-.35,0.),vec3(.36,.34,.31),.20,1.); else if(id==8){ wool(m,p,vec3(.2)); m.al=kvet(p*.9,n,vec3(.205,.034,.032),vec3(.46,.37,.24),vec3(.36,.16,.05),1.9)*(.62+.5*fbm(p*3.)); m.im=.5; } else ` +
      MAT_VAT('vec3(.095,.115,.145)')
  },
  deda: {
    face: { AGE: 1.25, BR: 1.1, NW: 1.18, NL: 1.1, BT: 1.0, EO: 0.66, CK: 0.3 },
    head: [-0.36, 0.06, -0.04],
    body: [-0.12, 0, 0],
    bg: 2,
    side: 1,
    breath: [0.55, -0.62, 0.5],
    map:
      HM +
      `{ vec2 u=usanka(p,0.); r=U(r,vec2(u.x*.8,5.)); r=U(r,vec2(u.y,6.)); } r=U(r,vec2(smax(vlasy(p,.34,.09),.52-abs(p.x),.06),7.)); r=U(r,vec2(vousy(p,.85,.09)*.8,8.)); r=U(r,vec2(knir(p,1.5,.10),8.));` +
      KOZICH,
    mat:
      oci('.15,.20,.24') +
      kuze('.50,.33,.24', 1.1, 0, 0, '.36,.34,.31', 1.25) +
      srst(5, '.20,.145,.100', 0.2) +
      srst(24, '.42,.36,.27', 0.2, 'b') +
      `if(id==6) leather(m,p,vec3(.12,.075,.05)); else if(id==7||id==8) hairy(m,p,vec3(p.x*.55,-1.,.25),vec3(.52,.50,.46),.32,1.); else semis(m,b,vec3(.235,.150,.088));`
  },
  obchodnik: {
    face: { AGE: 0.8, BR: 1.0, NW: 1.2, NL: 1.05, FAT: 0.85, JW: 1.12, BT: 1.0, EO: 0.62, MC: 1.1, MW: 1.05 },
    head: [0.3, 0.02, 0.08],
    body: [0.1, 0, 0],
    bg: 3,
    side: 1,
    fire: 0.5,
    map:
      HM +
      `r=U(r,vec2(papacha(p+vec3(0.,.13,0.))*.75,5.)); r=U(r,vec2(vlasy(p,.40,.05),7.)); r=U(r,vec2(knir(p,1.2,-.02),7.)); { float g=el(p-vec3(0.,-1.02,.84),vec3(.16,.20,.12))-(fbm(p*vec3(9.,3.,9.))-.5)*.08; r=U(r,vec2(g,7.)); }` +
      KOZICH,
    mat:
      oci('.12,.09,.05') +
      kuze('.50,.32,.225', 1.0, 0.8, 0, '.03,.022,.016', 1.4) +
      srst(5, '.105,.075,.055', 0.22) +
      srst(24, '.34,.27,.18', 0.22, 'b') +
      `if(id==7) hairy(m,p,vec3(sign(p.x)*.8,-.55,.1),vec3(.050,.036,.026),.17,1.); else semis(m,b,vec3(.27,.175,.100));`
  },
  kluk: {
    face: { AGE: 0, FW: 0.96, BR: 0.56, NW: 0.78, NL: 0.88, JW: 0.82, CH: 0.8, LF: 1.05, EO: 0.92, MW: 0.72, MC: 0.22, FAT: 0.12 },
    head: [-0.26, 0.06, 0.05],
    body: [-0.06, 0, 0],
    bg: 0,
    side: -1,
    fire: 0.6,
    fill: [0.04, 0.05, 0.066],
    key: [-4.7, 2.3, 3.9],
    keyc: [0.86, 0.58, 0.34],
    breath: [-0.66, -0.66, 0.3],
    map:
      HM +
      `r=U(r,vec2(smax(vlasy(p,.50,.10),p.y-.80,.05),7.)); { float f=1e3; for(int i=0;i<8;i++){ float x=-.46+.13*float(i); f=smin(f,cap(p,vec3(x*.7-.12,.86,.56),vec3(x*1.08+.07,.43+.07*sin(x*13.+1.),.860-.32*x*x),.11,.018),.05); } r=U(r,vec2(f,7.)); } r=U(r,vec2(kapuce(p-vec3(0.,.02,0.),.22,1.10)*.8,8.)); r=U(r,vec2(lem(p-vec3(0.,.02,0.),.30,1.10,.20)*.75,24.)); r=U(r,vec2(scarf(b,-1.42,.62)*.8,23.)); { vec3 w=b; b=b*.92; b.y-=.04; float t=torso(b,.24)-fold(b,6.)*1.15; r=U(r,vec2(t*.80,20.)); r=U(r,vec2(lega(b,t-.02,.20),20.)); r=U(r,vec2(knof(b,t,.10,-2.2,.7,.08),22.)); b=w; }`,
    mat:
      oci('.13,.12,.07') +
      kuze('.54,.39,.305', 0.8, 0, 0.06, '.075,.055,.04', 0.65) +
      `if(id==24) fur(m,p,n,n*.8+vec3(p.x*.4,p.y*.35,.1),vec3(.20,.155,.108),.24,1.); else if(id==7) hairy(m,p,vec3(p.x*.6+.25,-1.,.2),vec3(.092,.066,.044),.24,1.); else if(id==22){ metal(m,b,vec3(.11,.10,.08),.3); m.sp*=.25; } else if(id==23) knit(m,b,vec3(.20,.075,.045),14.); else { wool(m,id==8?p:b,vec3(.105,.122,.092)); m.bk=7; }`
  },
  vojak: {
    face: { AGE: 0.3, BR: 0.95, NW: 0.95, JW: 1.0, CK: 0.45, BT: 0.4, EO: 0.9, MC: -0.35, LF: 1.1 },
    head: [0.38, 0.02, 0],
    body: [0.16, 0, 0],
    bg: 0,
    side: -1,
    breath: [-0.62, -0.62, 0.45],
    map: HM + `r=U(r,vec2(helma(p),5.)); r=U(r,vec2(vlasy(p,.40,.03),7.)); r=U(r,vec2(reminek(p)*.8,6.)); ` + KABAT(8, false),
    mat:
      oci('.12,.15,.17') +
      kuze('.49,.33,.245', 0.8, 0.35, 0.5, '.07,.05,.035', 0.95) +
      `if(id==5){ metal(m,p,vec3(.095,.110,.070),.35); m.sp*=.45; m.gl=14.; if(p.z>.3){ vec2 s=p.xy-vec2(-.12,.80); float a=atan(s.x,s.y),rr=length(s),k=abs(fract(a/1.2566)-.5)*2.,st=mix(.055,.135,pow(k,1.3)); if(rr<.16) m.im=.95; if(rr<st) m.al=mix(vec3(.30,.036,.028),m.al,sst(.62,.75,vn(p*16.))*.8); } } else if(id==6) leather(m,p,vec3(.10,.065,.04)); else if(id==7) hairy(m,p,vec3(p.x,-1.,0.),vec3(.09,.065,.045),.1,1.); else if(id==22) metal(m,b,vec3(.35,.27,.12),.3); else { wool(m,b,vec3(.175,.158,.120)); if(id==21&&b.z>.1&&abs(abs(b.x)-.52)<.16&&b.y>-2.0&&b.y<-1.70) m.al=vec3(.17,.028,.024); }`
  },
  zek: {
    face: { AGE: 1.05, BR: 1.25, NW: 1.15, NB: 0.6, JW: 1.12, CH: 1.12, CK: 0.9, BT: 0.9, EO: 0.66, MC: -0.6, LF: 0.8 },
    head: [-0.4, 0.1, -0.05],
    body: [-0.16, 0, 0],
    bg: 6,
    side: -1,
    snow: 0.4,
    breath: [-0.62, -0.52, 0.42],
    defs: `vec2 cigo(vec3 p){ vec3 a=vec3(-.13,-.675,.92),c=vec3(-.40,-.76,1.42); vec3 u=normalize(c-a),q=p-a; float h=dot(q,u),L=length(c-a); return vec2(max(length(q-u*h)-.036,abs(h-L*.5)-L*.5),h/L); }\nfloat jizva(vec3 p){ float x=p.x+.02*sin(p.y*17.); return cap(vec3(x,p.yz),vec3(.40,-.16,.80),vec3(.52,-.72,.56),.0,.0); }`,
    map:
      `{ vec3 k=p; k.x+=.035*gs(p.y+.08,.14)*sst(.5,.9,p.z); r=head(k); r.x=smax(r.x,-(jizva(p)-.018),.055); } r=U(r,vec2(neckS(p,b),3.)); r=U(r,vec2(cigo(p).x*.9,10.));` +
      VATNIK +
      `{ float t0=torso(b,.14); r=U(r,vec2(max(bx(b-vec3(.98,-2.55,.60),vec3(.36,.16,.6),.02),abs(t0-.13)-.03),23.)); }`,
    mat:
      oci('.10,.12,.13') +
      kuze('.44,.295,.22', 0.55, 1.25, 0.2, '.035,.028,.022', 1.1) +
      `if(id==10){ float h=cigo(p).y; m.al=vec3(.44,.40,.33)*(.8+.3*vn(p*40.)); m.al=mix(m.al,vec3(.10,.09,.085),sst(.86,.90,h)); m.em=vec3(1.0,.20,.028)*sst(.90,.95,h)*(.35+.9*vn(p*50.)); m.im=1.; } else if(id==23){ wool(m,b,vec3(.40,.38,.33)); float k=fract(b.x*7.),h=h11(floor(b.x*7.)); if(abs(b.y+2.55)<.085&&(k<.22||h>.4&&abs(b.y+2.55+(h-.7)*.2)<.018&&k<.75)) m.al*=.22; } else ` +
      MAT_VAT('vec3(.115,.125,.135)') +
      ` if(id==1){ float j=jizva(p); m.al=mix(m.al,vec3(.56,.31,.25),sst(.075,.040,j)*.85); m.al=mix(m.al,vec3(.16,.04,.035),sst(.026,.006,j)*.8); m.im=max(m.im,sst(.11,.05,j)*.8); float ln=p.y-.50-.10*gs(abs(p.x)-.36,.15)+max(-p.z,0.)*1.5+.5*sst(.5,.66,abs(p.x))*sst(.0,.3,p.z),s=sst(-.05,.12,ln); m.al=mix(m.al,m.al*vec3(.50,.50,.53),s*.8); if(s>.1&&m.hk<.5){ m.hk=1.; m.hl=.038; m.hn=.55*s; m.hc=vec3(.075,.066,.060); m.hd=normalize(n+vec3(0.,-.4,.2)); } }`
  },
  vedkyne: {
    face: { AGE: 0.35, BR: 0.78, NW: 0.8, JW: 0.86, EO: 0.98, BT: 0.5, NL: 0.9 },
    head: [0.36, 0.05, 0.03],
    body: [0.14, 0, 0],
    bg: 1,
    side: 1,
    fire: 0.2,
    warm: [0.2, 0.22, 0.07],
    map:
      HM +
      `r=U(r,vec2(vlasy(p,.50,.05),7.)); { vec2 e=resp(p); r=U(r,vec2(e.x,5.)); r=U(r,vec2(e.y,6.)); } r=U(r,vec2(kapuce(p,.36,.96)*.8,8.)); r=U(r,vec2((stand(b,-1.38,.36,.60,.09,-1.)-fold(b*1.6,3.)*.35)*.85,8.));` +
      PLAST(5),
    mat:
      oci('.11,.17,.13') +
      kuze('.53,.37,.285', 0.7, 0, 0.08, '.07,.05,.035', 0.7) +
      `if(id==7) hairy(m,p,vec3(sign(p.x)*.6,-.8,.1),vec3(.115,.080,.052),.26,1.); else if(id==5) rubber(m,p,vec3(.040,.046,.046)); else if(id==6){ metal(m,p,vec3(.085,.092,.080),.7); m.sp*=.20; m.im=.6; { vec3 f=vec3(abs(p.x),p.yz)-vec3(.44,-.66,.90); float R=length(f); m.al=mix(m.al,vec3(.24,.040,.030),sst(.200,.215,R)*sst(.262,.250,R)); } } else { rubber(m,id==8?p:b,vec3(.170,.180,.135)); m.sp=.16; }`
  },
  pop: {
    face: { AGE: 0.95, BR: 1.12, NW: 1.0, NL: 1.12, CK: 0.6, BT: 0.7, EO: 0.7, JW: 0.95 },
    head: [0.24, 0.08, 0.02],
    body: [0.08, 0, 0],
    bg: 5,
    side: -1,
    snow: 0,
    fire: 0.45,
    map:
      HM +
      `r=U(r,vec2(vousy(p,1.25,.08)*.8,7.)); r=U(r,vec2(knir(p,1.25,.10),7.)); r=U(r,vec2(kapuce(p,.42,.98)*.8,8.)); { float t=torso(b,.16)-fold(b,7.)*1.1; r=U(r,vec2(t*.8,20.)); vec3 c=b-vec3(.34,-2.42,1.16); c.yz*=r2(-.12); float k=min(bx(c,vec3(.050,.32,.03),.02),min(bx(c-vec3(0.,.11,0.),vec3(.18,.045,.03),.02),bx(c-vec3(0.,.23,0.),vec3(.09,.035,.03),.02))); { vec3 e=c-vec3(0.,-.14,0.); e.xy*=r2(-.35); k=min(k,bx(e,vec3(.10,.035,.03),.02)); } r=U(r,vec2(k,22.)); }`,
    mat:
      oci('.13,.11,.07') +
      kuze('.45,.31,.23', 0.5, 0, 0, '.10,.085,.07', 1.5) +
      `if(id==7) hairy(m,p,vec3(p.x*.45,-1.,.2),vec3(.115,.098,.082),.36,1.); else if(id==22) metal(m,b,vec3(.55,.40,.16),.12); else { wool(m,id==8?p:b,vec3(.040,.038,.042)); m.sp=.06; }`
  },
  maskovany: {
    head: [-0.32, 0.1, 0.02],
    body: [-0.1, 0, 0],
    bg: 0,
    side: -1,
    fire: 1.3,
    map:
      `{ vec4 g=gp5(p); r=vec2(g.x,4.); r=U(r,vec2(g.y,5.)); r=U(r,vec2(g.z,6.)); r=U(r,vec2(g.w,7.)); } r=U(r,vec2(kapuce(p,.42,1.)*.8,8.));` +
      PLAST(3),
    mat: `if(id==4){ rubber(m,p,vec3(.190,.200,.170)); m.sp=.20; } else if(id==5) metal(m,p,vec3(.22,.21,.18),.4); else if(id==6) okular(m,p); else if(id==7){ metal(m,p,vec3(.060,.075,.048),.9); m.sp*=.22; m.im=.5; } else { rubber(m,id==8?p:b,vec3(.085,.095,.070)); m.sp=.18; }`
  },
  opilec: {
    face: { AGE: 0.9, BR: 1.0, NW: 1.35, NL: 1.05, FAT: 0.35, BT: 1.2, EO: 0.46, MC: 0.3, CK: 0.2, GY: -0.15 },
    head: [0.3, 0.14, 0.16],
    body: [0.05, 0, 0.03],
    bg: 0,
    side: 1,
    breath: [0.6, -0.66, 0.6],
    map:
      HM +
      `{ vec2 k=knitcap(p,.05); r=U(r,vec2(k.x,5.)); r=U(r,vec2(k.y,6.)); float o=length(p-vec3(.05,1.52,-.20))-.23-(fbm(p*7.)-.5)*.10; r=U(r,vec2(o*.8,9.)); } r=U(r,vec2(smax(vlasy(p,.36,.10),p.y-.32,.05),7.)); r=U(r,vec2(vousy(p,.02,.05)*.85,8.)); r=U(r,vec2(knir(p,1.1,.04),8.));` +
      PARKA(9),
    mat:
      oci('.12,.16,.18') +
      kuze('.52,.31,.225', 2.6, 0, 0.25, '.12,.07,.035', 1.4) +
      srst(24, '.20,.155,.105', 0.22, 'b') +
      `if(id==5||id==6) knit(m,p,id==6?vec3(.30,.27,.20):vec3(.24,.050,.042),21.); else if(id==9) fur(m,p,n,n,vec3(.38,.35,.28),.12,1.); else if(id==7||id==8) hairy(m,p,vec3(p.x*.6,-1.,.2),vec3(.150,.085,.042),.17,1.); else { wool(m,b,vec3(.150,.120,.085)); m.bk=7; }`
  },
  najemnik: {
    head: [0.24, 0.1, 0.16],
    body: [0.1, 0, 0],
    bg: 6,
    side: 1,
    fire: 0.25,
    snow: 0,
    ...STUDENA,
    map: `r=vec2(obrys(p),4.); { vec3 a=vec3(abs(p.x),p.yz)-vec3(.79,-.04,-.12); r=U(r,vec2(el(a,vec3(.06,.27,.16)),4.)); } r=U(r,vec2(neckS(p,b),3.)); r=U(r,vec2(smax(torso(b,-.02)-fold(b,2.)*.25,b.y+1.78+.55*gs(b.x,.75)-.0,.06),23.)); { float o=torso(b,.12)-fold(b,6.)*.7,v=abs(b.x)-mix(.10,.76,sst(-3.6,-1.7,b.y)); r=U(r,vec2(smax(o*.85,-v,.05),20.)); r=U(r,vec2(lapel(b,o,.70,.02,.44,.12)*.85,21.)); }`,
    mat: `if(id==4){ skin(m,p,n,vec3(.40,.28,.22),.2,.4,0.,vec3(.05),0.); m.hk=0.; m.im=0.; sum(m,p,n); } else if(id==3) skin(m,p,n,vec3(.40,.28,.22),.2,0.,0.,vec3(.05),0.); else if(id==23){ knit(m,b,vec3(.40,.39,.35),26.); m.al=vec3(.36,.355,.32)*(.75+.4*fbm(b*3.))*(.86+.14*sin(b.x*60.)); } else if(id==21) wool(m,b,vec3(.085,.022,.024)); else { wool(m,b,vec3(.20,.045,.042)); float f=fract(b.x*3.4); m.al=mix(m.al,vec3(.25,.20,.14),sst(.62,.70,f)*sst(1.,.93,f)*.7); }`
  },
  najemnice: {
    face: { JW: 0.88, CH: 0.85 },
    head: [-0.22, 0.08, -0.12],
    body: [-0.08, 0, 0],
    bg: 6,
    side: -1,
    fire: 0.25,
    snow: 0,
    ...STUDENA,
    rim: [-3.4, 1.2, -1.7],
    map: `r=vec2(obrys(p),4.); r=U(r,vec2(neckS(p,b),3.)); r=U(r,vec2(vlasy(p,.62,.07),7.)); { float i; float k=natacky(p,i); if(k<r.x){ r=vec2(k,8.); gId=i; } } r=U(r,vec2(torso(b,-.02),3.)); { float o=torso(b,.12)-fold(b,8.)*.7,v=abs(b.x)-mix(.02,.70,sst(-3.1,-1.7,b.y)); r=U(r,vec2(smax(o*.85,-v,.05),20.)); r=U(r,vec2(lapel(b,o,.64,-.04,.36,.12)*.85,21.)); }`,
    mat: `if(id==4){ skin(m,p,n,vec3(.44,.31,.25),.2,0.,0.,vec3(.05),0.); m.hk=0.; m.im=0.; sum(m,p,n); } else if(id==3) skin(m,p,n,vec3(.44,.31,.25),.2,0.,0.,vec3(.05),0.); else if(id==7) hairy(m,p,vec3(p.x*.5,-.6,-.4),vec3(.125,.085,.055),.16,1.); else if(id==8){ float k=mod(gId*1.7,4.); m.al=(k<1.?vec3(.40,.16,.18):k<2.?vec3(.16,.24,.30):k<3.?vec3(.40,.32,.15):vec3(.20,.27,.17))*.62; m.sp=.5; m.gl=20.; m.im=.4; } else if(id==21) wool(m,b,vec3(.10,.045,.085)); else { wool(m,b,vec3(.2)); m.al=kvet(b*.8,n,vec3(.085,.100,.165),vec3(.44,.15,.13),vec3(.45,.36,.20),1.7)*(.7+.5*fbm(b*3.)); m.im=.5; }`
  },
  domovnik: {
    face: { FAT: 0.9, JW: 1.18, CH: 1.1 },
    head: [0.18, 0.02, 0.05],
    body: [0.12, 0, 0],
    bg: 1,
    side: 1,
    fire: 0.3,
    snow: 0,
    ...STUDENA,
    map: `r=vec2(obrys(p)-.05,4.); { vec3 a=vec3(abs(p.x),p.yz)-vec3(.86,-.04,-.12); r=U(r,vec2(el(a,vec3(.07,.29,.17)),4.)); } r=U(r,vec2(neckS(p,b)-.12,3.)); { vec2 k=kepka(p*.94); r=U(r,vec2(k.x*.9,5.)); r=U(r,vec2(k.y*.9,6.)); } { float t=torso(b*.94,.20)-fold(b,4.)*.9; r=U(r,vec2(t*.85,20.)); r=U(r,vec2(lega(b,t-.02,.24),20.)); r=U(r,vec2(knof(b,t,.12,-2.15,.70,.095),22.)); r=U(r,vec2(flap(b,-1.30,.74,.88,.42,.12,.060)*.85,21.)); } { vec3 k=b-vec3(-.80,-1.92,1.66); k.xz*=r2(-.25); r=U(r,vec2(klice(k*1.55)*.52,24.)); vec3 h=b-vec3(-.90,-1.52,1.62); h.xy*=r2(1.2); r=U(r,vec2(pest(h),25.)); r=U(r,vec2(cap(b,vec3(-1.30,-1.95,1.35),vec3(-2.3,-3.2,.7),.35,.55)-fold(b,2.)*.5,20.)); }`,
    mat: `if(id==4){ skin(m,p,n,vec3(.42,.29,.22),.3,.5,0.,vec3(.05),0.); m.hk=0.; m.im=0.; sum(m,p,n); } else if(id==3) skin(m,p,n,vec3(.42,.29,.22),.3,.5,0.,vec3(.05),0.); else if(id==5||id==6){ wool(m,p,vec3(.095,.090,.085)); if(id==6) m.al*=.6; } else if(id==24){ metal(m,b,vec3(.42,.34,.19),.35); m.im=.9; m.em=vec3(.030,.045,.060); } else if(id==25){ leather(m,b,vec3(.10,.070,.050)); m.sp=.18; } else if(id==22){ metal(m,b,vec3(.16,.13,.08),.3); m.sp*=.25; } else { wool(m,b,vec3(.105,.105,.115)); if(id==21) m.al*=.75; }`
  },
  pes: {
    head: [-0.44, 0.1, 0.1],
    body: [-0.1, 0, 0],
    bg: 0,
    side: -1,
    breath: [-0.95, -0.62, 0.35],
    fill: [0.036, 0.045, 0.06],
    key: [-4.9, 2.3, 3.6],
    keyc: [1.1, 0.74, 0.43],
    defs: `vec3 blok(vec3 p){ return p-RH*vec3(.30,.02,0.); }\nfloat usi(vec3 p){ vec3 a=p-vec3(-.60,.62,-.10); float l=smin(cap(p,vec3(-.46,.62,-.12),vec3(-.80,.98,-.08),.17,.15),cap(p,vec3(-.80,.98,-.08),vec3(-1.06,.60,.22),.15,.05),.10); float r=smin(cap(p,vec3(.50,.66,-.12),vec3(.84,.60,.0),.15,.17),cap(p,vec3(.84,.60,.0),vec3(.96,-.02,.14),.17,.08),.12); vec3 c=p-vec3(.60,.62,0.); return min(l,r)-(fbm(p*6.)-.5)*.05; }
float obojek(vec3 p){ vec3 c=p-vec3(0.,-1.22,-.68); c.yz*=r2(-.38); float r=length(c.xz*vec2(1.,.96)),a=atan(c.x,c.z); return length(vec2(r-.90,c.y+.03*sin(a*5.)))-.075-.018*sin(a*46.+c.y*30.); }`,
    map: `p=blok(p); r=psisko(p,0.); r=U(r,vec2(usi(p)*.8,8.)); r=U(r,vec2(obojek(p)*.8,9.)); r=U(r,vec2(cap(p,vec3(-.12,-1.55,.20),vec3(-.30,-2.7,.50),.06,.055)-.014*sin(p.y*42.),9.));`,
    mat: `p=blok(p); if(id==2){ vec3 e=(vec3(abs(p.x),p.yz)-vec3(.255,.175,.735))/.114; float a=length(e.xy-vec2(-.05,-.06)); m.al=mix(vec3(.115,.055,.020),vec3(.008),sst(.46,.36,a)); m.al*=sst(1.02,.70,a); m.sp=.25; m.gl=60.; m.im=1.; m.em=KEYC*(sst(.17,.09,length(e.xy-vec2(-.22,.28)))*.55+.05*sst(.6,.2,length(e.xy-vec2(.15,-.25)))); } else if(id==5){ m.al=vec3(.020,.017,.017); m.sp=.55; m.gl=16.; m.bk=6; m.im=.7; } else if(id==9){ wool(m,p,vec3(.30,.24,.16)); m.im=.25; } else { float f=fbm(p*2.2+4.),mu=sst(.80,1.20,p.z),nk=sst(-.2,-1.1,p.y),ax=abs(p.x); vec3 c=mix(vec3(.215,.160,.108),vec3(.090,.067,.048),sst(.35,.65,f)); c=mix(c,vec3(.066,.053,.045),mu*sst(-.25,-.05,p.y)*.75); c=mix(c,vec3(.26,.215,.155),sst(-.02,-.28,p.y)*sst(.2,.6,p.z)*.75); c=mix(c,vec3(.27,.20,.125),gs(length(vec2(ax-.20,p.y-.42)),.09)*sst(.3,.6,p.z)*.8); c=mix(c,vec3(.24,.21,.165),gs(p.x-.1,.45)*sst(-1.5,-2.,p.y)*.6); float ho=sst(.63,.70,fbm(p*1.5+21.))*(1.-mu)*sst(.1,-.5,p.y); vec3 d=mix(vec3(p.x*1.4,p.y*1.0+.15,-.7),vec3(p.x*.3,-1.,.15),nk)+n*.35; vec2 oe=vec2(ax-.255,p.y-.175); float og=gs(length(oe),.26)*sst(.3,.6,p.z); d=mix(d,vec3(sign(p.x)*oe.x,oe.y,-.12)*4.,og); fur(m,p,n,d,c,mix(mix(mix(.10,.050,mu),.05,og),.24,nk)*(1.-.75*ho),1.-.85*ho); m.al=mix(m.al,vec3(.20,.115,.092)*(.7+.6*fbm(p*8.)),ho*.85); if(id==8) m.al*=.8; m.im=.5*sst(.42,.18,length(vec2(ax-.26,p.y-.17)))+.25*mu; }`
  },
  vlk: {
    head: [0.24, 0.2, -0.03],
    body: [0, 0, 0],
    bg: 2,
    side: 1,
    fire: 0.55,
    breath: [-0.75, -0.55, 0.4],
    cold: [0.075, 0.13, 0.19],
    defs: `float usi(vec3 p){ vec3 q=vec3(abs(p.x),p.yz); return ucho(q,vec3(.46,.55,-.16),vec3(.70,1.46,-.30),.34,.06)-(fbm(p*6.)-.5)*.05; }`,
    map: `r=psisko(p,1.); r=U(r,vec2(usi(p)*.8,8.));`,
    mat: `if(id==2){ vec3 e=(vec3(abs(p.x),p.yz)-vec3(.285,.205,.70))/.115; float a=length(e.xy*vec2(1.,1.1)-vec2(-.05,-.02)); m.al=vec3(.3,.16,.03); m.em=mix(vec3(.03,.015,.0),vec3(1.5,.90,.20),sst(.16,.26,a))*sst(1.15,.55,a)*1.5; m.sp=1.; m.gl=80.; m.im=1.; } else if(id==5){ m.al=vec3(.018,.017,.018); m.sp=1.0; m.gl=26.; m.bk=6; m.im=.7; } else if(id==6){ m.al=vec3(.50,.45,.34); m.sp=.6; m.gl=30.; m.im=.9; } else { float f=fbm(p*2.2+4.),mu=sst(.7,1.25,p.z),nk=sst(-.2,-1.1,p.y),ax=abs(p.x); vec3 c=mix(vec3(.105,.108,.115),vec3(.050,.050,.056),sst(.35,.65,f)); c=mix(c,vec3(.30,.285,.26),sst(.16,-.12,p.y)*sst(.10,.30,ax)*(1.-nk)*.85); c=mix(c,vec3(.040,.038,.040),mu*sst(-.12,.02,p.y)*.75); c=mix(c,vec3(.24,.225,.205),gs(length(vec2(ax-.24,p.y-.42)),.10)*sst(.2,.5,p.z)*.7); vec3 d=mix(vec3(p.x*1.5,p.y*1.0+.1,-.7),vec3(p.x*.35,-1.,.15),nk)+n*.35; fur(m,p,n,d,c,mix(mix(.17,.055,mu),.36,nk),1.); m.im=.35*sst(.6,.2,length(vec2(ax-.29,p.y-.2)))+.25*mu; }`
  },
  krysa: {
    head: [-0.55, 0.08, 0],
    body: [0, 0, 0],
    bg: 1,
    side: 1,
    fire: 0.4,
    snow: 0,
    key: [-4.6, 3.0, 3.6],
    keyc: [0.86, 0.58, 0.33],
    fill: [0.03, 0.04, 0.054],
    defs: `vec3 mista(int i,vec3 w){ return i==0?w+vec3(-.46,.08,0.):i==1?(w+vec3(1.52,-.10,1.7))*1.15:(w-vec3(1.62,.46,-2.3))*1.2; } mat2 toc(int i){ return i==0?r2(0.):i==1?r2(1.05):r2(-.95); }
float oci3(vec3 w){ float d=1e3; for(int i=0;i<5;i++){ float k=float(i); vec3 c=vec3(-1.55+.80*k+.2*sin(k*7.),1.32+.42*sin(k*4.3+1.),-3.0); d=min(d,min(length(w-c)-.034,length(w-c-vec3(.15,.02*sin(k*3.),0.))-.034)); } return d; }`,
    map: `for(int i=0;i<3;i++){ vec3 q=mista(i,w); float k0=i==0?.79:.92; if(i==0) q=RH*q; else q.xz*=toc(i); vec2 k=potkan(q*k0); k.x/=i==0?.79:1.1; if(k.x<r.x){ r=k; gId=float(i); } } { float g=bx(w-vec3(0.,-2.72,-.1),vec3(3.,.62,1.5),.05)-(fbm(w*2.)-.5)*.16; g=min(g,cap(w,vec3(-2.8,-2.36,1.40),vec3(2.8,-2.56,1.70),.34,.34)-.035*step(.90,fract(w.x*.62+.2))); g=min(g,cap(w,vec3(-3.4,-1.87,-1.6),vec3(3.4,-1.03,-2.4),.27,.27)-.03*step(.92,fract(w.x*.7+.4))); r=U(r,vec2(g*.8,20.)); } r=U(r,vec2(min(ocas(w,-.62,.4,1.),min(ocas(w,.95,2.6,.8),ocas(w,1.42,4.2,.55)))*.8,8.)); r=U(r,vec2(oci3(w),21.));`,
    mat: `int i=int(gId+.5); vec3 q=mista(i,w); if(i==0) q=RH*q; else q.xz*=toc(i); q*=i==0?.79:.92; vec3 e=(vec3(abs(q.x),q.yz)-vec3(.246,.022,.448))/.077; if(id==2){ m.al=vec3(.012); m.sp=.4; m.gl=70.; m.im=1.; m.em=i==0?KEYC*sst(.36,.16,length(e.xy-vec2(-.25,.30)))*.9+vec3(.075,.012,.006)*sst(1.,.2,length(e.xy)):vec3(1.5,.46,.12)*sst(1.05,.3,length(e.xy))*1.2; } else if(id==21){ m.al=vec3(0.); m.em=vec3(1.3,.42,.11)*(.35+.65*h11(floor(w.x*1.25+9.))); m.im=1.; } else if(id==5){ m.al=vec3(.30,.165,.14)*(.7+.5*fbm(q*7.)); m.ss=1.; m.sp=.2; m.im=.3; } else if(id==6){ m.al=vec3(.36,.20,.165); m.ss=1.; m.sp=.3; m.im=.5; } else if(id==7){ m.al=vec3(.46,.36,.19); m.im=.7; } else if(id==8){ m.al=vec3(.30,.18,.15)*(.65+.5*fbm(w*5.))*(.85+.15*sin(w.y*70.)); m.ss=1.; m.sp=.25; m.gl=14.; m.im=.5; } else if(id==20){ metal(m,w,vec3(.12,.115,.105),1.); m.sp*=.5; } else { float nk=sst(.2,-.8,q.z),og=gs(length(q.xy-vec2(sign(q.x)*.248,.025)),.18)*sst(.1,.35,q.z); vec3 c=mix(vec3(.165,.130,.100),vec3(.070,.056,.046),sst(.3,.7,fbm(q*2.6)+.25*q.y)); c=mix(c,vec3(.28,.235,.19),sst(-.40,-.90,q.y)*.7); vec3 d=vec3(q.x*.9,q.y*.4+.05-.6*sst(-.3,-1.,q.y),-1.)+n*.35; d=mix(d,vec3(q.x-sign(q.x)*.248,q.y-.025,-.1)*5.,og); fur(m,q,n,d,c,mix(mix(.085,.040,og),.20,nk),1.); m.im=.25*sst(-.2,.5,q.z)+.5*og; if(i>0){ m.al*=.50; m.hc*=.50; } }`
  },
  maroder: {
    face: { AGE: 0.6, BR: 1.15, JW: 1.1, EO: 0.74, BT: 0.5, FAT: 0.1 },
    head: [0.36, 0.08, 0],
    body: [0.14, 0, 0],
    bg: 0,
    side: -1,
    fire: 1.4,
    map:
      HM +
      `{ float d=smin(rouska(p,.055,3.),obrys(p)-.055,.05); d-=.012*abs(sin(atan(p.x,p.z)*24.))+(vn(p*vec3(2.,4.,2.))-.5)*.05; d=smin(d,neckS(p,b)-.07-.012*abs(sin(atan(p.x,p.z+.2)*20.)),.10); float h=(length(vec2(p.x/.60,(p.y-.035)/.170))-1.)*.17; d=smax(d,mix(-1.,-h,step(0.,p.z)),.04); r=U(r,vec2(d*.9,5.)); }` +
      ANORAK +
      `{ vec3 k=(b-vec3(.66,-2.60,1.44))/1.22; k.xy*=r2(-.58); k.xz*=r2(.45); vec2 a=ak(k)*1.15; r=U(r,vec2(a.x,24.)); r=U(r,vec2(a.y,25.)); }`,
    mat:
      oci('.10,.14,.16') +
      kuze('.46,.31,.23', 0.5, 0.2, 0.45, '.05,.036,.026', 1.1) +
      `if(id==5) knit(m,p,vec3(.034,.036,.042),24.); else if(id==24){ metal(m,b,vec3(.085,.088,.095),.30); m.im=.45; } else if(id==25){ m.al=vec3(.20,.092,.042)*(.6+.6*fbm(b*vec3(3.,14.,3.))); m.sp=.45; m.gl=22.; m.im=.35; } else if(id==23){ wool(m,b,vec3(.150,.140,.090)); m.bk=7; } else { wool(m,b,vec3(.075,.080,.072)); m.bk=7; }`
  },
  lupic: {
    face: { AGE: 0.55, BR: 1.2, JW: 1.08, EO: 0.72, CK: 0.2, BT: 0.5 },
    head: [-0.42, 0.1, 0.04],
    body: [-0.14, 0, 0],
    bg: 6,
    side: 1,
    rimc: [0.17, 0.3, 0.56],
    fill: [0.03, 0.038, 0.052],
    map:
      HM +
      `{ vec2 k=kepka(p); r=U(r,vec2(k.x,5.)); r=U(r,vec2(k.y,6.)); } r=U(r,vec2(vlasy(p,.36,.05),7.)); { float d=rouska(p,.060,-.13); d=smin(d,smax(cap(p,vec3(0.,-.80,.62),vec3(0.,-1.75,.80),.46,.16),p.y+.5,.1),.20); d-=(.5+.5*sin(p.x*7.+p.y*5.+vn(p*2.)*4.))*.045*sst(-.3,-.8,p.y)+.012*sin(p.y*16.+p.x*6.)*sst(.2,.6,abs(p.x)); d=smax(d,-(p.z-.04-.22*(p.y+.45)),.05); { float o=obrys(p)-.030; d=smin(d,smax(smax(o,abs(p.y+.24+.10*p.z)-.085,.03),p.z-.30,.05),.05); } r=U(r,vec2(d*.8,8.)); }` +
      PARKA(4) +
      `{ vec3 k=b-vec3(-1.40,-1.62,2.25); k.xy*=r2(.06); k.xz*=r2(.30); r=U(r,vec2(pacidlo(k)*.85,25.)); vec3 h=b-vec3(-1.34,-2.12,2.35); h.xy*=r2(.06); r=U(r,vec2(pest(h*.92),26.)); }`,
    mat:
      oci('.11,.13,.12') +
      kuze('.45,.30,.22', 0.55, 0.3, 0.25, '.04,.03,.022', 1.3) +
      srst(24, '.12,.10,.082', 0.2, 'b') +
      `if(id==5||id==6){ wool(m,p,vec3(.120,.105,.080)); m.al*=.75+.5*step(.5,fract(p.x*3.4))*step(.5,fract(p.z*3.4+p.y)); if(id==6) m.al*=.7; } else if(id==7) hairy(m,p,vec3(p.x,-1.,0.),vec3(.05,.04,.03),.12,1.); else if(id==8){ wool(m,p,vec3(.17,.045,.038)); m.bk=7; float k=length(fract(p.xy*3.6+vec2(.5*step(.5,fract(p.y*1.8)),0.))-.5); m.al=mix(m.al,vec3(.42,.38,.30),sst(.15,.11,k)*.75); } else if(id==25){ metal(m,b,vec3(.115,.120,.130),.85); m.sp*=.7; m.im=.5; } else if(id==26){ leather(m,b,vec3(.085,.062,.045)); m.sp=.18; } else { wool(m,b,vec3(.070,.080,.095)); m.bk=7; }`
  },
  medved: {
    head: [0.26, 0.1, -0.03],
    body: [0, 0, 0],
    bg: 2,
    side: 1,
    fire: 0.5,
    breath: [-0.7, -0.62, 0.4],
    cold: [0.075, 0.13, 0.19],
    defs: `vec2 medveda(vec3 p){ vec3 q=vec3(sqrt(p.x*p.x+.0006),p.yz); float d=el(q-vec3(0.,.26,-.16),vec3(.92,.78,.90)); d=smin(d,el(q-vec3(.46,-.16,-.06),vec3(.56,.58,.62)),.30); d=smin(d,el(q-vec3(.25,.37,.50),vec3(.30,.13,.26)),.16); float mz=el(q-vec3(0.,-.16,.66),vec3(.42,.34,.58)); mz=smin(mz,el(q-vec3(0.,-.17,1.08),vec3(.30,.25,.24)),.14); d=smin(d,mz,.15); d=smax(d,-(cap(q,vec3(.05,-.40,1.26),vec3(.46,-.36,.62),.012,.018)),.06); d=smin(d,cap(vec3(q.x*1.02,q.yz),vec3(0.,-.46,.40),vec3(0.,-.47,1.00),.25,.17),.05);
  d=smin(d,cap(p,vec3(0.,-.30,-.60),vec3(0.,-2.4,-1.0),1.05,1.55),.40); d=smin(d,el(p-vec3(0.,-3.2,-.85),vec3(2.4,1.9,1.5)),.5); d=smin(d,el(p-vec3(0.,-.95,-1.5),vec3(1.25,1.0,.9)),.4); d-=(fbm(p*3.2)-.5)*.20*sst(1.1,.1,p.z)+(vn(p*8.)-.5)*.03;
  vec3 e=q-vec3(.30,.20,.74); float re=length(e),op=max(e.y-.055,-.05-e.y); d=smin(d,smax(re-.115,-op,.012),.05); vec2 r=vec2(d,4.); r=U(r,vec2(re-.092,2.)); float n=el(q-vec3(0.,-.02,1.29),vec3(.19,.135,.10)); n=smax(n,-el(q-vec3(.085,-.045,1.39),vec3(.040,.032,.05)),.03); return U(r,vec2(n,5.)); }
float usi(vec3 p){ vec3 q=vec3(abs(p.x),p.yz)-vec3(.72,.84,-.28); float o=el(q,vec3(.27,.27,.16)); o=smax(o,-el(q-vec3(0.,-.01,.15),vec3(.17,.17,.12)),.04); return o-(fbm(p*6.)-.5)*.05; }`,
    map: `r=medveda(p); r=U(r,vec2(usi(p)*.8,8.));`,
    mat: `if(id==2){ vec3 e=(vec3(abs(p.x),p.yz)-vec3(.30,.20,.74))/.092; float a=length(e.xy-vec2(-.05,-.04)); m.al=mix(vec3(.10,.05,.02),vec3(.006),sst(.62,.48,a)); m.sp=.5; m.gl=70.; m.im=1.; m.em=KEYC*sst(.20,.09,length(e.xy-vec2(-.22,.28)))*.6; } else if(id==5){ m.al=vec3(.018,.015,.015); m.sp=.7; m.gl=20.; m.bk=6; m.im=.7; } else { float f=fbm(p*2.2+4.),mu=sst(.75,1.15,p.z),nk=sst(-.3,-1.2,p.y),ax=abs(p.x); vec3 c=mix(vec3(.112,.080,.056),vec3(.050,.037,.029),sst(.35,.65,f)); c=mix(c,vec3(.215,.165,.115),mu*.75); c=mix(c,vec3(.045,.032,.025),nk*.6); if(id==8) c*=.8; vec3 d=mix(vec3(p.x*1.3,p.y*1.0+.1,-.7),vec3(p.x*.35,-1.,.15),nk)+n*.35; fur(m,p,n,d,c,mix(mix(.19,.055,mu),.36,nk),1.); m.im=.35*sst(.6,.2,length(vec2(ax-.30,p.y-.2)))+.25*mu; }`
  }
};
export const IDS = Object.keys(CAST);

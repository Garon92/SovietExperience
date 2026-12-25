// Skládačka obličejů: z pár voleb (tvar, věk, kůže, oči, vlasy, vousy, jizva, čepice, odev) složí zápis pro pec na portréty.
// Barvy a míry obličeje jdou jako hodnoty, takže se kvůli nim shader nepřekládá znovu.
import type { Tvar } from '../../core/state';
import { BUNDA, Cast, KABAT, KOZICH, PARKA, PLAST, SVETR, VATNIK } from './odevy';
import { CEPICE2, Cepice2, NAVIC, NAVIC_MAT, Navic } from './doplnky';
/** Podoba z pasu a k tomu výbava, kterou má postava opravdu na sobě a v pasu se vybrat nedá. */
export type Podoba = Omit<Tvar, 'cepice' | 'odev'> & {
  cepice?: Tvar['cepice'] | 'papacha' | 'tubetejka' | 'tankukla' | Cepice2;
  odev?: Tvar['odev'] | 'plast' | 'oblek' | 'chalat' | 'svetr';
  maska?: 'gp5' | 'kukla' | 'sala' | 'svarbryle';
  /** co má navíc: sluchátka, čelovku, brýle na čele, šálu, pásku přes oko */ navic?: Navic[];
  /** barvy látek jako v postavách (#rrggbb): kožešina, čepice, oděv, šála */ barvy?: { koz?: string; cep?: string; odev?: string; sala?: string };
  /** stepní rysy: širší líce, víčko přes koutek */ step?: 1;
};
/** Barva látky postavy (sRGB) na odraz, se kterým počítá malba: o něco tmavší a šedší, portréty jsou nasvícené zblízka a barvy v nich křičí. */
const lin = (h: string, k = 0.85) => {
  const c = [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2 * k),
    l = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1;
  return c.map(x => +(x + (l - x) * 0.36).toFixed(4));
};
/** Barvy látek, když podoba nemá svoje. */
const KOZ0: Record<string, number[]> = { papacha: [0.062, 0.054, 0.048] },
  CEP0: Record<string, number[]> = {
    kulich: [0.09, 0.115, 0.15],
    kepka: [0.125, 0.108, 0.08],
    satek: [0.06, 0.1, 0.135],
    kapuce: [0.105, 0.122, 0.092],
    kapuceK: [0.105, 0.122, 0.092],
    tubetejka: [0.03, 0.042, 0.046],
    usankaD: [0.1, 0.065, 0.045]
  },
  ODEV0: Record<string, number[]> = {
    vatnik: [0.165, 0.16, 0.12],
    kabat: [0.11, 0.115, 0.125],
    kozich: [0.25, 0.16, 0.092],
    parka: [0.135, 0.15, 0.1],
    bunda: [0.08, 0.052, 0.038],
    plast: [0.15, 0.14, 0.105],
    svetr: [0.175, 0.15, 0.108],
    chalat: [0.221, 0.06, 0.034]
  };
const KUZE = ['.56,.40,.32', '.50,.34,.25', '.44,.29,.205', '.40,.25,.165', '.47,.32,.21'],
  OCI = ['.13,.18,.22', '.11,.17,.10', '.13,.09,.05', '.16,.17,.17', '.08,.06,.045'];
const VLAS = ['.030,.024,.020', '.075,.052,.036', '.120,.080,.048', '.205,.155,.092', '.120,.052,.027', '.155,.148,.140', '.350,.335,.310'],
  OBOCI = ['.022,.018,.015', '.045,.032,.022', '.075,.05,.03', '.15,.105,.06', '.11,.05,.022', '.11,.10,.095', '.36,.34,.31'];
/** Jizva přes tvář. */
const JIZ = `float jizva(vec3 p){ float x=p.x+.022*sin(p.y*15.); vec3 a=vec3(x,p.yz); return min(cap(a,vec3(.12,.60,.88),vec3(.30,.13,.88),.0,.0),cap(a,vec3(.36,-.17,.82),vec3(.47,-.46,.70),.0,.0)); }`;
const v3 = (s: string) => s.split(',').map(Number);
export function sloz(o: Podoba): Cast {
  const z = !!o.zena,
    v = o.vek ?? 1,
    f: Record<string, number> = z
      ? { BR: 0.62, NW: 0.76, NL: 0.9, JW: 0.82, CH: 0.8, LF: 1.22, EO: 0.94, MW: 0.76 }
      : { BR: 1.05, NW: 1.0, NL: 1, JW: 1.02, CH: 1, LF: 1, EO: 0.76, MW: 1 };
  f.AGE = [0.05, 0.45, 0.9, 1.35][v];
  f.BT = [0.35, 0.55, 0.95, 1.35][v] * (z ? 0.85 : 1);
  // s věkem se zavírají oči, tenčí rty a protahuje nos
  f.EO *= [1, 1, 0.94, 0.82][v];
  f.LF *= [1, 1, 0.88, 0.66][v];
  f.NL *= [1, 1, 1.02, 1.07][v];
  const t = o.tvar ?? 'hranaty';
  if (t === 'hubeny') {
    f.CK = 0.85;
    f.FW = 0.95;
    f.FAT = 0;
    f.JW *= 0.94;
  }
  if (t === 'kulaty') {
    f.FAT = z ? 0.42 : 0.72;
    f.JW *= 1.04;
    f.CK = 0.05;
  }
  if (t === 'hranaty') {
    f.JW *= 1.09;
    f.CH *= 1.08;
    f.CK = 0.3;
  }
  if (t === 'dlouhy') {
    f.FW = 0.93;
    f.CH *= 1.12;
    f.CK = 0.5;
    f.NL = (f.NL || 1) * 1.08;
  }
  f.NW *= [0.88, 1, 1.24][o.nos ?? 1];
  if (o.nos === 2) f.NB = 0.35;
  if (o.step) {
    f.EPI = 1;
    f.SL = 0.026;
    f.EO *= 0.86;
    f.CK = Math.min(f.CK || 0, 0.2);
    f.BR *= 0.86;
  }
  for (const [k, x] of Object.entries(o.miry || {}))
    f[k] = ['CK', 'FAT', 'NB', 'MC', 'GX', 'GY', 'SL'].includes(k) ? (f[k] || 0) + x : (f[k] ?? 1) * x;
  f.CK = Math.max(0, Math.min(1, f.CK || 0));
  f.FAT = Math.max(0, f.FAT || 0);
  const cep = o.cepice ?? 'ne',
    b = o.barva ?? 1,
    // šátek vlasy schová, ale žena je pod ním má
    // pod malou čepičkou by ofina visela ve vzduchu
    vl = cep === 'satek' ? 'ne' : cep === 'tubetejka' && o.vlasy === 'patka' ? 'kratke' : (o.vlasy ?? 'kratke'),
    maska = o.maska,
    // popruhy a šátky leží až na vlasech
    tl = { ne: '.0', jezek: '.020', kratke: '.050', patka: '.11', delsi: '.11', dlouhe: '.075', cop: '.075' }[vl],
    kus = cep in CEPICE2 ? CEPICE2[cep as Cepice2](tl) : null,
    navic = (o.navic || []).map(n =>
      NAVIC[n](
        cep === 'kulich'
          ? '(el(p-vec3(0.,.40,-.12),vec3(.885,.94,1.06))-.03)'
          : cep === 'kapuce' || cep === 'kapuceK'
            ? `(obrys(p)-${tl}-.02)`
            : `(obrys(p)-${tl})`
      )
    ),
    hat = kus
      ? kus.hat || ''
      : cep === 'ne' || cep === 'kapuce'
        ? ''
        : cep === 'satek'
          ? 'p.y-.86'
          : cep === 'tubetejka'
            ? 'p.y-.66+.40*sst(.20,.62,p.z)'
            : 'p.y-.34';
  // pod plynovkou není z obličeje vidět nic
  let m =
    maska === 'gp5'
      ? '{ vec4 g=gp5(p); r=vec2(g.x,10.); r=U(r,vec2(g.y,11.)); r=U(r,vec2(g.z,12.)); r=U(r,vec2(g.w,13.)); } r=U(r,vec2(neckS(p,b),3.));\n'
      : 'r=head(p);' + ' if(uJiz>.5) r.x=smax(r.x,-(jizva(p)-.022),.065);' + ' r=U(r,vec2(neckS(p,b),3.));\n';
  let H = '';
  if (vl === 'jezek') H = 'vlasy(p,.62,.020)';
  if (vl === 'kratke') H = 'vlasy(p,.60,.050)';
  if (vl === 'patka' || vl === 'delsi') H = 'vlasy(p,.50,.11)';
  if (vl === 'dlouhe' || vl === 'cop') H = 'vlasy(p,.62,.075)';
  // starší ženě vykukují zpod šátku vlasy
  if (cep === 'satek' && v >= 2) H = 'vlasy(p,.52,.045)';
  if (H && maska !== 'gp5' && maska !== 'kukla' && cep !== 'tankukla') {
    m += `{ float v=${H};`;
    if (vl === 'patka')
      m +=
        ' for(int i=0;i<8;i++){ float x=-.50+.13*float(i); v=smin(v,cap(p,vec3(x*.6-.22,.92,.52),vec3(x*1.02+.10,.46+.06*sin(x*13.+1.),.870-.30*x*x),.12,.02),.05); }';
    if (vl === 'delsi')
      m += ' vec3 q=vec3(abs(p.x),p.yz); v=smin(v,smax(el(q-vec3(.66,-.30,-.18),vec3(.25,.72,.44))-(fbm(p*vec3(7.,2.,7.))-.5)*.08,p.z-.42,.05),.10);';
    if (vl === 'dlouhe')
      m +=
        ' vec3 q=vec3(abs(p.x)+.05*sin(p.y*2.4),p.yz); v=smin(v,el(q-vec3(.72,-.58,-.10),vec3(.20,1.16,.40))-(fbm(p*vec3(8.,1.4,8.))-.5)*.13,.14);';
    if (vl === 'cop')
      m +=
        ' for(int i=0;i<9;i++){ float k=float(i); vec3 c=vec3(-.70-.10*sin(k*.5),-.42-.235*k,.10+.13*min(k,5.)); v=smin(v,el(p-c-vec3(.05*(mod(k,2.)*2.-1.),0.,0.),vec3(.155-.006*k,.155,.135)),.035); }';
    m += (hat ? ` v=smax(v,${hat},.05);` : '') + ' r=U(r,vec2(v,7.)); }\n';
  }
  const vo = z || (maska && maska !== 'svarbryle') ? 'ne' : (o.vousy ?? 'ne');
  if (vo === 'knir') m += 'r=U(r,vec2(knir(p,1.35,.05),8.));';
  if (vo === 'kozi')
    m +=
      '{ float g=el(p-vec3(0.,-1.03,.83),vec3(.19,.27,.14))-(fbm(p*vec3(9.,3.,9.))-.5)*.09; r=U(r,vec2(g,8.)); } r=U(r,vec2(knir(p,.95,-.02),8.));';
  if (vo === 'kratke') m += 'r=U(r,vec2(vousy(p,-.6,.014)*.85,8.)); r=U(r,vec2(knir(p,.85,.02),8.));';
  if (vo === 'plne') m += 'r=U(r,vec2(vousy(p,.06,.060)*.85,8.)); r=U(r,vec2(knir(p,1.2,.05),8.));';
  if (vo === 'dlouhe') m += 'r=U(r,vec2(vousy(p,.95,.085)*.8,8.)); r=U(r,vec2(knir(p,1.45,.10),8.));';
  if (cep === 'usanka') m += '{ vec2 u=usanka(p+vec3(0.,.09,0.),0.); r=U(r,vec2(u.x*.8,5.)); r=U(r,vec2(u.y,6.)); }';
  if (cep === 'kulich') m += '{ vec2 k=knitcap(p,.06); r=U(r,vec2(k.x,5.)); r=U(r,vec2(k.y,6.)); }';
  if (cep === 'kepka') m += '{ vec2 k=kepka(p*.95); r=U(r,vec2(k.x,5.)); r=U(r,vec2(k.y,6.)); }';
  if (cep === 'helma') m += 'r=U(r,vec2(helma(p),5.)); r=U(r,vec2(reminek(p)*.8,6.));';
  if (cep === 'satek') m += 'r=U(r,vec2(satek(p-vec3(0.,-.04,0.),b,1.16)*.8,5.));';
  if (cep === 'kapuce') m += 'r=U(r,vec2(kapuce(p,.36,.98)*.8,5.));';
  if (cep === 'papacha') m += 'r=U(r,vec2(papacha(p+vec3(0.,.13,0.))*.75,5.));';
  if (cep === 'tubetejka') m += 'r=U(r,vec2(smax(el(p-vec3(0.,.70,-.12),vec3(.76,.62,.86)),.72-p.y-.10*p.z,.03),5.));';
  if (cep === 'tankukla')
    m +=
      '{ float o=obrys(p)-.10-.060*pow(.5+.5*cos(p.x*12.),2.)*sst(.30,.60,p.y); float h=(length(vec2(p.x/.60,(p.y+.16)/.70))-1.)*.45; o=smax(o,mix(-1.,-h,sst(-.05,.25,p.z)),.04); vec3 q=vec3(abs(p.x),p.yz); o=smin(o,el(q-vec3(.88,.02,-.06),vec3(.15,.36,.32)),.05); r=U(r,vec2(o*.85,5.)); }';
  if (maska === 'kukla')
    m +=
      '{ float d=smin(rouska(p,.055,3.),obrys(p)-.055,.05); d-=.012*abs(sin(atan(p.x,p.z)*24.))+(vn(p*vec3(2.,4.,2.))-.5)*.05; d=smin(d,neckS(p,b)-.07-.012*abs(sin(atan(p.x,p.z+.2)*20.)),.10); float h=(length(vec2(p.x/.60,(p.y-.035)/.170))-1.)*.17; d=smax(d,mix(-1.,-h,step(0.,p.z)),.04); r=U(r,vec2(d*.9,10.)); }';
  if (maska === 'sala')
    m +=
      '{ float d=rouska(p,.075,-.13); d=smin(d,smax(neckS(p,b)-.17,p.y+.62,.1),.20); d-=(.5+.5*sin(p.y*9.+p.x*2.+vn(p*2.)*4.))*.050*sst(.1,-.6,p.y); r=U(r,vec2(d*.8,10.)); }';
  if (maska === 'svarbryle')
    m +=
      '{ vec3 q=vec3(abs(p.x),p.yz),l=q-vec3(.352,.0,.93); l.xz*=r2(.22); float R=length(l.xy); float f=max(abs(R-.225)-.045,abs(l.z-.03)-.10)-.015; f=min(f,smax(smax(obrys(p)-.030,abs(p.y-.02-.10*p.z)-.060,.02),p.z-.72,.02)); r=U(r,vec2(f*.9,10.)); r=U(r,vec2(max(R-.21,abs(l.z-.06)-.010),12.)); }';
  if (kus) m += kus.map;
  for (const n of navic) m += n.map;
  if (o.bryle && !maska) m += '{ vec2 g=bryle(p,.205); r=U(r,vec2(g.x,9.)); }';
  const od = o.odev ?? 'vatnik';
  m += {
    vatnik: VATNIK,
    kabat: KABAT(4, true),
    kozich: KOZICH,
    parka: PARKA(9),
    bunda: BUNDA,
    plast: KABAT(8, false),
    oblek: PLAST(3),
    chalat: KABAT(4, true),
    svetr: SVETR
  }[od];
  // kapuce ochranného obleku patří k plynovce
  if (od === 'oblek' && maska === 'gp5' && cep !== 'helma') m += 'r=U(r,vec2(kapuce(p,.42,1.)*.8,14.));';
  const sk = (st: string) => `skin(m,p,n,uKuze,uCerv,${st},uSpina,uOboci,uObw);`;
  const cm: Record<string, string> = {
    ne: '',
    usanka: `if(id==5) fur(m,p,n,n*.55+vec3(0.,-.75,.15),uKoz,.200,1.); else if(id==6) leather(m,p,vec3(.10,.065,.045)); else `,
    kulich: `if(id==5||id==6) knit(m,p,id==6?vec3(.30,.27,.20):uCep,21.); else `,
    kepka: `if(id==5||id==6){ wool(m,p,uCep); if(id==6) m.al*=.7; } else `,
    helma: `if(id==5){ metal(m,p,vec3(.095,.110,.070),.45); m.sp*=.45; m.gl=14.; } else if(id==6) leather(m,p,vec3(.10,.065,.04)); else `,
    satek: `if(id==5){ wool(m,p,vec3(.2)); m.al=kvet(p*.9,n,uCep,vec3(.46,.37,.24),vec3(.40,.07,.05),1.9)*(.62+.5*fbm(p*3.)); m.im=.5; } else `,
    kapuce: `if(id==5){ wool(m,p,uCep); m.bk=7; } else `,
    papacha: `if(id==5) fur(m,p,n,n*.8+vec3(0.,-.35,.1),uKoz,.13,1.); else `,
    tubetejka: `if(id==5){ wool(m,p,uCep); float a=atan(p.x,p.z+.12)*2.23,k=length(vec2(fract(a)-.5,(p.y-1.0)*2.4)); m.al=mix(m.al,vec3(.60,.56,.47),max(sst(.30,.24,k)*sst(.10,.16,k),sst(.055,.035,abs(p.y-.80-.10*p.z)))); m.im=.5; } else `,
    tankukla: `if(id==5){ leather(m,p,vec3(.058,.054,.050)); m.sp=.16; } else `
  };
  const mm: Record<string, string> = {
    gp5: `if(id==10){ rubber(m,p,vec3(.190,.200,.170)); m.sp=.20; } else if(id==11) metal(m,p,vec3(.22,.21,.18),.4); else if(id==12) okular(m,p); else if(id==13){ metal(m,p,vec3(.060,.075,.048),.9); m.sp*=.22; m.im=.5; } else if(id==14){ rubber(m,p,vec3(.105,.118,.082)); m.sp=.18; } else `,
    kukla: `if(id==10) knit(m,p,vec3(.040,.043,.050),24.); else `,
    sala: `if(id==10){ knit(m,p,mix(vec3(.17,.050,.040),vec3(.33,.27,.18),step(.72,fract(p.x*1.1+.35))),19.); } else `,
    svarbryle: `if(id==10){ leather(m,p,vec3(.060,.045,.034)); m.sp=.2; } else if(id==12){ vec2 u=vec2(abs(p.x)-.352,p.y)/.21; m.al=vec3(.010,.026,.016); m.sp=.45; m.gl=60.; m.im=.9; m.em=KEYC*(sst(.26,.10,length(u-vec2(-.36,.40)))*.55+.05*sst(.9,-.3,u.y)); } else `
  };
  const om: Record<string, string> = {
    vatnik: `if(id==20||id==21){ wool(m,b,uOdev); m.al*=.62+.55*sst(.0,.55,abs(sin(PI*(b.x+.03*sin(b.y*2.6))/.40))); if(id==21) m.al*=.82; } else if(id==22) metal(m,b,vec3(.16,.14,.10),.5); else wool(m,b,vec3(.15));`,
    kabat: `if(id==23) wool(m,b,vec3(.40,.37,.30)); else if(id==22) metal(m,b,vec3(.35,.27,.12),.4); else wool(m,b,uOdev);`,
    kozich: `if(id==24) fur(m,b,n,n*.55+vec3(0.,-.75,.15),vec3(.42,.36,.27),.200,1.); else semis(m,b,uOdev);`,
    parka: `if(id==24) fur(m,b,n,n*.55+vec3(0.,-.75,.15),vec3(.20,.155,.105),.220,1.); else { wool(m,b,uOdev); m.bk=7; }`,
    bunda: `if(id==22) metal(m,b,vec3(.3,.29,.26),.2); else leather(m,b,uOdev);`,
    plast: `if(id==22) metal(m,b,vec3(.35,.27,.12),.3); else wool(m,b,uOdev);`,
    oblek: `{ rubber(m,b,vec3(.105,.118,.082)); m.sp=.20; }`,
    svetr: `knit(m,b,id==21?uOdev*.86:mix(uOdev,vec3(.36,.32,.24),sst(.02,.0,abs(abs(b.y+2.05)-.07)-.02)),17.);`,
    chalat: `if(id==23) wool(m,b,vec3(.34,.32,.27)); else { wool(m,b,vec3(.2)); float s=fract(b.x*2.6+.02*sin(b.y*6.)); m.al*=mix(uOdev*7.,mix(vec3(1.9,1.35,.45),vec3(.35,.55,.75),step(.75,s)),step(.45,s))*.9; }`
  };
  const mat =
    `if(id==2) eye(m,p,uOci); else if(id==1){ ${sk('uStrn')} ` +
    'if(uJiz>.5){ float j=jizva(p); if(j<.10) m.hk=0.; m.al=mix(m.al,vec3(.62,.35,.29),sst(.085,.045,j)*.85); m.al=mix(m.al,vec3(.30,.09,.07),sst(.030,.008,j)*.7); m.im=max(m.im,sst(.12,.06,j)*.9); }' +
    ' if(uOmrz>.5){ float k=max(gs(length(p-vec3(0.,-.16,1.02)),.15),max(gs(length(p-vec3(.52,-.30,.66)),.17),gs(length(p-vec3(-.50,-.28,.68)),.15)*.8)); m.al=mix(m.al,vec3(.27,.085,.085),k*.62); }' +
    ' if(uSaze>.5){ float u=max(gs(length((p-vec3(-.46,-.20,.62))*vec3(1.,1.5,.7)),.25),gs(length((p-vec3(.10,.40,.80))*vec3(.8,1.7,.7)),.21)); m.al=mix(m.al,vec3(.034,.031,.029),clamp(u*(.35+1.1*vn(p*vec3(8.,13.,8.))),0.,1.)*.75); }' +
    ` } else if(id==3){ ${sk('0.')} } else ${maska ? mm[maska] : ''}${kus?.mat ?? cm[cep] ?? ''}${kus || navic.length ? NAVIC_MAT : ''}${navic.map(n => n.mat || '').join('')}if(id==7) hairy(m,p,vec3(p.x*.6${vl === 'patka' ? '+.3' : ''},-.9,.1),uVlas,${vl === 'jezek' ? '.07' : vl === 'kratke' ? '.15' : '.28'},1.); else if(id==8) hairy(m,p,vec3(p.x*.5,-1.,.2),uVlas,${vo === 'dlouhe' ? '.30' : vo === 'kratke' ? '.08' : '.17'},1.); else if(id==9){ metal(m,p,vec3(.10,.08,.06),0.); m.sp*=.6; } else ` +
    om[od] +
    (o.bryle ? ' if(id<3) cocky(m,p,.205);' : '');
  const L = o.svetlo ?? 'ohen',
    sv: Partial<Cast> =
      L === 'zima'
        ? { key: [-0.3, -0.55, 2.9], keyc: [0.055, 0.125, 0.26], rimc: [0.8, 0.36, 0.13], rim: [3.4, 1.2, -1.7] }
        : L === 'foto'
          ? {
              key: [-2.4, 2.2, 5.2],
              keyc: [0.92, 0.8, 0.64],
              fill: [0.075, 0.082, 0.095],
              rimc: [0.16, 0.2, 0.26],
              cold: [0.3, 0.31, 0.29],
              warm: [0.22, 0.2, 0.16],
              fire: 0,
              snow: 0,
              bg: 0
            }
          : { key: [-4.6, 2.2, 4.0], keyc: [1.0, 0.7, 0.43], fill: [0.034, 0.044, 0.06] };
  return {
    face: f,
    head: o.hlava ?? [0.18, 0.02, -0.02],
    body: [0.1, 0, 0],
    defs: JIZ + '\n' + (kus?.defs || '') + navic.map(n => n.defs || '').join('\n'),
    map: m,
    mat,
    bg: o.bg ?? 2,
    side: -1,
    snow: 0,
    uni: {
      uKuze: v3(KUZE[o.kuze ?? 1]),
      uOci: v3(OCI[o.oci ?? 0]),
      uVlas: v3(VLAS[b]),
      uOboci: v3(OBOCI[b]),
      uCerv: 0.7 + v * 0.18,
      uStrn: vo === 'strniste' ? 0.95 : 0,
      uSpina: o.saze ? 0.55 : 0.1,
      uObw: z ? 0.62 : 1.1,
      uJiz: o.jizva ? 1 : 0,
      uOmrz: o.omrzlina ? 1 : 0,
      uSaze: o.saze ? 1 : 0,
      uKoz: o.barvy?.koz ? lin(o.barvy.koz) : (KOZ0[cep] ?? [0.13, 0.092, 0.062]),
      uCep: o.barvy?.cep ? lin(o.barvy.cep) : (CEP0[cep] ?? [0.13, 0.115, 0.09]),
      uOdev: o.barvy?.odev ? lin(o.barvy.odev) : (ODEV0[od] ?? [0.15, 0.15, 0.15]),
      uSala: o.barvy?.sala ? lin(o.barvy.sala) : [0.17, 0.05, 0.04],
      uSvit: cep === 'hornicka' || o.navic?.includes('celovka') ? 1 : 0,
      uSk: (o.bg ?? 2) * 3.7
    },
    ...sv
  } as Cast;
}

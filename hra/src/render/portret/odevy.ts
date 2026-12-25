// Oděvy poprsí jako kusy GLSL: společné pro pec na portréty i pro skládačku obličejů ve hře.
export interface Cast {
  face?: Record<string, number>;
  head: number[];
  body: number[];
  map: string;
  mat: string;
  defs?: string;
  key?: number[];
  keyc?: number[];
  rim?: number[];
  rimc?: number[];
  fill?: number[];
  cold?: number[];
  warm?: number[];
  side?: number;
  bg?: number;
  fire?: number;
  hair?: number;
  breath?: number[];
  snow?: number;
  exp?: number;
  /** hodnoty, které se mění bez nového překladu shaderu */ uni?: Record<string, number | number[]>;
}
export const VATNIK = `{ float t0=torso(b,.14); r=U(r,vec2((t0-quilt(b))*.70,20.)); r=U(r,vec2(lega(b,t0-.11,.18),21.)); r=U(r,vec2(knof(b,t0-.09,.04,-2.02,.60,.078),22.)); r=U(r,vec2(stand(b,-1.50,.25,.74,.090,.10)-.025*abs(sin(atan(b.x,b.z+.3)*7.)),21.)); }`;
export const KABAT = (s: number, open: boolean) =>
  `{ float t=torso(b,.15)-fold(b,${s}.)*.75; ${open ? 'float v=abs(b.x)-.52*sst(-3.3,-1.7,b.y); r=U(r,vec2(torso(b,.0)-fold(b,9.)*.2,23.)); r=U(r,vec2(smax(t*.85,-v,.05),20.)); r=U(r,vec2(lapel(b,t,.50,.02,.66,.09)*.85,21.));' : 'r=U(r,vec2(t*.85,20.)); r=U(r,vec2(lega(b,t-.02,.30),20.)); r=U(r,vec2(knof(b,t+.0,.18,-2.10,.62,.095),22.));'} r=U(r,vec2(flap(b,-1.33,.66,.74,.42,.10,.055)*.85,21.)); }`;
export const KOZICH = `{ float t=torso(b,.22)-fold(b,3.)*.7; r=U(r,vec2(t*.85,20.)); r=U(r,vec2(smax(t-.09-.05*fbm(b*6.),abs(b.x)-.24-.05*vn(b*4.),.06)*.8,24.)); r=U(r,vec2(furc(b,-1.40,.80,.33,.10)*.75,24.)); }`;
export const PARKA = (s: number) =>
  `{ float t=torso(b,.24)-fold(b,${s}.)*1.15; r=U(r,vec2(t*.80,20.)); r=U(r,vec2(lega(b,t-.02,.20),20.)); r=U(r,vec2(stand(b,-1.28,.34,.86,.10,.12)-fold(b*1.6,2.)*.25,21.)); r=U(r,vec2(furc(b,-1.18,1.12,.30,.62)*.75,24.)); }`;
export const BUNDA = `{ float t=torso(b,.08)-fold(b,5.)*.8; r=U(r,vec2(t*.82,20.)); r=U(r,vec2(max(t-.03,abs(b.x-.05-.03*sin(b.y*3.))-.035),22.)); r=U(r,vec2(lapel(b,t,.62,.20,.74,.085)*.82,21.)); }`;
/** Svetr s rolákem: v něm je, kdo nemá kabát. */
export const SVETR = `{ float t=torso(b,.05)-fold(b,6.)*.45; r=U(r,vec2(t*.84,20.)); r=U(r,vec2(stand(b,-1.36,.17,.66,.10,.085)-.016*abs(sin(atan(b.x,b.z+.3)*22.)),21.)); }`;
/** Gumový plášť a ochranný oblek. */
export const PLAST = (s: number) => `{ float t=torso(b,.19)-fold(b,${s}.)*1.05; r=U(r,vec2(t*.80,20.)); r=U(r,vec2(lega(b,t-.01,.22),21.)); }`;

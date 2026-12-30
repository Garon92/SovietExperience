// Břeh vody společný pro zem i hladinu.
/** Kus shaderu: vD = vzdálenost od břehu (záporná ve vodě), břeh je zubatý. */
export const BREH = (n: number, uV = 'uV', vD = 'vD') =>
  `float ${vD}=1e3; for(int i=0;i<${n};i++){ vec4 v=${uV}[i]; vec2 c=(v.xy+v.zw)*.5,e=(v.zw-v.xy)*.5,d=abs(W-c)-e; ${vD}=min(${vD},length(max(d,0.))+min(max(d.x,d.y),0.)); } ${vD}+=(vn(W*.33)-.5)*1.7+(vn(W*1.4)-.5)*.5;`;

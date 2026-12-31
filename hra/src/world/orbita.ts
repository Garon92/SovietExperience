// Oběžná dráha: noční Svaz pod družicí. Svítí přesně ta města, která rozsvítil hráč; ostatní jsou tma.
// Mapa je tatáž jako ve hře (assets/ussr.json), jen natažená na kouli. Scéna běží v lineárních barvách, kvetení světel dělá engine.
import * as THREE from 'three';
import M from '../../assets/ussr.json';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { rng, clamp, lerp, hash } from '../core/rng';
import { CITIES, MESTO, dLon } from '../data/cities';
import { misto } from '../data/mista';
import type { DruzId } from '../data/raketa';
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const RAD = Math.PI / 180,
  TAU = Math.PI * 2,
  /** poloměr Země ve scéně; kilometr je tedy asi 0,0157 */ RZ = 100,
  KM = RZ / 6371;
export interface OrbitaData {
  sviti: (id: string) => boolean;
  /** osady hráče */ osady: string[];
  /** vedení: město → odkud do něj vede */ ved: Record<string, string>;
  /** zeměpisný střed toho, co je vidět */ kde: string;
  zima: boolean;
  /** null = padá se dolů v kapsli */ druz: DruzId | null;
}
/** Bod na kouli: sever nahoru, východ doprava. */
const bod = (lat: number, lon: number, r = RZ) =>
  new THREE.Vector3(Math.cos(lat * RAD) * Math.cos(lon * RAD) * r, Math.sin(lat * RAD) * r, -Math.cos(lat * RAD) * Math.sin(lon * RAD) * r);

// ——— země na plátně: červená = souš, zelená = hory, modrá = voda na souši ———
function platno(): THREE.CanvasTexture {
  const [x0, y0, x1, y1] = M.clip,
    W = 4096,
    k = W / (x1 - x0),
    H = Math.round((y1 - y0) * k),
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
  g.lineJoin = g.lineCap = 'round';
  const cesta = (o: number[], od = 0, zavri = false) => {
    let X = 0,
      Y = 0;
    for (let i = od; i < o.length; i += 2) {
      X += o[i];
      Y += o[i + 1];
      i === od ? g.moveTo(X, Y) : g.lineTo(X, Y);
    }
    if (zavri) g.closePath();
  };
  /** Totéž hladce: přes středy úseček, ať malá jezera a řeky nemají rohy. */
  const hladce = (o: number[], od = 0, zavri = false) => {
    const P: [number, number][] = [];
    let X = 0,
      Y = 0;
    for (let i = od; i < o.length; i += 2) P.push([(X += o[i]), (Y += o[i + 1])]);
    const n = P.length,
      s = (i: number): [number, number] => [(P[i % n][0] + P[(i + 1) % n][0]) / 2, (P[i % n][1] + P[(i + 1) % n][1]) / 2];
    if (n < 3) return cesta(o, od, zavri);
    if (zavri) {
      g.moveTo(...s(n - 1));
      for (let i = 0; i < n; i++) g.quadraticCurveTo(...P[i], ...s(i));
      return g.closePath();
    }
    g.moveTo(...P[0]);
    for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(...P[i], ...(i === n - 2 ? P[n - 1] : s(i)));
  };
  const vypln = (L: number[][], c: string, kresli = cesta) => {
    g.beginPath();
    for (const l of L) kresli(l, 0, true);
    g.fillStyle = c;
    g.fill('evenodd');
  };
  vypln(M.land, '#f00');
  // hory: mnoho širokých průsvitných tahů přes sebe udělá měkký hřeben
  g.save();
  g.beginPath();
  for (const l of M.land) cesta(l, 0, true);
  g.clip('evenodd');
  g.globalCompositeOperation = 'lighter';
  for (const [w, a] of [
    [2.2, 0.1],
    [1.5, 0.13],
    [0.95, 0.17],
    [0.5, 0.22]
  ])
    for (const l of M.ranges) {
      g.beginPath();
      cesta(l, 2);
      g.lineWidth = l[0] * w * 1.7;
      g.strokeStyle = `rgba(0,255,0,${a * l[1]})`;
      g.stroke();
    }
  g.restore();
  g.globalCompositeOperation = 'source-over';
  vypln(M.lakes, '#000', hladce);
  vypln(M.isles, '#f00', hladce);
  g.globalCompositeOperation = 'lighter';
  for (const l of M.rivers) {
    g.beginPath();
    hladce(l, 2);
    g.lineWidth = Math.max(3.4, l[1] * 0.8);
    g.strokeStyle = 'rgba(0,0,255,.42)';
    g.stroke();
  }
  for (const l of M.dams) {
    g.beginPath();
    hladce(l, 1);
    g.lineWidth = l[0] * 1.4;
    g.strokeStyle = 'rgba(0,0,255,.8)';
    g.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 8;
  return t;
}
const SUM = `
float h3(vec3 p){ p=fract(p*.3183099+vec3(.71,.113,.419)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n3(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=.5; } return s; }`;
const UZ: Record<string, { value: any }> = { slunce: { value: new THREE.Vector3(1, 0, 0) }, oko: { value: new THREE.Vector3() }, t: { value: 0 } };
function zeme(tex: THREE.Texture, zima: boolean) {
  const P = M.proj,
    tn = (f: number) => Math.tan(Math.PI / 4 + (f * RAD) / 2),
    cn = Math.log(Math.cos(P.lat1 * RAD) / Math.cos(P.lat2 * RAD)) / Math.log(tn(P.lat2) / tn(P.lat1)),
    cF = ((Math.cos(P.lat1 * RAD) * tn(P.lat1) ** cn) / cn) * P.R,
    r0 = cF / tn(P.lat0) ** cn;
  return new THREE.Mesh(
    new THREE.SphereGeometry(RZ, 240, 160),
    new THREE.ShaderMaterial({
      uniforms: {
        ...UZ,
        map: { value: tex },
        pj: { value: new THREE.Vector4(cn, cF, r0, P.lon0 * RAD) },
        box: { value: new THREE.Vector4(...M.clip) },
        zima: { value: zima ? 1 : 0 }
      },
      vertexShader: `varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `precision highp float; varying vec3 p; uniform sampler2D map; uniform vec4 pj,box; uniform vec3 slunce,oko; uniform float t,zima; ${SUM}
      void main(){
        vec3 n=normalize(p); float lat=asin(clamp(n.y,-1.,1.)), lon=atan(-n.z,n.x), l=lon-pj.w; l=mod(l+3.14159265,6.2831853)-3.14159265;
        float r=pj.y/pow(tan(.78539816+max(lat,-1.2)*.5),pj.x), a=pj.x*l; vec2 X=vec2(r*sin(a),r*cos(a)-pj.z);
        vec2 u=(X-box.xy)/(box.zw-box.xy); vec2 e=smoothstep(vec2(0.),vec2(.05),u)*smoothstep(vec2(1.),vec2(.95),u); float in0=e.x*e.y;
        vec4 m=texture2D(map,vec2(u.x,1.-u.y))*in0;
        // mimo mapu pokračuje pevnina jen jako tušení
        float n1=fbm(n*9.), n2=fbm(n*46.), n4=n3(n*230.); m.r=max(m.r,(1.-in0)*smoothstep(.5,.56,n1));
        float sous=smoothstep(.3,.7,m.r), hory=m.g*(.45+1.1*abs(n2-.5)*2.);
        float snih=clamp(smoothstep(mix(.98,.62,zima),mix(1.2,.92,zima),lat+(n1-.5)*.24)+hory*.55,0.,1.);
        vec3 zem=mix(mix(vec3(.052,.060,.036),vec3(.085,.074,.05),smoothstep(.85,.62,lat)),vec3(.26,.31,.38),snih*(.6+.4*n2)); zem*=.62+.76*n2+.3*(n4-.5);
        zem+=vec3(.10,.11,.12)*hory; zem=mix(zem,vec3(.02,.035,.055),m.b*.85);
        vec3 more=vec3(.008,.017,.030)*(.8+.4*n1); vec3 c=mix(more,zem,sous);
        // oblačnost: pruhy a víry
        vec3 q=n*7.+vec3(fbm(n*4.+t*.002),fbm(n*4.+7.),0.)*1.7; float ob=smoothstep(.52,.80,fbm(q+vec3(t*.004,0.,0.)))*.82;
        float nl=dot(n,slunce), den=smoothstep(-.03,.22,nl), sou=smoothstep(-.17,.02,nl)*(1.-smoothstep(.02,.26,nl));
        vec3 mes=vec3(.40,.52,.74)*.52; // měsíc
        float les=smoothstep(.42,.62,fbm(n*23.+3.))*sous*(1.-smoothstep(1.16,1.26,lat))*smoothstep(.78,.92,lat); c*=1.-.62*les;
        vec3 noc=c*mes*mix(1.02,1.5,m.g)+ob*vec3(.016,.021,.031);
        vec3 dne=mix(c*3.4,vec3(.78,.80,.84),ob)*max(nl,0.)*vec3(1.5,1.36,1.16);
        vec3 o=noc*(1.-den)+dne; o+=mix(c*2.6+.012,vec3(.5),ob)*sou*vec3(.62,.24,.10)*.8;
        vec3 v=normalize(oko-n*${RZ.toFixed(1)}); float ok=pow(1.-max(dot(n,v),0.),3.2);
        vec3 vz=mix(vec3(.030,.060,.13),mix(vec3(.95,.38,.12),vec3(.34,.58,1.0),smoothstep(.0,.3,nl)),smoothstep(-.22,.05,nl));
        o=mix(o,vz,ok*.86); gl_FragColor=vec4(o,1.); }`
    })
  );
}
/** Ovzduší nad obzorem: tenká modrá vrstva, zelený noční svit ve výšce a červánky u slunce. */
function ovzdusi() {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(500, 64, 48),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: UZ,
      vertexShader: `varying vec3 w; uniform vec3 oko; void main(){ w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+oko,1.); }`,
      fragmentShader: `precision highp float; varying vec3 w; uniform vec3 oko,slunce; void main(){
        vec3 d=normalize(w); float k=max(-dot(oko,d),0.); vec3 q=oko+d*k; float a=length(q)-${RZ.toFixed(1)};
        vec3 n=normalize(q); float s=dot(n,slunce), pr=max(dot(d,slunce),0.);
        float A=max(a,0.); vec3 c=vec3(.10,.20,.44)*exp(-A/.62)*.55 + vec3(.16,.42,.20)*exp(-pow((A-1.55)/.24,2.))*.16;
        float us=smoothstep(-.34,.02,s);
        c+=us*(vec3(1.9,.62,.16)*exp(-A/.34)+vec3(.95,.55,.36)*exp(-A/.8)*.7+vec3(.22,.48,1.25)*exp(-A/1.7)*.75)*(.25+1.6*pow(pr,5.));
        // slunce samo, když vykoukne
        float sl=smoothstep(.99962,.99990,pr)*smoothstep(-.35,.15,a); c+=vec3(26.,20.,13.)*sl; c+=vec3(1.,.62,.30)*pow(pr,240.)*1.5*smoothstep(-1.2,.6,a+.5);
        gl_FragColor=vec4(c,1.); }`
    })
  );
  m.renderOrder = 2;
  return m;
}
/** Polární záře: závěs nad severem. */
function zare() {
  const P: number[] = [],
    U: number[] = [],
    I: number[] = [],
    n = 420;
  for (let i = 0; i <= n; i++) {
    const lon = 5 + (i / n) * 185,
      lat = 68.5 + Math.sin(lon * 0.11) * 1.6 + Math.sin(lon * 0.37 + 1) * 0.7 + Math.sin(lon * 1.3) * 0.22;
    for (const v of [0, 1]) {
      const b = bod(lat + v * 0.5, lon, RZ * (1.0155 + v * 0.032));
      P.push(b.x, b.y, b.z);
      U.push(lon, v);
    }
    if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: UZ,
      vertexShader: `varying vec2 q; varying vec3 n; void main(){ q=uv; n=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `precision highp float; varying vec2 q; varying vec3 n; uniform float t; uniform vec3 slunce; ${SUM}
      void main(){ float a=n3(vec3(q.x*.16+t*.05,t*.09,3.)), b=n3(vec3(q.x*1.9+t*.22,t*.3,9.)), c=n3(vec3(q.x*9.-t*.5,1.,t*.4));
        float s=smoothstep(.34,.78,a)*(.35+.65*b)*(.55+.45*c), v=q.y; float h=smoothstep(0.,.05,v)*exp(-v*3.1)*1.25;
        vec3 k=mix(vec3(.10,1.15,.42),mix(vec3(.22,.5,.8),vec3(.95,.16,.42),smoothstep(.35,.9,v)),smoothstep(.12,.6,v));
        gl_FragColor=vec4(k*s*h*.85*(1.-smoothstep(-.12,.05,dot(n,slunce))),1.); }`
    })
  );
  m.renderOrder = 3;
  m.frustumCulled = false;
  return m;
}
/** Světla měst: trsy bodů, ne kolečka. Vzdálenosti jsou schválně přehnané, ať je z výšky vidět, co hráč rozsvítil. */
function svetla(D: OrbitaData, px: { value: number }) {
  const P: number[] = [],
    C: number[] = [],
    Z: number[] = [],
    bod1 = (lat: number, lon: number, km: number, c: [number, number, number], s: number) => {
      const b = bod(lat, lon, RZ * 1.0006);
      P.push(b.x, b.y, b.z);
      C.push(...c);
      Z.push(km, s);
    },
    // posun v km na sever a východ
    vedle = (lat: number, lon: number, n: number, e: number): [number, number] => [lat + n / 111.2, lon + e / (111.2 * Math.cos(lat * RAD))],
    TEP: [number, number, number][] = [
      [1.0, 0.62, 0.26],
      [1.0, 0.72, 0.36],
      [1.0, 0.8, 0.5],
      [1.0, 0.56, 0.2],
      [0.86, 0.92, 1.0]
    ];
  let n = 0;
  for (const c of CITIES) {
    const r = rng(hash('svetla' + c.id)),
      g = () => (r() + r() + r() - 1.5) * 0.9;
    if (!D.sviti(c.id)) {
      // tmavá města jsou znát jen jako stín na sněhu
      bod1(c.lat, c.lon, 14, [0.022, 0.03, 0.046], r());
      continue;
    }
    n++;
    const R = 17 + 9.5 * c.pop,
      N = 60 + c.pop * 66,
      ram = 4 + ((r() * 3) | 0),
      a0 = r() * TAU;
    for (let i = 0; i < N; i++) {
      const paz = i % 4 === 0,
        a = paz ? a0 + ((i / 4) % ram) * (TAU / ram) + g() * 0.15 : r() * TAU,
        d = paz ? r() ** 0.8 * R * 2.1 : Math.abs(g()) * R * 1.15,
        [la, lo] = vedle(c.lat, c.lon, Math.sin(a) * d, Math.cos(a) * d),
        k = (0.55 + r() * 1.5) * (1 - 0.6 * Math.min(1, d / (R * 2.6))),
        q = r.pick(TEP);
      bod1(la, lo, 3 + r() * 5, [q[0] * k * 1.7, q[1] * k * 1.7, q[2] * k * 1.7], r());
    }
    bod1(c.lat, c.lon, R * 2.1, [0.95, 0.58, 0.25], -1);
    bod1(c.lat, c.lon, R * 7.5, [0.15, 0.08, 0.032], -1);
  }
  for (const id of D.osady) {
    const m = misto(id);
    if (m) for (let i = 0; i < 3; i++) bod1(m.lat + (i - 1) * 0.07, m.lon + ((i * 7) % 3) * 0.1, 7, [1.3, 0.8, 0.36], i / 3);
  }
  // vedení: slabá šňůra světel mezi městy
  for (const [a, b] of Object.entries(D.ved)) {
    const A = MESTO[a],
      B = MESTO[b];
    if (!A || !B) continue;
    for (let i = 1; i < 40; i++) bod1(lerp(A.lat, B.lat, i / 40), A.lon + (dLon(A.lon, B.lon) * i) / 40, 4.5, [0.2, 0.13, 0.06], i / 40);
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  G.setAttribute('barva', new THREE.Float32BufferAttribute(C, 3));
  G.setAttribute('z', new THREE.Float32BufferAttribute(Z, 2));
  const m = new THREE.Points(
    G,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...UZ, px },
      vertexShader: `attribute vec3 barva; attribute vec2 z; uniform float px,t; uniform vec3 slunce,oko; varying vec3 c; varying float h; void main(){
        vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; float s=z.x*${KM.toFixed(6)}*px/-m.z; h=z.y<0.?1.:0.;
        vec3 n=normalize(position); float ok=smoothstep(.02,.30,dot(n,normalize(oko-position)));
        c=barva*(z.y<0.?1.:.80+.20*sin(t*(2.+z.y*5.)+z.y*60.))*min(1.,s/1.7)*ok*(1.-smoothstep(-.05,.10,dot(n,slunce))); gl_PointSize=max(1.7,s); }`,
      fragmentShader: `varying vec3 c; varying float h; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=h>.5?pow(max(0.,1.-d),2.2):smoothstep(1.,.25,d); gl_FragColor=vec4(c*a,1.); }`
    })
  );
  m.frustumCulled = false;
  m.renderOrder = 1;
  return { m, n };
}
function hvezdy() {
  const r = rng(83),
    P: number[] = [],
    C: number[] = [];
  for (let i = 0; i < 3400; i++) {
    let v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5);
    if (v.length() > 0.5) continue;
    v.normalize();
    // mléčná dráha: pás, kde je hvězd víc
    if (i % 2) v = v.addScaledVector(MLECNA, -v.dot(MLECNA) * r.f(0.72, 0.98)).normalize();
    const k = 0.08 + r() ** 7 * 1.9,
      t = r();
    P.push(v.x * 900, v.y * 900, v.z * 900);
    C.push(k * (t < 0.25 ? 1.1 : 0.9), k * 0.92, k * (t > 0.6 ? 1.18 : 0.8));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const m = new THREE.Points(
    g,
    new THREE.PointsMaterial({ size: 1.9, sizeAttenuation: false, vertexColors: true, depthWrite: false, transparent: true })
  );
  m.frustumCulled = false;
  return m;
}
const MLECNA = new THREE.Vector3(0.5, 0.62, -0.6).normalize();

// ——— družice: pět druhů, pokaždé jiná silueta ———
type V3 = [number, number, number];
const BILA = '#cfd2cb',
  KOV = '#8d9596',
  ZLATA = '#c9973a',
  TMA = '#2a2d2f',
  RUDA = '#b8402c';
/** Sluneční panel: tmavé články v kovovém rámu. */
function panel(g: GB, w: number, h: number) {
  g.push().t(-w / 2, -h / 2, 0);
  const nx = Math.max(2, Math.round(w / 0.22)),
    ny = Math.max(2, Math.round(h / 0.22));
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++)
      for (const s of [1, -1]) {
        const a = (i / nx) * w + 0.012,
          b = ((i + 1) / nx) * w - 0.012,
          c = (j / ny) * h + 0.012,
          d = ((j + 1) / ny) * h - 0.012,
          z = 0.02 * s;
        const Q: V3[] = s > 0 ? [[a, c, z], [b, c, z], [b, d, z], [a, d, z]] : [[b, c, z], [a, c, z], [a, d, z], [b, d, z]]; // prettier-ignore
        g.quad(Q[0], Q[1], Q[2], Q[3], s > 0 ? ((i + j) % 2 ? '#1b2f63' : '#22397a') : '#7c7468', { j: 0.16, e: s > 0 ? -0.75 : 0 });
      }
  for (const y of [0, h / 2, h]) g.tube([[0, y, 0], [w, y, 0]], 0.017, BILA); // prettier-ignore
  for (const x of [0, w]) g.tube([[x, 0, 0], [x, h, 0]], 0.02, BILA); // prettier-ignore
  g.pop();
}
const talir = (g: GB, R: number, c = BILA) => {
  g.lathe(
    [
      [0.02, 0],
      [R * 0.45, R * 0.08],
      [R * 0.8, R * 0.26],
      [R, R * 0.44]
    ],
    c,
    { seg: 20, ao: 0.4 },
    false
  );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU;
    g.tube([[Math.cos(a) * R * 0.92, R * 0.4, Math.sin(a) * R * 0.92], [0, R * 0.95, 0]], 0.012, KOV); // prettier-ignore
  }
  g.at(0, R * 0.9, 0, g => g.cyl(0.05, 0.07, 0.12, TMA));
};
export const DRUZ3D: Record<DruzId, (g: GB) => void> = {
  spoj(g) {
    g.at(0, -0.55, 0, g => g.cyl(0.34, 0.42, 1.0, BILA, { seg: 12, e: -0.35 }));
    g.at(0, -0.3, 0, g => g.cyl(0.4, 0.4, 0.1, ZLATA, { seg: 12, e: -0.5 }));
    g.at(0, 0.45, 0, g => talir(g, 0.95));
    for (const s of [-1, 1]) {
      g.tube([[0.35 * s, 0, 0], [0.75 * s, 0, 0]], 0.03, KOV); // prettier-ignore
      g.at(1.6 * s, 0, 0, g => (g.rx(0.5), panel(g, 1.7, 0.8)));
    }
    g.at(0, -0.62, 0, g => g.sph(0.05, '#ff3420', { e: 1.4 }));
  },
  pruz(g) {
    g.push().rz(-1.25);
    g.at(0, -1.05, 0, g => g.cyl(0.36, 0.36, 1.7, '#5e6a5a', { seg: 14, e: -0.3 }));
    g.at(0, -1.45, 0, g => g.cyl(0.36, 0.44, 0.4, TMA, { seg: 14, open: true }));
    g.at(0, -1.4, 0, g => g.lathe([[0.4, 0], [0.24, 0.06], [0, 0.09]], '#0d1c34', { seg: 14, e: -1 }, false)); // prettier-ignore
    for (const y of [-0.9, -0.3, 0.3]) g.at(0, y, 0, g => g.cyl(0.385, 0.385, 0.07, ZLATA, { seg: 14, e: -0.5 }));
    g.at(0, 0.65, 0, g => g.cyl(0.18, 0.36, 0.3, BILA, { seg: 14 }));
    g.pop();
    for (const s of [-1, 1]) g.at(0.2, 0.1, 1.05 * s, g => (g.ry(Math.PI / 2).rx(0.35), panel(g, 1.2, 0.62)));
    g.at(-0.1, 0.5, 0, g => g.rz(0.3).at(0, 0, 0, g => talir(g, 0.3)));
  },
  poc(g) {
    g.at(0, -0.5, 0, g => g.box(0.72, 0.95, 0.72, ZLATA, { e: -0.45, j: 0.12, bottom: true }));
    g.at(0, 0.46, 0, g => g.cyl(0.24, 0.3, 0.16, BILA, { seg: 12 }));
    g.at(0, -0.78, 0, g => g.cyl(0.3, 0.2, 0.28, TMA, { seg: 12 }));
    for (const s of [-1, 1]) g.at(1.42 * s, 0, 0, g => (g.rx(0.75), panel(g, 2.0, 0.92)));
    g.tube([[0, 0.6, 0], [0.12, 1.35, 0.1]], 0.014, KOV); // prettier-ignore
    g.tube([[-0.3, 0.4, 0.3], [-0.75, 1.1, 0.6]], 0.012, KOV); // prettier-ignore
    g.at(0.12, 1.36, 0.1, g => g.sph(0.045, '#ff3420', { e: 1.4 }));
  },
  nav(g) {
    g.sph(0.62, BILA, { seg: 24, e: -0.7, j: 0.02 });
    g.at(0, -0.03, 0, g => g.cyl(0.635, 0.635, 0.05, KOV, { seg: 24, open: true }));
    for (const [a, q] of [
      [-1, 0.55],
      [-1, -0.55],
      [-0.75, 1.15],
      [-0.75, -1.15]
    ]) {
      const L = Math.hypot(a, 0.3, q),
        u = [(a / L) * 1, 0.3 / L, q / L];
      g.tube([[u[0] * 0.58, u[1] * 0.58, u[2] * 0.58], [u[0] * 2.7, u[1] * 2.7, u[2] * 2.7]], 0.017, KOV); // prettier-ignore
      g.at(u[0] * 0.62, u[1] * 0.62, u[2] * 0.62, g => g.sph(0.07, KOV));
    }
    for (let i = 0; i < 6; i++)
      g.at(Math.cos((i / 6) * TAU) * 0.6, 0.18, Math.sin((i / 6) * TAU) * 0.6, g => g.sph(0.03, RUDA, { e: i % 3 ? 0 : 1.2 }));
  },
  ved(g) {
    g.at(0, -0.85, 0, g => g.cyl(0.3, 0.46, 0.5, BILA, { seg: 14 }));
    g.at(0, -0.36, 0, g => g.cyl(0.46, 0.46, 0.8, '#7f8c84', { seg: 14, e: -0.3 }));
    g.at(0, 0.44, 0, g => g.lathe([[0.46, 0], [0.4, 0.22], [0.2, 0.4], [0, 0.46]], BILA, { seg: 14, e: -0.4 }, false)); // prettier-ignore
    g.at(0, -0.1, 0, g => g.cyl(0.475, 0.475, 0.12, RUDA, { seg: 14 }));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      g.push().ry(-a).t(1.02, -0.2, 0).rz(0.22);
      panel(g, 1.05, 0.62);
      g.pop();
      g.tube([[Math.cos(a) * 0.45, 0.6, Math.sin(a) * 0.45], [Math.cos(a) * 1.5, 1.5, Math.sin(a) * 1.5]], 0.012, KOV); // prettier-ignore
    }
  }
};
/** Obrázek družice pro okno: stejný model, jaký pak letí. */
export function druzGeo(id: DruzId) {
  const g = new GB(5);
  DRUZ3D[id](g);
  return g.build();
}
/** Návratová kapsle: zvon s ohořelým štítem, kulatým oknem a poklopem, na kterém ještě visí kus lodi. */
function kapsleGeo() {
  const g = new GB(8);
  g.push();
  g.lathe([[0, -0.62], [0.5, -0.6], [0.82, -0.46], [0.9, -0.3], [0.86, 0.1], [0.62, 0.62], [0.42, 0.8], [0, 0.86]], '#8b8577', { seg: 28, e: -0.2 }, false); // prettier-ignore
  g.at(0, -0.44, 0, g => g.lathe([[0, -0.22], [0.55, -0.18], [0.88, -0.02], [0.92, 0.12]], '#241c17', { seg: 28, e: -0.1 }, false)); // prettier-ignore
  g.at(0, 0.84, 0, g => g.cyl(0.36, 0.3, 0.22, '#5d5a50', { seg: 18 }));
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.5;
    g.push().ry(-a).t(0.79, 0.12, 0).rz(-1.25);
    g.cyl(0.16, 0.16, 0.05, KOV, { seg: 14 });
    g.at(0, 0.03, 0, g => g.cyl(0.11, 0.11, 0.03, i ? '#1a2430' : '#ffcf86', { seg: 14, e: i ? 0 : 1.4 }));
    g.pop();
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9;
    g.push().ry(-a).t(0.87, -0.16, 0).rz(-0.12);
    g.box(0.03, 0.36, 0.05, i % 2 ? '#a8a292' : '#6b3a2c');
    g.pop();
  }
  g.tube([[0.2, 0.92, 0], [0.5, 1.3, 0.2], [0.4, 1.75, 0.5], [0.8, 2.1, 0.5]], 0.014, KOV); // prettier-ignore
  g.tube([[-0.1, 0.92, 0.1], [-0.4, 1.4, 0.1], [-0.3, 1.9, -0.2]], 0.012, RUDA); // prettier-ignore
  g.pop();
  return g.build();
}
/** Půlka aerodynamického krytu, která se odklopí. */
function kryt() {
  const g = new GB(3),
    L = new THREE.LatheGeometry(
      [
        [0.72, -1.5],
        [0.98, -1.2],
        [1.0, 0.4],
        [0.82, 1.2],
        [0.45, 1.85],
        [0.0, 2.2]
      ].map(p => new THREE.Vector2(...(p as [number, number]))),
      36,
      0,
      Math.PI
    );
  g.geom(L, '#d9dad2', { ao: 0.1, j: 0.01, e: -0.25 });
  return g.build();
}

/** Celá scéna: tik(dt) posune let, konec = 0 až 1 podle délky. */
export class Orbita {
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(46, 1, 0.1, 2000);
  t = 0;
  svitiMest = 0;
  private px = { value: 600 };
  private sat = new THREE.Group();
  private kr: THREE.Mesh[] = [];
  private led: THREE.Points;
  private L0: number;
  private tex: THREE.Texture;
  constructor(
    private D: OrbitaData,
    public delka = 17
  ) {
    const S = this.scene;
    this.tex = platno();
    S.add(hvezdy(), zeme(this.tex, D.zima), ovzdusi(), zare());
    const { m, n } = svetla(D, this.px);
    this.svitiMest = n;
    S.add(m);
    // letí se tak, aby pod kameru přišla rozsvícená města; země je přitom skoro celá na dohled
    let w = 0,
      s = 0;
    for (const c of CITIES)
      if (D.sviti(c.id)) {
        w += c.pop;
        s += c.pop * c.lon;
      }
    this.L0 = clamp(w ? s / w : MESTO[D.kde]?.lon || 60, 42, 112);
    const mat = wmat({ grunge: 0.16 });
    mat.side = THREE.DoubleSide;
    this.sat.add(new THREE.Mesh(D.druz ? druzGeo(D.druz) : kapsleGeo(), mat));
    for (const z of D.druz ? [0, 1] : []) {
      const k = new THREE.Mesh(kryt(), mat);
      k.rotation.y = z * Math.PI;
      this.kr.push(k);
      this.sat.add(k);
    }
    // zmrzlé jiskry, které se odlouply s krytem
    const r = rng(12),
      P: number[] = [];
    for (let i = 0; i < 160; i++) P.push(r.f(-1, 1), r.f(-1, 1), r.f(-1, 1));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    this.led = new THREE.Points(
      g,
      new THREE.PointsMaterial({ size: 0.02, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    this.led.frustumCulled = false;
    this.sat.add(this.led);
    S.add(this.sat, this.slunko, this.slunko.target, new THREE.HemisphereLight(0x8fb0e0, 0x24304a, 0.55));
  }
  private slunko = new THREE.DirectionalLight(0xffd2a0, 0.4);
  tik(dt: number, w: number, h: number) {
    this.t += dt;
    const t = this.t,
      k = clamp(t / this.delka),
      c = this.cam;
    c.aspect = w / h;
    // širokoúhlý monitor vidí víc do stran, ne míň nahoru
    c.fov = c.aspect > 1.2 ? 46 : 62;
    c.updateProjectionMatrix();
    this.px.value = h / (2 * Math.tan((c.fov * RAD) / 2));
    const e = k * k * (3 - 2 * k) * 0.55 + k * 0.45,
      lat = lerp(42.5, 52.5, e),
      lon = lerp(this.L0 - 34, this.L0 + 13, e),
      vys = lerp(15.5, 12.2, smooth(0, 1, k)),
      P = bod(lat, lon, RZ + vys),
      Q = bod(lat + 0.28, lon + 1, RZ + vys),
      up = P.clone().normalize(),
      fw = Q.sub(P);
    fw.addScaledVector(up, -fw.dot(up)).normalize();
    // stočit k severu, ať je vidět i záře nad pólem
    const vp = new THREE.Vector3().crossVectors(fw, up).normalize();
    fw.addScaledVector(vp, -lerp(0.62, 0.14, smooth(0, 1, k))).normalize();
    const sk = lerp(-39, -30.5, smooth(0.1, 1, k)) * RAD,
      sm = fw.clone().multiplyScalar(Math.cos(sk)).addScaledVector(up, Math.sin(sk));
    c.position.copy(P);
    c.up.copy(up).addScaledVector(vp, lerp(0.16, 0, smooth(0, 0.8, k)));
    c.lookAt(P.clone().add(sm));
    c.updateMatrixWorld();
    UZ.oko.value.copy(P);
    UZ.t.value = t + 40;
    // slunce vychází přímo před družicí
    UZ.slunce.value.copy(bod(-5, this.L0 + 138, 1));
    // družice visí před kamerou
    const X = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0),
      Y = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1),
      Z = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 2),
      sir = Math.min(1, c.aspect / 1.7);
    this.sat.position
      .copy(P)
      .addScaledVector(Z, -lerp(6.4, 9.6, smooth(0, 1, k)))
      .addScaledVector(X, lerp(1.0, 2.7, smooth(0, 1, k)) * sir)
      .addScaledVector(Y, lerp(-0.5, 1.15, smooth(0, 1, k)));
    this.sat.quaternion.copy(c.quaternion);
    this.sat.rotateX(0.35 + t * 0.03);
    this.sat.rotateY(0.5 + t * 0.12);
    this.sat.rotateZ(-0.22);
    const od = Math.max(0, t - 0.7);
    this.kr.forEach((m, i) => {
      const s = i ? -1 : 1,
        d = od * 0.9 + od * od * 0.42;
      m.position.set(0, -d * 0.35, s * d);
      m.rotation.x = s * od * 0.42;
      m.visible = od < 9;
    });
    this.led.scale.setScalar(0.3 + od * 0.75);
    (this.led.material as THREE.PointsMaterial).opacity = od > 0 ? Math.max(0, 0.9 - od * 0.13) : 0;
    // čím blíž je východ, tím víc ho družice chytá
    this.slunko.color.setRGB(1, lerp(0.86, 0.7, k), lerp(0.9, 0.42, k));
    this.slunko.intensity = lerp(this.D.druz ? 1.1 : 2.6, 3.8, smooth(0.35, 1, k));
    this.slunko.position
      .copy(this.sat.position)
      .addScaledVector(X, lerp(5, 1.5, k))
      .addScaledVector(Y, lerp(3, 1.2, k))
      .addScaledVector(Z, lerp(3, -4, k));
    this.slunko.target.position.copy(this.sat.position);
  }
  dispose() {
    this.scene.traverse((o: any) => {
      o.geometry?.dispose();
      o.material?.dispose?.();
    });
    this.tex.dispose();
  }
}

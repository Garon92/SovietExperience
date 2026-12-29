// Plížení na obrazovce: kruh, kam až je hráče slyšet, výseče, kam kdo vidí, a oko nad tím, kdo si hráče začíná všímat.
import * as THREE from 'three';
import type { Ui } from './ui';
import type { Unit } from '../game/units';
import { clamp, S } from '../core/state';
import { lerp } from '../core/rng';
import { dalekKrok } from '../game/plizeni';
import { zezadu } from '../game/umim';
import { el, ic } from './kit';
const VS = 'varying vec2 u; void main(){ u=position.xz; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
  plocha = (fs: string, uni: Record<string, unknown>) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: Object.fromEntries(Object.entries(uni).map(([k, v]) => [k, { value: v }])),
        vertexShader: VS,
        fragmentShader: fs
      })
    );
    m.renderOrder = 6;
    m.frustumCulled = false;
    m.visible = false;
    return m;
  },
  un = (m: THREE.Mesh) => (m.material as THREE.ShaderMaterial).uniforms;
/** Kruh hluku: přerušovaná čára, slabá výplň k okraji a vlna od každého kroku. */
const KRUH = `uniform float R,a,t,v; uniform vec3 c; varying vec2 u;
void main(){ float d=length(u), m=d*R; if(d>1.02)discard;
 float n=floor(R*4.+4.), g=fract(atan(u.x,u.y)/6.2832*n+t*.12);
 float cara=smoothstep(.09,.03,abs(m-R+.06))*smoothstep(.0,.08,g)*smoothstep(.72,.62,g);
 float vlna=v<1.?smoothstep(.22,.0,abs(m-v*R))*(1.-v)*.55:0.;
 float vypln=pow(d,4.)*.13*step(d,1.);
 gl_FragColor=vec4(c,a*clamp(cara*.95+vlna+vypln,0.,1.)); }`,
  /** Kam soupeř vidí: vepředu daleko, za zády skoro nic. */
  VYSEC = `uniform float R,r2,a,p,D[SM]; varying vec2 u;
void main(){ float m=length(u)*R, g=atan(u.x,u.y), h=abs(g), r=mix(r2,R,smoothstep(1.82,1.68,h));
 float k=(g/6.2832+.5)*float(SM); int i=int(floor(k)); r=min(r,mix(D[i%SM],D[(i+1)%SM],fract(k))); if(m>r)discard;
 float kraj=smoothstep(.1,.02,r-m), vypln=.05+.13*pow(m/max(r,.01),2.);
 vec3 c=mix(vec3(.93,.72,.38),vec3(.95,.22,.12),p);
 gl_FragColor=vec4(c,a*clamp(vypln*(1.+p)+kraj*.6,0.,1.)); }`;
/** Do kolika směrů se měří, kde pohled narazí na zeď. */
const SM = 64;
/** Pohled končí o zeď a o zavřené dveře. Měří se od nohou soupeře po dlaždicích, směry se počítají od toho, kam je otočený. */
function zdi(G: Ui['G'], u: Unit, max: number, D: Float32Array) {
  for (let i = 0; i < SM; i++) {
    const s = (i / SM - 0.5) * Math.PI * 2 + u.ry,
      sx = Math.sin(s),
      sz = Math.cos(s);
    let x = u.x,
      z = u.z,
      d = 0.5;
    for (; d < max; d += 0.25) {
      const nx = Math.round(u.px + sx * d),
        nz = Math.round(u.pz + sz * d);
      if (nx === x && nz === z) continue;
      if (!G.lvl.in(nx, nz) || !G.lvl.los([x, z], [nx, nz])) break;
      x = nx;
      z = nz;
    }
    D[i] = Math.min(max, d);
  }
}
let kruh: THREE.Mesh | null = null,
  tuk: THREE.Mesh | null = null,
  kamen: THREE.Mesh | null = null,
  r = 0,
  a = 0,
  vlna = 1,
  misto = '';
const vysece: THREE.Mesh[] = [],
  oci = new Map<string, HTMLElement>(),
  CTV = new THREE.Color(0xe6c68a),
  CHL = new THREE.Color(0xf0843c);
/** Oko nad hlavou se plní podle toho, jak moc si soupeř hráče všímá. */
function oko(ui: Ui, u: Unit | null, id: string) {
  let e = oci.get(id);
  if (!u) {
    e?.remove();
    return void oci.delete(id);
  }
  if (!e?.isConnected) {
    e = el(`<div class="okp">${ic('eye')}<i>${ic('eye')}</i></div>`);
    ui.mk.append(e);
    oci.set(id, e);
  }
  // nad značkou, která nad soupeřem už visí
  const s = ui.kde(u.px, u.y + (u.a.look.kind === 'clovek' || u.a.look.kind === 'najemnik' ? 2.35 : 1.4), u.pz),
    p = clamp(u.pozor, 0, 1);
  e.style.transform = `translate(${s.x}px,${s.y}px) scale(${(0.85 + p * 0.35).toFixed(2)})`;
  (e.lastElementChild as HTMLElement).style.clipPath = `inset(${Math.round((1 - p) * 100)}% 0 0 0)`;
}
/** Kamínek letí obloukem a tam, kde ťukne, se rozběhne vlna. */
function kamenObraz(ui: Ui, dt: number) {
  const G = ui.G,
    k = G.kamen;
  if (!k) return;
  if (!kamen) {
    kamen = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075), new THREE.MeshLambertMaterial({ color: 0x9a948a }));
    tuk = plocha(KRUH, { R: 1, a: 0, t: 0, v: 1, c: CTV.clone() });
  }
  if (kamen.parent !== G.e.scene) G.e.scene.add(kamen, tuk!);
  if (G.mode !== 'okno') k.t += dt;
  const q = Math.min(1, k.t / k.T),
    po = (k.t - k.T) / 1.1;
  kamen.visible = k.t < k.T + 2;
  kamen.position.set(lerp(k.a[0], k.b[0], q), lerp(k.a[1], k.b[1], q) + Math.sin(q * Math.PI) * 1.5, lerp(k.a[2], k.b[2], q));
  kamen.rotation.set(q * 9, q * 5, 0);
  tuk!.visible = po > 0 && po < 1;
  if (tuk!.visible) {
    const w = un(tuk!),
      r = k.r * (1 - (1 - po) ** 2);
    w.R.value = Math.max(0.3, r);
    w.a.value = (1 - po) * 0.8;
    w.t.value = G.e.t;
    tuk!.scale.setScalar(Math.max(0.3, r));
    tuk!.position.set(k.b[0], k.b[1], k.b[2]);
  }
  if (k.t > k.T + 2) G.kamen = null;
}
export function plizObraz(ui: Ui, dt: number) {
  const G = ui.G,
    me = G.me;
  if (!me) return;
  kamenObraz(ui, dt);
  const volno = G.mode === 'volno' && !G.scena && !G.isHome() && !ui.st.on;
  if (!kruh) kruh = plocha(KRUH, { R: 1, a: 0, t: 0, v: 1, c: CTV.clone() });
  if (kruh.parent !== G.e.scene) {
    G.e.scene.add(kruh, ...vysece);
    vysece.forEach(v => (v.visible = false));
  }
  const blizko = volno && G.units.some(u => u.side === 'zly' && u.st !== 'mrtvy' && u.vis && !G.klidny(u) && u.dist(me) < 16),
    jde = me.moving,
    cil = Math.max(0.55, jde ? dalekKrok(G) : 0);
  // po zastavení kruh pomalu ztichne, při kroku se hned rozevře
  r = lerp(r, cil, 1 - Math.exp(-dt * (cil > r ? 9 : 3.2)));
  a = lerp(a, volno && (me.pliz || (blizko && jde)) ? (me.pliz ? 0.95 : 0.6) : 0, 1 - Math.exp(-dt * 7));
  const kde = me.x + ',' + me.z;
  if (kde !== misto) {
    misto = kde;
    if (vlna >= 0.6) vlna = 0;
  }
  vlna = Math.min(1, vlna + dt * 1.9);
  kruh.visible = a > 0.02;
  if (kruh.visible) {
    const q = un(kruh);
    q.R.value = r;
    q.a.value = a;
    q.t.value = G.e.t;
    q.v.value = vlna;
    (q.c.value as THREE.Color).copy(CTV).lerp(CHL, clamp((r - 3) / 6, 0, 1));
    kruh.scale.setScalar(r * 1.02);
    q.R.value = r * 1.02;
    kruh.position.set(me.px, me.y + 0.055, me.pz);
  }
  let n = 0;
  for (const u of G.units) {
    const zly = !!u.foe && u.side === 'zly' && u.st !== 'mrtvy' && u.vis;
    if (volno && me.pliz && zly && n < 12 && G.vnima(u) && u.dist(me) < 24) {
      const r1 = G.kamVidi(u, false),
        r2 = G.kamVidi(u, true);
      if (r1 > 0) {
        const v = (vysece[n] ||= plocha(VYSEC.replace(/\bSM\b/g, String(SM)), { R: 1, r2: 1, a: 0, p: 0, D: new Float32Array(SM) }));
        if (v.parent !== G.e.scene) G.e.scene.add(v);
        const q = un(v);
        const sig = `${u.id},${u.x},${u.z},${u.ry.toFixed(2)},${r1.toFixed(1)},${Math.floor(G.e.t * 2)}`;
        if (v.userData.sig !== sig) {
          v.userData.sig = sig;
          zdi(G, u, r1 + 0.3, q.D.value);
        }
        q.R.value = r1 + 0.3;
        q.r2.value = r2 + 0.3;
        q.p.value = lerp(q.p.value, u.pozor, 0.2);
        q.a.value = lerp(q.a.value, 0.9, 0.12);
        v.scale.setScalar(r1 + 0.3);
        v.position.set(u.px, u.y + 0.05 + n * 0.002, u.pz);
        v.rotation.y = u.ry;
        v.visible = true;
        n++;
      }
    }
    if (zly && volno && u.pozor > 0.04) oko(ui, u, u.id);
    else if (oci.has(u.id)) oko(ui, null, u.id);
  }
  for (let i = n; i < vysece.length; i++)
    if (vysece[i].visible) {
      vysece[i].visible = false;
      un(vysece[i]).a.value = 0;
    }
  for (const id of oci.keys()) if (!G.units.some(u => u.id === id)) oko(ui, null, id);
}
/** Co s přikrčeným hráčem půjde udělat s tím, na koho ukazuje myš. */
export function coZeTmy(ui: Ui, u: Unit, omrac: boolean): string {
  return omrac
    ? 'Klik: omráčit ho, potichu. Pravým: rovnou zaútočit.'
    : zezadu(ui.G, u)
      ? 'Klik: udeřit ze tmy. První rána bolí víc.'
      : `Klik: připlížit se ${S.boots ? '' : 'v ponožkách '}a udeřit.`;
}
export const PLIZCSS = `.okp{position:absolute;left:-15px;top:-68px;width:30px;height:30px;font-size:30px;color:#e9dcbc55;pointer-events:none;filter:drop-shadow(0 1px 2px #000)}.okp svg{display:block}.okp i{position:absolute;inset:0;color:#ff6a3c}`;

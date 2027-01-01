// Dvůr jako obraz: stroje, pásy s jezdícími věcmi, dráty, kouř, světla a mřížka při stavění.
import * as THREE from 'three';
import type { Obrys } from '../game/dosah';
import { GB } from '../render/geo';
import { wmat, WMat } from '../render/materials';
import type { Engine, Lamp } from '../render/engine';
import { addStroj, addCast, CASTI, KOUR, STROJE, StrojKind } from './stroje';
import { Yard, DIR, key } from '../game/yard';
import type { Mach, Belt, Sablona } from '../core/state';
import { ORDER } from '../data/items';
import { asset } from '../ui/kit';
import { JE_PAS, Stavba, V } from '../data/vyroba';
import { kresliHlavici, kresliTrubku, kresliVozik } from './stroje';
import { kresliVozik3, ZAROVKY } from './stroje';
import { SIGNALY } from '../game/rizeni';
import { vyrobSondu, DvorKraje } from './dvorkraje';
import { hash, lerp } from '../core/rng';
import { pust } from '../render/uklid';
const PY = 0.34,
  HW = 0.4,
  TAU = Math.PI * 2,
  W3 = new THREE.Matrix4(),
  QQ = new THREE.Quaternion(),
  P3 = new THREE.Vector3(),
  S1 = new THREE.Vector3(1, 1, 1),
  S2 = new THREE.Vector3(1, 1, 1),
  UP = new THREE.Vector3(0, 1, 0),
  AX = { x: new THREE.Vector3(1, 0, 0), y: UP, z: new THREE.Vector3(0, 0, 1) },
  CC = new THREE.Color();
const geos = new Map<string, THREE.BufferGeometry>();
const geo = (k: StrojKind, on: boolean) => {
    const i = k + (on ? '|1' : '|0');
    let g = geos.get(i);
    if (!g) {
      const b = new GB(7);
      addStroj(b, k, 31 + (hash(k) % 97), { on });
      geos.set(i, (g = b.build()));
      g.userData.drz = 1;
    }
    return g;
  },
  cast = (k: StrojKind) => {
    let g = geos.get('c' + k);
    if (!g) {
      const b = new GB(5);
      addCast(b, k);
      geos.set('c' + k, (g = b.build()));
      g.userData.drz = 1;
    }
    return g;
  };
/** Kde na stroji končí drát, když to není skoro nahoře. */
const DRAT: Record<string, number> = { sloup: 3.62, stozar: 1.3, hlubina: 1.4, rampa: 1, teplarna: 2.9, prekladiste: 3.7, elektrolyza: 1.5 };
/** Čím menší číslo, tím černější kouř. */
const CERNY: Record<string, number> = { agregat: 0.05, koksovna: 0.07, pochoden: 0.03, teplarna: 0.16 };
/** Nejvíc věcí na pásech a nejvíc cedulek nad stroji, co se kreslí naráz. */
const VECI = 9000,
  CEDULE = 720,
  SIPEK = 240,
  OBRYSU = 420;
/** Barva bočnice pásu podle stupně: obyčejný, rychlý, expresní. */
const BOK = [
  ['#7a6a4c', '#6c5d42'],
  ['#a5432c', '#8c3825'],
  ['#3f74a6', '#34628d']
];
/** Výška věci na pásu: na křížení jde horní pás mostkem, do podchodu sjede pod zem. s = dlaždice od začátku dílu. */
const lift = (b: Belt, up: boolean, s: number) =>
  b.u === 1 ? -Math.max(0, s - 0.3) * 0.9 : b.u === 2 ? -Math.max(0, 0.7 - s) * 0.9 : up ? 0.25 * Math.min(1, Math.min(s, 1 - s) * 4) : 0;
/** Bod na dílu pásu: p = 0 vjezd, 1 výjezd, f = směr, kterým věc přijela. */
export const onBelt = (b: Belt, f: number, p: number): [number, number] => {
  const [a, c] = DIR[f],
    [d, e] = DIR[b.d],
    q = 1 - p;
  return [b.x + 0.5 - a * 0.5 * q * q + d * 0.5 * p * p, b.z + 0.5 - c * 0.5 * q * q + e * 0.5 * p * p];
};
const texts = new Map<string, THREE.Texture>();
/** Co vypadá ze všech stran stejně, u toho by šipka jen překážela. */
const KOLEM = new Set<string>(['sloup', 'plot', 'zed']);
/** Šipka u čela stroje: leží na zemi a míří ven, k +Z. Tmavý okraj ji drží i na sněhu. */
function celoGeo(): THREE.BufferGeometry {
  const P: number[] = [],
    C: number[] = [],
    c = new THREE.Color();
  // tmavý podklad je o kus větší na všechny strany, světlá šipka má vzadu zářez, ať se hned pozná hrot
  for (const [barva, o] of [
    [0x120d05, 0.085],
    [0xffcf6a, 0]
  ] as const) {
    c.setHex(barva);
    const hrot = [0, 0.34 + o * 1.7],
      zarez = [0, -0.06 - o],
      kraj = [0.36 + o * 1.5, -0.2 - o];
    for (const z of [-1, 1]) for (const [x, y] of [hrot, zarez, [kraj[0] * z, kraj[1]]]) P.push(x, 0, y - 0.08), C.push(c.r, c.g, c.b); // prettier-ignore
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}
/** Políčko, kam patří pás: oranžový čtverec s tmavým rámem a šipkou. */
function sipkaTex(): THREE.Texture {
  const c = document.createElement('canvas'),
    x = c.getContext('2d')!;
  c.width = c.height = 128;
  x.fillStyle = 'rgba(255,112,8,.86)';
  x.fillRect(8, 8, 112, 112);
  x.strokeStyle = '#120903';
  x.lineJoin = 'miter';
  x.lineWidth = 10;
  x.strokeRect(8, 8, 112, 112);
  x.lineWidth = 17;
  x.beginPath();
  x.moveTo(32, 80);
  x.lineTo(64, 44);
  x.lineTo(96, 80);
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export class YardView {
  root = new THREE.Group();
  lamps: Lamp[] = [];
  private ims = new Map<string, THREE.InstancedMesh>();
  private mat: WMat;
  private bad: WMat;
  private beltM: THREE.Mesh | null = null;
  private beltMat: WMat;
  private wireM: THREE.Mesh | null = null;
  private items: THREE.InstancedMesh;
  private uvo: THREE.InstancedBufferAttribute;
  private smoke: THREE.Points;
  /** Střed těla hráče: kouř před ním zřídne, ať je na něj vidět. */ hrac = new THREE.Vector3(0, -99, 0);
  private puffs: { x: number; y: number; z: number; t: number; d: number; s: number; v: number; k: number }[] = [];
  private ver = -1;
  private sver = -1;
  private dist = { value: 0 };
  private ang = 0;
  aim = new Map<number, number>();
  hit = new Map<number, number>();
  private pt = 0;
  grid: THREE.Mesh;
  private gtex: THREE.DataTexture;
  ghost = new THREE.Group();
  private gk = '';
  private gm: THREE.MeshLambertMaterial;
  private rot = 0;
  relight = false;
  /** pláty, hlavně, kontejnery a sondy */ private kr!: DvorKraje;
  /** cedulky s výrobky nad stroji; při stavění svítí samy, Alt je přepne */ popisky = false;
  private trubM: THREE.Mesh | null = null;
  private voziky: THREE.InstancedMesh | null = null;
  private vy = new WeakMap<object, number>();
  /** stroje, které jdou hned vylepšit: dostanou zlatou šipku. Plní ji stavění. */ lepsi = new Set<Mach>();
  private sip!: THREE.InstancedMesh;
  /** kam je stroj natočený: šipka u jeho čela, svítí s cedulkami */ private cela!: THREE.InstancedMesh;
  private ced!: { p: THREE.InstancedMesh; i: THREE.InstancedMesh; u: THREE.InstancedBufferAttribute };
  private tr!: THREE.LineSegments;
  private shots: { p: number[]; t: number }[] = [];
  private sp!: THREE.Points;
  private sparks: { p: number[]; v: number[]; t: number }[] = [];
  private fl: Lamp = { x: 0, y: 1.2, z: 0, color: 0xffd08a, int: 0, dist: 10, prio: 90 };
  constructor(
    public e: Engine,
    public y: Yard,
    public mask: Uint8Array,
    snow: number
  ) {
    const o = { mask: true, occl: 0.4, double: true };
    this.mat = wmat({ snow: snow * 0.5, ...o });
    this.bad = wmat({ snow: snow * 0.7, ...o });
    this.bad.u.uTint.value.setRGB(0.42, 0.36, 0.33);
    this.bad.u.uEmi.value = 0;
    this.beltMat = wmat({
      snow: 0,
      grunge: 0.7,
      ...o,
      key: 'pas',
      uni: { uBelt: this.dist },
      decl: 'uniform float uBelt;',
      // 12 + kde na dílu + 20 za každý stupeň: rychlejší pás má rychlejší šipky
      frag: `if(vEmi>5.){ float lv=floor((vEmi-10.)/20.); float q=fract((vEmi-12.-lv*20.-uBelt*(1.+lv))*3.); float s=smoothstep(0.,.1,q)*smoothstep(.44,.34,q); diffuseColor.rgb=mix(diffuseColor.rgb*.72,diffuseColor.rgb*2.5+vec3(.035,.03,.02),s); }`
    });
    this.beltMat.u.uEmi.value = 0;
    this.kr = new DvorKraje({
      root: this.root,
      mat: this.mat,
      y,
      aim: this.aim,
      kour: (x, y, z, s, k) => void (this.puffs.length < 290 && this.puffs.push({ x, y, z, t: 0, d: 2.4 + Math.random() * 2, s, v: 0.3, k })),
      svetla: () => (this.sver = -1)
    });
    const hg = new GB(11);
    for (const h of y.heaps) hg.at(h.x + 1.5, 0, h.z + 1.5, g => addStroj(g, h.k, hash(h.k + h.x + '/' + h.z) % 999, { dil: !!h.dil }));
    if (y.heaps.length) {
      const m = new THREE.Mesh(hg.build(), wmat({ snow: snow * 0.75, mask: true, double: true }));
      m.castShadow = m.receiveShadow = true;
      this.root.add(m);
    }
    // věci na pásech: malované ikony natočené ke kameře, světlo berou jako zem pod nimi
    const g = new THREE.PlaneGeometry(0.74, 0.74),
      // ke kameře je natočí až karta podle toho, kde kamera zrovna je: napevno by shora vypadaly zploštěle
      keKamere = (s: { uniforms: Record<string, any>; vertexShader: string }) => {
        s.uniforms.uKr = { value: e.right };
        s.uniforms.uKu = { value: e.up };
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nuniform vec3 uKr,uKu;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed=uKr*transformed.x+uKu*transformed.y;');
      };
    const nn = g.attributes.normal;
    for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0.25, 0.93, 0.25);
    this.uvo = new THREE.InstancedBufferAttribute(new Float32Array(VECI * 3), 3);
    this.uvo.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('uvo', this.uvo);
    const cols = 9,
      rows = Math.ceil(ORDER.length / 9);
    let tx = texts.get('items');
    if (!tx) {
      tx = new THREE.TextureLoader().load(asset('items.webp'));
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.anisotropy = 4;
      texts.set('items', tx);
    }
    const im = new THREE.MeshLambertMaterial({ map: tx, alphaTest: 0.42, side: THREE.DoubleSide });
    im.onBeforeCompile = s => {
      keKamere(s);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 uvo;')
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>\n vMapUv=((uv-.5)*uvo.z+.5+uvo.xy)*vec2(${(1 / cols).toFixed(6)},${(1 / rows).toFixed(6)});`
        );
      s.fragmentShader = s.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.84)*1.02;'
      );
    };
    im.customProgramCacheKey = () => 'vecinapasu';
    this.items = new THREE.InstancedMesh(g, im, VECI);
    this.items.count = 0;
    this.items.frustumCulled = false;
    this.items.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const I = new THREE.Matrix4();
    for (let i = 0; i < VECI; i++) this.items.setMatrixAt(i, I);
    this.root.add(this.items);
    // cedulky nad stroji: tmavý puntík a na něm obrázek výrobku, vždycky vepředu
    const pl = new THREE.CircleGeometry(0.5, 28),
      pm = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.94, depthTest: false, depthWrite: false, fog: false, toneMapped: false }),
      cg = new THREE.PlaneGeometry(0.86, 0.86),
      cu = new THREE.InstancedBufferAttribute(new Float32Array(CEDULE * 3), 3),
      cm = new THREE.MeshBasicMaterial({
        map: tx,
        transparent: true,
        alphaTest: 0.3,
        depthTest: false,
        depthWrite: false,
        fog: false,
        toneMapped: false
      });
    cu.setUsage(THREE.DynamicDrawUsage);
    cg.setAttribute('uvo', cu);
    pm.onBeforeCompile = keKamere;
    pm.customProgramCacheKey = () => 'kekamere';
    cm.onBeforeCompile = im.onBeforeCompile;
    cm.customProgramCacheKey = () => 'cedulky';
    this.ced = { p: new THREE.InstancedMesh(pl, pm, CEDULE), i: new THREE.InstancedMesh(cg, cm, CEDULE), u: cu };
    [this.ced.p, this.ced.i].forEach((m, j) => {
      m.count = 0;
      m.frustumCulled = false;
      m.renderOrder = 60 + j;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.root.add(m);
    });
    // zlatá šipka „jde vylepšit“: puntík se dvěma stříškami, vedle cedulky
    const lg = new THREE.BufferGeometry(),
      SP: number[] = [],
      SC: number[] = [],
      kus = (g: THREE.BufferGeometry, c: number) => {
        const a = g.toNonIndexed().getAttribute('position');
        CC.setHex(c);
        for (let i = 0; i < a.count; i++) {
          SP.push(a.getX(i), a.getY(i), a.getZ(i));
          SC.push(CC.r, CC.g, CC.b);
        }
      },
      strecha = (y: number) =>
        new THREE.ShapeGeometry(new THREE.Shape([[-0.25, y], [0, y + 0.23], [0.25, y], [0.25, y - 0.13], [0, y + 0.1], [-0.25, y - 0.13]].map(q => new THREE.Vector2(q[0], q[1])))); // prettier-ignore
    kus(new THREE.CircleGeometry(0.5, 24), 0xffc65a);
    kus(new THREE.CircleGeometry(0.41, 24), 0x2a1c08);
    kus(strecha(0.07), 0xffd77a);
    kus(strecha(-0.17), 0xffd77a);
    lg.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3));
    lg.setAttribute('color', new THREE.Float32BufferAttribute(SC, 3));
    const lm = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
      toneMapped: false
    });
    lm.onBeforeCompile = keKamere;
    lm.customProgramCacheKey = () => 'kekamere';
    this.sip = new THREE.InstancedMesh(lg, lm, SIPEK);
    this.sip.count = 0;
    this.sip.frustumCulled = false;
    this.sip.renderOrder = 63;
    this.sip.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.root.add(this.sip);
    // u čela stroje leží na zemi šipka ven, ať je i shora vidět, kam je otočený
    this.cela = new THREE.InstancedMesh(
      celoGeo(),
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        depthTest: false,
        depthWrite: false,
        fog: false,
        toneMapped: false
      }),
      CEDULE
    );
    this.cela.count = 0;
    this.cela.frustumCulled = false;
    this.cela.renderOrder = 58;
    this.cela.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.root.add(this.cela);
    const pg = new THREE.BufferGeometry(),
      N = 300;
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    pg.setAttribute('a', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.smoke = new THREE.Points(
      pg,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { pp: { value: 30 }, me: { value: new THREE.Vector3(0, -99, 0) }, col: { value: new THREE.Color() } },
        vertexShader:
          'attribute vec3 a; uniform float pp; uniform vec3 me; varying vec3 A; void main(){ A=a; vec3 o=(viewMatrix*vec4(position-me,0.)).xyz; A.x*=1.-.86*step(0.,o.z)*(1.-smoothstep(.45,1.1+a.y*.8,length(o.xy))); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); gl_PointSize=a.y*pp; }',
        fragmentShader:
          'uniform vec3 col; varying vec3 A; void main(){ vec2 p=gl_PointCoord-.5; float d=length(p), n=sin(p.x*17.+A.z*9.)*sin(p.y*15.+A.z*5.)*.07; float k=smoothstep(.5,.08,d+n); gl_FragColor=vec4(col*(.62+.5*A.z),k*A.x); }'
      })
    );
    this.smoke.frustumCulled = false;
    this.smoke.renderOrder = 40;
    this.root.add(this.smoke);
    // mřížka při stavění
    const { w, h } = y.E;
    this.gtex = new THREE.DataTexture(new Uint8Array(w * h * 4), w, h);
    this.gtex.magFilter = this.gtex.minFilter = THREE.NearestFilter;
    const gp = new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2);
    this.grid = new THREE.Mesh(
      gp,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { t: { value: this.gtex }, wh: { value: new THREE.Vector2(w, h) }, tm: { value: 0 } },
        vertexShader:
          'varying vec2 u; void main(){ u=(modelMatrix*vec4(position,1.)).xz; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
        fragmentShader:
          'uniform sampler2D t; uniform vec2 wh; varying vec2 u; void main(){ vec4 c=texture2D(t,(floor(u)+.5)/wh); if(c.r<.1)discard; vec2 f=abs(fract(u)-.5); float l=smoothstep(.455,.49,max(f.x,f.y)); float b=c.g>.5?1.:0.; vec3 col=mix(vec3(.95,.72,.32),vec3(.8,.18,.1),b); float a=l*.34*(1.-b*.4)+b*.1*step(.5,fract((u.x+u.y)*1.5)); gl_FragColor=vec4(col,a); }'
      })
    );
    this.grid.position.set(w / 2, 0.05, h / 2);
    this.grid.visible = false;
    this.grid.renderOrder = 5;
    this.root.add(this.grid);
    this.gm = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.72, emissive: 0x2a5a20 });
    this.ghost.visible = false;
    this.root.add(this.ghost);
    this.rot = QQ.x;
    e.scene.add(this.root);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(64 * 6), 3).setUsage(THREE.DynamicDrawUsage));
    this.tr = new THREE.LineSegments(
      sg,
      new THREE.LineBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    this.tr.frustumCulled = false;
    const kg = new THREE.BufferGeometry();
    kg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(160 * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.sp = new THREE.Points(
      kg,
      new THREE.PointsMaterial({
        color: 0xffb35a,
        size: 3.2 * e.dpr,
        sizeAttenuation: false,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.sp.frustumCulled = false;
    this.root.add(this.tr, this.sp);
  }
  /** Výstřel: čára letu a záblesk u hlavně. */
  shot(x: number, y: number, z: number, a: number, b: number, c: number) {
    if (this.shots.length < 60) this.shots.push({ p: [x, y, z, a, b, c], t: 0.085 });
    const f = this.fl;
    f.x = x;
    f.y = y + 0.3;
    f.z = z;
    f.int = 46;
    if (!this.e.lamps.includes(f)) this.e.lamps.unshift(f);
  }
  /** Jiskry od opravy nebo úderu. */
  spark(x: number, z: number, n = 12) {
    for (let i = 0; i < n && this.sparks.length < 150; i++)
      this.sparks.push({
        p: [x + (Math.random() - 0.5), 0.5 + Math.random() * 0.9, z + (Math.random() - 0.5)],
        v: [(Math.random() - 0.5) * 4, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 4],
        t: 0.3 + Math.random() * 0.4
      });
  }
  private fx(dt: number) {
    const A = this.tr.geometry.getAttribute('position').array as Float32Array;
    this.shots = this.shots.filter(s => (s.t -= dt) > 0);
    this.shots.forEach((s, i) => A.set(s.p, i * 6));
    this.tr.geometry.setDrawRange(0, this.shots.length * 2);
    this.tr.geometry.getAttribute('position').needsUpdate = true;
    if (this.fl.int) {
      this.fl.int = this.fl.int < 3 ? 0 : this.fl.int * Math.exp(-dt * 26);
      if (!this.fl.int) this.e.lamps = this.e.lamps.filter(l => l !== this.fl);
    }
    const B = this.sp.geometry.getAttribute('position').array as Float32Array;
    this.sparks = this.sparks.filter(s => (s.t -= dt) > 0);
    this.sparks.forEach((s, i) => {
      s.v[1] -= 11 * dt;
      for (let k = 0; k < 3; k++) s.p[k] += s.v[k] * dt;
      if (s.p[1] < 0.03) {
        s.p[1] = 0.03;
        s.v[1] = 0;
      }
      B.set(s.p, i * 3);
    });
    this.sp.geometry.setDrawRange(0, this.sparks.length);
    this.sp.geometry.getAttribute('position').needsUpdate = true;
  }
  /** Kde se smí stavět, pro mřížku. */
  zoneTex() {
    const { E } = this.y,
      D = this.gtex.image.data as Uint8Array,
      L = E.lvl;
    for (let i = 0; i < E.w * E.h; i++) {
      D[i * 4] = this.y.zone[i] ? 255 : 0;
      D[i * 4 + 1] = L.solid[i] && !this.y.at.has(key(i % E.w, Math.floor(i / E.w))) ? 255 : 0;
      D[i * 4 + 3] = 255;
    }
    this.gtex.needsUpdate = true;
  }
  private im(k: string, g: () => THREE.BufferGeometry, mat: THREE.Material, n: number) {
    let m = this.ims.get(k);
    if (!m && !n) return null;
    if (!m || m.instanceMatrix.count < n) {
      m?.removeFromParent();
      m?.dispose();
      m = new THREE.InstancedMesh(g(), mat, Math.max(6, Math.ceil(n * 1.6)));
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      this.root.add(m);
      this.ims.set(k, m);
    }
    m.count = n;
    m.visible = n > 0;
    return m;
  }
  private base(m: Mach, y = 0) {
    const [x, z] = this.y.mid(m);
    return W3.compose(P3.set(x, y, z), QQ.setFromAxisAngle(UP, (-m.r * Math.PI) / 2), S1);
  }
  /** Signální žárovky na velínech: svítí jen ty, které mají. */
  private zarM: THREE.InstancedMesh | null = null;
  private zarovky() {
    const L = this.y.svit ? this.y.y.m.filter(m => m.k === 'velin' && m.hp > 0) : [];
    if (this.zarM) this.zarM.visible = !!L.length;
    if (!L.length) return;
    if (!this.zarM || this.zarM.instanceMatrix.count < L.length * ZAROVKY.length) {
      this.zarM?.removeFromParent();
      this.zarM?.dispose();
      this.zarM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 12, 9), new THREE.MeshBasicMaterial(), L.length * ZAROVKY.length);
      this.zarM.frustumCulled = false;
      this.root.add(this.zarM);
    }
    const P = new THREE.Matrix4();
    let n = 0;
    for (const m of L)
      ZAROVKY.forEach((z, i) => {
        if (!(this.y.svit & (1 << i))) return;
        this.zarM!.setMatrixAt(n, P.makeTranslation(z[0], z[1], z[2]).premultiply(this.base(m)));
        this.zarM!.setColorAt(n++, CC.setHex(SIGNALY[i].hex).multiplyScalar(1.7));
      });
    this.zarM.count = n;
    this.zarM.instanceMatrix.needsUpdate = true;
    if (this.zarM.instanceColor) this.zarM.instanceColor.needsUpdate = true;
  }
  /** Rozmístí stroje podle stavu (běží, stojí, rozbitý). */
  private sync() {
    this.sver = this.y.sver;
    const G = new Map<string, Mach[]>();
    for (const m of this.y.y.m) {
      const st = this.y.rt.get(m)?.st,
        k = m.k + (m.hp <= 0 ? '|x' : st === 'jede' ? '|1' : '|0');
      (G.get(k) || G.set(k, []).get(k)!).push(m);
    }
    for (const k of this.ims.keys())
      if (k[0] !== '~' && !G.has(k)) {
        const m = this.ims.get(k)!;
        m.count = 0;
        m.visible = false;
      }
    this.idx.clear();
    for (const [k, L] of G) {
      const [id, s] = k.split('|'),
        m = this.im(k, () => geo(id as StrojKind, s === '1'), s === 'x' ? this.bad : this.mat, L.length)!;
      L.forEach((q, i) => {
        m.setMatrixAt(i, this.base(q));
        const d = q.hp / this.y.hpMax(q),
          c = q.hp <= 0 ? 1 : 0.55 + 0.45 * Math.min(1, d * 1.3);
        m.setColorAt(i, CC.setRGB(c, c, c));
        this.idx.set(q.id, [m, i, c]);
      });
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    this.kr.sync();
    this.zarovky();
    this.lamps = [...this.kr.lampy];
    this.beams = [];
    for (const m of this.y.y.m) {
      if ((m.oh || 0) > 0) {
        const [x, z] = this.y.mid(m);
        this.lamps.push({ x, y: 1.8, z, color: 0xff7a24, int: 42, dist: 11, flicker: 0.5, prio: 4 });
      }
      if (m.hp <= 0 || this.y.rt.get(m)?.st !== 'jede') continue;
      const [x, z] = this.y.mid(m),
        // lampa se otáčí se strojem
        a = -m.r * (Math.PI / 2),
        L = (dx: number, y: number, dz: number, color: number, int: number, dist: number, o: Partial<Lamp> = {}) =>
          this.lamps.push({ x: x + dx * Math.cos(a) + dz * Math.sin(a), y, z: z - dx * Math.sin(a) + dz * Math.cos(a), color, int, dist, ...o });
      if (m.k === 'pec' || m.k === 'kotel' || m.k === 'pekarna') L(0.9, 1.1, 1.3, 0xff8a3c, 15, 8, { flicker: 0.3, prio: 2 });
      else if (m.k === 'sloup') L(0.4, 3.3, 0.4, 0xffc67a, 30, 12);
      else if (m.k === 'sklenik') L(0, 1.6, 0, 0xe58ac0, 9, 6);
      else if (m.k === 'elektro' || m.k === 'kabelovna' || m.k === 'opravna') L(0, 1.7, 0.8, 0xbfe0ff, 7, 5);
      else if (m.k === 'slevarna') L(0.6, 1.2, 1.2, 0xffa040, 18, 8, { flicker: 0.25, prio: 2 });
      else if (m.k === 'montaz') L(0.2, 2.5, 1.7, 0xfff0c8, 10, 8);
      else if (m.k === 'rafinerie') L(-1, 4.9, 0, 0xff7a2c, 26, 11, { flicker: 0.4, prio: 2 });
      else if (m.k === 'kreslirna') L(0.1, 1.6, 0.5, 0xffd9a0, 9, 6);
      else if (m.k === 'ustav') L(0, 1.8, 1.9, 0xffe0b0, 15, 8);
      else if (m.k === 'vozovna') L(0.2, 1.9, 1.4, 0xffcf8a, 12, 8);
      else if (m.k === 'turbo') L(-0.6, 1.4, 1.3, 0xffa050, 20, 9, { flicker: 0.15, prio: 2 });
      else if (m.k === 'rozhlas') L(0, 4.3, 0.3, 0xff6a48, 9, 7);
      else if (m.k === 'vez') L(0.4, 4.6, 0.6, 0xffd08a, 18, 9);
      else if (m.k === 'koksovna') L(-0.3, 0.9, 1.5, 0xff7a2c, 24, 9, { flicker: 0.35, prio: 3 });
      else if (m.k === 'teplarna') {
        L(-0.4, 1.5, 2.0, 0xffb060, 26, 10, { flicker: 0.08, prio: 3 });
        L(1.9, 1.8, 0.2, 0xffc880, 12, 7);
      } else if (m.k === 'pochoden') L(0, 5.6, 0, 0xff8a30, 70, 24, { flicker: 0.5, prio: 5 });
      else if (m.k === 'elektrolyza') L(-0.1, 1.7, 0.9, 0xffc48a, 20, 8, { flicker: 0.12, prio: 2 });
      else if (m.k === 'hlubina') L(0.4, 2.2, 0.8, 0xffd9a0, 14, 8);
      else if (m.k === 'prekladiste') {
        L(0.9, 3.2, 0.7, 0xffdfa8, 18, 9);
        L(-0.9, 3.2, 0.4, 0xffdfa8, 14, 8);
      } else if (m.k === 'stozar') {
        L(0, 9.9, 0, 0xff4a30, 14, 9, { flicker: 0.15 });
        L(0.3, 1.2, 1.2, 0xffd9a0, 10, 6);
      } else if (m.k === 'kombajn') L(0, 1.9, 1.6, 0xffe0a8, 20, 10);
      else if (m.k === 'cajovna') {
        // výš, ať hosté u stolu nejsou bílí jako papír
        L(0.1, 2.55, 0.2, 0xffb45a, 21, 11, { prio: 4 });
        L(0, 2.0, 1.5, 0xff9a5a, 12, 7);
      } else if (m.k === 'rampa') L(-0.7, 1.4, 1.2, 0xffe0b0, 14, 8);
      else if (m.k === 'velin') {
        L(0, 1.5, 0.5, 0xffd9a0, 17, 9);
        // barevný odlesk na střeše a na sněhu kolem
        ZAROVKY.forEach(([zx, zy, zz], i) => this.y.svit & (1 << i) && L(zx * 1.5, zy + 0.3, zz, SIGNALY[i].hex, 5, 5));
      } else if (m.k === 'sirena') L(0, 4.2, 0, 0xff5a3a, 8, 6, { flicker: 0.2 });
      else if (m.k === 'reflektor') {
        for (const d of [3, 7]) {
          const l: Lamp = { x, y: 3, z, color: 0xeaf4ff, int: d > 4 ? 10 : 7, dist: 11, prio: 3 };
          this.beams.push([l, m, d]);
          this.lamps.push(l);
        }
      }
    }
    this.beam();
    this.onLamps();
  }
  private beams: [Lamp, Mach, number][] = []; /** Kužel reflektoru jde za tím, kam se dívá. */
  private cones = new Map<number, THREE.Group>();
  private coneU = { k: { value: 0 } };
  /** Viditelný kužel světla a skvrna na sněhu. */
  private cone(m: Mach) {
    let g = this.cones.get(m.id);
    if (g) return g;
    g = new THREE.Group();
    const L = 11.5,
      H = 2.42,
      N = 22,
      K = 9,
      P: number[] = [],
      Q: number[] = [],
      T: number[] = [],
      I: number[] = [];
    for (let j = 0; j <= K; j++) {
      const t = j / K,
        r = 0.17 + t * 2;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * 6.2832;
        P.push(Math.cos(a) * r, H * (1 - t * 0.93) + Math.sin(a) * r * 0.8, 0.3 + t * L);
        Q.push(Math.cos(a), Math.sin(a), 0.18);
        T.push(t);
      }
    }
    for (let j = 0; j < K; j++)
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i,
          b = a + N + 1;
        I.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const c = new THREE.BufferGeometry();
    c.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    c.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
    c.setAttribute('t', new THREE.Float32BufferAttribute(T, 1));
    c.setIndex(I);
    const o = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: this.coneU };
    const A = new THREE.Mesh(
      c,
      new THREE.ShaderMaterial({
        ...o,
        vertexShader:
          'attribute float t; varying float T; varying vec3 n; void main(){ T=t; n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'uniform float k; varying float T; varying vec3 n; void main(){ float e=pow(abs(normalize(n).z),1.6); gl_FragColor=vec4(vec3(.86,.93,1.)*e*(1.-T)*(1.-T*.55)*.46*k,1.); }'
      })
    );
    const s = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, 12).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        ...o,
        vertexShader: 'varying vec2 u; void main(){ u=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'uniform float k; varying vec2 u; void main(){ float d=length(u*vec2(1.+u.y*-.12,1.)); float s=smoothstep(1.,.25,d); gl_FragColor=vec4(vec3(.8,.89,1.)*s*s*.24*k,1.); }'
      })
    );
    s.position.set(0, 0.06, 8.6);
    s.renderOrder = 6;
    A.renderOrder = 41;
    g.add(A, s);
    this.root.add(g);
    this.cones.set(m.id, g);
    return g;
  }
  private beam() {
    const on = new Set<number>();
    for (const [, m] of this.beams) {
      if (on.has(m.id)) continue;
      on.add(m.id);
      const g = this.cone(m),
        [x, z] = this.y.mid(m);
      g.visible = true;
      g.position.set(x, 0, z);
      g.rotation.y = this.aim.get(m.id) ?? (-m.r * Math.PI) / 2;
    }
    for (const [i, g] of this.cones) if (!on.has(i)) g.visible = false;
    for (const [l, m, d] of this.beams) {
      const [x, z] = this.y.mid(m),
        a = this.aim.get(m.id) ?? (-m.r * Math.PI) / 2;
      l.x = x + Math.sin(a) * d;
      l.z = z + Math.cos(a) * d;
    }
  }
  private idx = new Map<number, [THREE.InstancedMesh, number, number]>();
  onLamps = () => {};
  /** Pásy a dráty: jeden spojený model, staví se znovu jen při změně. */
  private build() {
    this.ver = this.y.ver;
    this.beltM?.removeFromParent();
    this.beltM?.geometry.dispose();
    this.beltM = null;
    this.wireM?.removeFromParent();
    this.wireM?.geometry.dispose();
    this.wireM = null;
    this.trubM?.removeFromParent();
    this.trubM?.geometry.dispose();
    this.trubM = null;
    const g = new GB(3),
      hl = new GB(6),
      Y = this.y;
    for (const b of Y.y.b) {
      const k = key(b.x, b.z),
        up = Y.at2.get(k) === b,
        feed: number[] = [];
      for (let d = 0; d < 4; d++) {
        if ((d + 2) % 4 === b.d) continue;
        const [a, c] = [b.x - DIR[d][0], b.z - DIR[d][1]],
          q = Y.at.get(key(a, c)),
          q2 = Y.at2.get(key(a, c));
        if ((Y.isBelt(q) && q.d === d && Y.nx.get(q) === b) || (q2 && q2.d === d && Y.nx.get(q2) === b)) feed.push(d);
      }
      const main = b.x2 || feed.includes(b.d) || !feed.length ? b.d : feed[0];
      this.tile(g, b, main, up, true);
      for (const f of feed) if (f !== main) this.tile(g, b, f, up, false);
      if (b.u) hl.at(b.x + 0.5, 0, b.z + 0.5, q => kresliHlavici(q, b.l || 0), (-(b.u === 1 ? b.d : b.d + 2) * Math.PI) / 2);
    }
    for (const k of Y.y.tr || []) {
      const x = k % 1000,
        z = Math.floor(k / 1000),
        t = Y.tr.get(k),
        r = [0, 1, 2, 3].map(d => {
          const n = key(x + DIR[d][0], z + DIR[d][1]),
            o = Y.at.get(n);
          return Y.tr.has(n) ? 1 : t && o && !Y.isBelt(o) && t.m.includes(o) ? 2 : 0;
        });
      hl.at(x + 0.5, 0, z + 0.5, q => kresliTrubku(q, r));
    }
    if (hl.pos.length) {
      this.trubM = new THREE.Mesh(hl.build(), this.mat);
      this.trubM.castShadow = this.trubM.receiveShadow = true;
      this.root.add(this.trubM);
    }
    if (g.pos.length) {
      this.beltM = new THREE.Mesh(g.build(), this.beltMat);
      this.beltM.castShadow = this.beltM.receiveShadow = true;
      this.root.add(this.beltM);
    }
    const w = new GB(4),
      by = new Map(Y.y.m.map(m => [m.id, m])),
      top = (m: Mach) => DRAT[m.k] ?? STROJE[m.k as StrojKind].h * 0.82;
    for (const [a, b, drop] of Y.wires) {
      const A = by.get(a),
        B = by.get(b);
      if (!A || !B) continue;
      const [ax, az] = Y.mid(A),
        [bx, bz] = Y.mid(B),
        L = Math.hypot(bx - ax, bz - az) || 1,
        nx = -(bz - az) / L,
        nz = (bx - ax) / L,
        sag = drop ? 0.25 : 0.25 + L * 0.055;
      for (const o of drop ? [0] : [-0.3, 0.3]) {
        const pts: [number, number, number][] = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          pts.push([lerp(ax, bx, t) + nx * o, lerp(top(A) - (drop ? 0.25 : 0), top(B), t) - Math.sin(t * Math.PI) * sag, lerp(az, bz, t) + nz * o]);
        }
        w.tube(pts, drop ? 0.022 : 0.03, '#15130f', { seg: 3, j: 0 });
      }
    }
    if (w.pos.length) {
      this.wireM = new THREE.Mesh(w.build(), this.mat);
      this.wireM.castShadow = true;
      this.root.add(this.wireM);
    }
    if (this.grid.visible) this.zoneTex();
  }
  private tile(g: GB, b: Belt, f: number, up: boolean, main: boolean) {
    const st = f === b.d,
      N = up ? 8 : b.u ? 6 : st ? 1 : 7,
      lv = b.l || 0,
      ZE = 12 + lv * 20,
      H = (p: number) => PY + lift(b, up, p) - (main ? 0 : 0.012),
      pt = (p: number): [number, number, number, number] => {
        const [x, z] = onBelt(b, f, p),
          e = 0.01,
          [x1, z1] = onBelt(b, f, Math.min(1, p + e)),
          [x0, z0] = onBelt(b, f, Math.max(0, p - e)),
          l = Math.hypot(x1 - x0, z1 - z0) || 1;
        return [x, z, -(z1 - z0) / l, (x1 - x0) / l];
      },
      // u podchodu je vidět jen ten kus, který ještě není pod zemí
      T0 = b.u === 2 && main ? 0.22 : 0,
      T1 = main ? (b.u === 1 ? 0.78 : 1) : 0.5,
      rub = CC.set('#4a463c').clone(),
      v = (x: number, y: number, z: number, s: number, c: THREE.Color, n: [number, number, number] = [0, 1, 0]) => {
        g.pos.push(x, y, z);
        g.nor.push(...n);
        g.col.push(c.r, c.g, c.b);
        g.emi.push(s);
      };
    for (let i = 0; i < N; i++) {
      const p0 = lerp(T0, T1, i / N),
        p1 = lerp(T0, T1, (i + 1) / N),
        [x0, z0, a0, c0] = pt(p0),
        [x1, z1, a1, c1] = pt(p1),
        h0 = H(p0),
        h1 = H(p1),
        s0 = ZE + p0,
        s1 = ZE + p1,
        K = 0.17;
      for (const s of [-1, 1]) {
        const e0: [number, number, number] = [x0 + a0 * HW * s, h0, z0 + c0 * HW * s],
          e1: [number, number, number] = [x1 + a1 * HW * s, h1, z1 + c1 * HW * s],
          q = [
            [x0, h0, z0, s0],
            [...e0, s0 - K],
            [...e1, s1 - K],
            [x1, h1, z1, s1]
          ];
        for (const j of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) v(q[j][0], q[j][1], q[j][2], q[j][3], rub);
      }
      if (!main) continue;
      for (const s of [-1, 1]) {
        const steel = CC.set(BOK[lv][s > 0 ? 0 : 1]).clone(),
          o = HW + 0.075,
          A = [x0 + a0 * HW * s, z0 + c0 * HW * s],
          B = [x1 + a1 * HW * s, z1 + c1 * HW * s],
          C = [x0 + a0 * o * s, z0 + c0 * o * s],
          D = [x1 + a1 * o * s, z1 + c1 * o * s],
          t = 0.07,
          quad = (a: number[], b2: number[], c: number[], d: number[], n: [number, number, number]) => {
            for (const q of s > 0 ? [a, b2, c, a, c, d] : [a, c, b2, a, d, c]) v(q[0], q[1], q[2], 0, steel, n);
          };
        quad([A[0], h0 + t, A[1]], [C[0], h0 + t, C[1]], [D[0], h1 + t, D[1]], [B[0], h1 + t, B[1]], [0, 1, 0]);
        const no: [number, number, number] = [a0 * s, 0, c0 * s];
        const dk = steel.clone().multiplyScalar(0.7);
        const q2 = [
          [C[0], h0 + t, C[1]],
          [C[0], h0 - 0.2, C[1]],
          [D[0], h1 - 0.2, D[1]],
          [D[0], h1 + t, D[1]]
        ];
        for (const j of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) v(q2[j][0], q2[j][1], q2[j][2], 0, dk, no);
        const q3 = [
          [A[0], h0 + t, A[1]],
          [B[0], h1 + t, B[1]],
          [B[0], h1 - 0.02, B[1]],
          [A[0], h0 - 0.02, A[1]]
        ];
        for (const j of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) v(q3[j][0], q3[j][1], q3[j][2], 0, dk, [-no[0], 0, -no[2]]);
      }
    }
    if (main && !b.u) {
      const [x, z, a, c] = pt(0.5);
      for (const s of [-1, 1]) g.at(x + a * 0.42 * s, 0, z + c * 0.42 * s, q => q.box(0.07, H(0.5) - 0.05, 0.07, '#4d4433'));
      if ((b.x * 7 + b.z * 13) % 3 === 0)
        g.at(x, 0.12, z, q => q.box(st && b.d % 2 === 0 ? 0.8 : 0.1, 0.05, st && b.d % 2 === 0 ? 0.1 : 0.8, '#4d4433'));
    }
  }
  /** Je vidět náhled toho, co hráč zrovna drží? */
  get vRuce() {
    return this.ghost.visible || (!!this.planG.parent && this.planG.visible);
  }
  /** Náhled stavby pod prstem. */
  showGhost(k: Stavba | null, x = 0, z = 0, r = 0, ok = true) {
    const G = this.ghost;
    G.visible = !!k;
    if (!k) {
      this.gk = '';
      return;
    }
    const id = k + ok;
    if (this.gk !== id) {
      this.gk = id;
      G.clear();
      const pas = JE_PAS(k) || k === 'podchod' || k === 'potrubi',
        [w, d] = pas ? [1, 1] : [STROJE[k as StrojKind].w, STROJE[k as StrojKind].d],
        f = new THREE.Mesh(
          new THREE.PlaneGeometry(w - 0.06, d - 0.06).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: ok ? 0x8fd06a : 0xe0452e, transparent: true, opacity: 0.42, depthWrite: false })
        );
      f.position.y = 0.07;
      G.add(f);
      this.gm.emissive.setHex(ok ? 0x18300f : 0x5a0f08);
      if (!pas) {
        const s = k as StrojKind,
          m = new THREE.Mesh(geo(s, true), this.gm);
        G.add(m);
        // stejná šipka jako u hotových strojů: kam bude otočený, je vidět dřív, než se postaví
        if (!KOLEM.has(s)) {
          const c = new THREE.Mesh(celoGeo(), this.cela.material);
          c.position.set(0, 0.1, STROJE[s].d / 2);
          c.scale.setScalar(1.35);
          c.renderOrder = 59;
          G.add(c);
        }
        if (CASTI[s]) {
          const c = new THREE.Mesh(cast(s), this.gm),
            o = CASTI[s]!;
          c.position.set(o.x, o.y, o.z);
          G.add(c);
        }
      } else if (k !== 'potrubi') {
        const s = new THREE.Shape();
        s.moveTo(-0.22, -0.28);
        s.lineTo(0, 0.3);
        s.lineTo(0.22, -0.28);
        s.lineTo(0, -0.12);
        const a = new THREE.Mesh(
          new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0xffe6a8, depthWrite: false })
        );
        a.position.y = 0.4;
        G.add(a);
      }
    }
    const [w, d] = this.y.size(k, r);
    G.position.set(x + w / 2, 0, z + d / 2);
    G.rotation.y = (-r * Math.PI) / 2;
  }
  /** Proud vody z děla: oblouk kapek. */
  voda(x: number, y: number, z: number, a: number, b: number, c: number) {
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      this.puffs.push({
        x: x + (a - x) * t,
        y: y + (b - y) * t + Math.sin(t * Math.PI) * 1.1,
        z: z + (c - z) * t,
        t: 0,
        d: 0.35 + t * 0.5,
        s: 0.16 + t * 0.2,
        v: -0.2,
        k: 1
      });
    }
  }
  private ohneM: THREE.InstancedMesh | null = null;
  /** Plameny na strojích, které hoří. */
  private ohne() {
    const L = this.y.y.m.filter(m => (m.oh || 0) > 0),
      K = 9;
    if (!L.length) {
      if (this.ohneM) this.ohneM.visible = false;
      return;
    }
    if (!this.ohneM) {
      this.ohneM = new THREE.InstancedMesh(new GB(1).plamen(0, 0, 0, 1, 1).build(), wmat({ grunge: 0 }), 16 * K);
      this.ohneM.frustumCulled = false;
      this.root.add(this.ohneM);
    }
    const q = this.ohneM;
    q.visible = true;
    let n = 0;
    for (const m of L.slice(0, 16)) {
      const [x, z] = this.y.mid(m),
        [w, d] = this.y.size(m.k, m.r),
        sil = Math.min(1, m.oh! / 3),
        kolik = Math.min(K, 3 + Math.round(w * d * 0.9));
      for (let i = 0; i < kolik; i++) {
        const h = hash(m.id + '/' + i),
          a = ((h % 100) / 100 - 0.5) * w * 0.86,
          b = (((h >> 8) % 100) / 100 - 0.5) * d * 0.86,
          v = (0.45 + 0.55 * sil) * (1.15 + ((h >> 4) % 10) / 9);
        // plamen vyšlehne, spadne a zase vyšlehne
        const dech = 0.86 + 0.14 * Math.sin(this.e.t * (1.6 + (h % 7) * 0.2) + i * 2.1);
        q.setMatrixAt(n++, W3.compose(P3.set(x + a, 0.05 + ((h >> 12) % 10) * 0.09, z + b), QQ.identity(), S2.set(v * 0.62, v * dech, 1)));
      }
      if (this.pt <= 0 && this.puffs.length < 280)
        this.puffs.push({ x: x + Math.random() - 0.5, y: 1.9, z: z + Math.random() - 0.5, t: 0, d: 2.8, s: 0.6, v: 1.3, k: 0.04 });
    }
    q.count = n;
    q.instanceMatrix.needsUpdate = true;
  }
  private planG = new THREE.Group();
  private pk: Sablona | null = null;
  private pok = false;
  /** Celá šablona pod myší: všechny stroje a pásy najednou. */
  showPlan(s: Sablona | null, x = 0, z = 0, ok = true) {
    const G = this.planG;
    if (!G.parent) this.root.add(G);
    G.visible = !!s;
    if (!s) {
      this.pk = null;
      return;
    }
    if (this.pk !== s || this.pok !== ok) {
      this.pk = s;
      this.pok = ok;
      G.clear();
      this.gm.emissive.setHex(ok ? 0x18300f : 0x5a0f08);
      const P = new THREE.MeshBasicMaterial({ color: ok ? 0x8fd06a : 0xe0452e, transparent: true, opacity: 0.4, depthWrite: false }),
        f = new THREE.InstancedMesh(
          new THREE.PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2),
          P,
          s.b.length + s.m.length * 9 + (s.t?.length || 0) + 1
        ),
        M = new THREE.Matrix4();
      let n = 0;
      for (const b of s.b) f.setMatrixAt(n++, M.makeTranslation(b.x + 0.5, 0.3, b.z + 0.5));
      for (const [a, b] of s.t || []) f.setMatrixAt(n++, M.makeTranslation(a + 0.5, 0.16, b + 0.5));
      for (const m of s.m) {
        const [w, d] = this.y.size(m.k, m.r),
          q = new THREE.Mesh(geo(m.k as StrojKind, true), this.gm);
        for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) f.setMatrixAt(n++, M.makeTranslation(m.x + i + 0.5, 0.07, m.z + j + 0.5));
        q.position.set(m.x + w / 2, 0, m.z + d / 2);
        q.rotation.y = (-m.r * Math.PI) / 2;
        G.add(q);
      }
      f.count = n;
      f.frustumCulled = false;
      G.add(f);
    }
    G.position.set(x, 0, z);
  }
  private rectM: THREE.Mesh | null = null;
  /** Obdélník při vybírání kusu dvora. */
  showRect(q: [number, number, number, number] | null, bourat = false) {
    if (!this.rectM) {
      this.rectM = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
        // průhledná plocha s plným rámem: na sněhu by samotná žlutá zanikla
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          // prosvítá i přes stroje, které na ploše stojí
          depthTest: false,
          uniforms: { c: { value: new THREE.Color() }, s: { value: new THREE.Vector2(1, 1) } },
          vertexShader:
            'varying vec2 u; uniform vec2 s; void main(){ u=(position.xz+.5)*s; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader:
            'varying vec2 u; uniform vec2 s; uniform vec3 c; void main(){ vec2 d=min(u,s-u); gl_FragColor=vec4(c,mix(.95,.27,step(.13,min(d.x,d.y)))); }'
        })
      );
      this.rectM.position.y = 0.09;
      this.rectM.renderOrder = 29;
      this.root.add(this.rectM);
    }
    this.rectM.visible = !!q;
    if (!q) return;
    const U = (this.rectM.material as THREE.ShaderMaterial).uniforms;
    U.c.value.setHex(bourat ? 0xd8361e : 0xf0a01e);
    U.s.value.set(q[2] - q[0] + 1, q[3] - q[1] + 1);
    this.rectM.scale.set(q[2] - q[0] + 1, 1, q[3] - q[1] + 1);
    this.rectM.position.set((q[0] + q[2] + 1) / 2, 0.09, (q[1] + q[3] + 1) / 2);
  }
  private diraM: THREE.InstancedMesh | null = null;
  /** Políčka, kam patří chybějící pás: pomalu pulzují. */
  showDira(P: [x: number, z: number, smer: number][]) {
    if (!this.diraM) {
      if (!P.length) return;
      this.diraM = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2),
        // prosvítá i přes stromy a lampy, jinak by se nenašla; tmavý rám ji odliší i v žlutém světle lampy
        new THREE.MeshBasicMaterial({ map: sipkaTex(), transparent: true, depthWrite: false, depthTest: false }),
        24
      );
      this.diraM.renderOrder = 30;
      this.diraM.frustumCulled = false;
      this.root.add(this.diraM);
    }
    const M = new THREE.Matrix4();
    this.diraM.count = Math.min(24, P.length);
    P.slice(0, 24).forEach((p, i) => {
      // šipka ukazuje, kudy materiál pojede
      M.makeRotationY(Math.atan2(...DIR[p[2]]) + Math.PI);
      this.diraM!.setMatrixAt(i, M.setPosition(p[0] + 0.5, 0.1, p[1] + 0.5));
    });
    this.diraM.instanceMatrix.needsUpdate = true;
    this.diraM.visible = P.length > 0;
  }
  private dosM: THREE.InstancedMesh | null = null;
  /** Kresba na zemi: kam stavba dosáhne, na které stroje a kudy povede drát. Čára je všude stejně silná. */
  showDosah(L: Obrys[] | null) {
    const n = Math.min(OBRYSU, L?.length || 0);
    if (!this.dosM) {
      if (!n) return;
      const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
      g.setAttribute('o', new THREE.InstancedBufferAttribute(new Float32Array(OBRYSU * 4), 4).setUsage(THREE.DynamicDrawUsage));
      this.dosM = new THREE.InstancedMesh(
        g,
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          // prosvítá i přes stroje, jinak by ho hustý dvůr celý schoval
          depthTest: false,
          vertexShader:
            'attribute vec4 o; varying vec2 u; varying vec4 v; void main(){ u=position.xz*o.xy; v=o; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position.x*o.x,0.,position.z*o.y,1.); }',
          // o = půl šířky, půl hloubky, druh, slabé
          fragmentShader: `varying vec2 u; varying vec4 v; void main(){
            float t=v.z, l=length(u), e=t<.5 ? v.x-l : min(v.x-abs(u.x),v.y-abs(u.y));
            if(e<0.) discard;
            float w=fwidth(e), s=t<.5 ? (v.w>.5 ? .06 : .13) : .1, r=1.-smoothstep(s-w,s+w,e);
            vec3 c=t<.5 ? vec3(.62,.86,1.) : t<1.5 ? vec3(.55,.95,.42) : vec3(1.,.82,.35);
            float a=t>1.5 ? .95 : t>.5 ? mix(.16,.95,r) : v.w>.5 ? .42*r : mix(.11,.95,r);
            gl_FragColor=vec4(c,a); }`
        }),
        OBRYSU
      );
      this.dosM.position.y = 0.08;
      this.dosM.renderOrder = 28;
      this.dosM.frustumCulled = false;
      this.root.add(this.dosM);
    }
    this.dosM.visible = n > 0;
    this.dosM.count = n;
    if (!n) return;
    const A = this.dosM.geometry.getAttribute('o') as THREE.InstancedBufferAttribute,
      M = new THREE.Matrix4();
    L!.slice(0, n).forEach((q, i) => {
      A.setXYZW(i, q.a, q.b, q.t, q.slabe ? 1 : 0);
      this.dosM!.setMatrixAt(i, M.makeRotationY(q.uhel || 0).setPosition(q.x, 0, q.z));
    });
    A.needsUpdate = this.dosM.instanceMatrix.needsUpdate = true;
  }
  /** Cedulky: co stroj vyrábí, a když stojí, tak co mu chybí. */
  private cedulky() {
    const { p, i: ic, u } = this.ced;
    p.visible = ic.visible = this.sip.visible = this.cela.visible = this.popisky;
    if (!this.popisky) {
      p.count = ic.count = this.sip.count = this.cela.count = 0;
      return;
    }
    const Y = this.y,
      W = Y.E.w,
      rows = Math.ceil(ORDER.length / 9),
      A = p.instanceMatrix.array as Float32Array,
      B = ic.instanceMatrix.array as Float32Array,
      U = u.array as Float32Array,
      bl = 0.5 + 0.5 * Math.sin(this.e.t * 5),
      [cx, cz] = [this.e.target.x, this.e.target.z];
    let a = 0,
      b = 0,
      sn = 0,
      cn = 0;
    // „nahoru“ na obrazovce: šikmo je to hlavně výška, shora cesta od kamery
    const nahoru = this.e.up;
    const mat = (M: Float32Array, n: number, x: number, y: number, z: number, s: number) => {
        M.fill(0, n * 16, n * 16 + 16);
        M[n * 16] = M[n * 16 + 5] = M[n * 16 + 10] = s;
        M[n * 16 + 12] = x;
        M[n * 16 + 13] = y;
        M[n * 16 + 14] = z;
        M[n * 16 + 15] = 1;
      },
      cedule = (i: string, x: number, y: number, z: number, s: number, lem: number, klid = false) => {
        const k = ORDER.indexOf(i);
        if (a + 1 >= CEDULE || b >= CEDULE) return;
        if (lem) {
          mat(A, a, x, y, z, s * 1.2);
          p.setColorAt(a++, CC.setHex(lem).multiplyScalar(klid ? 0.62 : 0.72 + bl * 0.28));
        }
        mat(A, a, x, y, z, s);
        p.setColorAt(a++, CC.setHex(0x14180f));
        if (k < 0) return;
        mat(B, b, x + 0.02, y + 0.02, z + 0.02, s);
        U[b * 3] = k % 9;
        U[b * 3 + 1] = rows - 1 - Math.floor(k / 9);
        U[b * 3 + 2] = 1;
        b++;
      };
    for (const m of Y.y.m) {
      const [x, z] = Y.mid(m);
      if (Math.abs(x - cx) > 46 || Math.abs(z - cz) > 46 || this.mask[(m.z * W + m.x) * 4] < 60) continue;
      const r = Y.rt.get(m);
      if (!r) continue;
      const [w] = Y.size(m.k, m.r);
      if (!KOLEM.has(m.k) && cn < CEDULE) {
        const o = STROJE[m.k as StrojKind].d / 2,
          u = (-m.r * Math.PI) / 2;
        W3.compose(P3.set(x + Math.sin(u) * o, 0.1, z + Math.cos(u) * o), QQ.setFromAxisAngle(UP, u), S1).toArray(
          this.cela.instanceMatrix.array,
          16 * cn++
        );
      }
      const i =
          m.k === 'vydej'
            ? m.f
            : m.k === 'vyhybka'
              ? r.od.map(q => m.vf?.[q]).find(q => q && q !== '-')
              : m.k === 'sklad'
                ? Y.ucpano(m)
                : m.pri?.length
                  ? m.pri[0][0]
                  : Y.rec(m)?.out,
        chyba = m.hp <= 0 || !!m.po,
        /** stojí na povel: lem má barvu signálu a nebliká */ off = r.us === 'vypnuto' && !chyba,
        /** pracuje s přestávkami: žlutý klidný lem, nic neposkakuje */ kl = r.uv && !chyba,
        // lem cedulky: žádný, když jede; rudý, když něco chybí; žlutý, když nemá kam dávat
        c = chyba || (!kl && (r.us === 'ceka' || r.us === 'vyber')) ? 0xe8502f : r.us === 'plno' || kl ? 0xe9ab33 : 0,
        vel = c && !kl,
        h = Math.min(STROJE[m.k as StrojKind].h * 0.55 + 0.35, 2.1) + (vel ? 0.2 : 0),
        s = (w > 1 ? 0.92 : 0.6) * (vel ? 1.25 : 1);
      // šipka sedí vlevo nahoře na cedulce; kde cedulka není, tam sama nad strojem
      if (this.lepsi.has(m) && sn < SIPEK) {
        const o = i || chyba || (r.us === 'ceka' && r.um) ? s * 0.46 : 0;
        mat(
          this.sip.instanceMatrix.array as Float32Array,
          sn++,
          x - o + nahoru.x * o * 0.75,
          h + nahoru.y * o * 0.75,
          z + o + nahoru.z * o * 0.75,
          0.8
        );
      }
      if (!i && !(r.us === 'ceka' && r.um) && !chyba) continue;
      if (off) {
        const q = m.kdy?.p.find(q => q.k === 's');
        if (i) cedule(i, x, h, z, s, q ? SIGNALY[q.s || 0].hex : 0x8d9aa2, true);
        continue;
      }
      // vedlejší produkt nemá kam: ukáže se on, ne to, co se dělá
      if (r.us === 'plno' && r.um) {
        cedule(r.um, x, h, z, s, c, kl);
        continue;
      }
      if (i) cedule(i, x, h, z, s, c, kl);
      // chybějící surovina menší vedle
      if (r.us === 'ceka' && r.um) cedule(r.um, x + (i ? 0.5 : 0), h + (i ? 0.12 : 0), z - (i ? 0.5 : 0), i ? s * 0.66 : s, c || 0xe8502f, kl);
    }
    p.count = a;
    ic.count = b;
    this.sip.count = sn;
    this.sip.instanceMatrix.needsUpdate = true;
    this.cela.count = cn;
    this.cela.instanceMatrix.needsUpdate = true;
    p.instanceMatrix.needsUpdate = ic.instanceMatrix.needsUpdate = u.needsUpdate = true;
    if (p.instanceColor) p.instanceColor.needsUpdate = true;
  }
  /** Vozíky na cestě: jedou po dlaždicích, přes pás se zhoupnou. Vrací, co vezou, ať se to nakreslí s ostatními věcmi. */
  private jezdi(dt: number, vec: (i: string, x: number, y: number, z: number) => void) {
    const Y = this.y,
      L: [number, number, number, number][] = [],
      /** vozíky na volžských podvozcích */ V: typeof L = [];
    for (const m of Y.y.m) {
      if (m.k !== 'vozovna') continue;
      for (const v of Y.rt.get(m)?.vz || []) {
        if (!v.st || v.c.length < 1) continue;
        const i = Math.min(v.c.length - 1, Math.max(0, Math.floor(v.s))),
          n = v.c[Math.min(v.c.length - 1, i + 1)],
          a = v.c[i],
          f = Math.min(1, Math.max(0, v.s - i)),
          x = a[0] + (n[0] - a[0]) * f + 0.5,
          z = a[1] + (n[1] - a[1]) * f + 0.5,
          pd = v.st === 1 ? 1 : -1,
          dx = (n[0] - a[0]) * pd,
          dz = (n[1] - a[1]) * pd,
          cil = Y.belt(Math.floor(x), Math.floor(z)) ? 0.4 : 0,
          q = this.vy.get(v) ?? cil,
          y = q + (cil - q) * Math.min(1, dt * 9);
        this.vy.set(v, y);
        const smer = dx || dz ? Math.atan2(-dx, -dz) : ((v as any).u ?? 0);
        (v as any).u = smer;
        (m.pr?.pv ? V : L).push([x, y, z, smer]);
        const h = m.pr?.pv ? 0.72 : 0.62;
        if (v.n) vec(v.i, x, y + h, z);
        else if (v.zn) vec(v.zi, x, y + h, z);
      }
    }
    this.voziky = this.flotila(this.voziky, L, kresliVozik);
    this.velke = this.flotila(this.velke, V, kresliVozik3);
  }
  private velke: THREE.InstancedMesh | null = null;
  private flotila(m: THREE.InstancedMesh | null, L: [number, number, number, number][], f: (g: GB) => void) {
    if (!L.length) {
      if (m) m.visible = false;
      return m;
    }
    if (!m || m.instanceMatrix.count < L.length) {
      m?.removeFromParent();
      m?.dispose();
      const g = new GB(9);
      f(g);
      m = new THREE.InstancedMesh(g.build(), this.mat, Math.max(12, L.length * 2));
      m.frustumCulled = false;
      m.castShadow = true;
      this.root.add(m);
    }
    m.visible = true;
    m.count = L.length;
    L.forEach(([x, y, z, u], i) => m!.setMatrixAt(i, W3.compose(P3.set(x, y, z), QQ.setFromAxisAngle(UP, u), S1)));
    m.instanceMatrix.needsUpdate = true;
    return m;
  }
  /** Sonda z rampy vzlétne. */
  sonda(x: number, z: number, r = 0) {
    this.kr.start(x, z, r);
  }
  tick(dt: number, run: boolean) {
    const Y = this.y,
      e = this.e;
    if (this.ver !== Y.ver) this.build();
    if (this.sver !== Y.sver) this.sync();
    else if (this.relight) {
      this.relight = false;
      this.beam();
    }
    this.coneU.k.value = Math.min(1, this.e.lampK);
    if (this.diraM?.visible) (this.diraM.material as THREE.MeshBasicMaterial).opacity = 0.8 + 0.2 * Math.sin(performance.now() / 260);
    this.fx(dt);
    this.kr.tick(dt);
    if (run) {
      this.dist.value = (this.dist.value + dt * V) % 1000;
      this.ang += dt;
    }
    (this.grid.material as any).uniforms.tm.value = e.t;
    // věci na pásech
    const M = this.items.instanceMatrix.array as Float32Array,
      U = this.uvo.array as Float32Array,
      W = Y.E.w,
      rows = Math.ceil(ORDER.length / 9);
    let n = 0;
    const vec = (i: string, x: number, y: number, z: number) => {
      if (n >= VECI) return;
      const k = ORDER.indexOf(i),
        cl = i === 'uhli';
      M[n * 16 + 12] = x + 0.1;
      M[n * 16 + 13] = y;
      M[n * 16 + 14] = z + 0.1;
      U[n * 3] = k % 9;
      U[n * 3 + 1] = rows - 1 - Math.floor(k / 9) + (cl ? 0.235 : 0);
      U[n * 3 + 2] = cl ? 0.5 : 0.92;
      n++;
    };
    for (const b of Y.y.b) {
      if (!b.its.length || this.mask[(b.z * W + b.x) * 4] < 60) continue;
      const up = !!b.x2 && Y.at2.get(key(b.x, b.z)) === b,
        ln = Y.ln.get(b) || 1;
      for (const it of b.its) {
        const s = it[1] * ln;
        // pod zemí věci vidět nejsou
        if (b.u === 1 ? s > 0.72 : b.u === 2 && s < 0.28) continue;
        const [x, z] = onBelt(b, it[2], Math.min(1, s));
        vec(it[0], x, PY + 0.2 + lift(b, up, s), z);
      }
    }
    this.jezdi(dt, vec);
    this.cedulky();
    this.items.count = n;
    // na kartu jde jen to, co se kreslí
    this.items.instanceMatrix.clearUpdateRanges();
    this.uvo.clearUpdateRanges();
    if (n) {
      this.items.instanceMatrix.addUpdateRange(0, n * 16);
      this.uvo.addUpdateRange(0, n * 3);
      this.items.instanceMatrix.needsUpdate = true;
      this.uvo.needsUpdate = true;
    }
    // pohyblivé díly
    const by = new Map<string, Mach[]>();
    for (const m of Y.y.m) if (CASTI[m.k as StrojKind] && m.hp > 0) (by.get(m.k) || by.set(m.k, []).get(m.k)!).push(m);
    for (const [k, L] of by) {
      const c = CASTI[k as StrojKind]!,
        q = this.im('~' + k, () => cast(k as StrojKind), this.mat, L.length)!;
      L.forEach((m, i) => {
        const st = Y.rt.get(m)?.st,
          a = c.kyv
            ? Math.sin((st === 'jede' ? this.ang * c.sp * (1 + (m.lv || 0) * 0.35) : 0) * TAU + m.id) * c.kyv
            : c.sp
              ? st === 'jede'
                ? this.ang * c.sp * TAU * (1 + (m.lv || 0) * 0.35)
                : (m.id % 7) * 0.4
              : 0,
          B = this.base(m).clone(),
          T = new THREE.Matrix4();
        if (c.sp) T.compose(P3.set(c.x, c.y, c.z), QQ.setFromAxisAngle(AX[c.ax], a), S1);
        else {
          const w = this.aim.get(m.id) ?? (-m.r * Math.PI) / 2;
          T.compose(P3.set(c.x, c.y, c.z), QQ.setFromAxisAngle(UP, w + (m.r * Math.PI) / 2), S1);
        }
        q.setMatrixAt(i, B.multiply(T));
      });
      q.instanceMatrix.needsUpdate = true;
    }
    for (const k of this.ims.keys())
      if (k[0] === '~' && !by.has(k.slice(1))) {
        const m = this.ims.get(k)!;
        m.count = 0;
        m.visible = false;
      }
    // záblesk při zásahu
    for (const [id, t] of this.hit) {
      const q = this.idx.get(id),
        l = t - dt;
      if (q) {
        const k = Math.max(0, l / 0.18);
        q[0].setColorAt(q[1], CC.setRGB(lerp(q[2], 2.4, k), lerp(q[2], 0.5, k), lerp(q[2], 0.35, k)));
        q[0].instanceColor!.needsUpdate = true;
      }
      if (l <= 0) this.hit.delete(id);
      else this.hit.set(id, l);
    }
    // kouř a pára
    this.pt -= dt;
    this.ohne();
    if (this.pt <= 0) {
      this.pt = 0.24;
      for (const m of Y.y.m) {
        // vraky čoudí v zivot.ts, tady jen to, co jede
        const o = KOUR[m.k as StrojKind];
        if (!o || m.hp <= 0 || Y.rt.get(m)?.st !== 'jede' || this.puffs.length > 290 || Math.random() < (m.dor ? 0 : 0.35)) continue;
        const [cx, cz] = Y.mid(m),
          a = (-m.r * Math.PI) / 2,
          [ox, oy, oz] = o;
        this.puffs.push({
          x: cx + ox * Math.cos(a) + oz * Math.sin(a),
          y: oy,
          z: cz - ox * Math.sin(a) + oz * Math.cos(a),
          t: 0,
          d: 2.6 + Math.random() * 1.6,
          s: m.dor ? 0.85 : 0.5,
          v: 0.75 + Math.random() * 0.4,
          k: ['tavic', 'palirna', 'konzervarna', 'turbo', 'cajovna'].includes(m.k) ? 1 : (CERNY[m.k] ?? 0.22) * (m.dor ? 0.4 : 1)
        });
      }
    }
    const A = this.smoke.geometry.getAttribute('position').array as Float32Array,
      B = this.smoke.geometry.getAttribute('a').array as Float32Array;
    let c = 0;
    const wd = 0.35 + e.wind * 2;
    this.puffs = this.puffs.filter(p => (p.t += dt) < p.d);
    for (const p of this.puffs) {
      const t = p.t / p.d;
      p.x += dt * wd * (0.4 + t);
      p.z += dt * wd * 0.3 * (0.4 + t);
      p.y += dt * p.v * (1.1 - t * 0.6);
      A[c * 3] = p.x;
      A[c * 3 + 1] = p.y;
      A[c * 3 + 2] = p.z;
      B[c * 3] = Math.min(1, t * 6) * (1 - t) ** 1.4 * 0.5;
      B[c * 3 + 1] = p.s + t * 1.9;
      B[c * 3 + 2] = p.k;
      c++;
    }
    const sg = this.smoke.geometry;
    sg.setDrawRange(0, c);
    sg.getAttribute('position').needsUpdate = true;
    sg.getAttribute('a').needsUpdate = true;
    const u = (this.smoke.material as THREE.ShaderMaterial).uniforms;
    u.pp.value = e.ppm * e.dpr;
    u.me.value.copy(this.hrac);
    u.col.value.setHex(e.mood.haze).multiplyScalar(1.05);
  }
  dispose() {
    this.root.removeFromParent();
    for (const m of this.ims.values()) m.dispose();
    this.beltM?.geometry.dispose();
    this.wireM?.geometry.dispose();
    this.trubM?.geometry.dispose();
    this.voziky?.dispose();
    this.velke?.dispose();
    this.kr.dispose();
    this.ced.p.dispose();
    this.ced.i.dispose();
    this.sip.dispose();
    this.cela.dispose();
    this.items.dispose();
    this.gtex.dispose();
    pust('dvur', this.root);
  }
}
/** Fotoaparát: obrázky do oken se fotí ze skutečných modelů. R = polovina výšky záběru v metrech, hh = výška středu. */
export function fotak(e: Engine, W: number, H = W) {
  const r = e.r,
    sc = new THREE.Scene(),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 160),
    t = new THREE.WebGLRenderTarget(W, H, { samples: 4 }),
    mat = wmat({ grunge: 0.8 }),
    D = new THREE.Vector3(1, 0.92, 1).normalize();
  mat.side = THREE.DoubleSide;
  const s = new THREE.DirectionalLight(0xffdcb0, 3.6);
  s.position.set(-3, 7, 5);
  sc.add(s, new THREE.HemisphereLight(0xa8b6bc, 0x4c4032, 2.6));
  const buf = new Uint8Array(W * H * 4),
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d')!,
    old = r.getRenderTarget(),
    cc = r.getClearColor(new THREE.Color()),
    ca = r.getClearAlpha(),
    sh = r.shadowMap.enabled;
  r.shadowMap.enabled = false;
  r.setClearColor(0, 0);
  return {
    mat,
    foto(g: THREE.Object3D, R: number, hh: number, dx = 0): string {
      sc.add(g);
      cam.bottom = -R;
      cam.top = R;
      cam.left = (-R * W) / H;
      cam.right = (R * W) / H;
      cam.position.set(dx, hh, -dx).addScaledVector(D, 60);
      cam.lookAt(dx, hh, -dx);
      cam.updateProjectionMatrix();
      r.setRenderTarget(t);
      r.clear();
      r.render(sc, cam);
      r.readRenderTargetPixels(t, 0, 0, W, H, buf);
      const I = x.createImageData(W, H);
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          const a = ((H - 1 - j) * W + i) * 4,
            b = (j * W + i) * 4,
            al = buf[a + 3];
          for (let q = 0; q < 3; q++) I.data[b + q] = al ? 255 * Math.pow(Math.min(1, (buf[a + q] / 255) * 1.15), 1 / 2.05) : 0;
          I.data[b + 3] = al;
        }
      x.putImageData(I, 0, 0);
      sc.remove(g);
      return cv.toDataURL('image/webp', 0.9);
    },
    konec() {
      r.setRenderTarget(old);
      r.setClearColor(cc, ca);
      r.shadowMap.enabled = sh;
      t.dispose();
    }
  };
}
/** Obrázky strojů do nabídky. */
let pics: Record<string, string> | null = null;
export function thumbs(e: Engine): Record<string, string> {
  if (pics) return pics;
  pics = {};
  const F = fotak(e, 176),
    mat = F.mat,
    foto = (k: string, g: THREE.Object3D, R: number, hh: number) => void (pics![k] = F.foto(g, R, hh));
  for (const k of Object.keys(STROJE) as StrojKind[]) {
    const g = new THREE.Group(),
      c = CASTI[k],
      d = STROJE[k];
    g.add(new THREE.Mesh(geo(k, true), mat));
    if (c) {
      const q = new THREE.Mesh(cast(k), mat);
      q.position.set(c.x, c.y, c.z);
      g.add(q);
    }
    if (k === 'rampa') g.add(new THREE.Mesh(vyrobSondu(), mat));
    foto(k, g, Math.max(d.w, d.d) * 0.62 + d.h * 0.32, d.h / 2);
  }
  // pásy, podchod a potrubí nejsou stroje, vyfotí se jejich kousek
  const kus = (k: string, f: (g: GB) => void, R: number, hh: number) => {
      const g = new GB(5);
      f(g);
      const m = g.build();
      foto(k, new THREE.Mesh(m, mat), R, hh);
      m.dispose();
    },
    pas = (lv: number) => (g: GB) => {
      g.at(0, 0.2, 0, q => q.box(0.8, 0.1, 2.5, '#38352d'));
      for (const s of [-1, 1]) {
        g.at(s * 0.47, 0.06, 0, q => q.box(0.14, 0.34, 2.5, BOK[lv][0]));
        for (const z of [-0.95, 0.95]) g.at(s * 0.47, 0, z, q => q.box(0.12, 0.08, 0.14, '#4d4433'));
      }
      for (const z of [-0.8, 0, 0.8])
        for (const s of [-1, 1]) g.at(s * 0.13, 0.3, z, q => q.box(0.42, 0.03, 0.15, '#e6c078', { ao: 0 }), (s * -Math.PI) / 4);
    };
  kus('pas', pas(0), 1.15, 0.2);
  kus('pas2', pas(1), 1.15, 0.2);
  kus('pas3', pas(2), 1.15, 0.2);
  kus(
    'podchod',
    g => {
      g.at(0, 0, 0.85, q => kresliHlavici(q, 0));
      g.at(0, 0, -0.85, q => kresliHlavici(q, 0), Math.PI);
    },
    1.45,
    0.35
  );
  kus(
    'potrubi',
    g => {
      g.at(-0.5, 0, 0.5, q => kresliTrubku(q, [1, 1, 0, 0]));
      g.at(0.5, 0, 0.5, q => kresliTrubku(q, [1, 0, 1, 1]));
      g.at(-0.5, 0, -0.5, q => kresliTrubku(q, [0, 0, 2, 0]));
      g.at(0.5, 0, -0.5, q => kresliTrubku(q, [0, 0, 2, 0]));
    },
    1.2,
    0.25
  );
  F.konec();
  return pics;
}

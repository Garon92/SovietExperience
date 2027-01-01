// Město jako obraz: sloučené modely domů, rekvizit a země + rozsvícená okna + mlha neznáma.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat, WMat, WU } from '../render/materials';
import type { Engine } from '../render/engine';
import { makeEstate, Estate, Prop } from './estate';
import { Bld, Win } from './panelak';
import { type OknoZ, zada } from './zady';
import { skorapka } from './domy3d';
import { obzor, vodniPlochy } from './obzor';
import { solnaKura } from './solna';
import { nastavSezonu, sezona, SEZ } from './sezona';
import { addProp, PROPS } from './props';
import { makeGround } from './ground';
import { pust, pustMat } from '../render/uklid';
import { kratery } from './kratery';
import { Stopy } from '../render/stopy';
import { pokojMat, pokoje, Pokoj } from '../render/okna';
import { Kour, Komin, PARA, VAGON } from '../render/kour';
import { JDOU, Rucicky } from './hodiny';
import { HYBE_SE, Hybe } from './hybe';
import { TOCI } from './props-kraje';
import { HRAJE } from './props-street';
import { rng, hash, clamp } from '../core/rng';
export interface Shell {
  b: Bld;
  mesh: THREE.Mesh;
  mat: WMat;
  cap: THREE.Mesh;
  wins: Win[];
  /** odvrácené strany pro pohled z očí; null = tenhle dům je z geometrie celý */ zad?: Zadek | null;
}
/** Zadní stěny domu, dům bez náhradních holých ploch a ty plochy zvlášť: z očí už jen vrhají stín. */
interface Zadek {
  mesh: THREE.Mesh;
  stin: THREE.Mesh;
  cely: THREE.BufferGeometry;
  bez: THREE.BufferGeometry;
  wins: OknoZ[];
}
const BLACK = WU.uTrail.value;
/** Kam okno kouká: jih, východ, sever, západ. */
const SMER_OKNA = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0]
];
/** Jak hluboko pod podlahou leží tma, když je z očí vidět do schodiště. */
const POD_SCHODY = 2.68;
/** Plocha, která není vidět, a přesto stíní. */
const JEN_STIN = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
/** Světlo z okna na sněhu: rozpité tabulky s křížem uprostřed. */
const paneTex = (() => {
  let t: THREE.Texture;
  return () => {
    if (t) return t;
    const n = 128,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d')!;
    x.filter = 'blur(5px)';
    for (const [a, b, w, h, k] of [
      [20, 14, 26, 34, 0.62],
      [50, 14, 26, 34, 0.7],
      [80, 14, 26, 34, 0.62],
      [20, 54, 26, 54, 1],
      [50, 54, 26, 54, 1],
      [80, 54, 26, 54, 1]
    ]) {
      x.fillStyle = `rgba(255,255,255,${k})`;
      x.fillRect(a, b, w, h);
    }
    x.filter = 'none';
    x.globalCompositeOperation = 'destination-in';
    const g = x.createLinearGradient(0, 0, 0, n);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.55, 'rgba(0,0,0,.72)');
    g.addColorStop(1, 'rgba(0,0,0,.10)');
    x.fillStyle = g;
    x.fillRect(0, 0, n, n);
    return (t = new THREE.CanvasTexture(c));
  };
})();
const glowTex = (() => {
  let t: THREE.Texture;
  return () => {
    if (t) return t;
    const n = 128,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d')!,
      g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.42)');
    g.addColorStop(0.6, 'rgba(255,255,255,.1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, n, n);
    return (t = new THREE.CanvasTexture(c));
  };
})();
/** Hotový tvar domu nebo čtverce věcí a to, co se s ním počítá. */
interface Tvar {
  g: THREE.BufferGeometry;
  koure: GB['koure'];
  wins: Win[];
  /** totéž zezadu, postavené až pro pohled z očí */ zad?: {
    g: THREE.BufferGeometry;
    bez: THREE.BufferGeometry;
    stin: THREE.BufferGeometry;
    wins: OknoZ[];
  } | null;
}
/** Tvary naposledy postaveného místa. Když se staví znovu (spravil se dům, přišlo jaro o ulici dál), co zůstalo stejné, se znovu
 *  nemodeluje: přestavba před očima hráče pak nezadrhne. */
let pamet = new Map<string, Tvar>();
export class CityView {
  root = new THREE.Group();
  private stare = pamet;
  private tvary = (pamet = new Map<string, Tvar>());
  private tvar(klic: string, udelej: () => Tvar): Tvar {
    const k = klic + JSON.stringify(SEZ),
      t = this.tvary.get(k) || this.stare.get(k) || udelej();
    this.tvary.set(k, t);
    return t;
  }
  private zapomen(t: THREE.BufferGeometry) {
    t.dispose();
    for (const [k, o] of this.tvary)
      if (o.g === t) {
        for (const q of o.zad ? [o.zad.g, o.zad.bez, o.zad.stin] : []) q.dispose();
        this.tvary.delete(k);
      }
  }
  shells: Shell[] = [];
  ground: THREE.Mesh;
  lit = new Map<string, number>();
  private litG = new Map<number, THREE.Group>();
  private litRoot = new THREE.Group();
  /** záře oken; s každým rozsvícením se dělá znovu */ private zareM = new Map<string, THREE.Material>();
  private cutId: number | null = null;
  private glowM: { m: any; a: number }[] = [];
  litMat = wmat({ grunge: 0.2, emiBoost: 1.25, occl: true });
  roomMat = pokojMat();
  trail: Stopy;
  /** Kouř z komínů. */ kour: Kour;
  mats: WMat[] = [];
  mask: Uint8Array;
  maskTex: THREE.DataTexture;
  private want: Uint8Array;
  constructor(
    public e: Engine,
    public s: Estate
  ) {
    WU.uSnow.value = 0.4 + 0.27 * s.biome.snow;
    if (s.kraj) nastavSezonu(sezona(s.kraj, s.obd ?? 0));
    this.roomMat.uniforms.uMraz.value = s.biome.snow > 0.3 ? 1 : 0.12;
    for (const b of s.blds) this.dum(b);
    const cg = new GB(5);
    for (const [x, z, l, d] of s.curbs) cg.at(x, 0, z, g => g.box(d ? 0.22 : l, 0.13, d ? l : 0.22, '#6d6b62', { j: 0.14 }));
    const pm = (this.pm = wmat({ snow: s.biome.snow * 0.8, mask: true, occl: true, stav: true, double: true }));
    this.mats.push(pm);
    {
      const m = new THREE.Mesh(cg.build(), pm);
      m.castShadow = m.receiveShadow = true;
      this.root.add(m);
    }
    for (const k of new Set(s.props.map(p => this.chk(p)))) this.chunk(k);
    // opravený mlýn mele od prvního pohledu
    for (const p of s.props) if (p.txt === TOCI) this.rozhybej(p);
    const povrch = s.splat.tex();
    if (s.gen === 2) this.root.add((this.okoli = obzor(s, e.q, povrch)));
    else this.les();
    this.kour = new Kour(e, [...this.kominy, ...this.roury()]);
    this.root.add(this.kour.mesh);
    this.ground = makeGround(s.splat, s.biome, s.gen === 2 ? vodniPlochy(s) : [], s.led, s.kratery, povrch, s.led ? vodniPlochy(s, s.kanal) : []);
    this.root.add(this.ground, this.litRoot);
    const sul = solnaKura(s);
    if (sul) {
      const m = new THREE.Mesh(sul.build(), wmat({ mask: true, snow: SEZ.snih * 0.5, grunge: 0.5, double: true, key: 'sul' }));
      m.receiveShadow = true;
      this.root.add(m);
    }
    const kr = kratery(s);
    if (kr) {
      const m = new THREE.Mesh(kr.build(), pm);
      m.castShadow = m.receiveShadow = true;
      this.root.add(m);
    }
    e.scene.add(this.root);
    this.mask = new Uint8Array(s.w * s.h * 4);
    this.want = new Uint8Array(s.w * s.h);
    this.maskTex = new THREE.DataTexture(this.mask, s.w, s.h);
    this.maskTex.magFilter = this.maskTex.minFilter = THREE.LinearFilter;
    this.maska();
    // město s novými čtvrtěmi je dlouhé: textura stop se do karty musí vejít
    this.trail = new Stopy(s.w, s.h, Math.min([6, 12, 24][e.q], 8000 / Math.max(s.w, s.h)));
    this.trail.clear(e.r);
    WU.uTrail.value = this.trail.rt.texture;
    e.trail = this.trail;
    this.old();
    this.stare = new Map();
  }
  private kominy: Komin[] = [];
  /** Panelák bez komína: kouří se z plechové roury, kterou vedle vchodu přidělali ti, kdo spravili topení. */
  private roury(): Komin[] {
    const P = this.s.props.filter(p => !p.off);
    return [
      ...P.filter(p => p.kour).map(p => ({ x: p.x, y: PROPS[p.k].h - 0.1, z: p.z, dum: p.kour![0], sec: p.kour![1], k: 0.8, stale: true })),
      // vagon, ve kterém se bydlí, má v kamínkách oheň
      ...P.filter(p => p.on && /^byd[1-9]/.test(p.txt || '')).map(p => ({
        x: p.x - Math.cos(p.ry) * 6.1,
        y: 4.3,
        z: p.z + Math.sin(p.ry) * 6.1,
        dum: VAGON,
        sec: 0,
        k: 0.7,
        stale: true
      })),
      // nad novou elektrárnou stojí bílý mrak, dokud jde proud
      ...P.filter(p => p.on && p.txt === 'cele' && /^chladici_vez/.test(p.k)).map(p => ({
        x: p.x,
        y: PROPS[p.k].h - 0.8,
        z: p.z,
        dum: PARA,
        sec: 0,
        k: PROPS[p.k].w * 0.32,
        stale: true
      }))
    ];
  }
  /** Postaví skořápku domu a zapíše, odkud se z něj kouří. */
  private dum(b: Bld) {
    // z domu, kterému se teprve kopou základy, ještě není co vidět
    if (b.floors < 1) return;
    const s = this.s,
      zima = s.biome.snow > 0.5,
      { g, koure, wins } = this.tvar('dum' + zima + JSON.stringify(b), () => {
        const { g, wins } = skorapka(b, zima);
        return { g: g.build(), koure: g.koure, wins };
      }),
      mat = wmat({ snow: s.biome.snow * 0.95, mask: true, occl: true, double: false }),
      m = new THREE.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    m.position.set(b.x, 0, b.dir ? b.z + b.L : b.z);
    if (b.dir) m.rotation.y = Math.PI / 2;
    m.updateMatrixWorld();
    for (const [kx, ky, kz, k, stale] of koure) {
      const p = new THREE.Vector3(kx, ky, kz).applyMatrix4(m.matrixWorld);
      this.kominy.push({ x: p.x, y: p.y, z: p.z, dum: b.id, sec: clamp(Math.floor(kx / b.secW), 0, b.tpl.length - 1), k, stale });
    }
    const w = b.dir ? b.D : b.L,
      h = b.dir ? b.L : b.D,
      cap = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.1, h - 0.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050608 }));
    cap.position.set(b.x + w / 2, 0, b.z + h / 2);
    cap.visible = false;
    this.root.add(m, cap);
    this.shells.push({ b, mesh: m, mat, cap, wins });
    this.mats.push(mat);
  }
  /** Domy, které od minula vypadají jinak (hráč je opravil, někdo se nastěhoval), se postaví znovu. Okna a kouř potom rozsvítí `lit()`. */
  prestav(L: Bld[]) {
    for (const b of L) {
      const i = this.shells.findIndex(q => q.b === b);
      if (i < 0) continue;
      const [q] = this.shells.splice(i, 1);
      if (q.zad) {
        q.mesh.geometry = q.zad.cely;
        q.zad.mesh.removeFromParent();
        q.zad.stin.removeFromParent();
      }
      for (const o of [q.mesh, q.cap]) {
        o.removeFromParent();
        this.zapomen(o.geometry);
      }
      q.mat.dispose();
      (q.cap.material as THREE.Material).dispose();
      this.mats.splice(this.mats.indexOf(q.mat), 1);
      this.kominy = this.kominy.filter(k => k.dum !== b.id);
      this.dum(b);
    }
    this.kour.mesh.removeFromParent();
    this.kour.mesh.geometry.dispose();
    (this.kour.mesh.material as THREE.Material).dispose();
    this.kour = new Kour(this.e, [...this.kominy, ...this.roury()]);
    this.root.add(this.kour.mesh);
  }
  /** Les kolem města první generace. */
  private les() {
    const s = this.s,
      sg = new GB(3),
      sr = rng(s.seed ^ 5);
    if (s.biome.snow > 0) {
      sg.cyl(0.09, 0.16, 1.6, '#3a2c20', { seg: 5 });
      for (let i = 0; i < 6; i++)
        sg.at(
          0,
          1 + i * 1.25,
          0,
          g =>
            g.lathe(
              [
                [1.75 - i * 0.27, 0],
                [0.12, 2]
              ],
              i % 2 ? '#27332a' : '#2c3a2e',
              { seg: 7, j: 0.14, ao: 0.5 },
              false
            ),
          i * 1.3
        );
    } else {
      sg.cyl(0.1, 0.2, 3, '#4a3826', { seg: 5 });
      for (let i = 0; i < 4; i++) sg.at(sr.f(-0.7, 0.7), 2.4 + i * 0.6, sr.f(-0.7, 0.7), g => g.sph(1.1, '#59603c', { seg: 6, j: 0.15 }));
    }
    const N = 620,
      im = new THREE.InstancedMesh(sg.build(), wmat({ snow: s.biome.snow * 0.7, okraj: true, double: true }), N),
      M = new THREE.Matrix4(),
      QQ = new THREE.Quaternion(),
      V = new THREE.Vector3(),
      SC = new THREE.Vector3(),
      UP = new THREE.Vector3(0, 1, 0);
    let k = 0;
    while (k < N) {
      const x = sr.f(-46, s.w + 40),
        z = sr.f(-52, s.h + 34),
        o = Math.max(-x, x - s.w, -z, z - s.h);
      if (o < 1.5 || sr.ch(o / 80)) continue;
      const rd = (x > 88 && x < 102) || (z > 62 && z < 76) || (z > 130 && z < 145);
      if (rd) continue;
      QQ.setFromAxisAngle(UP, sr.f(0, 6));
      const q = sr.f(0.75, 1.5);
      im.setMatrixAt(k++, M.compose(V.set(x, 0, z), QQ, SC.set(q, q * sr.f(0.85, 1.25), q)));
    }
    im.castShadow = im.receiveShadow = true;
    im.computeBoundingSphere();
    this.root.add(im);
  }
  /** Staré stopy: někdo tudy šel před tebou. */
  private old() {
    const s = this.s,
      r = rng(s.seed ^ 0x570b),
      E = s.entries;
    // kudy se chodí každý den, tam je sníh udusaný
    if (s.biome.snow >= 0.4)
      for (const L of s.cesty || [])
        for (let i = 1; i < L.length; i++)
          for (const o of [-0.28, 0.28]) this.trail.rut(L[i - 1][0] + o, L[i - 1][1] - o, L[i][0] + o, L[i][1] - o, 0.95, 1);
    if (s.biome.snow < 0.4 || E.length < 2) return;
    for (const [x0, z0, x1, z1] of s.roads) {
      const v = x1 - x0 < z1 - z0;
      for (const q of [0.27, 0.73]) {
        const c = (v ? x0 : z0) + (v ? x1 - x0 : z1 - z0) * q;
        for (const o of [-0.86, 0.86]) v ? this.trail.rut(c + o, z0, c + o, z1, 0.85) : this.trail.rut(x0, c + o, x1, c + o, 0.85);
      }
    }
    for (let i = 0; i < 9; i++) {
      const a = r.pick(E).out,
        b = r.pick(E).out;
      if (a === b || Math.hypot(a[0] - b[0], a[1] - b[1]) > 90) continue;
      const p = s.lvl.path(a, [b]);
      if (!p) continue;
      const id = {},
        k = r.f(0.92, 1.08),
        dog = i > 6;
      let q = 0;
      for (const [x, z] of p) {
        this.trail.walk(id, x + 0.5 + Math.sin(q * 0.7 + i) * 0.22, z + 0.5 + Math.cos(q * 0.5 + i) * 0.22, dog ? 'zvire' : 'clovek', k);
        q++;
      }
    }
  }
  pm!: WMat;
  private chunks = new Map<string, THREE.Mesh>();
  private chk = (p: { x: number; z: number }) => Math.floor(p.x / 38) + ',' + Math.floor(p.z / 38);
  /** Rekvizity jednoho čtverce 38×38 m v jednom kusu; po úklidu se staví znovu jen on. */
  chunk(k: string) {
    const o = this.chunks.get(k);
    if (o) {
      o.removeFromParent();
      this.zapomen(o.geometry);
      this.chunks.delete(k);
    }
    const L = this.s.props.filter(p => !p.off && this.chk(p) === k);
    if (!L.length) return;
    const { g } = this.tvar(L.map(p => [p.k, p.x, p.z, p.ry, p.s, p.seed, p.on, p.broken, p.txt, p.skl].join()).join(';'), () => {
        const g = new GB(L[0].seed);
        for (const p of L) {
          g.r = rng(p.seed);
          g.at(
            p.x,
            0,
            p.z,
            g => {
              if (p.s) g.s(p.s);
              addProp(g, p.k, p.seed, { on: p.on, broken: p.broken, txt: p.txt, skl: p.skl, ...(p.osa && { bezKoleji: true }) });
            },
            p.ry
          );
        }
        return { g: g.build(), koure: [], wins: [] };
      }),
      m = new THREE.Mesh(g, this.pm);
    m.castShadow = m.receiveShadow = true;
    this.root.add(m);
    this.chunks.set(k, m);
  }
  /** Hodiny, které někdo natáhl. */
  private hodiny = new Map<Prop, Rucicky>();
  /** Podle zápisu u hodin přidá nebo sundá živé ručičky a nastaví na nich čas. */
  jdouHodiny(L: Prop[], t: number) {
    for (const p of L) {
      let h = this.hodiny.get(p);
      if ((p.txt === JDOU && !p.off) !== !!h) {
        h?.dispose();
        this.hodiny.delete(p);
        if (!h) this.hodiny.set(p, (h = new Rucicky(p, this.pm)));
        else h = undefined;
        if (h) this.root.add(h.root);
        this.rechunk(p);
      }
      h?.cas(t);
    }
    for (const [p, h] of this.hodiny)
      if (!L.includes(p)) {
        h.dispose();
        this.hodiny.delete(p);
      }
  }
  /** Houpačky a kolotoče, na které už někdo sáhl. */
  private hraji = new Map<Prop, Hybe>();
  rozhybej(p: Prop): Hybe | null {
    if (!HYBE_SE.has(p.k as string) || p.off) return null;
    let h = this.hraji.get(p);
    if (!h) {
      if (p.txt !== TOCI) p.txt = HRAJE;
      this.hraji.set(p, (h = new Hybe(p, this.pm)));
      this.root.add(h.root);
      this.rechunk(p);
    }
    return h;
  }
  /** Přestaví kusy města, na kterých tyhle věci stojí; každý jen jednou. */
  prekresli(L: { x: number; z: number }[]) {
    for (const k of new Set(L.map(p => this.chk(p)))) if (this.chunks.has(k)) this.chunk(k);
  }
  rechunk(p: { x: number; z: number }) {
    this.chunk(this.chk(p));
  }
  /** Stromy, které zrovna padají. */
  private pady: { o: THREE.Mesh; t: number; p: Prop; f?: () => void }[] = [];
  /** Poražený strom padá od toho, kdo ho kácel, a na zemi se propadne do sněhu nebo do trávy. */
  skacej(p: Prop, odX: number, odZ: number, dopad?: (x: number, z: number) => void) {
    const g = new GB(p.seed),
      a = Math.hypot(p.x - odX, p.z - odZ) > 0.3 ? Math.atan2(p.x - odX, p.z - odZ) : p.ry;
    g.r = rng(p.seed);
    g.at(
      0,
      0,
      0,
      g => {
        if (p.s) g.s(p.s);
        addProp(g, p.k, p.seed, { on: p.on, broken: p.broken });
      },
      p.ry - a
    );
    const o = new THREE.Mesh(g.build(), this.pm);
    o.castShadow = o.receiveShadow = true;
    o.position.set(p.x, 0, p.z);
    o.rotation.set(0, a, 0, 'YXZ');
    this.root.add(o);
    this.pady.push({ o, t: 0, p, f: dopad && (() => dopad(Math.sin(a), Math.cos(a))) });
  }
  /** Strom zase stojí (krok zpět): jeho pád se zruší. */
  nepadej(p: Prop) {
    for (const q of this.pady)
      if (q.p === p) {
        q.t = 9;
        q.o.removeFromParent();
        q.o.geometry.dispose();
      }
    this.pady = this.pady.filter(q => q.p !== p);
  }
  private padej(dt: number) {
    for (const q of this.pady) {
      const pred = q.t;
      q.t += dt;
      const k = Math.min(1, q.t / 1.1);
      // chvíli se naklání, pak to jde rychle; po dopadu se ještě pohoupne
      q.o.rotation.x =
        k < 1 ? Math.PI * 0.485 * k ** 3.2 : Math.PI * (0.485 - 0.018 * Math.exp(-(q.t - 1.1) * 7) * Math.abs(Math.sin((q.t - 1.1) * 13)));
      if (pred < 1.1 && q.t >= 1.1) q.f?.();
      q.o.position.y = -Math.max(0, q.t - 2) * 1.5;
      if (q.t > 3.4) {
        q.o.removeFromParent();
        q.o.geometry.dispose();
      }
    }
    this.pady = this.pady.filter(q => q.t <= 3.4);
  }
  private maOkno?: Set<string>;
  /** Byty, které mají na fasádě okno: jen v těch se dá z ulice rozsvítit. */
  okna(): Set<string> {
    return (this.maOkno ||= new Set(this.shells.flatMap(q => q.wins.map(w => [w.b, w.sec, w.floor, w.flat].join('/')))));
  }
  private maPokoje?: Map<string, string[]>;
  /** Které místnosti bytu mají okno na fasádě, v pořadí, jak jdou za sebou. */
  pokoje(k: string): string[] {
    if (!this.maPokoje) {
      const M = (this.maPokoje = new Map<string, string[]>());
      for (const q of this.shells)
        for (const w of q.wins) {
          const b = [w.b, w.sec, w.floor, w.flat].join('/'),
            L = M.get(b) || [];
          if (!L.includes(w.ch)) M.set(b, [...L, w.ch]);
        }
    }
    return this.maPokoje.get(k) || [];
  }
  /** Druhé pokoje v obydlených bytech: 0 = nikdo tam nespí a je tma, jinak barva lampy. Drží se, i když se okna rozsvěcují postupně. */
  druhe = new Map<string, number>();
  /** Rozsvítí okna; klíč = b/sec/floor/flat/ch, hodnota = barva. */
  /** `lide` = okna, ve kterých někdo stojí: záře před nimi je slabší, ať je proti světlu vidět. */
  setLit(l: Map<string, number>, lide?: Set<string> | null) {
    this.lit = l;
    for (const x of [...this.litG.values(), ...this.litZ.values()]) {
      x.removeFromParent();
      for (const o of x.children as THREE.Mesh[]) if (!(o as any).isSprite) o.geometry.dispose();
    }
    this.litG.clear();
    this.litZ.clear();
    pustMat('okna', this.zareM.values());
    this.glowM = [];
    const spr = (c: number, a: number) =>
      new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false });
    const mats = (this.zareM = new Map<string, any>()),
      sm = (c: number, a: number) => {
        const k = c + '|' + a;
        let m = mats.get(k);
        if (!m) {
          mats.set(k, (m = spr(c, a)));
          this.glowM.push({ m, a });
        }
        return m;
      };
    const pm = (c: number, a: number) => {
      const k = 'p' + c + '|' + a;
      let m = mats.get(k) as any;
      if (!m)
        mats.set(
          k,
          (m = new THREE.MeshBasicMaterial({
            map: paneTex(),
            color: c,
            transparent: true,
            opacity: a,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          }))
        );
      if (!this.glowM.some(q => q.m === m)) this.glowM.push({ m, a });
      return m;
    };
    this.rozsvit = (wins: OknoZ[]) => {
      const g = new GB(9),
        G = new THREE.Group(),
        R: Pokoj[] = [];
      let any = 0;
      for (const w of wins) {
        const byt = l.get([w.b, w.sec, w.floor, w.flat].join('/')),
          c = l.get(key(w)) ?? (byt == null ? byt : (this.druhe.get(key(w)) ?? byt));
        if (!c) continue;
        any++;
        const col = '#' + c.toString(16).padStart(6, '0'),
          warm = c >> 16 > (c & 255);
        g.push().t(w.x, w.y, w.z);
        if (w.n) g.ry((w.n * Math.PI) / 2);
        const a = w.w / 2 - 0.05,
          h = w.h / 2 - 0.05,
          z = -0.1;
        R.push({ x: w.x, y: w.y, z: w.z, n: w.n, w: w.w, h: w.h, color: warm ? c : 0x6fa6ea, warm, seed: hash(key(w)) % 9973 });
        const d = '#1c140c';
        for (const x of [-a, 0, a])
          g.quad([x - 0.035, -h, z + 0.02], [x + 0.035, -h, z + 0.02], [x + 0.035, h, z + 0.02], [x - 0.035, h, z + 0.02], d);
        g.quad([-a, h * 0.42, z + 0.02], [a * 0.02, h * 0.42, z + 0.02], [a * 0.02, h * 0.42 + 0.06, z + 0.02], [-a, h * 0.42 + 0.06, z + 0.02], d);
        g.pop();
        const s = new THREE.Sprite(sm(c, lide?.has(key(w)) ? 0.07 : warm ? 0.3 : 0.15));
        s.scale.set(warm ? 7.5 : 5, warm ? 6.5 : 4.4, 1);
        const [nx, nz] = SMER_OKNA[w.n];
        s.position.set(w.x + nx * 0.8, w.y, w.z + nz * 0.8);
        G.add(s);
        if (w.floor > (warm ? 2 : 0)) continue;
        const fk = 1 - w.floor * 0.28,
          pw = w.w * 1.9 + w.floor * 0.9,
          pl = 4.6 + w.floor * 1.6,
          m = new THREE.Mesh(new THREE.PlaneGeometry(pw, pl).rotateX(-Math.PI / 2), pm(c, +(fk * (warm ? 0.5 : 0.16)).toFixed(2)));
        const dd = 0.9 + w.floor * 1.9;
        m.position.set(w.x + nx * (dd + pl * 0.5), 0.07, w.z + nz * (dd + pl * 0.5));
        m.rotation.y = (w.n * Math.PI) / 2;
        G.add(m);
      }
      if (!any) return null;
      G.children.unshift(new THREE.Mesh(g.build(), this.litMat), new THREE.Mesh(pokoje(R), this.roomMat));
      G.children[0].parent = G.children[1].parent = G;
      this.litRoot.add(G);
      return G;
    };
    for (const sh of this.shells) {
      const G = this.rozsvit(sh.wins),
        Z = sh.zad && this.rozsvit(sh.zad.wins);
      if (G) this.litG.set(sh.b.id, G);
      if (Z) this.litZ.set(sh.b.id, Z);
    }
    this.cut(this.cutId, this.cutY);
  }
  private rozsvit: (wins: OknoZ[]) => THREE.Group | null = () => null;
  /** světla v oknech na odvrácených stranách */ private litZ = new Map<number, THREE.Group>();
  private zOci = false;
  /** Kdo se dívá vlastníma očima, obejde dům dokola: odvrácené strany se dostaví od nejbližších, každý snímek kousek (`cas` ms). */
  vlastniOci(on: boolean, x = 0, z = 0, cas = 4) {
    if (!on) {
      if (this.zOci) this.zezadu(false);
      return;
    }
    if (!this.zOci) this.zezadu(true);
    const zbyva = this.shells.filter(s => s.zad === undefined);
    if (!zbyva.length) return;
    const dal = (s: Shell) => Math.hypot(s.b.x + (s.b.dir ? s.b.D : s.b.L) / 2 - x, s.b.z + (s.b.dir ? s.b.L : s.b.D) / 2 - z),
      t0 = performance.now();
    for (const s of zbyva.sort((a, b) => dal(a) - dal(b))) {
      this.dostav(s);
      if (performance.now() - t0 > cas) break;
    }
  }
  private okoli?: THREE.Group;
  private okoliZ?: THREE.Group;
  private zezadu(on: boolean) {
    this.zOci = on;
    if (on && !this.okoliZ && this.okoli?.userData.zada) this.root.add((this.okoliZ = this.okoli.userData.zada() as THREE.Group));
    if (this.okoliZ) this.okoliZ.visible = on;
    for (const s of this.shells) if (s.zad) this.strana(s, on);
    this.cut(this.cutId, this.cutY);
  }
  private strana(s: Shell, on: boolean) {
    const q = s.zad!;
    s.mesh.geometry = on ? q.bez : q.cely;
    q.mesh.visible = q.stin.visible = on;
  }
  private dostav(s: Shell) {
    const T = [...this.tvary.values()].find(t => t.g === s.mesh.geometry);
    if (!T) return void (s.zad = null);
    if (T.zad === undefined) {
      const q = zada(s.b, this.s.biome.snow > 0.5, T.g);
      if (!q) T.zad = null;
      else {
        // tytéž vrcholy, jen jiný výběr trojúhelníků: nic se nekopíruje
        const cast = (i: THREE.BufferAttribute) => {
          const g = new THREE.BufferGeometry();
          for (const k in T.g.attributes) g.setAttribute(k, T.g.attributes[k]);
          g.setIndex(i);
          g.boundingSphere = T.g.boundingSphere;
          return g;
        };
        T.zad = { g: q.g, bez: cast(q.bez), stin: cast(q.stin), wins: q.wins };
      }
    }
    if (!T.zad) return void (s.zad = null);
    const mesh = new THREE.Mesh(T.zad.g, s.mat),
      stin = new THREE.Mesh(T.zad.stin, JEN_STIN);
    mesh.receiveShadow = true;
    stin.castShadow = true;
    for (const o of [mesh, stin]) {
      o.position.copy(s.mesh.position);
      o.rotation.copy(s.mesh.rotation);
      this.root.add(o);
    }
    s.zad = { mesh, stin, cely: T.g, bez: T.zad.bez, wins: T.zad.wins };
    this.strana(s, this.zOci);
    const Z = this.rozsvit(T.zad.wins);
    if (Z) this.litZ.set(s.b.id, Z);
    this.cut(this.cutId, this.cutY);
  }
  /** Světla v oknech jednoho domu; pohled z očí si je půjčuje na své jeviště. */
  svetla(dum: number) {
    return this.litG.get(dum);
  }
  /** Neony, žárovky nad vchody a majáčky na střechách: kterému domu jde proud. */
  proud(jde: (dum: number) => boolean) {
    for (const s of this.shells) s.mat.u.uEmi.value = jde(s.b.id) ? 1 : 0;
  }
  /** Odkrývání mapy: R = teď vidím, G = už znám. */
  see(vis: (x: number, z: number) => number) {
    const { w, h } = this.s;
    for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) this.want[z * w + x] = Math.round(vis(x, z) * 255);
  }
  tick(dt: number) {
    if (this.pady.length) this.padej(dt);
    for (const [p, h] of this.hraji)
      if (p.off) (h.dispose(), this.hraji.delete(p));
      else h.krok(dt);
    const lk = clamp((this.e.lampK - 0.2) / 0.8, 0.1, 1);
    if (Math.abs(lk - this.lk) > 0.02) {
      this.lk = lk;
      this.cut(this.cutId, this.cutY);
    }
    const k = Math.min(1, dt * 4),
      M = this.mask,
      n = this.want.length;
    let ch = false;
    for (let i = 0; i < n; i++) {
      const c = M[i * 4],
        t = this.want[i];
      if (c !== t) {
        const v = t > c ? Math.min(t, c + Math.max(3, (t - c) * k)) : Math.max(t, c - Math.max(3, (c - t) * k));
        M[i * 4] = v;
        if (v > M[i * 4 + 1]) M[i * 4 + 1] = v;
        ch = true;
      }
    }
    if (ch) this.maskTex.needsUpdate = true;
  }
  revealAll() {
    this.want.fill(255);
    for (let i = 0; i < this.mask.length; i += 4) {
      this.mask[i] = this.mask[i + 1] = 255;
    }
    this.maskTex.needsUpdate = true;
  }
  /** Neprobádaná místa jsou ve tmě podle téhle mapy. */
  maska() {
    WU.uMask.value = this.maskTex;
    WU.uMaskInfo.value.set(0, 0, 1 / this.s.w, 1 / this.s.h);
  }
  /** Uřízne dům na dané výšce (null = celý). */
  private cutY = 0;
  /** Jak moc je tma: ve dne okna tolik nezáří. */ private lk = 1;
  cut(id: number | null, y = 0) {
    this.cutId = id;
    this.cutY = y;
    this.kour.rez(id);
    for (const [b, g] of this.litG) g.visible = b !== id;
    for (const [b, g] of this.litZ) g.visible = this.zOci && b !== id;
    const inn = id != null;
    this.litMat.u.uEmi.value = inn ? 0.34 : 1;
    this.roomMat.uniforms.uK.value = (inn ? 0.4 : 1) * (0.62 + 0.38 * this.lk);
    for (const q of this.glowM) q.m.opacity = q.a * (inn ? 0.3 : 1) * this.lk;
    for (const s of this.shells) {
      const on = s.b.id === id;
      s.mat.u.uCutY.value = on ? y - 0.02 : 1e4;
      s.cap.visible = on;
      s.cap.position.y = y - (this.zOci ? POD_SCHODY : 0.03);
      s.mesh.castShadow = !on;
      if (s.zad) s.zad.stin.castShadow = !on;
    }
  }
  /** Okolí, které už hráč zná (třeba z okna). */
  reveal(x: number, z: number, r: number) {
    const { w, h } = this.s;
    for (let j = Math.max(0, (z - r) | 0); j < Math.min(h, z + r); j++)
      for (let i = Math.max(0, (x - r) | 0); i < Math.min(w, x + r); i++) {
        const d = Math.hypot(i - x, j - z) / r;
        if (d < 1) {
          const k = (j * w + i) * 4 + 1;
          this.mask[k] = Math.max(this.mask[k], 255 * Math.min(1, (1 - d) * 2.4));
        }
      }
    this.maskTex.needsUpdate = true;
  }
  dispose() {
    // obě podoby domu mají společné vrcholy: pustit se musí všechny naráz
    for (const s of this.shells) if (s.zad) for (const g of [s.zad.cely, s.zad.bez, s.zad.stin.geometry, s.zad.mesh.geometry]) g.dispose();
    for (const h of this.hraji.values()) h.dispose();
    this.hraji.clear();
    this.trail.dispose();
    if (WU.uTrail.value === this.trail.rt.texture) WU.uTrail.value = BLACK;
    this.e.trail = null;
    this.root.removeFromParent();
    pust('mesto', this.root);
    this.maskTex.dispose();
    this.ground.userData.povrch.dispose();
  }
}
export const key = (w: { b: number; sec: number; floor: number; flat: number; ch: string }) => [w.b, w.sec, w.floor, w.flat, w.ch].join('/');
export { makeEstate };

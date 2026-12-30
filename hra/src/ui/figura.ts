// Živá figurka do okna: postava přesně v tom, co má na sobě. Otáčí se tažením, jinak sama pomalu pokyvuje.
// Má vlastní malé plátno; modely i materiály sdílí se světem.
import * as THREE from 'three';
import { makeActor, type Actor, type Look, type Anim } from '../render/actors';
import { WU } from '../render/materials';
import { U } from './kit';

let r: THREE.WebGLRenderer | null = null,
  sc: THREE.Scene,
  cam: THREE.PerspectiveCamera,
  smy = 0,
  ziva: Figura | null = null;
function zaloz() {
  r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  r.setClearColor(0, 0);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 0.95;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  sc = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(20, 1, 0.5, 30);
  const kl = new THREE.DirectionalLight(0xffe0b8, 4.6),
    pr = new THREE.DirectionalLight(0x7fb4ea, 5),
    vl = new THREE.DirectionalLight(0xff9a5a, 1.6);
  kl.position.set(-2.6, 4.2, 4);
  kl.castShadow = true;
  kl.shadow.mapSize.set(1024, 1024);
  Object.assign(kl.shadow.camera, { left: -1.6, right: 1.6, top: 2.4, bottom: -1, near: 0.5, far: 14 });
  kl.shadow.bias = -0.0006;
  kl.shadow.normalBias = 0.02;
  pr.position.set(3, 2.6, -3.6);
  vl.position.set(-3.4, 0.6, -1.6);
  sc.add(kl, pr, vl, new THREE.HemisphereLight(0x9fb4c4, 0x3b3026, 2.1));
  const g = new THREE.CircleGeometry(1.05, 48).rotateX(-Math.PI / 2),
    p = new THREE.Mesh(g, new THREE.ShadowMaterial({ opacity: 0.55 }));
  p.receiveShadow = true;
  sc.add(p);
}
export class Figura {
  el: HTMLCanvasElement;
  private a: Actor;
  private ry = 0.35;
  private cil = 0.35;
  private drz = 0;
  private klid = 0;
  private t = 0;
  private vyska = 2;
  /** 0 = celá postava, 1 = obličej */ private bl = 0;
  private blCil = 0;
  /** jak dlouho ještě předvádí, co si vzala */ private predvadi = 0;
  constructor(look: Look, w: number, h: number, vyska = 1.92) {
    if (!r) zaloz();
    ziva?.konec();
    ziva = this;
    this.el = r!.domElement;
    r!.setPixelRatio(Math.min(2.5, (devicePixelRatio || 1) * U.k));
    r!.setSize(w, h);
    cam.aspect = w / h;
    this.a = makeActor(look, { detail: 2 });
    this.zaber((this.vyska = vyska));
    sc.add(this.a.root);
    this.a.play('idle');
    this.el.onpointerdown = e => {
      this.drz = e.clientX;
      this.el.setPointerCapture(e.pointerId);
    };
    this.el.onpointermove = e => {
      if (!this.drz) return;
      this.cil += (e.clientX - this.drz) * 0.012;
      this.drz = e.clientX;
      this.klid = 0;
    };
    this.el.onwheel = e => {
      e.preventDefault();
      this.blCil = Math.max(0, Math.min(1, this.blCil - e.deltaY * 0.0022));
      this.el.parentElement?.classList.toggle('bliz', this.blCil > 0.5);
      this.klid = 0;
    };
    this.el.ondblclick = () => this.priblizit();
    this.el.onpointerup = this.el.onpointercancel = () => (this.drz = 0);
    let l = performance.now();
    const krok = (n: number) => {
      if (ziva !== this) return;
      if (!this.el.isConnected && n - l > 400) return this.konec();
      smy = requestAnimationFrame(krok);
      const dt = Math.min(0.05, (n - l) / 1000);
      if (dt < 0.015) return;
      l = n;
      this.t += dt;
      if (this.predvadi && (this.predvadi -= dt) <= 0) this.stuj();
      this.klid += dt;
      if (this.klid > 2.5) this.cil += (0.35 + Math.sin(this.t * 0.35) * 0.45 - this.cil) * dt * 0.8;
      this.ry += (this.cil - this.ry) * (1 - Math.exp(-dt * 9));
      this.a.root.rotation.y = this.ry;
      this.a.update(dt);
      if (this.bl > 0.002 || this.blCil > 0) {
        this.bl += (this.blCil - this.bl) * (1 - Math.exp(-dt * 8));
        this.zaber(this.vyska);
      }
      const s = WU.uSnow.value,
        w = WU.uWet.value;
      WU.uSnow.value = WU.uWet.value = 0;
      r!.render(sc, cam);
      WU.uSnow.value = s;
      WU.uWet.value = w;
    };
    smy = requestAnimationFrame(krok);
  }
  /** Zblízka do obličeje a zpátky. */
  priblizit() {
    this.blCil = this.blCil > 0.5 ? 0 : 1;
    this.el.parentElement?.classList.toggle('bliz', this.blCil > 0.5);
    this.cil = 0.12;
    this.klid = 0;
  }
  look(l: Look) {
    this.a.setLook(l);
    this.zaber(this.vyska);
  }
  /** Celá postava i s čepicí a s místem na zbraň; stožár nebo paroží na zádech si řekne o větší odstup. */
  private zaber(vyska: number) {
    const v = Math.max(vyska, this.a.height + 0.12),
      d = v / 2 / Math.tan((cam.fov * Math.PI) / 360);
    // zblízka: hlava přes celou výšku, oči ve výšce očí
    const b = this.bl * this.bl * (3 - 2 * this.bl),
      h = this.a.hlava?.(),
      hl = h ? h.y : this.a.height * 0.9;
    cam.position.set((h?.x || 0) * b, 1.45 + (hl + 0.12 - 1.45) * b, d + 0.35 + (1.75 - d - 0.35) * b);
    cam.lookAt((h?.x || 0) * b, v * 0.475 + (hl + 0.055 - v * 0.475) * b, (h?.z || 0) * b);
    cam.updateProjectionMatrix();
  }
  /** Krátký pohyb: oblékl se, zkusil zbraň. Míření i hrabání v batohu běží dokola, konec si hlídá figurka sama. */
  hraj(a: Anim) {
    this.a.play(a, { once: () => this.stuj() } as any);
    this.predvadi = 1.8;
  }
  /** Zase jen stojí: třeba když věc, kterou předváděla, už na sobě nemá. */
  stuj() {
    this.predvadi = 0;
    this.a.play('idle');
  }
  konec() {
    if (ziva !== this) return;
    ziva = null;
    cancelAnimationFrame(smy);
    sc.remove(this.a.root);
    this.a.dispose();
  }
}

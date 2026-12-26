// Kouř a pára z lokomotivy: chuchvalce, které se za jízdy táhnou nad vagony. Ve dne tmavé proti sněhu, v noci je zespodu prosvítí oheň.
import * as THREE from 'three';
import { platno } from './pohled-ramy';
import { rng } from '../core/rng';

let tex: THREE.Texture | null = null;
/** Hrudkovitý obláček: několik měkkých kruhů přes sebe. */
const oblak = () =>
  (tex ||= platno(128, 128, (g, w) => {
    const r = rng(41);
    for (let i = 0; i < 15; i++) {
      const a = r.f(0, 6.28),
        d = r.f(0, 0.24) * w,
        x = w / 2 + Math.cos(a) * d,
        y = w / 2 + Math.sin(a) * d,
        k = r.f(0.13, 0.24) * w,
        q = g.createRadialGradient(x, y, 0, x, y, k);
      q.addColorStop(0, 'rgba(255,255,255,.5)');
      q.addColorStop(0.55, 'rgba(255,255,255,.2)');
      q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, w, w);
    }
  }));
interface Chuch {
  s: THREE.Sprite;
  /** jak je starý (s) a jak dlouho vydrží */ t: number;
  T: number;
  x: number;
  y: number;
  z: number;
  vy: number;
  k: number;
  bila: number;
  ot: number;
}
export interface KourTik {
  /** ústí komína */ x: number;
  y: number;
  z: number;
  /** rychlost vlaku (m/s) a kam se za ním kouř táhne */ v: number;
  /** o kolik ho vítr snáší stranou (m/s) */ bok?: number;
  /** vlak jede krajinou směrem +X; jinak stojí na místě, míří k −X a hýbe se zem */ svet?: boolean;
  noc: number;
  nebe: THREE.Color;
}
const C = new THREE.Color(),
  OHEN = new THREE.Color(1.5, 0.62, 0.2);
export class Kour {
  readonly root = new THREE.Group();
  private L: Chuch[] = [];
  private dalsi = 0;
  private takt = 0;
  private r = rng(77);
  /** průměrná barva oblaku */ readonly barva = new THREE.Color();
  /** @param para parní lokomotiva kouří v rytmu a hodně, naftová jen tence a tmavě */
  constructor(
    private para: boolean,
    /** kolikrát déle vydrží: zevnitř je vidět celý vlak, tak se kouř táhne až dozadu */ private dele = 1,
    /** pohled z očí: opar a nebe se kreslí až nakonec a jinak by kouř překryly */ private husty = false
  ) {
    for (let i = Math.round((para ? 46 : 26) * dele); i--;) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: oblak(), transparent: true, depthWrite: false, opacity: 0 }));
      // do alfy obrazu se místo krytí zapíše, co za kouřem prosvítá
      if (husty)
        Object.assign(s.material, {
          blending: THREE.CustomBlending,
          blendSrc: THREE.SrcAlphaFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          blendSrcAlpha: THREE.ZeroFactor,
          blendDstAlpha: THREE.OneMinusSrcAlphaFactor
        });
      s.renderOrder = 45;
      s.visible = false;
      this.root.add(s);
      this.L.push({ s, t: 9, T: 1, x: 0, y: 0, z: 0, vy: 0, k: 1, bila: 0, ot: 0 });
    }
  }
  tik(dt: number, o: KourTik) {
    const { r, para } = this,
      jede = Math.min(1, o.v / 12);
    this.takt += dt * (1.2 + o.v * 0.42);
    // výfuk páry má rytmus: oblaka vylétají po jednom, za rychlé jízdy splynou
    this.dalsi -= dt * (para ? (0.35 + 0.65 * jede) * (1 + 0.8 * Math.sin(this.takt * 6.28)) : 0.35 + 0.65 * jede);
    if (this.dalsi <= 0) {
      this.dalsi = para ? 0.075 : 0.12;
      const q = this.L.reduce((a, b) => (a.t / a.T > b.t / b.T ? a : b));
      if (q.t >= q.T) {
        q.t = 0;
        q.T = (para ? r.f(2.5, 3.5) : r.f(1.7, 2.5)) * this.dele;
        q.x = o.x + r.f(-0.1, 0.1);
        q.y = o.y;
        q.z = o.z + r.f(-0.1, 0.1);
        q.vy = para ? r.f(3.6, 5) - 1.6 * jede : r.f(1.8, 2.6) - 0.6 * jede;
        q.k = para ? r.f(0.9, 1.25) : r.f(0.55, 0.75);
        q.bila = para && r.ch(0.45) ? r.f(0.7, 1) : r.f(0, 0.25);
        q.ot = r.f(-0.5, 0.5);
        q.s.material.rotation = r.f(0, 6.28);
      }
    }
    this.barva.copy(o.nebe).multiplyScalar((para ? 0.14 : 0.06) * (1 - o.noc) + (para ? 2.1 : 1.75) * o.noc);
    for (const q of this.L) {
      q.t += dt;
      const u = q.t / q.T;
      q.s.visible = u < 1;
      if (u >= 1) continue;
      // kouř se ze začátku drží u komína, pak ho vzduch zabrzdí a vlak pod ním ujede
      const f = 0.42 + 0.5 * Math.min(1, u * 2.2);
      q.x += (o.svet ? o.v * (1 - f) : o.v * f + (1 - jede) * 0.4) * dt;
      q.y += q.vy * dt * (1 - u) ** 1.6;
      q.z += (o.bok || 0) * dt;
      const k = q.k * (1 + u * (para ? 5.2 : 3.4));
      q.s.position.set(q.x, q.y, q.z);
      q.s.scale.set(k * (1 + 0.25 * jede), k, 1);
      q.s.material.rotation += q.ot * dt;
      // ve dne je tmavší než nebe, v noci o něco světlejší, ať ho je vidět v obojím
      const j = this.husty ? (para ? 0.07 : 0.04) + q.bila * 0.16 : (para ? 0.13 : 0.07) + q.bila * 0.3;
      C.copy(o.nebe).multiplyScalar(j * (1 - o.noc) + (1.55 + j * 1.6) * o.noc);
      const zar = para ? o.noc * Math.max(0, 1 - u * 5) : 0;
      q.s.material.color.copy(C).lerp(OHEN, zar * 0.75);
      q.s.material.opacity = Math.min(1, u * 14) * (1 - u) ** 1.25 * (para ? 1 : this.husty ? 0.85 : 0.6);
    }
  }
}

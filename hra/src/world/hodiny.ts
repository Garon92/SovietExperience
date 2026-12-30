// Pouliční hodiny, které někdo natáhl: ručičky jdou podle času hry. Zastavené hodiny mají ručičky nakreslené rovnou v rekvizitě.
import * as THREE from 'three';
import { GB } from '../render/geo';
import type { WMat } from '../render/materials';
import type { Prop } from './estate';
import { rucicka } from './props-kraje';

/** Takhle je na hodinách napsané, že jdou; číslo místo toho říká, v kolik minut po dvanácté se zastavily. */
export const JDOU = 'jde';
const TAU = Math.PI * 2;
/** Ručičky na všech čtyřech cifernících jedněch hodin. */
export class Rucicky {
  root = new THREE.Group();
  private vel: THREE.Mesh[] = [];
  private mal: THREE.Mesh[] = [];
  constructor(p: Prop, mat: WMat) {
    const tvar = (velka: boolean) => {
        const g = new GB(p.seed);
        rucicka(g, velka);
        return g.build();
      },
      V = tvar(true),
      M = tvar(false),
      // stejný náklon jako sloup hodin v props-kraje.ts
      sloup = new THREE.Group(),
      hlava = new THREE.Group();
    this.root.position.set(p.x, 0, p.z);
    this.root.rotation.y = p.ry;
    if (p.s) this.root.scale.setScalar(p.s);
    sloup.position.set(-0.06, 0.12, -0.04);
    sloup.rotation.set(0.02, 0, -0.03, 'ZXY');
    hlava.position.y = 2.88;
    this.root.add(sloup);
    sloup.add(hlava);
    for (let s = 0; s < 4; s++) {
      const f = new THREE.Group();
      f.rotation.y = (s * Math.PI) / 2;
      hlava.add(f);
      for (const [g, L] of [
        [V, this.vel],
        [M, this.mal]
      ] as const) {
        // prettier-ignore
        const m = new THREE.Mesh(g, mat);
        m.position.set(0, 0.48, 0.42 + 0.006);
        f.add(m);
        L.push(m);
      }
    }
  }
  /** Nastaví čas v minutách. */
  cas(t: number) {
    for (const m of this.vel) m.rotation.z = (-TAU * (t % 60)) / 60;
    for (const m of this.mal) m.rotation.z = (-TAU * (t % 720)) / 720;
  }
  dispose() {
    this.root.removeFromParent();
    this.vel[0].geometry.dispose();
    this.mal[0].geometry.dispose();
  }
}

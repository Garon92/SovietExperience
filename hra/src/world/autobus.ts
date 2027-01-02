// Opravený autobus linky 13: jediný vůz, který po městě doopravdy jezdí. Kdy a kudy, řídí game/linka.ts.
import * as THREE from 'three';
import type { Lamp, Kuzel } from '../render/engine';
import { GB } from '../render/geo';
import { wmat, WMat } from '../render/materials';
import { rng } from '../core/rng';
import { addProp } from './props';
import { DELKA_BUSU, pozice, type Trasa } from './linka';

let GEO: THREE.BufferGeometry | null = null,
  MAT: WMat | null = null,
  matS = -1;
const KOLA = { value: 0 };
function vuz(): THREE.BufferGeometry {
  if (GEO) return GEO;
  const g = new GB(13);
  g.r = rng(1313);
  addProp(g, 'autobus', 13, { on: true, novy: 1 } as object);
  return (GEO = g.build(true));
}
const material = (snih: number) => {
  if (MAT && matS === snih) return MAT;
  MAT?.dispose();
  matS = snih;
  return (MAT = wmat({ snow: snih * 0.5, mask: true, occl: true, stav: true, double: true, jede: true, kola: KOLA }));
};
/** Postaví vůz dopředu, ať hra neškubne, až přijede. */
export const chystejBus = () => void vuz();
/** Přední a střední dveře, podél vozu od středu. */
export const DVERE_BUSU = [0, 3.75];
export class Autobus {
  root: THREE.Mesh;
  /** kde na čáře je střed vozu (číslo bodu) a jak rychle jede v metrech za vteřinu */ s = 0;
  v = 0;
  ry = 0;
  x = 0;
  z = 0;
  lampy: Lamp[];
  constructor(
    readonly T: Trasa,
    snih: number
  ) {
    this.root = new THREE.Mesh(vuz(), material(snih));
    this.root.castShadow = this.root.receiveShadow = true;
    const L = (color: number, dist: number, y: number): Lamp => ({ x: 0, y, z: 0, color, int: 0, dist, on: false, prio: 5 });
    this.lampy = [L(0xffe2b0, 15, 1.2), L(0xffc27a, 9, 2), L(0xffc27a, 9, 2)];
  }
  /** Místo vůči vozu: podél (dopředu), výška, napříč (doprava). */
  bod(a: number, y = 0, n = 0): [number, number, number] {
    const [c, s] = [Math.cos(this.ry), -Math.sin(this.ry)];
    return [this.x + a * c - n * s, y, this.z + a * s + n * c];
  }
  get predek() {
    return this.s + DELKA_BUSU;
  }
  tik(dt: number, noc: number) {
    this.s = Math.min(this.T.b.length - 1, this.s + this.v * dt * 2);
    Object.assign(this, pozice(this.T, this.s));
    this.root.position.set(this.x, 0, this.z);
    this.root.rotation.y = this.ry;
    KOLA.value = this.s / 2;
    const dej = (l: Lamp, p: [number, number, number], int: number) => {
        [l.x, l.y, l.z] = p;
        l.int = int;
        l.on = int > 0.05;
      },
      k = 0.1 + 0.9 * noc;
    dej(this.lampy[0], this.bod(8.2, 1.2), 20 * k);
    // uvnitř se svítí a okna jsou z ulice vidět
    dej(this.lampy[1], this.bod(2.2, 2), 7.5 * (0.15 + 0.85 * noc));
    dej(this.lampy[2], this.bod(-2.2, 2), 7.5 * (0.15 + 0.85 * noc));
  }
  kuzel(noc: number): Kuzel {
    return { p: this.bod(5, 0.9), l: this.bod(19, 0.2), barva: 0xffe6b8, int: 110 * (0.1 + 0.9 * noc), uhel: 0.4, dal: 32, mlha: 0.2 + 0.7 * noc };
  }
  do(e: THREE.Object3D) {
    e.add(this.root);
  }
  dispose() {
    this.root.removeFromParent();
  }
}

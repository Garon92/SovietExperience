// Houpačka a kolotoč, se kterými se dá doopravdy hýbat, a křídla opraveného mlýna. Dokud na ně nikdo nesáhne, jsou nakreslené rovnou v rekvizitě.
import * as THREE from 'three';
import { GB } from '../render/geo';
import type { WMat } from '../render/materials';
import { hash, rng } from '../core/rng';
import type { Prop } from './estate';
import { MLYN_OSA, TOCI, mlynKridla } from './props-kraje';
import { HRAJE, KOLO_Y, houpackaJe, houpackaSedak, kolotocJe, kolotocKolo } from './props-street';

/** Stejná náhoda, s jakou tu věc kreslí addProp: barvy a sklon se proto při rozhýbání nezmění. */
const nahoda = (p: { k: string; seed: number }) => rng(((p.seed ^ hash(p.k)) >>> 0) + 1);
export const HYBE_SE = new Set<string>(['houpacka', 'kolotoc', 'mlyn_vetrny']);
/** Jak rychle se mlýn otáčí, v radiánech za vteřinu. */
const MELE = 0.55;
/** Na které sedátko si jde sednout: vedle utrženého prkna vždycky na to druhé. 0 = levé, 1 = pravé. */
export const kteryZaves = (p: { k: string; seed: number; broken?: boolean }, x: number): 0 | 1 =>
  x < 0 || houpackaJe(nahoda(p), p.broken).utrz ? 0 : 1;
export class Hybe {
  root = new THREE.Group();
  private casti: { o: THREE.Object3D; a0: number; /** rozkmit a fáze, u kolotoče rychlost a natočení */ amp: number; f: number; cil: number }[] = [];
  constructor(
    public p: Prop,
    mat: WMat
  ) {
    const kus = (kresli: (g: GB) => void) => {
      const g = new GB(p.seed);
      kresli(g);
      const m = new THREE.Mesh(g.build(), mat);
      m.castShadow = m.receiveShadow = true;
      return m;
    };
    this.root.position.set(p.x, 0, p.z);
    this.root.rotation.y = p.ry;
    if (p.s) this.root.scale.setScalar(p.s);
    if ((p.k as string) === 'houpacka') {
      const J = houpackaJe(nahoda(p), p.broken);
      for (const i of [0, 1] as const) {
        const m = kus(g => houpackaSedak(g, J, i));
        m.position.set(i ? 0.62 : -0.62, 2.1, 0);
        this.casti.push({ o: m, a0: J.a[i], amp: 0, f: 0, cil: 0 });
        this.root.add(m);
      }
    } else if ((p.k as string) === 'mlyn_vetrny') {
      // první číslo z náhody rekvizity je u mlýna vzorek dřeva
      const m = kus(g => mlynKridla(g, nahoda(p).f(0, 40), true)),
        osa = new THREE.Group();
      osa.position.set(...MLYN_OSA);
      osa.add(m);
      this.casti.push({ o: m, a0: 0, amp: MELE, f: 0.6, cil: MELE });
      this.root.add(osa);
    } else {
      const J = kolotocJe(nahoda(p), p.broken),
        m = kus(g => kolotocKolo(g, J, p.broken)),
        osa = new THREE.Group();
      osa.position.y = 0.02;
      osa.rotation.set(0.03, 0, J.sklon, 'ZXY');
      m.position.y = KOLO_Y;
      osa.add(m);
      this.casti.push({ o: m, a0: 0, amp: 0, f: 0, cil: 0 });
      this.root.add(osa);
    }
    this.krok(0);
  }
  /** Rozhýbe sedátko nebo kolo; bez `drz` se samo zase uklidní. Mlýn mele pořád. */
  roztoc(i = 0, sila = 0.5, drz = true) {
    const c = this.casti[i];
    if (!c) return;
    if (drz) c.cil = sila;
    else c.amp = Math.max(c.amp, sila);
  }
  pust() {
    for (const c of this.casti) c.cil = 0;
  }
  /** Úhel závěsu nebo natočení kola, v radiánech. */
  uhel(i = 0) {
    const c = this.casti[i];
    return (this.p.k as string) === 'houpacka' ? c.a0 * Math.max(0, 1 - c.amp * 3) + c.amp * Math.sin(c.f) : c.f;
  }
  krok(dt: number) {
    const mlyn = (this.p.k as string) === 'mlyn_vetrny',
      kolo = mlyn || (this.p.k as string) === 'kolotoc';
    this.casti.forEach((c, i) => {
      if (c.cil > c.amp) c.amp = Math.min(c.cil, c.amp + c.cil * 0.9 * dt);
      else if (c.amp > 0) c.amp = c.amp < 0.006 ? 0 : c.amp * Math.exp(-(kolo ? 0.75 : 0.42) * dt);
      c.f += (kolo ? c.amp : 2.3) * dt;
      if (mlyn) c.o.rotation.z = -c.f;
      else if (kolo) c.o.rotation.y = c.f;
      else c.o.rotation.x = this.uhel(i);
    });
  }
  dispose() {
    this.root.removeFromParent();
    this.root.traverse(o => (o as THREE.Mesh).geometry?.dispose());
    if (this.p.txt === HRAJE) this.p.txt = undefined;
  }
}

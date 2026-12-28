// Co do scény přibude za hry a potřebuje shader, který ještě není, tomu se přeloží vedle: hra běží dál a věc se ukáže,
// až je hotová. Jinak by první taková věc zastavila celý obraz. Co shader už má, to se kreslí hned.
import * as THREE from 'three';
let nove: THREE.Object3D[] = [];
const pridej = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (this: THREE.Object3D, ...L: THREE.Object3D[]) {
  if (nove.length < 6000) for (const o of L) nove.push(o);
  return pridej.apply(this, L);
};
type Kus = THREE.Object3D & { material?: THREE.Material | THREE.Material[] };
interface Ceka {
  L: [THREE.Object3D, number][];
  M: Set<THREE.Material>;
  do: number;
}
const kresli = (o: Kus) => !!o.material && !!((o as any).isMesh || (o as any).isPoints || (o as any).isLine || (o as any).isSprite);
export class Nove {
  private L: Ceka[] = [];
  constructor(
    private r: THREE.WebGLRenderer,
    private scene: THREE.Scene
  ) {}
  /** Do tmy se překládá najednou, tam se na nic nečeká. */
  zapomen() {
    nove = [];
    for (const q of this.L) this.ukaz(q);
    this.L = [];
  }
  private ukaz(q: Ceka) {
    for (const [o, m] of q.L) o.layers.mask = m;
  }
  private hotovo(m: THREE.Material) {
    const P = ((this.r as any).properties.get(m) as any).programs as Map<string, { isReady(): boolean }> | undefined;
    return !P || [...P.values()].every(p => p.isReady());
  }
  /** Volá se před každým kreslením. */
  tik(cam: THREE.Camera, ted: number) {
    for (const q of this.L) {
      for (const m of q.M) if (this.hotovo(m)) q.M.delete(m);
      if (!q.M.size || ted > q.do) {
        this.ukaz(q);
        q.L = [];
      }
    }
    if (this.L.length) this.L = this.L.filter(q => q.L.length);
    if (!nove.length) return;
    const V = new Set<THREE.Object3D>();
    for (const o of nove) {
      let q = o;
      while (q.parent) q = q.parent;
      if (q === this.scene) V.add(o);
    }
    nove = [];
    for (const o of V) {
      // kdo přišel i s celkem, řeší se s ním
      let q = o.parent;
      while (q && !V.has(q)) q = q.parent;
      if (q) V.delete(o);
    }
    if (!V.size) return;
    const S = { traverse: (f: (o: THREE.Object3D) => void) => V.forEach(o => o.traverse(f)), traverseVisible: () => {} };
    this.r.compile(S as unknown as THREE.Object3D, cam, this.scene);
    for (const o of V) {
      const L: Ceka['L'] = [],
        M = new Set<THREE.Material>();
      o.traverse(k => {
        if (!kresli(k as Kus)) return;
        L.push([k, k.layers.mask]);
        for (const m of ([] as THREE.Material[]).concat((k as Kus).material!)) if (!this.hotovo(m)) M.add(m);
      });
      if (!M.size) continue;
      for (const [k] of L) k.layers.mask = 0;
      this.L.push({ L, M, do: ted + 3000 });
    }
  }
}

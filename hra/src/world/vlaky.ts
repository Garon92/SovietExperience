// Vlak, který městem opravdu jede: lokomotiva a vozy, reflektor, teplá okna a kouř. Kdy a odkud přijede, řídí game/nadrazi.ts.
import * as THREE from 'three';
import type { Engine, Lamp, Kuzel } from '../render/engine';
import type { Trat } from './estate';
import { GB } from '../render/geo';
import { wmat, WMat } from '../render/materials';
import { rng } from '../core/rng';
import { addProp, PropKind } from './props';
import { zareTex } from './pohled-ramy';
export type DruhVlaku = 'osobni' | 'nakladni' | 'expres';
/** Tmavě rudé vozy se smetanovým pruhem: takový vlak jezdí jen od moře k moři. */
export const VOZ_EXPRESU = { ba: '#6a2a28', pruh: '#ead7a4' };
/** Z čeho je souprava, jak je který vůz dlouhý i se spřáhly a z jakého semínka je. */
const SLOZENI: Record<DruhVlaku, [PropKind, number, number][]> = {
  osobni: [
    ['lokomotiva', 14, 5],
    ['vagon_osobni', 16.2, 1],
    ['vagon_osobni', 16.2, 2]
  ],
  nakladni: [
    ['lokomotiva', 14, 5],
    ['vagon_nakladni', 12.2, 1],
    ['vagon_cisterna', 11.2, 1],
    ['vagon_nakladni', 12.2, 2]
  ],
  expres: [
    ['lokomotiva', 14, 7],
    ['vagon_osobni', 16.2, 21],
    ['vagon_osobni', 16.2, 22],
    ['vagon_osobni', 16.2, 23],
    ['vagon_osobni', 16.2, 24]
  ]
};
/** Vozy expresu mají svá čísla semínek: podle nich se pozná i jejich nátěr. */
const rudy = (k: PropKind, s: number) => k === 'vagon_osobni' && s > 20;
/** Jak daleko od středu osobního vozu jsou jeho krajní dveře. */
const DVERE = 6.675;
/** Hotové vozy. Natočení je už v síti, protože špína drží na voze a ne na místě, kudy projíždí. */
const HOTOVE = new Map<string, THREE.BufferGeometry>();
const klic = (k: string, s: number, ry: number) => `${k}/${s}/${ry.toFixed(1)}`,
  otoceni = (T: Trat, smer: number) => (T.svisle ? (-Math.PI / 2) * smer : smer > 0 ? 0 : Math.PI);
function vuz(k: PropKind, s: number, ry: number) {
  const id = klic(k, s, ry);
  let q = HOTOVE.get(id);
  if (!q) {
    // hráč se obrací jen na pár stran: starší natočení se zahodí
    if (HOTOVE.size > 11) for (const [i, g] of [...HOTOVE].slice(0, 6)) (g.dispose(), HOTOVE.delete(i));
    const g = new GB(s);
    g.r = rng(s + 77);
    g.push().ry(ry);
    addProp(g, k, s, { on: true, bezKoleji: true, ...(rudy(k, s) ? { vuz: VOZ_EXPRESU } : {}) } as object);
    g.pop();
    HOTOVE.set(id, (q = g.build(true)));
  }
  return q;
}
/** Postaví jeden vůz, který ještě chybí; volá se po chvilkách, ať hra neškubne, až vlak přijede. Vrátí true, když je všechno hotové. */
export function chystejVlak(T: Trat, druh: DruhVlaku, smer: number): boolean {
  const ry = otoceni(T, smer),
    k = SLOZENI[druh].find(([k, , s]) => !HOTOVE.has(klic(k, s, ry)));
  if (k) vuz(k[0], k[2], ry);
  return !k;
}
let MAT: WMat | null = null,
  matS = -1;
/** Městem jede vždycky jen jeden vlak: kola se točí podle toho, kde na trati zrovna je. */
const KOLA = { value: 0 };
const material = (snih: number) => {
  if (MAT && matS === snih) return MAT;
  MAT?.dispose();
  matS = snih;
  return (MAT = wmat({ snow: snih * 0.7, mask: true, occl: true, stav: true, double: true, jede: true, kola: KOLA }));
};
interface Chomac {
  s: THREE.Sprite;
  t: number;
  dx: number;
  dz: number;
}
const DYMU = 16,
  ZIJE = 3.6,
  c1 = new THREE.Color(),
  c2 = new THREE.Color();
export class Souprava {
  root = new THREE.Group();
  readonly delka: number;
  /** kde za čelem mají osobní vozy dveře */ private dv: number[] = [];
  /** kde podél trati je čelo a jak rychle jede */ a = 0;
  v = 0;
  /** couvá: z konečné se vrací pozpátku */ zpet = false;
  lampy: Lamp[] = [];
  private dym: Chomac[] = [];
  private dT = 0;
  constructor(
    private e: Engine,
    readonly T: Trat,
    readonly druh: DruhVlaku,
    readonly smer: 1 | -1,
    snih: number
  ) {
    const ry = otoceni(T, smer),
      m = material(snih);
    let d = 0;
    for (const [k, l, s] of SLOZENI[druh]) {
      const q = new THREE.Mesh(vuz(k, s, ry), m),
        o = -smer * (d + l / 2);
      q.position.set(T.svisle ? 0 : o, 0, T.svisle ? o : 0);
      q.castShadow = q.receiveShadow = true;
      this.root.add(q);
      if (k === 'vagon_osobni') this.dv.push(d + l / 2 - DVERE, d + l / 2 + DVERE);
      d += l;
    }
    this.delka = d;
    const L = (color: number, dist: number, y: number): Lamp => ({ x: 0, y, z: 0, color, int: 0, dist, on: false, prio: 5 });
    this.lampy.push(L(0xffe2b0, 17, 1.7));
    if (druh !== 'nakladni') this.lampy.push(L(0xffb35a, 11, 2.2), L(0xffb35a, 11, 2.2));
    if (druh === 'expres') this.lampy.push(L(0xffb35a, 11, 2.2), L(0xffb35a, 11, 2.2));
    for (let i = 0; i < DYMU; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zareTex(), transparent: true, depthWrite: false, opacity: 0 }));
      s.visible = false;
      s.renderOrder = 45;
      this.dym.push({ s, t: 9, dx: 0, dz: 0 });
    }
  }
  /** Kouř zůstává viset tam, kudy vlak projel, proto patří světu a ne soupravě. */
  do(kam: THREE.Object3D) {
    kam.add(this.root);
    for (const d of this.dym) kam.add(d.s);
  }
  /** Bod na trati: podél, výška, napříč od osy koleje. */
  bod(a: number, y = 0, s = 0): [number, number, number] {
    return this.T.svisle ? [this.T.hl + s, y, a] : [a, y, this.T.hl + s];
  }
  /** Kde podél trati jsou právě teď dveře pro cestující, od lokomotivy dozadu. */
  get dvere(): number[] {
    return this.dv.map(d => this.a - this.smer * d);
  }
  get konec() {
    return this.a - this.smer * this.delka;
  }
  /** Kam se právě pohybuje a čím jede napřed. */
  get kam(): 1 | -1 {
    return (this.zpet ? -this.smer : this.smer) as 1 | -1;
  }
  get napred() {
    return this.zpet ? this.konec : this.a;
  }
  /** Postaví soupravu na místo a posune světla. noc = 0 až 1, topi = jak moc se kouří. */
  tik(dt: number, noc: number, topi: number) {
    this.root.position.set(...this.bod(this.a));
    KOLA.value = this.a;
    const dej = (l: Lamp, a: number, s: number, int: number) => {
        [l.x, l.y, l.z] = this.bod(a, l.y, s);
        l.int = int;
        l.on = int > 0.05;
      },
      k = 0.12 + 0.88 * noc;
    dej(this.lampy[0], this.a + this.smer * 4.5, 0, (this.zpet ? 12 : 30) * k);
    // okna svítí na nástupiště
    for (let i = 1; i < this.lampy.length; i++) dej(this.lampy[i], this.a - this.smer * (6 + 16 * i), 2.6, 11 * noc);
    const q = this.e.mood;
    c1.setHex(q.sky, THREE.LinearSRGBColorSpace).multiplyScalar(q.hemI * 0.13);
    c1.add(c2.setHex(q.sun, THREE.LinearSRGBColorSpace).multiplyScalar(q.sunI * 0.05));
    c1.r += 0.012;
    c1.g += 0.012;
    c1.b += 0.013;
    this.dT -= dt;
    if (this.dT <= 0 && topi > 0) {
      const d = this.dym.find(d => d.t > ZIJE);
      this.dT = 0.24;
      if (d) {
        d.t = 0;
        d.dx = -0.5 - this.e.wind * 1.5 + (Math.random() - 0.5) * 0.4;
        d.dz = (Math.random() - 0.5) * 0.4;
        d.s.position.set(...this.bod(this.a - this.smer * 5.4, 4.3, 0));
        d.s.material.rotation = Math.random() * 6;
      }
    }
    for (const d of this.dym) {
      if (d.t > ZIJE) {
        d.s.visible = false;
        continue;
      }
      d.t += dt;
      const u = Math.min(1, d.t / ZIJE),
        w = 0.8 + 3.4 * Math.sqrt(u);
      d.s.visible = true;
      d.s.position.x += d.dx * dt;
      d.s.position.z += d.dz * dt;
      d.s.position.y += (1.9 - 1.2 * u) * dt;
      d.s.scale.set(w, w * 0.8, 1);
      d.s.material.color.copy(c1);
      d.s.material.opacity = 0.5 * topi * Math.min(1, d.t * 5) * (1 - u) ** 1.3;
    }
  }
  /** Kužel reflektoru do mlhy a do tmy před vlakem. */
  kuzel(noc: number): Kuzel {
    return {
      p: this.bod(this.a + this.smer * 0.2, 2.1),
      l: this.bod(this.a + this.smer * 16, 0.4),
      barva: 0xffe6b8,
      int: 160 * (0.15 + 0.85 * noc),
      uhel: 0.36,
      dal: 40,
      mlha: 0.25 + 0.75 * noc
    };
  }
  dispose() {
    this.root.removeFromParent();
    for (const d of this.dym) {
      d.s.removeFromParent();
      d.s.material.dispose();
    }
  }
}

// Jednotka = kdokoli, kdo stojí ve světě: hráč, nepřítel, člověk k řeči.
import { makeActor, Actor, Look, Anim } from '../render/actors';
import type { P2 } from '../world/level';
import type { Mach, St, Crew } from '../core/state';
import type { Fx } from '../data/boj';
import type { Foe } from '../data/rules';
import type { Npc } from './people';
import { lerp } from '../core/rng';
export type USt = 'klid' | 'sedi' | 'bloudi' | 'zira' | 'zly' | 'mrtvy';
export class Unit {
  a: Actor;
  px: number;
  pz: number;
  ry = 0;
  tr = 0;
  path: P2[] = [];
  spd = 3.2;
  hp = 1;
  max = 1;
  ap = 0;
  st: USt = 'klid';
  t = 0;
  slow = 0;
  foe?: Foe;
  npc?: Npc;
  greet = 0;
  /** do kdy se nezlobí, že ho hráč předběhl */ predb = 0;
  /** do kdy spí (uspaný plynem) */ spi = 0;
  home?: P2[];
  seen = false;
  busyT = 0;
  vis = true;
  run = false;
  moving = false;
  angry = false;
  /** nezaútočí první: frakce, ke které patří, má hráče ráda */ pritel = false;
  /** pán kraje a jeho lidé: až hráče uvidí, nejdřív promluví */ rec = false;
  lure?: P2;
  hurt = 0;
  k = 1;
  elite = 0;
  name = '';
  /** účinky v boji: kolik kol ještě */ fx: Partial<Record<Fx, number>> = {};
  /** morálka 0–100 */ mor = 100;
  /** parťák, kterému postava patří */ crew?: Crew;
  /** přišel o zbraň */ bez = false;
  /** domovní řád silného soupeře; zn = hráč ho už zná */ rad?: string;
  zn = false;
  /** co chystá na příští tah (hráč to vidí a může uhnout) */ plan?: { t: 'hod' | 'mir'; x: number; z: number };
  uteka = false;
  /** kolik kol už utíká */ behu = 0;
  uhnul = 0;
  /** Je na nájezdu: jde po strojích, ne po lidech. */ raid?: {
    t: number;
    m: Mach | null;
    home: P2;
    flee: boolean;
    bad: number;
    loot?: St;
    /** přimrzlý ještě tolik sekund */ led?: number;
    /** kolikrát už přimrzl */ zm?: number;
    /** jde do domu: 1 cestou, 2 páčí dveře */ dum?: number;
    /** stroje, ke kterým se nedostane */ ne?: Set<number>;
  };
  /** hlídač stojí na téhle věži */ vez?: Mach;
  constructor(
    public id: string,
    look: Look,
    public x: number,
    public z: number,
    public y: number,
    public side: 'ja' | 'zly' | 'npc' | 'druh',
    mask = false
  ) {
    this.a = makeActor(look, { mask, detail: 1 });
    this.px = x + 0.5;
    this.pz = z + 0.5;
    this.place();
  }
  place() {
    this.a.root.position.set(this.px, this.y, this.pz);
    this.a.root.rotation.y = this.ry;
  }
  at(x: number, z: number, y = this.y) {
    this.x = x;
    this.z = z;
    this.px = x + 0.5;
    this.pz = z + 0.5;
    this.y = y;
    this.path = [];
    this.moving = false;
    this.place();
  }
  face(x: number, z: number) {
    this.tr = Math.atan2(x + 0.5 - this.px, z + 0.5 - this.pz);
  }
  /** Posune se po cestě; pro každou novou dlaždici zavolá on(). */
  tick(dt: number, on?: (u: Unit) => void) {
    if (this.st === 'mrtvy') {
      this.a.update(dt);
      return;
    }
    let left = this.spd * dt * SPD.k;
    while (left > 0 && this.path.length) {
      const [x, z] = this.path[0],
        dx = x + 0.5 - this.px,
        dz = z + 0.5 - this.pz,
        d = Math.hypot(dx, dz);
      if (d <= left + 1e-4) {
        this.px = x + 0.5;
        this.pz = z + 0.5;
        this.x = x;
        this.z = z;
        this.path.shift();
        left -= d;
        on?.(this);
      } else {
        this.px += (dx / d) * left;
        this.pz += (dz / d) * left;
        this.tr = Math.atan2(dx, dz);
        left = 0;
      }
    }
    const mv = this.path.length > 0;
    if (mv !== this.moving) {
      this.moving = mv;
      this.play(mv ? (this.run ? 'run' : 'walk') : this.st === 'sedi' ? 'sit' : 'idle');
    }
    let d = this.tr - this.ry;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    this.ry += d * Math.min(1, dt * 11);
    this.place();
    this.a.root.visible = this.vis;
    if (this.vis) this.a.update(dt);
  }
  play(a: Anim, o?: { speed?: number; once?: () => void }) {
    this.a.play(a, {
      speed:
        a === 'walk'
          ? this.spd / (this.a.look.kind === 'najemnik' ? 0.9 : this.a.look.kind === 'clovek' ? 1.5 : 1.6)
          : a === 'run'
            ? this.spd / 3.6
            : 1,
      ...o
    });
  }
  anim(a: Anim): Promise<void> {
    if (SPD.sim) return Promise.resolve();
    return new Promise(r => {
      let d = false;
      const f = () => {
        if (!d) {
          d = true;
          r();
        }
      };
      this.play(a, { once: f });
      setTimeout(f, 1600 / SPD.k);
    });
  }
  goto(p: P2[]) {
    if (SPD.sim && p.length === 1) return this.at(p[0][0], p[0][1]);
    this.path = p;
    if (p.length && this.moving) this.play(this.run ? 'run' : 'walk');
  }
  dist(o: { x: number; z: number }) {
    return Math.max(Math.abs(o.x - this.x), Math.abs(o.z - this.z));
  }
  get head(): [number, number, number] {
    return [
      this.px,
      this.y + (this.st === 'mrtvy' || (this.a.look.kind !== 'clovek' && this.a.look.kind !== 'najemnik') ? 0.9 : this.st === 'sedi' ? 1.45 : 2.0),
      this.pz
    ];
  }
  dispose() {
    this.a.dispose();
  }
}
/** Zrychlení pro zkušebního robota. sim = nečeká na pohyb ani na animace. */ export const SPD = { k: 1, sim: false };
let kroku = 0;
export const wait = (ms: number) => (SPD.sim && ++kroku % 50 ? Promise.resolve() : new Promise<void>(r => setTimeout(r, ms / SPD.k)));
export { lerp };

// Obrazové efekty v boji: kouř, oheň, výbuch, kruh pod chystanou ránou. Pravidla (kdo je v kouři a v ohni) počítá taky.
import * as THREE from 'three';
import type { Game } from './game';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { zahod } from '../render/uklid';
import { DOSAH_HODU, ZARE } from '../data/boj';
import { ITEMS } from '../data/items';
import type { Unit } from './units';
let TEX: THREE.Texture | null = null;
const chuchvalec = () => {
  if (TEX) return TEX;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * 6.28,
      r = Math.random() * 30,
      R = 14 + Math.random() * 26,
      px = 64 + Math.cos(a) * r,
      py = 64 + Math.sin(a) * r,
      g = x.createRadialGradient(px, py, 0, px, py, R);
    g.addColorStop(0, 'rgba(255,255,255,.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  }
  return (TEX = new THREE.CanvasTexture(c));
};
interface Oblak {
  x: number;
  z: number;
  r: number;
  kol: number;
  g: THREE.Group;
}
interface Plamen {
  x: number;
  z: number;
  kol: number;
  g: THREE.Group;
  L: any;
}
export class Efekty {
  kourim: Oblak[] = [];
  hori: Plamen[] = [];
  private plany = new Map<Unit, THREE.Object3D>();
  constructor(public G: Game) {}
  private ohenM?: THREE.Material;
  private sprajt(col: number, op: number) {
    return new THREE.Sprite(new THREE.SpriteMaterial({ map: chuchvalec(), color: col, transparent: true, opacity: op, depthWrite: false }));
  }
  kour(x: number, z: number, r: number, kol: number, col = 0xb9bcb8) {
    const g = new THREE.Group(),
      y = this.G.lvl.y;
    for (let i = 0; i < 16; i++) {
      const s = this.sprajt(col, 0.62),
        a = Math.random() * 6.28,
        d = Math.sqrt(Math.random()) * r * 0.8;
      s.position.set(x + 0.5 + Math.cos(a) * d, y + 0.5 + Math.random() * 1.3, z + 0.5 + Math.sin(a) * d);
      s.scale.setScalar(1.6 + Math.random() * 1.4);
      s.userData = { a: Math.random() * 6, v: 0.2 + Math.random() * 0.3 };
      g.add(s);
    }
    this.G.e.scene.add(g);
    this.kourim.push({ x, z, r, kol, g });
  }
  ohen(x: number, z: number, kol: number) {
    const g = new THREE.Group(),
      b = new GB(1);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + Math.random() * 0.6,
        d = i ? 0.35 + Math.random() * 0.75 : 0,
        v = (i ? 0.75 : 1.35) + Math.random() * 0.45;
      b.plamen(Math.cos(a) * d, -0.03, Math.sin(a) * d, v * 0.62, v, Math.random() * 19);
    }
    const m = new THREE.Mesh(b.build(), (this.ohenM ||= wmat({ grunge: 0 })));
    m.frustumCulled = false;
    m.position.set(x + 0.5, this.G.lvl.y, z + 0.5);
    g.add(m);
    const y = this.G.lvl.y;
    this.G.e.scene.add(g);
    const L = { x: x + 0.5, y: y + 1.2, z: z + 0.5, color: 0xff8a3a, int: 70, dist: 12, prio: 98, flicker: 0.6 };
    this.G.e.lamps.unshift(L as any);
    this.hori.push({ x, z, kol, g, L });
  }
  vybuch(x: number, z: number) {
    const L: any = { x: x + 0.5, y: this.G.lvl.y + 1.4, z: z + 0.5, color: 0xffc07a, int: 160, dist: 18, prio: 99 };
    this.G.e.lamps.unshift(L);
    setTimeout(() => (this.G.e.lamps = this.G.e.lamps.filter(l => l !== L)), 140);
    this.kour(x, z, 1.4, 1, 0x8a8580);
  }
  zar(x: number, z: number) {
    const L: any = { x: x + 0.5, y: this.G.lvl.y + 1.8, z: z + 0.5, color: 0xffe8d0, int: 220, dist: 24, prio: 99 };
    this.G.e.lamps.unshift(L);
    setTimeout(() => (this.G.e.lamps = this.G.e.lamps.filter(l => l !== L)), 700);
  }
  vOhni(x: number, z: number) {
    return this.hori.some(o => Math.hypot(o.x - x, o.z - z) < 1.5 && this.G.lvl.los([o.x, o.z], [x, z]));
  }
  /** Jde pohled z a do b přes kouř? */
  vKouri(ax: number, az: number, bx: number, bz: number) {
    return this.kourim.some(o => {
      if (o.g.userData.dekor) return false;
      const dx = bx - ax,
        dz = bz - az,
        l = dx * dx + dz * dz || 1,
        t = Math.max(0, Math.min(1, ((o.x - ax) * dx + (o.z - az) * dz) / l));
      if (Math.hypot(ax + dx * t - o.x, az + dz * t - o.z) >= o.r * 0.9) return false;
      // kouř neprojde zdí: na dráze střely musí být místo, kam se k ní opravdu dostal
      const n = Math.ceil(Math.sqrt(l) * 2) || 1;
      for (let i = -1; i <= n; i++) {
        const k = i < 0 ? t : i / n,
          x = ax + dx * k,
          z = az + dz * k;
        if (Math.hypot(x - o.x, z - o.z) < o.r * 0.9 && this.G.lvl.los([o.x, o.z], [Math.round(x), Math.round(z)], true)) return true;
      }
      return false;
    });
  }
  /** Červený kruh pod místem, kam dopadne chystaná rána, nebo čára od odstřelovače. */
  plan(u: Unit) {
    this.zrusPlan(u);
    const p = u.plan!,
      y = this.G.lvl.y + 0.07,
      m = new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    let o: THREE.Object3D;
    if (p.t !== 'mir') {
      // kruh ukazuje, kam až to doopravdy sahá: každá lahev jinam
      const r = p.t === 'hod' ? DOSAH_HODU[ITEMS[u.foe!.hod || 'molotov'].hod!] : p.t === 'zare' ? ZARE - 0.2 : 1.1;
      o = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.2, 40).rotateX(-Math.PI / 2), m);
      o.position.set(p.x + 0.5, y, p.z + 0.5);
    } else {
      o = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 1).rotateX(-Math.PI / 2), m);
      this.cara(u, o);
    }
    this.G.e.scene.add(o);
    this.plany.set(u, o);
  }
  /** Čára vede vždycky na toho, koho má odstřelovač na mušce, i když se hne. Kdo se mu schová, na toho přestane ukazovat. */
  private cara(u: Unit, o: THREE.Object3D) {
    const p = u.plan!,
      c = p.na;
    if (c) [p.x, p.z] = [c.x, c.z];
    const [x, z] = c ? [c.px, c.pz] : [p.x + 0.5, p.z + 0.5];
    o.position.set((u.px + x) / 2, this.G.lvl.y + 0.97, (u.pz + z) / 2);
    o.rotation.y = Math.atan2(x - u.px, z - u.pz);
    o.scale.z = Math.max(0.01, Math.hypot(x - u.px, z - u.pz));
    o.visible = !c || (c.st !== 'mrtvy' && this.G.lvl.los([u.x, u.z], [c.x, c.z], true));
  }
  zrusPlan(u: Unit) {
    zahod(this.plany.get(u));
    this.plany.delete(u);
  }
  /** Konec kola: kouř řídne, oheň dohořívá. */
  kolo() {
    for (const o of [...this.kourim])
      if (--o.kol <= 0) {
        zahod(o.g);
        this.kourim.splice(this.kourim.indexOf(o), 1);
      }
    for (const o of [...this.hori])
      if (--o.kol <= 0) {
        zahod(o.g);
        this.G.e.lamps = this.G.e.lamps.filter(l => l !== o.L);
        this.hori.splice(this.hori.indexOf(o), 1);
      }
  }
  tick() {
    const t = performance.now() / 1000;
    for (const o of this.kourim)
      for (const s of o.g.children as THREE.Sprite[]) {
        s.material.rotation = Math.sin(t * s.userData.v + s.userData.a) * 0.6;
        s.position.y += Math.sin(t * 0.8 + s.userData.a) * 0.0012;
      }
    for (const [u, o] of this.plany) if (u.plan?.t === 'mir') this.cara(u, o);
    for (const o of this.plany.values()) ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.25 * Math.sin(t * 6);
  }
  konec() {
    for (const o of [...this.kourim, ...this.hori]) zahod(o.g);
    const L = new Set(this.hori.map(o => o.L));
    this.G.e.lamps = this.G.e.lamps.filter(l => !L.has(l));
    this.kourim = [];
    this.hori = [];
    for (const u of [...this.plany.keys()]) this.zrusPlan(u);
  }
}

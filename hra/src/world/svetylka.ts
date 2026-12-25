// Světla v mlze: pochodně, baterky, oči, auto bez světel, něco, co jen pluje. Jen znamení, nikomu neublíží a nikdo je nechytí.
import * as THREE from 'three';
import type { Game } from '../game/game';
import type { Lamp } from '../render/engine';
import { SPD, type Unit } from '../game/units';
import { uDivu } from '../game/strach';

export type Pohyb = 'plapola' | 'baterky' | 'oci' | 'auto' | 'pluje';
let TEX: THREE.Texture | null = null;
/** Měkká tečka; oči mají místo ní dvě ostré vedle sebe. */
function tecka(): THREE.Texture {
  if (TEX) return TEX;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!,
    g = x.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.16, 'rgba(255,255,255,.85)');
  g.addColorStop(0.42, 'rgba(255,255,255,.2)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return (TEX = new THREE.CanvasTexture(c));
}
interface Jedno {
  s: THREE.Sprite[];
  l?: Lamp;
  x: number;
  z: number;
  y: number;
  f: number;
  /** kam se zrovna sune */ cx: number;
  cz: number;
  /** kolik z něj zbývá, když už ho nikdo nenese */ k?: number;
}
let bezi: Svetylka | null = null;
export class Svetylka {
  private L: Jedno[] = [];
  private t = 0;
  private a = 0;
  private cil = 1;
  private raf = 0;
  private grp = new THREE.Group();
  constructor(
    private G: Game,
    private druh: Pohyb,
    barva: string,
    kolik: number,
    P: [number, number][],
    /** kdo světla nese; bez toho popocházejí kolem svého místa */ private nosi?: Unit[]
  ) {
    bezi?.zhasni(true);
    bezi = this;
    const c = new THREE.Color(barva),
      vel = { plapola: 0.95, baterky: 1.25, oci: 0.2, auto: 0.72, pluje: 1.7 }[druh],
      mat = () =>
        new THREE.SpriteMaterial({
          map: tecka(),
          color: c,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false
        });
    for (let i = 0; i < kolik; i++) {
      const [px, pz] = P[i % P.length],
        x = px + (Math.random() - 0.5) * (P.length > 1 ? 1.2 : 5),
        z = pz + (Math.random() - 0.5) * (P.length > 1 ? 1.2 : 5),
        dve = druh === 'oci' || druh === 'auto',
        s = [new THREE.Sprite(mat())];
      if (dve) s.push(new THREE.Sprite(mat()));
      for (const q of s) {
        q.scale.setScalar(vel);
        q.renderOrder = 46;
        this.grp.add(q);
      }
      const j: Jedno = { s, x, z, y: { plapola: 1.75, baterky: 1.25, oci: 0.55, auto: 0.8, pluje: 1.3 }[druh], f: Math.random() * 9, cx: x, cz: z };
      // do mlhy svítí jen pár z nich, zbytek stačí jako tečka
      if (i < 3 && druh !== 'oci') {
        j.l = { x, y: j.y + 0.3, z, color: c.getHex(), int: 0, dist: druh === 'pluje' ? 7 : 9, flicker: druh === 'plapola' ? 0.4 : 0 };
        G.e.lamps.push(j.l);
      }
      this.L.push(j);
    }
    G.e.scene.add(this.grp);
    let n = performance.now();
    const krok = () => {
      const m = performance.now();
      if (!this.tick(Math.min(0.06, (m - n) / 1000))) return;
      n = m;
      this.raf = requestAnimationFrame(krok);
    };
    this.raf = requestAnimationFrame(krok);
  }
  private tick(dt: number): boolean {
    const G = this.G;
    this.t += dt;
    this.a += (this.cil - this.a) * Math.min(1, dt * (this.cil ? 1.1 : 2.6));
    if ((this.cil === 0 && this.a < 0.02) || G.floor || !G.me) {
      this.zhasni(true);
      return false;
    }
    const cam = G.e.cam,
      vpravo = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    let zije = 0;
    for (const [i, j] of this.L.entries()) {
      const t = this.t + j.f,
        u = this.nosi?.[i];
      if (u) {
        // kdo padl, tomu světlo dohoří na zemi; kdo utekl, ten si ho odnesl
        const pryc = u.st === 'mrtvy';
        if (!pryc && !G.units.includes(u)) j.k = Math.max(0, (j.k ?? 1) - dt * 1.6);
        else if (pryc) {
          j.k = Math.max(0, (j.k ?? 1) - dt * 0.22);
          j.y += (0.16 - j.y) * Math.min(1, dt * 7);
        } else [j.x, j.z] = [u.px + Math.cos(u.a.root.rotation.y) * 0.34, u.pz - Math.sin(u.a.root.rotation.y) * 0.34];
        if ((j.k ?? 1) > 0) zije++;
        [j.cx, j.cz] = [j.x, j.z];
      }
      // pomalu popocházejí; oči přebíhají rychle a pak zase stojí
      if (Math.hypot(j.cx - j.x, j.cz - j.z) < 0.15 && Math.random() < dt * (this.druh === 'oci' ? 0.5 : 0.22)) {
        const r = this.druh === 'auto' ? 0.4 : 2.6,
          b = Math.random() * 6.283;
        j.cx = j.x + Math.cos(b) * r;
        j.cz = j.z + Math.sin(b) * r;
      }
      const v = { plapola: 0.7, baterky: 0.9, oci: 5, auto: 0.5, pluje: 0.35 }[this.druh] * dt,
        d = Math.hypot(j.cx - j.x, j.cz - j.z) || 1;
      if (d > v) {
        j.x += ((j.cx - j.x) / d) * v;
        j.z += ((j.cz - j.z) / d) * v;
      }
      let sila = j.k ?? 1,
        y = j.y;
      if (this.druh === 'plapola') {
        sila *= 0.72 + 0.28 * Math.sin(t * 11) * Math.sin(t * 7.3);
        y += Math.sin(t * 4) * 0.05;
      } else if (this.druh === 'baterky') sila *= u ? 0.75 + 0.25 * Math.sin(t * 1.7) : Math.pow(Math.max(0, Math.sin(t * 0.8)), 3) + 0.08;
      else if (this.druh === 'oci') sila *= Math.sin(t * 1.3) > 0.985 || Math.sin(t * 0.37) > 0.9 ? 0 : 1;
      else if (this.druh === 'auto') sila *= 0.5 + 0.12 * Math.sin(t * 23);
      else {
        sila *= 0.45 + 0.3 * Math.sin(t * 0.9);
        y += Math.sin(t * 0.6) * 0.5;
      }
      const roz = this.druh === 'oci' ? 0.085 : this.druh === 'auto' ? 0.72 : 0;
      j.s.forEach((q, i) => {
        const o = (i ? 1 : -1) * roz;
        q.position.set(j.x + vpravo.x * o, y, j.z + vpravo.z * o);
        (q.material as THREE.SpriteMaterial).opacity = this.a * sila;
      });
      if (j.l) {
        j.l.x = j.x;
        j.l.z = j.z;
        j.l.y = y + 0.3;
        j.l.int = this.a * sila * { plapola: 10, baterky: 8, oci: 0, auto: 2.4, pluje: 5 }[this.druh];
      }
    }
    if (this.nosi && !zije) this.cil = 0;
    return true;
  }
  /** Zmizí pomalu, nebo hned. */
  zhasni(hned = false) {
    this.cil = 0;
    if (!hned) return;
    cancelAnimationFrame(this.raf);
    this.grp.removeFromParent();
    for (const j of this.L) {
      for (const q of j.s) q.material.dispose();
      const i = j.l ? this.G.e.lamps.indexOf(j.l) : -1;
      if (i >= 0) this.G.e.lamps.splice(i, 1);
    }
    this.L = [];
    if (bezi === this) bezi = null;
  }
}
/** Místa na kraji obrazu, kde je volno a hráč tam vidí: odtud se dívá tma. */
export function naKraji(G: Game, n = 1, odKoho?: [number, number]): [number, number][] {
  const e = G.e,
    me = G.me,
    L = G.lvl,
    o: [number, number, number][] = [];
  for (let k = 0; k < 220; k++) {
    const a = Math.random() * 6.283,
      d = 9 + Math.random() * 22,
      x = Math.round(me.x + Math.cos(a) * d),
      z = Math.round(me.z + Math.sin(a) * d);
    if (!L.in(x, z) || !L.free(x, z) || uDivu(G, x, z, 13)) continue;
    const p = e.worldToScreen(x, 1, z),
      u = p.x / e.w,
      v = p.y / e.h;
    // dole je lišta, nahoře ukazatele: nejlíp je to vidět na bocích a v horní třetině
    if (u < 0.04 || u > 0.96 || v < 0.1 || v > 0.72) continue;
    const kraj = Math.min(u, 1 - u, v * 1.2);
    if (kraj > 0.24) continue;
    const s = odKoho ? Math.hypot(x - odKoho[0], z - odKoho[1]) * 0.05 : 0;
    o.push([x, z, kraj + s + Math.random() * 0.05]);
  }
  o.sort((a, b) => a[2] - b[2]);
  if (!o.length) return [];
  // drží pohromadě: kdo jde, ten jde z jedné strany
  const [x0, z0] = o[0];
  return o
    .filter(([x, z]) => Math.hypot(x - x0, z - z0) < 7)
    .slice(0, Math.max(1, n))
    .map(([x, z]) => [x, z]);
}
/** Rozsvítí světýlka na kraji obrazu. Vrátí null, když není kde nebo je hráč uvnitř. */
export function svetylka(G: Game, druh: Pohyb, barva: string, kolik: number, odKoho?: [number, number]): Svetylka | null {
  if (SPD.sim || G.floor || !G.me) return null;
  const P = naKraji(G, Math.min(4, kolik), odKoho);
  return P.length ? new Svetylka(G, druh, barva, kolik, P) : null;
}
/** Světla v rukou (nebo v očích) těch, kdo jdou na dvůr: ve tmě je vidět dřív než oni. */
export function neseSvetla(G: Game, druh: Pohyb, barva: string, U: Unit[]) {
  if (SPD.sim || G.floor || !U.length) return;
  new Svetylka(
    G,
    druh,
    barva,
    U.length,
    U.map(u => [u.px, u.pz]),
    U
  );
}
export const zhasniSvetylka = () => bezi?.zhasni();

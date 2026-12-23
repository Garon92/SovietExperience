// Vozidla na ulici: hráčova auta i vraky stojí tam, kde opravdu jsou, s vylepšeními a nákladem.
import * as THREE from 'three';
import type { Estate } from './estate';
import type { P2 } from './level';
import { GB } from '../render/geo';
import { rng, hash } from '../core/rng';
import { AUTA3D, DEF_AUTA, SVETLA_AUTA } from './auta3d';
export interface Vuz {
  id: string;
  t: string;
  st: number;
  up: string[];
  vrak?: 1;
  /** naloženo 0–1 */ nak: number;
}
export interface Stani extends Vuz {
  x: number;
  z: number;
  ry: number;
  /** obsazené dlaždice */ cs: number[];
  mesh: THREE.Mesh;
  k: string;
}
export class Vozy {
  root = new THREE.Group();
  L = new Map<string, Stani>();
  constructor(
    public E: Estate,
    private mat: THREE.Material,
    /** kde bydlí hráč, ať mu auta stojí u domu */ private dum: P2 | null
  ) {}
  /** Volný obdélník kolem bodu, od nejbližšího. */
  private misto(a: P2, w: number, d: number, me: P2, R: number): { x: number; z: number; ry: number } | null {
    const L = this.E.lvl,
      ven = this.E.entries.map(e => e.out),
      ok = (x0: number, z0: number, W: number, D: number) => {
        for (let z = z0 - 1; z <= z0 + D; z++)
          for (let x = x0 - 1; x <= x0 + W; x++) {
            if (!L.in(x, z) || x < 3 || z < 3 || x > L.w - 4 || z > L.h - 4) return false;
            const i = L.i(x, z);
            if (L.solid[i]) return false;
            if (Math.abs(x - me[0]) < 1.5 && Math.abs(z - me[1]) < 1.5) return false;
          }
        return !ven.some(o => o[0] > x0 - 4 && o[0] < x0 + W + 4 && o[1] > z0 - 4 && o[1] < z0 + D + 4);
      };
    for (let r = 0; r < R; r++)
      for (let k = 0; k < Math.max(1, r * 8); k++) {
        const u = (k / Math.max(1, r * 8)) * Math.PI * 2,
          x = Math.round(a[0] + Math.cos(u) * r),
          z = Math.round(a[1] + Math.sin(u) * r);
        if (ok(x - (w >> 1), z - (d >> 1), w, d)) return { x: x - (w >> 1) + w / 2, z: z - (d >> 1) + d / 2, ry: 0 };
        if (w < 16 && ok(x - (d >> 1), z - (w >> 1), d, w)) return { x: x - (d >> 1) + d / 2, z: z - (w >> 1) + w / 2, ry: -Math.PI / 2 };
      }
    return null;
  }
  /** Srovná ulici se skutečností: co odjelo, zmizí, co přijelo, zaparkuje. Vrátí true, když se něco změnilo. */
  srovnej(V: Vuz[], me: P2): boolean {
    let zmena = false;
    const lvl = this.E.lvl,
      pryc = (s: Stani) => {
        for (const i of s.cs) lvl.solid[i] = lvl.low[i] = 0;
        s.mesh.removeFromParent();
        s.mesh.geometry.dispose();
        this.L.delete(s.id);
        zmena = true;
      };
    for (const s of [...this.L.values()]) if (!V.some(v => v.id === s.id)) pryc(s);
    const S0 = this.E.spots,
      kde = (t: string): P2 | null => {
        const s = S0.find(s => s.t === t);
        return s ? [Math.round(s.x), Math.round(s.z)] : null;
      },
      vjezd: P2 | null = this.E.auto ? [Math.round(this.E.auto.x), Math.round(this.E.auto.z)] : null;
    for (const v of V) {
      const k = `${v.t}|${Math.round(v.st / 12)}|${v.up.join()}|${v.vrak || 0}|${Math.round(v.nak * 4)}`,
        s = this.L.get(v.id);
      if (s && s.k === k) continue;
      const d = DEF_AUTA[v.t];
      if (!d) continue;
      let p: { x: number; z: number; ry: number } | null = s || null,
        cs = s?.cs || [];
      if (s) {
        s.mesh.removeFromParent();
        s.mesh.geometry.dispose();
      } else {
        const A = (
            v.t === 'vlak'
              ? [kde('nadrazi'), kde('tovarna'), vjezd]
              : v.t === 'lod'
                ? [kde('pristav'), kde('nadrazi'), vjezd]
                : v.t === 'an2'
                  ? [kde('letiste'), kde('hriste'), vjezd, kde('ranni')]
                  : v.vrak
                    ? [kde('garaze'), kde('silnice'), vjezd, this.dum]
                    : [this.dum, vjezd, kde('garaze'), kde('silnice')]
          ).filter(Boolean) as P2[],
          r = rng(hash(v.id + v.t));
        for (const a of A) if ((p = this.misto([a[0] + r.int(-3, 3), a[1] + r.int(3, 8)], d.w, d.d, me, 26))) break;
        if (!p) continue;
        const [W, D] = p.ry ? [d.d, d.w] : [d.w, d.d];
        cs = [];
        for (let z = 0; z < D; z++)
          for (let x = 0; x < W; x++) {
            const i = lvl.i(Math.round(p.x - W / 2) + x, Math.round(p.z - D / 2) + z);
            cs.push(i);
            lvl.solid[i] = 1;
            lvl.low[i] = d.h < 1.3 ? 1 : 0;
          }
      }
      const g = new GB(hash(v.id));
      g.r = rng(hash(v.id));
      AUTA3D[v.t](g, rng(hash(v.id) + 1), { st: v.st, up: v.up, vrak: !!v.vrak, nak: v.nak, on: false });
      const m = new THREE.Mesh(g.build(), this.mat);
      m.position.set(p!.x, 0, p!.z);
      m.rotation.y = p!.ry;
      m.castShadow = m.receiveShadow = true;
      this.root.add(m);
      this.L.set(v.id, { ...v, x: p!.x, z: p!.z, ry: p!.ry, cs, mesh: m, k });
      zmena = true;
    }
    return zmena;
  }
  /** Vozidlo pod dlaždicí. */
  na(x: number, z: number): Stani | null {
    const i = this.E.lvl.i(x, z);
    for (const s of this.L.values()) if (s.cs.includes(i)) return s;
    return null;
  }
  dispose() {
    for (const s of this.L.values()) s.mesh.geometry.dispose();
    this.L.clear();
    this.root.removeFromParent();
  }
}
void SVETLA_AUTA;

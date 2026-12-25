// POZOR, PROZRAZUJE: jak je nájezd vidět: kdo jde, nese světlo, a kdo si jede pro stroj, má za plotem náklaďák bez světel.
import * as THREE from 'three';
import type { Game } from '../game/game';
import type { P2 } from './level';
import { GB } from '../render/geo';
import { rng } from '../core/rng';
import { SPD } from '../game/units';
import { AUTA3D, DEF_AUTA } from './auta3d';

let stoji: { m: THREE.Mesh; smer: number } | null = null;
/** Rovný kus země pro náklaďák co nejblíž místu, odkud přišli. */
function plac(G: Game, [ox, oz]: P2, w: number, d: number): { x: number; z: number; ry: number } | null {
  const L = G.lvl,
    ok = (x0: number, z0: number, W: number, D: number) => {
      for (let z = z0; z < z0 + D; z++) for (let x = x0; x < x0 + W; x++) if (!L.in(x, z) || !L.free(x, z)) return false;
      return true;
    };
  for (let r = 2; r < 13; r++)
    for (let k = 0; k < r * 6; k++) {
      const u = (k / (r * 6)) * 6.283,
        x = Math.round(ox + Math.cos(u) * r),
        z = Math.round(oz + Math.sin(u) * r);
      if (ok(x - (w >> 1), z - (d >> 1), w, d)) return { x: x - (w >> 1) + w / 2, z: z - (d >> 1) + d / 2, ry: 0 };
      if (ok(x - (d >> 1), z - (w >> 1), d, w)) return { x: x - (d >> 1) + d / 2, z: z - (w >> 1) + w / 2, ry: -Math.PI / 2 };
    }
  return null;
}
function vuz(G: Game, nak: number): THREE.Mesh {
  const g = new GB('nakladak-najezd');
  AUTA3D.zil(g, rng(7), { st: 34, up: [], vrak: false, nak, on: false } as any);
  const m = new THREE.Mesh(g.build(), (G as any).view.pm);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Přijeli: vůz stojí potmě kousek od místa, odkud jdou. */
export function prijelVuz(G: Game, od: P2, kDvoru: P2) {
  odklidVuz();
  if (SPD.sim) return;
  const D = DEF_AUTA.zil,
    p = plac(G, od, D.w, D.d);
  if (!p) return;
  const m = vuz(G, 0);
  m.position.set(p.x, 0, p.z);
  // čumákem pryč od dvora: chtějí být rychle pryč
  const pryc = p.ry ? kDvoru[1] - p.z > 0 : kDvoru[0] - p.x > 0;
  m.rotation.y = p.ry + (pryc ? Math.PI : 0);
  (G as any).view.root.add(m);
  stoji = { m, smer: m.rotation.y };
}
/** Odjíždějí, případně s nákladem. Pár vteřin je ještě vidět a pak ho vezme tma. */
export function odjelVuz(G: Game, nalozeno: boolean) {
  const s = stoji;
  if (!s) return;
  stoji = null;
  if (nalozeno) {
    const m = vuz(G, 1);
    m.position.copy(s.m.position);
    m.rotation.copy(s.m.rotation);
    s.m.parent?.add(m);
    zahod(s.m);
    s.m = m;
  }
  const dx = Math.cos(s.smer),
    dz = -Math.sin(s.smer),
    t0 = performance.now();
  let pred = t0;
  const krok = () => {
    const t = performance.now(),
      sek = (t - t0) / 1000,
      dt = Math.min(0.06, (t - pred) / 1000);
    pred = t;
    if (sek > 4.5 || !s.m.parent || G.floor) return zahod(s.m);
    const v = Math.min(9, sek * 3.4) * dt;
    s.m.position.x += dx * v;
    s.m.position.z += dz * v;
    s.m.position.y = Math.abs(Math.sin(sek * 13)) * 0.03;
    requestAnimationFrame(krok);
  };
  requestAnimationFrame(krok);
}
function zahod(m: THREE.Mesh) {
  m.removeFromParent();
  m.geometry.dispose();
}
export function odklidVuz() {
  if (stoji) zahod(stoji.m);
  stoji = null;
}

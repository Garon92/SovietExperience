// Světlo pod lampou je v noci vidět zdálky. Kdo jím projde za hráčovým dohledem, z toho je černá postava a protáhlý stín.
// Je to jen obraz: kdo to je, se nepozná, nedá se na něj kliknout a na tom, kdo koho vidí, se nic nemění.
import * as THREE from 'three';
import { clamp } from '../core/state';
import type { Game } from './game';
import { dohled } from './nebe';
import type { Unit } from './units';

/** Od jaké tmy se stíny kreslí, jak blízko u lampy a na kolik polí jsou vidět. */
const TMA = 0.55,
  U_LAMPY = 5.5,
  DOSAH = 16,
  /** hlava postavy */ VYSKA = 1.75,
  SILA = 0.62;
type Lampa = { x: number; y: number; z: number; int: number };
/** Jak vysoko a jak dlouhé to je. Zvíře je nízké a jeho stín je u země. */
export type Tvar = { v: number; zvire?: boolean };
export const CLOVEK: Tvar = { v: VYSKA };
export const tvarStinu = (u: Pick<Unit, 'a'>): Tvar => {
  const k = u.a?.look?.kind;
  return !k || k === 'clovek' || k === 'najemnik' ? CLOVEK : { v: clamp(u.a.height || 0.7, 0.18, 1.5), zvire: true };
};
export interface Stin {
  /** směr od lampy */ dx: number;
  dz: number;
  /** jak daleko od nohou sahá */ d: number;
}
/** Nejbližší lampa nad hlavou, která na něj svítí. */
function lampa(L: Lampa[], x: number, z: number): Lampa | null {
  let n: Lampa | null = null,
    nd = U_LAMPY;
  for (const l of L) {
    if (l.y < 2.2 || l.int < 20) continue;
    const d = Math.hypot(l.x - x, l.z - z);
    if (d < nd) ((nd = d), (n = l));
  }
  return n;
}
/** Jaký stín by vrhal: kam, jak dlouhý a kde ho zastaví zeď. */
export function stinOd(G: Pick<Game, 'lvl'>, L: Lampa[], x: number, z: number, { v, zvire }: Tvar = CLOVEK): Stin | null {
  const l = lampa(L, x, z);
  if (!l) return null;
  const d = Math.hypot(x - l.x, z - l.z);
  // přímo pod sloupem je stín pod nohama
  if (d < 0.7) return null;
  const dx = (x - l.x) / d,
    dz = (z - l.z) / d,
    // trochu delší než doopravdy, aby se dal na dálku přečíst
    cely = clamp((1.7 * v * d) / Math.max(0.6, l.y - v), zvire ? 0.55 + v * 0.5 : 1.9, 6);
  let k = 0.3;
  for (; k < cely; k += 0.3) {
    const X = Math.floor(x + dx * k),
      Z = Math.floor(z + dz * k);
    if (!G.lvl.in(X, Z) || (G.lvl.solid[G.lvl.i(X, Z)] && !G.lvl.low[G.lvl.i(X, Z)])) break;
  }
  return k < Math.min(1, cely) ? null : { dx, dz, d: Math.min(k, cely) };
}
/**
 * Dlaždice, které v noci svítí zdálky: kruh pod lampou, na který je odsud vidět. Klíč je dlaždice, hodnota jak jasně.
 * Hra to používá jen pro obraz, do toho, co hráč opravdu vidí, se to nepočítá.
 */
export function kruhy(G: Pick<Game, 'lvl' | 'me' | 'city' | 'night'>): Map<number, number> {
  const M = new Map<number, number>(),
    R = DOSAH * dohled(),
    { lvl: L, me } = G;
  if (G.night() <= TMA) return M;
  for (const l of G.city.lamps) {
    if (l.y < 2.2 || l.int < 20 || Math.hypot(l.x - me.x, l.z - me.z) > R + 4) continue;
    for (let z = Math.floor(l.z - 5); z <= l.z + 5; z++)
      for (let x = Math.floor(l.x - 5); x <= l.x + 5; x++) {
        const d = Math.hypot(x + 0.5 - l.x, z + 0.5 - l.z);
        if (d > 5 || !L.in(x, z) || Math.hypot(x - me.x, z - me.z) > R || !L.los([me.x, me.z], [x, z])) continue;
        const i = L.i(x, z),
          v = d < 3 ? 0.9 : 0.9 - (d - 3) * 0.28;
        if (v > (M.get(i) || 0)) M.set(i, v);
      }
  }
  return M;
}
/** Je na něj od hráče vidět? Stačí kousek, ale mezi ním a hráčem nesmí být zeď. */
export function jeVidet(G: Game, s: Stin, x: number, z: number): boolean {
  const ja: [number, number] = [G.me.x, G.me.z],
    R = DOSAH * dohled();
  return [0.45, 0.75, 1].some(k => {
    const q: [number, number] = [Math.floor(x + s.dx * s.d * k), Math.floor(z + s.dz * s.d * k)];
    return Math.hypot(q[0] - ja[0], q[1] - ja[1]) <= R && G.lvl.in(...q) && G.lvl.los(ja, q);
  });
}
/** Koho stín prozradí: je naživu, hráč ho nevidí a není z jeho lidí. */
export const koho = (G: Game, u: Unit) => !u.vis && u.st !== 'mrtvy' && u.side !== 'druh' && !u.skryt;

const CERNA = new THREE.MeshBasicMaterial({ color: 0x050608 }),
  PUVODNI = new WeakMap<THREE.Mesh, THREE.Material | THREE.Material[]>();
/** Postava zčerná, nebo dostane zpátky své barvy. */
function obarvi(u: Unit, cerna: boolean) {
  u.obrys = cerna;
  u.a.root.traverse((q: any) => {
    if (!q.isMesh) return;
    if (cerna && q.material !== CERNA) (PUVODNI.set(q, q.material), (q.material = CERNA));
    else if (!cerna && q.material === CERNA) q.material = PUVODNI.get(q);
  });
}
let tex: THREE.CanvasTexture | null = null;
/** Obrys postavy, dole nohy, nahoře hlava. Ke konci se rozpíjí. */
function obrys(): THREE.CanvasTexture {
  if (tex) return tex;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.filter = 'blur(3px)';
  const cara = (w: number, ...b: number[]) => {
    g.lineWidth = w;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(b[0], b[1]);
    for (let i = 2; i < b.length; i += 2) g.lineTo(b[i], b[i + 1]);
    g.stroke();
  };
  cara(15, 38, 246, 42, 176, 46, 140);
  cara(15, 60, 246, 55, 176, 50, 140);
  cara(38, 48, 138, 48, 92);
  cara(12, 30, 84, 22, 118, 27, 146);
  cara(12, 66, 84, 74, 118, 69, 146);
  g.filter = 'blur(4px)';
  g.beginPath();
  g.ellipse(48, 46, 14, 18, 0, 0, 7);
  g.fill();
  // ke hlavě stín slábne
  g.filter = 'none';
  g.globalCompositeOperation = 'destination-in';
  const s = g.createLinearGradient(0, 0, 0, 256);
  s.addColorStop(0, '#0007');
  s.addColorStop(0.55, '#000c');
  s.addColorStop(1, '#000');
  g.fillStyle = s;
  g.fillRect(0, 0, 96, 256);
  return (tex = new THREE.CanvasTexture(c));
}
let texZ: THREE.CanvasTexture | null = null;
/** Něco nízkého na čtyřech nohách, z boku: dole nohy, nad nimi hřbet, vpravo hlava. Co to je, se z něj nepozná. */
function obrysZ(): THREE.CanvasTexture {
  if (texZ) return texZ;
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.filter = 'blur(4px)';
  const cara = (w: number, ...b: number[]) => {
    g.lineWidth = w;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(b[0], b[1]);
    for (let i = 2; i < b.length; i += 2) g.lineTo(b[i], b[i + 1]);
    g.stroke();
  };
  for (const [x, k] of [
    [48, -5],
    [62, 4],
    [118, -4],
    [131, 5]
  ])
    cara(9, x, 62, x + k, 122);
  cara(36, 54, 54, 92, 58, 126, 52);
  cara(20, 132, 46, 150, 32);
  cara(16, 152, 32, 170, 38);
  cara(8, 42, 46, 24, 54, 16, 70);
  g.filter = 'none';
  g.globalCompositeOperation = 'destination-in';
  const s = g.createLinearGradient(0, 0, 0, 128);
  s.addColorStop(0, '#0009');
  s.addColorStop(0.6, '#000d');
  s.addColorStop(1, '#000');
  g.fillStyle = s;
  g.fillRect(0, 0, 192, 128);
  return (texZ = new THREE.CanvasTexture(c));
}
interface Kus {
  m: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  a: number;
  s: Stin;
  t: Tvar;
  /** má být vidět */ chce: boolean;
}
const KUSY = new WeakMap<object, Map<Unit, Kus>>();
/** Ležící obdélník, který začíná u nohou a míří k −Z. */
const PLOCHA = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5);
let odpocet = 0;
export function tikStinu(G: Game, dt: number) {
  let M = KUSY.get(G.e.scene);
  if (!M) KUSY.set(G.e.scene, (M = new Map()));
  const jde = !G.floor && !!G.me && G.mode !== 'konec' && G.night() > TMA;
  if (!jde && !M.size) return;
  odpocet -= dt;
  const nove = odpocet <= 0;
  if (nove) odpocet = 0.12;
  const chce = new Set<Unit>();
  if (jde && nove)
    for (const u of G.units) {
      if (!koho(G, u) || Math.hypot(u.px - G.me.px, u.pz - G.me.pz) > DOSAH + 7) continue;
      const t = tvarStinu(u),
        s = stinOd(G, G.city.lamps, u.px, u.pz, t);
      if (!s || !jeVidet(G, s, u.px, u.pz)) continue;
      chce.add(u);
      obarvi(u, true);
      const k = M.get(u);
      if (k) k.s = s;
      else {
        const m = new THREE.Mesh(
          PLOCHA,
          new THREE.MeshBasicMaterial({
            map: t.zvire ? obrysZ() : obrys(),
            color: 0x000000,
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2
          })
        );
        m.renderOrder = 3;
        G.e.scene.add(m);
        M.set(u, { m, a: 0, s, t, chce: true });
      }
    }
  for (const [u, k] of M) {
    if (nove) k.chce = chce.has(u);
    if (u.obrys && (!k.chce || u.vis)) obarvi(u, false);
    // kdo vyjde ze tmy na oči, toho stín se rozplyne
    k.a = clamp(k.a + (k.chce && !u.vis ? dt * 2.2 : -dt * 3.2), 0, 1);
    if (!k.a && !k.chce) {
      k.m.removeFromParent();
      k.m.material.dispose();
      M.delete(u);
      continue;
    }
    k.m.material.opacity = SILA * k.a;
    k.m.position.set(u.px, 0.05, u.pz);
    // při chůzi se stín kývá ze strany na stranu
    const jdu = u.path.length ? Math.sin(performance.now() / 170) * 0.05 : 0;
    k.m.rotation.y = Math.atan2(-k.s.dx, -k.s.dz) + jdu;
    if (k.t.zvire) {
      // z boku je vidět celé, zepředu jen úzké; hlava míří tam, kam jde
      const bok = Math.sin(u.ry - k.m.rotation.y);
      k.m.scale.set((bok < 0 ? -1 : 1) * k.t.v * (0.75 + Math.abs(bok) * 1.1), 1, k.s.d);
    } else k.m.scale.set(0.95 + k.s.d * 0.09, 1, k.s.d);
  }
}

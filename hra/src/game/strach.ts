// Strach dřív, než se něco stane: lampy pohasnou, na kraji světla někdo stojí, zazvoní telefon. Samo o sobě to nikomu neublíží.
import { strana } from '../core/strana';
import * as THREE from 'three';
import type { Game } from './game';
import type { Lamp } from '../render/engine';
import { Unit } from './units';
import { podoba } from './podoba';
import { audio } from '../audio/audio';
import { clamp } from '../core/rng';
import { S } from '../core/state';

/** Kolikátá je to noc; počítá se od poledne do poledne. */
const noc = () => Math.floor((S.t - 720) / 1440);
/** Velké leknutí je jen jedno za noc. Kdo chce hráče vyděsit, zeptá se tady, a když to udělá, zavolá bylLek(). */
export const smiLek = () => S.lek !== noc();
export const bylLek = () => void (S.lek = noc());

let BLIK = -Infinity;
/** Baterka v ruce párkrát pohasne. Mění se jen to, jak svítí: zapnutá zůstane, a kdo ji mezitím zhasne nebo sundá, tomu se sama nerozsvítí. */
export const blikni = () => void (BLIK = performance.now());
/** Kolik světla baterka právě dává: 0 = zrovna pohasla. */
export const svitBaterky = () => {
  const t = performance.now() - BLIK;
  return t >= 1200 || (t >= 160 && t < 260) || (t >= 700 && t < 790) ? 1 : 0;
};
const PUV = new WeakMap<Lamp, number>();
/** Plynule změní sílu lampy na násobek té původní; s cukáním jako před prasknutím žárovky. */
function sila(l: Lamp, k: number, ms: number, cuka = false) {
  const z = PUV.get(l) ?? l.int,
    a = l.int,
    t0 = performance.now();
  PUV.set(l, z);
  const krok = () => {
    const q = Math.min(1, (performance.now() - t0) / ms);
    l.int = (a + (z * k - a) * q) * (cuka && q < 1 && Math.random() < 0.5 ? 0.12 : 1);
    if (q < 1) return void requestAnimationFrame(krok);
    l.int = z * k;
    if (k === 1) PUV.delete(l);
  };
  krok();
}
/** U věci, která ve městě ještě svítí, je bezpečno: někdo se o ni stará a tma k ní nemůže. */
export const uDivu = (G: Game, x: number, z: number, r = 11) => {
  const d = G.floor ? undefined : G.city?.div;
  return !!d && Math.hypot(x - d.x, z - d.z) < r;
};
const kolem = (G: Game, x: number, z: number, r: number) =>
  G.e.lamps
    .filter(l => !l.quiet && l.prio === undefined && Math.hypot(l.x - x, l.z - z) < r && !uDivu(G, l.x, l.z))
    .sort((a, b) => Math.hypot(b.x - x, b.z - z) - Math.hypot(a.x - x, a.z - z));
/** Lampy kolem zhasínají jedna po druhé, ta nejbližší poslední. Po `zpet` vteřinách zase naskočí; 0 = zůstane tma. Vrátí, za kolik ms je tma. */
export function zhasinej(G: Game, x: number, z: number, r = 28, zpet = 6): number {
  const L = kolem(G, x, z, r).slice(-14),
    d = Math.min(260, 1500 / Math.max(1, L.length));
  L.forEach((l, i) =>
    setTimeout(() => {
      sila(l, 0, 380, true);
      audio.sfx(i % 3 === 2 ? 'lek_zarovka' : 'pojistky', {
        vol: 0.1 + (0.35 * (i + 1)) / L.length,
        rate: 0.8,
        pan: clamp(strana(l.x - x, l.z - z) / 30, -0.7, 0.7)
      });
    }, i * d)
  );
  const hotovo = L.length * d + 380;
  if (zpet) setTimeout(() => L.forEach((l, i) => setTimeout(() => sila(l, 1, 700, true), i * 90)), hotovo + zpet * 1000);
  return hotovo;
}
/** Opačně: světla naskakují od nejbližšího dál, jak se místo probouzí. */
export function rozsvit(G: Game, x: number, z: number, r = 36, za = 0) {
  const L = kolem(G, x, z, r).reverse();
  for (const l of L) sila(l, 0, 1);
  L.forEach((l, i) =>
    setTimeout(
      () => {
        sila(l, 1, 600, true);
        if (i < 9) audio.sfx('light_on', { vol: 0.35, rate: 0.9 + i * 0.03, pan: clamp(strana(l.x - x, l.z - z) / 30, -0.7, 0.7) });
      },
      za + 60 + i * Math.min(320, 2600 / Math.max(1, L.length))
    )
  );
}
/** Světla se jen zachvějí. */
export function zachvej(G: Game, x: number, z: number, r = 24, ms = 700) {
  for (const l of kolem(G, x, z, r)) sila(l, 1, ms, true);
}
const CERNA = new THREE.MeshBasicMaterial({ color: 0x040506 });
/** Postava na kraji světla. Nehýbe se a dívá se. Kdo k ní jde, zjistí, že tam nikdo není. */
export function stin(G: Game, o: { d?: number; ms?: number } = {}): boolean {
  const me = G.me,
    D = o.d || 14,
    L = G.lvl;
  if (!me || G.floor || uDivu(G, me.px, me.pz)) return false;
  // nejradši nahoře v obraze, kde ji zakrývá nejmíň věcí
  const M: [number, number, number][] = [];
  for (let k = 0; k < 40; k++) {
    const a = -Math.PI * 0.75 + (k % 2 ? 1 : -1) * k * 0.055,
      x = Math.round(me.x + Math.cos(a) * D),
      z = Math.round(me.z + Math.sin(a) * D);
    if (L.free(x, z) && L.los([me.x, me.z], [x, z])) M.push([x, z, k]);
  }
  if (!M.length) return false;
  const [x, z] = M[0],
    u = new Unit('stin', podoba('maskovany', 7), x, z, 0, 'npc');
  u.a.root.traverse((q: any) => {
    if (q.isMesh) {
      q.material = CERNA;
      q.castShadow = false;
    }
  });
  u.ry = u.tr = Math.atan2(me.x - x, me.z - z);
  u.place();
  u.tick(0.016);
  G.e.scene.add(u.a.root);
  audio.sfx('lek_stin', { vol: 0.5, pan: clamp(strana(u.px - me.px, u.pz - me.pz) / 20, -0.7, 0.7) });
  const t0 = performance.now(),
    T = setInterval(() => {
      const d = Math.hypot(me.px - u.px, me.pz - u.pz),
        pryc = G.floor || G.mode === 'boj' || G.mode === 'konec' || !G.me;
      if (!pryc && d > D * 0.62 && performance.now() - t0 < (o.ms || 16000)) return;
      clearInterval(T);
      G.e.scene.remove(u.a.root);
      if (!pryc && d <= D * 0.62) {
        audio.sfx('breath', { vol: 0.5, rate: 0.7, pan: clamp(strana(u.px - me.px, u.pz - me.pz) / 20, -0.8, 0.8) });
        audio.srdce(0.8, 5);
      }
      u.dispose();
    }, 90);
  return true;
}

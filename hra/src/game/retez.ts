// Světelný řetěz na dětské raketě: šest pásů žárovek od země po špičku, každý ukazuje jeden signál z velínu.
// Hráč tak z ulice i z okna vidí, co se děje na dvoře, a nemusí nic otevírat.
import * as THREE from 'three';
import type { Hra } from './base';
import { cityS, type City } from '../core/state';
import type { Lamp } from '../render/engine';
import type { Estate, Prop } from '../world/estate';
import { SIGNALU } from './rizeni';
import { proudDoma } from './mojeulice';
import { zatemneno } from './svet';
import { tma } from './nebe';
import { audio } from '../audio/audio';

/** Co řetěz stojí: dvanáct párů žárovek a drát kolem celé rakety. */
export const CENA_RETEZU: [string, number][] = [
  ['zarovka', 12],
  ['drat', 8]
];
const NA_PAS = 12;
/** Obrys rakety: poloměr a výška. Stejný, jaký má její kostra. */
const OBRYS: [number, number][] = [
  [0.86, 0.5],
  [0.98, 1.15],
  [1.02, 1.95],
  [0.97, 2.8],
  [0.82, 3.6],
  [0.58, 4.35],
  [0.36, 4.85],
  [0.1, 5.6]
];
const polomer = (y: number) => {
  const i = Math.max(
    1,
    OBRYS.findIndex(q => q[1] >= y)
  );
  const [[a, b], [c, d]] = [OBRYS[i - 1], OBRYS[i]];
  return a + ((c - a) * (y - b)) / (d - b);
};
/** Kde na raketě visí která žárovka: každý pás obejde raketu jednou. */
export const ZAROVKY_R: [number, number, number][] = Array.from({ length: SIGNALU * NA_PAS }, (_, n) => {
  const t = n / (SIGNALU * NA_PAS - 1),
    y = 0.62 + t * 4.7,
    a = (n / NA_PAS) * Math.PI * 2,
    r = polomer(y) + 0.07;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
});

const raketa = (c: City, E?: Estate): Prop | undefined =>
  c.retez ? E?.props.find(p => p.ul?.[6] === c.retez && p.k === 'raketa' && !p.off) : undefined;
/** Dá se na tuhle raketu řetěz pověsit? Jen na vlastní, a až když je co ukazovat. */
export function chceRetez(p: Pick<Prop, 'k' | 'ul'>): boolean {
  const c = cityS();
  return p.k === 'raketa' && !!p.ul?.[6] && !c?.retez && !!c?.yard?.m.some(m => m.k === 'velin' && m.hp > 0);
}
/** Pověsí řetěz. Zaplatí se ze skladu i z batohu jako každá stavba. */
export function povesRetez(G: Hra, p: Prop): boolean {
  if (!chceRetez(p) || !G.can(CENA_RETEZU)) return false;
  G.pay(CENA_RETEZU);
  G.c.retez = p.ul![6];
  videl = -1;
  return true;
}
/** Které pásy právě svítí, bit po bitu. Bez proudu v domě a při zatemnění žádný. */
export const pasy = (G: Hra): number => (G.c.retez && G.yard && proudDoma(G.c) && !zatemneno(G.c.id) ? G.yard.svit : 0);

let koren: THREE.Group | null = null,
  zar: THREE.InstancedMesh | null = null,
  videl = -1,
  dalsi = 0;
const LAMPY: Lamp[] = [0, 1, 2].map(() => ({ x: 0, y: 0, z: 0, color: 0xffc27a, int: 0, dist: 7, on: false, prio: 3 }));
export const lampyRetezu = (): Lamp[] => (koren?.parent ? LAMPY : []);
const SVITI = new THREE.Color(0xffc978).multiplyScalar(1.75),
  ZHASLA = new THREE.Color(0x4a4438);
function postav() {
  koren = new THREE.Group();
  zar = new THREE.InstancedMesh(new THREE.SphereGeometry(0.052, 10, 8), new THREE.MeshBasicMaterial(), ZAROVKY_R.length);
  const M = new THREE.Matrix4();
  ZAROVKY_R.forEach((q, i) => zar!.setMatrixAt(i, M.makeTranslation(...q)));
  // drát je mezi žárovkami trochu prověšený
  const B: THREE.Vector3[] = [];
  ZAROVKY_R.forEach((q, i) => {
    B.push(new THREE.Vector3(q[0], q[1] + 0.055, q[2]));
    const d = ZAROVKY_R[i + 1];
    if (d) B.push(new THREE.Vector3((q[0] + d[0]) / 2, (q[1] + d[1]) / 2 + 0.005, (q[2] + d[2]) / 2));
  });
  const drat = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(B), ZAROVKY_R.length * 4, 0.009, 4),
    new THREE.MeshLambertMaterial({ color: 0x23211d })
  );
  koren.add(zar, drat);
}
/** Řetěz se dívá na velín a překreslí se, jen když se některý signál změnil. */
export function tikRetez(G: Hra, dt: number) {
  if ((dalsi -= dt) > 0) return;
  dalsi = 0.3;
  const p = G.city && G.c ? raketa(G.c, G.city) : undefined;
  if (!p) {
    if (koren?.parent) (koren.removeFromParent(), G.outLamps());
    return;
  }
  if (!koren) postav();
  const novy = koren!.parent !== G.view.root;
  if (novy) (G.view.root.add(koren!), (videl = -1));
  koren!.position.set(p.x, 0, p.z);
  koren!.rotation.y = -p.ry;
  const sv = pasy(G),
    noc = tma();
  LAMPY.forEach((l, i) => {
    const n = +!!(sv & (1 << (i * 2))) + +!!(sv & (2 << (i * 2)));
    l.x = p.x;
    l.y = 1.2 + i * 1.6;
    l.z = p.z;
    l.int = n * (0.4 + 2.6 * noc);
    l.on = n > 0;
  });
  if (sv === videl && !novy) return;
  const slyset = videl >= 0 && !G.floor && Math.hypot(p.x - G.me.px, p.z - G.me.pz) < 18;
  videl = sv;
  ZAROVKY_R.forEach((_, i) => zar!.setColorAt(i, sv & (1 << Math.floor(i / NA_PAS)) ? SVITI : ZHASLA));
  zar!.instanceColor!.needsUpdate = true;
  G.outLamps();
  if (slyset) audio.sfx('light_on', { vol: 0.16 });
}

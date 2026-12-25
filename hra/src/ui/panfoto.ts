// Tvář pána kraje do okna: poprsí skoro ve tmě, zezadu do něj svítí jeho barva a shora slabá žárovka.
// Vykreslí se jednou na vlastním malém plátně, plátno se hned zahodí a zůstane obrázek.
import * as THREE from 'three';
import { makeActor } from '../render/actors';
import { WU } from '../render/materials';
import { SPD } from '../game/units';
import { vzhledSefa } from '../game/vzhledy';
import { panD } from '../game/pani';
import { ic } from './kit';

export const PFCSS = `
.pf{width:118px;height:118px;border-radius:50%;position:relative;overflow:hidden;display:grid;place-items:center;font-size:64px;color:var(--pb);background:radial-gradient(circle at 50% 38%,color-mix(in srgb,var(--pb) 34%,#0b0d10),#07080a 74%);box-shadow:inset 0 0 0 2px #000,0 0 0 2px var(--l3),inset 0 0 26px #000,0 0 26px -8px var(--pb)}
.pf i{position:absolute;inset:0;background-size:cover;background-position:50% 30%}.pf.hot svg{display:none}.pf svg{opacity:.5}
.pf::after{content:'';position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 -20px 26px -8px #000c}
`;
const HOTOVE = new Map<string, string>(),
  PECE = new Set<string>();
const VEL = 288;
/** Jeden snímek: vlastní plátno, tři světla a pryč. */
function snimek(k: string): string {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }),
    sc = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(19, 1, 0.3, 12),
    L = vzhledSefa(k),
    b = new THREE.Color(panD(k).b),
    vyska = 1.58 * (L.tall || 1);
  r.setClearColor(0, 0);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1;
  r.setSize(VEL, VEL, false);
  const zar = new THREE.DirectionalLight(0xffc58a, 1.5),
    z1 = new THREE.DirectionalLight(b, 9),
    z2 = new THREE.DirectionalLight(b, 5);
  zar.position.set(-1.2, 3.4, 1.5);
  z1.position.set(2.2, 1.9, -2.4);
  z2.position.set(-2.6, 1.2, -1.9);
  sc.add(zar, z1, z2, new THREE.HemisphereLight(0x6f8296, 0x14100c, 0.5));
  // ruce ani zbraň do poprsí nepatří
  const a = makeActor({ ...L, hand: undefined }, { detail: 1 }),
    [s, w] = [WU.uSnow.value, WU.uWet.value];
  a.root.rotation.y = 0.42;
  sc.add(a.root);
  a.play('idle');
  a.update(0.4);
  cam.position.set(0, vyska + 0.02, 2.75);
  cam.lookAt(0, vyska - 0.06, 0);
  WU.uSnow.value = WU.uWet.value = 0;
  try {
    r.render(sc, cam);
    return r.domElement.toDataURL('image/webp', 0.9);
  } finally {
    WU.uSnow.value = s;
    WU.uWet.value = w;
    a.dispose();
    r.dispose();
    r.forceContextLoss();
  }
}
/** Připraví tvář dopředu, ať se okno neotevře s prázdným kolečkem. */
export function pripravTvar(k: string) {
  if (!k || SPD.sim || HOTOVE.has(k) || PECE.has(k) || typeof document === 'undefined') return;
  PECE.add(k);
  setTimeout(() => {
    let u = '';
    try {
      u = snimek(k);
    } catch {
      // bez grafiky zůstane znak
    }
    HOTOVE.set(k, u);
    PECE.delete(k);
    if (u)
      for (const e of document.querySelectorAll<HTMLElement>(`[data-pf="${k}"]`)) {
        e.classList.add('hot');
        e.insertAdjacentHTML('afterbegin', `<i style="background-image:url(${u})"></i>`);
      }
  }, 40);
}
/** Kolečko s tváří pána; než se dopeče, je v něm znak. */
export function tvarPana(k: string, cls = ''): string {
  const u = HOTOVE.get(k);
  if (!u) pripravTvar(k);
  return `<div class="pf ${cls} ${u ? 'hot' : ''}" data-pf="${k}" style="--pb:${panD(k).b}">${u ? `<i style="background-image:url(${u})"></i>` : ''}${ic('crown')}</div>`;
}

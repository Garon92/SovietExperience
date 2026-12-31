// Odnést domů: na dosah bývá víc kusů nábytku najednou. Hráč si vybere, který chce, a vidí ho v pokoji zvýrazněný.
import * as THREE from 'three';
import type { Ui } from './ui';
import type { Box } from '../world/level';
import type { PropKind } from '../world/props';
import { PROPS } from '../world/props';
import { kOdneseni, minutOdnest, odnes, podobaB, pridaUtulna } from '../game/zarid';
import { jmenoPameti } from '../game/pamet';
import { ic } from './kit';
import { obrazekKusu, vyfot } from './zarid';
/** Obrys kusu v pokoji: teplý rámeček, který je vidět i přes to, co stojí před ním. */
function obrys(U: Ui, b: Box): THREE.Object3D {
  const h = Math.max(0.08, PROPS[b.kind as PropKind].h),
    g = new THREE.BoxGeometry(b.w * 0.98, h, b.d * 0.98),
    o = new THREE.Group(),
    m = { color: 0xffb648, transparent: true, depthTest: false, depthWrite: false };
  o.add(
    new THREE.Mesh(g, new THREE.MeshBasicMaterial({ ...m, opacity: 0.2 })),
    new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ ...m, opacity: 0.95 }))
  );
  o.children.forEach(q => (q.renderOrder = 60));
  o.position.set(b.x + b.w / 2, U.G.lvl.y + h / 2 + 0.03, b.z + b.d / 2);
  return o;
}
export function odnestPop(U: Ui) {
  const G = U.G,
    L = kOdneseni(G as any);
  if (!L.length) return;
  if (L.length === 1) return odnes(G as any, L[0]);
  vyfot(
    G.e,
    L.map(b => ({ k: b.kind as string, txt: podobaB(G as any, b) }))
  );
  const a = L[0],
    e = U.popAt(
      [a.x + a.w / 2, G.lvl.y + 1.4, a.z + a.d / 2],
      `<h3>${ic('presun')}Odnést domů</h3><div class="op">${L.map((b, i) => {
        const txt = podobaB(G as any, b),
          n = pridaUtulna(G.c, b.kind as string, false, txt),
          cs = jmenoPameti(b.kind as string, { txt } as any) || b.cs;
        // co už doma stojí, to útulno podruhé nepřidá: ať to hráč ví dřív, než se s tím potáhne
        return `<button class="o odnv" data-odn="${i}"><i style="background-image:url(${obrazekKusu(b.kind as string, txt)})"></i><span>${cs}<small>${minutOdnest(b)} min${n ? '' : ', doma už je'}</small></span><b class="${n ? 'ok' : ''}">${ic('home')}+${n}</b></button>`;
      }).join('')}</div>`,
      'odnest'
    );
  let o: THREE.Object3D | null = null,
    ted = -1;
  const ukaz = (i: number) => {
      if (i === ted) return;
      ted = i;
      if (o) {
        G.e.scene.remove(o);
        o.traverse((q: any) => (q.geometry?.dispose(), q.material?.dispose()));
      }
      o = i < 0 ? null : obrys(U, L[i]);
      if (o) G.e.scene.add(o);
    },
    kde = (t: EventTarget | null) => +((t as HTMLElement)?.closest?.('[data-odn]') as HTMLElement)?.dataset.odn!;
  e.addEventListener('pointerover', ev => ukaz(kde(ev.target) >= 0 ? kde(ev.target) : -1));
  e.addEventListener('pointerleave', () => ukaz(-1));
  // okénko může zavřít cokoliv: rámeček nesmí v pokoji zůstat
  const hlid = () => void (e.isConnected ? requestAnimationFrame(hlid) : ukaz(-1));
  requestAnimationFrame(hlid);
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const i = kde(ev.target);
    if (!(i >= 0) || G.lock || G.mode !== 'volno') return;
    U.close();
    odnes(G as any, L[i]);
  });
}
export const ODNCSS = `.odnv{display:grid;grid-template-columns:60px minmax(0,1fr) auto;gap:10px;align-items:center;min-width:290px}.odnv>i{width:60px;height:50px;margin:-4px 0;background:center/auto 86px no-repeat}.odnv>span{text-align:left}.odnv small{display:block;font:14px 'PT Mono';color:var(--t2)}.odnv>b{display:flex;align-items:center;gap:4px;font:400 16px 'Russo One';color:var(--t3)}.odnv>b.ok{color:var(--dobre)}`;

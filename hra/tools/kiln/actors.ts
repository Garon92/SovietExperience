// Zkušební stránka postav: všechny vzhledy v řadě z herní kamery a s herním světlem, malé i velké, v různých fázích pohybu.
//   /tools/kiln/actors.html            živě     · ?still=1 stojí a čeká na window.go([...])
// go([{ids, anim, t, ppm, h, mood, rot, gap, detail, lamps}]) nakreslí pruhy pod sebe; t = čas od začátku animace.
import * as THREE from 'three';
import { makeActor, LOOKS, Actor, Anim, Look } from '../../src/render/actors';
import { Engine, MOODS } from '../../src/render/engine';
import { GB } from '../../src/render/geo';
import { wmat, WU } from '../../src/render/materials';
const q = new URLSearchParams(location.search),
  W = innerWidth,
  H = innerHeight;
interface Strip {
  ids?: string[];
  looks?: Look[];
  anim?: Anim | Anim[];
  t?: number | number[];
  ppm?: number;
  h?: number;
  mood?: string;
  lamps?: number;
  rot?: number | number[];
  gap?: number;
  detail?: 1 | 2;
  speed?: number;
  y?: number;
  dbg?: boolean;
  from?: Anim;
  /** jen věci z ruky bez postav; čísla = natočení [x, y, z] */ veci?: [number, number, number];
}
const all = Object.keys(LOOKS),
  pick = (v: any, i: number, d: any) => (Array.isArray(v) ? v[i % v.length] : (v ?? d)),
  right = new THREE.Vector3(1, 0, -1).normalize();
let live: { e: Engine; d: HTMLElement; a: Actor[] }[] = [];
function strip(o: Strip, y: number) {
  const ppm = o.ppm ?? 60,
    h = o.h ?? 150,
    d = document.createElement('div');
  d.style.cssText = `position:absolute;left:0;top:${y}px;width:100%;height:${h}px;overflow:hidden`;
  document.body.append(d);
  const e = new Engine(d, 2);
  e.setMood(MOODS[o.mood ?? 'soumrak'], 0);
  e.mood = MOODS[o.mood ?? 'soumrak'];
  WU.uSnow.value = 0.6;
  const L = o.looks ?? (o.ids ?? all).map(i => LOOKS[i]),
    n = L.length,
    gap = o.gap ?? W / ppm / n,
    w = W / ppm;
  e.ppm = e.ppmGoal = ppm;
  e.snap(0, o.y ?? 0.84, 0);
  e.snow.visible = false;
  e.snowRect.value.set(-99, -99, 99, 99);
  for (let i = 0; i < (o.lamps ?? 0); i++) {
    const p = right.clone().multiplyScalar(((i - (o.lamps! - 1) / 2) * w) / o.lamps!);
    e.lamps.push({ x: p.x + 0.9, y: 0.9, z: p.z + 1.3, color: 0xffa24a, int: 9, dist: 7 });
  }
  const g = new GB(4);
  for (let i = 0; i < 150; i++) {
    const x = (g.r() - 0.5) * 60,
      z = (g.r() - 0.5) * 60;
    g.at(x, -0.05, z, g => g.box(g.r.f(1, 5), 0.05, g.r.f(1, 5), ['#6c675b', '#5f5b50', '#726a59'][i % 3]), g.r());
  }
  g.at(0, -0.2, 0, g => g.box(80, 0.17, 80, '#69645a'));
  const f = new THREE.Mesh(g.build(), wmat({ snow: o.mood === 'dum' ? 0 : 1 }));
  f.receiveShadow = true;
  e.scene.add(f);
  const a = L.map((l, i) => {
    const A = makeActor(l, { detail: o.detail ?? 1 });
    A.root.position.copy(right).multiplyScalar((i - (n - 1) / 2) * gap);
    A.root.rotation.y = pick(o.rot, i, Math.PI / 4 - 0.35);
    e.scene.add(A.root);
    if (o.from) {
      A.play(o.from);
      for (let k = 0; k < 40; k++) A.update(1 / 60);
    }
    A.play(pick(o.anim, i, 'idle'), { speed: o.speed ?? 1 });
    const t = pick(o.t, i, i * 0.173);
    for (let x = 0; x < t; x += 1 / 60) A.update(1 / 60);
    A.update(0);
    if (o.veci) {
      const m: THREE.Object3D[] = [];
      A.root.traverse((q: any) => q.isMesh && !q.isSkinnedMesh && m.push(q));
      const g = new THREE.Group();
      g.position.copy(A.root.position).setY(0.84);
      g.rotation.set(...o.veci);
      for (const q of m) g.add(q);
      e.scene.add(g);
      A.root.visible = false;
    }
    if (o.dbg)
      A.root.traverse((m: any) => {
        if (m.isMesh && !m.userData.d) {
          const c: any = m.isSkinnedMesh
            ? new THREE.SkinnedMesh(m.geometry, new THREE.MeshBasicMaterial({ color: 0xff0033, side: THREE.BackSide }))
            : new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: 0xff0033, side: THREE.BackSide }));
          c.userData.d = 1;
          if (m.isSkinnedMesh) c.bind(m.skeleton, m.bindMatrix);
          setTimeout(() => m.parent.add(c));
        }
      });
    return A;
  });
  return { e, d, a };
}
const draw = (dt = 0.001) => {
  for (const l of live) {
    l.e.t = WU.uTime.value;
    l.e.frame(dt);
  }
};
function go(S: Strip[]) {
  for (const l of live) {
    for (const a of l.a) a.dispose();
    l.e.r.dispose();
    l.e.r.forceContextLoss();
    l.d.remove();
  }
  live = [];
  let y = 0;
  for (const o of S) {
    live.push(strip(o, y));
    y += o.h ?? 150;
  }
  for (let i = 0; i < 3; i++) draw();
  return live.map(l =>
    l.a.map(a => {
      let t = 0,
        m = 0;
      a.root.traverse((o: any) => {
        if (o.isMesh) {
          m++;
          t += o.geometry.attributes.position.count / 3;
        }
      });
      return m + 'm ' + t;
    })
  );
}
Object.assign(window, { go, makeActor, LOOKS, THREE, WU, live: () => live, draw, ids: all });
if (q.has('still')) (window as any).ok = 1;
else {
  go([
    { ppm: 62, h: 165 },
    { ppm: 62, h: 165, anim: ['walk', 'run'], t: 0 },
    { ppm: 62, h: 165, anim: ['aim', 'attack', 'shoot', 'hit', 'talk', 'search', 'sit', 'die'], mood: 'noc', lamps: 3 },
    { ids: ['hornik', 'maskovany', 'babka', 'najemnik', 'domovnik', 'maroder'], ppm: 200, h: H - 495, detail: 2 }
  ]);
  let p = 0;
  const loop = (t: number) => {
    const dt = Math.min(0.05, (t - p) / 1000);
    p = t;
    for (const l of live) {
      for (const a of l.a) a.update(dt);
      l.e.frame(dt);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  (window as any).ok = 1;
}

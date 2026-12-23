import { Engine, MOODS } from '../../src/render/engine';
import { makeEstate } from '../../src/world/estate';
import { CityView } from '../../src/world/cityview';
import { Floor } from '../../src/world/interior';
const q = new URLSearchParams(location.search),
  e = new Engine(document.getElementById('app')!),
  s = makeEstate(+(q.get('seed') || 7), { first: true, ruin: 0.3 }),
  c = new CityView(e, s);
c.revealAll();
e.setMood(MOODS.dum, 0.01);
let F: Floor | null = null,
  cur = 0,
  all = !!q.get('all');
const show = (b: number, sec: number, f: number, seed: number, room = 0, ppm = 46) => {
  F?.dispose();
  F = new Floor(s.blds[b], sec, f, seed);
  e.scene.add(F.root);
  c.cut(b, F.y);
  cur = room;
  const L = F.lvl,
    R = F.rooms[room];
  e.lamps = [...F.lamps, { x: (R.x0 + R.x1) / 2, y: F.y + 2.1, z: (R.z0 + R.z1) / 2, color: 0xffc27a, int: 34, dist: 12, prio: 9 }];
  e.snap(L.ox + L.w / 2, F.y, L.oz + L.h / 2);
  e.ppm = e.ppmGoal = ppm;
  return F.rooms.map(r => r.id + r.ch + ':' + r.type).join(' ');
};
let l = performance.now(),
  n = 0;
const f = () => {
  const t = performance.now(),
    dt = Math.min(0.05, (t - l) / 1000);
  if (F) F.view(new Set(all ? F.rooms.map(r => r.id) : [cur]), cur, dt * 4);
  e.frame(dt);
  l = t;
  n++;
  (window as any).info = { n, tri: e.r.info.render.triangles, calls: e.r.info.render.calls };
  requestAnimationFrame(f);
};
f();
Object.assign(window, { e, s, c, show, setCur: (i: number) => (cur = i), setAll: (a: boolean) => (all = a), getF: () => F });

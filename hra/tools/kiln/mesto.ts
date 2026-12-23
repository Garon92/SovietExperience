import { Engine, MOODS } from '../../src/render/engine';
import { makeEstate } from '../../src/world/estate';
import { CityView } from '../../src/world/cityview';
const q = new URLSearchParams(location.search),
  t0 = performance.now(),
  e = new Engine(document.getElementById('app')!),
  s = makeEstate(+(q.get('seed') || 7), { first: true, ruin: 0.3 }),
  t1 = performance.now(),
  c = new CityView(e, s),
  t2 = performance.now();
if (!q.get('mask')) c.revealAll();
e.lamps = s.lamps;
e.setMood(MOODS[q.get('m') || 'soumrak'], 0.01);
const h = s.home,
  L = new Map<string, number>();
L.set([h.b, h.sec, h.floor, h.flat, 'L'].join('/'), 0xffb35a);
L.set([h.b, h.sec, h.floor, h.flat, 'K'].join('/'), 0xffb35a);
L.set([h.b, 3, 5, 1].join('/'), 0x8fc7ff);
c.setLit(L);
const go = (x: number, z: number, p: number, y = 0) => {
  e.snap(x, y, z);
  e.ppm = e.ppmGoal = p;
};
go(+(q.get('x') || 45), +(q.get('z') || 34), +(q.get('p') || 22), +(q.get('y') || 0));
let l = performance.now(),
  n = 0,
  sum = 0;
const f = () => {
  const t = performance.now();
  e.frame(Math.min(0.05, (t - l) / 1000));
  sum += t - l;
  l = t;
  n++;
  (window as any).info = { n, ms: sum / n, tri: e.r.info.render.triangles, calls: e.r.info.render.calls, gen: t1 - t0, build: t2 - t1 };
  requestAnimationFrame(f);
};
f();
Object.assign(window, { e, s, c, go, MOODS });

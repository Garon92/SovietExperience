// Prohlížeč měst druhé generace: ?kraj=sever&vel=2&typ=&obd=0&seed=5&m=den&x=&z=&p=. window.dej({...}) přestaví město bez nového načtení.
import { Engine, MOODS } from '../../src/render/engine';
import { makeMesto } from '../../src/world/mesto2';
import { CityView } from '../../src/world/cityview';
import { rng } from '../../src/core/rng';
import { PROPS } from '../../src/world/props';
import { Floor } from '../../src/world/interior';
const e = new Engine(document.getElementById('app')!);
let c: CityView | null = null;
const dej = (o: any) => {
  const t0 = performance.now(),
    s = makeMesto(o.seed ?? 5, {
      kraj: o.kraj ?? 'stred',
      vel: o.vel ?? 2,
      typ: o.typ || undefined,
      obd: o.obd ?? 0,
      tags: o.tags ?? [],
      ruin: o.ruin ?? 0.35
    }),
    t1 = performance.now();
  c?.dispose();
  c = new CityView(e, s);
  const t2 = performance.now();
  if (!o.mask) c.revealAll();
  e.lamps = s.lamps;
  e.setMood(MOODS[o.m || 'den'], 0.01);
  const L = new Map<string, number>(),
    r = rng(3);
  for (const sh of (c as any).shells)
    for (const w of sh.wins) if (r.ch(0.07)) L.set([w.b, w.sec, w.floor, w.flat].join('/'), r.ch(0.8) ? 0xffb35a : 0x8fc7ff);
  c.setLit(L);
  // na: střed záběru na první věc toho druhu (třeba 'horak')
  const V = o.na && s.props.find((q: any) => q.k === o.na),
    [x, z] = V
      ? [V.x, V.z]
      : o.x != null
        ? [o.x, o.z]
        : o.ct != null
          ? [(s.ctvrti![o.ct].x0 + s.ctvrti![o.ct].x1) / 2, (s.ctvrti![o.ct].z0 + s.ctvrti![o.ct].z1) / 2]
          : [s.w / 2, s.h / 2];
  e.snap(x, 0, z);
  e.ppm = e.ppmGoal = o.p ?? 9;
  Object.assign(window, { s, c });
  return JSON.stringify({ w: s.w, h: s.h, ct: s.ctvrti!.map(q => q.id), gen: Math.round(t1 - t0), stavba: Math.round(t2 - t1) });
};
let l = performance.now(),
  n = 0,
  sum = 0;
const f = () => {
  const t = performance.now();
  if (c) e.frame(Math.min(0.05, (t - l) / 1000));
  sum += t - l;
  l = t;
  n++;
  (window as any).info = { n, ms: Math.round(sum / n), tri: e.r.info.render.triangles, calls: e.r.info.render.calls };
  requestAnimationFrame(f);
};
Object.assign(window, { e, dej, MOODS, makeMesto, PROPS, Floor });
const q = new URLSearchParams(location.search);
if (q.get('kraj'))
  dej({
    kraj: q.get('kraj'),
    vel: +(q.get('vel') || 2),
    typ: q.get('typ'),
    obd: +(q.get('obd') || 0),
    seed: +(q.get('seed') || 5),
    m: q.get('m') || 'den',
    p: +(q.get('p') || 9)
  });
f();

// Zkušebna bytů: řada pater shora vedle sebe, nebo jeden pokoj tak, jak ho vidí hráč.
import { Engine, MOODS } from '../../src/render/engine';
import { Floor } from '../../src/world/interior';
import { DOMY, pudorysy } from '../../src/world/domy';
import { rng } from '../../src/core/rng';
import type { BK, Bld } from '../../src/world/panelak';
const e = new Engine(document.getElementById('app')!);
let FF: Floor[] = [],
  sam = -1;
const dum = (kind: BK, x: number, z: number, id: number, kraj: string, floors: number): Bld => {
  const P = pudorysy(kind, rng(id * 131 + 7), 1, floors),
    t = P.tpl[0];
  return {
    id,
    kind,
    x,
    z,
    dir: 0,
    L: t.rows[0].length,
    D: t.rows.length,
    floors,
    secW: t.rows[0].length,
    seed: id,
    ruin: 0.3,
    no: id,
    styl: kraj,
    ...P
  } as Bld;
};
interface O {
  /** seznam pater [druh domu, číslo domu, patro] */ p: [BK, number, number][];
  kraj?: string;
  sl?: number;
  /** pixelů na metr */ m?: number;
  /** kolik světla pod stropem */ jas?: number;
  /** jen jedna místnost, jako ve hře */ pokoj?: number;
  /** svítí se? */ sviti?: boolean;
  /** denní doba oken */ cekej?: number;
}
const ukaz = (o: O) => {
  FF.forEach(f => f.dispose());
  sam = o.pokoj ?? -1;
  const sl = o.sl || 4,
    kr = o.kraj || 'stred';
  FF = o.p.map(([k, id, f], i) => {
    const B = dum(k, 1000 + (i % sl) * 23, 1000 + Math.floor(i / sl) * 17, id, kr, Math.max(DOMY[k].p?.[1] || 5, f + 1)),
      F = new Floor(B, 0, f, id, { kraj: kr, svetlo: o.sviti ? () => 0xffb870 : undefined, proud: o.sviti });
    // všechna patra do jedné výšky, ať jsou vedle sebe
    F.root.position.y -= F.y;
    F.lamps.forEach(l => (l.y -= F.y));
    F.y = 0;
    e.scene.add(F.root);
    return F;
  });
  e.setMood(o.jas ? { ...MOODS.dum, sunI: MOODS.dum.sunI * o.jas, hemI: MOODS.dum.hemI * o.jas, vig: 0.2, fog: 0 } : MOODS.dum, 0.01);
  const C = FF.flatMap(F => F.rooms.map(R => [R, F] as const)),
    [x0, z0, x1, z1] = [
      Math.min(...C.map(c => c[0].x0)),
      Math.min(...C.map(c => c[0].z0)),
      Math.max(...C.map(c => c[0].x1)),
      Math.max(...C.map(c => c[0].z1))
    ];
  const R = sam >= 0 ? FF[0].rooms[sam] : null;
  e.lamps = FF.flatMap(F => F.lamps);
  e.snap(R ? (R.x0 + R.x1) / 2 : (x0 + x1) / 2, 0, R ? (R.z0 + R.z1) / 2 : (z0 + z1) / 2);
  e.ppm = e.ppmGoal = o.m || 40;
  return FF.map(
    F =>
      F.flats.map(q => `${q.no} ${q.theme} ${q.styl.stav}${q.brick ? ' zazděný' : ''}`).join(' | ') + ' :: ' + F.rooms.map(r => r.id + r.ch).join(' ')
  );
};
let l = performance.now(),
  n = 0;
const f = () => {
  const t = performance.now(),
    dt = Math.min(0.05, (t - l) / 1000);
  for (const F of FF) {
    F.view(new Set(sam >= 0 ? [sam] : F.rooms.map(r => r.id)), sam >= 0 ? sam : -5, dt * 9);
    // na přehledu jsou zdi do pasu, ať je vidět tapeta i nábytek za nimi
    if (sam < 0) for (const m of (F as any).mw) m.u.uCutY.value = 1.25;
  }
  e.frame(dt);
  l = t;
  n++;
  (window as any).info = { n, tri: e.r.info.render.triangles, calls: e.r.info.render.calls };
  requestAnimationFrame(f);
};
f();
Object.assign(window, { e, ukaz, getF: () => FF, ok: true });

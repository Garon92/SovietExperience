// Prohlížeč měst druhé generace: ?kraj=sever&vel=2&typ=&obd=0&seed=5&m=den&x=&z=&p=. window.dej({...}) přestaví město bez nového načtení.
import { Engine, MOODS } from '../../src/render/engine';
import { dokonci, makeMesto } from '../../src/world/mesto2';
import { DVORY, STOPY } from '../../src/world/dvorky';
import { zaroste } from '../../src/world/ctvrte';
import { STAV, zeme } from '../../src/world/stavebnice';
import { Stavitel } from '../../src/world/stavitel';
import { nastavSezonu, sezona } from '../../src/world/sezona';
import { CityView } from '../../src/world/cityview';
import { rng } from '../../src/core/rng';
import { PROPS } from '../../src/world/props';
import { Floor } from '../../src/world/interior';
const e = new Engine(document.getElementById('app')!);
let c: CityView | null = null;
/** Kousek dvora s jedním výjevem před domem: dvur = jméno z dvorky.ts. */
const dvorek = (o: any) => {
  const m = new Stavitel(o.seed ?? 5, 46, 40, zeme(o.kraj ?? 'stred', o.obd ?? 0), o.kraj ?? 'stred', o.ruin ?? 0.35, 2);
  m.E.obd = o.obd ?? 0;
  m.E.led = sezona(o.kraj ?? 'stred', o.obd ?? 0).led;
  nastavSezonu(sezona(o.kraj ?? 'stred', o.obd ?? 0));
  m.lampy = STAV[o.kraj ?? 'stred'].lampa;
  m.dum('p5', 6, 2, 0, { n: 2, p: 5 });
  (DVORY[o.dvur] ?? STOPY[o.dvur]).f(m, 23, 26, o.zrc ? -1 : 1);
  zaroste(m, { x0: 2, z0: 16, x1: 44, z1: 38 }, STAV[o.kraj ?? 'stred'], 6, 0);
  return dokonci(m);
};
const dej = (o: any) => {
  const t0 = performance.now(),
    s = o.dvur
      ? dvorek(o)
      : makeMesto(o.seed ?? 5, {
          kraj: o.kraj ?? 'stred',
          vel: o.vel ?? 2,
          n: o.n,
          cast: o.cast,
          povaha: o.povaha,
          prvni: o.prvni,
          jm: o.jm,
          ctvrti: o.ctvrti,
          typ: o.typ || undefined,
          po: o.po,
          obd: o.obd ?? 0,
          tags: o.tags ?? [],
          ruin: o.ruin ?? 0.35,
          div: o.div
        }),
    t1 = performance.now();
  // stav: stupeň vchodů domova (nebo domu `dum`), osud: co se mu stalo
  const D = o.stav || o.osud || o.dum != null ? s.blds[o.dum ?? (o.druh ? s.blds.findIndex(b => b.kind === o.druh) : s.home.b)] : null,
    obydli = rng(o.seed ?? 5);
  if (D && o.osud) D.osud = o.osud;
  if (D && o.stav) {
    D.stav = { k: D.tpl.map((_, i) => o.stav[i % o.stav.length]), byt: {} };
    D.stav.k.forEach((k: number, i: number) => {
      for (let f = 0; f < D.floors; f++)
        for (const n of [1, 2]) if (k && obydli.ch(k * 0.22)) D.stav!.byt[`${i}/${f}/${n}`] = f === 2 && n === 1 ? 2 : 1;
      if (k) D.stav!.byt[`${i}/${Math.min(2, D.floors - 1)}/1`] = 2;
    });
  }
  c?.dispose();
  c = new CityView(e, s);
  const t2 = performance.now();
  if (!o.mask) c.revealAll();
  e.lamps = s.lamps;
  e.setMood(MOODS[o.m || 'den'], 0.01);
  const L = new Map<string, number>(),
    r = rng(3);
  for (const sh of (c as any).shells)
    for (const w of sh.wins)
      if (s.vlastni) {
        if (sh.b.sv && w.flat !== 0) L.set([w.b, w.sec, w.floor, w.flat].join('/'), sh.b.sv);
      } else if (D?.stav && w.b === D.id) {
        if (D.stav.byt[[w.sec, w.floor, w.flat].join('/')]) L.set([w.b, w.sec, w.floor, w.flat].join('/'), 0xffb35a);
      } else if (r.ch(0.07)) L.set([w.b, w.sec, w.floor, w.flat].join('/'), r.ch(0.8) ? 0xffb35a : 0x8fc7ff);
  c.setLit(L);
  if (D?.stav) c.proud(id => id === D.id || !!s.sviti);
  // na: střed záběru na první věc toho druhu (třeba 'horak')
  const V = o.na && s.props.find((q: any) => q.k === o.na),
    [x, z] = D
      ? D.dir
        ? [D.x + D.D + (o.dal ?? 1), D.z + D.L * (o.kde ?? 0.5)]
        : [D.x + D.L * (o.kde ?? 0.5), D.z + D.D + (o.dal ?? 1)]
      : V
        ? [V.x, V.z]
        : o.div && s.div
          ? [s.div.x, s.div.z]
          : o.x != null
            ? [o.x, o.z]
            : typeof o.ct === 'string'
              ? ((q: any) => [(q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2])(s.ctvrti!.find((q: any) => q.id === o.ct))
              : o.ct != null
                ? [(s.ctvrti![o.ct].x0 + s.ctvrti![o.ct].x1) / 2, (s.ctvrti![o.ct].z0 + s.ctvrti![o.ct].z1) / 2]
                : o.dvur
                  ? [23, 25]
                  : [s.w / 2, s.h / 2];
  e.snap(x, o.y ?? 0, z);
  e.ppm = e.ppmGoal = o.p ?? 9;
  Object.assign(window, { s, c });
  return JSON.stringify({ w: s.w, h: s.h, n: s.blds.length, ct: s.ctvrti!.map(q => q.id), gen: Math.round(t1 - t0), stavba: Math.round(t2 - t1) });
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

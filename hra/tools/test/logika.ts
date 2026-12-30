// Jestli svět dává smysl: silnice za mostem pokračuje, po kolejích projede vlak, lodě kotví na vodě, dveře nejsou zastavěné,
// kdo sedí v sále, kouká na pódium, a u trhu visí nástěnka. Bere každé město zvlášť, tak jak ho najde hráč.
import { konec, nova, over, presun } from './svet';
import { postav } from '../../src/game/svet';
import { pristav } from '../../src/game/doprava';
import { CITIES } from '../../src/data/cities';
import { casti } from '../../src/data/mista';
import { naKolejich } from '../../src/world/trat-mesta';
import { propBox, PROPS } from '../../src/world/props';
import { DEF_AUTA } from '../../src/world/auta3d';
import { U_TRHU } from '../../src/world/pridane';
import { S } from '../../src/core/state';
import type { Estate } from '../../src/world/estate';

const { G } = nova('vorkuta', 171995),
  D = +(process.env.DIL || 0),
  N = +(process.env.DILU || 1);
type Q4 = [number, number, number, number];
const obrys = (b: Estate['blds'][0]): Q4 => [b.x, b.z, b.x + (b.dir ? b.D : b.L), b.z + (b.dir ? b.L : b.D)];
let mostu = 0,
  lodi = 0,
  kolej = 0;
function mesto(id: string, E: Estate) {
  const L = E.lvl,
    st = E.start!,
    cesta = L.dosah(Math.round(st[0]), Math.round(st[1]));
  // ——— mosty: z obou konců se dá jet dál po silnici ———
  const sv = (q: Q4) => q[2] - q[0] < q[3] - q[1],
    R = E.roads.map(q => q.slice(0, 4) as Q4);
  for (const v of E.voda || [])
    for (const b of R.filter(
      q => sv(q) && q[1] < v[1] && q[3] > v[3] && q[3] < v[3] + 9 && (Math.abs(q[0] - v[2]) < 3 || Math.abs(q[2] - v[0]) < 3)
    )) {
      mostu++;
      over(
        R.some(q => q !== b && q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > v[3] && q[2] - q[0] + (q[3] - q[1]) > 12),
        `${id}: most u ${b[0]},${b[3]} na jižním břehu nikam nevede`
      );
    }
  // ——— silnice nevede domem ———
  for (const b of E.blds) {
    const q = obrys(b);
    over(!R.some(r => r[0] < q[2] - 0.5 && r[2] > q[0] + 0.5 && r[1] < q[3] - 0.5 && r[3] > q[1] + 0.5), `${id}: dům ${b.id} stojí na silnici`);
  }
  // ——— koleje: v cestě vlaku nic nestojí ———
  if (E.trat) {
    kolej++;
    for (const p of E.props) {
      if (p.off || p.k === 'semafor_trat' || p.k === 'kriz_prejezd') continue;
      const q = propBox(p);
      let na = false;
      for (let z = Math.floor(q.z + 0.2); z < q.z + q.h - 0.2; z++)
        for (let x = Math.floor(q.x + 0.2); x < q.x + q.w - 0.2; x++) na ||= naKolejich(E, x, z);
      over(!na, `${id}: na kolejích stojí ${p.k} (${p.x}, ${p.z})`);
    }
  }
  // ——— dveře: nic v nich nestojí a dá se k nim dojít ———
  for (const e of E.entries) {
    for (const [x, z] of [...e.tiles, e.out]) over(!L.in(x, z) || !L.solid[L.i(x, z)], `${id}: ve vchodu ${e.b}/${e.sec} něco stojí (${x}, ${z})`);
    over(cesta[L.i(...e.out)], `${id}: ke vchodu ${e.b}/${e.sec} se nedá dojít`);
  }
  // ——— přístav: loď kotví na vodě a je k ní po molu cesta ———
  if (pristav(id)) {
    lodi++;
    const { w, d } = DEF_AUTA.lod;
    over(E.kot?.stani.length, `${id}: v přístavu není kde zakotvit`);
    if (E.kot) over(cesta[L.i(Math.round(E.kot.p[0]), Math.round(E.kot.p[1]))], `${id}: k molu se nedá dojít`);
    for (const s of E.kot?.stani || []) {
      const [a, b] = Math.abs(Math.sin(s.ry)) > 0.5 ? [d, w] : [w, d];
      over(
        E.voda!.some(v => s.x - a / 2 >= v[0] - 0.5 && s.x + a / 2 <= v[2] + 0.5 && s.z - b / 2 >= v[1] - 0.5 && s.z + b / 2 <= v[3] + 0.5),
        `${id}: loď by stála na souši (${s.x}, ${s.z})`
      );
    }
  }
  // ——— trh má nástěnku ———
  const t = E.spots.find(s => s.t === 'trh'),
    n = t && Math.min(...E.props.filter(p => (p.k as string) === 'nastenka' && !p.off).map(p => Math.hypot(p.x - t.x, p.z - t.z)));
  if (t) over(n! < U_TRHU + 20, `${id}: nástěnka visí ${Math.round(n!)} kroků od trhu`);
  // ——— co stojí pevně, nestojí v domě ———
  for (const p of E.props) {
    if (p.off || !PROPS[p.k].solid) continue;
    over(
      !E.blds.some(b => ((q: Q4) => p.x > q[0] + 0.6 && p.x < q[2] - 0.6 && p.z > q[1] + 0.6 && p.z < q[3] - 0.6)(obrys(b))),
      `${id}: ${p.k} stojí uvnitř domu`
    );
  }
}
const S_MOSTEM = ['izevsk', 'novokuzneck', 'brjansk', 'penza', 'syzran', 'norilsk', 'cita', 'nabereznyje-celny'],
  M = [
    ...CITIES.filter((m, i) => pristav(m.id) || S_MOSTEM.includes(m.id) || i % 5 === 0)
      .map(m => m.id)
      .filter(id => id !== 'moskva'),
    ...casti('moskva')
  ].filter((_, i) => i % N === D);
for (const den of [2, 17]) {
  S.t = 1440 * den + 600;
  for (const id of M) {
    if (den === 2 && !pristav(id)) continue;
    presun(G, id);
    delete S.cities[id].loz;
    mesto(id, postav(S.cities[id]));
  }
}
if (N === 1) over(mostu > 5 && lodi > 60 && kolej > 30, `vzorek je malý: mostů ${mostu}, přístavů ${lodi}, tratí ${kolej}`);
konec();

/**
 * Co vede k vodě, to má u vody konec: trať přes řeku pokračuje po mostě a u moře má konečnou se zarážkou, ulice končí zábradlím.
 * Projde všechna města, každé ve dvou obdobích. CAST=1/3 pustí třetinu.
 */
import { over, nova, konec } from './svet';
import { S } from '../../src/core/state';
import { MESTO, vodaMesta } from '../../src/data/cities';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { koncUlic, type Estate } from '../../src/world/estate';
import { propBox } from '../../src/world/props';

const [dil, dilu] = (process.env.CAST || '1/1').split('/').map(Number),
  zle: Record<string, string[]> = {},
  vada = (co: string, kde: string) => (zle[co] ||= []).push(kde);
let mostu = 0,
  konecnych = 0,
  ulic = 0,
  mest = 0;
const ve = (v: number[], x: number, z: number) => x > v[0] && x < v[2] && z > v[1] && z < v[3];
function mesto(id: string, E: Estate) {
  const L = E.lvl,
    V = E.voda || [],
    T = E.trat,
    uVody = (x: number, z: number) => V.some(v => ve(v, x, z));
  mest++;
  for (const [x0, z0, x1, z1] of E.koleje || []) {
    const sv = Math.abs(x1 - x0) < Math.abs(z1 - z0),
      most = (x: number, z: number) => !!T?.most && Math.abs((T.svisle ? x : z) - T.hl) < 0.5 && (T.svisle ? z : x) >= T.most[0] - 0.01;
    let mokro = 0;
    for (let a = Math.min(sv ? z0 : x0, sv ? z1 : x1); a < Math.max(sv ? z0 : x0, sv ? z1 : x1); a++) {
      const [x, z] = sv ? [x0, a + 0.5] : [a + 0.5, z0];
      if (uVody(x, z) && !most(x, z)) mokro++;
    }
    if (mokro) vada('koleje ve vodě bez mostu', `${id} ${mokro} m`);
  }
  if (T && !T.holo) {
    const P = (a: number, n: number) => (T.svisle ? [n, a] : [a, n]) as [number, number];
    for (const a of [...T.ao, ...T.an]) if (uVody(...P(a, T.od)) || uVody(...P(a, T.hl))) vada('nádraží ve vodě', `${id} ${a}`);
    // konec hlavní koleje uvnitř mapy: buď je daleko od vody, nebo je to konečná s místem před břehem
    const kraj = T.svisle ? E.h : E.w;
    if (T.a[1] < kraj) {
      const d = Math.min(...V.map(v => (T.svisle ? (T.hl > v[0] && T.hl < v[2] ? v[1] - T.a[1] : 99) : 99)), 99);
      if (d < 5) vada('trať končí ve vodě', `${id} ${d.toFixed(1)} m od břehu`);
      if (T.kon !== T.a[1]) vada('konec trati bez konečné', id);
      if (T.ven[1]) vada('vlak odjíždí do vody', id);
      else konecnych++;
      if (Math.abs(T.ao[1] - T.a[1]) > 0.5 && T.vyj < 0) vada('odstavná kolej nesahá k zarážce', `${id} ${T.ao[1]} z ${T.a[1]}`);
    }
    if (T.most) {
      mostu++;
      if (vodaMesta(id) !== 'reka') vada('most přes moře', id);
      if (!T.ven[0] || !T.ven[1]) vada('přes most se nejezdí', id);
      if (T.a[1] < kraj) vada('most nevede až na druhou stranu', id);
      // z ledu ani z břehu se na most neleze
      let volnych = 0;
      for (let a = Math.ceil(T.most[0] + 1); a < Math.floor(T.most[1]); a++) if (L.free(...(P(a, Math.floor(T.hl)) as [number, number]))) volnych++;
      if (volnych) vada('po mostě se dá chodit', `${id} ${volnych}`);
      for (const p of E.props) {
        if (p.off) continue;
        const q = propBox(p),
          [n0, n1, a0, a1] = T.svisle ? [q.x, q.x + q.w, q.z, q.z + q.h] : [q.z, q.z + q.h, q.x, q.x + q.w];
        if (n1 > T.hl - 2.6 && n0 < T.hl + 2.6 && a1 > T.most[0] + 1 && a0 < T.most[1]) vada('na mostě něco stojí', `${id} ${p.k}`);
      }
    }
  }
  for (const [x0, z0, x1, z1] of E.roads) {
    if (!V.some(v => x0 + 1 < v[2] && x1 - 1 > v[0] && z0 + 1 < v[3] && z1 - 1 > v[1])) continue;
    // přes vodu vede silnice jen mostem: ten začíná a končí na břehu
    const v = V.find(v => x0 + 1 < v[2] && x1 - 1 > v[0] && z0 + 1 < v[3] && z1 - 1 > v[1])!;
    if (!(z0 < v[1] && z1 > v[3]) && !(x0 < v[0] && x1 > v[2])) vada('silnice ve vodě', `${id} ${[x0, z0, x1, z1]} v ${v}`);
  }
  for (const { x0, x1, z } of koncUlic(E)) {
    ulic++;
    // přes konec ulice se k vodě neprojde
    let der = 0;
    for (let x = Math.ceil(x0) + 1; x < Math.floor(x1) - 1; x++) if (L.free(x, Math.floor(z) - 1)) der++;
    if (der) vada('ulice končí do vody', `${id} ${der} polí z ${x1 - x0}`);
  }
  for (const b of E.blds) {
    const [x0, z0, x1, z1] = [b.x, b.z, b.x + (b.dir ? b.D : b.L), b.z + (b.dir ? b.L : b.D)];
    if (V.some(v => x0 + 1 < v[2] && x1 - 1 > v[0] && z0 + 1 < v[3] && z1 - 1 > v[1]) && !['lod', 'plosina'].includes(b.kind))
      vada('dům ve vodě', `${id} ${b.kind}`);
  }
}
nova('vorkuta', 4242);
const M = Object.keys(MESTO).filter((_, i) => i % dilu === dil - 1);
for (const den of [4, 16]) {
  S.t = den * 1440 + 720;
  for (const id of M) mesto(id, postav(nove(id)));
}
for (const [co, L] of Object.entries(zle)) over(false, `${co}: ${L.length}× (${L.slice(0, 8).join(' · ')})`);
over(!Object.keys(zle).length, `voda v ${mest} městech`);
if (dilu === 1) over(mostu > 30 && konecnych > 10 && ulic > 60, `vzorek: mostů ${mostu}, konečných ${konecnych}, ulic u vody ${ulic}`);
console.log(`měst ${mest}, mostů ${mostu}, konečných ${konecnych}, ulic u vody ${ulic}`);
konec();

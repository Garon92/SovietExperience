// Město zblízka: tramvaj stojí na kolejích, nikdo nepěstuje zelí ve zdi a u příjezdu je napsané, kam jsi přijel.
import { konec, nova, over } from './svet';
import { S } from '../../src/core/state';
import { postav } from '../../src/game/svet';
import { nove } from '../../src/game/cestuj';
import { CITIES } from '../../src/data/cities';
import { PLODINY } from '../../src/world/stavitel';
import { propBox } from '../../src/world/props';
import type { Estate } from '../../src/world/estate';

const { G } = nova('vorkuta', 4242);
void G;
type Q = [number, number, number, number];
const protne = (a: Q, b: Q, o = 0.2) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > o && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > o,
  obrys = (p: any): Q => {
    const q = propBox(p);
    return [q.x, q.z, q.x + q.w, q.z + q.h];
  };
let tramvaji = 0,
  zahonu = 0,
  mest = 0;
function mesto(E: Estate, kde: string, jm?: string) {
  const domy = E.blds.map(b => [b.x, b.z, b.x + (b.dir ? b.D : b.L), b.z + (b.dir ? b.L : b.D)] as Q);
  for (const p of E.props) {
    if (p.off) continue;
    if (p.k === 'tramvaj') {
      tramvaji++;
      const sv = Math.abs(Math.sin(p.ry)) > 0.7,
        K = (E.koleje || []).find(k =>
          sv
            ? Math.abs(k[0] - k[2]) < 1 && Math.abs(k[0] - p.x) < 1.1 && Math.min(k[1], k[3]) < p.z - 5 && Math.max(k[1], k[3]) > p.z + 5
            : Math.abs(k[1] - k[3]) < 1 && Math.abs(k[1] - p.z) < 1.1 && Math.min(k[0], k[2]) < p.x - 5 && Math.max(k[0], k[2]) > p.x + 5
        );
      over(K || E.div, `${kde}: tramvaj na ${p.x},${p.z} stojí mimo koleje`);
    }
    if (PLODINY.has(p.k)) {
      zahonu++;
      const q = obrys(p);
      over(!domy.some(d => protne(d, q)), `${kde}: ${p.k} na ${p.x},${p.z} roste pod domem`);
    }
  }
  if (!jm) return;
  mest++;
  const L = E.props.filter(p => p.k === 'stela_mesto' && !p.off && p.txt === jm),
    s = L[0];
  over(L.length === 1, `${kde}: u příjezdu je ${L.length} stél se jménem města`);
  if (!s) return;
  over(
    Math.hypot(s.x - E.start![0], s.z - E.start![1]) < 40,
    `${kde}: jméno města stojí ${Math.round(Math.hypot(s.x - E.start![0], s.z - E.start![1]))} polí od příjezdu`
  );
  const q = obrys(s);
  over(!E.roads.some(r => protne(r as Q, q)), `${kde}: jméno města stojí na silnici`);
  // zepředu ho nesmí krýt dům ani nic vyššího, než je samo
  over(!domy.some(d => protne(d, [q[0], q[1], q[2], q[3] + 1])), `${kde}: jméno města zakrývá dům`);
}
CITIES.forEach((m, i) => {
  for (const den of i % 7 ? [40] : [4, 25]) {
    S.t = den * 1440 + 720;
    const c = nove(m.id);
    mesto(postav(c, false), `${m.cs} (${den}. den)`, (m as any).ru?.toUpperCase());
  }
});
over(tramvaji > 60 && zahonu > 1500, `málo tramvají (${tramvaji}) nebo záhonů (${zahonu})`);
console.log(`měst ${mest}, tramvají ${tramvaji}, záhonů ${zahonu}`);
konec();

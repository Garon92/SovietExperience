// Výtah: na všech patrech ve stejném místě, dá se k němu dojít a vystupuje se na volnou podlahu.
import { konec, nova, over } from './svet';
import { S } from '../../src/core/state';
import { postav } from '../../src/game/svet';
import { nove } from '../../src/game/cestuj';
import { CITIES } from '../../src/data/cities';
import { Floor } from '../../src/world/interior';
import { maVytah } from '../../src/world/domy';
import { sachta } from '../../src/world/sachta';
import { uVytahu } from '../../src/game/game';

nova('vorkuta', 4242);
let vchodu = 0,
  podest = 0,
  bezMista = 0;
for (const [n, c] of (CITIES as any[]).entries()) {
  if (n % 5) continue;
  const E = postav(nove(c.id), false);
  for (const b of E.blds) {
    if (!maVytah(b) || b.vez != null) continue;
    for (let s = 0; s < b.tpl.length; s++) {
      const top = b.top?.[s] ?? b.floors;
      if (top < 3 || (vchodu + s) % 2) {
        vchodu++;
        continue;
      }
      vchodu++;
      const kde = `${c.id} dům ${b.no} vchod ${s + 1}`,
        sa = sachta(b, s);
      if (!sa) {
        bezMista++;
        continue;
      }
      let prvni = '';
      for (let f = 0; f < top; f++) {
        const F = new Floor(b, s, f, S.seed + n, { vytah: true, kraj: c.kraj } as any),
          L = F.lvl,
          P = F.puts.filter(p => p.k === 'vytah'),
          u = uVytahu(F);
        podest++;
        over(P.length === 1 && !!u, `${kde}, patro ${f}: výtahů ${P.length}`);
        if (!u) continue;
        const klic = u.join() + '/' + P[0].ry.toFixed(2);
        prvni ||= klic;
        over(klic === prvni, `${kde}, patro ${f}: výtah stojí jinde než v přízemí (${klic} × ${prvni})`);
        over(!L.solid[L.i(...u)], `${kde}, patro ${f}: před výtahem něco stojí`);
        const D = L.dosah(...((F.down || F.up)!.at as [number, number]));
        over(!!D[L.i(...u)] || (F.down || F.up)!.at.join() === u.join(), `${kde}, patro ${f}: k výtahu se nedá dojít od schodů`);
        over(
          !L.doors.some(d => d.x === u[0] && d.z === u[1] && d.side === (P[0].ry === 0 ? 'N' : 'W') && Math.abs(P[0].ry) < 2 && P[0].ry >= 0),
          `${kde}, patro ${f}: výtah a dveře ve stejné zdi`
        );
      }
    }
  }
}
over(podest > 300, 'málo podest: ' + podest);
over(bezMista <= vchodu * 0.02, `${bezMista} z ${vchodu} vchodů nemá pro výtah pevné místo`);
console.log(`${vchodu} vchodů, ${podest} podest, bez pevného místa ${bezMista}`);
konec();

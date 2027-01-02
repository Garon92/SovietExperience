// Dovednost, která má u volby pomáhat, ji nesmí nikdy zhoršit: s cvikem šance jen roste a úspora paliva s ní nic nedělá.
import { S, mod } from '../../src/core/state';
import { DOVCS } from '../../src/data/postava';
import { SIT } from '../../src/data/situace';
import type { Vol } from '../../src/data/events';
import { sanceV } from '../../src/game/rezie';
import { konec, nova, over } from './svet';

const CLS = ['hornik', 'doktorka', 'zlodejka', 'veteran', 'elektrikar', 'ridic', 'kuchar', 'mechanik', 'ucitel', 'hudebnik'];
const V = SIT.flatMap(s => (s.o as Vol[]).map(v => ({ id: s.id, v }))).filter(x => x.v.p < 100),
  Z = V.filter(x => x.v.zd);
over(Z.length > 0, 'žádná volba nestojí na dovednosti');
over(!V.some(x => (x.v.m as string) === 'nafta'), 'spotřeba paliva rozhoduje o výsledku příhody');
for (const cls of CLS) {
  nova('vorkuta', 4242);
  S.cls = cls as any;
  for (const { id, v } of Z) {
    let pred = -1;
    for (let d = 0; d <= 100; d += 4) {
      S.dov[v.zd!] = d;
      const s = sanceV(v);
      over(s.p >= pred, `${cls} ${id}: s dovedností ${d} šance klesla na ${s.p}`);
      over(d < 5 || s.z.some(x => x[0] === DOVCS[v.zd!]), `${cls} ${id}: rozpis neřekne, co pomáhá`);
      pred = s.p;
    }
    over(pred > sanceBez(v), `${cls} ${id}: cvik nic nepřidal`);
  }
}
// úspora paliva šanci nemění a spotřebu dál snižuje
nova('vorkuta', 7);
for (const { id, v } of Z) {
  S.dov[v.zd!] = 40;
  S.cls = 'hornik' as any;
  const a = sanceV(v).p,
    u = mod('nafta');
  S.cls = 'ridic' as any;
  over(sanceV(v).p === a, `${id}: úspora paliva změnila šanci`);
  over(mod('nafta') < u, 'řidič přestal jezdit úsporněji');
}
function sanceBez(v: Vol) {
  const d = S.dov[v.zd!];
  S.dov[v.zd!] = 0;
  const p = sanceV(v).p;
  S.dov[v.zd!] = d;
  return p;
}
konec();

// Druhá cesta přes vodu: v každém městě, kde podzemí nějakou má, stojí aspoň jedna, dojde se k ní po suchu, funguje i bez proudu a má svoji cenu.
import { S } from '../../src/core/state';
import { DRUHY_P, mestaP, podzemiM } from '../../src/data/podzemi';
import * as P from '../../src/game/podzemi';
import { Floor } from '../../src/world/interior';
import { konec, nova, over } from './svet';

const KROK = process.env.CAST ? process.env.CAST.split('/').map(Number) : [1, 1];
let kusu = 0,
  kratsi = 0,
  celkem = 0;
for (const [n, m] of mestaP().entries()) {
  const d = podzemiM(m)!,
    o = DRUHY_P[d].obch;
  if (!o || n % KROK[1] !== KROK[0] - 1) continue;
  const { G } = nova(m, 4242),
    pz = S.cities[m].pz!;
  over(!!pz, `${m}: podzemí nestojí`);
  if (!pz) continue;
  const b = G.city.blds[pz.b],
    F = new Floor(b as any, pz.sec, -2, 4242, { biome: 'tundra', danger: 1, pz } as any);
  // totéž, co se stane, když hráč sejde dolů
  F.puts
    .filter(p => p.k === o.vec && (F.rooms[p.room]?.type as string) === `p_${d}2`)
    .forEach((p, i) => ((F.body ||= {})['o' + i] = [p.x, p.z, p.ry]));
  const L = P.obchvaty(F),
    start = F.up!.at,
    cesta = (a: any, k: string) => {
      const c = P.mistoU(F, k);
      return c && F.lvl.path(a, [c], { shut: true, max: 60000 } as any);
    };
  over(L.length > 0, `${m} (${d}): druhá cesta tu není`);
  const C = L.map(k => cesta(start, k)).filter(c => c?.length);
  over(C.length === L.length, `${m} (${d}): k ${L.length - C.length} z ${L.length} se po suchu nedojde`);
  kusu += L.length;
  const pumpa = cesta(start, 'cerp');
  over(!!pumpa?.length, `${m}: k čerpadlu se nedojde`);
  celkem++;
  if (C.length && Math.min(...C.map(c => c!.length)) < (pumpa?.length || 0)) kratsi++;
}
console.log(`měst ${celkem}, druhých cest ${kusu}, blíž než čerpadlo v ${kratsi}`);
over(celkem > 30 / KROK[1], 'zkoušelo se málo měst');
for (const [d, D] of Object.entries(DRUHY_P)) {
  const o = D.obch;
  if (!o) continue;
  over(o.tx.length <= 46 && o.cs.length <= 14, `${d}: popis je dlouhý`);
  over(!!o.hluk || !!o.nrg, `${d}: druhá cesta nic nestojí`);
  over(!(o.hluk === '' && !/potichu/.test(o.tx)) && !(o.hluk && /potichu/.test(o.tx)), `${d}: popis mluví jinak, než to slyší ti dole`);
  over(o.tx.startsWith(o.min + ' min'), `${d}: na tlačítku je jiný čas`);
}
konec();

// Cesta nikdy nejde zbytečnou oklikou a zakázka měří totéž co mapa: kolik kilometrů, kdy tam hráč bude a jestli to stihne.
import { CITIES } from '../../src/data/cities';
import { S, dayN, mk, um } from '../../src/core/state';
import { kmCesty, minutCesty, planCesty, poSouse } from '../../src/game/doprava';
import { denPrijezdu } from '../../src/game/kudytam';
import { nabidky } from '../../src/game/obchod';
import { auto, konec, nova, over } from './svet';

const I = CITIES.map(c => c.id),
  N = I.length,
  P = I.map(a => I.map(b => poSouse(a, b))),
  D = P.map(R => R.map(s => s.km + s.voda));
// ——— síť cest ———
{
  let okl = 0,
    jinak = 0,
    nej = '',
    max = 0;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < i; j++) {
      if (D[i][j] !== D[j][i]) jinak++;
      for (let q = 0; q < N; q++) {
        const u = D[i][j] - D[i][q] - D[q][j];
        if (u > Math.max(80, D[i][j] * 0.04)) okl++;
        if (u > max) ((max = u), (nej = `${I[i]} → ${I[j]} přes ${I[q]}`));
      }
    }
  over(!okl, `zastávkou po cestě se nedá ušetřit nic znatelného (${okl}×, nejvíc ${max} km: ${nej})`);
  over(!jinak, `tam je to stejně daleko jako zpátky (${jinak}×)`);
  over(D[I.indexOf('astrachan')][I.indexOf('gurjev')] < 450 && !poSouse('astrachan', 'gurjev').voda, 'po severním břehu Kaspiku se jde po zemi');
  over(poSouse('baku', 'krasnovodsk').voda > 0, 'z Baku do Krasnovodsku jezdí přívoz');
  over(
    poSouse('kisinev', 'vladivostok').km < 9500,
    `z Moldavska na Dálný východ se kolem Kaspiku nejezdí: ${poSouse('kisinev', 'vladivostok').km} km`
  );
}
// ——— zakázky ———
{
  let n = 0,
    jinak = 0,
    pozde = 0,
    den = 0,
    daleko = 0;
  const kdo: string[] = [];
  for (const [k, id] of I.entries()) {
    for (const vuz of ['', 'bochanek', 'zil', 'sane']) {
      if (vuz && k % 9) continue;
      const { G } = nova(id, 4242 + k);
      S.t = 720;
      S.lvl = 6;
      S.store = [mk('chleb', 60)];
      if (vuz && vuz !== 'sane') auto(vuz as any, 'zk', id, {});
      for (const teren of [false, true]) {
        S.umi = teren ? ['rizTeren'] : [];
        if (teren && !um('rizTeren')) continue;
        G.c.zak = undefined;
        for (const z of nabidky()) {
          if (z.typ !== 'odvoz' && z.typ !== 'tajny') continue;
          n++;
          const c = planCesty(G, z.kam, null);
          if (Math.abs(kmCesty(id, z.kam) - c.km) > 1 && Math.abs(kmCesty(id, z.kam) - c.km - (c.voda || 0)) > 1)
            (jinak++, kdo.length < 6 && kdo.push(`${id}→${z.kam} ${kmCesty(id, z.kam)}/${c.km}/${c.voda}`));
          if (!vuz && denPrijezdu(z.kam) > z.do) (pozde++, kdo.length < 12 && kdo.push(`${id}→${z.kam} do ${z.do}, tam ${denPrijezdu(z.kam)}`));
          if (!vuz && Math.abs(denPrijezdu(z.kam) - dayN(S.t + minutCesty(c))) > 0 && denPrijezdu(z.kam) > dayN(S.t + minutCesty(c))) den++;
          if (!vuz && kmCesty(id, z.kam) > 2500) daleko++;
        }
      }
    }
  }
  over(n > 800, `převozů: ${n}`);
  over(!jinak, `nabídka i mapa říkají stejně kilometrů (${jinak}×) ${kdo.join(', ')}`);
  over(!pozde, `převoz se dá stihnout, když se jde hned (${pozde} z ${n}) ${kdo.join(', ')}`);
  over(!den, `den příjezdu není horší, než co ukáže mapa (${den}×)`);
  over(!daleko, `pěšky nikdo neposílá na druhý konec Svazu (${daleko}×)`);
}
konec();

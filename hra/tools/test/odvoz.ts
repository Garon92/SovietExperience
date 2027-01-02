// Slíbený odvoz se zastávkou cestou: kdo na mapě „jede“, ten opravdu nastoupí a dojede. Přednost má ten, kdo jede do cíle,
// který si hráč vybral, ať si o odvoz řekl první, nebo druhý.
import { S, mk } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { CITIES, MESTO } from '../../src/data/cities';
import { kMestu } from '../../src/data/mista';
import { cestuj } from '../../src/game/cestuj';
import { dopad, planCesty, type Cesta } from '../../src/game/doprava';
import { novyClovek } from '../../src/game/lide';
import { naDalsi, odbocka, zastavCestou } from '../../src/game/odbocky';
import { postav } from '../../src/game/svet';
import { kdeCeka, slib, svezou, ukolOd, vezKam } from '../../src/game/ukoly';
import { kmM } from '../../src/game/vzdalenosti';
import { Yard } from '../../src/game/yard';
import { auto, konec, nova, over } from './svet';

const jde = (c: Cesta) => !c.ne && !(c.pal && c.pal[2] < c.pal[1]) && dopad(c).hp < S.hp;
function svet(od: string, t: string) {
  const { G } = nova(od, 4242) as any,
    a = auto(t, 'u', od);
  G.load = () => ((G.c = S.cities[S.city]), (G.city = postav(G.c)), (G.yard = new Yard(G.c, G.city)));
  Object.assign(S, {
    lvl: 12,
    t: 17 * 1440 + 720,
    inv: [],
    auta: [a],
    store: [mk('kanystr', 35), mk('tusonka', 70)],
    food: 100,
    water: 100,
    warm: 100,
    nrg: 100,
    hp: 100
  });
  a.nak = [mk('kanystr', 3), mk('tusonka', 8)];
  return { G, a };
}
const prosi = (od: string, kam: string, krome = '') => {
  for (let i = 1; i < 30000; i++) {
    const c = novyClovek(od + '/c' + i, rng(i), MESTO[od].kraj) as any;
    if (c.prani === 'domu' && c.pn === kam && c.id !== krome) return c;
  }
};
let jizd = 0,
  obou = 0;
for (const { start: od } of KRAJE_SVAZU) {
  const { G, a } = svet(od, 'ural');
  let tady = 0;
  for (const { id: kam } of CITIES.filter(m => m.id !== od && m.kraj === MESTO[od].kraj && kmM(od, m.id) < 980).sort(
    (x, y) => kmM(od, x.id) - kmM(od, y.id)
  )) {
    if (tady > 1) break;
    const c = planCesty(G, kam, a),
      o = jde(c) ? odbocka(G, c) : null;
    if (!o || naDalsi(o).ne || !jde(o.tam) || !jde(o.dal)) continue;
    const uzel = kMestu(o.id);
    if (uzel === od || uzel === kam || MESTO[uzel]?.kraj !== MESTO[od].kraj) continue;
    const A = prosi(od, uzel),
      B = prosi(od, kam);
    if (!A || !B) continue;
    tady++;
    // motorka má jediné místo, auto jich má víc: přednost rozhoduje jen tam, kde se nevejdou oba
    for (const vuz of ['ural', 'ziguli'])
      for (const poradi of [
        [A, B],
        [B, A]
      ])
        for (const jak of ['přes zastávku', 'přímo']) {
          const { G, a } = svet(od, vuz),
            kdo = `${vuz}, ${od} → ${kam} přes ${o.m.cs}, první si řekl ten ${poradi[0] === A ? 'k zastávce' : 'do cíle'}, ${jak}`;
          for (const p of poradi) (slib(G, structuredClone(p)), (S.t += 3));
          over(S.vezu!.length === 2 && vezKam(A.id) === uzel && vezKam(B.id) === kam, `${kdo}: sliby se nezapsaly`);
          const c = planCesty(G, kam, a),
            q = odbocka(G, c);
          if (!jde(c) || (jak !== 'přímo' && (q?.id !== o.id || naDalsi(q).ne))) continue;
          const karta = jak === 'přímo' ? svezou(kam, a) : svezou(q!.id, a, undefined, kam);
          over(karta.jede.includes(B.id), `${kdo}: na mapě nejede ten, kdo chce do cíle`);
          const mist = vuz === 'ural' ? 1 : 2;
          over(karta.jede.length === (jak === 'přímo' ? 1 : mist), `${kdo}: jede jich ${karta.jede.length}`);
          if (jak !== 'přímo') {
            over(!zastavCestou(q!), `${kdo}: nejde zastavit`);
            over(cestuj(G, planCesty(G, q!.id, a)) === 'ok', `${kdo}: nedojel na zastávku`);
            const sedi = S.vezu!.filter(v => v.jede).map(v => v.id);
            over(sedi.includes(B.id), `${kdo}: z domova odjel bez toho, koho mapa slíbila`);
            over(!!ukolOd(A.id)?.hot === (mist === 2), `${kdo}: na zastávce ${mist === 2 ? 'nevystoupil' : 'vystoupil někdo, kdo nejel'}`);
            if (mist === 1) over(kdeCeka(S.vezu!.find(v => v.id === A.id)!) === od, `${kdo}: kdo se nevešel, nečeká doma`);
            over(svezou(kam, a).jede.includes(B.id), `${kdo}: ze zastávky už dál nejede`);
            obou += +(mist === 2);
          }
          over(cestuj(G, planCesty(G, kam, a)) === 'ok' && !!ukolOd(B.id)?.hot, `${kdo}: do cíle bez pasažéra`);
          jizd++;
        }
  }
}
over(jizd > 90 && obou > 20, `jízd ${jizd}, dva najednou ${obou}`);
konec();

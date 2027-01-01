// Co okna doma a mapa slibují předem, to platí i potom: cena dokoupeného paliva včetně dluhu, recept, který „jde doma“,
// a místo, kde leží věc ve vylepšování.
import { has, kusy, S, type St } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { AUT } from '../../src/data/auta';
import { RECEPTY } from '../../src/data/kraft';
import * as D from '../../src/game/doprava';
import * as DI from '../../src/game/dilna';
import * as O from '../../src/game/obchod';
import { zaKolik } from '../../src/ui/platba';
import { auto, konec, nova, over } from './svet';

const DLUH = 'obcSekera';
// ═════════ palivo z mapy: nápis, cena i to, co z hráče odejde, jsou totéž ═════════
{
  let kolikrat = 0,
    naDluh = 0;
  for (const mesto of ['vorkuta', 'saratov', 'kazan', 'irkutsk', 'riga'])
    for (const [t, kam] of [
      ['zil', 'moskva'],
      ['uaz', 'moskva'],
      ['ural', 'moskva']
    ] as const)
      for (const podil of [2, 1, 0.99, 0.6, 0.31, 0.2, 0]) {
        const { G } = nova(mesto, 4242);
        S.t = 1440 * 17 + 12 * 60;
        S.umi = [DLUH];
        S.auta = [auto(t, 'a1', mesto)];
        const c = D.planCesty(G, kam, S.auta[0]),
          d = D.dokupit(G, c);
        if (!d) continue;
        S.rub = Math.round(d.cena * podil * 10) / 10;
        const { jde, dluh } = O.zaplatim(d.cena),
          napis = zaKolik(d.cena),
          pred = S.rub,
          mel = has(S.store, d.i) + has(S.auta[0].nak, d.i) + has(S.inv, d.i),
          ok = O.koupit(G, d.i, d.n, 'a1'),
          jak = `${mesto} ${t}, palivo za ${d.cena} a v kapse ${pred}: `;
        kolikrat++;
        over(!!ok === jde, jak + `nabídka ${jde ? 'jde' : 'nejde'}, nákup ${ok ? 'prošel' : 'neprošel'}`);
        if (!ok) {
          over(S.rub === pred && !(S.dluhy || []).length, jak + 'nekoupilo se a něco to stálo');
          continue;
        }
        const vznikl = (S.dluhy || []).reduce((a, q) => a + q.kolik, 0);
        over(vznikl === dluh, jak + `slíbený dluh ${dluh}, skutečný ${vznikl}`);
        over(Math.abs(pred - S.rub - (dluh ? pred : d.cena)) < 0.11, jak + `odešlo ${pred - S.rub}`);
        over(/do 7 dní/.test(napis) === !!dluh, jak + `nápis „${napis}“, dluh ${dluh}`);
        if (dluh) over(napis.includes(O.cz(dluh)) && napis.includes(O.hotove(pred)), jak + `nápis „${napis}“ nesedí`);
        if (dluh) naDluh++;
        over(has(S.store, d.i) + has(S.auta[0].nak, d.i) + has(S.inv, d.i) === mel + d.n, jak + 'nepřibylo, co se koupilo');
      }
  over(kolikrat > 40, `palivo šlo dokoupit jen ${kolikrat}krát`);
  over(naDluh > 8, `na dluh jen ${naDluh}krát`);
}
// ═════════ recept, u kterého Zápisník neřekne proč ne, jde doma opravdu vyrobit ═════════
{
  let jde = 0,
    nejde = 0;
  for (const um of [0, 1, 25, 100])
    for (const st of [0, 1, 2, 3])
      for (const plany of [false, true]) {
        const { G } = nova('vorkuta', 4242),
          b = G.c.base;
        for (const k in S.dov) (S.dov as any)[k] = um;
        G.c.stations = {};
        for (const k of ['ponk', 'sici', 'varic', 'apteka', 'kamna', 'sporak']) if (st) G.c.stations[k] = st;
        for (const r of RECEPTY) {
          if (plany) S.plany = [...new Set([...(S.plany || []), r.id])];
          G.floor = null;
          const proc = DI.nepujdeDoma(G, r);
          // doma, se vším ve skladu
          G.floor = { b: { id: b.b }, sec: b.sec, f: b.floor };
          G.isHome = () => true;
          const b2 = DI.brani(G, r, 1, true);
          proc ? nejde++ : jde++;
          over(!proc === !b2, `${r.id}, umí ${um}, dílna ${st}: Zápisník „${proc || 'jde'}“, doma „${b2 || 'jde'}“`);
        }
      }
  over(jde > 200 && nejde > 200, `receptů jde ${jde}, nejde ${nejde}`);
}
// ═════════ kde věc leží ═════════
{
  nova('vorkuta', 4242);
  const z = (d = 50) => ({ i: 'sekera', n: 1, q: 1, d }) as St,
    [A, B, C, E, F] = [z(1), z(2), z(3), z(4), z(5)];
  S.eq = { zbran: A } as any;
  S.inv = [B];
  S.store = [C];
  S.auta = [auto('zil', 'a1', 'vorkuta', { nak: [E] }), auto('uaz', 'a2', 'vorkuta', { nak: [F], jm: 'Zelená' })];
  const K = [A, B, C, E, F].map(s => DI.kdeLezi(s));
  over(K[0][1] === 'na sobě' && K[1][1] === 'v batohu' && K[2][1] === 've skladu', `na sobě, v batohu, ve skladu: ${K.map(k => k[1])}`);
  over(K[3][0] === AUT.zil.ic && K[4][0] === AUT.uaz.ic && K[3][1] !== K[2][1] && K[3][1] !== K[4][1], `ve vozech: ${K[3]} a ${K[4]}`);
  over(ITEMS.sekera && kusy('sekera', 1), 'zkušební věc zmizela');
}
konec();

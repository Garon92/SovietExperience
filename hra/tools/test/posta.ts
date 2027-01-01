// Cizí dopisy: každý jde přečíst a každý někam patří. Kde už nikdo cizí nebydlí, tam dostanou adresu v okolních městech
// a po příjezdu z nich jsou adresy na mapě.
import { add, S, type St } from '../../src/core/state';
import { CITIES } from '../../src/data/cities';
import { maVchod } from '../../src/game/adresa';
import { prestup } from '../../src/game/cestuj';
import { adresaDopisu, postaDo } from '../../src/game/posta';
import { konec, nova, over } from './svet';

const kolik = (L: St[]) => L.reduce((a, s) => a + (s.i === 'dopis' ? s.n : 0), 0),
  jobu = (G: any) => (G.c.board || []).filter((j: any) => j.i === 'dopis' && j.on && !j.h).length,
  nikdo = (G: any) => Object.defineProperty(G, 'volnyByt', { value: () => '', configurable: true, writable: true });

// kde někdo cizí bydlí, dopis má adresu hned
{
  const { G } = nova('vorkuta', 171995);
  S.inv = [{ i: 'dopis', n: 2 }];
  const bylo = jobu(G);
  over(G.use(S.inv[0]), 've městě s cizími lidmi jde dopis přečíst');
  over(kolik(S.inv) === 1 && jobu(G) === bylo + 1, 'z jednoho dopisu je jedna adresa');
}
// město bez cizích: z batohu i ze skladu, po jednom i celá hromádka
for (const mesto of ['vorkuta', 'saratov', 'jakutsk', 'moskva'])
  for (const [vBatohu, veSkladu] of [
    [1, 0],
    [0, 1],
    [3, 9]
  ]) {
    const { G } = nova(mesto, 171995),
      jak = `${mesto} ${vBatohu}+${veSkladu}`;
    S.inv = vBatohu ? [{ i: 'dopis', n: vBatohu }] : [];
    S.store = veSkladu ? [{ i: 'dopis', n: veSkladu }] : [];
    nikdo(G);
    over(G.use(veSkladu ? S.store[0] : S.inv[0]), jak + ': dopis jde přečíst');
    over(kolik(S.inv) === vBatohu + veSkladu && !kolik(S.store), jak + ': žádný se neztratil a všechny jsou v batohu');
    const D = S.inv.filter(s => s.i === 'dopis');
    over(
      D.every(s => CITIES.some(c => c.id === adresaDopisu(s)) && adresaDopisu(s) !== mesto),
      jak + ': každý má adresu jinde'
    );
    // podruhé se neroztřídí jinak a nikam nezmizí
    const pred = JSON.stringify(S.inv);
    over(!G.use(D[0]) && JSON.stringify(S.inv) === pred, jak + ': s adresou jinde počká');
    // cesta tam: adresy na mapě, ostatní zůstanou
    const kam = adresaDopisu(D[0]),
      ma = postaDo(kam),
      zbyde = kolik(S.inv) - ma;
    delete G.volnyByt;
    // jeden z nich hráč nechal doma ve skladu: vezme si ho s sebou
    const z = S.inv.find(s => adresaDopisu(s) === kam)!;
    add(S.store, { ...z, n: 1 });
    if (--z.n <= 0) S.inv.splice(S.inv.indexOf(z), 1);
    prestup(G, kam, S.t);
    over(jobu(G) === ma && kolik(S.inv) === zbyde, `${jak} → ${kam}: z ${ma} dopisů je ${jobu(G)} adres, v batohu zbylo ${kolik(S.inv)} z ${zbyde}`);
    const K = G.c.board.filter((j: any) => j.i === 'dopis').map((j: any) => j.key);
    over(new Set(K).size === K.length && K.every((k: string) => maVchod(G, k)), jak + ': každý jde do jiného bytu, kam se dá dojít');
    over(
      G.c.board.every((j: any) => j.i !== 'dopis' || (j.r.length && j.kdo && j.kde)),
      jak + ': u každého je jméno, adresa i odměna'
    );
  }
konec();

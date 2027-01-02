// Cizí dopisy: každý jde přečíst a každý někam patří. Kde už nikdo cizí nebydlí, tam dostanou adresu v okolních městech
// a po příjezdu z nich jsou adresy na mapě.
import { add, S, val, type St } from '../../src/core/state';
import { CITIES } from '../../src/data/cities';
import { maVchod } from '../../src/game/adresa';
import { prestup } from '../../src/game/cestuj';
import { adresaDopisu, postaDo } from '../../src/game/posta';
import * as D from '../../src/game/doprava';
import * as J from '../../src/game/jizda-vlaku';
import * as K from '../../src/game/koleje';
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
// Ať se jede po mapě, nebo uvnitř vlaku, pošta dopadne stejně: dopis z batohu, ze skladu i z nákladu má po příjezdu adresu, a jen jednu.
for (const kde of ['batoh', 'sklad', 'naklad'])
  for (const jak of ['uvnitr', 'mapa', 'rucne']) {
    const { G } = nova('vorkuta', 4242),
      a = { id: 'v1', t: 'motorova', kde: 'vorkuta', st: 100, nak: [{ i: 'ropa', n: 400 }], up: [], vag: ['sluzba', 'nakladni'] } as any,
      popis = `${kde}, ${jak}: `,
      psani = { i: 'dopis', n: 2, u: ['inta'] } as St;
    S.auta = [a];
    S.trate = K.useky().map(u => K.klicTrati(u[0], u[1]));
    S.umi.push('rizVlak');
    S.inv = [{ i: 'chleb', n: 40 }];
    S.store = [];
    G.c.stations.kamna = 1;
    if (jak !== 'rucne') (kde === 'batoh' ? S.inv : kde === 'sklad' ? S.store : a.nak).push({ ...psani });
    over(jak === 'rucne' || postaDo('inta') === 2, popis + `mapa slibuje ${postaDo('inta')} dopisů`);
    if (jak === 'mapa') {
      const c = D.planCesty(G, 'inta', a);
      over(!c.ne, popis + 'cesta nejde: ' + c.ne);
      prestup(G, 'inta', S.t);
    } else {
      over(J.nastup(G, a), popis + 'nenastoupil');
      over(jak === 'rucne' || postaDo('inta') === 2, popis + `ve vlaku mapa slibuje ${postaDo('inta')}`);
      const r = J.rozjed(G, D.planCesty(G, 'inta', a, 'vorkuta', true)),
        j = S.vlak!.j!;
      over(r === 'ok', popis + 'nevyjel: ' + r);
      if (r !== 'ok') continue;
      over(!S.cities.vorkuta.sklad!.some(s => s.i === 'dopis'), popis + 'dopis zůstal ve skladu');
      j.ud = [];
      S.t = j.t1;
      J.dojel(G, a, j);
      over(J.vystup(G) && S.city === 'inta', popis + 'nevystoupil');
      if (jak === 'rucne') {
        // co se k adrese nedostalo samo, to hráč přečte: pořád je to dopis z dálky, a podle toho se platí
        const V: number[] = [],
          M: number[] = [];
        for (let i = 0; i < 40; i++) {
          for (const [u, kam] of [
            [['inta'], V],
            [undefined, M]
          ] as const) {
            G.c.board = [];
            S.inv = [{ i: 'dopis', n: 1, ...(u ? { u: [...u] } : {}) }];
            G.use(S.inv[0]);
            const job = (G.c.board as any[]).find(q => q.i === 'dopis');
            if (job) kam.push(job.r.reduce((x: number, s: St) => x + val(s), 0));
          }
        }
        const pr = (L: number[]) => L.reduce((x, y) => x + y, 0) / L.length;
        over(
          V.length > 11 && M.length > 11 && pr(V) > pr(M) * 1.15,
          popis + `${V.length}/${M.length}: z dálky ${pr(V).toFixed(0)}, místní ${pr(M).toFixed(0)}`
        );
        continue;
      }
    }
    over(jobu(G) === 2 && !kolik(S.inv) && !kolik(a.nak), popis + `v Intě ${jobu(G)} adres, v batohu ${kolik(S.inv)}, v nákladu ${kolik(a.nak)}`);
    if (jak === 'uvnitr') {
      // příjezd se dopočítává po kouscích a do té doby se nikam nenastupuje
      for (let i = 0; i < 500 && (G as any).lock; i++) await new Promise(r => setTimeout(r));
      over(!(G as any).lock, popis + 'příjezd se nedopočítal');
      over(J.nastup(G, a) && J.vystup(G) && jobu(G) === 2, popis + `po dalším vystoupení ${jobu(G)} adres`);
    }
  }
konec();

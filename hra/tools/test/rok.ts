// Rok: 28 dní, čtyři období po sedmi. Jednou za rok jdou body postavy přerozdělit a nic se při tom neztratí.
import { over, konec, nova } from './svet';
import { S, dayN, maxHp, obdobi } from '../../src/core/state';
import { ATTR, Attr } from '../../src/data/rules';
import { coDoba, denObdobi, denRoku, doObdobi, doRoku, rok, ROK, TYDEN, zaDni } from '../../src/game/rok';
import { jakJe, muzePredelat, predelej, prehod, pridejA, pridejZ, proc, stropA, volnoA } from '../../src/game/prerozdel';
import { stavCest, STAVC } from '../../src/game/doprava';

nova('saratov', 5);
// ——— 1. kalendář ———
for (let d = 1; d <= 90; d++) {
  S.t = (d - 1) * 1440 + 600;
  over(dayN() === d, `den ${d}`);
  over(denObdobi() >= 1 && denObdobi() <= TYDEN && doObdobi() >= 1 && doObdobi() <= TYDEN, `den ${d}: den období ${denObdobi()}`);
  const o = obdobi(),
    p = doObdobi();
  S.t += (p - 1) * 1440;
  over(obdobi() === o, `den ${d}: období se změnilo dřív, než hodiny slíbily`);
  S.t += 1440;
  over(obdobi() === (o + 1) % 4, `den ${d}: ${zaDni(p)} nepřišlo další období`);
}
S.t = 27 * 1440 + 600;
over(rok() === 1 && doRoku() === 1, 'poslední den roku');
S.t += 1440;
over(rok() === 2 && doRoku() === ROK, 'Nový rok');
// ——— 2. ohlásí se jednou ———
{
  const N: string[] = [];
  denRoku(N);
  denRoku(N);
  over(N.length === 1, `Nový rok ohlášen ${N.length}×`);
}
// ——— 3. pás roku říká totéž co hra ———
for (const id of ['saratov', 'jakutsk', 'baku'])
  for (let d = 4; d <= ROK; d += TYDEN) {
    nova(id, 5);
    S.t = (d - 1) * 1440 + 720;
    const D = coDoba(obdobi());
    over(D.cesty === STAVC[stavCest(S.city, S.city)][0].toLowerCase(), `${id} den ${d}: cesty ${D.cesty}`);
    over(D.od < D.do && D.svetlo >= 0 && D.svetlo <= 24, `${id} den ${d}: ${JSON.stringify(D)}`);
  }
// ——— 4. přerozdělení ———
nova('saratov', 5);
S.t = 1440 * 3;
S.lvl = 9;
Object.assign(S.a, { sil: 8 });
S.hp = maxHp() / 2;
const soucet = () => (Object.keys(ATTR) as Attr[]).reduce((n, k) => n + S.a[k], 0),
  pred = soucet(),
  pul = S.hp / maxHp();
over(muzePredelat(), 'první rok už přerozdělit nejde');
const P = jakJe();
over(!!proc(P), 'beze změny jde potvrdit');
pridejA(P, 'sil', -1);
over(!!proc(P) && volnoA(P) === 1, 's volným bodem jde potvrdit');
const kam = (Object.keys(ATTR) as Attr[]).find(k => k !== 'sil' && P.a[k] < stropA(k))!;
pridejA(P, kam, 1);
pridejA(P, kam, 1);
over(volnoA(P) === 0, 'přidalo se víc, než bylo');
over(!proc(P), `nejde potvrdit: ${proc(P)}`);
over(predelej(P), 'přerozdělení neprošlo');
over(soucet() === pred && S.a.sil === 7, `body se ztratily: ${pred} a ${soucet()}`);
over(Math.abs(S.hp / maxHp() - pul) < 0.03, 'zdraví nezůstalo v poměru');
over(!muzePredelat() && !predelej(P), 'jde to podruhé za rok');
S.t += ROK * 1440;
over(muzePredelat(), 'příští rok to nejde');
// strop drží i tady
{
  const Q = jakJe();
  for (let i = 0; i < 40; i++) for (const k of Object.keys(ATTR) as Attr[]) if (k !== kam) pridejA(Q, k, -1);
  for (let i = 0; i < 60; i++) pridejA(Q, kam, 1);
  over(Q.a[kam] <= stropA(kam), `${kam} přes strop: ${Q.a[kam]}`);
  over(
    Object.values(Q.a).every(n => n >= 1),
    'vlastnost klesla pod jedna'
  );
}
void prehod;
void pridejZ;
konec();

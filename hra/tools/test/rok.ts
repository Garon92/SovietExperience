// Rok: 28 dní, čtyři období po sedmi. Jednou za rok jdou body postavy přerozdělit a nic se při tom neztratí.
import { over, konec, nova } from './svet';
import { S, dayN, maxHp, obdobi } from '../../src/core/state';
import { ATTR, Attr, Mod, PERKS } from '../../src/data/rules';
import { coDoba, denObdobi, denRoku, doObdobi, doRoku, rok, ROK, svetloDne, TYDEN, zaDni } from '../../src/game/rok';
import { jakJe, muzePredelat, predelej, prehod, pridejA, pridejZ, proc, stropA, volnoA } from '../../src/game/prerozdel';
import { stavCest, STAVC } from '../../src/game/doprava';
import { slunce } from '../../src/game/nebe';
import { zmeny } from '../../src/ui/prerozdel';
import { celkem, PREHLED } from '../../src/game/bonusy';
import { delkaDne, dnesSvetlo } from '../../src/ui/cas';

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
    over(D.od < D.do && D.svetlo[0] >= 0 && D.svetlo[1] <= 24 && D.svetlo[0] <= D.svetlo[1], `${id} den ${d}: ${JSON.stringify(D)}`);
  }
// ——— 3b. světlo v okně Čas říká totéž co hodiny a obloha, každý den a hlavně na severu ———
for (const id of ['murmansk', 'vorkuta', 'dikson', 'saratov', 'baku']) {
  nova(id, 5);
  for (let d = 1; d <= ROK; d++) {
    S.t = (d - 1) * 1440 + 720;
    const sl = Array.from({ length: 288 }, (_, i) => slunce(i / 12) > -1),
      vidi = sl.filter(Boolean).length / 12,
      D = coDoba(obdobi()).svetlo;
    over(Math.abs(svetloDne() - vidi) < 0.2, `${id} den ${d}: hodiny ${svetloDne().toFixed(1)}, obloha ${vidi.toFixed(1)}`);
    over(svetloDne() >= D[0] - 1e-9 && svetloDne() <= D[1] + 1e-9, `${id} den ${d}: dnes ${svetloDne()} je mimo rozpětí ${D}`);
    const t = delkaDne(D);
    over(t !== 'polární noc' || vidi === 0, `${id} den ${d}: „${t}“, a světlo je ${vidi} h`);
    over(t !== 'polární den' || vidi === 24, `${id} den ${d}: „${t}“, a světlo je ${vidi} h`);
    over((dnesSvetlo() === 'vůbec ne') === (vidi === 0), `${id} den ${d}: dnes ${dnesSvetlo()}, světlo ${vidi} h`);
  }
  // stejný týden vypadá ze všech svých dnů stejně
  for (let o = 0; o < 4; o++) {
    const V = new Set<string>();
    for (let i = 0; i < TYDEN; i++) {
      S.t = (o * TYDEN + i) * 1440 + 720;
      V.add(coDoba(obdobi()).svetlo.join());
    }
    over(V.size === 1, `${id}: období ${o} ukazuje ${V.size} různých rozpětí`);
  }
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
// ——— 5. „Co se změní“ říká přesně to, co se pak stane, při každém zranění ———
const VSE = PREHLED.flatMap(x => x[2]);
let zmenaCelkem = 0;
for (const dil of [1, 0.71, 0.5, 0.33, 0.04])
  for (const [vyd, pov] of [
    [4, 1],
    [7, 0],
    [10, 1]
  ] as const)
    for (const kamA of (Object.keys(ATTR) as Attr[]).filter(k => k !== 'vyd')) {
      nova('saratov', 5);
      S.lvl = 12;
      S.t = 1440 * 3;
      S.a.vyd = vyd;
      if (pov) for (const x of PERKS.filter(x => x.q === 1).slice(0, 2)) S.perks[x.id] = 1;
      // zranění hromotlukovi přidává sílu: kdyby se zdraví v náhledu nepřepočítalo, slíbil by jinou ránu
      S.cesty = ['hromotluk'];
      S.hp = Math.max(1, maxHp() * dil);
      const Q = jakJe();
      for (let i = 0; i < 3; i++) if (pridejA(Q, 'vyd', -1)) pridejA(Q, kamA, 1) || pridejA(Q, 'vyd', 1);
      const druhy = PERKS.filter(x => x.q === 1 && !Q.perks[x.id])[0];
      if (
        pov &&
        pridejZ(
          Q,
          Object.keys(Q.perks).find(id => PERKS.find(x => x.id === id)!.q === 1)!,
          -1
        )
      )
        pridejZ(Q, druhy.id, 1);
      if (proc(Q)) continue;
      const Z = zmeny(Q),
        cisla = () => new Map(VSE.map((m: Mod) => [celkem(m)[0], celkem(m)[1]] as const)),
        pred = cisla();
      over(predelej(Q), `${kamA}: přerozdělení neprošlo`);
      const potom = cisla(),
        doopravdy = [...pred].filter(([n, v]) => potom.get(n) !== v);
      zmenaCelkem += doopravdy.length;
      for (const [n, v] of doopravdy) {
        const z = Z.find(q => q[0] === n);
        over(
          z && z[1] === v && z[2] === potom.get(n),
          `Výdrž ${vyd} → ${kamA}, zdraví ${dil}: „${n}“ slíbilo ${z?.slice(1, 3)}, je ${v} → ${potom.get(n)}`
        );
      }
      for (const z of Z) if (pred.has(z[0])) over(potom.get(z[0]) === z[2], `„${z[0]}“ slíbilo ${z[2]}, je ${potom.get(z[0])}`);
    }
over(zmenaCelkem > 100, `změn bylo jen ${zmenaCelkem}`);
// kde je míň líp, tam je míň zelené
for (const [m, n] of [
  ['eat', -10],
  ['nafta', -10],
  ['dmg', 10]
] as [Mod, number][]) {
  nova('saratov', 5);
  const x = PERKS.find(q => Math.sign(q.m[m] || 0) === Math.sign(n));
  if (!x) continue;
  const Z = zmeny({ ...jakJe(), perks: { [x.id]: 1 } }).find(q => q[0] === celkem(m)[0]);
  over(Z?.[3] === true, `${m} přes ${x.id}: ${Z}`);
}
void prehod;
konec();

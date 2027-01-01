// Stálé zásoby vlaku a aut: kolik čeho si hráč určí, to se doma samo doplní, ať přijede jakkoliv. Na to, co si nechává doma,
// ani na svěřený náklad se přitom nesahá, vůz se nepřeplní a vykládání nechá naložené přesně to, co má.
import { has, kusy, S, type St } from '../../src/core/state';
import { AUT } from '../../src/data/auta';
import * as D from '../../src/game/doprava';
import * as DV from '../../src/game/dvory';
import { cestuj } from '../../src/game/cestuj';
import * as J from '../../src/game/jizda-vlaku';
import * as K from '../../src/game/koleje';
import * as N from '../../src/game/naklad';
import * as O from '../../src/game/obchod';
import { doCela, odpojLok, pripojLok } from '../../src/game/souprava';
import { konec, nova, over } from './svet';

const bez = () => {},
  vuz = (t: string, nak: St[] = [], o: object = {}): O.Auto =>
    ({ id: t + Math.round(S.auta!.length), t, kde: S.city, st: 100, nak, up: [], ...o }) as any,
  doma = () => (O.skladMesta() || S.store) as St[],
  soucet = (i: string, a: O.Auto) => has(doma(), i) + has(a.nak, i);
function vlak(nak: St[] = [], sklad: St[] = [], mesto = 'vorkuta') {
  const q = nova(mesto, 171995),
    a = vuz('parni', nak, { vag: ['sluzba', 'nakladni'] });
  S.auta = [a] as any;
  S.store = sklad;
  S.trate = K.useky().map(([x, y]) => K.klicTrati(x, y));
  return { ...q, a };
}

// ═════════ nastavení: nula věc vyřadí, nesmysl neprojde ═════════
{
  const { a } = vlak();
  N.nastavMit(a, 'uhli', 1000);
  N.nastavMit(a, 'hrebiky', 20.4);
  over(N.mit(a, 'uhli') === 1000 && N.mit(a, 'hrebiky') === 20 && !N.mit(a, 'ocel'), 'nastavené množství neplatí');
  N.nastavMit(a, 'uhli', 1e9);
  over(N.mit(a, 'uhli') === N.MIT_MAX, 'strop množství');
  N.nastavMit(a, 'uhli', NaN);
  N.nastavMit(a, 'hrebiky', -3);
  over(!a.mit, `po vynulování zbylo ${JSON.stringify(a.mit)}`);
  over(!N.jdeMit(kusy('sekera', 1)) && !N.jdeMit(kusy('esus', 1)) && N.jdeMit(kusy('hrebiky', 1)), 'co jde mít ve stálých zásobách');
}
// ═════════ doplnění: přesně chybějící kusy, nic se neztratí, podruhé už nic ═════════
for (const [ve, sklad, chce] of [
  [0, 3000, 1000],
  [300, 3000, 1000],
  [1200, 3000, 1000],
  [0, 400, 1000],
  [0, 0, 1000]
]) {
  const { a } = vlak(ve ? [kusy('uhli', ve)] : [], sklad ? [kusy('uhli', sklad)] : []),
    jak = `ve vlaku ${ve}, doma ${sklad}, má mít ${chce}: `;
  N.nastavMit(a, 'uhli', chce);
  const r = N.doplnMit(a),
    ma = has(a.nak, 'uhli');
  over(ma === Math.max(ve, Math.min(chce, ve + sklad)), jak + `veze ${ma}`);
  over(soucet('uhli', a) === ve + sklad, jak + 'uhlí se ztratilo nebo přibylo');
  over((r.chybi[0]?.[1] || 0) === Math.max(0, chce - ma), jak + `hlásí, že chybí ${JSON.stringify(r.chybi)}`);
  over(!N.doplnMit(a).L.length, jak + 'podruhé se nakládá znovu');
}
// ═════════ plán řekne předem přesně to, co se pak naloží; palivo jde napřed, ať ho má hráč v seznamu kdekoli ═════════
for (const [t, pal] of [
  ['kamaz', 'ropa'],
  ['ziguli', 'kanystr'],
  ['ural', 'kanystr'],
  ['motorova', 'kanystr'],
  ['parni', 'uhli']
])
  for (const volno of [0, 0.4, 2, 3, 200])
    for (const obracene of [0, 1]) {
      if (!AUT[t]) {
        over(false, 'neznámé vozidlo ' + t);
        continue;
      }
      nova('vorkuta', 171995);
      const a = vuz(t, []);
      S.auta = [a] as any;
      // náklad, po kterém zbude jen tolik beden, kolik zkouška chce
      const plnych = Math.max(0, Math.floor((O.kapacita(a) - volno) / O.objem('cihly')));
      if (plnych) a.nak = [kusy('cihly', plnych)];
      S.store = [kusy('drevo', 60), kusy(pal, 60), kusy('tusonka', 30), kusy('hrebiky', 500)];
      const L: [string, number][] = [
        ['drevo', 30],
        ['hrebiky', 200],
        ['tusonka', 12],
        [pal, 30],
        ['ocel', 5]
      ];
      if (obracene) L.reverse();
      for (const [i, n] of L) N.nastavMit(a, i, n);
      const jak = `${t}, volno ${volno}, ${obracene ? 'pozpátku' : 'popořadě'}: `,
        P = N.planMit(a),
        bylo = Object.fromEntries(P.map(q => [q.i, has(a.nak, q.i)])),
        // kolik by se vešlo samotného paliva
        sam = Math.min(30, O.vejde(a.id, pal)),
        nic = L.every(([i]) => !O.vejde(a.id, i));
      over(JSON.stringify(N.planMit(a)) === JSON.stringify(P) && a.nak.every(s => s.i === 'cihly'), jak + 'plán něco přeložil');
      const r = N.doplnMit(a);
      for (const q of P) over(has(a.nak, q.i) - bylo[q.i] === q.jde, jak + `${q.i}: slíbil ${q.jde}, naložil ${has(a.nak, q.i) - bylo[q.i]}`);
      over(has(a.nak, pal) === sam, jak + `paliva ${has(a.nak, pal)}, vešlo by se ${sam}`);
      over(P.find(q => q.i === 'ocel')!.doma === 0 && r.chybi.some(q => q[0] === 'ocel'), jak + 'ocel doma není a neřekne se to');
      over(O.zabira(a) <= O.kapacita(a) + 1e-6 || !r.L.length, jak + 'vůz je přeplněný');
      if (nic) over(!r.L.length && P.every(q => !q.jde), jak + `do plného naložil ${JSON.stringify(r.L)}`);
    }
// ═════════ co si hráč doma nechává, to tam zůstane ═════════
{
  const { a } = vlak([], [kusy('prkna', 100)]);
  (S.cities[S.city].min ||= {}).prkna = 2;
  const nech = DV.necha(S.city, 'prkna');
  N.nastavMit(a, 'prkna', 500);
  N.doplnMit(a);
  over(nech > 0 && has(S.store, 'prkna') === nech && has(a.nak, 'prkna') === 100 - nech, `necháno ${nech}, doma ${has(S.store, 'prkna')}`);
}
// ═════════ plný vlak se nepřeplní a řekne to ═════════
{
  const { a } = vlak([], [kusy('uhli', 9000), kusy('cihly', 9000)]);
  N.nastavMit(a, 'cihly', 9000);
  N.nastavMit(a, 'uhli', 9000);
  const r = N.doplnMit(a);
  over(!O.prelozeno(a), `přeplněno: ${O.zabira(a)} z ${O.kapacita(a)}`);
  over(r.plno.length === 2 && !r.chybi.length && /nevešlo/i.test(N.rekniMit(a, r)), `plný vlak: ${N.rekniMit(a, r)}`);
}
// ═════════ svěřený náklad není zásoba: nepočítá se do ní a doma se nevyloží ═════════
{
  const { a } = vlak([kusy('drevo', 200)], [kusy('drevo', 500)]);
  S.zak = [{ id: 'z', typ: 'odvoz', i: 'drevo', n: 200, kam: 'inta', do: 99, kdo: 'x' }] as any;
  N.nastavMit(a, 'drevo', 50);
  N.doplnMit(a);
  over(has(a.nak, 'drevo') === 250, `svěřeno 200 a zásoba 50: veze ${has(a.nak, 'drevo')}`);
  N.nastavMit(a, 'drevo', 20);
  over(N.kVylozeniN(a) === 30 && N.vyloz(a) === 30 && has(a.nak, 'drevo') === 220, `po vyložení přebytku veze ${has(a.nak, 'drevo')}`);
  // svěřený materiál se sám nevyloží ani bez stálé zásoby: zůstal by doma a zákazník by ho nedostal
  N.nastavMit(a, 'drevo', 0);
  a.nak = [kusy('cihly', 90)];
  S.zak![0].i = 'cihly';
  S.zak![0].n = 60;
  over(N.vyloz(a) === 30 && has(a.nak, 'cihly') === 60, `svěřených cihel zůstalo ${has(a.nak, 'cihly')}`);
}
// ═════════ vykládání: určené kusy zůstanou, přebytek jde do skladu, ostatní jako dřív ═════════
{
  const { a } = vlak([kusy('uhli', 1300), kusy('hrebiky', 50), kusy('srot', 40), kusy('tusonka', 7)]);
  N.nastavMit(a, 'uhli', 1000);
  N.nastavMit(a, 'hrebiky', 20);
  over(N.kVylozeniN(a) === 370, `k vyložení ${N.kVylozeniN(a)}`);
  over(N.vyloz(a) === 370, 'vyložilo se jinak, než bylo napsané');
  over(has(a.nak, 'uhli') === 1000 && has(a.nak, 'hrebiky') === 20 && !has(a.nak, 'srot') && has(a.nak, 'tusonka') === 7, 'po vyložení');
  S.zamky = ['hrebiky'];
  N.nastavMit(a, 'hrebiky', 5);
  over(!N.vyloz(a) && has(a.nak, 'hrebiky') === 20, 'zamčené se vyložilo');
}
// ═════════ jen doma: jinde ani za jízdy se nic nedoplní ═════════
{
  const { a } = vlak([], [kusy('uhli', 500)]);
  N.nastavMit(a, 'uhli', 100);
  a.kde = 'inta';
  over(!N.doplnMit(a).L.length && !N.doplnVozy().length, 'doplnil se vlak, který stojí jinde');
  a.kde = S.city;
  a.trasa = 't';
  over(!N.doplnVozy().length && !has(a.nak, 'uhli'), 'vzalo se autu, které jezdí na trase');
  delete a.trasa;
  over(N.doplnVozy().length === 1 && has(a.nak, 'uhli') === 100, 'doma se nedoplnil');
}
// ═════════ příjezd domů vlakem i přes mapu, s vykládáním i bez něj ═════════
for (const vyl of [0, 1]) {
  const { G, a } = vlak([kusy('uhli', 900), kusy('tusonka', 30), kusy('srot', 25), kusy('hrebiky', 3)]);
  S.cities.vorkuta.sklad = [];
  N.nastavMit(a, 'hrebiky', 20);
  N.nastavMit(a, 'uhli', 1000);
  if (vyl) S.vylV = 1;
  // tam uvnitř vlaku, zpátky taky
  over(J.nastup(G, a), 'nenastoupil');
  for (const [od, kam] of [
    ['vorkuta', 'inta'],
    ['inta', 'vorkuta']
  ]) {
    if (kam === 'vorkuta') S.cities.vorkuta.sklad = [kusy('uhli', 2000), kusy('hrebiky', 80)];
    const r = J.rozjed(G, D.planCesty(G, kam, a, od, true)),
      j = S.vlak?.j;
    over(r === 'ok' && !!j, `${od} → ${kam}: ${r}`);
    if (!j) break;
    j.ud = [];
    S.t = j.t1;
    J.dojel(G, a, j);
    if (kam === 'inta') over(has(a.nak, 'hrebiky') === 3, 'v cizím městě přibyly hřebíky');
  }
  const jak = `vlakem domů${vyl ? ' s vykládáním' : ''}: `;
  over(has(a.nak, 'uhli') === 1000 && has(a.nak, 'hrebiky') === 20, jak + `uhlí ${has(a.nak, 'uhli')}, hřebíky ${has(a.nak, 'hrebiky')}`);
  over(has(a.nak, 'srot') === (vyl ? 0 : 25), jak + `šrot ${has(a.nak, 'srot')}`);
}
{
  const { G } = nova('vorkuta', 171995),
    t = Object.keys(AUT).find(k => AUT[k].kudy === 'silnice' && AUT[k].pali?.[0] === 'kanystr')!,
    a = vuz(t, [kusy('kanystr', 3), kusy('tusonka', 4)]);
  S.auta = [a] as any;
  S.store = [];
  N.nastavMit(a, 'obvaz', 5);
  over(cestuj(G, D.planCesty(G, 'inta', a), bez) === 'ok' && S.city === 'inta' && !has(a.nak, 'obvaz'), 'autem do Inty');
  S.cities.vorkuta.sklad = [kusy('obvaz', 9)];
  over(
    cestuj(G, D.planCesty(G, 'vorkuta', a), bez) === 'ok' && has(a.nak, 'obvaz') === 5 && has(S.store, 'obvaz') === 4,
    `autem domů: obvazů ${has(a.nak, 'obvaz')}`
  );
}
// ═════════ hromadný prodej nechá ve voze, co má vždycky vézt, ať je hráč venku, nebo uvnitř ═════════
{
  const { G, a } = vlak([kusy('hrebiky', 90), kusy('srot', 40), kusy('drevo', 250)]);
  S.zak = [{ id: 'z', typ: 'odvoz', i: 'drevo', n: 200, kam: 'inta', do: 99, kdo: 'x' }] as any;
  N.nastavMit(a, 'hrebiky', 20);
  N.nastavMit(a, 'drevo', 50);
  const jde = (k: O.Kam) => ['hrebiky', 'srot', 'drevo'].map(i => O.naProdej(k, i)).join();
  over(jde(a.id) === '70,40,0', `na prodej z vlaku ${jde(a.id)}`);
  J.nastup(G, a);
  over(jde('sklad') === '70,40,0', `na prodej zevnitř vlaku ${jde('sklad')}`);
}
// ═════════ druhý stroj: co měl vozit, převezme vlak; výměna v čele a odpojení s tím nehnou ═════════
{
  const { a } = vlak([], [kusy('ocel', 300)]),
    b = vuz('parni', []);
  (S.auta as any).push(b);
  N.nastavMit(a, 'uhli', 1000);
  N.nastavMit(b, 'uhli', 50);
  N.nastavMit(b, 'ocel', 12);
  pripojLok(a, b);
  over(N.mit(a, 'uhli') === 1000 && N.mit(a, 'ocel') === 12, `po připojení ${JSON.stringify(a.mit)}`);
  over(!doCela(a, 0) && N.mit(a, 'uhli') === 1000, 'výměna v čele smazala zásoby');
  over(!odpojLok(a, 0, 'b2') && N.mit(a, 'uhli') === 1000, 'odpojení smazalo zásoby');
  // přežije uložení
  over(N.mit(JSON.parse(JSON.stringify(a)), 'ocel') === 12, 'zásoby se neuloží');
}
konec();

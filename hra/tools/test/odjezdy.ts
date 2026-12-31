// Slib a skutečnost: vlak nedojede dřív, než odjel, rada z trhu počítá s celou dávkou, svěřený náklad se sám neprodá,
// stojany na benzince jsou pevné a potrubí ani úzkokolejka nemají mezi díly díru.
import { konec, nova, over } from './svet';
import { kusy, S } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { okoli } from '../../src/data/mista';
import { zastM } from '../../src/data/zastavky';
import { ZB, ZBOZI } from '../../src/data/zbozi';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import * as K from '../../src/game/koleje';
import * as O from '../../src/game/obchod';
import * as DV from '../../src/game/dvory';
import { planCesty } from '../../src/game/doprava';
import { jeNastupiste, naNastupisti } from '../../src/game/nadrazi';
import { patro, STOJANY } from '../../src/world/domy';
import { entU, type Estate } from '../../src/world/estate';

const { G } = nova('moskva', 4242);
// ═════════ jízdní řád ═════════
S.rub = 1e5;
S.trate = K.useky().map(u => K.klicTrati(u[0], u[1]));
let smeru = 0,
  nejdele = 0;
for (const t of [40 * 1440 + 745, 41 * 1440 + 1415]) {
  S.t = t;
  for (const m of Object.keys(MESTO)) {
    if (!K.naTrati(m)) continue;
    S.city = m;
    // zastávka na trati nádraží nemá, odjíždí se z ní jen po jejím úseku
    const z0 = zastM(m),
      R = K.jizdniRad(m).filter(q => !q.nakl && (!z0 || (q.k === K.klicTrati(z0.a, z0.b) && K.sousedi(m).includes(q.z))));
    for (const [a, b] of K.useky().filter(u => u[0] === m || u[1] === m)) {
      const z = a === m ? b : a;
      over(
        R.some(q => q.z === z),
        `${m}: na tabuli chybí ${z}, i když je trať hotová`
      );
    }
    for (const q of R) {
      smeru++;
      const za = K.odjezdZa(q.k, q.z),
        c = planCesty(G, q.z, K.SPOJ());
      if (za === null) {
        over(false, `${m} → ${q.z}: na tabuli je, ale neodjíždí`);
        continue;
      }
      nejdele = Math.max(nejdele, za);
      // vlak, který stojí, odjede, až dostojí; ten, co teprve přijede, tu napřed postojí
      const tab = Math.min(...R.filter(x => x.z === q.z && x.k === q.k).map(x => x.stoji || x.za + 34));
      over(z0 || Math.abs(tab - za) < 0.01, `${m} → ${q.z}: tabule říká za ${Math.round(tab)} min, jízdenka za ${Math.round(za)}`);
      over(c.den * 1440 > za, `${m} → ${q.z}: odjezd za ${Math.round(za)} min, ale v cíli už za ${Math.round(c.den * 1440)}`);
    }
  }
}
over(smeru > 2500, `vzorek směrů je malý: ${smeru}`);
over(nejdele < 1440, `na vlak se čeká ${Math.round(nejdele / 60)} h`);
// kdo čeká na vlak, stojí na nástupišti
let nastupist = 0;
for (const m of Object.keys(MESTO).slice(0, 90)) {
  const E = postav(nove(m));
  S.city = m;
  if (!E.trat) continue;
  const L = naNastupisti(E);
  nastupist += +!!L.length;
  for (const p of L) over(jeNastupiste(E.trat, p) && E.lvl.free(p[0], p[1]), `${m}: na vlak se čeká mimo nástupiště na ${p}`);
}
over(nastupist > 25, `nástupišť, kde se dá čekat, je jen ${nastupist}`);

// ═════════ trh ═════════
let rad = 0;
for (const doma of ['moskva', 'vorkuta', 'kyjev', 'taskent', 'riga', 'irkutsk']) {
  nova(doma, 777);
  // hráč zná čerstvé ceny odevšad
  for (const m of Object.keys(MESTO)) O.zapisCeny(m);
  for (const z of ZBOZI)
    for (const [np, nk] of [
      [1, 1],
      [40, 40],
      [400, 60]
    ]) {
      const s = O.kamS(z.id, np, nk);
      if (!s) continue;
      rad++;
      over(s.prodat ? s.tam >= s.tu * 1.119 : s.tu >= s.tam * 1.119, `${doma}/${z.id}: rada na ${s.n} kusů, ale rozdíl nestojí za řeč`);
      const jinde = s.prodat ? O.cenaProdeje(kusy(ZB[z.id].i, s.n), s.n, s.mesto) : O.cenaKoupe(ZB[z.id].i, s.n, s.mesto);
      over(
        Math.abs(jinde / s.tam - 1) < 0.12,
        `${doma}/${z.id}: rada slibuje za ${s.n} kusů ${Math.round(s.tam)}, město ${s.mesto} ${Math.round(jinde)}`
      );
      over(s.n === (s.prodat ? np : nk), `${doma}/${z.id}: rada počítá s ${s.n} kusy místo ${s.prodat ? np : nk}`);
    }
}
over(rad > 100, `rad, kam zboží vézt, je jen ${rad}`);
{
  // svěřené se neprodá tlačítkem ani neodveze řidičem, ve kterékoli hromádce leží
  nova('saratov', 5);
  S.store = [{ i: 'obili', n: 30 }] as any;
  S.inv = [{ i: 'obili', n: 12 }] as any;
  const pred = DV.kPrevozu('saratov', 'obili');
  S.zak = [
    { id: 'a', typ: 'odvoz', i: 'obili', n: 20, kam: 'kazan' },
    { id: 'b', typ: 'dovoz', i: 'obili', n: 5, kam: 'saratov' }
  ] as any;
  over(O.sverene('obili') === 20, 'svěřený je jen odvoz, ne to, co má hráč sehnat');
  over(O.bezSverenych('obili') === O.poRuce('obili') - 20, `jedno tlačítko prodá i svěřené: ${O.bezSverenych('obili')}`);
  // dvanáct ze svěřených je v batohu: ve skladu musí zbýt těch osm, co k nim chybí, a ani o jeden míň
  for (const [batoh, zbyde] of [
    [12, 8],
    [0, 20],
    [25, 0]
  ]) {
    S.inv = batoh ? ([{ i: 'obili', n: batoh }] as any) : [];
    over(
      DV.kPrevozu('saratov', 'obili') === Math.max(0, Math.min(pred, 30 - zbyde)),
      `v batohu ${batoh}: řidič odveze ${DV.kPrevozu('saratov', 'obili')} z ${pred}`
    );
  }
  S.inv = [{ i: 'obili', n: 12 }] as any;
}

// ═════════ venku ═════════
const cesta = (E: Estate, od: number[]) => {
  const L = E.lvl,
    v = new Set<number>([L.i(od[0], od[1])]),
    Q = [od];
  while (Q.length) {
    const [x, z] = Q.pop()!;
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const i = L.i(x + a, z + b);
      if (L.in(x + a, z + b) && !v.has(i) && L.free(x + a, z + b) && !L.edge(x, z, a, b)) (v.add(i), Q.push([x + a, z + b]));
    }
  }
  return v;
};
const pocty: Record<string, number> = {};
for (const m of Object.keys(MESTO))
  for (const p of okoli(m)) {
    if (!['benzinka', 'dul', 'rafinerie', 'solivar'].includes(p.typ)) continue;
    const E = postav(nove(p.id)),
      L = E.lvl,
      V = cesta(E, E.start as number[]);
    pocty[p.typ] = (pocty[p.typ] || 0) + 1;
    for (const b of E.blds) {
      if (b.kind !== 'benzinka') continue;
      const c = entU(patro(b, 0, 0)),
        na = (u: number, v: number) => (b.dir ? [b.x + b.D + v, b.z + b.L - 1 - u] : [b.x + u, b.z + b.D + v]) as [number, number];
      for (const s of [-1, 1])
        for (const d of [-0.55, 0.55]) {
          const [x, z] = na(Math.floor(c + s * STOJANY.x + d), STOJANY.rada);
          over(!L.free(x, z), `${p.id}: stojan na ${x},${z} jde projít`);
          over(
            [-1, 1].some(q => V.has(L.i(...na(Math.floor(c + s * STOJANY.x + d), STOJANY.rada + q)))),
            `${p.id}: ke stojanu na ${x},${z} se nedá dojít`
          );
        }
      over(V.has(L.i(...na(Math.floor(c), 0))) || V.has(L.i(...na(Math.floor(c), 1))), `${p.id}: ke dveřím benzinky se nedá dojít`);
    }
    // díly potrubí a kolejí v jedné řadě na sebe navazují přesně, nebo mezi nimi díl chybí celý
    for (const [K1, d] of [
      [['ropovod', 'ropovod_dira'], 4],
      [['uzka_kolej', 'uhelny_vozik'], 3]
    ] as [string[], number][]) {
      const R = new Map<string, number[]>();
      for (const q of E.props)
        if (K1.includes(q.k)) {
          const sv = Math.abs(Math.sin(q.ry)) > 0.5,
            k = sv + ':' + (sv ? q.x : q.z);
          R.set(k, [...(R.get(k) || []), sv ? q.z : q.x]);
        }
      for (const [k, A] of R) {
        A.sort((a, b) => a - b);
        // samotný vozík jinde na dvoře není vlečka
        for (let i = 1; i < A.length; i++) {
          const o = A[i] - A[i - 1];
          over(Math.abs(o / d - Math.round(o / d)) < 0.01, `${p.id}: ${K1[0]} má mezi díly na ${k} díru ${(o - d).toFixed(1)}`);
        }
      }
    }
    if (p.typ === 'rafinerie')
      over(
        E.props.some(q => q.k === 'ropovod_dira'),
        `${p.id}: ropovodem se nedá projít`
      );
    if (p.typ === 'dul') over(E.props.filter(q => q.k === 'uhelny_vozik').length >= 3, `${p.id}: u dolu chybí vozíky`);
  }
over(pocty.benzinka > 80 && pocty.dul > 30 && pocty.rafinerie > 20, 'vzorek míst je malý: ' + JSON.stringify(pocty));
konec();

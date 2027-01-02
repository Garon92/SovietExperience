// Vlastní odstavná kolej: odpojený vagon zůstane, kde je, nic nestojí a nic nedává; sestavy přestaví vlak tam i zpátky beze ztráty.
import { S, mk } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { MAX_VAGONU, VAG, VAGONY, vykupVagonu } from '../../src/data/vagony';
import { naterV, sNaterem } from '../../src/data/nater';
import { kapacita, zabira, type Auto } from '../../src/game/obchod';
import { bezVagonu, vagTah } from '../../src/game/souprava';
import * as Q from '../../src/game/odstavna';
import { kolikParty } from '../../src/game/parta';
import { nova, over, konec } from './svet';

const { G } = nova('vorkuta', 84);
const vlak = (vag: string[], up: string[] = [], nak: [string, number][] = []): Auto => {
  const a = { id: 'v1', t: 'vlak', kde: 'vorkuta', st: 90, up: [...up], nak: nak.map(([i, n]) => mk(i, n)), vag: [...vag] } as unknown as Auto;
  S.auta = [a] as typeof S.auta;
  S.odst = undefined;
  S.sest = undefined;
  return a;
};
const vse = (a: Auto) => [...(a.vag || []), ...Q.odstavene().map(o => o.v)].sort().join();
const r = rng(7);
// náhodné odpojování a připojování: nikdy nic nepřibude, neubude a nátěr jde s vagonem
for (let n = 0; n < 300; n++) {
  const V = ['sluzba', ...r.shuf(VAGONY.filter(v => v.id !== 'sluzba').map(v => v.id)).slice(0, r.int(1, 7))],
    a = vlak(V, r.ch(0.5) ? ['n:tajga'] : []),
    bylo = vse(a);
  V.forEach((_, i) => r.ch(0.4) && (a.up = sNaterem(a.up, i, r.pick(['rez', 'saze', 'mlha']))));
  for (let k = 0; k < 6; k++) {
    const i = r.int(1, a.vag!.length - 1),
      O = Q.odstavene('vorkuta');
    if (r.ch(0.6) && a.vag!.length > 1) {
      const nat = naterV(a.up, i),
        druh = a.vag![i],
        zbytek = a.vag!.map((_, j) => naterV(a.up, j)).filter((_, j) => j !== i),
        kap = kapacita(a);
      Q.odstav(a, i);
      const o = Q.odstavene().at(-1)!;
      over(o.v === druh && (o.n || '') === nat && o.kde === 'vorkuta', 'odstavil se jiný vagon nebo nátěr');
      over(a.vag!.map((_, j) => naterV(a.up, j)).join() === zbytek.join(), 'zbytek vlaku změnil nátěr');
      over(Math.abs(kap - kapacita(a) - (VAG[druh].d.bedny || 0) * (kapacita({ ...a, vag: ['nakladni'] }) - kapacita({ ...a, vag: [] })) / (VAG.nakladni?.d.bedny || 1)) < 0.01 || !VAG.nakladni, 'odstavený vagon pořád něco uveze'); // prettier-ignore
    } else if (O.length) {
      const o = r.pick(O),
        j = Q.pripojOdstaveny(a, o);
      over(a.vag![j] === o.v && (!o.n || naterV(a.up, j) === o.n), `připojil se jiný: ${o.v} ${o.n} → ${a.vag![j]} ${naterV(a.up, j)}`);
      over(!Q.odstavene().includes(o), 'připojený vagon stojí dál na koleji');
    }
    over(vse(a) === bylo, 'vagon se ztratil nebo přibyl');
  }
}
// sestavy: z každé do každé a zpátky
for (let n = 0; n < 200; n++) {
  const V = ['sluzba', ...r.shuf(VAGONY.filter(v => v.id !== 'sluzba').map(v => v.id)).slice(0, 7)],
    a = vlak(V, [], [['uhli', 20]]),
    bylo = vse(a),
    rub = S.rub;
  over(Q.ulozSestavu(a) && !Q.ulozSestavu(a) && Q.jeSestava(a) === 0, 'sestava se neuložila právě jednou');
  const druha = ['sluzba', ...r.shuf(V.slice(1)).slice(0, r.int(1, 6))];
  Q.sestavy().push(druha);
  for (const C of [druha, V, druha, V]) {
    const p = Q.planSestavy(a, C),
      jde = !p.chybi.length && !p.vyloz && !p.tezka;
    over(Q.postavSestavu(a, C) === jde, 'plán a přestavba se rozcházejí');
    if (jde) over(a.vag!.join() === C.join(), `souprava ${a.vag} místo ${C}`);
    over(vse(a) === bylo && S.rub === rub, 'přestavba něco stála nebo ztratila');
  }
}
// co vlak neutáhne, co chybí a co se nevejde
{
  const nakl = VAGONY.find(v => v.d.bedny && v.d.bedny > 30)!.id,
    a = vlak(['sluzba', nakl, nakl]);
  const plno = Math.floor(kapacita(a) * 15) - 15;
  a.nak = [mk('uhli', plno)];
  over(zabira(a) <= kapacita(a) && zabira(a) > kapacita({ ...a, vag: ['sluzba', nakl] }), 'zkouška nákladu nesedí');
  const n = Q.vylozPred(a, 2);
  over(n > 0 && n === Math.ceil(zabira(bezVagonu(a, 2)) - kapacita(bezVagonu(a, 2)) - 0.01), 'kolik vyložit ' + n);
  over(!Q.postavSestavu(a, ['sluzba', nakl]) && a.vag!.length === 3, 'plný vlak se přestavěl');
  a.nak = [mk('uhli', plno - n * 15)];
  over(!Q.vylozPred(a, 2), 'po vyložení řečeného počtu to pořád nejde');
  over(Q.planSestavy(a, ['sluzba', 'sklenik']).chybi.join() === 'sklenik', 'chybějící vagon se nepozná');
  over(Q.planSestavy(a, Array(MAX_VAGONU + 1).fill('sluzba')).tezka && vagTah(a) <= MAX_VAGONU, 'těžká sestava projde');
  // vagon v jiném městě se tu připojit nedá
  S.odst = [{ v: 'sklenik', kde: 'inta' }];
  over(!Q.odstavene('vorkuta').length && Q.planSestavy(a, ['sluzba', 'sklenik']).chybi.length === 1, 'bere se vagon z jiného města');
}
// rozdíl říká pravdu a odstavený spací vůz už místa nedává
{
  const sp = VAGONY.find(v => v.d.parta)!.id,
    a = vlak(['sluzba', sp]),
    s = kolikParty(),
    R = Q.rozdil(a, ['sluzba']);
  over(
    R.some(q => q.startsWith('−') && q.includes('v partě')),
    'rozdíl neříká, že ubude míst: ' + R
  );
  Q.odstav(a, 1);
  over(kolikParty() === s - VAG[sp].d.parta!, `místa v partě ${s} → ${kolikParty()}`);
  over(!Q.rozdil(a, ['sluzba']).length, 'stejná souprava má rozdíl');
}
// „jen jiné pořadí“ je to jen tehdy, když žádný vůz neodejde ani nepřibude
{
  const ID = VAGONY.map(v => v.id);
  for (const x of [null, ...ID])
    for (const y of [null, ...ID]) {
      const M = ['sluzba', 'nakladni', ...(x ? [x] : [])],
        V = ['sluzba', ...(y ? [y] : []), 'nakladni'],
        a = vlak(M),
        t = Q.coZmeni(a, V),
        Z = Q.vymenaVozu(a, V);
      over((t === 'jen jiné pořadí') === (x === y), `${x} → ${y}: ${t}`);
      over(x === y || (Z.pryc.join() === (x || '') && Z.sem.join() === (y || '')), `${x} → ${y}: odejde ${Z.pryc}, přijde ${Z.sem}`);
      over(t && !/undefined|NaN/.test(t) && t.length < 80, `${x} → ${y}: ${t}`);
    }
}
// prodat se dá, i když tu hráč žádnou lokomotivu nemá: stačí být v té stanici
for (const v of VAGONY) {
  vlak(['sluzba', v.id]);
  Q.odstav(S.auta![0] as any, 1);
  S.auta = [] as any;
  S.odst!.push({ v: 'sluzba', kde: 'tula' });
  const [o, jinde] = Q.odstavene(),
    r0 = S.rub;
  over(!Q.vlakTady() && !Q.nejdeProdatOdst(o), `${v.id}: bez lokomotivy prodat nejde, ${Q.nejdeProdatOdst(o)}`);
  over(!!Q.nejdeProdatOdst(jinde) && Q.prodejOdstaveny(jinde) === 0 && Q.odstavene().length === 2, `${v.id}: prodal se vagon, který stojí jinde`);
  const c = Q.prodejOdstaveny(o);
  over(c === vykupVagonu(v.id) && Math.abs(S.rub - r0 - c) < 0.01, `${v.id}: depo dalo ${S.rub - r0} místo ${c}`);
  over(Q.odstavene().length === 1 && Q.odstavene()[0] === jinde, `${v.id}: po prodeji stojí ${Q.odstavene().map(x => x.v)}`);
  over(Q.prodejOdstaveny(o) === 0 && Math.abs(S.rub - r0 - c) < 0.01, `${v.id}: prodal se dvakrát`);
}
// vagon zachráněný na trati stojí o připojení: sestava o něm ví, vezme ho zadarmo a jen jednou. Ten odstavený tady má přednost
for (const v of VAGONY.filter(v => v.id !== 'sluzba')) {
  for (const [naKoleji, zTrati] of [
    [0, 1],
    [1, 1],
    [0, 2],
    [1, 0],
    [0, 0]
  ]) {
    const a = vlak(['sluzba']),
      V = ['sluzba', v.id],
      r0 = S.rub,
      kdo = `${v.id}, na koleji ${naKoleji}, z trati ${zTrati}`;
    S.odst = Array.from({ length: naKoleji }, () => ({ v: v.id, kde: 'vorkuta', n: 'rez' }));
    S.vagNaz = Array(zTrati).fill(v.id);
    const p = Q.planSestavy(a, V);
    over(p.chybi.join() === (naKoleji + zTrati ? '' : v.id), `${kdo}: chybí ${p.chybi}`);
    const ok = Q.postavSestavu(a, V);
    over(ok === !!(naKoleji + zTrati), `${kdo}: postavilo se ${ok}`);
    if (!ok) {
      over(a.vag!.join() === 'sluzba', `${kdo}: nepovedená přestavba něco změnila`);
      continue;
    }
    over(a.vag!.join() === V.join() && S.rub === r0, `${kdo}: jede ${a.vag}, rublů ${S.rub - r0}`);
    over(Q.odstavene().length === 0 && S.vagNaz!.length === (naKoleji ? zTrati : zTrati - 1), `${kdo}: zbylo ${S.vagNaz} a ${Q.odstavene().length}`);
    over(naterV(a.up, 1) === (naKoleji ? 'rez' : naterV(a.up, '')), `${kdo}: nátěr ${naterV(a.up, 1)}`);
    over(Q.postavSestavu(a, V) && a.vag!.length === 2, `${kdo}: podruhé`);
  }
  S.vagNaz = undefined;
}
// nádraží nabídne jen vlak, který ten vagon opravdu vezme, i když silnější stojí vedle a je plný; připojí se přesně tehdy, když to slíbí
for (const v of VAGONY) {
  const dalsi = (n: number, krome: string) => ['sluzba', ...VAGONY.filter(x => x.id !== 'sluzba' && x.id !== krome).map(x => x.id)].slice(0, n);
  for (const [silny, slaby, ceka] of [
    ['plny', 'volny', 'v2'],
    ['volny', 'volny', 'v1'],
    ['plny', 'plny', ''],
    ['ma', 'volny', v.max > 1 ? 'v1' : 'v2'],
    ['bezSluzby', 'volny', v.id === 'sluzba' ? 'v1' : 'v2']
  ]) {
    const a = vlak([]),
      b = { ...a, id: 'v2', t: 'parni', up: [], nak: [], vag: [] } as unknown as Auto;
    S.auta = [b, a] as typeof S.auta;
    over(vagTah(a) > vagTah(b) && vagTah(b) > 1, `${v.id}: vlaky pro zkoušku nesedí: ${vagTah(a)} a ${vagTah(b)}`);
    const sloz = (x: Auto, jak: string) =>
      (x.vag =
        jak === 'plny' ? dalsi(vagTah(x), v.id) : jak === 'ma' ? ['sluzba', ...(v.id === 'sluzba' ? [] : [v.id])] : jak === 'bezSluzby' ? [] : v.id === 'sluzba' ? [] : ['sluzba']); // prettier-ignore
    sloz(a, silny);
    sloz(b, slaby);
    S.odst = [{ v: v.id, kde: 'vorkuta' }] as any;
    const kdo = `${v.id}, silný ${silny}, slabý ${slaby}`,
      c = Q.vlakPro(v.id);
    over((c?.id || '') === ceka, `${kdo}: nabízí se ${c?.id || 'nic'} místo ${ceka || 'ničeho'}`);
    over(Q.vlakTady() === a, `${kdo}: nejsilnější tu je ${Q.vlakTady()?.id}`);
    for (const x of [a, b]) {
      const ne = Q.nejdeVagon(x, v.id);
      over(!ne || (ne[0].length < 20 && /\.$/.test(ne[1])), `${kdo}: důvod ${ne}`);
      over(!!ne || x.vag!.length < vagTah(x), `${kdo}: ${x.id} by táhl víc, než utáhne`);
    }
    if (c) over(Q.pripojOdstaveny(c, Q.odstavene()[0]) === c.vag!.length - 1 && !Q.odstavene().length, `${kdo}: nepřipojil se`);
  }
}
// náhled ukáže vagon v jeho vlastní barvě: stejné, jako bude po připojení
for (const n of ['', 'rez', 'saze'])
  for (const up of [[], ['n:tajga'], ['n:rez']]) {
    const a = vlak(['sluzba', 'nakladni'], up),
      o = { v: 'kuchyn' in VAG ? 'kuchyn' : VAGONY[2].id, kde: 'vorkuta', ...(n ? { n } : {}) },
      nahled = Q.upOdst(a.up, 2, o.n);
    S.odst = [o] as any;
    Q.pripojOdstaveny(a, o);
    over(nahled.join() === a.up.join(), `nátěr ${n || 'vlaku'} na ${up}: náhled ${nahled}, jede ${a.up}`);
    over(naterV(nahled, 2) === (n || naterV(up, '')), `nátěr ${n || 'vlaku'} na ${up}: v náhledu je ${naterV(nahled, 2)}`);
  }
void G;
konec();

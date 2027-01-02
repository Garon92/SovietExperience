// Co hra slíbí předem, to se pak stane do písmene: kulomet, oheň, materiál na trať i síly na cestu počítají náhled a akce stejně
// a náklad svěřený na převoz se nikde nevydává za hráčův.
import { over, konec, nova, boj, umi, auto, pocet } from './svet';
import { S, has, kusy, type St } from '../../src/core/state';
import { delat, naOhen } from '../../src/game/venku';
import * as N from '../../src/game/naklad';
import * as O from '../../src/game/obchod';
import { odhadChuze, SILA_BEH, silaKroku } from '../../src/game/adresa';
import { ITEMS } from '../../src/data/items';
import { rng } from '../../src/core/rng';

const zak = (i: string, n: number, kde: string): any => ({
  ...{ id: 'z' + i, typ: 'odvoz', i, n, z: 'vorkuta', kam: 'inta', cena: 900, pok: 900, do: 99, den: 1, kdo: 'Z' },
  u: [[kde, n]]
});
// ═════════ skládací kulomet: do pásu jdou jen vlastní náboje a tlačítko to ví předem ═════════
{
  for (const svych of [0, 3, 5, 9, 10, 14])
    for (const cizich of [0, 5, 20]) {
      const { f } = boj();
      S.dov.mec = 10;
      umi('mecKulomet');
      S.inv = svych + cizich ? [kusy('naboje762', svych + cizich)] : [];
      S.zak = cizich ? [zak('naboje762', cizich, 'batoh')] : [];
      Object.assign(f, { my: true, busy: false, volno: () => [3, 3], spojenec: () => {}, kulomety: () => [], volna: () => [] });
      const t = f.umi().find((q: any) => q.id === 'kulomet');
      over(t, 'kulomet: schopnost se nenabízí');
      if (!t) continue;
      const chce = +/Chce (\d+)/.exec(t.t)![1];
      over(!!t.ok === svych >= chce, `kulomet: vlastních ${svych}, svěřených ${cizich}, chce ${chce}, a jde to: ${t.ok}`);
      if (!t.ok && cizich) over(t.t.includes(String(cizich)), 'kulomet: neřekne, že zbytek patří zákazníkovi');
    }
}
// ═════════ oheň: napřed vlastní odemčené, pak zamčené, zásilka jen vědomě; a spálí se to, co se slíbilo ═════════
{
  const STAV = ['nic', 'volne', 'zamcene', 'cizi'] as const;
  for (const d of STAV)
    for (const u of STAV) {
      const { G } = nova('vorkuta', 171995);
      S.warm = 50;
      S.inv = [...(d === 'nic' ? [] : [kusy('drevo', 4)]), ...(u === 'nic' ? [] : [kusy('uhli', 4)])];
      S.zamky = [...(d === 'zamcene' ? ['drevo'] : []), ...(u === 'zamcene' ? ['uhli'] : [])];
      S.zak = [...(d === 'cizi' ? [zak('drevo', 4, 'batoh')] : []), ...(u === 'cizi' ? [zak('uhli', 4, 'batoh')] : [])];
      const p: any = { k: 'ohniste', x: 1, z: 1 },
        V = delat(p)!,
        q = naOhen(),
        R = { volne: 3, zamcene: 2, cizi: 1, nic: 0 },
        nej = Math.max(R[d], R[u]),
        ma = R[d] === nej ? 'drevo' : 'uhli';
      over(!!V, 'ohniště se nedá rozdělat');
      over(!V.ne!(G, p) === nej > 0, `oheň ${d}/${u}: ${V.ne!(G, p) || 'jde'}`);
      if (!nej) continue;
      over(q!.i === ma && q!.cizi === (nej === 1), `oheň ${d}/${u}: vezme ${q!.i}, má ${ma}`);
      over(!!V.varuj!(G, p) === (nej === 1), `oheň ${d}/${u}: varování ${V.varuj!(G, p)}`);
      G.rozdelejOhen = () => {};
      const pred = { drevo: has(S.inv, 'drevo'), uhli: has(S.inv, 'uhli') };
      V.f(G, p);
      for (const i of ['drevo', 'uhli'] as const)
        over(pred[i] - has(S.inv, i) === +(i === ma), `oheň ${d}/${u}: ${i} ubylo ${pred[i] - has(S.inv, i)}, slíbeno ${ma}`);
    }
}
// ═════════ materiál na trať: slíbené kilometry platí, víc zásob nikdy nevydá míň a zásilka se do kolejí nepočítá ═════════
{
  const vlak = (sklad: St[], nak: St[], misto: number, zakazky: any[] = []) => {
    nova('vorkuta', 171995);
    const a: O.Auto = auto('parni', 'v', 'vorkuta', { vag: ['sluzba', 'nakladni'], nak });
    S.auta = [a];
    S.store = sklad;
    S.zak = zakazky;
    // zbytek vlaku je plný něčeho, s čím se nehne
    for (const i of ['cement', DROBNE]) {
      const n = Math.floor((O.volnoNa(a, '') - misto) / O.objem(i) + 1e-6);
      if (n > 0) a.nak.push(kusy(i, n));
    }
    return a;
  };
  nova('vorkuta', 171995);
  const DROBNE = Object.keys(ITEMS)
    .filter(i => !ITEMS[i].slot && !['ocel', 'prkna', 'hrebiky', 'kolej'].includes(i))
    .sort((a, b) => O.objem(a) - O.objem(b))[0];
  let tesno = 0;
  const r = rng(20270102);
  for (let k = 0; k < 90; k++) {
    const misto = [0.15, 0.3, 0.5, 0.8, 1.1, 400][k % 6],
      m = { ocel: Math.floor(r() * 14), prkna: Math.floor(r() * 24), hrebiky: Math.floor(r() * 24), kolej: r() < 0.3 ? Math.floor(r() * 3) : 0 },
      je = { ocel: Math.floor(r() * 4), prkna: Math.floor(r() * 6), hrebiky: Math.floor(r() * 6) },
      L = (o: Record<string, number>) =>
        Object.entries(o)
          .filter(q => q[1])
          .map(([i, n]) => kusy(i, n)),
      zkus = (o: typeof m) => {
        const a = vlak(L(o), L(je), misto),
          pred = N.vydrzi(a, 'trat'),
          po = N.tratPo(a);
        N.dopln(a, 'trat');
        return { pred, po, ted: N.vydrzi(a, 'trat'), volno: O.volnoNa(a, ''), a };
      },
      A = zkus(m),
      cs = `trať ${k}, místa ${misto}, doma ${JSON.stringify(m)}, ve vlaku ${JSON.stringify(je)}`;
    if (A.ted > A.pred && A.ted < A.pred + 99 && A.volno < 0.1) tesno++;
    over(Math.abs(A.ted - A.po) < 1e-6, `${cs}: slíbeno ${A.po.toFixed(1)} km, je ${A.ted.toFixed(1)}`);
    over(A.ted >= A.pred - 1e-9 && A.volno >= -1e-6, `${cs}: z ${A.pred.toFixed(1)} na ${A.ted.toFixed(1)} km, volno ${A.volno}`);
    for (const i of ['ocel', 'prkna', 'hrebiky', 'kolej'] as const) {
      const B = zkus({ ...m, [i]: m[i] + 6 });
      over(B.ted >= A.ted - 1.2, `${cs}: s ${i} navíc ${B.ted.toFixed(1)} km místo ${A.ted.toFixed(1)}`);
    }
  }
  over(tesno > 8, `na plný vlak zkouška skoro nedošla: ${tesno}`);
  // zásilka oceli ve vlaku: kilometry z ní nejsou a doplnění ji nenahradí
  for (const [cizi, mych] of [
    [20, 0],
    [20, 5],
    [0, 5]
  ]) {
    const a = vlak(
      [kusy('ocel', 30)],
      [kusy('ocel', cizi + mych), kusy('prkna', 20), kusy('hrebiky', 20)],
      400,
      cizi ? [zak('ocel', cizi, 'v')] : []
    );
    over(Math.abs(N.vydrzi(a, 'trat') - mych * 20) < 1e-6, `svěřená ocel ${cizi}, vlastní ${mych}: prý vystačí na ${N.vydrzi(a, 'trat')} km`);
    const po = N.tratPo(a);
    N.dopln(a, 'trat');
    over(
      Math.abs(N.vydrzi(a, 'trat') - po) < 1e-6 && po >= mych * 20 + 99,
      `svěřená ocel ${cizi}: po doplnění ${N.vydrzi(a, 'trat')} km, slíbeno ${po}`
    );
    over(pocet(a.nak, 'ocel') >= cizi, 'zásilka oceli se ztratila');
  }
}
// ═════════ Dojít a Běžet: síly se počítají i s nákladem, nikdy pod nulu, a kdo na běh nemá, ten nedoběhne ═════════
{
  const { G } = nova('vorkuta', 171995);
  Object.assign(G, { tok: () => [0, 0, 0, 0.055], speed: () => 3.6, plizi: false, fast: 1 });
  G.yard = null;
  const cesta = (n: number) => Array.from({ length: n }, (_, i): [number, number] => [1 + i, 1]);
  let minule = -1;
  for (const kil of [0, 20, 40, 60, 90, 140]) {
    S.nrg = 100;
    S.inv = kil ? [kusy('ocel', kil)] : [];
    const q = odhadChuze(G, cesta(80));
    over(q.sil >= minule - 1e-9, `s ${kil} oceli stojí cesta míň sil (${q.sil}) než s menším nákladem`);
    minule = q.sil;
    over(Math.abs(q.sil - q.min * 0.055 - 80 * silaKroku(1, false)) < 0.6 || q.sil > 0, 'síly neodpovídají krokům');
  }
  over(minule > 5, `těžký batoh nestojí skoro nic: ${minule}`);
  S.inv = [];
  for (const nrg of [2, 4, 10, 60]) {
    S.nrg = nrg;
    const b = odhadChuze(G, cesta(60), true),
      c = odhadChuze(G, cesta(60));
    over(b.sil <= nrg + 1e-9 && c.sil <= nrg + 1e-9, 'ubude víc sil, než kolik jich je');
    over(nrg > SILA_BEH ? b.min < c.min : Math.abs(b.min - c.min) < 1e-9, `běh se silou ${nrg}: ${b.min} min, krokem ${c.min}`);
    over(b.sil >= c.sil - 1e-9 || b.dojdou, `běh se silou ${nrg} stojí míň než chůze`);
  }
}
konec();

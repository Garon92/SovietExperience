// Co hra ukáže napřed, to se pak doopravdy stane: součet hromadného prodeje, co se vejde a na co jsou peníze, spotřeba celé várky
// i s polotovary, rozebrání hromádky a kde se smí stavět. Počítá se to na obou stranách zvlášť a musí to sedět.
import { konec, nova, over, pocet, presun, text, umi } from './svet';
import * as O from '../../src/game/obchod';
import * as D from '../../src/game/dilna';
import { RECEPTY } from '../../src/data/kraft';
import { ITEMS } from '../../src/data/items';
import { rng } from '../../src/core/rng';
import { S, add, cityS, kg, kusy, maxKg, mk, vahaKs, type St } from '../../src/core/state';

const VEC = Object.keys(ITEMS),
  r = rng(4242);
// ═════════ hromadný prodej: částka na tlačítku je částka, která přijde ═══
for (const id of ['vorkuta', 'moskva', 'taskent', 'baku', 'kyjev', 'vladivostok']) {
  const { G } = nova('vorkuta', 90210);
  if (id !== 'vorkuta') presun(G, id);
  cityS().stations.kamna ||= 1;
  for (let k = 0; k < 12; k++) {
    S.inv = [];
    S.rub = 0;
    const L: [St, number][] = [];
    for (let j = r.int(2, 14); j > 0; j--) {
      const i = VEC[r.int(0, VEC.length - 1)];
      if (!ITEMS[i].val || S.inv.some(s => s.i === i)) continue;
      const s = ITEMS[i].slot ? mk(i, 1) : kusy(i, r.int(1, 9));
      S.inv.push(s);
      L.push([s, s.n]);
    }
    const x = O.svaz(),
      pred = [...x.s],
      ceny = [...x.m],
      kolik = O.zaVsechno(L);
    over(x.s.every((v, j) => v === pred[j]) && x.m.every((v, j) => v === ceny[j]), `${id}: počítání součtu pohnulo trhem`);
    // obchodnická praxe cenu cestou pomalu zvedá, o tom tahle zkouška není
    const dov = { ...S.dov };
    let c = 0;
    for (const [s, n] of L) {
      c += O.prodat(G, s, n, 'batoh');
      S.dov = { ...dov };
    }
    over(Math.abs(c - kolik) < 0.06, `${id}: tlačítko slibuje ${kolik}, přišlo ${Math.round(c * 10) / 10}: ${L.map(([s, n]) => s.i + n).join()}`);
  }
}
// ═════════ „co se vejde“: nejvíc, co hráč zaplatí bez dluhu a unese ═══
{
  const { G } = nova('moskva', 90210);
  for (const i of ['uhli', 'obili', 'ocel', 'sul', 'cukr', 'latka'].filter(i => ITEMS[i]))
    for (const penez of [0, 7, 90, 700, 1e6]) {
      S.inv = [];
      S.rub = penez;
      const max = Math.min(O.vejdeLehce('batoh', i), O.naSklade(i)),
        n = O.naKolik(max, q => O.cenaKoupe(i, q)),
        jde = (q: number) => q <= max && O.zaplatim(O.cenaKoupe(i, q)).jde && !O.zaplatim(O.cenaKoupe(i, q)).dluh;
      over(n === 0 || jde(n), `${i} za ${penez}: ${n} kusů nezaplatí`);
      over(!jde(n + 1), `${i} za ${penez}: šlo by i ${n + 1}, nabízí ${n}`);
      if (n) over(O.koupit(G, i, n, 'batoh') === n && kg() <= maxKg() + 0.01, `${i} za ${penez}: po nákupu ${n} ks váží batoh ${kg()} z ${maxKg()}`);
    }
}
// ═════════ dílna: na várku padne přesně to, co stojí ve vysvětlivce, a trvá to, jak dlouho říká ═══
{
  let sPolotovary = 0;
  for (const re of RECEPTY) {
    const { G } = nova('vorkuta', 777);
    G.isHome = () => true;
    S.goals.uvod = 1;
    for (const st of ['kamna', 'ponk', 'sici', 'lekar', 'zbrojnice']) cityS().stations[st] = 3;
    Object.assign(S.dov, { mec: 90, lec: 90, var: 90 });
    // Dílna všude: na místě u kterého stroje kdo stojí, tady nezáleží
    umi('mecDilna');
    S.plany.push(re.id);
    S.inv = [];
    S.store = [];
    // suroviny jen na jednu várku, zbytek si dílna musí dodělat z toho, co jde do polotovarů
    const napred = D.nutne(re);
    for (const [i, n] of napred) add(S.store, kusy(i, n));
    for (const [i] of napred)
      for (const q of RECEPTY.filter(q => q.out === i && !ITEMS[i].slot)) for (const [j, m] of D.nutne(q)) add(S.store, kusy(j, m * 5));
    const k = D.nejvic(G, re, ITEMS[re.out].slot ? 1 : 12);
    if (!k) continue;
    const Z = D.rozpis(G, re, k),
      C = D.spotreba(Z),
      bylo = Object.fromEntries(S.store.map(s => [s.i, D.kolik(G, s.i)])),
      t = S.t,
      P = D.padnePosledni(G, re, Z);
    G.pass = ((m: number) => void (S.t += m)) as any;
    if (!D.vyrobVse(G, re, k)) continue;
    if (Z.kroky.length > 1) sPolotovary++;
    const vznikne: Record<string, number> = {};
    for (const [q, m] of Z.kroky) vznikne[q.out] = (vznikne[q.out] || 0) + q.n * m;
    for (const i of Object.keys(bylo)) {
      const ubylo = bylo[i] - D.kolik(G, i),
        slib = C.find(x => x[0] === i)?.[1] || 0;
      // co se cestou i vyrobí, tomu přebytek přibude
      if (!vznikne[i]) over(ubylo === slib, `${re.id} ×${k}: ${i} ubylo ${ubylo}, slíbeno ${slib}`);
      if (P.includes(i)) over(!!vznikne[i] || D.kolik(G, i) === 0, `${re.id} ×${k}: ${i} mělo padnout do posledního, zbylo ${D.kolik(G, i)}`);
    }
    over(S.t - t < D.minut(Z) * 1.6 + 2, `${re.id} ×${k}: slíbeno ${Math.round(D.minut(Z))} min, trvalo ${Math.round(S.t - t)}`);
  }
  over(sPolotovary > 10, `dílna: polotovary si dodělávalo jen ${sPolotovary} receptů`);
}
// ═════════ rozebrání hromádky dá totéž co po jednom ═══
{
  let druhu = 0;
  for (const i of VEC) {
    if (ITEMS[i].slot || !D.jdeRozebrat(mk(i, 1))) continue;
    druhu++;
    const zkus = (naraz: boolean) => {
      const { G } = nova('vorkuta', 777);
      S.inv = [];
      S.store = [];
      const s = kusy(i, 4);
      S.inv.push(s);
      G.pass = ((m: number) => void (S.t += m)) as any;
      const t = S.t;
      if (naraz) over(D.rozeberVic(G, s, 4)?.n === 4, `${i}: hromádka se nerozebrala celá`);
      else for (let k = 0; k < 4; k++) D.rozeber(G, s);
      return text([S.t - t, S.inv.map(x => x.i + ':' + x.n).sort(), S.store.map(x => x.i + ':' + x.n).sort(), pocet(S.inv, i)]);
    };
    over(zkus(true) === zkus(false), `${i}: hromádka se rozebere jinak než po kuse`);
  }
  over(druhu > 20, `rozebrat jde jen ${druhu} druhů`);
}
konec();

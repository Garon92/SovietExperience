// Balení na cestu: co mapa a rádio slíbí, to v cíli opravdu vyjde. Jeden kus se nepočítá na dvě opravy ani ze dvou aut.
import { auto, konec, nova, over, pocet } from './svet';
import { S, kg, maxKg } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { coMam, coVzit, jdeVzit, rozdel, veDvou, vezmiSebou } from '../../src/game/sebou';
import * as D from '../../src/game/doprava';
import { NEJEDE } from '../../src/data/auta';
import * as O from '../../src/game/osady';
import { AUT } from '../../src/data/auta';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { misto, okoli } from '../../src/data/mista';
import { CITIES } from '../../src/data/cities';

type N = [string, number][];
const vrak = (t: string, i: number, kde = 'inta') => auto(t, 'v' + i, kde, { st: 0, vrak: 1, vi: 1 }),
  TY = Object.keys(AUT).filter(t => (AUT[t] as any).vrak);
over(TY.length > 6, `málo druhů vraků: ${TY}`);
// ——— víc oprav z jedné hromady ———
for (let s = 0; s < 60; s++) {
  const r = rng(900 + s);
  nova('vorkuta', 4242);
  const K = Array.from({ length: r.int(1, 4) }, (_, i) => D.cenaVraku(vrak(r.pick(TY), i))),
    potreba: Record<string, number> = {};
  for (const L of K) for (const [i, n] of L) potreba[i] = (potreba[i] || 0) + n;
  for (const i in potreba) if (r.ch(0.8)) S.inv.push({ i, n: r.int(1, potreba[i] + 2) } as any);
  const { L, vse } = rozdel(K, null, 'inta');
  for (const i in potreba) {
    const dano = L.flat().reduce((n, q) => n + (q.i === i ? q.ma : 0), 0);
    over(dano <= pocet(S.inv, i), `${s}: na opravy se počítá ${dano}× ${i}, ale v batohu je ${pocet(S.inv, i)}`);
    over(vse.find(q => q.i === i)!.n === potreba[i], `${s}: dohromady je potřeba ${potreba[i]}× ${i}`);
  }
  const vsechno = Object.keys(potreba).every(i => pocet(S.inv, i) >= potreba[i]);
  over(L.flat().every(q => q.ma >= q.n) === vsechno, `${s}: zelené je ${vsechno ? 'málo' : 'víc, než kolik vyjde'}`);
  // co je zelené, to se v cíli opravdu opraví
  const { G } = nova('vorkuta', 4242);
  for (const i in potreba) S.store.push({ i, n: potreba[i] } as any);
  S.auta = [auto('uaz', 'n', 'vorkuta')] as any;
  const a = (S.auta as any)[0],
    q = rozdel(K, a, 'inta');
  vezmiSebou(q.vse, a);
  const po = rozdel(K, a, 'inta');
  over(po.L.flat().every(q => q.ma >= q.n) === (coVzit(po.vse, a).zbude === 0), `${s}: po naložení nesedí, co chybí`);
  void G;
}
// ——— co už leží v cíli, se nebere podruhé ———
{
  const { G } = nova('vorkuta', 4242);
  void G;
  const c = (S.cities.inta = nove('inta')) as any;
  postav(c, false);
  c.base = { b: 0, sec: 0, floor: 0, flat: 1 };
  const L: N = [
    ['soucastky', 14],
    ['pneu', 2],
    ['aku', 1],
    ['kabel', 2]
  ];
  c.sklad = L.map(([i, n]) => ({ i, n }));
  S.store.push(...L.map(([i, n]) => ({ i, n }) as any));
  let q = rozdel([L], null, 'inta').vse;
  over(q.every(x => x.ma >= x.n) && !jdeVzit(q), 'mapa nabízí vézt díly, které už v cíli leží');
  c.sklad[0].n = 5;
  q = rozdel([L], null, 'inta').vse;
  vezmiSebou(q, null);
  over(pocet(S.inv, 'soucastky') === 9 && S.inv.length === 1, `ze skladu se nevzal jen schodek: ${JSON.stringify(S.inv)}`);
  // dvě opravy: cílový sklad se odečte jednou
  c.sklad[0].n = 14;
  S.inv.length = 0;
  const { L: M } = rozdel([L, L], null, 'inta');
  over(M[0].every(x => x.ma >= x.n) && M[1].every(x => x.ma === 0), 'sklad v cíli se počítá na dvě opravy zároveň');
  c.base.b = -1;
  over(
    rozdel([L], null, 'inta').vse.every(x => !x.tam),
    'počítá se i sklad, kde hráč nebydlí'
  );
}
// ——— kolik batoh unese: slib a skutečnost ———
for (const t of ['ziguli', 'ural', 'drezina'])
  for (const kila of [0, 20, 35, 40, 44, 50]) {
    const { G } = nova('vorkuta', 4242);
    void G;
    S.inv.push({ i: 'uhli', n: 1 } as any);
    const w = kg();
    S.inv[0].n = Math.max(1, Math.round((kila / 45) * (maxKg() / Math.max(0.01, w))));
    const L = D.cenaVraku(vrak(t, 1));
    for (const [i, n] of L) S.store.push({ i, n: n + 3 } as any);
    const q = coMam(L, null);
    for (const lehce of [true, false]) {
      const p = coVzit(q, null, lehce);
      over(p.kg <= Math.max(kg(), maxKg() * (lehce ? 1 : 1.25)) + 1e-6, `${t} ${kila}: plán přetíží batoh na ${p.kg}`);
      over(p.n + p.zbude === L.reduce((x, [, n]) => x + n, 0), `${t} ${kila}: ${p.n} + ${p.zbude} není všechno`);
    }
    const p = coVzit(q, null),
      n = vezmiSebou(q, null);
    over(n === p.n, `${t} ${kila}: slíbeno ${p.n} kusů, vzalo se ${n}`);
    over(Math.abs(kg() - p.kg) < 0.05, `${t} ${kila}: slíbená váha ${p.kg.toFixed(1)}, skutečná ${kg().toFixed(1)}`);
    over(!coVzit(coMam(L, null), null).n, `${t} ${kila}: napodruhé se vejde ještě něco`);
  }
// ——— rádio: jedním vozem, ne kus v každém ———
{
  nova('vorkuta', 4242);
  const a = auto('uaz', 'a', 'vorkuta', { nak: [{ i: 'mouka', n: 3 }] }),
    b = auto('uaz', 'b', 'vorkuta', { nak: [{ i: 'cukr', n: 2 }] }),
    L: N = [
      ['mouka', 3],
      ['cukr', 2]
    ];
  S.auta = [a, b] as any;
  let q = coMam(L);
  over(q.filter(x => x.ma >= x.n).length === 1 && q.some(x => x.jinde) && veDvou(q), 'rádio hlásí splněno, i když je to ve dvou autech');
  for (const x of [a, b]) over(coMam(L, x).filter(y => y.ma >= y.n).length === 1, 'po výběru auta sedí jiný počet');
  a.nak.push({ i: 'cukr', n: 2 });
  q = coMam(L);
  over(q.every(x => x.ma >= x.n && !x.jinde) && !veDvou(q), 'náklad v jednom autě není celý');
  b.nak = [];
  a.nak = [];
  S.inv.push({ i: 'mouka', n: 3 } as any, { i: 'cukr', n: 2 } as any);
  over(
    coMam(L).every(x => x.ma >= x.n && !x.kde),
    'náklad v batohu se nepočítá'
  );
}
// ——— oprava vlaku: napřed stroj, bez kterého nejede ———
for (let s = 0; s < 80; s++) {
  const r = rng(77 + s);
  nova('vorkuta', 4242);
  const v = auto('vlak', 'vt', 'vorkuta', { st: r.int(1, 90), lok: Array.from({ length: r.int(0, 3) }, () => ({ t: 'vlak', st: r.int(1, 90) })) }),
    mam = r.int(1, 60),
    P = D.planOprav(v, mam),
    cena = D.cenaOprav(v);
  over(
    P.reduce((n, x) => n + x.n, 0) === Math.min(mam, cena),
    `${s}: rozdělilo se ${P.reduce((n, x) => n + x.n, 0)} z ${Math.min(mam, cena)} součástek`
  );
  over(
    P.every(x => x.po > x.s.st),
    `${s}: oprava za součástky nic nespraví`
  );
  const zbyl = [v, ...v.lok].filter(x => !P.some(q => q.s === x) && x.st < 97);
  over(!zbyl.some(x => x.st < NEJEDE) || P.every(q => q.s.st < NEJEDE), `${s}: spravuje se pojízdný stroj, a nepojízdný stojí`);
}
// ——— malá místa: co chybí k osadě, je řečeno ———
let mist = 0;
for (const id of CITIES.filter((_, i) => i % 9 === 0).flatMap(m => okoli(m.id).map(q => q.id))) {
  const { G } = nova('vorkuta', 4242);
  const c = (S.cities[id] = nove(id));
  S.city = id;
  G.c = c;
  G.city = postav(c, false);
  G.street = [];
  const t = O.osadaNe(G);
  if (t.startsWith('ještě zaber')) {
    mist++;
    const n = [...t.matchAll(/(\d+)×/g)].reduce((x, m) => x + +m[1] - 1, t.split(',').length);
    // seznam má tolik domů, kolik jich je opravdu potřeba zabrat
    let treba = 0;
    for (const b of G.city.blds) {
      const pred = O.osadaNe(G);
      if (!pred.startsWith('ještě')) break;
      (c.houses[b.id + '/0'] ||= { klid: 0 } as any).mine = true;
      if (O.osadaNe(G) !== pred) treba++;
    }
    over(n === treba && !O.osadaNe(G).startsWith('ještě'), `${misto(id)?.cs}: píše zabrat ${n} domů, potřeba je ${treba}`);
  }
}
over(mist > 2, `málo míst se seznamem: ${mist}`);
console.log(`druhů vraků ${TY.length}, míst ${mist}`);
konec();

// Hra po měsících nezačne být pořád dokola: příhody se vracejí až po dlouhé době, přibývají nové a ranní věta je každý den jiná.
import { S, dayN } from '../../src/core/state';
import { SIT } from '../../src/data/situace';
import { DAL } from '../../src/data/situace-dal';
import { VETY } from '../../src/data/vety';
import { vyber } from '../../src/game/rezie';
import { vetaDne } from '../../src/game/vetadne';
import { konec, nova, osoba, over } from './svet';

const { G } = nova('saratov', 777);
S.parta.push(osoba(G, 1), osoba(G, 2));
G.c.crew = [osoba(G, 3), osoba(G, 4)];
G.c.dobro = [1, 2, 3, 4].map(i => ['0/0/1/' + i, 'sezen', 6]);
G.yard.y.m = Array.from({ length: 12 }, (_, i) => ({ k: 'sklad', x: 0, z: 0, id: i }));
G.c.houses['1/0'] = { mine: true } as any;
G.c.own.push(...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => '1/0/' + i + '/1'));
S.inv = [
  { i: 'chleb', n: 40 },
  { i: 'uhli', n: 20 }
] as any;
// kolik příhod přijde za den tomu, kdo běžně hraje
const ZA_DEN: [any, number][] = [
  ['ulice', 0.8],
  ['dum', 1],
  ['parta', 0.35],
  ['mesto', 0.2],
  ['dvur', 0.1],
  ['noc', 0.3]
];
const videt: Record<string, number[]> = {},
  poMesicich: Set<string>[] = [new Set(), new Set(), new Set(), new Set(), new Set()];
let celkem = 0,
  prazdnych = 0;
const dluh: Record<string, number> = {};
const vety: string[] = [];
for (let d = 5; d < 155; d++) {
  S.t = 1440 * d + 600;
  for (const [kde, n] of ZA_DEN) {
    dluh[kde] = (dluh[kde] || 0) + n;
    while (dluh[kde] >= 1) {
      dluh[kde]--;
      S.t += 90;
      const v = vyber(G, kde);
      if (!v) {
        prazdnych++;
        continue;
      }
      v.probehla?.();
      celkem++;
      if (!videt[v.s.id]) poMesicich[Math.floor((d - 5) / 30)].add(v.s.id);
      (videt[v.s.id] ||= []).push(d);
    }
  }
  S.t = 1440 * d + 420;
  const a = vetaDne(G),
    b = vetaDne(G);
  over(a === b, `den ${d}: věta se během dne mění`);
  vety.push(a);
}
let nejkratsi = 999,
  blizko = 0;
for (const D of Object.values(videt))
  for (let i = 1; i < D.length; i++) {
    nejkratsi = Math.min(nejkratsi, D[i] - D[i - 1]);
    if (D[i] - D[i - 1] < 25) blizko++;
  }
over(celkem > 300, `přišlo jen ${celkem} příhod`);
over(nejkratsi >= 9, `stejná příhoda po ${nejkratsi} dnech`);
over(blizko / celkem < 0.12, `${blizko} z ${celkem} příhod se vrátilo do 25 dnů`);
poMesicich.forEach((m, i) => over(m.size >= [25, 25, 8, 8, 3][i], `měsíc ${i + 1}: jen ${m.size} nových příhod`));
over(prazdnych / (celkem + prazdnych) < 0.12, `${prazdnych}× nebylo co ukázat`);
// ranní věty
over(vety.every(Boolean), 'některé ráno je bez věty');
over(new Set(vety).size >= 85, `za 150 dní jen ${new Set(vety).size} různých vět`);
vety.forEach((v, i) => {
  const j = vety.indexOf(v, i + 1);
  if (j > 0) over(j - i > 30, `věta se vrátila po ${j - i} dnech: ${v}`);
});
over(new Set(VETY.map(q => q[0])).size === VETY.length, 'dvě stejné věty');
over(
  VETY.every(q => q[0].length <= 78),
  'věta je moc dlouhá: ' + VETY.filter(q => q[0].length > 78).map(q => q[0])
);
// nové příhody: každá má kam přijít a z čeho vybírat
over(new Set(SIT.map(s => s.id)).size === SIT.length, 'dvě příhody se stejným jménem');
for (const s of DAL) {
  over(s.o.length === 3 || s.o.length === 4, `${s.id}: ${s.o.length} voleb`);
  over(
    s.o.some(o => !o.da && !o.ma && !o.rub && !o.jid),
    `${s.id}: nic se nedá udělat zadarmo`
  );
  over(s.t.length <= 90 && s.o.every(o => o.cs.length <= 26 && o.ok.t.length <= 90), `${s.id}: moc dlouhý text`);
}
console.log(
  `za 150 dní ${celkem} příhod, ${Object.keys(videt).length} různých, nejdřív znovu po ${nejkratsi} dnech, nových po měsících ${poMesicich.map(m => m.size).join(' ')}, vět ${new Set(vety).size}, den ${dayN()}`
);
konec();

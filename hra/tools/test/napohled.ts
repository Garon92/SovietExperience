// Co je na věci vidět, to je pravda: úpravy vozidel, kabina podle paliva, batoh, který najde a nabídne všechno.
import { AUTA3D } from '../../src/world/auta3d';
import { AUT, VYLEPSENI, naUhli, poKoleji, vylT } from '../../src/data/auta';
import { ITEMS } from '../../src/data/items';
import { RECEPTY } from '../../src/data/kraft';
import { JM } from '../../src/data/pojmenovane';
import { hledaSe } from '../../src/data/uziti';
import { coDoplni } from '../../src/game/pouziti';
import { it, prohodZbrane, S, type St } from '../../src/core/state';
import { GB } from '../../src/render/geo';
import { konec, nova, over } from './svet';

nova('norilsk', 4242);

// ——— co si hráč na vozidlo přidělá, to na něm uvidí ———
const tvar = (t: string, up: string[], nak = 0) => {
  const g = new GB(1);
  AUTA3D[t](g, g.r, { on: true, st: 90, bezKoleji: true, up, nak } as any);
  return g.pos;
};
/** Úsporný motor je pod kapotou, zvenku se nepozná. */
const UVNITR = new Set(['nadrz']);
let uprav = 0;
for (const t of Object.keys(AUT)) {
  if (poKoleji(t) || !AUTA3D[t]) continue;
  const bez = tvar(t, []);
  over(tvar(t, []).length === bez.length, `${t}: stejný stroj se pokaždé nakreslí jinak`);
  for (const v of VYLEPSENI) {
    if (v.ne?.includes(t) || UVNITR.has(v.id)) continue;
    uprav++;
    const s = tvar(t, [v.id]);
    over(s.length !== bez.length || s.some((q, i) => Math.abs(q - bez[i]) > 0.05), `${t}: ${vylT(v, t).cs} není na modelu vidět`);
  }
}
console.log(`úprav vozidel ${uprav}`);

// ——— kotel, pára a píšťala patří jen k uhlí ———
for (const [t, a] of Object.entries(AUT)) over(naUhli(t) === (a.pali?.[0] === 'uhli'), `${t}: topí ${a.pali?.[0]}, a kabina to neví`);
over(naUhli('parni') && !naUhli('vlak') && !naUhli('kolos') && !naUhli(undefined), 'diesel má parní kabinu');

// ——— hledání v batohu: podle jména, druhu i všeho, na co to je ———
for (const r of RECEPTY)
  for (const [i] of r.need) if (ITEMS[i]) over(hledaSe({ i }, ITEMS[i].cs, ITEMS[r.out].cs), `na „${ITEMS[r.out].cs}“ se nenajde ${ITEMS[i].cs}`);
for (const [id, j] of Object.entries(JM)) {
  const s = { i: (j as any).i, n: 1, q: 1, jm: id } as St;
  if (!ITEMS[s.i]) continue;
  over(hledaSe(s, it(s).cs, ITEMS[s.i].cs), `${id}: pojmenovaná věc se nenajde podle druhu`);
  over(hledaSe(s, it(s).cs, it(s).cs), `${id}: pojmenovaná věc se nenajde podle jména`);
}
over(hledaSe({ i: 'chleb' }, 'Chleba', 'CHLEB') && hledaSe({ i: 'chleb' }, 'Chleba', ' chleb '), 'na velikosti písmen a mezerách nesmí záležet');
over(!hledaSe({ i: 'chleb' }, 'Chleba', 'zzzz'), 'hledání najde i nesmysl');

// ——— rychlá nabídka jídla a pití: každý druh jednou, nejdřív z batohu, nic se netají ———
const jidla = Object.keys(ITEMS)
    .filter(i => ITEMS[i].food)
    .slice(0, 14),
  bat = jidla.slice(0, 3).flatMap(i => [
    { i, n: 1, q: 1 },
    { i, n: 2, q: 1 }
  ]) as St[],
  skl = jidla.slice(1).map(i => ({ i, n: 5, q: 1 })) as St[],
  kolik = (s: St) => ITEMS[s.i].food || 0;
const A = coDoplni(bat, skl, kolik, () => 0),
  B = coDoplni(bat, skl, kolik, () => 0, true);
over(A.L.length === 8 && A.dal === jidla.length - 8, `nabídka ukáže ${A.L.length} a zamlčí ${jidla.length - 8 - A.dal}`);
over(B.L.length === jidla.length && B.dal === 0, 'po rozbalení něco chybí');
over(new Set(B.L.map(s => s.i)).size === B.L.length, 'jeden druh je v nabídce dvakrát');
over(
  jidla.slice(0, 3).every(i => bat.includes(B.L.find(s => s.i === i)!)),
  'jídlo z batohu se bere ze skladu'
);
over(coDoplni(bat, skl, kolik, s => (s.i === jidla[13] ? 0 : 1)).L[0].i === jidla[13], 'první má být to, po čem není zle');

// ——— dvě zbraně v rukou si jen vymění místo ———
const a = { i: 'sekera', n: 1, q: 3 } as St,
  b = { i: 'pm', n: 1, q: 2 } as St;
for (const [x, y] of [
  [a, b],
  [a, undefined],
  [undefined, b]
])
  for (const kam of ['zbran', 'zbran2'] as const) {
    delete S.eq.zbran;
    delete S.eq.zbran2;
    if (x) S.eq.zbran = x;
    if (y) S.eq.zbran2 = y;
    const inv = S.inv.length;
    prohodZbrane(kam);
    over(S.eq.zbran === y && S.eq.zbran2 === x && S.hold === kam && S.inv.length === inv, `prohození zbraní do ${kam} něco ztratilo`);
    over('zbran' in S.eq === !!y && 'zbran2' in S.eq === !!x, 'prázdná ruka zůstala jako prázdný záznam');
  }
konec();

// Cesta Záchranář: otevře ji kterákoliv ze tří dovedností, uvízlých je na silnici dost a každý z nich po jedné prohře odveze.
import { kusy, S } from '../../src/core/state';
import { CESTY } from '../../src/data/postava';
import { SIT } from '../../src/data/situace';
import { cestaJde } from '../../src/game/vyvoj';
import { naCeste, vyber, smi } from '../../src/game/rezie';
import { planCesty } from '../../src/game/doprava';
import { porazka } from '../../src/game/porazka';
import { coDluzi, NEJVIC, smiPomoct, vytahl, potkej } from '../../src/game/zachranar';
import { auto, konec, nova, over } from './svet';

const Z = CESTY.find(c => c.id === 'zachranar')!;
// ——— kdo ji smí: kterákoliv dovednost z podmínky, u všech cest
for (const c of CESTY)
  for (const d of c.d) {
    nova('tula', 4242);
    for (const k of Object.keys(S.dov) as (keyof typeof S.dov)[]) S.dov[k] = 0;
    over(!cestaJde(c), `${c.cs}: bez dovednosti nejde`);
    S.dov[d] = 49.9;
    over(!cestaJde(c), `${c.cs}: 49,9 nestačí`);
    S.dov[d] = 50;
    over(cestaJde(c), `${c.cs}: nestačí ${d} na 50`);
  }
over(Z.d.length === 3, 'tři dovednosti');
// ——— kdo na uvízlé naráží
{
  nova('tula', 4242);
  over(!smiPomoct(), 'kdo neumí pomoct, toho nikdo nevolá');
  S.dov.var = 50;
  over(smiPomoct(), 'komu dovednost stačí, ten to jednou zkusí');
  over(String(vytahl({ id: 'x1', name: 'Jana', f: true })).includes('Jana'), 'jméno je ve výsledku');
  over(!smiPomoct(), 'bez cesty jen jednou');
  S.cesty.push('zachranar');
  over(!smiPomoct(), 'další ne hned');
  S.t += 5 * 1440;
  over(smiPomoct(), 'Záchranář za pár dní znovu');
  vytahl({ id: 'x2', name: 'Petr', f: false });
  S.t += 5 * 1440;
  vytahl({ id: 'x3', name: 'Ivan', f: false });
  S.t += 5 * 1440;
  over(coDluzi().length === NEJVIC && !smiPomoct(), 'víc než tři dlužníky nemá');
  over(potkej() === 'Jana' && potkej() === 'Petr' && potkej() === 'Ivan' && !potkej(), 'každého potká jednou');
}
// ——— prohra: nic nezmizí, dluh nepřibude, a jen tolikrát, kolika lidem pomohl
for (const kdo of ['mraz', 'zlodej', 'vojak'] as const) {
  const { G } = nova('tula', 4242);
  (G as any).dluh = () => over(false, `${kdo}: zachráněný si nic nezapsal`);
  (G as any).fotoZnovu = () => {};
  vytahl({ id: 'x1', name: 'Jana', f: true });
  S.rub = 500;
  const pred = JSON.stringify([S.inv, S.rub, S.eq, S.tvar]);
  S.hp = 0;
  if (kdo === 'mraz') (((G as any).zabil = null), (S.warm = 0));
  else (G as any).zabil = { k: 'najemnik2', id: kdo, cs: 'Lupič' };
  const p = porazka(G as any);
  over(JSON.stringify([S.inv, S.rub, S.eq, S.tvar]) === pred, `${kdo}: po odvezení něco chybí`);
  over(p.t.includes('Jana') && !p.o.length, `${kdo}: řekne, kdo ho odvezl`);
  over(!coDluzi().length, `${kdo}: dluh je splacený`);
  (G as any).dluh = () => {};
  const q = porazka(G as any);
  over(!q.t.includes('Jana'), `${kdo}: podruhé už ne`);
}
// ——— jak často: Záchranář na silnici potká uvízlého častěji než ten, kdo jen umí vařit
const C = SIT.filter(s => ['c_zavej', 'c_prikop'].includes(s.id));
over(C.length === 2 && C.every(s => s.o.length === 4 && s.o.slice(0, 3).every(o => o.p === 100 && o.ok.fce)), 'obě příhody mají tři pomoci');
const podil = (d: Partial<typeof S.dov>, cesta: boolean) => {
  const { G } = nova('tula', 4242),
    a = auto('uaz', 'a1');
  for (const k of Object.keys(S.dov) as (keyof typeof S.dov)[]) S.dov[k] = 0;
  Object.assign(S.dov, d);
  if (cesta) S.cesty.push('zachranar');
  S.auta = [a];
  S.store = [kusy('kanystr', 200), kusy('tusonka', 90)];
  S.inv.push(kusy('tusonka', 6));
  a.kde = S.city;
  naCeste(planCesty(G as any, 'moskva', a) as any);
  let n = 0;
  for (let i = 0; i < 3000; i++) {
    const v = vyber(G as any, 'cesta');
    if (v?.s.id === 'c_zavej' || v?.s.id === 'c_prikop') {
      n++;
      // aspoň jedna pomoc jde vybrat hned a ten, komu se pomáhá, má jméno
      if (n < 20) over(!!v.k.c?.name && v.s.o.slice(0, 3).some(o => smi(o, G as any, 'cesta').ok), 'nikdo neumí pomoct');
    }
  }
  naCeste(null);
  return n / 3000;
};
const [nic, umi, jde] = [podil({}, false), podil({ var: 60 }, false), podil({ lec: 60 }, true)];
console.log(`uvízlý na silnici: ${[nic, umi, jde].map(x => (x * 100).toFixed(1) + ' %').join(' / ')}`);
over(!nic && umi > 0.01 && jde > umi * 1.8, 'četnost');
konec();

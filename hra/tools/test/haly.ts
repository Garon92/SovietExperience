// Haly ve vchodech: byt hráče zůstane, lidé o střechu nepřijdou, a okno u nádraží i slib vždycky řeknou, co se po hráči chce.
import { S, setS, newSave } from '../../src/core/state';
import { patraHaly } from '../../src/game/obyvatele';
import { dalsiPatro } from '../../src/game/tovarna';
import { kamDomu } from '../../src/game/lide';
import { SLIB, slibChce } from '../../src/game/ukoly';
import { MESTO } from '../../src/data/cities';
import { AUT, VYLEPSENI, vylT } from '../../src/data/auta';

let zle = 0;
const ok = (o: string, b: boolean, t: any = '') => {
  if (!b) zle++;
  console.log(b ? '  ok   ' : 'CHYBA  ', o, t);
};
const c: any = {
  id: 'jakutsk',
  kraj: 'jakut',
  base: { b: 0, sec: 0, floor: 2, flat: 1 },
  own: ['0/0/2/1'],
  houses: { '0/0': { mine: true, klid: 90, el: 1, top: 1, vod: 1, byt: 3 } },
  stations: {},
  lidi: 0,
  haly: {},
  doors: {},
  boxes: {}
};
setS({ cities: {}, city: 'jakutsk', seed: 77, zna: [], stats: {} } as any);
const pas: any = { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'jakut', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } };
setS(newSave(pas, 77, 'jakutsk', c));
S.city = 'jakutsk';
S.cities.jakutsk = c;
const G: any = { c, city: { blds: [{ id: 0, kind: 'panelak', floors: 5, tpl: [], fl: [] }] }, occZaklad: () => 'nic', ui: {} };
// stará hra zná jen počet: patra se přidělí odshora a vlastní byt se přeskočí
c.haly['0/0'] = { k: 'dilna', rec: 0, n: 3, p: 0 };
const P = patraHaly(G, '0/0');
ok('stará hala dostane patra odshora a vlastní byt vynechá', P.join() === '4,3,1', P.join());
ok('podruhé stejně', patraHaly(G, '0/0').join() === '4,3,1');
// které patro je na řadě
const jen = (L: string[], n = 0, lidi = 0) => {
  c.haly['0/0'].n = n;
  c.lidi = lidi;
  return dalsiPatro(G, '0/0', L as any);
};
ok('napřed nejvyšší prázdné', jen(['', 'lide', '', 'moje', 'hala']) === 2);
ok('cizí, vlastní ani hala se neberou', jen(['moje', 'cizi', 'hala']) === -1);
ok('lidé bez jiné střechy zůstanou', jen(['lide', 'moje'], 0, 999) === -1);
// slib: kam se chce domů, se ví předem a nemění se
for (let i = 0; i < 40; i++) {
  const q: any = { id: 'x' + i, kraj: 'jakut', prani: 'domu' },
    a = kamDomu(q);
  if (a !== kamDomu(q) || !MESTO[a] || a === 'jakutsk') ok('cíl slibu', false, a);
}
ok('cíl slibu je pokaždé stejný a není to město, kde stojíš', true);
for (const [p, pn] of Object.entries({ domu: 'mirnyj', pomsta: '2', vzkaz: '', najit: '', svetlo: '6', klid: '' })) {
  const t = slibChce({ id: 'a', kraj: 'jakut', prani: p, pn } as any);
  ok('slib ' + p, !!SLIB[p] && t.length > 8 && !/undefined|NaN/.test(t), t);
}
// drezína nemá motor ani korbu
const D = VYLEPSENI.filter(v => !v.ne?.includes('drezina')).map(v => vylT(v, 'drezina'));
ok('úpravy drezíny', D.length > 0 && D.every(v => !/motor|korba|řetěz/i.test(v.cs + v.t)), D.map(v => v.cs).join(', '));
ok(
  'auto má názvy pořád svoje',
  vylT(
    VYLEPSENI.find(v => v.id === 'korba')!,
    'zil'
  ).cs === 'Delší korba' && !!AUT.zil
);
console.log(zle ? `\n${zle} chyb` : '\nVšechno sedí');
process.exit(zle ? 1 : 0);

// Doma nemá být nuda ani pohádka: vzácná výbava přibývá s tím, jak je kde zle, a kdo ve městě vyhrává, tomu slabí uhnou.
import { S, mk, newSave, setS, type City } from '../../src/core/state';
import { kolikPadlo, partaV, vyhralTu, znajiTe } from '../../src/game/prespolni';
let bad = 0,
  ok = 0;
const T = (n: string, v: boolean, x: any = '') => {
  if (v) ok++;
  else {
    bad++;
    console.log('✗', n, typeof x === 'string' ? x : JSON.stringify(x));
  }
};
const pas = { name: 'x', cls: 'hornik', zena: false, tvar: {}, rod: 'sever', str: [], a: { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 } } as any;
setS(newSave(pas, 777, 'vorkuta', { id: 'vorkuta', seed: 777 } as any));
const c = (S.cities[S.city] ||= { id: 'vorkuta', seed: 777 } as any) as City;
const dil = (D: number, od: number) => {
  c.danger = D;
  let n = 0;
  for (let i = 0; i < 20000; i++) if (mk('sekera').q! >= od) n++;
  return n / 200;
};
const [d1, d3, d6, d9] = [1, 3, 6, 9].map(D => dil(D, 3));
T('doma je nejlepší výbava vzácná', d1 > 0.8 && d1 < 3, d1);
T('čím hůř, tím častěji', d1 < d3 && d3 < d6 && d6 <= d9 + 1, [d1, d3, d6, d9]);
T('ani na konci světa nepadá pořád', d9 < 15, d9);
T('obyčejné lepší kusy jsou i doma', dil(1, 1) > 35 && dil(1, 2) > 9, [dil(1, 1), dil(1, 2)]);
// ——— kdo tu vyhrává ———
c.vyh = 0;
T('nového nikdo nezná', !znajiTe(c, 'a:0', 20, 200));
let kdy = 0;
for (let i = 1; i < 30; i++) if (vyhralTu(c)) kdy = kdy ? -1 : i;
T('řekne se to jednou, po desáté výhře', kdy === 10, kdy);
let uhne = 0;
for (let i = 0; i < 3000; i++) if (znajiTe(c, 'u' + i, 60, 200)) uhne++;
T('uhnou zhruba dva ze tří slabších', uhne > 1850 && uhne < 2150, uhne);
T('silný neuhne', !Array.from({ length: 50 }, (_, i) => znajiTe(c, 'u' + i, 120, 200)).some(Boolean));
// ——— parta ———
const j = { id: 'p1', k: 'parta', i: 'maroder', n: 3, h: 0, r: [], on: true, key: '1/0/1/2', sil: 4, do: 20 } as any;
c.board = [j];
c.dead ||= {};
c.dead['1/0/1/2:p0'] = 1;
T('počítá jen svoje', kolikPadlo(c, j) === 1 && partaV(c, '1/0/1/2') === j && !partaV(c, '1/0/1/3'));
c.dead['1/0/1/2:p1'] = c.dead['1/0/1/2:p2'] = 1;
T('a všechny', kolikPadlo(c, j) === 3);
console.log(`přespolní: ${ok} v pořádku, ${bad} chyb`);
if (bad) process.exit(1);

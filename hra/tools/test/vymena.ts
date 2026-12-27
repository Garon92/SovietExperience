// Co se nesmí prodat ani ztratit omylem: zachovalejší zbraň, kus, který něco umí, a stroj, který jel v cizím vlaku.
import { S, newSave } from '../../src/core/state';
import { jasneHorsi, jasneLepsi } from '../../src/ui/porovnej';
import { doCela, odpojLok, pripojLok } from '../../src/game/souprava';

let zle = 0;
const ok = (o: string, b: boolean, t: any = '') => {
  if (!b) zle++;
  console.log(b ? '  ok   ' : 'CHYBA  ', o, b ? '' : JSON.stringify(t));
};
// postava jako ve hře: porovnání zbraní počítá i s tím, kolik ran s nimi stihne za tah
newSave(
  { name: 'Z', cls: 'hornik', zena: false, tvar: {}, rod: 'sever', str: [], a: { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 } } as any,
  1,
  'vorkuta',
  { id: 'vorkuta', kraj: 'sever', seed: 1, own: [], houses: {}, crew: [], stations: {} } as any
);
const v = (i: string, o = 0, q = 0) => ({ i, q, n: 1, ...(o ? { o } : {}) }) as any;
ok('nový samopal není horší než skoro odepsaný', !jasneHorsi(v('samopal'), [v('samopal', 88)]));
ok('stejně zachovalý druhý samopal prodat jde', jasneHorsi(v('samopal', 10), [v('samopal', 8)]));
ok('odepsaný se místo nového neobleče', !jasneLepsi(v('samopal', 88, 1), v('samopal')));
ok('holínky umí, co jiné boty ne', !jasneHorsi(v('holinky'), [v('bagancata', 0, 3)]));

// ——— stroj, který byl hlavní, jede jako druhý v cizím vlaku a zase zpátky ———
const kopie = (a: any) => JSON.stringify({ ...a, id: 0 }, Object.keys({ jm: 0, up: 0, vl: 0, t: 0, st: 0 }).sort());
const a: any = { id: 'a', jm: 'Sever', up: ['stroj'], t: 'parni', kde: 'x', st: 80, nak: [] },
  b: any = { id: 'b', jm: 'Jiskra', up: ['stroj', 'tah'], t: 'vlak', kde: 'x', st: 92, nak: [] };
S.auta = [a, b] as any;
pripojLok(a, b);
ok('druhý stroj jde do čela', doCela(a, 0) === '');
ok('odpojí se', odpojLok(a, 0, 'c') === '');
const c = (S.auta as any[]).find(x => x.id === 'c'),
  pred = kopie(a);
pripojLok(c, a);
ok('a zase odpojí z cizího vlaku', odpojLok(c, 0, 'd') === '');
const d = (S.auta as any[]).find(x => x.id === 'd');
ok('nic svého cestou neztratil', kopie(d) === pred && d.vl?.jm === 'Jiskra', [pred, kopie(d)]);
// a ještě jednou přes čelo cizího vlaku
pripojLok(c, d);
doCela(c, 0);
doCela(c, 0);
odpojLok(c, 0, 'e');
const e = (S.auta as any[]).find(x => x.id === 'e');
ok('ani když v cizím vlaku jel v čele', e?.vl?.jm === 'Jiskra' && e?.jm === 'Sever', e);
console.log(zle ? `Chyb: ${zle}` : 'Výměny v pořádku');
if (zle) process.exitCode = 1;

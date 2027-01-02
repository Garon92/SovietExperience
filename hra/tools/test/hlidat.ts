// Vrak, na který dvůr šetří: kolik dílů ještě chybí, kdo je bere, kolik si jich nechat, a že se po opravě vrátí, co si hráč nastavil předtím.
import { S, add, has, mk } from '../../src/core/state';
import { AUT } from '../../src/data/auta';
import { dilyCile, hlidany, hlidej, jdeHlidat, kdoBere, nechNa, nechatNa, pustHlidany, vyzkumTed } from '../../src/game/hlidat';
import { opravVrak, vrakyTu } from '../../src/game/doprava';
import { domov } from '../../src/game/svet';
import { proStroje, vKrabici } from '../../src/game/yard';
import { nova, over, konec } from './svet';

const { G } = nova('vorkuta', 61);
(G.yard as any).starter?.();
over(!!domov() && jdeHlidat(), 'doma se hlídat nedá');
const V = vrakyTu().filter(a => a.vrak);
over(V.length >= 2, `vraků ${V.length}`);
const [a, b] = V;
S.hlid = undefined;
S.store.length = S.inv.length = 0;
over(!hlidany(), 'hlídá se, i když nikdo neřekl');
hlidej(a);
over(hlidany() === a, 'nehlídá se');
const D = dilyCile(a);
over(D.length > 0 && D.every(d => d.ma === 0 && d.n > 0), JSON.stringify(D));
// přibude díl, přibude číslo; přes potřebu to nejde
add(S.store, mk(D[0].i, D[0].n + 7));
over(dilyCile(a)[0].ma === D[0].n, `${D[0].i}: ${dilyCile(a)[0].ma} z ${D[0].n}`);
// nechat si: stroje si pod hranici nevezmou a dřívější nastavení se vrátí
for (const pred of [0, 5]) {
  for (const jak of ['pustit', 'opravit', 'jiný vrak']) {
    S.hlid = undefined;
    hlidej(a);
    G.c.min = pred ? { [D[0].i]: pred } : {};
    nechNa(G.c, D[0].i, D[0].n);
    const ted = G.c.min[D[0].i];
    over(ted === nechatNa(D[0].i, D[0].n) && ted * vKrabici(D[0].i) >= D[0].n, `nechává si ${ted}, potřebuje ${D[0].n}`);
    over(proStroje(G.c, S.store, D[0].i) <= has(S.store, D[0].i) - D[0].n, 'stroje berou i to, co má zbýt na vrak');
    nechNa(G.c, D[0].i, D[0].n);
    over(S.hlid!.r!.length === 1 && S.hlid!.r![0][2] === pred, `druhý klik přepsal, co bylo předtím: ${JSON.stringify(S.hlid)}`);
    if (jak === 'pustit') pustHlidany();
    else if (jak === 'jiný vrak') hlidej(b);
    else {
      const kopie = { ...a, id: 'zk' };
      S.auta!.push(kopie as any);
      S.hlid!.a = 'zk';
      for (const d of dilyCile(kopie as any)) add(S.store, mk(d.i, d.n));
      over(opravVrak(G, kopie as any) === 'ok' && !kopie.vrak, 'vrak nejde opravit');
    }
    over((G.c.min[D[0].i] || 0) === pred, `${jak}: zůstalo nastavené ${G.c.min[D[0].i]}, bylo ${pred}`);
    over(jak === 'jiný vrak' ? hlidany() === b : !hlidany(), `${jak}: hlídá se ${hlidany()?.id}`);
  }
}
// co si hráč mezitím nastavil sám, to platí
S.hlid = undefined;
hlidej(a);
G.c.min = {};
nechNa(G.c, D[0].i, D[0].n);
G.c.min[D[0].i] = 200;
pustHlidany();
over(G.c.min[D[0].i] === 200, 'přepsalo se, co si hráč nastavil sám');
// vrak, který zmizel, se už nehlídá
hlidej(a);
S.auta = S.auta!.filter(x => x !== a);
over(!hlidany(), 'hlídá se vrak, který není');
pustHlidany();
over(!S.hlid && !vyzkumTed(), 'zbylo něco po hlídání');
// kdo to bere: podle receptů na dvoře
const Y = G.yard;
Y.y.m.length = 0;
(Y as any).place?.('dilna', 0, 0);
Y.y.m.push(
  { k: 'kreslirna', x: 0, z: 0, r: 0, hp: 100, rec: 0, id: 901 } as any,
  { k: 'kreslirna', x: 4, z: 0, r: 0, hp: 100, rec: 0, id: 902 } as any,
  { k: 'pec', x: 8, z: 0, r: 0, hp: 0, rec: 0, id: 903 } as any
);
const vstup = Y.recs(Y.y.m.find(m => m.id === 901)!)[0]?.in.map(q => q[0]) || [];
over(vstup.length > 0, 'kreslírna nic nebere');
for (const i of vstup)
  over(
    kdoBere(Y, i).some(([k, n]) => k === 'kreslirna' && n === 2),
    `${i}: bere ${JSON.stringify(kdoBere(Y, i))}`
  );
over(!kdoBere(Y, 'srot').some(([k]) => k === 'pec'), 'rozbitá pec nic nebere');
over(!!AUT[a.t], 'neznámé auto');
konec();

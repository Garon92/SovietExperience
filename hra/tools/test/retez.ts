// Světelný řetěz na raketě ukazuje totéž co velín: nic nepřidává, nic nepřepisuje a s raketou se stěhuje i rozebere.
import { over, konec, nova } from './svet';
import { S, add, has, mk } from '../../src/core/state';
import { CENA_RETEZU, chceRetez, pasy, povesRetez, ZAROVKY_R } from '../../src/game/retez';
import { polozU, rozeberU, zvedniU, smiU } from '../../src/game/mojeulice';
import { delat } from '../../src/game/venku';
import { cenaU } from '../../src/data/ulice';
import { SIGNALU } from '../../src/game/rizeni';

const { G } = nova('vorkuta', 4242);
const c = G.c,
  Y = G.yard as any,
  drz = (i: string) => has(S.store, i) + has(S.inv, i);
/** místo na ulici, kam raketu hra pustí */
const misto = (od = 0): [number, number] => {
  for (let r = 6 + od; r < 44; r += 2)
    for (let a = 0; a < 24; a++) {
      const o = G.city.entries.find((e: any) => e.b === c.base.b && e.sec === c.base.sec).out,
        x = Math.round(o[0] + Math.cos((a / 24) * 6.283) * r) + 0.5,
        z = Math.round(o[1] + Math.sin((a / 24) * 6.283) * r) + 0.5;
      if (!smiU(G, 'raketa', x, z, 0)) return [x, z];
    }
  return [-1, -1];
};
const [x, z] = misto();
over(x > 0, 'je kam raketu postavit');
for (const [i, n] of cenaU('raketa')) add(S.store, mk(i, n));
polozU(G, { k: 'raketa', seed: 1, novy: true } as any, x, z, 0);
const R = () => G.city.props.find((p: any) => p.k === 'raketa' && p.ul && !p.off);
over(R(), 'raketa stojí');
over(!chceRetez(R()) && delat(R())!.cs === 'Vlézt do rakety', 'bez velínu se nenabízí');
Y.y.m.push({ k: 'velin', x: 3, z: 3, r: 0, hp: 100 });
over(chceRetez(R()) && delat(R())!.hned, 's velínem ano');
for (const [i] of CENA_RETEZU) S.store = S.store.filter(s => s.i !== i);
S.inv = S.inv.filter(s => !CENA_RETEZU.some(q => q[0] === s.i));
over(!povesRetez(G, R()) && !c.retez, 'bez materiálu se nepověsí');
for (const [i, n] of CENA_RETEZU) add(S.store, mk(i, n + 2));
over(povesRetez(G, R()) && c.retez === R().ul[6], 'pověsí se');
over(
  CENA_RETEZU.every(([i]) => drz(i) === 2),
  'a zaplatí se právě jednou'
);
over(!chceRetez(R()) && delat(R())!.cs === 'Vlézt do rakety', 'podruhé se nenabízí a sednout si jde dál');
// světlo jde přesně podle signálů
const dum = (c.houses[c.base.b + '/' + c.base.sec] ||= {} as any);
dum.el = 1 as any;
delete dum.tma;
for (let m = 0; m < 1 << SIGNALU; m += 7) ((Y.svit = m), over(pasy(G) === m, `signály ${m} jsou na raketě`));
Y.svit = 63;
dum.tma = S.t + 60;
over(pasy(G) === 0, 'vyhozené pojistky: tma');
delete dum.tma;
dum.el = 0 as any;
over(pasy(G) === 0, 'bez proudu: tma');
dum.el = 1 as any;
// žárovky jsou na kostře a žádná nevisí v zemi
over(ZAROVKY_R.length % SIGNALU === 0 && ZAROVKY_R.every(q => q[1] > 0.4 && q[1] < 5.6 && Math.hypot(q[0], q[2]) < 1.3), 'žárovky visí na raketě');
over(
  ZAROVKY_R.every((q, i) => !i || q[1] > ZAROVKY_R[i - 1][1]),
  'od země po špičku'
);
// stěhování a rozebrání
const v = zvedniU(G, R())!;
const [x2, z2] = misto(6);
polozU(G, v, x2, z2, 0);
over(R() && c.retez === R().ul[6], 'po přestěhování visí dál');
const w = zvedniU(G, R())!,
  pred = drz('zarovka');
rozeberU(G, w);
over(!c.retez && drz('zarovka') === pred + 12, 'rozebraná vrátí i žárovky');
konec();

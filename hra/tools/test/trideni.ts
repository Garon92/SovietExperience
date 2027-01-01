// Třídění výhybkou: co hráč kde vyhradil, to platí jen pro směry, které někam vedou. A nabídne se mu všechno, co k ní jezdí,
// ať to vede po pásu, nebo rovnou ze stroje vedle. Zásilka po rádiu jede od prodejce domů stejně dlouho, ať se vysílá odkudkoliv.
import '../../src/game/mesto';
import { S, add, has, kusy } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { MESTO } from '../../src/data/cities';
import * as O from '../../src/game/obchod';
import { SPD } from '../../src/game/units';
import { dayN } from '../../src/core/state';
import { konec, nova, over, presun } from './svet';

SPD.sim = true;
function rovina(Y: any, w: number, h: number): [number, number] {
  for (let z = 2; z < 200; z++)
    for (let x = 2; x < 260; x++) {
      let ok = true;
      for (let a = 0; a < w && ok; a++) for (let b = 0; b < h && ok; b++) ok = !Y.why('sloup', x + a, z + b) && !Y.belt(x + a, z + b);
      if (ok) return [x, z];
    }
  throw new Error('není kde stavět');
}
function dvur() {
  const { G } = nova('vorkuta', 4242),
    Y = G.yard;
  S.store = [];
  G.c.min = {};
  Y.env = { vitr: 1, T: 0, led: false, snih: false, obd: 1, spi: false };
  return { G, Y };
}
/** Výdej, (pás), výhybka a z ní pásy doprava, nahoru a dolů. Vrací výhybku a konce pásů podle směru. */
function krizovatka(co: string, pas: boolean, smery: number[]) {
  const { G, Y } = dvur(),
    [x, z] = rovina(Y, 11, 9),
    c = [x + 4, z + 4],
    D = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0]
    ];
  Y.put('vydej', c[0] - (pas ? 2 : 1), c[1], 0, { f: co });
  if (pas) Y.lay(c[0] - 1, c[1], 1);
  Y.put('vyhybka', c[0], c[1], 0);
  for (const d of smery) for (let j = 1; j < 4; j++) Y.lay(c[0] + D[d][0] * j, c[1] + D[d][1] * j, d);
  Y.index();
  add(S.store, kusy(co, 400));
  const V = Y.y.m.find((m: any) => m.k === 'vyhybka');
  return {
    G,
    Y,
    V,
    konec: (d: number) => Y.belt(c[0] + D[d][0] * 3, c[1] + D[d][1] * 3),
    /** odpojí směr: zmizí první díl pásu za výhybkou */ odpoj: (d: number) => {
      const b = Y.belt(c[0] + D[d][0], c[1] + D[d][1]);
      Y.y.b.splice(Y.y.b.indexOf(b), 1);
      Y.index();
    },
    pripoj: (d: number) => (Y.lay(c[0] + D[d][0], c[1] + D[d][1], d), Y.index()),
    pust: (sec: number, P: number[]) => {
      const N = P.map(() => 0);
      for (let t = 0; t < sec; t += 0.25) {
        Y.step(0.25, 1);
        P.forEach((d, i) => {
          const b = Y.belt(c[0] + D[d][0] * 3, c[1] + D[d][1] * 3);
          N[i] += b.its.length;
          b.its.length = 0;
        });
      }
      return N;
    }
  };
}
const VECI = ['uhli', 'drevo', 'ocel', 'prkna', 'obili', 'voda', 'hrebiky', 'latka', 'cihly', 'srot'].filter(i => ITEMS[i]);

// ═════════ 1. odpojený směr nic nevyhrazuje; když se připojí zpátky, platí zase ═════════
for (const i of VECI)
  for (const pas of [true, false]) {
    const q = krizovatka(i, pas, [0, 1]),
      jak = `${i}${pas ? '' : ' rovnou z výdeje'}: `;
    q.V.vf = { 0: i };
    q.Y.index();
    const a = q.pust(30, [0, 1]);
    over(a[0] > 5 && a[1] === 0, jak + `vyhrazeno nahoru, přijelo ${a}`);
    q.odpoj(0);
    const b = q.pust(30, [1]);
    over(b[0] > 5, jak + `vyhrazený směr je pryč a druhým přijelo ${b}`);
    over(q.Y.rt.get(q.V).us !== 'plno', jak + 'výhybka hlásí plno, a přitom jede');
    q.pripoj(0);
    const c = q.pust(30, [0, 1]);
    over(c[0] > 5 && c[1] <= 2, jak + `po návratu pásu přijelo ${c}`);
  }
// ═════════ 2. co nesmí nikam, na tom výhybka přizná, že stojí, a proč ═════════
for (const i of VECI.slice(0, 5))
  for (const pas of [true, false]) {
    const q = krizovatka(i, pas, [0, 1]);
    q.V.vf = { 0: '-', 1: '-' };
    q.Y.index();
    const a = q.pust(20, [0, 1]),
      r = q.Y.rt.get(q.V);
    over(a[0] + a[1] === 0, `${i}: výslovný zákaz pustil ${a}`);
    over(r.st === 'plno' && r.miss === i, `${i}${pas ? '' : ' rovnou'}: nic nejede a výhybka hlásí ${r.st} ${r.miss}`);
  }
// ═════════ 3. do nabídky patří všechno, co k výhybce jezdí, i co jede dál za ní ═════════
{
  let n = 0;
  for (const i in ITEMS) {
    const { G, Y } = dvur();
    void G;
    if (ITEMS[i].slot || Y.why === undefined) continue;
    for (const pas of [true, false]) {
      const q = krizovatka(i, pas, [0, 1]);
      if (!q.Y.rt.get(q.Y.y.m.find((m: any) => m.k === 'vydej')).outs.length) continue;
      n++;
      over(q.Y.prijizdi(q.V).includes(i), `${i}${pas ? '' : ' rovnou z výdeje'}: výhybka o něm neví`);
      over(q.Y.src.get(q.konec(1))?.has(i), `${i}${pas ? '' : ' rovnou z výdeje'}: pás za výhybkou o něm neví`);
    }
    if (n > 160) break;
  }
  over(n > 100, `vyzkoušeno jen ${n} věcí`);
  const q = krizovatka('uhli', false, [0, 1]);
  q.Y.y.m.find((m: any) => m.k === 'vydej').f = 'drevo';
  q.Y.index();
  over(q.Y.prijizdi(q.V).join() === 'drevo', `po změně výdeje se nabízí ${q.Y.prijizdi(q.V)}`);
  q.Y.y.m.splice(
    q.Y.y.m.findIndex((m: any) => m.k === 'vydej'),
    1
  );
  q.Y.index();
  over(!q.Y.prijizdi(q.V).length, `po zbourání výdeje se nabízí ${q.Y.prijizdi(q.V)}`);
}
// ═════════ 4. nákup po rádiu: lhůta i cíl podle domova, ne podle místa, odkud se vysílá ═════════
{
  let n = 0,
    jinak = 0;
  const prodejci = Object.keys(MESTO)
    .filter((_, i) => i % 6 === 0)
    .slice(0, 60);
  for (const od of prodejci) {
    const L: number[] = [],
      P: number[] = [];
    for (const kde of ['vorkuta', 'vladivostok', 'moskva']) {
      const { G } = nova('vorkuta', 4242);
      S.rub = 1e6;
      if (kde !== 'vorkuta') presun(G, kde);
      over(O.kamRadio() === 'vorkuta', `vysílá se z ${kde} a koupené jede do ${O.kamRadio()}`);
      L.push(O.dnyRadio(od, true));
      P.push(O.dnyRadio(od, false));
      if (od === kde || od === 'vorkuta') continue;
      const i = ['ocel', 'uhli', 'drevo'].find(i => O.nabidkaRadia(od, i, 10, true).n);
      if (!i) continue;
      const r = O.radiem(G, od, i, 10, true),
        d = S.dodavky!.at(-1)!;
      n++;
      over(
        r === 'ok' && d.kam === 'vorkuta' && d.do - dayN() === L[0],
        `${od} → doma, vysílá se z ${kde}: slíbeno ${L[0]} dní, pojede ${d.do - dayN()} do ${d.kam}`
      );
    }
    over(new Set(L).size === 1, `${od}: koupené jede podle toho, odkud se vysílá, ${L} dní`);
    if (new Set(P).size > 1) jinak++;
  }
  over(n > 60 && jinak > 20, `po rádiu koupeno ${n}×, prodej se podle místa liší u ${jinak} měst`);
  void has;
}
konec();

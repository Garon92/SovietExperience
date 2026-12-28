// Průchod přes roh: mezi stroji, které se dotýkají jen rohem, se dá protáhnout. Chůze, boj i hlídání vchodu to musí vidět stejně.
import '../../src/game/mesto';
import type { StrojKind } from '../../src/world/stroje';
import { makeEstate } from '../../src/world/estate';
import { propBox, PROPS } from '../../src/world/props';
import { Yard, ZABRANY } from '../../src/game/yard';
import { newSave } from '../../src/core/state';
import { rng } from '../../src/core/rng';
type P = [number, number];
let zle = 0,
  ok = 0;
const T = (n: string, v: boolean, x: unknown = '') => (v ? ok++ : zle++ < 12 && console.log('CHYBA', n, JSON.stringify(x)));
const E = makeEstate(777, { biome: 'sever', first: true, ruin: 0.29 } as any),
  pas = { name: 'x', cls: 'hornik', zena: false, tvar: {}, rod: 'sever', str: [], a: { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 } } as any,
  mesto = { id: 'vorkuta', seed: 777, danger: 1, biome: 'sever', kraj: 'zsibir', base: E.home, own: [], houses: {}, doors: {}, boxes: {}, dead: {}, seen: {}, crew: [], yard: { m: [], b: [], n: 1 } } as any; // prettier-ignore
newSave(pas, 777, 'vorkuta', mesto);
const Y = new Yard(mesto, E),
  L = E.lvl,
  zaklad = L.solid.slice(),
  vchod = E.entries.find(e => e.b === E.home.b && e.sec === E.home.sec)!.out as P,
  /** kus ulice daleko od dvora, odkud se chodí */
  ulice = (E.entries.find(e => Math.hypot(e.out[0] - vchod[0], e.out[1] - vchod[1]) > 18) || E.entries[0]).out as P,
  /** Stejně jako ve hře: město a na něm stroje. */
  usad = () => {
    Y.index();
    Y.pevne = zaklad;
    L.solid.set(zaklad);
    L.soft = new Uint8Array(zaklad.length);
    for (const m of Y.y.m)
      if (Y.def(m.k).solid)
        for (const [x, z] of Y.cells(m)) {
          L.solid[L.i(x, z)] = 1;
          if (ZABRANY.has(m.k)) L.soft[L.i(x, z)] = 1;
        }
    L.stroje = Y.skviry();
  },
  /** Kam všude dojde hráč opravdovými kroky. */
  dojde = (a: P) =>
    L.mine(() => {
      const D = new Uint8Array(zaklad.length),
        Q = [a];
      D[L.i(...a)] = 1;
      for (const [x, z] of Q)
        for (let i = -1; i < 2; i++)
          for (let j = -1; j < 2; j++)
            if ((i || j) && L.in(x + i, z + j) && !D[L.i(x + i, z + j)] && L.step(x, z, i, j)) ((D[L.i(x + i, z + j)] = 1), Q.push([x + i, z + j]));
      return D;
    }),
  cisto = (S: [StrojKind, number, number][]) => {
    Y.y.m = [];
    Y.y.b = [];
    Y.index();
    for (const [k, x, z] of S) Y.put(k, x, z, 0);
    usad();
  };
// volné místo 9×9 na dvoře
cisto([]);
let X = 0,
  Z = 0;
for (let z = 10; z < E.h - 14 && !X; z++)
  for (let x = 10; x < E.w - 14 && !X; x++) {
    let v = true;
    for (let j = 0; j < 9 && v; j++) for (let i = 0; i < 9 && v; i++) v = L.free(x + i, z + j) && Y.inZone(x + i, z + j);
    if (v) [X, Z] = [x + 1, z + 1];
  }
T('volné místo', X > 0);
const d = (a: number, b: number): P => [X + a, Z + b],
  krok = (k1: StrojKind, k2: StrojKind) => {
    // k1 vlevo nahoře od rohu, k2 vpravo dole: z levého dolního políčka do pravého horního
    const [w, h] = Y.size(k1, 0);
    cisto([
      [k1, ...d(0, 0)],
      [k2, ...d(w, h)]
    ]);
    const a = d(w - 1, h),
      b = d(w, h - 1);
    return {
      a,
      b,
      kdokoliv: L.step(...a, 1, -1) && L.step(...b, -1, 1),
      hrac: (L.mine(() => L.path(a, b)) || []).length,
      cizi: (L.path(a, b) || []).length,
      vidi: L.los(a, b)
    };
  };
for (const k of ['pec', 'dilna', 'sloup', 'sklad', 'vrt', 'vez'] as StrojKind[])
  for (const q of ['pec', 'sloup', 'agregat'] as StrojKind[]) {
    const r = krok(k, q);
    T(`${k} a ${q} přes roh`, r.kdokoliv && r.hrac === 1 && r.cizi === 1 && r.vidi, r);
  }
for (const [k, q] of [
  ['plot', 'plot'],
  ['zed', 'zed'],
  ['pec', 'plot'],
  ['zed', 'sloup']
] as [StrojKind, StrojKind][]) {
  const r = krok(k, q);
  T(`${k} a ${q} drží`, !r.kdokoliv && r.cizi !== 1 && r.hrac > 0, r);
}
{
  // vedle sebe se neprojde, šikmo přes hranu stroje taky ne
  cisto([
    ['sloup', ...d(2, 2)],
    ['sloup', ...d(3, 2)]
  ]);
  T('stroje vedle sebe drží', !L.step(...d(2, 3), 1, -1) && !L.step(...d(2, 3), 0, -1));
  cisto([['sloup', ...d(2, 2)]]);
  T('jediný stroj se obchází', !L.step(...d(1, 2), 1, 1) || !L.step(...d(2, 3), -1, -1));
}
{
  // strom nebo lavička a stroj
  let n = 0;
  cisto([]);
  for (const p of E.props) {
    if (n > 40 || p.off || !PROPS[p.k].solid) continue;
    const q = propBox(p),
      a: P = [q.x + q.w - 1, q.z + q.h],
      b: P = [q.x + q.w, q.z + q.h - 1],
      s: P = [q.x + q.w, q.z + q.h];
    if (![a, b, s].every(c => L.in(...c) && L.free(...c) && Y.inZone(...c))) continue;
    cisto([['sloup', ...s]]);
    n++;
    T(`${p.k} a sloup přes roh`, L.step(...a, 1, -1) && L.step(...b, -1, 1), [a, b]);
    cisto([]);
  }
  T('věci na dvoře', n > 3, n);
}
{
  // kolem volného místa před vchodem: plný kruh stavět nejde, s volným rohem ano a dá se tudy opravdu projít
  cisto([]);
  const pred: P[] = [],
    kolem = (rohy: boolean) => {
      const o: P[] = [];
      for (let z = vchod[1] - 6; z < vchod[1] + 7; z++)
        for (let x = vchod[0] - 6; x < vchod[0] + 7; x++)
          if (
            L.free(x, z) &&
            Y.inZone(x, z) &&
            pred.some(([a, b]) => (rohy ? Math.max(Math.abs(a - x), Math.abs(b - z)) : Math.abs(a - x) + Math.abs(b - z)) === 1)
          )
            o.push([x, z]);
      return o;
    };
  for (let z = vchod[1] - 4; z < vchod[1] + 5; z++)
    for (let x = vchod[0] - 4; x < vchod[0] + 5; x++) if (L.free(x, z) && !Y.inZone(x, z)) pred.push([x, z]);
  for (const rohy of [true, false]) {
    cisto([]);
    const K = kolem(rohy);
    for (let i = 0; i < K.length; i++) {
      cisto(K.filter((_, j) => j !== i).map(c => ['sloup', ...c]));
      const ne = Y.zavre([K[i]], [1, 1]);
      T(rohy ? 'plný kruh u vchodu' : 'kruh s volným rohem', !!ne === rohy, [K[i], ne]);
      Y.put('sloup', ...K[i], 0);
      usad();
      T(rohy ? 'plný kruh nepustí' : 'volný roh pustí', !!(L.path(ulice, vchod) || []).length === !rohy, K[i]);
    }
    T('kruh u vchodu', K.length > 5, K.length);
  }
}
// náhodné dvory: co slíbí stavění, to potvrdí nohy
const R = rng(99),
  DRUHY: StrojKind[] = ['sloup', 'sloup', 'sloup', 'pec', 'dilna', 'sklad', 'plot', 'zed', 'agregat', 'pole'];
let skvir = 0,
  pustil = 0;
for (let kolo = 0; kolo < 60; kolo++) {
  cisto([]);
  const kde = kolo % 2 ? vchod : d(3, 3);
  for (let i = 0; i < 90; i++) {
    const k = DRUHY[R.int(0, DRUHY.length - 1)],
      x = kde[0] + R.int(-6, 6),
      z = kde[1] + R.int(-6, 6);
    if (Y.cells({ k, x, z, r: 0 }).some(c => !Y.inZone(...c) || !L.free(...c) || Y.at.has(c[1] * 1000 + c[0]))) continue;
    Y.ja = () => null;
    if (i % 6 === 5 && Y.def(k).solid && !ZABRANY.has(k)) {
      const pred = dojde(ulice),
        ne = Y.zavre(Y.cells({ k, x, z, r: 0 }), Y.size(k, 0));
      Y.put(k, x, z, 0);
      usad();
      const po = dojde(ulice),
        ztrata = E.entries.some(e => L.in(...(e.out as P)) && pred[L.i(...(e.out as P))] && !po[L.i(...(e.out as P))]);
      T('hlídání vchodu', !!ne === ztrata, [kolo, k, x, z, ne]);
      if (!ne) pustil++;
      else {
        Y.y.m.pop();
        usad();
      }
    } else if (!Y.def(k).solid || ZABRANY.has(k) || !Y.zavre(Y.cells({ k, x, z, r: 0 }), Y.size(k, 0))) {
      Y.put(k, x, z, 0);
      usad();
    }
  }
  const D = dojde(ulice);
  for (let z = kde[1] - 8; z <= kde[1] + 8; z++)
    for (let x = kde[0] - 8; x <= kde[0] + 8; x++) {
      if (!L.in(x, z)) continue;
      if (L.free(x, z)) T('odříznuté místo', Y.odriznuto([x, z]) === !D[L.i(x, z)], [kolo, x, z]);
      if (L.free(x, z) && L.skvira(x, z, 1, 1) && L.step(x, z, 1, 1)) skvir++;
    }
}
T('náhodné dvory něco zkusily', skvir > 50 && pustil > 50, [skvir, pustil]);
{
  // hledání místa při stavění běží při každém pohybu myši
  const t = performance.now();
  for (let i = 0; i < 40; i++) {
    (Y as any).pru = null;
    Y.zavre([d(i % 8, 0)]);
  }
  const ms = (performance.now() - t) / 40;
  T('rychle', ms < 25, ms);
}
if (zle) {
  console.log(`skviry: ${zle} chyb`);
  process.exit(1);
}
console.log(`průchod přes roh v pořádku: ${ok} zkoušek, škvír ${skvir}, strojů na náhodných dvorech ${pustil}`);

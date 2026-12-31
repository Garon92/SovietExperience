// „Nechat si“: tolik kusů zůstane doma na stavění. Stroje, vozíky ani haly si je nevezmou, a když jich je míň, doplní se první.
import { over, konec, nova } from './svet';
import { S, add, has, kusy } from '../../src/core/state';
import { STAVBY, VYZKUM } from '../../src/data/vyroba';
import { Yard, proStroje, setri } from '../../src/game/yard';
import { denDvoru, zapisTok, MIN_DEN } from '../../src/game/dvory';
import { stavStroje } from '../../src/ui/stroj';

const rec = (k: string, out: string) => STAVBY[k as 'pec']!.recs!.findIndex(r => r.out === out);
/** Prázdný dvůr a na něm: výdej se šrotem a uhlím přímo do pece, vedle ní sklad. */
function dvur(L: [string, number, number, any?][]) {
  const { G } = nova('vorkuta', 171995);
  S.vyz = VYZKUM.map(x => x.id);
  const Y: Yard = G.yard;
  Y.y.m.length = Y.y.b.length = 0;
  Y.index();
  const why = (x: number, z: number) => L.every(([k, a, b]) => !(Y as any).why(k, x + a, z + b, 0));
  for (let x = 2; x < G.city.w - 12; x++)
    for (let z = 2; z < G.city.h - 12; z++) {
      if (!why(x, z)) continue;
      const M = L.map(([k, a, b, o]) => Object.assign(Y.put(k as any, x + a, z + b, 0), o || {}));
      Y.index();
      return { G, Y, M };
    }
  throw Error('Není místo');
}
const pec = () => {
  const { Y } = dvur([]),
    [w] = Y.size('pec', 0);
  const r = rec('pec', 'ocel');
  return dvur([
    ['vydej', 0, 0, { f: 'srot' }],
    ['pec', 1, 0, { rec: r }],
    ['vydej', 0, 1, { f: 'uhli' }],
    ['sklad', 1 + w, 0]
  ]);
};
over(rec('pec', 'ocel') >= 0, 'pec neumí ocel');
// ——— 1. výdej: bez zásoby sní všechno, se zásobou 50 nechá 50 ———
for (const [min, zac] of [
  [0, 120],
  [50, 120],
  [50, 50],
  [50, 30],
  [100, 200]
]) {
  const { G, Y, M } = pec();
  S.store = [];
  add(S.store, kusy('srot', zac));
  add(S.store, kusy('uhli', 400));
  G.c.min = min ? { srot: min } : {};
  G.c.lim = { ocel: 900 };
  (Y as any).kap = 900;
  Y.run(3000);
  const zb = has(S.store, 'srot'),
    ma = min ? Math.min(zac, min) : 0;
  over(zb === ma, `výdej, nechat ${min}, na začátku ${zac}: zbylo ${zb}`);
  over(zac <= min || (Y.y.made.ocel || 0) > 0, `výdej, nechat ${min}: pec nic nevyrobila`);
  if (min) {
    over(setri(G.c, 'srot').includes('necháváš si ' + min), `důvod: „${setri(G.c, 'srot')}“`);
    over(proStroje(G.c, S.store, 'srot') <= 0, 'strojům ještě něco zbylo');
    const t = stavStroje({ G } as any, M[0])[0];
    over(/Šetří/.test(t), `výdej hlásí „${t}“`);
  } else over(!setri(G.c, 'srot'), 'šetří, i když si nic nenechává');
}
// ——— 2. rypadlo mezi skladem a pecí: napřed doplní zásobu, pak teprve krmí pec ———
{
  const { G, Y, M } = pec();
  void M;
  const L: string[] = [],
    q = (Y as any).rt.get(Y.y.m[0]);
  over(q, 'stroj nemá běh');
  // stačí samotné předání: výstup má souseda i sklad
  const sklad: any = { k: 'sklad', x: 0, z: 0, hp: 9, in: {} },
    soused: any = { k: 'pec', x: 0, z: 0, hp: 9, in: {} },
    y: any = Object.create(Y, { isBelt: { value: () => false }, accept: { value: () => true }, give: { value: (m: any) => L.push(m.k) } }),
    r: any = { tr: [], outs: [soused, sklad], rr: 0, od: [] };
  S.store = [];
  G.c.min = { srot: 5 };
  for (let i = 0; i < 4; i++) y.push({ k: 'rypadlo' }, 'srot', r);
  over(L.join() === 'sklad,sklad,sklad,sklad', `prázdná zásoba: ${L}`);
  add(S.store, kusy('srot', 5));
  L.length = 0;
  for (let i = 0; i < 4; i++) y.push({ k: 'rypadlo' }, 'srot', r);
  over(L.filter(x => x === 'pec').length === 2, `plná zásoba: ${L}`);
}
// ——— 3. hala ———
for (const min of [0, 40]) {
  const { G } = nova('vorkuta', 171995);
  S.vyz = VYZKUM.map(x => x.id);
  const c = G.c,
    k = Object.keys(c.houses)[0];
  c.haly = { [k]: { k: 'pec', rec: rec('pec', 'ocel'), n: 2, p: 0 } } as any;
  c.min = min ? { srot: min } : {};
  const Y: Yard = new Yard(c, G.city);
  S.store = [];
  add(S.store, kusy('srot', 100));
  add(S.store, kusy('uhli', 400));
  Y.run(3000);
  const zb = has(S.store, 'srot');
  over(min ? zb >= min && zb < min + 6 : zb < 6, `hala, nechat ${min}: zbylo ${zb}`);
  if (min) over(Y.stavHaly(k, c.haly![k]).startsWith('ceka:srot') || c.haly![k].p > 0, `hala hlásí ${Y.stavHaly(k, c.haly![k])}`);
}
// ——— 4. dvůr, u kterého hráč není, nechá totéž ———
for (const [min, zac] of [
  [0, 200],
  [50, 200],
  [50, 20]
]) {
  const { G, Y } = pec();
  S.store = [];
  add(S.store, kusy('srot', zac));
  add(S.store, kusy('uhli', 900));
  G.c.min = min ? { srot: min } : {};
  G.c.lim = { ocel: 900 };
  zapisTok(G);
  Y.naloz();
  for (let d = 0; d < 10; d++) {
    S.t += 1440;
    denDvoru(G, [], true);
  }
  const zb = has(S.store, 'srot');
  over(min ? Math.abs(zb - Math.min(min, zac)) <= 1 : zb <= 1, `na dálku, nechat ${min}, na začátku ${zac}: zbylo ${zb}`);
}
void MIN_DEN;
konec();

// Hledá díry v penězích: nic nesmí jít koupit a hned prodat se ziskem, zakázka nesmí jít splnit zbožím z téhož trhu,
// půjčka nesmí zvedat pověst a rozebraná věc nesmí být dražší než celá. node tools/test/spust.mjs penize
import '../../src/game/mesto';
import { S, setS, newSave, dayN, val, mk, kusy } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import * as O from '../../src/game/obchod';
import { CITIES, MESTO } from '../../src/data/cities';
import { ZBOZI } from '../../src/data/zbozi';
import { ROZ } from '../../src/data/kraft';
import { mocS } from '../../src/game/moc';
const G: any = { ui: { hud() {}, toast() {} }, xp() {}, pass() {}, isHome: () => true, save() {}, beds: () => 0 };
let chyb = 0;
const zle = (t: string) => (chyb++, chyb < 25 && console.log('CHYBA', t));
const svet = (mesto: string, cls: string, x: any = {}) => {
  setS({ cities: {}, city: mesto, seed: 77, zna: [], stats: {}, moc: undefined } as any);
  const m = MESTO[mesto];
  const c: any = {
    id: mesto,
    seed: 77,
    danger: 2,
    biome: 'tajga',
    kraj: m.kraj,
    base: { b: 0, sec: 0, floor: 0, flat: 0 },
    own: [],
    houses: {},
    doors: {},
    boxes: {},
    dead: {},
    seen: '',
    stations: {},
    puts: {},
    crew: [],
    day: 8,
    trail: [],
    tips: [],
    news: [],
    raid: 0,
    met: {}
  };
  const p: any = { name: 'Test', cls, zena: false, tvar: {}, rod: m.kraj, str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } };
  setS(newSave(p, 77, mesto, c));
  S.t = 1440 * 8 + 600;
  S.rub = 1e7;
  S.umi = x.umi || [];
  Object.assign(S.pov, x.pov || {});
  if (x.dary) mocS().dary.push(...x.dary);
  for (const k of Object.keys(S.dov)) (S.dov as any)[k] = x.dov ?? 10;
  if (x.own) for (let i = 0; i < x.own; i++) S.cities[mesto].own.push('b' + i);
  S.svit = { [mesto]: 1 };
};
const V: [string, any][] = [
  ['nováček', {}],
  ['mistr obchodu', { dov: 100, umi: ['obcJediny', 'obcPenize', 'obcSlevy'], own: 14, dary: ['prirazka'], pov: { 'f:koop': 90 } }]
];
let nej = 0,
  co = '';
for (const [jm, x] of V)
  for (let q = 0; q < CITIES.length; q += 6) {
    const m = CITIES[q].id;
    svet(m, 'kuchar', { ...x, pov: { ...(x.pov || {}), ['m:' + m]: x.dov ? 95 : 0 } });
    for (const z of ZBOZI)
      for (const n of [1, 7, 40, 200]) {
        const k = Math.min(n, O.naSklade(z.i));
        if (k < 1) continue;
        S.inv = [];
        S.store = [];
        const r0 = S.rub;
        const g = O.koupit(G, z.i, k, 'sklad') || O.koupit(G, z.i, Math.min(k, 3), 'batoh');
        void g;
        const L = [...S.store, ...S.inv].filter(s => s.i === z.i);
        const ks = L.reduce((a, s) => a + s.n, 0),
          zapl = r0 - S.rub;
        if (!ks) continue;
        if (ks > k) zle(`${jm} ${m}: koupil ${k}× ${z.i} a má ${ks}`);
        for (const s of L) O.prodat(G, s, s.n, S.store.includes(s) ? 'sklad' : 'batoh');
        const zisk = (S.rub - r0) / Math.max(1, zapl);
        if (zisk > nej || !co) ((nej = zisk), (co = `${jm} ${m} ${z.i} ${ks}×: ${(zisk * 100).toFixed(1)} %`));
        if (S.rub > r0 + 0.5) zle(`${jm} ${m}: nákup a prodej ${ks}× ${z.i} vydělal ${Math.round(S.rub - r0)} ₽ z ${Math.round(zapl)}`);
      }
    // zakázky
    for (const z of O.nabidky()) {
      if (z.typ === 'dovoz' || z.typ === 'staly') {
        if (O.naSklade(z.i) > 0) zle(`${m}: ${z.typ} ${z.i} jde koupit na místním trhu`);
        if (z.kam !== m) zle(`${m}: zakázka patří ${z.kam}`);
      } else {
        const kam = z.kam,
          h = O.svaz();
        void h;
        const c = O.cenaProdeje(kusy(z.i, z.n), z.n, kam);
        if (c > z.pok * 1.02) zle(`${m}: ukradený náklad ${z.n}× ${z.i} v ${kam} vynese ${Math.round(c)}, pokuta ${z.pok}`);
      }
    }
    // půjčka tam a zpátky
    const p0 = S.pov['f:koop'] || 0;
    O.pujc(250);
    O.splat(S.dluhy![S.dluhy!.length - 1]);
    if ((S.pov['f:koop'] || 0) > p0) zle(`${m}: půjčka tam a zpátky zvedla pověst`);
  }
console.log('nejlepší nákup a prodej na místě:', co);
// rozebrání: součet dílů proti ceně celku
const D = Object.entries(ROZ)
  .filter(([i]) => ITEMS[i])
  .map(([i, L]) => [i, L.reduce((a, [j, n]) => a + ITEMS[j].val * n, 0) / ITEMS[i].val] as const)
  .sort((a, b) => b[1] - a[1]);
console.log(
  'rozebrat proti prodeji:',
  D.slice(0, 8)
    .map(([i, k]) => i + ' ' + k.toFixed(2))
    .join(', ')
);
for (const [i, k] of D) if (k > 1.6) zle(`rozebrat ${i} dá ${k.toFixed(2)}× jeho cenu`);
void val;
void mk;
void dayN;
console.log(chyb ? `${chyb} chyb` : 'OK');

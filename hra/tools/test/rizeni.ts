// Zkouška řízení dvora: čidla neblikají, signály fungují, vypnutý stroj nežere proud a obrana má při nájezdu přednost.
import { VYZKUM } from '../../src/data/vyroba';
import { makeEstate } from '../../src/world/estate';
import { Yard } from '../../src/game/yard';
import { newSave, S, add, has, mk, type Cidlo, type Rizeni } from '../../src/core/state';
import { bezi, druha, noveCidlo, opisR, posun, rekne, rozsvit, slovyR, trida, type Hodnoty } from '../../src/game/rizeni';
import { kPrevozu } from '../../src/game/dvory';
import { naProdej } from '../../src/game/obchod';
let bad = 0,
  ok = 0;
const T = (n: string, v: boolean, x: any = '') => {
  if (v) ok++;
  else {
    bad++;
    console.log('✗', n, typeof x === 'string' ? x : JSON.stringify(x));
  }
};
// ——— čidla ———
let uhli = 0,
  svit = 0;
const H: Hodnoty = { zasoba: () => uhli, aku: 50, noc: false, najezd: false, T: -5, kour: 0, signal: s => !!(svit & (1 << s)) };
{
  const c: Cidlo = { k: 'z', i: 'uhli', o: -1, n: 50, m: 100 },
    pri = (n: number) => ((uhli = n), rekne(c, H));
  T('pod hranicí se zapne', pri(49));
  T('mezi hranicemi drží', pri(80) && pri(99));
  T('nad druhou vypne', !pri(101));
  T('zpátky mezi hranicemi stojí', !pri(80) && !pri(51));
  T('pod první zase jede', pri(40));
  const d: Cidlo = { k: 'z', i: 'uhli', o: 1, n: 100 };
  uhli = 101;
  T('nad: zapne', rekne(d, H));
  uhli = 99;
  T('nad: těsně pod hranicí nebliká', rekne(d, H));
  uhli = 90;
  T('nad: dost pod hranicí vypne', !rekne(d, H));
  for (const k of ['z', 'a', 't', 'k'] as const)
    for (const o of [1, -1] as const) {
      const q = { ...noveCidlo(k, 'uhli'), o };
      druha(q);
      for (let i = 0; i < 60; i++) {
        posun(q, i % 3 ? 'n' : 'm', i % 7 < 4 ? 1 : -1);
        if (q.m != null) T(`druhá hranice na správné straně ${k}${o}`, o < 0 ? q.m > q.n! : q.m < q.n!, q);
        T('hranice je číslo', Number.isFinite(q.n), q);
      }
    }
  uhli = 10;
  const q: Rizeni = { p: [{ k: 'z', i: 'uhli', o: -1, n: 50 }, { k: 'n' }] };
  T('a zároveň', !bezi(q, H));
  T('stačí jedno', bezi({ ...q, a: 1 }, H));
  T('bez čidel pořád', bezi(undefined, H) && bezi({ p: [] }, H));
  T('kopie nenese paměť', opisR(q)!.p.every(c => !c.on) && slovyR(q).includes(' a '), slovyR(q));
  const L: any[] = [{ p: [{ k: 'z', i: 'uhli', o: -1, n: 50 }] }, { p: [] }, { p: [{ k: 's', s: 0 }] }];
  T('signál se ohlásí jednou', rozsvit(L, H).join() === '0' && rozsvit(L, H).join() === '');
  svit = 1;
  T('signál na signál', rozsvit(L, H).join() === '2');
  T('prázdný signál nesvítí', !L[1].on);
}
T('přednost v klidu', trida(1, false, false, false) === 0 && trida(undefined, true, false, false) === 1 && trida(-1, false, false, false) === 2);
T(
  'přednost při nájezdu',
  trida(undefined, true, false, true) === 0 && trida(undefined, false, true, true) === 0 && trida(undefined, false, false, true) > 0
);
// ——— dvůr ———
const E = makeEstate(777, { biome: 'sever', first: true, ruin: 0.29 } as any),
  pas = { name: 'x', cls: 'hornik', zena: false, tvar: {}, rod: 'sever', str: [], a: { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 } } as any,
  city: any = {
    id: 'vorkuta',
    seed: 777,
    danger: 1,
    biome: 'sever',
    kraj: 'zsibir',
    base: E.home,
    own: [],
    houses: {},
    doors: {},
    boxes: {},
    dead: {},
    seen: '',
    stations: {},
    puts: {},
    crew: [],
    day: 1,
    trail: [],
    tips: [],
    news: [],
    raid: 0,
    met: {}
  };
newSave(pas, 777, 'vorkuta', city);
S.vyz = VYZKUM.map(u => u.id);
S.store.length = 0;
const Y = new Yard(city, E),
  env = { vitr: 0, T: -5, led: false, snih: true, obd: 2 } as any;
Y.env = env;
/** Postaví stroj tam, kde je první volné místo vedle ostatních, ať mají společný proud. */
const [hx, hz] = (() => {
    for (let r = 0; r < 60; r++)
      for (let a = 0; a < 40; a++) {
        const x = Math.round((E as any).home?.x ?? 40 + Math.cos(a) * r) + Math.round(Math.cos(a / 6.4) * r),
          z = Math.round((E as any).home?.z ?? 40 + Math.sin(a) * r) + Math.round(Math.sin(a / 6.4) * r);
        if (!Y.why('sklad' as any, x, z, 0)) return [x, z];
      }
    return [40, 40];
  })(),
  P = (k: any) => {
    for (let r = 0; r < 30; r++)
      for (let a = 0; a < 48; a++) {
        const x = hx + Math.round(Math.cos(a / 7.64) * r),
          z = hz + Math.round(Math.sin(a / 7.64) * r);
        if (!Y.why(k, x, z, 0)) return Y.put(k, x, z, 0)!;
      }
    throw new Error('není místo: ' + k);
  },
  jed = (s: number) => {
    for (let i = 0; i < s * 10; i++) Y.step(0.1);
  },
  st = (m: any) => Y.rt.get(m)!;
Y.y.m = Y.y.m.filter(m => !['rypadlo', 'koksovna', 'kotel', 'dilna'].includes(m.k));
Y.index();
const kotel = P('kotel'),
  velin = P('velin'),
  a = P('dilna'),
  delo = P('reflektor');
P('sloup');
Y.index();
add(S.store, mk('uhli', 400));
const topi = () => (kotel.in = { uhli: 20 });
topi();
jed(2);
T('velín má proud', Y.velin, [st(velin), Y.nets.length]);
T('společná síť', st(a).net >= 0 && st(a).net === st(kotel).net, [st(a), st(kotel)]);
// signál řídí stroj
Y.y.sig = [{ p: [{ k: 'z', i: 'uhli', o: 1, n: 100 }], h: 1 }];
let ozvalo = 0;
Y.hlasSig = () => ozvalo++;
a.kdy = { p: [{ k: 's', s: 0 }] };
jed(1);
T('signál svítí', Y.svit === 1, Y.svit);
T('ohlásil se jednou', ozvalo === 1, ozvalo);
T('svítí: stroj jede', !st(a).vyp && st(a).st !== 'vypnuto', st(a));
S.store.length = 0;
add(S.store, mk('uhli', 20));
jed(1);
T('zhasl: stroj stojí', !!st(a).vyp && st(a).st === 'vypnuto' && Y.svit === 0, [st(a), Y.svit]);
const potreba = () => Y.nets[st(kotel).net].need;
const bez = potreba();
a.kdy = undefined;
a.in = { ocel: 40, srot: 40, soucastky: 40 };
topi();
jed(1);
T('vypnutý stroj nebere proud', st(a).st !== 'jede' || potreba() > bez, [bez, potreba(), st(a)]);
// bez velínu signál nesvítí
Y.y.sig = [{ p: [{ k: 'n', ne: 1 }] }, { p: [{ k: 'n' }] }];
jed(1);
T('ve dne nebo v noci svítí právě jeden', Y.svit === 1 || Y.svit === 2, Y.svit);
velin.hp = 0;
jed(1);
T('rozbitý velín nesvítí', Y.svit === 0 && !Y.velin, Y.svit);
velin.hp = 100;
// přednost proudu
a.pt = -1;
topi();
jed(1);
T('v klidu jde obrana běžně', Y.trida(delo) === 1 && Y.trida(a) === 2, [Y.trida(delo), Y.trida(a)]);
env.najezd = true;
jed(0.2);
T('při nájezdu napřed obrana', Y.trida(delo) === 0 && Y.trida(a) === 2);
Y.y.obr = 0;
jed(0.2);
T('jde to vypnout', Y.trida(delo) === 1);
env.najezd = false;
const N = Y.nets[st(kotel).net];
T('kdo je první, má aspoň tolik co ostatní', N.s[0] >= N.s[1] && N.s[1] >= N.s[2], N.s);
// nechat si doma
S.store.length = 0;
add(S.store, mk('uhli', 180));
city.min = { uhli: 50 };
S.cities.vorkuta = city;
const vse = has(S.store, 'uhli');
T('co si nechávám, neodvezou', kPrevozu('vorkuta', 'uhli') < vse && kPrevozu('vorkuta', 'uhli') > 0, [vse, kPrevozu('vorkuta', 'uhli')]);
T('co si nechávám, neprodám', naProdej('sklad', 'uhli') === Math.floor(kPrevozu('vorkuta', 'uhli')), naProdej('sklad', 'uhli'));
city.min = { uhli: 500 };
T('pod hranicí nejde nic', kPrevozu('vorkuta', 'uhli') === 0 && naProdej('sklad', 'uhli') === 0);
console.log(ok, 'OK,', bad, 'chyb');
process.exit(bad ? 1 : 0);

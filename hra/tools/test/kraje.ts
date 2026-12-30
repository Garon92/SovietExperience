// Zkouška krajů: každý má svou věc jen pro sebe, doma se z ní něco změní, bez ní se dá žít a kdo v kraji začíná, rozjede první den jeho stroj.
import '../../src/game/mesto';
import { S, setS, newSave, has, add, mk } from '../../src/core/state';
import { ITEMS, LOOT, THEME } from '../../src/data/items';
import { MISTNI } from '../../src/game/nalezy';
import { KRAJ, KRAJE } from '../../src/data/kraje';
import { MESTO } from '../../src/data/cities';
import { DILA, JEN_Z, KRAJOVA, KRAJOVE } from '../../src/data/krajove';
import { LOZISKA, PRESTAVBY, STAVBY, UZEL, type Stavba } from '../../src/data/vyroba';
import { PLANY, RECEPTY } from '../../src/data/kraft';
import { UPRAVY } from '../../src/data/dilna';
import { STAVBY5 } from '../../src/data/moc';
import { START } from '../../src/data/raketa';
import { ZBOZI } from '../../src/data/zbozi';
import { AUT } from '../../src/data/auta';
import { postav } from '../../src/game/svet';
import { Yard } from '../../src/game/yard';
import { mistoSkladu } from '../../src/game/tovarna';
import { ukolVraku, zacatekKraje, dilaTu, neznamy, zalozDilo } from '../../src/game/krajove';
import { nasobek } from '../../src/game/obchod';
import { denneJen, jenTu, odeberJen, zasobaJen } from '../../src/game/jentady';
import { dalsiPlan, jmenoPlanu } from '../../src/game/dilna';
let bad = 0,
  ok = 0;
const T = (n: string, v: boolean, x: any = '') => {
  if (v) ok++;
  else {
    bad++;
    console.log('✗', n, typeof x === 'string' ? x : JSON.stringify(x));
  }
};
const svazKraje = KRAJE.filter(k => k.id !== 'moskva');
// ——— 1. věc má jen svůj kraj ———
T(
  'každý kraj má svou věc',
  svazKraje.every(k => KRAJOVA[k.id]),
  svazKraje.filter(k => !KRAJOVA[k.id]).map(k => k.id)
);
T('každá věc je jiná', new Set(KRAJOVE.map(k => k.vec)).size === KRAJOVE.length);
for (const k of KRAJOVE) {
  const i = k.vec,
    d = ITEMS[i];
  T(`${i}: věc existuje a patří kraji`, !!d && d.jen === k.kraj && JEN_Z[i] === k.kraj);
  T(`${i}: není v rozvozu po celém Svazu`, !d.zb && !ZBOZI.some(z => z.i === i));
  T(
    `${i}: v domech jen doma`,
    Object.entries(MISTNI).every(([kr, L]) => L.includes(i) === (kr === k.kraj))
  );
  T(
    `${i}: není v kořisti odjinud`,
    !Object.values(LOOT).some(L => L.some(q => q[0] === i)) && !Object.values(THEME).some(q => q.add.some((a: any) => a[0] === i))
  );
  // vyrobit nebo vykopat jde jen v tom kraji
  for (const [s, D] of Object.entries(STAVBY))
    for (const r of D!.recs || []) {
      if (r.out !== i) continue;
      const kde = r.kr || (r.h ? Object.keys(LOZISKA).filter(q => LOZISKA[q].includes(r.h as any)) : []);
      T(`${i}: ${s} ji dá jen tam`, kde.length === 1 && kde[0] === k.kraj, kde);
    }
  T(`${i}: v ruce ji nevyrobíš`, !RECEPTY.some(r => r.out === i));
}
// ——— 2. k čemu je: všechno, co ji chce ———
const chce = (i: string) => {
  const o: string[] = [];
  for (const [s, D] of Object.entries(STAVBY)) {
    if (D!.cost.some(q => q[0] === i)) o.push('stavba ' + s);
    for (const r of D!.recs || []) if (r.in.some(q => q[0] === i) || r.z?.some(q => q[0] === i)) o.push(`${s} → ${r.out || 'chod'}`);
  }
  for (const p of PRESTAVBY) if (p.i === i) o.push('přestavba ' + p.id);
  for (const r of RECEPTY) if (r.need.some(q => q[0] === i)) o.push('ruční ' + r.id);
  for (const u of UPRAVY) if (u.need.some(q => q[0] === i)) o.push('úprava ' + u.id);
  for (const s of STAVBY5) if (s.f.some(f => f[1].some(q => q[0] === i))) o.push('velká stavba ' + s.id);
  for (const d of DILA) if ([...d.kos, ...d.dil].some(q => q[0] === i)) o.push('dílo ' + d.t);
  if (START.some(q => q[0] === i)) o.push('start');
  return o;
};
for (const k of KRAJOVE) {
  const L = chce(k.vec),
    u = UZEL[k.uzel];
  T(`${k.kraj}: aspoň dvě použití`, L.length >= 2, L);
  T(`${k.kraj}: otevírá větev`, !!u && u.v.startsWith('svaz'), k.uzel);
  T(
    `${k.kraj}: stroje existují`,
    k.stroje.every(s => STAVBY[s]),
    k.stroje
  );
  T(`${k.kraj}: na dvoře je to vidět`, k.stroje.length > 0 && k.doma.length > 8 && k.doma.length < 90, k.doma);
  // ——— 3. náhrada ———
  const [n, t] = k.nahrada,
    N = ITEMS[n];
  T(`${k.kraj}: náhrada je odjinud než z kraje`, !!N && !N.jen && t.length > 5, n);
  // co kraj nese, na tom nesmí stát přežití: kamna, kotel, chleba ani voda ho nechtějí
  for (const s of ['kotel', 'tavic', 'pekarna', 'sklenik', 'pec', 'rypadlo', 'sklad', 'kulomet', 'plot'] as Stavba[]) {
    T(`${s} se postaví bez krajové věci`, !STAVBY[s]!.cost.some(q => ITEMS[q[0]].jen));
    const R = (STAVBY[s]!.recs || []).filter(r => !r.kr && !r.h);
    T(`${s} jede i bez krajové věci`, !R.length || R.some(r => !r.v && r.in.every(q => !ITEMS[q[0]].jen)), s);
  }
}
// ——— 4. nejlepší výrobky chtějí víc krajů a žádný nechce Moskvu ———
/** Bez kterých krajů věc nejde získat. Prázdné = sežene se kdekoliv. */
const memo = new Map<string, Set<string>>();
const kraju = (i: string, cesta: string[] = []): Set<string> => {
  if (memo.has(i)) return memo.get(i)!;
  const d = ITEMS[i];
  if (d.jen) return new Set([d.jen]);
  // co leží v domech, prodává se nebo se kope všude, na kraji nestojí
  const doma = Object.values(LOOT).some(L => L.some(q => q[0] === i)) || !!d.zb;
  let naj: Set<string> | null = doma ? new Set() : null;
  if (!naj && !cesta.includes(i))
    for (const D of Object.values(STAVBY))
      for (const r of D!.recs || []) {
        if (r.out !== i && r.b?.[0] !== i) continue;
        const o = new Set<string>();
        if (r.kr?.length === 1) o.add(r.kr[0]);
        const h = r.h && Object.keys(LOZISKA).filter(q => LOZISKA[q].includes(r.h as any));
        if (h && h.length === 1) o.add(h[0]);
        for (const [x] of r.in) for (const q of kraju(x, [...cesta, i])) o.add(q);
        if (!naj || o.size < naj.size) naj = o;
      }
  const v = naj || new Set<string>();
  if (!cesta.length) memo.set(i, v);
  return v;
};
const vsech = (L: string[]) => {
  const o = new Set<string>();
  for (const i of L) for (const q of kraju(i)) o.add(q);
  return o;
};
const NEJ: [string, string[]][] = [
  [
    'obrněný vlak',
    DILA.find(d => d.t === 'obrneny')!
      .kos.concat(DILA.find(d => d.t === 'obrneny')!.dil)
      .map(q => q[0])
  ],
  [
    'letadlo',
    DILA.find(d => d.t === 'an2')!
      .kos.concat(DILA.find(d => d.t === 'an2')!.dil)
      .map(q => q[0])
  ],
  ['raketa', [...START.map(q => q[0]), ...STAVBY5.find(s => s.id === 'kosmodrom')!.f.flatMap(f => f[1].map(q => q[0]))]],
  ['velký vysílač', STAVBY5.find(s => s.id === 'vysilac')!.f.flatMap(f => f[1].map(q => q[0]))]
];
for (const [cs, L] of NEJ) {
  const o = vsech(L);
  T(`${cs}: aspoň tři kraje`, o.size >= 3, [...o]);
}
for (const [cs, L] of [...NEJ, ...STAVBY5.map(s => [s.cs, s.f.flatMap(f => f[1].map(q => q[0]))] as [string, string[]])])
  T(`${cs}: nestojí na Moskvě`, !vsech(L).has('moskva'), [...vsech(L)]);
T('letadlo nikdo neprodává', AUT.an2.od > 6);
// ——— 5. začátky ———
const pas: any = { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'jih', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } };
const mesto = (id: string, seed: number, prvni: boolean): any => {
  const c: any = {
    ...{ id, seed, danger: 1, biome: KRAJ[MESTO[id].kraj].biome, gen: 2, kraj: MESTO[id].kraj, vel: 2, base: { b: -1, sec: 0, floor: 0, flat: 1 } },
    ...{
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
    }
  };
  if (prvni) {
    const h = (c.base = postav(c, true).home);
    c.own.push(`${h.b}/${h.sec}/${h.floor}/${h.flat}`);
  }
  return c;
};
const G: any = {
  ui: { hud() {}, toast() {}, banner() {}, float() {} },
  xp() {},
  pass() {},
  isHome: () => true,
  poSmrti: () => false,
  save() {},
  mode: 'volno'
};
/** Co jde vyrobit v ruce z věcí, které se najdou po domech. */
const seDoma = (i: string): boolean =>
  Object.values(LOOT).some(L => L.some(q => q[0] === i)) ||
  RECEPTY.some(r => r.out === i && r.lvl === 1 && !r.plan && r.need.every(q => q[0] !== i && seDoma(q[0])));
let vraku = 0,
  zkousek = 0;
const SEM = [3, 41, 777];
for (const k of KRAJOVE) {
  const id = KRAJ[k.kraj].start;
  for (const seed of SEM) {
    zkousek++;
    setS({ cities: {}, city: id, seed, zna: [], stats: {}, moc: undefined, store: [], inv: [] } as any);
    const c = mesto(id, seed, true);
    setS(newSave(pas, seed, id, c));
    G.c = c;
    const E = postav(c),
      Y = new Yard(c, E);
    Y.starter();
    zacatekKraje(c);
    const v = Y.y.m.find(m => m.kv),
      jm = `začátek ${k.kraj}/${seed}`;
    if (v) vraku++;
    T(
      `${jm}: na dvoře stojí jeho stroj`,
      !!v && v.k === k.vrak,
      Y.y.m.map(m => m.k)
    );
    if (v) {
      const r = Y.rec(v),
        jeho = (Y.recs(v) || []).some(r => r.out === k.vec || r.in.some(q => q[0] === k.vec));
      T(`${jm}: vrak je nastavený na místní věc`, !jeho || !r || r.out === k.vec || r.in.some(q => q[0] === k.vec), r?.out);
      // co má vedlejší produkt, k tomu jde přistavit sklad
      if ((STAVBY[v.k as Stavba]?.recs || []).some(r => r.b)) T(`${jm}: vedle něj se vejde sklad`, !!mistoSkladu({ yard: Y } as any, v), v.k);
    }
    T(`${jm}: má jeho věc`, has(S.store, k.vec) > 0 || k.vec === 'bauxit' || k.start.some(q => q[0] === k.vec));
    const lis = ukolVraku({ c, yard: Y, chybiNa: () => [] } as any)[0]?.[1];
    T(`${jm}: lístek vlevo nahoře na něj ukáže`, !!lis && !lis.mimo && lis.have() === 0);
    T(`${jm}: umí to`, S.vyz.includes(k.uzel) && !neznamy(k.vrak) && S.krj?.[k.kraj] != null);
    if (seed !== SEM[0]) continue;
    // cizí stroje v nabídce nestraší
    const cizi = KRAJOVE.filter(q => q.kraj !== k.kraj && STAVBY[q.vrak]!.v === q.uzel);
    T(
      `${jm}: cizí stroje ještě nezná`,
      cizi.every(q => neznamy(q.vrak))
    );
    // vrak se spraví z toho, co je v zásobách, nebo co se najde po domech
    for (const [i] of k.dil) T(`${jm}: díl ${i} se sežene`, has(S.store, i) > 0 || seDoma(i), i);
    if (k.auto) T(`${jm}: před domem stojí vrak`, !!S.auta?.some(a => a.t === k.auto && a.vrak));
    // a pak opravdu jede: s díly, prací a proudem
    if (v) {
      v.hp = Y.hpMax(v);
      delete v.kv;
      const D = STAVBY[v.k as Stavba]!,
        R = Y.recs(v)[v.rec] || Y.recs(v)[0];
      T(`${jm}: stroj má co dělat`, !D.recs || !!R, v.k);
    }
  }
  // ——— 6. pult „jen tady“ ———
  setS({ cities: {}, city: id, seed: 5, zna: [], stats: {}, moc: undefined, store: [], inv: [] } as any);
  const c = mesto(id, 5, false);
  setS(newSave(pas, 5, id, c));
  S.t = 1440 * 20;
  T(`${k.kraj}: prodává se doma`, jenTu(c) === k.vec && zasobaJen(id) >= 1);
  T(`${k.kraj}: jinde se vykoupí dráž`, nasobek(k.vec, id) < nasobek(k.vec, KRAJE.find(q => q.id !== k.kraj && q.id !== 'moskva')!.start));
  const n = zasobaJen(id);
  odeberJen(id, n);
  T(`${k.kraj}: vyprodá se`, zasobaJen(id) === 0, zasobaJen(id));
  S.t += 1440 * 40;
  T(`${k.kraj}: a zase přibude`, zasobaJen(id) >= 1 && zasobaJen(id) <= Math.max(1, Math.ceil(denneJen(c) * 5)), [n, zasobaJen(id)]);
}
T('vraky všech začátků', vraku === zkousek, `${vraku} z ${zkousek}`);
// ——— 7. dílo od podvozku ———
{
  const id = KRAJ.povolzi.start;
  setS({ cities: {}, city: id, seed: 9, zna: [], stats: {}, moc: undefined, store: [], inv: [] } as any);
  const c = mesto(id, 9, true);
  setS(newSave(pas, 9, id, c));
  G.c = c;
  T('bez výzkumu se nic nestaví', dilaTu(c).length === 0);
  S.vyz.push('k_povolzi', 'k_ural', 'k_ukraj');
  const L = dilaTu(c);
  T(
    'po výzkumu jde stavět',
    L.length >= 2,
    L.map(q => q.t)
  );
  const z = L.find(q => q.t === 'zil')!;
  T('bez dílů to nejde', zalozDilo(G, z) !== 'ok');
  for (const [i, n] of z.kos) add(S.store, mk(i, n));
  const pred = z.kos.map(([i]) => has(S.store, i));
  T('kostra se založí', zalozDilo(G, z) === 'ok' && !!S.auta?.some(a => a.t === 'zil' && a.vrak && a.dil?.length === z.dil.length));
  T(
    'díly se spotřebují',
    z.kos.every(([i, n], j) => has(S.store, i) === pred[j] - n)
  );
}
{
  // plány: každý jde dostat a má jméno, i když se recept jmenuje jinak než věc
  setS({ cities: {}, plany: [], stats: {}, store: [], inv: [] } as any);
  for (let i = 0; i < PLANY.length; i++) {
    const p = dalsiPlan();
    T('plán po plánu', !!p && !S.plany.includes(p), i);
    if (!p) break;
    T(
      'plán má jméno ' + p,
      Object.values(ITEMS).some(x => x.cs === jmenoPlanu(p)),
      jmenoPlanu(p)
    );
    S.plany.push(p);
  }
  T('víc plánů není', dalsiPlan() === undefined);
}
if (bad) {
  console.error(`kraje: ${bad} chyb, ${ok} v pořádku`);
  process.exit(1);
}
console.log(`kraje v pořádku: ${ok} kontrol, ${KRAJOVE.length} krajů, ${zkousek} začátků`);

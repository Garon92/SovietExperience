// Zkouška výroby: každý recept se musí vyplatit, výzkum musí jít zaplatit tím, co už hráč umí, a stroje musí běžet.
import { ITEMS } from '../../src/data/items';
import {
  STAVBY,
  VYZKUM,
  UZEL,
  PORADI,
  DO_HALY,
  STUPNE,
  TEZKE,
  Stavba,
  BARVY,
  VETVE,
  JE_PAS,
  LOZISKA,
  STUPEN_PASU,
  V,
  GAP,
  KONTEJNER,
  PASY
} from '../../src/data/vyroba';
import { KRAJOVE } from '../../src/data/krajove';
import { davek, cil, zarad, zacni, vyndej, cesta, maVyz, stupenN } from '../../src/game/vyzkum';
import { STROJE } from '../../src/world/stroje';
import { makeEstate } from '../../src/world/estate';
import { Yard, DIR } from '../../src/game/yard';
import { newSave, S, has, add, mk, dayN } from '../../src/core/state';
let bad = 0,
  ok = 0;
const T = (n: string, v: boolean, x: any = '') => {
  if (v) ok++;
  else {
    bad++;
    console.log('✗', n, typeof x === 'string' ? x : JSON.stringify(x));
  }
};
const val = (i: string) => ITEMS[i].val * (ITEMS[i].stack || 1),
  sum = (L: [string, number][]) => L.reduce((a, [i, n]) => a + val(i) * n, 0),
  rady: string[] = [];
for (const [k, d] of Object.entries(STAVBY)) {
  if (!JE_PAS(k) && k !== 'podchod' && k !== 'potrubi') T('rozměry ' + k, !!STROJE[k as keyof typeof STROJE]);
  T('v nabídce ' + k, PORADI.includes(k as Stavba));
  if (d!.v) T('výzkum ' + k, !!UZEL[d!.v]?.d.includes(k as Stavba), d!.v);
  for (const [i] of d!.cost) T('věc ' + i, !!ITEMS[i], k);
  for (const r of d!.recs || []) {
    for (const [i] of r.in) T('surovina ' + i, !!ITEMS[i], k);
    if (!r.out) continue;
    T('výrobek ' + r.out, !!ITEMS[r.out], k);
    if (r.b) T('vedlejší produkt ' + r.b[0], !!ITEMS[r.b[0]], k);
    const a = sum(r.in),
      b = val(r.out) * r.n + (r.b ? sum([r.b]) : 0),
      m = a ? b / a : 0;
    rady.push(
      `${k.padEnd(12)}${(r.in.map(q => q[1] + '×' + q[0]).join(' + ') || '—').padEnd(44)} → ${(r.n + '×' + r.out).padEnd(14)} ${a ? '×' + m.toFixed(2) : '     '}  ${((b - a) / r.t).toFixed(2)} ₽/s`
    );
    if (a) T(`vyplatí se ${k} → ${r.out}`, m >= 1.28, m.toFixed(2));
    T(`rychlost ${k} → ${r.out}`, (b - a) / r.t >= 0.5, ((b - a) / r.t).toFixed(2));
  }
}
if (process.argv.includes('-v')) console.log(rady.join('\n'));
// ——— výzkum: strom bez smyček a s dosažitelnou cenou ———
// co jde sehnat jinak než výrobou: z trhu, z domů nebo z rozebraných krámů. Krajové věci přivezeš z cest
const DOVOZ = new Set(['ropa', 'guma', 'bavlna', 'drevo', 'latka', 'sul', 'obili', 'maso', 'ryba', ...KRAJOVE.map(k => k.vec)]),
  hotovo = new Set<string>(),
  umi = () => {
    // co jde opravdu složit: ne jen že stroj existuje, ale že má z čeho
    const o = new Set<string>(DOVOZ);
    for (let n = -1; n !== o.size;) {
      n = o.size;
      for (const d of Object.values(STAVBY)) {
        if (d!.v && !hotovo.has(d!.v)) continue;
        for (const r of d!.recs || [])
          if (r.out && (!r.v || hotovo.has(r.v)) && (!TEZKE.includes(r.out) || hotovo.has('tezke')) && r.in.every(q => o.has(q[0]))) {
            o.add(r.out);
            if (r.b) o.add(r.b[0]);
          }
      }
    }
    return o;
  };
let kolo = 0;
for (let g = 0; g < 40; g++) {
  const w = umi(),
    L = VYZKUM.filter(u => !hotovo.has(u.id) && u.po.every(p => hotovo.has(p)));
  if (!L.length) break;
  const jde = L.filter(u => [...u.b].every(b => b === 'h' || w.has(BARVY[b])));
  if (!jde.length) {
    T(
      'výzkum uvázl',
      false,
      L.map(u => u.id + ':' + [...u.b].filter(b => !w.has(BARVY[b])).join(''))
    );
    break;
  }
  for (const u of jde) {
    for (const b of u.b) T('barva ve výzkumu ' + b, !!ITEMS[BARVY[b]], u.id);
    for (const p of u.po) {
      T('předek ' + u.id, !!UZEL[p], p);
      T('sloupce ' + u.id, UZEL[p].v !== u.v || UZEL[p].x < u.x, p);
    }
    for (const k of u.d) {
      T('odemyká existující ' + u.id, !!STAVBY[k], k);
      T('stroj patří k uzlu ' + u.id, STAVBY[k]?.v === u.id, k);
    }
    hotovo.add(u.id);
  }
  kolo++;
}
T(
  'celý strom jde projít',
  hotovo.size === VYZKUM.length,
  VYZKUM.filter(u => !hotovo.has(u.id)).map(u => u.id)
);
{
  // každý stroj a recept jde postavit z toho, co se dá vyrobit
  const w = umi();
  for (const [k, d] of Object.entries(STAVBY)) for (const [i] of d!.cost) T(`cena ${k}: ${i} jde sehnat`, w.has(i), i);
  for (const [k, d] of Object.entries(STAVBY)) if (d!.v) T('uzel stroje ' + k, !!UZEL[d!.v]);
  for (const [k, d] of Object.entries(STAVBY)) for (const r of d!.recs || []) if (r.v) T('uzel receptu ' + k, !!UZEL[r.v], r.v);
  for (const [k, L] of Object.entries(LOZISKA))
    T('ložiska ' + k, L.length === 3 && L.every(x => !!STROJE[x] && STAVBY.rypadlo!.recs!.some(r => r.h === x)), L);
}
for (const [v] of VETVE) {
  const L = VYZKUM.filter(u => u.v === v).map(u => u.x);
  T('mřížka ' + v, L.length > 0 && new Set(L).size === L.length && Math.max(...L) < 8, L);
}
{
  const cena = (u: (typeof VYZKUM)[number]) => u.n * [...u.b].reduce((a, b) => a + val(BARVY[b]), 0),
    B: Record<string, number> = {};
  for (const u of VYZKUM) if (!u.nek) for (const b of u.b) B[b] = (B[b] || 0) + u.n;
  console.log(
    'výzkum celkem',
    Math.round(VYZKUM.reduce((a, u) => a + (u.nek ? 0 : cena(u)), 0)),
    '₽,',
    VYZKUM.length,
    'uzlů,',
    kolo,
    'kol, výkresů',
    JSON.stringify(B)
  );
}
// ——— běh ———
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
S.store.length = 0;
S.vyz = VYZKUM.map(u => u.id);
const Y = new Yard(city, E),
  cisto = () => {
    S.store.length = 0;
    Y.y.m = [];
    Y.y.b = [];
    Y.y.tr = [];
    Y.y.made = {};
    Y.index();
  },
  M = (k: any, x: number, z: number, o: any = {}) => Y.put(k, x, z, 0, o),
  line = (x: number, z: number, d: number, n: number) => {
    for (let i = 0; i < n; i++) Y.lay(x + DIR[d][0] * i, z + DIR[d][1] * i, d);
  };
void line;
// každý stroj: suroviny ze skladu přes výdej, výrobek do skladu, proud z agregátu
for (const [k, d] of Object.entries(STAVBY)) {
  if (!d!.recs || ['rypadlo', 'kotel', 'agregat', 'turbo', 'teplarna', 'pochoden', 'cajovna', 'rampa'].includes(k)) continue;
  Y.umim(d!.recs).forEach((r, i) => {
    cisto();
    Y.env = { vitr: 0.6, T: -5, led: false, snih: true, obd: 2 };
    const w = STROJE[k as keyof typeof STROJE].w,
      h = STROJE[k as keyof typeof STROJE].d;
    M(k, 40, 40, { rec: i });
    r.in.forEach(([q], j) => {
      add(S.store, mk(q, Math.max(60, Math.ceil((130 / r.t) * r.in[j][1]))));
      M('vydej', 40 + (j % w), j < w ? 39 : 40 + h, { f: q });
    });
    M('sklad', 40 + w, 40);
    M('sloup', 38, 41);
    M('agregat', 34, 41, { in: { ropa: 40 } });
    Y.index();
    Y.run(120);
    const n = Y.y.made['>' + r.out] || 0,
      ma = (120 / r.t) * r.n;
    T(`${k} → ${r.out} jede`, n >= ma * 0.6, `${n} z ${ma.toFixed(0)}`);
    // počítadlo v okně stroje musí sedět s tím, co opravdu vyrobil
    const st = Y.y.m.find(q => q.k === k)!;
    let slib = 0,
      pred = 0;
    // na měření musí být z čeho a kam: doplní se zásoby i proud, sklad se od výrobku uvolní
    S.store = S.store.filter(q => q.i !== r.out);
    for (const [q, kus] of r.in) add(S.store, mk(q, Math.max(60, Math.ceil((200 / r.t) * kus))));
    Y.y.m.find(q => q.k === 'agregat')!.in = { ropa: 40 };
    Y.run(30);
    S.store = S.store.filter(q => q.i !== r.out);
    pred = Y.y.made[r.out] || 0;
    for (let s = 0; s < 60; s++) {
      Y.run(1);
      slib += (Y.naplno(st) * Y.rt.get(st)!.use) / 60;
    }
    const opravdu = (Y.y.made[r.out] || 0) - pred;
    T(
      `${k} → ${r.out}: počítadlo sedí`,
      Math.abs(slib - opravdu) <= Math.max(1.2 * Math.max(1, r.n), opravdu * 0.12),
      `ukazuje ${slib.toFixed(1)}, vyrobil ${opravdu}`
    );
  });
}
// klidný stav: stroj, který čeká mezi várkami, nesmí na dvoře blikat
{
  const zmen = (davka: number, kazdych: number) => {
    cisto();
    const p = M('pec', 40, 40);
    M('sklad', 42, 40);
    Y.index();
    let n = 0,
      surove = 0,
      byl = '',
      bylS = '';
    for (let s = 0; s < 2400; s++) {
      if (s % (kazdych * 10) === 0) for (const [i, k] of Y.rec(p)!.in) p.in[i] = Math.min(8, (p.in[i] || 0) + k * davka);
      Y.step(0.1);
      const r = Y.rt.get(p)!,
        t = r.us + r.um + r.uv;
      if (s > 600 && t !== byl) n++;
      if (s > 600 && r.st !== bylS) surove++;
      byl = t;
      bylS = r.st;
    }
    return { n, surove, r: Y.rt.get(p)! };
  };
  const a = zmen(1, Math.ceil(Y.def('pec').recs![0].t * 2)),
    b = zmen(1, Math.ceil(Y.def('pec').recs![0].t * 1.05) + 1);
  T('poloviční přísun: ukázaný stav neposkakuje', a.n <= 2 && a.surove > 10, `ukázaný ${a.n}×, skutečný ${a.surove}×`);
  T('poloviční přísun: řekne, na co čeká', a.r.uv && a.r.us === 'ceka' && !!a.r.um, [a.r.us, a.r.um, a.r.uv, a.r.use]);
  T('skoro plný přísun neposkakuje', b.n <= 3, `ukázaný ${b.n}×, skutečný ${b.surove}×`);
  // dojde surovina: do půl minuty je to vidět naplno
  a.r.sto = 0;
  Y.run(40);
  T('došla surovina: je vidět, že stojí', Y.rt.get(Y.y.m[0])!.us === 'ceka' && !Y.rt.get(Y.y.m[0])!.uv, Y.rt.get(Y.y.m[0])!.us);
}
// zdroje a slabiny
const kw = (k: string, env: any, o: any = {}) => {
  cisto();
  const m = M(k, 40, 40, o);
  Object.assign(Y.env, { vitr: 0.6, T: -5, led: false, snih: true, obd: 2 }, env);
  S.vyz = S.vyz.filter(v => v !== 'izolace');
  return Y.vykon(m);
};
T('větrník v bezvětří', kw('vetrnik', { vitr: 0.05 }) === 0);
T('větrník ve vichru', kw('vetrnik', { vitr: 1 }) >= 30, kw('vetrnik', { vitr: 1 }));
T('kolo pod ledem', kw('vodni', { led: true }) === 0 && kw('vodni', {}) > 30);
T('agregát v mrazu', kw('agregat', { T: -40 }, { in: { ropa: 5 } }) < kw('agregat', {}, { in: { ropa: 5 } }));
// akumulátor překlene výpadek
cisto();
Y.env = { vitr: 1, T: -5, led: false, snih: true, obd: 2 };
M('vetrnik', 40, 40);
const ak = M('akumulator', 43, 40);
M('sloup', 43, 42);
M('rypadlo', 45, 40);
Y.index();
Y.run(60);
T('akumulátor se nabil', (ak.e || 0) > 300, ak.e);
// stupeň zrychlí
const tempo = (lv: number) => {
  cisto();
  M('pec', 40, 40, { lv, in: { srot: 12, uhli: 9 } });
  M('sklad', 42, 40);
  Y.index();
  Y.run(12);
  return Y.y.made.ocel || 0;
};
T('vylepšení zrychlí', tempo(2) > tempo(0), [tempo(0), tempo(2)]);
T('stupně', STUPNE.length === 3);
// hala
cisto();
city.haly = { [E.home.b + '/' + E.home.sec]: { k: 'dilna', rec: 0, n: 3, p: 0, mistr: 'x' } };
city.crew = [{ id: 'x', lvl: 2 }];
// tři patra chtějí šest lidí: kdo je nemá, tomu hala jede pomaleji
city.lidi = 40;
const en = E.entries.find(e => e.b === E.home.b && e.sec === E.home.sec)!;
add(S.store, mk('ocel', 40));
M('sloup', en.out[0] + 3, en.out[1] + 3);
M('agregat', en.out[0] + 6, en.out[1] + 3, { in: { ropa: 40 } });
Y.index();
Y.run(60);
T('hala vyrábí', (Y.y.made['>soucastky'] || 0) >= 40, Y.y.made);
T('hala bere ze skladu', has(S.store, 'ocel') < 25, has(S.store, 'ocel'));
T(
  'haly mají recepty',
  DO_HALY.every(k => STAVBY[k]!.recs!.some(r => r.out))
);
delete city.haly;
// porucha a údržba
cisto();
const pe = M('pec', 40, 40, { po: 'ucpane', in: { srot: 12, uhli: 9 } });
M('opravna', 44, 40);
add(S.store, mk('soucastky', 5));
Y.index();
Y.run(5);
T('porucha stojí', Y.rt.get(pe)!.st === 'porucha');
Y.run(40);
T('údržba bez proudu čeká', !!pe.po);
M('sloup', 46, 42);
M('agregat', 48, 40, { in: { ropa: 40 } });
Y.index();
Y.run(60);
T('údržba opravila', !pe.po);
// šest akumulátorů nesmí nabrat víc, než kolik kotel dá, a cizí palivo nehřeje
cisto();
const ko = M('kotel', 40, 40, { rec: 1, in: { uhli: 1 } });
M('sloup', 42, 41);
Y.index();
T('kotel nehřeje jiným palivem', Y.vykon(ko) === 0, Y.vykon(ko));
ko.in = { drevo: 30 };
const sest = [0, 1, 2, 3, 4, 5].map(i => M('akumulator', 44 + (i % 3) * 2, 40 + Math.floor(i / 3) * 3));
Y.index();
Y.run(30);
const nabito = sest.reduce((a, m) => a + (m.e || 0), 0);
T('akumulátory nabíjí jen skutečný přebytek', nabito > 200 && nabito <= 60 * 30 * 1.05, nabito);
// zbourání uprostřed várky vrátí suroviny
cisto();
const p2 = M('pec', 40, 40, { in: { srot: 12, uhli: 9 } });
Y.index();
Y.run(1);
const pred = has(S.store, 'srot'),
  bylo = p2.in.srot || 0,
  vsaz = p2.p > 0 ? Y.rec(p2)!.in.find(q => q[0] === 'srot')![1] : 0;
Y.take(40, 40);
T('zbourání vrátí i rozdělanou várku', vsaz > 0 && has(S.store, 'srot') - pred >= bylo + vsaz, [bylo, vsaz, has(S.store, 'srot') - pred]);
// zkušenost jen za rekord
T('rekord jen jednou', Y.rekord('zkouska', 1) && !Y.rekord('zkouska', 1) && Y.rekord('zkouska', 2));
// ——— továrna 2 ———
/** Milisekundy práce procesoru, ne hodin: na zatíženém počítači by jinak propadla i rychlá továrna. */
const cas = (f: () => void) => {
  const t = process.cpuUsage().user;
  f();
  return (process.cpuUsage().user - t) / 1000;
};
// rychlost pásů: kolik uveze za minutu
const uveze = (l: 0 | 1 | 2) => {
  cisto();
  M('sklad', 60, 40);
  for (let x = 40; x < 60; x++) Y.lay(x, 40, 1, false, l);
  let n = 0;
  const b0 = Y.belt(40, 40)!;
  for (let t = 0; t < 2400; t++) {
    const p = b0.its[b0.its.length - 1];
    if (!p || p[1] >= GAP) b0.its.push(['srot', 0, 1]);
    Y.step(0.025);
    if (t === 799) n = -(Y.y.made['>srot'] || 0);
    S.store.length = 0;
  }
  return n + (Y.y.made['>srot'] || 0);
};
{
  const q = [uveze(0), uveze(1), uveze(2)],
    ma = PASY.map(k => (V * k * 40) / GAP);
  T('obyčejný pás', q[0] > ma[0] * 0.75, [q, ma]);
  T('rychlý pás uveze skoro dvakrát tolik', q[1] > q[0] * 1.6, q);
  T('expresní pás uveze víc než dvakrát tolik', q[2] > q[0] * 2, q);
  T('stupně pásů', Object.keys(STUPEN_PASU).length === PASY.length);
}
// podchod: projede pod strojem i pod pásem
{
  cisto();
  M('vydej', 39, 40, { f: 'ocel' });
  add(S.store, mk('ocel', 30));
  for (let x = 40; x < 43; x++) Y.lay(x, 40, 1);
  Y.lay(43, 40, 1, false, 0, 1);
  M('pec', 45, 39);
  Y.lay(48, 40, 1, false, 0, 2);
  Y.lay(47, 38, 2);
  Y.lay(47, 39, 2);
  Y.lay(47, 40, 2);
  Y.lay(47, 41, 2);
  for (let x = 49; x < 52; x++) Y.lay(x, 40, 1);
  M('sklad', 52, 40);
  Y.index();
  T('podchod našel protějšek', Y.spojeny(Y.belt(43, 40)!) && Y.spojeny(Y.belt(48, 40)!));
  Y.run(60);
  T('podchodem projede všechno', (Y.y.made['>ocel'] || 0) >= 25, Y.y.made);
  Y.y.m = Y.y.m.filter(m => m.k !== 'pec');
  Y.index();
  Y.lay(45, 40, 1, false, 0, 1);
  T('bližší vjezd přeruší spojení', !Y.spojeny(Y.belt(43, 40)!));
  // příliš daleko
  cisto();
  Y.lay(40, 40, 1, false, 0, 1);
  Y.lay(48, 40, 1, false, 0, 2);
  T('podchod má omezenou délku', !Y.spojeny(Y.belt(40, 40)!));
  Y.lay(47, 40, 1, false, 0, 2);
  T('sedm dlaždic ještě jde', Y.spojeny(Y.belt(40, 40)!));
  // do výjezdu zezadu se nedá najet
  Y.lay(46, 40, 1);
  T('výjezd má záda zavřená', Y.nx.get(Y.belt(46, 40)!) === null);
}
// třídění: výhybka pošle měď doprava, zbytek rovně
{
  cisto();
  const v = M('vyhybka', 50, 40);
  for (let x = 40; x < 50; x++) Y.lay(x, 40, 1);
  for (let x = 51; x < 55; x++) Y.lay(x, 40, 1);
  M('sklad', 55, 40);
  for (let z = 41; z < 45; z++) Y.lay(50, z, 2);
  const kr = M('kreslirna', 50, 45);
  v.vf = { 2: 'soucastky' };
  Y.index();
  for (let t = 0, n = 0; t < 400; t++) {
    const b = Y.belt(40, 40)!,
      p = b.its[b.its.length - 1];
    if (!p || p[1] >= GAP) b.its.push([n++ % 2 ? 'soucastky' : 'cu', 0, 1]);
    Y.step(0.1);
  }
  const dolu = [41, 42, 43, 44].flatMap(z => Y.belt(50, z)!.its.map(i => i[0]));
  T('filtr pustí dolů jen součástky', (kr.in.soucastky || 0) > 0 && dolu.every(i => i === 'soucastky'), [kr.in, dolu]);
  T('součástky nejdou jinam', !Y.y.made['>soucastky'] && (Y.y.made['>cu'] || 0) > 0, Y.y.made);
  // přednost: dokud se vejde, jede jen jedním směrem
  cisto();
  const w = M('vyhybka', 50, 40);
  for (let x = 45; x < 50; x++) Y.lay(x, 40, 1);
  for (let x = 51; x < 55; x++) Y.lay(x, 40, 1);
  M('sklad', 55, 40);
  for (let z = 41; z < 45; z++) Y.lay(50, z, 2);
  M('pec', 50, 45);
  w.vp = 1;
  Y.index();
  M('vydej', 44, 40, { f: 'srot' });
  add(S.store, mk('srot', 40));
  Y.run(8);
  T('přednostní směr bere první', ![41, 42, 43, 44].some(z => Y.belt(50, z)!.its.length), Y.y.made);
}
// potrubí: vrt → potrubí pod pásem → rafinerie
{
  cisto();
  const vr = M('vrt', 40, 40);
  Y.vyber(
    vr,
    Y.recs(vr).findIndex(r => r.out === 'surova')
  );
  for (let x = 42; x < 50; x++) Y.trubka(x, 40);
  for (let z = 38; z < 44; z++) Y.lay(45, z, 2);
  const ra = M('rafinerie', 50, 40);
  Y.vyber(
    ra,
    Y.recs(ra).findIndex(r => r.out === 'bakelit' && r.in[0][0] === 'surova')
  );
  M('sklad', 53, 40);
  M('sloup', 50, 43);
  M('agregat', 54, 44, { in: { ropa: 40 } });
  Y.index();
  T('potrubí je jeden kus', Y.trub.length === 1 && Y.trub[0].c.length === 8, Y.trub.length);
  T(
    'potrubí vidí oba stroje',
    Y.trub[0].m.length === 2,
    Y.trub[0].m.map(m => m.k)
  );
  Y.run(90);
  T('ropa doteče a rafinerie jede', (Y.y.made['>bakelit'] || 0) > 8, Y.y.made);
  const q = Y.trub[0].q;
  Y.trubka(45, 41);
  T('přestavba potrubí nevylije obsah', Math.abs(Y.trub[0].q - q) <= 1, [q, Y.trub[0].q]);
  Y.trubkaPryc(44, 40);
  T('přerušené potrubí jsou dva kusy', Y.trub.length === 2, Y.trub.length);
}
// ——— stroje krajů ———
{
  const agr = (x: number, z: number) => {
      M('sloup', x, z);
      M('agregat', x + 2, z, { in: { ropa: 80 } });
    },
    rec = (m: any, i: string, z?: string) =>
      Y.vyber(
        m,
        Y.recs(m).findIndex(r => r.out === i && (!z || r.in[0][0] === z))
      );
  // koksovna: dehet nemá kam téct, tak se zastaví; s pochodní i se skladem jede dál
  const koks = (kam: '' | 'sklad' | 'pochoden') => {
    cisto();
    const m = M('koksovna', 40, 40, { in: { vorkut: 9 } });
    M('vydej', 39, 40, { f: 'vorkut' });
    add(S.store, mk('vorkut', 400));
    for (let x = 43; x < 47; x++) Y.lay(x, 40, 1);
    M('sklad', 47, 40);
    if (kam === 'sklad') M('sklad', 40, 42);
    if (kam === 'pochoden') {
      for (let x = 40; x < 45; x++) Y.trubka(x, 42);
      M('pochoden', 45, 42);
    }
    Y.index();
    Y.run(240);
    return [Y.y.made['>koks'] || 0, m.ob || 0, Y.rt.get(m)!.st + Y.rt.get(m)!.miss, has(S.store, 'dehet')] as [number, number, string, number];
  };
  const k0 = koks(''),
    k1 = koks('sklad'),
    k2 = koks('pochoden');
  T('bez odbytu dehtu se koksovna zastaví', k0[0] < 20 && k0[2] === 'plnodehet', k0);
  T('sklad vedle dehet vezme', k1[0] > 80 && k1[3] > 40, k1);
  T('pochodeň přebytek spálí', k2[0] > 80 && k2[3] === 0, k2);
  // rafinerie: ropa jedním potrubím, mazut druhým rovnou do teplárny
  cisto();
  const ra = M('rafinerie', 40, 40);
  rec(ra, 'ropa');
  M('vydej', 39, 40, { f: 'surova' });
  add(S.store, mk('surova', 600));
  for (let x = 43; x < 48; x++) Y.trubka(x, 40);
  M('sklad', 48, 40);
  for (let x = 42; x < 48; x++) Y.trubka(x, 42);
  const te = M('teplarna', 48, 42);
  Y.vyber(
    te,
    Y.recs(te).findIndex(r => r.in[0][0] === 'mazut')
  );
  agr(38, 43);
  Y.index();
  Y.run(200);
  const T2 = [Y.tr.get(43 * 1 + 40 * 1000)?.co, Y.tr.get(43 + 42 * 1000)?.co, te.in.mazut, Y.rt.get(te)!.st, Y.y.made['>ropa']];
  T('každé potrubí drží svoje', Y.rt.get(te)!.st === 'jede' && (Y.y.made['>ropa'] || 0) > 60, T2);
  T('teplárna dává proud', Y.vykon(te) >= 100, Y.vykon(te));
  // elektrolýza: bez proudu lázeň ztuhne
  cisto();
  const el = M('elektrolyza', 40, 40, { in: { bauxit: 12, koks: 9 } });
  for (const x of [44, 47, 50]) M('agregat', x, 44, { in: { ropa: 60 } });
  M('sloup', 43, 43);
  M('sklad', 43, 40);
  Y.index();
  let ztuhla = 0;
  Y.hlas = (_m, co) => void (co === 'lazen' && ztuhla++);
  Y.run(9);
  const hl0 = Y.y.made.hlinik || 0;
  for (const m of Y.y.m) if (m.k === 'agregat') m.in = {};
  Y.run(80);
  T('elektrolýza taví hliník', hl0 >= 2, hl0);
  T('bez proudu lázeň ztuhne', ztuhla === 1 && el.p === 0, [ztuhla, el.p]);
  // hlubinný vrt: ruda bez haldy
  cisto();
  const hv = M('hlubina', 40, 40, { in: { vrtak: 3 } });
  rec(hv, 'ruda');
  M('sklad', 42, 40);
  agr(43, 43);
  Y.index();
  Y.run(60);
  T('hlubinný vrt kope bez haldy', (Y.y.made['>ruda'] || 0) >= 24, Y.y.made);
  // překladiště: náklad z trasy jde na pás, bez pásu do skladu
  const prek = (pas: boolean) => {
    cisto();
    M('prekladiste', 40, 40);
    if (pas) {
      for (let x = 43; x < 47; x++) Y.lay(x, 41, 1);
      M('sklad', 47, 41);
    }
    agr(40, 45);
    Y.index();
    Y.privez('caj', 30);
    Y.run(60);
    return has(S.store, 'caj');
  };
  T('překladiště vyloží na pás', prek(true) >= 28, prek(true));
  T('překladiště bez pásu donese domů', prek(false) === 30, prek(false));
  // kombajn: zaleje a sklidí pole kolem, z násypky na pás
  const ur = (kom: boolean) => {
    cisto();
    for (let i = 0; i < 3; i++) M('pole', 40 + i * 5, 40, {});
    for (const m of Y.y.m) rec(m, 'obili');
    if (kom) {
      M('kombajn', 45, 46);
      for (let x = 48; x < 52; x++) Y.lay(x, 47, 1);
      M('sklad', 52, 47);
      agr(45, 51);
      add(S.store, mk('voda', 300));
    } else for (const m of Y.y.m) m.in.voda = 6;
    Y.env = { vitr: 0.6, T: 12, led: false, snih: false, obd: 2 };
    Y.index();
    Y.run(240);
    return [Y.y.made['>obili'] || 0, Y.y.m.reduce((a, m) => a + (m.k === 'pole' ? m.out : 0), 0)];
  };
  const u1 = ur(true);
  T('kombajn sklízí tři pole', u1[0] > 60, u1);
  Y.env = { vitr: 0.6, T: -5, led: false, snih: true, obd: 2 };
  // rampa: jeden start za den
  cisto();
  const rp = M('rampa', 40, 40, { in: { kanystr: 6, srot: 12, sklo: 3 } });
  agr(44, 44);
  Y.index();
  let starty = 0;
  Y.hlas = (_m, co) => void (co === 'start' && starty++);
  Y.run(300);
  T('rampa vystřelí jednou denně', starty === 1 && rp.den === dayN(), [starty, rp.den]);
  S.t += 1440;
  Y.run(100);
  T('druhý den znovu', starty === 2, starty);
  Y.hlas = undefined;
  // naplno: rychleji, ale s kouřem
  const plny = (dor?: 1) => {
    cisto();
    const p = M('pec', 40, 40, { dor, in: { srot: 12, uhli: 9 } });
    M('vydej', 40, 39, { f: 'srot' });
    M('vydej', 41, 39, { f: 'uhli' });
    add(S.store, mk('srot', 400));
    add(S.store, mk('uhli', 400));
    M('sklad', 42, 40);
    Y.index();
    Y.run(160);
    return [Y.y.made.ocel || 0, Y.dym(p)];
  };
  const n0 = plny(),
    n1 = plny(1);
  T('naplno je rychlejší', n1[0] > n0[0] * 1.2, [n0, n1]);
  T('naplno kouří víc', n1[1] > n0[1] * 2, [n0, n1]);
  // přestavby
  cisto();
  const kap = Y.cap();
  M('sklad', 40, 40, { pr: { ko: 2 } });
  T('kontejnery na skladu', Y.cap() - kap === 60 + 2 * KONTEJNER, Y.cap() - kap);
  T('plát vydrží víc', Y.hpMax({ k: 'pec', pr: { pl: 1 } }) > Y.hpMax('pec') * 2);
  const pl0 = has(S.store, 'plat');
  M('pec', 50, 40, { pr: { pl: 1 } });
  Y.take(50, 40);
  T('zbourání vrátí přestavbu', has(S.store, 'plat') === pl0 + 1);
}
// v každém kraji stojí první den jiný vrak a jde opravit tím, co je doma
for (const k of KRAJOVE) {
  cisto();
  city.kraj = k.kraj;
  Y.index();
  Y.krajovyVrak();
  const m = Y.y.m.find(m => m.kv);
  T('vrak ' + k.kraj, !!m && m.k === k.vrak && m.hp === 0, Y.y.m.length);
  if (!m) continue;
  T('oprava vraku ' + k.kraj, JSON.stringify(Y.fixCost(m)) === JSON.stringify(k.dil), Y.fixCost(m));
}
city.kraj = 'zsibir';
// moduly a rozhlas
{
  const kolik = (mo?: string[], roz = false) => {
    cisto();
    const p = M('pec', 40, 40, { mo, in: { srot: 12, uhli: 9 } });
    M('vydej', 40, 39, { f: 'srot' });
    M('vydej', 41, 39, { f: 'uhli' });
    add(S.store, mk('srot', 400));
    add(S.store, mk('uhli', 400));
    M('sklad', 42, 40);
    M('sloup', 44, 42);
    M('agregat', 46, 42, { in: { ropa: 80 } });
    if (roz) M('rozhlas', 44, 38);
    Y.index();
    Y.run(160);
    return [Y.y.made.ocel || 0, Y.kwOf(p), Y.tempo(p)];
  };
  const a = kolik(),
    b = kolik(['m_tempo']),
    c = kolik(['m_vytezek', 'm_vytezek', 'm_vytezek']),
    d = kolik(undefined, true);
  T('modul tempa zrychlí o třetinu', b[0] > a[0] * 1.2 && b[0] < a[0] * 1.45, [a, b]);
  T('modul výtěžku dá kusy navíc', c[0] >= a[0] * 0.7 * 1.25, [a, c]);
  T('rozhlas zrychlí o čtvrtinu', d[0] > a[0] * 1.12 && d[2] > 1.2, [a, d]);
  const ka = (() => {
    cisto();
    const m = M('kreslirna', 40, 40);
    Y.index();
    const x = Y.kwOf(m);
    m.mo = ['m_uspora'];
    return [x, Y.kwOf(m)];
  })();
  T('modul úspory šetří proud', ka[1] < ka[0] * 0.7, ka);
}
// vozíky: pec bez pásů, všechno dovezou a odvezou
{
  cisto();
  const p = M('pec', 46, 40);
  M('vozovna', 38, 40);
  M('sloup', 38, 43);
  M('agregat', 34, 43, { in: { ropa: 80 } });
  M('plot', 43, 40);
  M('plot', 43, 41);
  M('plot', 43, 39);
  add(S.store, mk('srot', 100));
  add(S.store, mk('uhli', 60));
  const pred = has(S.store, 'srot');
  Y.index();
  Y.run(120);
  T('vozíky vozí a odvážejí', (Y.y.made['>ocel'] || 0) >= 15, [Y.y.made, p.in, p.out]);
  const L = Y.rt.get(Y.y.m.find(m => m.k === 'vozovna')!)!.vz!,
    // co je na cestě, ve stroji a rozdělané, se nesmí ztratit
    vaha = has(S.store, 'srot') + (p.in.srot || 0) + L.reduce((a, v) => a + (v.i === 'srot' ? v.n : 0) + (v.zi === 'srot' ? v.zn : 0), 0),
    oceli = (Y.y.made.ocel || 0) + (p.p > 0 ? 1 : 0);
  T('nic se neztratí', vaha + oceli * 2 === pred, [vaha, oceli, pred]);
  // zákaz zásobování
  p.bv = 1;
  const o0 = Y.y.made.ocel;
  Y.run(60);
  T('vypnuté zásobování', (Y.y.made.ocel || 0) - o0 <= 8, (Y.y.made.ocel || 0) - o0);
  Y.naloz();
  T('uložené vozíky', Y.y.nv === undefined || Y.y.nv.every(q => q[1] > 0));
}
// ústavy: dva vedle sebe, výkresy jen do prvního, fronta výzkumu
{
  cisto();
  const vyz0 = S.vyz;
  S.vyz = [];
  S.vyzT = undefined;
  S.vyzF = [];
  S.vyzP = {};
  T('cesta k rafinerii', cesta('rafinerie').join() === 'elektro,slevarna,rafinerie', cesta('rafinerie'));
  T('do fronty jdou i předci', zarad('rafinerie') === 3 && S.vyzT === 'elektro' && S.vyzF!.join() === 'slevarna,rafinerie', S.vyzF);
  T('co nejde, nejde začít', !zacni('montaz') && zacni('katr') && S.vyzF![0] === 'elektro');
  vyndej('elektro');
  T('s předkem zmizí i potomci', !S.vyzF!.includes('slevarna') && S.vyzT === 'katr', S.vyzF);
  zacni('elektro');
  const a = M('ustav', 40, 40),
    b = M('ustav', 43, 40);
  M('vydej', 39, 41, { f: 'v_cerv' });
  M('sloup', 41, 44);
  M('agregat', 44, 44, { in: { ropa: 80 } });
  add(S.store, mk('v_cerv', 60));
  Y.index();
  Y.run(12);
  T('ústav podá výkresy sousedovi', (b.in.v_cerv || 0) > 0 || b.p > 0, [a.in, b.in]);
  Y.run(60);
  T('výzkum se dokončil a pokračuje fronta', maVyz('elektro') && maVyz('katr') && !S.vyzT, [S.vyz, S.vyzT, S.vyzP]);
  T('bez cíle ústav čeká na výběr', Y.rt.get(a)!.st === 'vyber', Y.rt.get(a)!.st);
  T(
    'spotřebovalo se přesně tolik',
    has(S.store, 'v_cerv') + (a.in.v_cerv || 0) + (b.in.v_cerv || 0) + (Y.y.m.find(m => m.k === 'vydej')!.out || 0) >= 38,
    has(S.store, 'v_cerv')
  );
  // nekonečný výzkum jede dokola a zdražuje
  S.vyz = VYZKUM.filter(u => !u.nek).map(u => u.id);
  zarad('n_tezba');
  const c0 = davek(UZEL.n_tezba);
  S.vyzP = { n_tezba: c0 - 0.5 };
  a.in = { v_cerv: 8, v_zel: 8 };
  b.in = {};
  a.p = 0;
  Y.index();
  Y.run(30);
  T('výzkum bez konce pokračuje', stupenN('n_tezba') === 1 && S.vyzT === 'n_tezba' && davek(cil()!) > c0 * 1.4, [
    stupenN('n_tezba'),
    S.vyzT,
    davek(UZEL.n_tezba)
  ]);
  S.vyz = vyz0;
  S.vyzN = {};
  S.vyzT = undefined;
}
// strop zásob zastaví stroj a nic nepropadne
{
  cisto();
  M('pec', 40, 40, { in: { srot: 12, uhli: 9 } });
  M('sklad', 42, 40);
  city.lim = { ocel: 2 };
  Y.index();
  Y.run(80);
  T('strop zásob platí', has(S.store, 'ocel') === 2, has(S.store, 'ocel'));
  delete city.lim;
  const z = Y.zaMin(600);
  T('statistika ví, co se vyrobilo', z.m.ocel > 0 && z.u.srot > 0, z);
}
// klíč receptu: po výzkumu dělá stroj pořád totéž
{
  cisto();
  S.vyz = VYZKUM.map(u => u.id).filter(v => v !== 'tezke');
  const m = M('montaz', 40, 40);
  Y.vyber(
    m,
    Y.recs(m).findIndex(r => r.out === 'm_tempo')
  );
  const p = m.rec;
  S.vyz = VYZKUM.map(u => u.id);
  T('výrobek přežije nový výzkum', Y.rec(m)?.out === 'm_tempo' && m.rec !== p, [p, m.rec, Y.rec(m)?.out]);
  m.rec = 0;
  T('nové číslo receptu platí', Y.rec(m)?.out === Y.recs(m)[0].out);
}
// velká továrna: 900 vteřin musí být rychle
{
  cisto();
  let n = 0;
  for (let z = 20; z < 92; z += 4)
    for (let x = 12; x < 88; x += 8) {
      M('dilna', x, z, { in: { ocel: 12 } });
      for (let i = 2; i < 6; i++) Y.y.b.push({ x: x + i, z, d: 1, its: [] });
      M('sklad', x + 6, z);
      n++;
    }
  Y.index();
  const ms = cas(() => Y.run(900));
  console.log(
    `velká továrna: ${Y.y.m.length} strojů, ${Y.y.b.length} dílů pásu, 900 s za ${ms.toFixed(0)} ms, index ${cas(() => Y.index()).toFixed(1)} ms`
  );
  T('dohánění času je rychlé', ms < 2500, ms);
}
console.log(ok, 'OK,', bad, 'chyb');
process.exit(bad ? 1 : 0);

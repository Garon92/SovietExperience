// Co se veze, platí a slibuje: náklad se vyloží jednou a v cíli, zaplatí se přesně to, co je napsané, a jídlo je jídlo i v hrnci.
import '../../src/game/mesto';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { POV } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { SIT } from '../../src/data/situace';
import type { Vol } from '../../src/data/events';
import { SCENY } from '../../src/data/vztahy';
import { semeno, okoli } from '../../src/data/mista';
import { rng } from '../../src/core/rng';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav, domov } from '../../src/game/svet';
import { nove } from '../../src/game/cestuj';
import { novyClovek } from '../../src/game/lide';
import { novyCrew } from '../../src/game/domov';
import { denLidi, dniJidla, stropy } from '../../src/game/obyvatele';
import { noveMisto } from '../../src/game/osady';
import { bytV, dolozSteh, planSteh, prestehuj } from '../../src/game/stehovani';
import { smi, zaplat, ucin } from '../../src/game/rezie';
import { mohliBy, posun, pustScenu, vyberScenu, vztah } from '../../src/game/vztahy';
import { hotovyUkol } from '../../src/game/ukoly';
import { pouzijVec } from '../../src/game/pouziti';
import { srovnej } from '../../src/game/veci';
import { zapomenCesty } from '../../src/game/kudytam';
import * as D from '../../src/game/doprava';
import * as O from '../../src/game/obchod';
import * as T from '../../src/game/trasy';
import { SPD } from '../../src/game/units';
import { audio } from '../../src/audio/audio';
import { S, setS, newSave, zTextu, mk, kusy, add, has, dayN, dnes, type St } from '../../src/core/state';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 25 && console.log('CHYBA ' + t))),
  bez = () => {};
audio.sfx = audio.scene = audio.kazeta = bez as any;
SPD.sim = true;
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 } as any);
/** Domov v paměti. Dvůr, sklady i cesty běží doopravdy, jen se nic nekreslí. */
function nova(id = 'vorkuta', seed = 171995) {
  setS(null as any);
  semeno(seed);
  zapomenCesty();
  const c = Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), prvni: true } as any),
    city = postav(c, true);
  c.base = city.home!;
  c.own = [[c.base.b, c.base.sec, c.base.floor, c.base.flat].join('/')];
  const tvar = { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' };
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar, rod: 'sever', str: [], a: { ...POV.hornik.a } } as any, seed, id, c);
  S.dom = id;
  S.t = 12 * 1440 + 900;
  delete (S as any).uvod;
  Object.assign(S, { inv: [], store: [], eq: {}, parta: [], zamky: [], umi: [] });
  const zpravy: string[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{ c, city, yard: new Yard(c, city), units: [], street: [], druzi: [], vzkazy: [], pastiM: [], floor: null, mode: 'volno' },
      ...{ me: { x: 1, z: 1, px: 1, pz: 1, path: [], play: bez }, lvl: { y: 0 }, yv: {}, e: { shake: 0, scene: { add: bez, remove: bez } } },
      ...{ isHome: () => S.city === domov(), house: () => ({ klid: 100 }), fireNear: () => false, hrozi: () => null, vKostele: () => false },
      ...{ enterFloor: bez, rebuild: bez, save: bez, xp: bez, pass: bez, hud: bez, look2: bez, dress: bez, checkGoals: bez, moodNow: bez },
      ui: { toast: (t: string) => zpravy.push(t), hud: bez, banner: bez, float: bez, close: bez, odsun: bez }
    };
  V.load = () => {
    G.c = S.cities[S.city];
    G.city = postav(G.c);
    G.yard = new Yard(G.c, G.city);
  };
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  V.ui.G = G;
  return { G, c, zpravy };
}
/** Zavřít hru a znovu ji otevřít. */
const znovu = (G: any) => {
  setS(zTextu(JSON.stringify(S))!);
  G.load();
  dolozSteh(G);
};
/** Dojede do jiného města, jako by se tam cestovalo. */
const jed = (G: any, id: string) => {
  S.cities[S.city].sklad = S.store;
  S.city = id;
  S.store = S.cities[id].sklad || [];
  delete S.cities[id].sklad;
  G.load();
};
const vsude = (i: string) =>
  has(S.inv, i) + has(S.store, i) + Object.values(S.cities).reduce((a, c: any) => a + (c.id === S.city ? 0 : has(c.sklad || [], i)), 0);

// ——— 1. stěhování: jen tam, kde je volný byt, a náklad se vyloží právě jednou ———
let plno = 0,
  jelo = 0;
for (const [start, seed] of [
  ['saratov', 123457],
  ['vorkuta', 171995]
] as const) {
  const M = [...okoli(start).map(m => m.id), ...(start === 'saratov' ? ['kapustin-jar~3'] : [])].slice(-5);
  for (const kam of M) {
    const { G } = nova(start, seed);
    S.cities[kam] ||= nove(kam);
    S.store = [mk('kanystr', 60), mk('uhli', 900), mk('ocel', 10)];
    const byt = bytV(G, kam),
      P = planSteh(G, kam);
    if (!byt) {
      plno++;
      over(P.ne, `${kam}: není kde bydlet, a jede se`);
      over(!prestehuj(G, P) && has(S.store, 'kanystr') === 60 && !S.steh, `${kam}: odmítnutá cesta něco stála`);
      continue;
    }
    if (P.ne) continue;
    jelo++;
    over(prestehuj(G, P), `${kam}: nejelo se`);
    over(S.dom === kam && !S.steh, `${kam}: domov je ${S.dom}, na cestě ${!!S.steh}`);
    for (let i = 0; i < 2; i++) {
      znovu(G);
      over(vsude('ocel') === 10, `${kam}: po ${i + 1}. načtení je ocelí ${vsude('ocel')}`);
    }
    jed(G, start);
    znovu(G);
    over(vsude('ocel') === 10, `${kam}: po návratu je ocelí ${vsude('ocel')}`);
  }
}
over(plno && jelo, `stěhování se nezkusilo obojí: plno ${plno}, jelo ${jelo}`);
{
  // pozice ze starší hry: náklad už v cíli leží, lidé a výbava visí na cestě
  const { G, c } = nova('saratov', 123457),
    kam = 'kapustin-jar~3';
  S.cities[kam] ||= nove(kam);
  c.lidi = 0;
  jed(G, kam);
  S.store = [mk('ocel', 10)];
  S.steh = { kam, od: 'saratov', L: [mk('ocel', 10)], lidi: 5, stan: {}, kusy: [] } as any;
  for (let i = 0; i < 3; i++) {
    znovu(G);
    over(vsude('ocel') === 10 && S.dom === 'saratov', `stará pozice: ocelí ${vsude('ocel')}, domov ${S.dom}`);
  }
  jed(G, 'saratov');
  for (let i = 0; i < 2; i++) {
    znovu(G);
    over(vsude('ocel') === 10 && !S.steh && S.cities.saratov.lidi === 5, `stará pozice doma: ocelí ${vsude('ocel')}, lidí ${S.cities.saratov.lidi}`);
  }
}

// ——— 2. osada se počítá jednou, ať se začne z kteréhokoliv konce ———
for (const uz of [false, true]) {
  const { G } = nova('saratov', 123457),
    c = nove('saratov~1');
  S.cities[c.id] = c;
  if (uz) S.moc.osady[c.id] = { den: 1, kdo: 'X' };
  const pred = S.stats.osad || 0;
  noveMisto(c);
  over((S.stats.osad || 0) - pred === (uz ? 0 : 1) && S.moc.osady[c.id], `zabydlení, osada už je ${uz}: +${(S.stats.osad || 0) - pred}`);
  void G;
}

// ——— 3. lidé doma: uvařené i syrové stejně, zámek platí, rezerva zůstane ———
const gulas = (k: number, syt = 40): St => ({ i: 'esus', n: k, u: ['gulas', String(syt)] }) as any;
for (const obt of [0, 1, 2])
  for (const [jm, L, ji] of [
    ['chléb', () => [mk('chleb', 30)], true],
    ['guláš', () => [gulas(30)], true],
    ['guláš a chléb', () => [gulas(29), mk('chleb', 1)], true],
    ['dva guláše', () => [gulas(15), gulas(15, 60)], true],
    ['prázdný ešus', () => [{ i: 'esus', n: 30, u: ['gulas', '2'] } as any], false],
    ['zamčený guláš', () => (S.zamky!.push('esus'), [gulas(30)]), false]
  ] as [string, () => St[], boolean][]) {
    const { G, c } = nova();
    S.dif = obt as any;
    c.lidi = 20;
    c.lidiOd = dayN();
    S.store = L();
    const dni = dniJidla(c, 0),
      strop = stropy(c).find(x => x.k === 'jidlo')!.n;
    over(ji ? dni >= 5 && strop >= 20 : dni === 0 && strop < 18, `${jm}: vydrží ${dni} dní, uživí ${strop}`);
    add(S.store, mk('uhli', 500));
    let odeslo = 0;
    for (let i = 0; i < 6; i++) {
      S.t += 1440;
      const d = denLidi(G, c, [], bez, true);
      if (d.chybi === 'jidlo') odeslo += d.odeslo || 0;
    }
    const zbylo = S.store.reduce((a, s) => a + (s.i === 'esus' || s.i === 'chleb' ? s.n : 0), 0);
    over(ji ? !odeslo && zbylo < 30 && zbylo >= 6 : zbylo === 30, `${jm}: odešlo ${odeslo}, zbylo ${zbylo}`);
  }

// ——— 4. co volba stojí, to musí být po ruce všechno, a přesně to zmizí ———
const volby: [string, Vol][] = [...SIT.map(s => [s.id, s.o] as const), ...SCENY.map(s => [s.id, s.o] as const)].flatMap(([id, o]) =>
  (o as Vol[]).filter(v => v.da || v.jid).map(v => [id, v] as [string, Vol])
);
for (const [id, v] of volby) {
  const { G } = nova(),
    dej = (bezCeho: string) => {
      S.inv = [];
      for (const [i, k] of v.da || []) if (k > (i === bezCeho ? 1 : 0)) add(S.inv, kusy(i, k - (i === bezCeho ? 1 : 0)));
      if (v.jid) add(S.inv, kusy('chleb', v.jid - (bezCeho === '#' ? 1 : 0)));
      S.inv = S.inv.filter(s => s.n > 0);
    };
  for (const x of [...(v.da || []).map(q => q[0]), ...(v.jid ? ['#'] : [])]) {
    dej(x);
    over(!smi(v, G, 'parta').ok, `${id}: jde i bez ${x}`);
  }
  dej('');
  // všechno znamená i dovednost, když ji volba chce
  if (v.dov) {
    S.dov[v.dov[0]] = 0;
    over(!smi(v, G, 'parta').ok, `${id}: jde i bez dovednosti`);
    S.dov[v.dov[0]] = v.dov[1];
  }
  over(smi(v, G, 'parta').ok, `${id}: nejde, i když má všechno`);
  zaplat(v, 'parta', G);
  over(!S.inv.length, `${id}: po zaplacení zbylo ${S.inv.map(s => s.i)}`);
}
over(
  volby.some(([, v]) => v.da && v.jid),
  'žádná volba nestojí dvojí'
);

// ——— 5. vztahy: domů jde ten, kdo se tam posílá, a svatba je ve slíbený den ———
const osoba = (k: number) => novyCrew(novyClovek('vorkuta/c' + k, rng(k), 'sever'));
function pary(kolik: number) {
  const q = nova(),
    P: ReturnType<typeof osoba>[][] = [];
  for (let k = 1; P.length < kolik && k < 400; k += 20) {
    const a = osoba(k),
      b = Array.from({ length: 19 }, (_, j) => osoba(k + 1 + j)).find(x => mohliBy(a, x) && a.f !== x.f);
    if (b) P.push([a, b]);
  }
  for (const [a, b] of P) {
    q.c.crew.push(a, b);
    posun(a, b, 85);
    Object.assign(vztah(a, b), { t: 'par', od: 1 });
    S.vzt![[a.id, b.id].sort().join('|')] ||= vztah(a, b);
  }
  return { ...q, P };
}
{
  const { G, c, P } = pary(1),
    [a, b] = P[0],
    d = osoba(300);
  c.crew = [b];
  S.parta = [a, d];
  S.cities.inta = Game.fresh('inta', 181, 1, 'sever', { kraj: 'sever', vel: 2 } as any);
  jed(G, 'inta');
  let v: any;
  G.spust = (x: any) => (v = x);
  pustScenu(G, { s: SCENY.find(s => s.id === 'stesk')!, a, b });
  const kde = JSON.stringify([G.me.x, G.me.z]);
  ucin(G, v.s.o[0].ok, v.k, 'parta');
  over(JSON.stringify([G.me.x, G.me.z]) === kde && S.city === 'inta', 'poslat domů pohnulo hráčem');
  over(S.parta.length === 1 && S.parta[0] === d && c.crew.filter(x => x === a).length === 1, 'poslat domů: parťák nedošel domů právě jednou');
}
{
  const { G, P } = pary(2);
  over(P.length === 2, 'nenašly se dva páry');
  for (const [a, b] of P) vztah(a, b).sv = dayN();
  const bylo = new Set<string>();
  for (let i = 0; i < 2; i++) {
    const x = vyberScenu(G, 'svatba');
    over(x, `svatba ${i + 1} se ve slíbený den nekoná`);
    if (!x) break;
    G.spust = bez;
    pustScenu(G, x);
    bylo.add([x.a.id, x.b.id].sort().join('|'));
    vztah(x.a, x.b).t = 'man';
    delete vztah(x.a, x.b).sv;
  }
  over(bylo.size === 2, 'dvakrát se vdával tentýž pár');
}
{
  nova();
  const k = novyClovek('vorkuta/u', rng(5), 'sever');
  S.lide[k.id] = k;
  k.pam = [] as any;
  hotovyUkol({ kdo: k.id } as any);
  over((k.pam as any[]).length === 1, `splněný úkol se zapsal ${(k.pam as any[]).length}×`);
}

// ——— 6. palivo: spálí se stejně, ať je v zásobě cokoliv navíc ———
for (let q = 1; q <= 60; q++) {
  const treba = q / 10,
    K = Math.floor(treba + 1e-9);
  for (let k = 0; k <= K; k++) {
    const lahvi = Math.ceil(Math.round((treba - k) * 10) / 2);
    for (const navic of [0, 1, 7]) {
      nova();
      S.umi = ['varPalenka'];
      S.inv = [mk('kanystr', k), mk('vodka', lahvi + navic)].filter(s => s.n > 0);
      const a: any = { id: 'a', t: 'ziguli', kde: S.city, st: 90, up: [], nak: [] };
      over(D.palivo('kanystr', a) >= treba - 1e-9, `${treba} z ${k} kanystrů a ${lahvi} lahví: plán hlásí málo`);
      D.spalPalivo('kanystr', treba, a);
      over(has(S.inv, 'vodka') === navic, `${treba} při ${navic} lahvích navíc: zbylo ${has(S.inv, 'vodka')}`);
    }
  }
}
for (const [kan, lah] of [
  [0, 6],
  [1, 1],
  [2, 0],
  [2, 6]
]) {
  // co plán počítá na nádraží, to musí být po naložení i ve vlaku
  nova();
  S.umi = ['varPalenka'];
  S.store = [mk('kanystr', kan), mk('vodka', lah), mk('chleb', 4)].filter(s => s.n > 0);
  const a: any = { id: 'a', t: 'motorova', kde: S.city, st: 100, up: [], nak: [], vag: ['sluzba'] };
  S.auta = [a];
  const { L, ne } = D.nalozit(a, { kam: 'inta', pal: ['kanystr', 1.1, 9], jidlo: 2 } as any);
  D.naloz(a, L);
  over(!ne && has(a.nak, 'kanystr') + has(a.nak, 'vodka') / 5 >= 1.1, `drezína z ${kan} kanystrů a ${lah} lahví: naloženo ${JSON.stringify(L)}`);
}

// ——— 7. autoplac: koupě nezmění, co stojí vedle ———
for (const id of ['leningrad', 'vorkuta', 'tula', 'riga'])
  for (let d = 5; d < 65; d += 4) {
    nova(id);
    S.t = d * 1440 + 600;
    S.rub = 1e6;
    const A = D.nabidkaAut();
    if (!A.length) continue;
    D.kupAuto(A[0]);
    // cena se po obchodu smí hnout, vozy ne
    const vozy = (L: typeof A) => JSON.stringify(L.map(({ cena, ...x }) => x));
    over(vozy(D.nabidkaAut()) === vozy(A.slice(1)), `${id}, den ${d}: po koupi se změnila nabídka`);
  }

// ——— 8. trasa: výkaz říká, co opravdu ubylo z kapsy ———
for (const rub of [0, 300, 5000]) {
  const { G, c } = nova('leningrad'),
    b = Game.fresh('tallinn', 182974, 1, KRAJ[MESTO.tallinn.kraj].biome, { kraj: MESTO.tallinn.kraj, vel: 2, prvni: true } as any),
    q = novyClovek('q', rng(552), 'sever');
  b.base = postav(b, true).home!;
  b.sklad = [];
  S.cities.tallinn = b;
  S.lide[q.id] = q;
  c.crew = [novyCrew(q)];
  S.auta = [{ id: 'a', t: 'lod', kde: 'leningrad', st: 100, up: [], nak: [] }] as any;
  S.rub = rub;
  S.store = [kusy('prkna', 120)];
  O.zapisCeny('leningrad');
  O.zapisCeny('tallinn');
  const z = T.zalozTrasu(G, S.auta![0] as any, 'leningrad', 'tallinn', 'i:prkna', '', 0, {}, T.ridiciDoma()[0]);
  over(z === 'ok', 'trasa po vodě nejde založit: ' + z);
  if (z !== 'ok') continue;
  for (let i = 0; i < 5; i++) {
    S.t += 1440;
    O.denSvazu(G, []);
    T.denTras(G, []);
  }
  const vykaz = T.trasy()[0].vyd.reduce((x: number, y: number) => x + y, 0);
  over(Math.abs(S.rub - rub - vykaz) <= 3, `trasa s ${rub} ₽: ubylo ${rub - S.rub}, výkaz ${vykaz}`);
}

// ——— 9. věci: vlak má strop, použije se ten kus, na který se ukázalo, a na dálku se nebere ———
for (const strop of [true, false]) {
  nova();
  const a: any = { id: 'v', t: 'parni', kde: S.city, st: 100, up: [], nak: [mk('uhli', 100)], vag: ['sluzba'] };
  S.auta = [a];
  a.nak = [{ i: 'uhli', n: Math.floor(O.kapacita(a) / O.objem('uhli')) - 20 }];
  if (strop) {
    S.store = a.nak;
    (S as any).vlak = { id: 'v' };
  }
  S.inv = [{ i: 'elektronka', n: 80 }];
  const volno = Math.floor((O.kapacita(a) - O.naplneno(a.nak)) / O.objem('elektronka') + 1e-6),
    r = srovnej();
  over(has(S.inv, 'elektronka') + has(S.store, 'elektronka') === 80, 'srovnat něco ztratilo');
  if (strop) {
    over(O.naplneno(a.nak) <= O.kapacita(a) + 1e-6, `srovnat přeložilo vlak: ${O.naplneno(a.nak)} z ${O.kapacita(a)}`);
    over(volno < 80 && r.dal === volno && r.plno === 80 - volno, `srovnat ve vlaku: ${JSON.stringify(r)}, volno ${volno}`);
  } else over(r.dal === 80 && !r.plno, 'srovnat doma neuklidilo všechno');
}
for (const obycejna of [0, 1])
  for (const odkud of ['inv', 'store'] as const) {
    const { G } = nova();
    S.inv = obycejna ? [mk('harmonika')] : [];
    const s = add(S[odkud], { i: 'harmonika', n: 1, jm: 'sirena' } as St);
    pouzijVec(G, s);
    over(dnes('sirena') === 1 && S.inv.some(x => x.jm === 'sirena'), `Siréna (${odkud}, obyčejná ${obycejna}): nehrála`);
  }
for (const doma of [true, false]) {
  const { G, zpravy } = nova();
  G.isHome = () => doma;
  S.pasky = [] as any;
  S.inv = [mk('kazeta')];
  S.store = [mk('magnetofon'), mk('film', 2)];
  G.kazeta = () => (S.pasky!.push('sever' as any), true);
  pouzijVec(G, S.inv[0]);
  over(has(S.inv, 'kazeta') === (doma ? 0 : 1) && S.pasky!.length === (doma ? 1 : 0), `kazeta, doma ${doma}: ${JSON.stringify([S.inv, S.pasky])}`);
  // film padne jen za přijatou fotku a jen odtud, kam se dosáhne
  S.inv = [mk('fotak')];
  for (const vezmou of [false, true]) {
    G.vyfot = () => vezmou;
    const pred = has(S.store, 'film');
    pouzijVec(G, S.inv[0]);
    over(
      pred - has(S.store, 'film') === (doma && vezmou ? 1 : 0) && !has(S.inv, 'film'),
      `film, doma ${doma}, vezmou ${vezmou}: ${has(S.store, 'film')}`
    );
  }
  over(doma || zpravy.includes('Film zůstal ve skladu'), 'foťák neřekl, kde je film');
}
console.log(zle ? `chyb: ${zle}` : `náklad a placení v pořádku: ${n} situací`);
if (zle) process.exit(1);

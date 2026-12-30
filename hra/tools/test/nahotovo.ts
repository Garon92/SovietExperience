// Zaplaceno a hotovo je až tehdy, když je práce opravdu za hráčem: kdo u ní padl, tomu zůstal každý kus. A co se kde ukazuje,
// slibuje nebo zmizí, to platí jen pro tu jednu věc, člověka a místo, kterých se to týká.
import { nova, nacti, over, konec, bez, druhe, osoba, auto, text, pocet, sestava, umi, volno, kolej } from './svet';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { Dvur } from '../../src/game/dvur';
import * as D from '../../src/game/dilna';
import * as V from '../../src/game/doprava';
import * as U from '../../src/game/mojeulice';
import * as P from '../../src/game/pani';
import { nakresli } from '../../src/game/tovarna';
import { nabidka, okraden, stavZadosti } from '../../src/game/moc';
import { priStehovani, denDoma } from '../../src/game/domov';
import { sledujDruzinu } from '../../src/game/pamet';
import { odlozeno, zapis } from '../../src/game/odlozene';
import { mista } from '../../src/game/misto';
import { objednany } from '../../src/game/people';
import { zenaHlasu } from '../../src/game/uhlasu';
import { spocitej } from '../../src/game/planovac';
import { sklapla } from '../../src/game/umim';
import { skoda, spotreba } from '../../src/game/obrana';
import { zpetOkno, ranniVykupne } from '../../src/game/tahy';
import { pouzijVec, snezTise } from '../../src/game/pouziti';
import { dejUc } from '../../src/game/ucinky';
import { spiSe, zij } from '../../src/game/cinnost';
import { dalekKrok } from '../../src/game/plizeni';
import { otevreny } from '../../src/game/vyzkum';
import { VSECHNY } from '../../src/data/hlasy';
import { hodiSe } from '../../src/data/dilna';
import { FRAKCE } from '../../src/data/moc';
import { ITEMS } from '../../src/data/items';
import { RECEPTY } from '../../src/data/kraft';
import { VYZKUM } from '../../src/data/vyroba';
import { dropProp } from '../../src/world/estate';
import { S, add, kusy, mk, nahravka, dnes, dayN, type St } from '../../src/core/state';

// ——— kdo u práce padl, ten nic nedodělal a o nic nepřišel ———
const vec = (s: St) => text(Object.fromEntries(Object.entries(s).sort())),
  /** Všechno, co se prací mění: každý kus, kde leží, a co je z něj. */
  svet = (G: any) =>
    text([
      ...[S.inv, S.store].map(L => L.map(vec).sort()),
      ...[S.rub, S.eq, S.dov, S.plany, S.volby, S.auta, S.tvar, S.vyzP],
      ...[G.c.yard?.m, G.c.houses, G.c.ulice, G.c.stations, G.c.boxes, S.stats]
    ]);
const LATKY = [
    'ocel',
    'drevo',
    'prkna',
    'soucastky',
    'drat',
    'hrebiky',
    'latka',
    'kuze',
    'nit',
    'cihly',
    'voda',
    'uhli',
    'elektronky',
    'sklo',
    'guma'
  ],
  LATKY2 = ['bakelit', 'krystal', 'baterie', 'olej', 'barva', 'izolepa', 'zavit', 'spoj', 'kabel', 'motor', 'lepidlo', 'papir', 'brambory', 'cibule'];
/** Dílna, kde je všechno: hráč doma, všechna místa na nejvyšší úrovni a materiál napůl v batohu a napůl ve skladu. */
function dilna(seed = 61) {
  const q = nova('vorkuta', seed);
  Object.assign(S, { dov: Object.fromEntries(Object.keys(S.dov).map(k => [k, 80])), stats: {}, hp: 90, lvl: 12, umi: ['mecDilna'] });
  for (const i of [...LATKY, ...LATKY2]) {
    if (!ITEMS[i] || ITEMS[i].slot) continue;
    add(S.inv, mk(i, 3));
    add(S.store, mk(i, 40));
  }
  q.G.c.stations = Object.fromEntries(['ponk', 'sici', 'lekar', 'zbrojnice', 'kamna', 'loznice', 'radio'].map(k => [k, 4])) as any;
  Object.assign(q.G, {
    isHome: () => true,
    poSmrti: () => S.hp <= 0,
    xp: () => 0,
    floor: { b: q.G.c.base.b, sec: q.G.c.base.sec, f: q.G.c.base.floor }
  });
  return q;
}
let praci = 0,
  zivy: any;
/** Tatáž práce dvakrát: jednou ji hráč nepřežije, podruhé ano. */
function prace(co: string, priprav: (G: any) => ((G: any) => unknown) | null | undefined, seed = 61) {
  for (const smrt of [true, false]) {
    const { G } = dilna(seed),
      f = priprav(G);
    if (!f) return over(false, `${co}: není co zkusit`);
    let min = 0;
    G.pass = (m: number) => {
      S.t += m;
      min += m;
      if (smrt) S.hp = 0;
    };
    const pred = svet(G);
    f(G);
    if (!min) return over(false, `${co}: práce nic netrvala`);
    praci++;
    const po = svet(G);
    if (smrt) over(po === pred, `${co}: po smrti se něco změnilo\n  ${rozdil(pred, po)}`);
    else over(po !== pred, `${co}: hotovo, a nic z toho není`);
  }
}
const rozdil = (a: string, b: string) => {
  let i = 0;
  while (a[i] === b[i] && i < a.length) i++;
  return `…${a.slice(Math.max(0, i - 40), i + 60)}\n  …${b.slice(Math.max(0, i - 40), i + 60)}`;
};
const kabat = () => add(S.store, kusy('vatnik', 1));
prace('oprava', () => {
  const s = kabat();
  s.o = 60;
  return G => D.oprav(G, s);
});
prace('úprava', G => {
  const s = kabat(),
    id = hodiSe(ITEMS[s.i])
      .map(u => u.id)
      .find(id => !D.braniUprave(G, s, id));
  return id ? G => D.uprav(G, s, id) : null;
});
prace('rozebrání ze skladu', () => {
  const s = kabat();
  return G => D.rozeber(G, s);
});
prace('rozebrání z ruky', () => {
  S.eq.telo = kusy('vatnik', 1);
  return G => D.rozeber(G, S.eq.telo!);
});
prace('nabitá zbraň', () => {
  const s = add(
    S.store,
    kusy(
      Object.keys(ITEMS).find(i => ITEMS[i].ammo === 'naboje9')!,
      1
    )
  );
  s.z = 5;
  return G => D.rozeber(G, s);
});
for (let n = 0; n < 6; n++)
  prace('výroba ' + n, G => {
    const r = RECEPTY.filter(r => r.min > 0 && !D.brani(G, r, 1))[n * 3];
    return r ? G => D.vyrob(G, r, 1) : null;
  });
prace('výkres', () => (umi('mecPlan'), G => nakresli(G, 1)));
prace('oprava auta', () => {
  const a = auto('uaz', 'u', 'vorkuta', { st: 40 });
  S.auta = [a];
  return G => V.opravAuto(G, a);
});
prace('oprava vraku', () => {
  const a = auto('uaz', 'u', 'vorkuta', { st: 0, vrak: 1 });
  S.auta = [a];
  for (const [i, n] of V.cenaVraku(a)) add(S.store, mk(i, n));
  return G => V.opravVrak(G, a);
});
prace('stavba vozidla', G => {
  const t = V.stavitelna().find(d => V.cenaStavby(d).every(([i, n]) => pocet(S.inv, i) + pocet(S.store, i) >= n))?.id;
  return t ? G => V.postavVozidlo(G, t) : null;
});
prace('oprava stroje', G => {
  const Y = G.yard as Yard,
    p = volno(Y, 'pec')!,
    m = Y.put('pec', p[0], p[1], 0) as any;
  m.hp = 5;
  Y.index();
  for (const [i, n] of Y.fixCost(m)) add(S.store, mk(i, n));
  G.yv = { spark: bez };
  return G => Dvur.prototype.fix.call(G, m);
});
prace('věc na ulici', G => {
  const E = G.city;
  for (let z = 4; z < E.h - 4; z++)
    for (let x = 4; x < E.w - 4; x++) if (!U.smiU(G, 'lavicka', x, z, 0)) return G => U.polozU(G, { k: 'lavicka', novy: true } as any, x, z, 0, 20);
  return null;
});
over(praci >= 20, `prací se vyzkoušelo jen ${praci}`);

// ——— domov na cestách ———
{
  // při stěhování jede parta s ostatními a jí z toho, co se veze; když jede hráč sám, doma ji nikdo nekrmí
  for (const steh of [false, true]) {
    const { G } = nova('vorkuta', 70);
    G.c.crew = [osoba(G, 1), osoba(G, 2)];
    S.parta = [osoba(G, 3), osoba(G, 4)];
    S.store = [mk('brambory', 40)];
    const ver = S.parta.map(q => q.ver),
      N: string[] = [],
      den = () => denDoma(G, N, bez, true) as any;
    steh ? priStehovani(den) : den();
    over(pocet(S.store, 'brambory') === (steh ? 36 : 38), `stěhování ${steh}: z 40 brambor zbylo ${pocet(S.store, 'brambory')}`);
    if (!steh) over(text(S.parta.map(q => q.ver)) === text(ver), 'parta jedla doma, i když je s hráčem');
  }
}
{
  // koutek patří tomu, kdo s hráčem chodí; počítá se od dne, kdy se přidal, a po odchodu znovu
  const { G } = nova('vorkuta', 71),
    q = osoba(G, 9);
  S.parta = [q];
  sledujDruzinu();
  const od = S.kout![q.id];
  over(od === -dayN(), `chodí s hráčem od dne ${od}`);
  S.t += 3 * 1440;
  sledujDruzinu();
  over(S.kout![q.id] === od, 'každý den začíná znovu');
  S.parta = [];
  sledujDruzinu();
  over(S.kout![q.id] == null, 'kdo odešel, pořád se mu počítají dny');
  S.parta = [q];
  sledujDruzinu();
  over(S.kout![q.id] === -dayN(), 'po návratu se počítá od starého dne');
}
// ——— hlasy: kdo mluví ženským hlasem, tím je i na místě ———
for (const v of VSECHNY.filter(v => v.kdo)) {
  const z = zenaHlasu(v as any),
    jm = v.kdo![0];
  over(z != null, `${v.id}: neví se, kdo volá`);
  over(!!objednany('h' + v.id, 5, jm, { vek: v.kdo![1], zena: z }).f === z, `${v.id}: v rádiu a na místě mluví někdo jiný`);
}
// ——— odložené věci: na plánu je u domu napsané každé patro ———
{
  const { G } = nova('vorkuta', 72),
    e = G.city.entries[0];
  for (const [f, n] of [
    [0, 3],
    [2, 5]
  ]) {
    const k = `pytel|${e.b}/${e.sec}/${f}|4,4|Věci`;
    G.c.boxes[k] = [mk('drevo', n)];
    zapis(G.c, k);
  }
  const L = odlozeno(G.c);
  over(L.length === 1 && pocet(L[0].L, 'drevo') === 8 && L[0].patra!.size === 2, 'dvě patra jednoho domu se nesečetla');
  const m = mista(G).find(m => m.id.startsWith('odl'));
  over(m && /3×/.test(m.t) && /5×/.test(m.t), `na plánu: ${m?.t}`);
}
// ——— ulice: světlo i políčka zmizí jen s tou věcí, které patří ———
{
  const { G } = nova('vorkuta', 73),
    E = G.city,
    L = E.lamps.filter((l: any) => l.od);
  over(L.length > 5, 'lampy nevědí, z čeho svítí');
  let vedle = 0;
  for (const l of L.slice(0, 40)) {
    const i = E.props.indexOf(l.od);
    if (i < 0 || E.props[i].off) continue;
    const p = E.props[i],
      cizi = { ...l, od: { ...p }, x: l.x + 0.4 };
    E.lamps.push(cizi);
    const ostatni = E.lamps.filter((x: any) => x.od !== p).length;
    dropProp(E, i);
    vedle++;
    over(E.lamps.includes(cizi), `${p.k}: zhaslo i světlo sousední věci`);
    over(E.lamps.length === ostatni, `${p.k}: po zmizelé věci zůstalo světlo`);
  }
  over(vedle > 5, `zkusilo se jen ${vedle} světel`);
}
// ——— Bez jizev: zlomenina se nekoná, krvácení kvůli tomu nevznikne ———
{
  const L: Record<string, number>[] = [];
  for (const umim of [false, true]) {
    const o: Record<string, number> = { zlom: 0, krvaci: 0, nic: 0 };
    for (let i = 0; i < 300; i++) {
      const { G } = i ? { G: zivy } : nova('vorkuta', 74);
      zivy = G;
      S.uc = [];
      S.umi = umim ? ['lecHoji'] : [];
      S.hp = 90;
      Object.assign(G, { hurt: bez, lvl: { y: 0 } });
      sklapla(G, 'past', 3, 3, null);
      o[S.uc[0]?.id || 'nic']++;
    }
    L.push(o);
  }
  over(L[0].zlom > 60 && !L[0].nic, `bez schopnosti: ${text(L[0])}`);
  over(!L[1].zlom && L[1].nic > 60 && L[1].krvaci < 240, `se schopností krvácí i ten, kdo by měl zlomeninu: ${text(L[1])}`);
}
// ——— výkupné: každý kus se dá dostat zvlášť a ohlásí se každý ———
{
  const { G } = nova('vorkuta', 75);
  let okno: any;
  G.spust = (q: any) => ((okno = q), true);
  Object.assign(G, { mode: 'volno', isHome: () => true });
  G.ui.cur = '';
  const Y = G.yard as Yard,
    M = [volno(Y, 'pec')!, volno(Y, 'pec')!].map(([x, z], i) => ({ ...(Y.put('pec', x, z, 0) as any), id: 70 + i }));
  P.vzalStroj('sever', M[0], 'Pec');
  P.vzalStroj('sever', M[1], 'Pec');
  over(P.drziVse().length === 2, 'drží dva stroje, ví se o jiném počtu');
  ranniVykupne(G);
  over(okno?.s.id === 'zpet:70', `první ráno: ${okno?.s.id}`);
  okno = undefined;
  ranniVykupne(G);
  over(okno?.s.id === 'zpet:71', `o druhém stroji se ráno nikdo neozval: ${okno?.s.id}`);
  okno = undefined;
  ranniVykupne(G);
  over(!okno, 'o tomtéž se ozval dvakrát');
  // druhý jde vykoupit před prvním
  over(zpetOkno(G, 'sever', '71') && okno.s.id === 'zpet:71', 'druhý stroj nejde vybrat');
  P.vrat('sever', P.drzi('sever')[1], { zpet: () => true, yard: Y } as any);
  over(text(P.drziVse().map(q => q[1].id)) === text(['70']), 'po zaplacení druhého zbyl jiný stroj');
}
// ——— frakce a pětiletka ———
{
  const { G } = nova('vorkuta', 76);
  void G;
  const F = FRAKCE.find(f => f.skutek.some(q => q[0] === 'okradeno'))!,
    f = F.id;
  S.moc.zad = { [f]: { s: F.skutek.findIndex(q => q[0] === 'okradeno'), n: 2, od: 0, sn: 0, do: dayN() + 5 } } as any;
  over(!stavZadosti(f).ma, 'nikdo okradený, a už se to počítá');
  okraden('jan');
  okraden('jan');
  over(stavZadosti(f).ma === 1, `jeden okradený dvakrát se počítá jako ${stavZadosti(f).ma}`);
  okraden('petr');
  over(stavZadosti(f).jde, 'dva okradení nestačí');
}
{
  nova('vorkuta', 20);
  const J = VYZKUM.filter(u => !u.nek);
  for (const zbyva of [9, 6, 0]) {
    S.vyz = J.slice(0, J.length - zbyva).map(u => u.id);
    S.moc.nab = undefined;
    S.moc.hot = [];
    const jde = VYZKUM.some(u => u.nek && otevreny(u));
    if (zbyva && !jde) continue;
    let nasel = false;
    // nabídka se losuje podle světa: v některém z nich se Věda objevit musí
    for (let i = 0; i < 60 && !nasel; i++) {
      S.seed = 1000 + i;
      S.moc.nab = undefined;
      nasel = nabidka().includes('veda');
    }
    over(nasel, `zbývá ${zbyva} výzkumů: Věda se nenabídne, ač se dá opakovat`);
  }
}
// ——— obrana: dělo pomáhá i stojí stejně, ať přijde kdokoliv; vzácná nahrávka zůstane ———
{
  const { G } = nova('vorkuta', 77);
  const dv = (voda: number) => ({ c: G.c, sklad: voda ? [mk('voda', voda)] : [], dum: 10, bezi: (k: string) => (k === 'delo' ? 1 : 0) }) as any;
  for (const t of ['smecka', 'tisi', 'zhari'] as const) {
    const d = dv(5);
    spotreba(d, t, 3);
    over(pocet(d.sklad, 'voda') === 2, `${t}: z pěti vod zbylo ${pocet(d.sklad, 'voda')}`);
  }
  for (let i = 0; i < 80; i++) {
    const s = { ...mk('kazeta', 1), u: ['ural'] },
      d = { ...dv(0), sklad: [s, mk('drevo', 3)] };
    over(nahravka(s as any), 'tohle není vzácná nahrávka');
    for (const t of ['tisi', 'dav'] as const) skoda(d, t, 1);
    over(d.sklad.includes(s), 'vzácnou nahrávku odnesli');
  }
}
// ——— plánovač ———
{
  const { G } = nova('vorkuta', 78),
    Y = G.yard as any;
  S.vyz = VYZKUM.map(u => u.id);
  for (const zaMin of [0.2, 1, 10]) for (const q of spocitej(Y, 'hrebiky', zaMin).L) if (q.k) over(q.s > 0, `${q.i}: potřeba je ${q.s} strojů`);
  const M = sestava(Y, [
    ['pec', 0, 0],
    ['pec', 5, 0]
  ]);
  const kolik = (n: number) => spocitej(Y, Y.rec(M[0]).out, n).L[0].s,
    jeden = 1 / kolik(1);
  S.umi = ['mecTrikrat'];
  M[0].obl = 1;
  over(Math.abs(kolik(jeden * 4) - 2) < 1e-6, `mazlíček a běžná pec dají čtyřnásobek, plán chce ${kolik(jeden * 4)}`);
  over(Math.abs(kolik(jeden * 5) - 3) < 1e-6, `na další kusy stačí obyčejná pec, plán chce ${kolik(jeden * 5)}`);
  // výtěžek a tempo: suroviny podle toho, kolik várek která pec udělá
  M[0].obl = undefined;
  M[0].lv = M[1].lv = 2;
  M[0].mo = ['m_vytezek', 'm_vytezek', 'm_vytezek'];
  M[1].mo = ['m_tempo', 'm_tempo', 'm_tempo'];
  M[1].dor = 1;
  Y.index();
  const R = Y.rec(M[0]),
    t = M.map((m: any) => Y.tempo(m)),
    n = M.map((m: any) => Y.navic(m)),
    vyrobi = t[0] * (1 + n[0]) + t[1] * (1 + n[1]),
    sni = t[0] + t[1],
    L = spocitej(Y, R.out, 90).L.find(q => q.i === R.in[0][0])!;
  over(n[0] !== n[1] && t[0] !== t[1], 'pece jsou stejné');
  over(
    Math.abs(L.n - ((90 * sni) / vyrobi) * (R.in[0][1] / R.n)) < 1e-6,
    `surovin je v plánu ${L.n}, pece snědí ${((90 * sni) / vyrobi) * (R.in[0][1] / R.n)}`
  );
}
{
  // strop, který si hráč nastavil, se hlásí jako strop, a po uvolnění znovu
  const { G } = nova('vorkuta', 79),
    Y = G.yard as any;
  Y.index();
  G.c.lim = { ocel: 10 };
  over(Y.svujStrop('ocel') && !Y.svujStrop('prkna'), 'neví se, čí je to strop');
  over(/Strop/.test(Y.plnoVeta('ocel')) && !/Postav/.test(Y.plnoVeta('ocel')), Y.plnoVeta('ocel'));
  over(/Postav další/.test(Y.plnoVeta('prkna')), Y.plnoVeta('prkna'));
  G.c.plno = ['ocel'];
  S.store = [mk('ocel', 10)];
  Y.novePlne();
  over(G.c.plno.includes('ocel'), 'plný strop přestal platit');
  S.store = [mk('ocel', 2)];
  Y.novePlne();
  over(!G.c.plno.includes('ocel'), 'uvolněný strop se podruhé neohlásí');
}
// ——— léky a láhev ———
for (const [hp, lek] of [
  [111, 'morfium'],
  [30, 'morfium'],
  [70, 'lekarnicka'],
  [88, 'obvaz']
] as const) {
  if (!ITEMS[lek]) continue;
  const { G } = nova('vorkuta', 80);
  let nad = '';
  G.ui.float = (_: any, t: string) => (nad = t);
  G.poSmrti = () => false;
  G.pass = bez;
  S.stats = {};
  S.lvl = 6;
  S.hp = hp;
  S.inv = [mk(lek, 1)];
  pouzijVec(G, S.inv[0]);
  const o = Math.round(S.hp - hp);
  if (S.uc.some(u => u.id === 'zvyk')) continue;
  over(nad === (o ? `+${o}` : 'Lepší.'), `${lek} při ${hp}: nad hlavou „${nad}“, přibylo ${o}`);
}
{
  const { G } = nova('vorkuta', 81);
  for (const f of [
    () => dejUc('opily', 45),
    () =>
      snezTise(
        G,
        S.inv,
        S.inv.find(s => s.i === 'vodka')!
      ),
    () =>
      snezTise(
        G,
        S.inv,
        S.inv.find(s => s.i === 'kumys')!
      )
  ]) {
    S.dnes = {};
    S.uc = [];
    S.inv = [mk('vodka', 2), mk('kumys', 2)];
    f();
    f();
    over(dnes('pil') === 1, `dnešní pití je zapsané ${dnes('pil')}×`);
  }
}
// ——— ticho a spáči ———
{
  const { G } = nova('vorkuta', 82);
  G.floor = { b: G.city.blds[0], rooms: [], room: () => null };
  Object.assign(G.me, { moving: true, run: true });
  const spac: any = {
    id: 'sp',
    cin: 'spi',
    side: 'npc',
    npc: { f: 0, line: '' },
    path: [],
    dist: () => 1,
    x: 2,
    z: 2,
    place: bez,
    play: bez,
    face: bez,
    head: null
  };
  S.t = 1440 * 5 + 60;
  over(spiSe(), 'v jednu v noci se nespí');
  S.eq = { boty: { ...mk('valenky', 1), jm: 'domovoj' } } as any;
  over(dalekKrok(G) === 0, 'v Domovojových valenkách je krok slyšet');
  for (let i = 0; i < 300; i++) zij(G, spac);
  over(spac.cin === 'spi', 'neslyšný krok někoho probudil');
  S.eq = {};
  for (let i = 0; i < 300 && spac.cin; i++) zij(G, spac);
  over(!spac.cin, 'běh po bytě nikoho neprobudil');
  const ranni: any = { ...spac, cin: 'spi', npc: { f: 0, line: '', c: { vz: 10 } } },
    raneny: any = { ...spac, cin: 'spi', stune: true };
  S.t = 1440 * 5 + 361;
  G.me.moving = false;
  zij(G, ranni);
  zij(G, raneny);
  over(!ranni.cin && ranni.npc.c.vz === 10, 'ráno spí dál, nebo se za to zlobí');
  over(raneny.cin === 'spi', 'raněný vstal s ostatními');
}
// ——— plány: co už je rozebrané, to se naučí, jakmile to stačí ———
{
  const { G } = nova('vorkuta', 83),
    i = Object.keys(ITEMS).find(i => D.kPlanu(i)?.[1] === 3)!;
  S.stats = { ['roz:' + i]: 1 };
  D.dozrajiPlany(G);
  over(!S.plany.length, 'plán přišel po jednom kuse ze tří');
  S.umi = ['mecPlan'];
  D.dozrajiPlany(G);
  over(S.plany.length > 0 && D.kPlanu(i) === null, 'stačí jeden kus, plán pořád nikde');
  const n = S.plany.length;
  D.dozrajiPlany(G);
  over(S.plany.length === n, 'tentýž plán přišel dvakrát');
}
// ——— mechanik a vraky ———
for (const cls of ['mechanik', 'hornik']) {
  const { G } = dilna(84);
  S.cls = cls as any;
  G.naucPlan = (Hra.prototype as any).naucPlan;
  for (let i = 0; i < 3; i++) {
    const a = auto('uaz', 'u' + i, 'vorkuta', { st: 0, vrak: 1 });
    S.auta = [a];
    for (const [k, n] of V.cenaVraku(a)) add(S.store, mk(k, n));
    over(V.opravVrak(G, a) === 'ok', 'vrak nejde opravit');
  }
  over(S.plany.length === (cls === 'mechanik' ? 3 : 0), `${cls}: ze tří vraků ${S.plany.length} plánů`);
}

konec();

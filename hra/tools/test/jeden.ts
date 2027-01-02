// Jeden člověk je jeden, ať ho hráč potká kdekoliv. Kdo u něčeho padl, ten to nedokončil. A co ukazuje čára, karta nebo cena,
// to se taky stane: odstřelovač střílí po tom, na koho míří, a za stejný vlak se platí stejně, ať se klikalo jakkoliv.
import { nova, nacti, over, konec, bez, boj, osoba, auto, text, pocet } from './svet';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { zClovek, clovekTady, novyDen, ulozRance, zapomenLidi, type Npc } from '../../src/game/people';
import { novyClovek, uloz } from '../../src/game/lide';
import { diky } from '../../src/game/ukoly';
import { moznosti, odpovez } from '../../src/game/rozhovor';
import { moznostiDruh, odpovezDruh } from '../../src/game/druh';
import { jdePouzit, pouzijVec } from '../../src/game/pouziti';
import { vyfot } from '../../src/game/drobnosti';
import { smena } from '../../src/game/ulice';
import { coVyloz, jeZasoba, kolikVyloz, srovnej, vyloz } from '../../src/game/veci';
import { vejde } from '../../src/game/obchod';
import { cenaAuta, vykupAuta } from '../../src/game/doprava';
import { BYT_V, doCela, odpojLok, pripojLok, presun, vlakU } from '../../src/game/souprava';
import { cenaZmen, tunSt, upNatru } from '../../src/ui/tuning';
import { cenaNatru } from '../../src/game/tuning';
import { uc } from '../../src/game/vyvoj';
import { faktaStroje } from '../../src/ui/vlak';
import { CELA, NATER, naterV } from '../../src/data/nater';
import { SLOT, SLOTY, klidU, nocU } from '../../src/data/tuning';
import { E_SHUT } from '../../src/world/level';
import { ITEMS } from '../../src/data/items';
import { TJ } from '../../src/data/lide';
import { rng } from '../../src/core/rng';
import { S, add, kg, kusy, maxKg, mk, nastavNosit, val } from '../../src/core/state';

const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x)),
  denni = (n: Npc) => text([n.trait, n.lvl, n.goods, n.rub, n.mood, n.gave, n.thr, n.hot]);

// ——— člověk na dvou místech ———
for (let i = 0; i < 60; i++) {
  const { G } = nova('vorkuta', 4000 + i),
    c = novyClovek('vorkuta/s3' + i, rng(90 + i), 'sever');
  uloz(c);
  c.prani = c.pn = undefined;
  const venku = zClovek('s3' + i, c, 700 + i, i % 5 === 0);
  // co s ním hráč dneska udělal: koupil, dal, naučil se, smlouval
  venku.goods.push(kusy('hodinky', 1));
  if (i % 3) venku.goods.shift();
  venku.rub += 17;
  venku.mood = 1.4;
  venku.gave = 2;
  venku.thr = 0.08;
  Object.assign(venku.hot, { uc: 1, dar: 2 });
  const bylo = denni(venku);
  Object.assign(G, { units: [], street: [{ npc: venku, st: 'klid', x: 9, z: 9, dispose: bez }], floor: { y: 3 }, isHome: () => true });
  G.jednou = (Game.prototype as any).jednou;
  G.uDveri = () => [4, 4];
  G.npc = (n: Npc, p: number[], L: any[]) => (L.push({ npc: n, st: 'klid', x: p[0], z: p[1], dispose: bez }), L[L.length - 1]);
  S.ukoly = [{ id: 'u', kdo: c.id, hot: 1, k: 'vec', mesto: 'vorkuta', cs: '', ic: 'note' } as any];
  (Hra.prototype as any).rano.call(G);
  const host = G.units[0]?.npc as Npc;
  over(host?.c === c, `${i}: poděkovat nikdo nepřišel`);
  if (!host) continue;
  over(denni(host) === bylo, `${i}: na návštěvě je z něj někdo jiný\n  ${bylo}\n  ${denni(host)}`);
  over(!G.street.length, `${i}: stojí zároveň doma i na ulici`);
  // co se stane na návštěvě, to platí i zpátky na ulici, po zavření hry a jen do půlnoci
  host.rub -= 5;
  host.hot.sachy = 1;
  host.goods.pop();
  const po = denni(host),
    zas = zClovek('s3' + i, c, 700 + i, i % 5 === 0);
  over(denni(zas) === po, `${i}: na ulici zapomněl, co se dělo na návštěvě`);
  // druhý z nich nesmí přepsat zápis prvního, ani když ještě stojí na patře; koho hráč osloví, ten platí
  ulozRance();
  over(S.lide[c.id].dnes?.[2] === Math.round(host.rub), `${i}: uložil se jiný z obou`);
  zas.rub += 3;
  novyDen(host);
  over(host.rub === zas.rub, `${i}: oslovený na návštěvě neví o obchodu na ulici`);
  ulozRance();
  nacti();
  zapomenLidi();
  const nacteny = zClovek('jinde', S.lide[c.id], 5, i % 5 === 0);
  over(denni(nacteny) === denni(host), `${i}: po načtení je z něj někdo jiný`);
  S.t += 1440;
  const druhyDen = zClovek('dnes' + i, S.lide[c.id], 5, i % 5 === 0);
  over(!druhyDen.hot.uc && !druhyDen.hot.dar && !druhyDen.gave, `${i}: druhý den se na jiném místě chová jako včera`);
  novyDen(nacteny);
  over(!nacteny.hot.uc && !nacteny.hot.dar && nacteny.mood === 0, `${i}: včerejší „dnes už ne“ platí i dnes`);
}
{
  // kdo se dnes ukázal jinde, toho doma hráč nepotká s věcmi, které už prodal
  nova('vorkuta', 9);
  const doma = clovekTady('b1', 77);
  uloz(doma.c!);
  const host = zClovek('dik1', doma.c!, 3);
  host.rub = 1234;
  over(clovekTady('b1', 77).rub === 1234, 'doma má jiné peníze než na návštěvě');
  ulozRance();
  over(doma.c!.dnes?.[2] === 1234, 'zápis přepsal ten, kdo už tu není');
}
// ——— kdo stojí uvnitř, nezdrží toho dalšího ———
{
  nova('vorkuta', 10);
  const L = [1, 2, 3].map(i => {
    const c = novyClovek('vorkuta/s4' + i, rng(i), 'sever');
    uloz(c);
    return c;
  });
  S.ukoly = L.map(c => ({ id: c.id, kdo: c.id, hot: 1, k: 'vec', mesto: 'vorkuta', cs: '', ic: 'note' }) as any);
  for (let k = 0; k <= 3; k++) {
    const d = diky(L.slice(0, k).map(c => c.id));
    over(d?.c === L[k], `uvnitř ${k} lidí, přišel ${d?.c.name}`);
  }
}
// ——— co odpověď ukáže o povaze, to se zapíše. Kdo při řeči padl, ten nic nedostal ———
const TAJ = Object.keys(TJ).flatMap(k => (TJ as any)[k].o.map((o: string[]) => [k, 'taj:' + o[0]] as [string, string])),
  stav = () =>
    text([S.rub, S.dov, S.volby, S.umi, S.pasky, S.album, [S.plany, S.hrnec], S.mapy?.length, S.inv.reduce((a, s) => a + s.n, 0), S.stats.prosby]);
let rysu = 0;
for (let i = 0; i < 46; i++)
  for (const smrt of [false, true]) {
    const { G } = nova('vorkuta', 5000 + i);
    Object.assign(S, { dov: Object.fromEntries(Object.keys(S.dov).map(k => [k, 24.95])), stats: {}, lvl: 5, rub: 900 });
    G.poSmrti = () => S.hp <= 0;
    G.pass = (m: number) => {
      S.t += m;
      if (smrt) S.hp = 0;
    };
    Object.assign(G, {
      tip: () => 'Tip',
      drb: () => 'Drb',
      kdoTuJe: () => 'Nikdo',
      naNoze: bez,
      zmizi: bez,
      units: [],
      dejTip: () => 'tip',
      maTip: () => true
    });
    const c = novyClovek('vorkuta/s5' + i, rng(400 + i), 'sever');
    uloz(c);
    const [t, tid] = TAJ[i % TAJ.length];
    Object.assign(c, {
      taj: t,
      tajz: 1,
      vz: 60,
      zn: [],
      prani: (['hrob', 'spolecnost', 'vec', 'dluh'] as const)[i % 4],
      pn: ['', '', 'cokolada', '20'][i % 4] || undefined
    });
    const n = zClovek('s5' + i, c, 60 + i),
      u: any = { npc: n, crew: undefined, id: n.id, st: 'klid', head: null, play: bez, x: 3, z: 3 },
      zas = () =>
        ['vodka', 'caj', 'chleb', 'cokolada', 'sachy', 'harmonika', 'lopatka', 'penicilin'].forEach(x => pocet(S.inv, x) || add(S.inv, mk(x, 2)));
    n.goods.push(kusy('hodinky', 1), kusy('chleb', 3));
    G.units = [u];
    zas();
    const id0 = ['tip', 'novina', 'karty', 'vodka', 'caj', 'sachy', 'hudba', 'uc', 'recept', 'osobe', 'prani', 'okrast', 'dej:' + 'chleb', tid];
    for (const id of id0) {
      zas();
      S.hp = 90;
      if (n.gone) break;
      const jde = id.startsWith('taj:')
        ? !smrt
        : [...moznosti(G, u), ...moznosti(G, u, 'tlak'), ...moznosti(G, u, 'spolu'), ...moznosti(G, u, 'misto')].some(x => x.id === id && !x.off);
      if (!jde) continue;
      const pred = stav(),
        prani = c.prani,
        vlidne = c.vz;
      n.known = false;
      const o = odpovez(G, u, id);
      if (o.rys) {
        rysu++;
        over(c.zn.includes(o.rys) && n.known, `${id}: o povaze se ukázalo ${o.rys}, na kartě to není`);
        over(c.rysy.includes(o.rys), `${id}: ukázalo se ${o.rys}, a on takový není`);
      }
      if (!smrt || S.hp > 0) continue;
      const ted = stav(),
        a = JSON.parse(pred),
        b = JSON.parse(ted);
      over(text(a.slice(1, 8)) === text(b.slice(1, 8)), `${id}: po smrti se něco naučil\n  ${pred}\n  ${ted}`);
      over(b[0] <= a[0] && b[8] <= a[8] && b[9] === a[9] && c.prani === prani, `${id}: po smrti něco dostal\n  ${pred}\n  ${ted}`);
      over(c.vz <= vlidne || id === 'okrast', `${id}: po smrti ho má někdo radši`);
      if (id === 'karty') over(b[0] === a[0], `karty: nedohraná partie stála ${a[0] - b[0]} ₽`);
    }
  }
over(rysu > 60, `povaha se ukázala jen ${rysu}×`);
// totéž s parťákem
let recepty = 0;
for (let i = 0; i < 24; i++) {
  const { G } = nova('vorkuta', 5200 + i),
    q = osoba(G, 30 + i),
    k = novyClovek(q.id, rng(30 + i), 'sever');
  uloz(k);
  Object.assign(k, { prani: (['hrob', 'spolecnost'] as const)[i % 2] });
  S.parta = [q];
  Object.assign(S, { dov: Object.fromEntries(Object.keys(S.dov).map(k => [k, 24.95])), stats: {} });
  G.poSmrti = () => S.hp <= 0;
  G.pass = (m: number) => ((S.t += m), (S.hp = 0));
  Object.assign(G, { isHome: () => true, maTip: () => true });
  for (const x of ['vodka', 'caj', 'chleb', 'sachy', 'harmonika', 'lopatka']) add(S.inv, mk(x, 2));
  for (const id of ['prani', 'jak', 'osobe', 'recept', 'dej:chleb', 'caj', 'vodka', 'sachy', 'hudba']) {
    S.hp = 90;
    const umel = S.hrnec.length;
    if (id === 'recept') q.ver = Math.max(q.ver ?? 50, 60);
    if (
      !id.startsWith('dej:') &&
      ![...moznostiDruh(G, q), ...moznostiDruh(G, q, 'ptat'), ...moznostiDruh(G, q, 'spolu')].some(x => x.id === id && !x.off)
    )
      continue;
    const a = stav(),
      ver = q.ver,
      pr = k.prani;
    odpovezDruh(G, q, id);
    const [x, y] = [JSON.parse(a), JSON.parse(stav())];
    if (id === 'recept') recepty++;
    if (S.hp > 0) continue;
    over(S.hrnec.length === umel && !k.rec && !q.rec, `parťák ${id}: po smrti se hráč naučil jídlo`);
    over(text(x.slice(1, 8)) === text(y.slice(1, 8)) && y[8] <= x[8], `parťák ${id}: po smrti se něco naučil`);
    over((q.ver ?? 50) <= (ver ?? 50) + 1 && k.prani === pr, `parťák ${id}: po smrti ho má radši nebo je přání splněné`);
  }
}
over(recepty > 10, `na recept se zeptal jen ${recepty}×`);
// ——— věci z batohu: kdo u toho padl, nic nezískal; koho něco zachránilo, dostal všechno ———
for (const i of Object.keys(ITEMS))
  for (const smrt of [true, false]) {
    if (ITEMS[i].slot || !jdePouzit(mk(i, 1))) continue;
    const { G } = nova('vorkuta', 61);
    Object.assign(S, {
      dov: Object.fromEntries(Object.keys(S.dov).map(k => [k, 24.95])),
      stats: {},
      hp: 40,
      pasky: [],
      album: [],
      mapy: [],
      food: 30,
      water: 30
    });
    let xp = 0,
      kdo = 0;
    G.poSmrti = () => S.hp <= 0;
    G.xp = (n: number) => (S.hp > 0 ? (xp += n) : 0);
    G.pass = (m: number) => ((S.t += m), smrt && (S.hp = 0));
    for (const k of ['kazeta', 'noviny', 'dopis', 'mapaKraje', 'vyfot']) G[k] = (Hra.prototype as any)[k];
    Object.assign(G, {
      zpravaTrhu: () => '',
      dejTip: () => ((kdo += 1), 'tip'),
      hrajKazetu: bez,
      polozPast: bez,
      lure: bez,
      ryby: bez,
      adresat: bez
    });
    Object.assign(G, { npc: () => (kdo++, {}), lvl: { free: () => true }, occu: () => false, vyberNepritele: () => 'zlodej', volnyByt: () => null });
    G.view = { reveal: () => kdo++, rechunk: bez, prestav: bez };
    G.ui.radio = G.ui.hrnec = G.ui.rest = G.ui.pohled = bez;
    G.city = { ...G.city, blds: G.city.blds };
    S.inv = [mk(i, 1), mk('film', 2), mk('magnetofon', 1), mk('voda', 3)].map(s => add([], s));
    const s = S.inv.find(s => s.i === i)!,
      pred = stav(),
      ks = pocet(S.inv, i);
    try {
      pouzijVec(G, s);
    } catch (e) {
      over(false, `${i}: spadlo ${e}`);
      continue;
    }
    if (!smrt || S.hp > 0) continue;
    const a = JSON.parse(pred),
      b = JSON.parse(stav());
    over(text(a.slice(0, 8)) === text(b.slice(0, 8)) && !xp, `${i}: po smrti něco přibylo\n  ${pred}\n  ${text(b)}`);
    over(!kdo && !G.c.svet, `${i}: po smrti se ještě něco stalo`);
    if (['kniha', 'noviny', 'kazeta', 'deska'].includes(i)) over(pocet(S.inv, i) === ks, `${i}: nedočtené zmizelo`);
    if (i === 'fotak') over(pocet(S.inv, 'film') === 2, 'fotka, která se neposlala, stála film');
  }
{
  // a živý z toho pořád něco má
  const { G } = nova('vorkuta', 61);
  Object.assign(G, { poSmrti: () => false, xp: () => 0 });
  G.me = { ...G.me, px: G.city.blds[0].x, pz: G.city.blds[0].z, x: G.city.blds[0].x, z: G.city.blds[0].z };
  S.inv = [mk('kniha', 1), mk('film', 1)];
  const d = text(S.dov),
    r = S.rub;
  pouzijVec(G, S.inv[0]);
  over(text(S.dov) !== d && !pocet(S.inv, 'kniha'), 'kniha nic nenaučila');
  over(vyfot(G) && S.rub > r, 'redakce nezaplatila');
  // koho to složí při focení, ten nic neposlal a může to vyfotit znovu
  S.stats = {};
  S.volby = [];
  S.album = [];
  Object.assign(G, { pass: () => (S.hp = 0), poSmrti: () => S.hp <= 0 });
  const r2 = S.rub;
  for (const b of G.city.blds.slice(0, 6)) {
    Object.assign(G.me, { px: b.x, pz: b.z });
    S.hp = 50;
    over(!vyfot(G) && S.rub === r2 && !S.stats.fotky, 'fotka se poslala po smrti');
  }
  // a mrtvý se nic nenaučí, ať k tomu vede cokoliv
  S.hp = 0;
  const dov = text(S.dov);
  uc('var', 6);
  over(text(S.dov) === dov, 'mrtvý se něco naučil');
}
// ——— kdo přišel na světlici, počká jako ostatní, i když se hra zavře ———
let prislo = 0,
  znami = 0;
for (let i = 0; i < 60; i++) {
  const { G } = nova('vorkuta', 300 + i);
  Object.assign(G, { poSmrti: () => false, lvl: { free: () => true }, occu: () => false, vyberNepritele: () => 'zlodej', druzi: [], fight: bez });
  G.npc = (n: Npc, p: number[], L: any[]) => (L.push({ id: n.id, npc: n, x: p[0], z: p[1], st: 'klid', dispose: bez }), L[L.length - 1]);
  S.t = 1440 * 5 + 720;
  S.inv = [mk('svetlice', 1)];
  S.stret = { kdo: 'x', n: 0, m: 'nikde' } as any;
  pouzijVec(G, S.inv[0]);
  delete S.stret;
  const u = G.units[0];
  if (!u) continue;
  prislo++;
  const kdo = text([u.id, u.npc.name, u.npc.por, u.npc.trader, u.x, u.z]);
  // s někým z nich už hráč mluvil, takže ho zná jménem
  if (i % 3 === 0 && u.npc.c) {
    uloz(u.npc.c);
    S.cities.vorkuta.svet![0].c = u.npc.c.id;
    znami++;
  }
  nacti();
  zapomenLidi();
  const stuj = (posun: number, met = false) => {
    S.t += posun;
    const c = S.cities.vorkuta;
    if (met) c.met[u.id] = 1;
    Object.assign(G, { c, street: [], units: [] });
    G.ulSm = smena(G).k;
    (Game.prototype as any).poSvetlici.call(G);
    (Game.prototype as any).poSvetlici.call(G);
    return G.street as any[];
  };
  const L = stuj(3);
  over(L.length === 1, `${i}: po načtení tu na světlici stojí ${L.length} lidí`);
  if (L[0]) over(text([L[0].id, L[0].npc.name, L[0].npc.por, L[0].npc.trader, L[0].x, L[0].z]) === kdo, `${i}: po načtení přišel někdo jiný`);
  if (i % 2) over(!stuj(0, true).length, `${i}: koho hráč vyřídil, ten přišel znovu`);
  else over(!stuj(1440).length && !S.cities.vorkuta.svet, `${i}: druhý den pořád čeká`);
}
over(prislo > 8 && znami > 2, `na světlici přišlo jen ${prislo} lidí, známých ${znami}`);

// ——— vlak: pasti na můstcích, cena výzdoby a výkup ———
const PATRO = BYT_V.split('/').slice(0, 3).join('/');
for (const vag of [
  ['sluzba', 'spaci'],
  ['sluzba', 'spaci', 'nakladni'],
  ['nakladni', 'sluzba', 'spaci', 'jidelni']
])
  for (const t of ['past', 'mina'] as const)
    for (let z = 0; z < vag.length; z++)
      for (let na = 0; na < vag.length; na++) {
        if (z === na) continue;
        nova('vorkuta', 171995);
        const a = auto('parni', 'v', 'vorkuta', { vag: [...vag], nak: [kusy('uhli', 100)] });
        S.auta = [a];
        vlakU(a, 'vorkuta');
        const delka = vag.length * 14 + 10;
        a.ves.pasti = [];
        for (let x = 8; x < delka; x++) a.ves.pasti.push({ k: PATRO, x, z: 11, t });
        const n = a.ves.pasti.length,
          nak = text(a.nak);
        presun(a, z, na);
        const vPytli = Object.entries(a.ves.boxes as Record<string, any[]>)
          .filter(([k]) => k.startsWith('pytel'))
          .reduce((s, [, L]) => s + pocet(L, t), 0);
        over(text(a.nak) === nak, `${vag}: ${z}→${na}: past spadla do nákladu`);
        over(a.ves.pasti.length + vPytli === n, `${vag}: ${z}→${na}: pastí bylo ${n}, je ${a.ves.pasti.length} a ${vPytli} v pytli`);
      }
// výbava, kterou si stroj nese schovanou, se při výkupu počítá pokaždé a jen jednou
const UPY = ['stroj', 'nadrz', 'korba'].map(s => SLOT[s].L.map(d => d.id)),
  sady = (a: any): [string, number, string[]][] => {
    const o: [string, number, string[]][] = [],
      jdi = (t: string, st: number, q: any) => {
        for (; q; q = q.vl) if (q.up?.length) o.push([t, st, q.up]);
      };
    jdi(a.t, a.st, { up: a.up, vl: a.vl });
    for (const l of a.lok || []) jdi(l.t, l.st, l);
    return o;
  };
for (let i = 0; i < 160; i++) {
  nova('vorkuta', 171995);
  const r = rng(i),
    novy = (id: string, k: number): any =>
      auto(r.pick(['parni', 'vlak']), id, 'vorkuta', {
        st: r.int(40, 100),
        up: UPY.flatMap(L => L.slice(0, r.int(0, 3))).slice(0, k ? 9 : r.int(0, 9)),
        jm: 'J' + id
      });
  let a = novy('a', 1);
  const b = novy('b', 1);
  S.auta = [a, b];
  for (let krok = 0; krok < 7; krok++) {
    const druhy = (S.auta as any[]).find(x => x !== a);
    if (druhy) pripojLok(a, druhy);
    else if (r.ch(0.5)) doCela(a, 0);
    else odpojLok(a, 0, 'b' + krok);
    if (r.ch(0.3) && (S.auta as any[]).length > 1) a = r.pick(S.auta as any[]);
    for (const x of S.auta as any[]) {
      const hola = kopie(x),
        svlec = (q: any) => {
          for (; q; q = q.vl) q.up = [];
        };
      svlec(hola);
      (hola.lok || []).forEach(svlec);
      // nejnižší sazba je šest desetin, u stroje bez papírů míň
      const cena = sady(x).reduce((s, [t, st, up]) => s + (cenaAuta(t, st, up) - cenaAuta(t, st)), 0),
        dal = vykupAuta(x) - vykupAuta(hola);
      over(dal >= cena * 0.5 - 12 && dal <= cena + 12, `výkup ${i}/${krok}: výbava za ${Math.round(cena)} přidala ${dal}`);
    }
  }
}
// stejný vlak stojí stejně, ať se k němu hráč doklikal jakkoliv, a co na vlaku je, to se neplatí
const HOT = Object.keys(NATER).slice(0, 5),
  OZD = CELA.map(x => x.id).slice(0, 3);
for (let i = 0; i < 500; i++) {
  const r = rng(7000 + i),
    a = auto('parni', 'v', 'vorkuta', { vag: ['sluzba', 'spaci', 'nakladni'].slice(0, r.int(0, 3)) }),
    kde = () => r.pick(['', 'L', ...a.vag.map((_: any, i: number) => i)]) as any,
    klik = (q: any, k: any, id: string) => {
      q.kam = k;
      if (k === '') q.nat = {};
      q.nat[String(k)] = id;
    },
    zac = tunSt(a);
  for (let k = r.int(0, 3); k--;) klik(zac, kde(), r.pick(HOT));
  if (r.ch(0.4)) zac.celo = r.pick(OZD);
  a.up = upNatru(a, zac);
  over(cenaZmen(a, tunSt(a)) === 0, 'nic nezměněno, a platí se');
  const cile: Record<string, [number, string]> = {};
  for (let k = 0; k < 9; k++) {
    const q = tunSt(a);
    for (let m = r.int(1, 5); m--;) klik(q, kde(), r.pick([...HOT.slice(0, 2), '']));
    if (r.ch(0.4)) q.celo = r.pick(['', ...OZD]);
    const up = upNatru(a, q).slice().sort().join(),
      c = cenaZmen(a, q);
    if (up === a.up.slice().sort().join()) over(c === 0, `vlak zůstal, jak byl, a stojí to ${c}`);
    // nový kabát celého vlaku je jedna položka, za vagony pod ním se zvlášť neplatí
    const cely = tunSt(a);
    klik(cely, '', HOT[k % HOT.length]);
    if (naterV(a.up, '') !== HOT[k % HOT.length])
      over(
        cenaZmen(a, cely) === cenaNatru(a, '', HOT[k % HOT.length]),
        `celý vlak stojí ${cenaZmen(a, cely)}, podle ceníku ${cenaNatru(a, '', HOT[k % HOT.length])}`
      );
    if (cile[up]) over(cile[up][0] === c, `stejný vlak za ${cile[up][0]} a za ${c}: ${up}\n  ${cile[up][1]}\n  ${text(q)}\n  bylo ${a.up}`);
    cile[up] ||= [c, text(q)];
  }
}
{
  // přesně ta situace: rezavý vagon zůstal rezavý, platí se jen ozdoba
  const a = auto('parni', 'v', 'vorkuta', { vag: ['sluzba'], up: ['n0:rez'] }),
    q1 = tunSt(a),
    q2 = tunSt(a);
  q1.celo = q2.celo = OZD[0];
  q2.nat = { '': '', 0: 'rez' };
  over(cenaZmen(a, q1) === cenaZmen(a, q2) && upNatru(a, q1).sort().join() === upNatru(a, q2).sort().join(), 'stejná výzdoba za jinou cenu');
}
// karta řekne stav stroje, který se může porouchat, a proti čemu výbava chrání
for (const [celo, druhy] of [
  [100, 100],
  [100, 10],
  [10, 100],
  [72, 41]
]) {
  nova('vorkuta', 171995);
  const f = faktaStroje(auto('parni', 'v', 'vorkuta', { st: celo, lok: [{ t: 'parni', st: druhy, up: [] }] })).find(f => f[1] === 'stav')!;
  over(f[2] === `${celo} a ${druhy} %` && /v čele/.test(f[3]), `stav ${celo} a ${druhy}: karta říká ${f[2]}`);
}
over(faktaStroje(auto('parni')).find(f => f[1] === 'stav')![2] === '100 %', 'jedna lokomotiva: stav není jedno číslo');
for (const s of SLOTY)
  s.L.forEach((d, i) => {
    const up = s.L.slice(0, i + 1).map(x => x.id);
    if (nocU(up) < 1 || klidU(up) < 1) over(/opravené trati/i.test(d.t) && /noč|v noci/.test(d.t), `${d.cs}: neříká, kdy chrání`);
    if (s.id === 'kulomet') over(/rozbité trati/i.test(d.t), `${d.cs}: neříká, kde chrání`);
  });

// ——— souboj ———
const zazdi = (L: any, x: number, z: number, je: boolean) => (L.solid[L.i(x, z)] = je ? 1 : 0);
/** Chodba široká jedno pole od (2,3) do (10,3); odbočka u (4,4), dveře mezi 6 a 7. */
const chodba = (odbocka: boolean, dvere = false) => {
  const b = boj(),
    L = b.G.lvl;
  for (let z = 0; z < 7; z++) for (let x = 0; x < 20; x++) zazdi(L, x, z, !(z === 3 && x >= 2 && x <= 10) && !(odbocka && x === 4 && z === 4));
  if (dvere) {
    L.setEdge(7, 3, 'W', E_SHUT);
    L.doors.push({ x: 7, z: 3, side: 'W', open: false, kind: 'pokoj' });
  }
  Object.assign(b.G, { floor: { b: { id: 0 }, sec: 0, f: 1, y: 0 }, units: b.G.units, druzi: [] });
  b.f.krok = async (u: any, [x, z]: number[]) => {
    const e = L.doorAt(u.x, u.z, Math.sign(x - u.x), Math.sign(z - u.z));
    if (e && !e.open) ((e.open = true), L.setEdge(e.x, e.z, e.side, 0));
    u.x = x;
    u.z = z;
  };
  b.f.pustMe = async (u: any, [x, z]: number[]) => ((u.x = x), (u.z = z));
  return b;
};
for (const odbocka of [true, false])
  for (const dvere of [true, false])
    for (const lupic of ['', 'omracen', 'spi'])
      for (const spici of ['', 'plyn', 'omracen'])
        for (const x of [10, 5]) {
          const { G, f, postav } = chodba(odbocka, dvere),
            u = postav('lupic', x),
            n = postav('najemnik', 4);
          f.foes = [u];
          n.st = 'klid';
          if (lupic) u.fx[lupic] = 2;
          if (spici === 'plyn') n.spi = S.t + 90;
          else if (spici) n.fx.omracen = 2;
          await f.uhnou();
          const co = `chodba ${odbocka ? 's odbočkou' : 'bez odbočky'}${dvere ? ', dveře' : ''}, lupič na ${x} ${lupic}, soused ${spici}`,
            otevrene = dvere && G.lvl.doors.at(-1).open;
          over(Math.abs(u.x - x) <= 1, `${co}: lupič přeskočil z ${x} na ${u.x}`);
          if (lupic) over(u.x === x, `${co}: neschopný pohybu, a stojí na ${u.x}`);
          if (spici) over(n.x === 4 && n.z === 3, `${co}: ve spánku přešel na ${n.x},${n.z}`);
          over(!otevrene, `${co}: dveře se otevřely samy`);
          over(!(u.x === n.x && u.z === n.z) && !(n.x === 2 && n.z === 3), `${co}: stojí v sobě`);
          if (!spici && odbocka) over(n.z === 4, `${co}: soused neuhnul`);
          if (!spici && !odbocka && !lupic && x === 5) over(u.x === 4 && n.x === 5 && u.uhnul >= 1, `${co}: neprotáhli se kolem sebe`);
        }
// odstřelovač střílí jen po tom, na koho míří
for (const [ja, on, cil] of [
  [2, 4, 'druh'],
  [5, 4, 'druh'],
  [4, 2, 'ja'],
  [4, 5, 'ja']
] as const) {
  const { G, f, zapis, postav, parta } = boj();
  G.me.x = cil === 'ja' ? 3 : 2;
  const u = postav('snajpr', 12),
    m = parta(cil === 'ja' ? 2 : 4, 4);
  m.name = 'Jan Zkouška';
  G.units.push(m);
  const rany: any[] = [];
  Object.assign(f, { koho: undefined, strel: async (_: any, c: any) => void rany.push(c), zlomi: () => false, oslnen: () => false, kryt: () => 0 });
  delete f.koho;
  await f.foeTurn(u);
  const na = u.plan?.na;
  over(u.plan?.t === 'mir' && na === (cil === 'ja' ? G.me : m), `odstřelovač míří na někoho jiného: ${zapis}`);
  over(zapis.includes(cil === 'ja' ? 'Míří na tebe' : 'Míří na: Jan'), `co říká, nesedí: ${zapis}`);
  // než přijde na řadu, je nejblíž někdo jiný
  G.me.x = ja;
  m.x = on;
  await f.foeTurn(u);
  over(rany[0] === na, `mířil na ${cil}, trefil jiného`);
  // koho neuvidí, toho ztratil, a nikdo jiný ránu nedostane
  const { G: G2, f: f2, postav: p2, parta: q2, zapis: z2 } = boj(),
    v = p2('snajpr', 12),
    w = Object.assign(q2(4, 4), { name: 'Jan Zkouška' }),
    r2: any[] = [];
  G2.units.push(w);
  Object.assign(f2, { strel: async (_: any, c: any) => void r2.push(c), zlomi: () => false, oslnen: () => false, kryt: () => 0 });
  v.plan = { t: 'mir', x: 4, z: 4, na: w };
  w.st = 'mrtvy';
  f2.mates = [];
  v.foe = { ...v.foe, ap: 5 };
  await f2.foeTurn(v);
  over(!r2.length && z2.includes('Ztratil cíl'), `cíl leží, ránu dostal jiný: ${z2}`);
}
// kdo vstává, nestoupne si do hráče, a když nemá kam, nic to nestojí
for (let dx = -1; dx <= 1; dx++)
  for (let dz = -1; dz <= 1; dz++) {
    if (!dx && !dz) continue;
    const { G, f, postav, parta } = boj(),
      m = parta(G.me.x + 1 + dx, G.me.z + dz);
    f.mates = [];
    f.down = [m];
    m.st = 'mrtvy';
    const pes = postav('pes', m.x, m.z),
      kam = f.kdeVstane(m);
    over(kam && !(kam[0] === G.me.x && kam[1] === G.me.z) && !(kam[0] === pes.x && kam[1] === pes.z), `vstává na obsazené pole ${kam}`);
    for (let z = 0; z < 7; z++)
      for (let x = 0; x < 20; x++) if (!(x === G.me.x && z === G.me.z) && !(x === m.x && z === m.z)) zazdi(G.lvl, x, z, true);
    over(!f.kdeVstane(m), 'vedle je volný jen hráč, a přesto vstane');
  }
// co drží do konce boje, to s ním končí
{
  const { G, f, postav } = boj(),
    u = postav('medved', 4);
  Object.assign(u, { prib: true, slow: 4 });
  G.me.slow = 2;
  Object.assign(f, { poBoji: bez, over: false, ef: { ...f.ef, konec: bez } });
  G.poBoji = G.poStretu = null;
  G.poBoji = bez;
  try {
    f.end('Jsi pryč');
  } catch {}
  over(!u.prib && !u.slow && !G.me.slow, `po boji zůstalo: přibitý ${u.prib}, zpomalený ${u.slow}`);
  u.prib = true;
  f.foes = [];
  f.pridej(u);
  over(!u.prib, 'do dalšího boje šel přibitý');
}
// koho hráč zahnal do kouta, ten nezmizí hned; kdo má kam utéct, ten v domě uteče
for (const dum of [true, false])
  for (const kout of [true, false]) {
    const { G, f, postav } = boj(),
      u = postav('lupic', 3);
    let pryc = 0;
    f.odejde = () => pryc++;
    if (kout) for (let z = 0; z < 7; z++) for (let x = 0; x < 20; x++) if (!(z === 3 && (x === 2 || x === 3))) zazdi(G.lvl, x, z, true);
    G.floor = dum ? {} : null;
    u.uteka = true;
    u.behu = 0;
    const kol: number[] = [];
    for (let i = 1; i <= 3; i++) {
      await f.prchni(u, 3);
      if (pryc) {
        kol.push(i);
        break;
      }
    }
    over(kout ? kol[0] === 3 : dum ? kol[0] === 1 : kol[0] > 0, `${dum ? 'dům' : 'ulice'}, ${kout ? 'v koutě' : 'volno'}: zmizel v kole ${kol[0]}`);
  }

// ——— batoh: vzácná nahrávka není běžná kazeta ———
for (const poradi of [0, 1])
  for (const n of [1, 2, 3]) {
    nova('vorkuta', 5);
    const V = kusy('kazeta', 1),
      B = kusy('kazeta', 2);
    V.u = ['ural'];
    S.store = poradi ? [V, B] : [B, V];
    nastavNosit('kazeta', n);
    const r = srovnej();
    over(!S.inv.some(s => s.u?.length) && S.store.some(s => s.u?.[0] === 'ural'), 'srovnání vzalo vzácnou nahrávku');
    over(pocet(S.inv, 'kazeta') === Math.min(2, n), `chtěl jich ${n}, má ${pocet(S.inv, 'kazeta')}`);
    over(n < 3 ? !r.chybi.length : r.chybi[0]?.[1] === 1, `chybí ${text(r.chybi)}`);
    // a z batohu se sama neuklidí
    S.inv.push({ ...V, u: ['sever'] });
    nastavNosit('kazeta', 0);
    srovnej();
    over(
      S.inv.some(s => s.u?.[0] === 'sever'),
      'vzácná nahrávka se uklidila sama'
    );
  }

// ——— batoh: srovnání nikdy nepřetíží, a o každém kusu, který schází, řekne, proč schází ———
{
  const V = Object.keys(ITEMS).filter(i => !ITEMS[i].slot && ITEMS[i].kg > 0 && ITEMS[i].stack !== 1),
    r = rng(78);
  let tezkych = 0,
    chybelo = 0;
  for (let h = 0; h < 250; h++) {
    nova('vorkuta', 5);
    S.inv = [];
    S.store = [];
    S.nosit = {};
    const chci: Record<string, number> = {};
    for (const i of r.shuf(V).slice(0, r.int(1, 7))) {
      chci[i] = r.int(1, 24);
      nastavNosit(i, chci[i]);
      if (r.ch(0.8)) add(S.store, kusy(i, r.int(1, 30)));
      if (r.ch(0.3)) add(S.inv, kusy(i, r.int(1, 30)));
    }
    const melo = kg(),
      vse = (i: string) => pocet(S.inv, i) + pocet(S.store, i),
      bylo = Object.fromEntries(Object.keys(chci).map(i => [i, vse(i)])),
      q = srovnej();
    over(kg() <= Math.max(melo, maxKg()) + 1e-6, `srovnání naložilo ${kg()} kg, unese ${maxKg()} (předtím ${melo})`);
    for (const [i, n] of Object.entries(chci)) {
      const ma = pocet(S.inv, i),
        ch = q.chybi.find(x => x[0] === i)?.[1] || 0,
        tz = q.tezke.find(x => x[0] === i)?.[1] || 0;
      if (!jeZasoba(kusy(i, 1))) continue;
      over(vse(i) === bylo[i], `${i}: bylo ${bylo[i]}, je ${vse(i)}`);
      over(ma + ch + tz === n, `${i}: chce ${n}, má ${ma}, není ${ch}, neunese ${tz}`);
      over(ch === Math.max(0, n - bylo[i]), `${i}: ve skladu nebylo ${Math.max(0, n - bylo[i])}, hra říká ${ch}`);
      // co zůstalo kvůli váze, to by se opravdu nevešlo ani jedno
      over(!tz || kg() + ITEMS[i].kg > maxKg() + 1e-6, `${i}: zůstalo ${tz}×, a ještě jeden by unesl`);
      if (tz) tezkych++;
      if (ch) chybelo++;
    }
  }
  over(tezkych > 30 && chybelo > 30, `váha zastavila ${tezkych}×, chybělo ${chybelo}×`);
}
// ——— co chybí, se hráč dozví hned při příchodu, a podruhé totéž ne ———
{
  const G: any = nova('vorkuta', 5).G,
    T: string[] = [],
    prisel = () => {
      T.length = 0;
      (Game.prototype as any).srovnat.call(G);
      return T.join(' | ');
    };
  G.ui.toast = (t: string) => void T.push(t);
  S.inv = [];
  S.store = [];
  S.nosit = {};
  nastavNosit('obvaz', 2);
  over(/Ve skladu není: 2× /.test(prisel()), `bez obvazů přišel potichu: „${T}“`);
  over(prisel() === '', `podruhé totéž: „${T}“`);
  add(S.inv, kusy('srot', 1));
  over(/uklizeno 1/.test(prisel()) && !/není/.test(T.join()), `se šrotem: „${T}“`);
  add(S.store, kusy('obvaz', 1));
  over(/doplněno 1/.test(prisel()) && /Ve skladu není: /.test(T.join()), `s jedním obvazem: „${T}“`);
  add(S.store, kusy('obvaz', 1));
  over(/doplněno 1/.test(prisel()) && !/není/.test(T.join()), `se všemi: „${T}“`);
  S.inv = [];
  over(/Ve skladu není: 2× /.test(prisel()), `znovu bez obvazů: „${T}“`);
}
// ——— když se do vozu nevejde všechno, jede to, co je v seznamu první, a hra předem řekne co ———
{
  const Z = ['ak', 'svd', 'mosin', 'ppsh', 'pila', 'prkna', 'cihly', 'benzin'].filter(i => ITEMS[i]),
    r = rng(79);
  let castecne = 0;
  for (let h = 0; h < 120; h++) {
    nova('vorkuta', 5);
    const a = auto('kolo', 'vorkuta');
    S.auta = [a] as any;
    S.inv = r
      .shuf(Z)
      .slice(0, r.int(2, 5))
      .map(i => kusy(i, ITEMS[i].slot ? 1 : r.int(1, 6)));
    const videt = [...S.inv].sort((x, y) => val(y) - val(x)),
      slib = coVyloz(a.id, videt).map(([s, n]) => `${s.i} ${n}`),
      vseho = S.inv.reduce((n, s) => n + s.n, 0);
    over(kolikVyloz(a.id, videt) === coVyloz(a.id, videt).reduce((n, q) => n + q[1], 0), 'dva různé počty');
    const prvni = videt.find(s => vejde(a.id, s.i, s) >= 1)?.i,
      { dal } = vyloz(a.id, videt);
    over(
      a.nak
        .map((s: any) => `${s.i} ${s.n}`)
        .sort()
        .join() === slib.slice().sort().join(),
      `slíbeno ${slib}, naloženo ${a.nak.map((s: any) => `${s.i} ${s.n}`)}`
    );
    if (dal < vseho) castecne++;
    over(!prvni || a.nak.some((s: any) => s.i === prvni), `první v seznamu je ${prvni}, jede ${a.nak.map((s: any) => s.i)}`);
  }
  over(castecne > 40, `plno bylo jen ${castecne}×`);
}
konec();

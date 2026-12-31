// Peníze a kořist: co hráč vzal zpátky, to se nestalo; co jen viděl na pultu, to nenašel; z jednoho chlapa není
// dvakrát totéž; a kde se má najít to nejlepší.
import { blahoM } from '../../src/data/bohatstvi';
import '../../src/game/obdobi';
import { Game } from '../../src/game/game';
import { POV } from '../../src/data/postava';
import { okoli, semeno } from '../../src/data/mista';
import { MESTO } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { JMENA } from '../../src/data/pojmenovane';
import { FOES } from '../../src/data/rules';
import { KRAJ, KRAJE } from '../../src/data/kraje';
import { velikost, zapomen } from '../../src/game/mesto';
import { S, setS, newSave, cityS, mk, has, srovnej, dayN, type St } from '../../src/core/state';
import * as O from '../../src/game/obchod';
import { pojmenovana, ziskana } from '../../src/game/nalezy';
import { korist } from '../../src/game/combat';
import { denDvoru, MIN_DEN, volnoV, zapisTok } from '../../src/game/dvory';
import { denOsad, vynosOsady, zaPrebytek } from '../../src/game/osady';
import { prijdou } from '../../src/game/prespolni';
import { RADKY } from '../../src/ui/trh';
import { rng } from '../../src/core/rng';
import type { P2 } from '../../src/world/level';
import { odjinud } from '../../src/game/dalsikraj';
import { makeEstate } from '../../src/world/estate';
import { Yard } from '../../src/game/yard';
import { srovnej as srovnejDen } from '../../src/game/noviny';
let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 25 && console.log('CHYBA ' + t)));
const G: any = {
  get c() {
    return cityS();
  },
  ui: { toast() {}, hud() {} },
  power: () => 1,
  haldyU: () => []
};
for (const k of ['xp', 'save', 'checkGoals']) G[k] = () => {};
const mesto = (id: string, seed: number, prvni?: boolean): any =>
  Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), ...(prvni ? { prvni } : {}) } as any);
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m) } as any);
function nova(id: string, seed = 777) {
  setS(null as any);
  semeno(seed);
  const c = mesto(id, seed, true);
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar: {}, rod: MESTO[id].kraj, str: [], a: { ...POV.hornik.a } } as any, seed, id, c);
  S.uvod = undefined as any;
  S.inv = [];
  return cityS();
}
const otisk = () => {
  const x = O.svaz();
  return JSON.stringify([
    Array.from(x.s, v => Math.round(v * 1e4)),
    Array.from(x.m, v => Math.round(v * 1e6)),
    Math.round(S.rub * 10),
    Math.round((cityS().ucet || 0) * 10),
    Math.round((cityS().kasa || 0) * 10),
    S.stats.prodano || 0,
    Math.round((S.dov.obc || 0) * 100),
    S.cv.trh?.[1] || 0,
    S.inv.map(s => [s.i, s.n]).sort(),
    S.store.map(s => [s.i, s.n]).sort()
  ]);
};

// ——— vzít zpátky ———
for (const id of ['vorkuta', 'inta', 'saratov', 'nachodka'].filter(i => MESTO[i]))
  for (const [i, kusu] of [
    ['srot', 80],
    ['ocel', 12],
    ['uhli', 40],
    ['hodinky', 2],
    ['drevo', 1],
    ['kanystr', 3]
  ] as [string, number][])
    for (const naraz of [true, false]) {
      nova(id);
      S.rub = 50;
      S.store = [mk(i, 1)];
      S.store[0].n = kusu + 5;
      (cityS() as any).own = ['x'];
      // první prodej jen zahřeje počítadla, ať se porovnává běžný stav
      O.prodat(G, S.store[0], 1, 'sklad');
      const pred = otisk(),
        s = S.store.find(q => q.i === i)!;
      let P: O.Prodano | null = null;
      for (let k = 0; k < (naraz ? 1 : 4); k++) {
        const m = naraz ? kusu : Math.min(1 + k, s.n - 1);
        if (m < 1) continue;
        const p: O.Prodano = { s: { ...s, n: m }, c: 0, kam: 'sklad' };
        p.c = O.prodat(G, s, m, 'sklad', p);
        if (P) O.slejProdej(P, p);
        else P = p;
      }
      over(P && P.c > 0 && otisk() !== pred, `${id} ${i}: prodej nic nezměnil`);
      over(O.vratProdej(G, P!), `${id} ${i}: nešlo vzít zpátky`);
      over(otisk() === pred, `${id} ${i} ${naraz ? 'naráz' : 'po kusech'}: po vrácení není všechno jako před prodejem`);
    }
const prodejK = (s: St, m: number, kam: O.Kam) => {
  const p: O.Prodano = { s: { ...s, n: m }, c: 0, kam };
  O.predProdejem(p);
  p.c = O.prodat(G, s, m, kam, p);
  return p;
};
{
  // co hráč mezitím koupil za sraženou cenu, tím prodej potvrdil; jiné zboží mu ve vrácení nebrání
  const sklad = () => {
    nova('vorkuta');
    S.rub = 5000;
    S.store = [{ i: 'srot', n: 90 }];
    (cityS() as any).own = ['x'];
  };
  sklad();
  let p = prodejK(S.store[0], 80, 'sklad');
  const k = O.koupit(G, 'ocel', 3, 'batoh'),
    po = otisk();
  over(k > 0 && !O.jdeVratit(p) && O.vratNejde(p) === 'plati' && !O.vratProdej(G, p) && otisk() === po, 'po nákupu stejného druhu šel prodej vrátit');
  p = prodejK(S.store[0], 5, 'sklad');
  over(O.jdeVratit(p) && O.vratProdej(G, p), 'nový prodej po nákupu nešel vrátit');
  sklad();
  const x = O.svaz(),
    s0 = [...x.s];
  p = prodejK(S.store[0], 80, 'sklad');
  const s1 = [...x.s],
    u = O.koupit(G, 'uhli', 3, 'batoh'),
    s2 = [...x.s];
  over(u > 0 && O.vratProdej(G, p), 'nákup jiného zboží zavřel vrácení');
  over(
    x.s.every((v, j) => Math.abs(v - (s0[j] + s2[j] - s1[j])) < 1e-3),
    'nákup mezi prodejem a vrácením se ztratil'
  );
  // neúspěšný nákup nic nezavírá
  sklad();
  p = prodejK(S.store[0], 80, 'sklad');
  S.rub = p.c;
  over(!O.koupit(G, 'ocel', 9999, 'batoh') || !O.jdeVratit(p), 'nákup proběhl a prodej jde vrátit');
  sklad();
  p = prodejK(S.store[0], 10, 'sklad');
  S.rub = 0;
  over(!O.koupit(G, 'ocel', 1, 'batoh') && O.vratNejde(p) === 'penize', 'nákup bez peněz zavřel vrácení');
}
// auto se vrácením nepřetíží, a co v něm bylo předtím, se vrátí vždycky
for (const t of ['ural', 'ziguli', 'kolo']) {
  nova('vorkuta');
  S.rub = 90000;
  const a: any = { id: 'a1', t, kde: 'vorkuta', st: 90, up: [], nak: [] };
  S.auta = [a];
  a.nak.push({ i: 'srot', n: O.vejde('a1', 'srot') });
  let p = prodejK(a.nak[0], a.nak[0].n, 'a1');
  O.koupit(G, 'uhli', O.vejde('a1', 'uhli'), 'a1');
  const plno = O.naplneno(a.nak),
    r0 = S.rub;
  over(
    O.vratNejde(p) === 'misto' && !O.vratProdej(G, p) && S.rub === r0 && O.naplneno(a.nak) === plno && plno <= O.kapacita(a) + 1e-6,
    `${t}: vrácení přetížilo auto`
  );
  a.nak = [{ i: 'srot', n: 999 }];
  p = prodejK(a.nak[0], 999, 'a1');
  over(O.vratProdej(G, p) && a.nak[0].n === 999, `${t}: plné auto nejde vrátit, jak bylo`);
}
// ať se u jednoho pultu prodává, kupuje a vrací jakkoliv, bez práce se nevydělá
{
  const druhy = RADKY.map(z => z.i)
    .concat('srot', 'olovo', 'kanystr')
    .filter((i, k, L) => ITEMS[i] && L.indexOf(i) === k);
  let nej = 0;
  for (const { start } of KRAJE)
    for (let k = 0; k < 24; k++) {
      nova(start, 100 + k);
      (cityS() as any).own = ['x'];
      S.svit = { [start]: 1 } as any;
      S.dov.obc = k % 3 === 0 ? 100 : 0;
      S.rub = 4000;
      const r = rng(start + k),
        mel = Object.fromEntries(druhy.map(i => [i, 40 + Math.floor(r() * 160)]));
      S.store = druhy.map(i => ({ i, n: mel[i] }));
      const Z: O.Prodano[] = [],
        mam = (i: string) => has(S.store, i);
      // nejdřív náhodně, a pokaždé zkusí i to nejvýhodnější: prodat hromadu, koupit příbuzné, vzít zpátky
      for (let q = 0; q < 60; q++) {
        const i = druhy[Math.floor(r() * druhy.length)],
          pribuzne = druhy.filter(j => ITEMS[j].zb === ITEMS[i].zb),
          s = S.store.find(s => s.i === i);
        if (s && r() < 0.6) {
          const p = prodejK(s, r() < 0.5 ? s.n : 1 + Math.floor(r() * s.n), 'sklad');
          if (p.c) Z.push(p);
        }
        if (r() < 0.7) O.koupit(G, pribuzne[Math.floor(r() * pribuzne.length)], 1 + Math.floor(r() * 30), 'sklad');
        if (r() < 0.6 && Z.length) {
          const p = Z[Z.length - 1];
          if (!O.jdeVratit(p) || O.vratProdej(G, p)) Z.pop();
        }
      }
      while (Z.length && O.vratProdej(G, Z[Z.length - 1])) Z.pop();
      // a teď zpátky na to, s čím přišel
      for (const i of druhy) {
        const s = S.store.find(s => s.i === i);
        if (s && mam(i) > mel[i]) O.prodat(G, s, mam(i) - mel[i], 'sklad');
      }
      // co prodal a nemá, to dokoupí; co už na trhu není, stojí tolik, za kolik by to teď koupil
      let chybi = 0;
      S.rub += 1e5;
      for (const i of druhy) {
        if (mam(i) < mel[i]) O.koupit(G, i, mel[i] - mam(i), 'sklad');
        if (mam(i) < mel[i]) chybi += O.cenaKoupe(i, mel[i] - mam(i));
      }
      S.rub -= 1e5;
      const zisk = S.rub - 4000 - chybi;
      nej = Math.max(nej, zisk);
      over(zisk < 12, `${start} ${k}: u pultu vydělal ${zisk.toFixed(0)} ₽ bez práce`);
    }
  if (process.env.UKAZ) console.log('nejvyšší zisk u pultu', nej.toFixed(1));
}

// ——— pojmenované věci ———
const VSE = JMENA.filter(j => !j.sef).map(j => j.id),
  naslo = () => VSE.filter(i => S.stats['jm:' + i]),
  naPultech = () => Object.values(S.cities).flatMap(c => [...(c.pult?.L || []), ...(c.regal?.L || [])].flatMap(x => x.s.jm || []));
{
  nova('vorkuta', 5);
  S.dov.obc = 100;
  S.pov['f:koop'] = 100;
  S.pov['f:armada'] = 100;
  let videl = 0;
  for (let d = 0; d < 400; d++) {
    S.t = d * 1440 + 600;
    O.podPultem();
    O.regal();
    const P = naPultech();
    videl += P.length ? 1 : 0;
    over(new Set(P).size === P.length, 'dva obchodníci mají tutéž věc');
  }
  over(videl > 20 && !naslo().length && !S.stats.jmenovane, `prohlížení pultu (${videl}×) něco označilo za nalezené`);
  // koupí je jeho, a podruhé ji nikdo nemá
  for (let d = 400; !naPultech().length; d++) ((S.t = d * 1440 + 600), O.podPultem(), O.regal());
  const c = cityS(),
    zR = c.regal!.L.some((x: any) => x.s.jm),
    x = [...c.regal!.L, ...c.pult!.L].find((x: any) => x.s.jm) as any;
  S.rub = 1e6;
  over(zR ? O.koupRegal(G, x, 'batoh') === 'ok' : ['ok', 'hlidka'].includes(O.koupPult(G, x, 'batoh')), 'pojmenovanou věc nešlo koupit');
  over(naslo().join() === x.s.jm && S.stats.jmenovane === 1 && !naPultech().includes(x.s.jm), 'koupená věc není zapsaná právě jednou');
  // jinde vyložená nabídka: tři dny ji nikdo jiný nenajde, pak zase ano, i když se tam hráč nevrátil
  const j = VSE.find(i => i !== x.s.jm)!;
  S.cities.inta = { ...mesto('inta', 5), pult: { den: dayN(), L: [{ s: { ...mk('nuz'), jm: j }, c: 5 }] } };
  c.pult = c.regal = undefined as any;
  const vyber = () => {
    const o = new Set<string>();
    for (let k = 0; k < 900; k++) {
      const s = pojmenovana('sever', 1, true);
      if (s) o.add(s.jm!);
    }
    return o;
  };
  over(!vyber().has(j), 'věc z cizího pultu padla i jinde');
  S.t += 3 * 1440;
  over(vyber().has(j), 'prošlá nabídka v cizím městě drží věc dál');
  // když zbývá jen to, co leží na pultu, dostane ji ten, kdo ji našel, a obchodníkovi zmizí
  S.cities.inta.pult.den = dayN();
  for (const i of VSE) if (i !== j) ziskana(i);
  const s = pojmenovana('sever', 1);
  over(s?.jm === j && !S.cities.inta.pult.L.length && naslo().length === VSE.length, 'nález nemá přednost před pultem');
  over(!pojmenovana('sever', 1), 'z prázdného světa ještě něco padlo');
}
{
  // starší hra: na pultu leží věc, která už platí za nalezenou
  nova('vorkuta', 6);
  const [a, b] = VSE;
  S.stats['jm:' + a] = S.stats['jm:' + b] = 1;
  S.stats.jmenovane = 2;
  cityS().pult = { den: 1, L: [{ s: { ...mk('nuz'), jm: a }, c: 9 }] } as any;
  const q = srovnej(JSON.parse(JSON.stringify(S)))!;
  over(
    !q.stats['jm:' + a] && q.stats['jm:' + b] === 1 && q.stats.jmenovane === 1 && q.cities.vorkuta.pult!.L.length === 1,
    'starší hra: neprodaná věc zůstala zapsaná'
  );
  const r = srovnej(JSON.parse(JSON.stringify(q)))!;
  over(r.stats.jmenovane === 1, 'druhé načtení ubralo další nález');
}

// ——— co má u sebe jeden chlap ———
nova('vorkuta', 7);
for (const f of Object.values(FOES)) {
  if (!f.loot?.length) continue;
  for (const l of f.look || [{}]) {
    const h = (l as any).hand as string | undefined,
      zbran = h && ITEMS[h]?.dmg && ITEMS[h].slot ? h : '';
    let dve = 0,
      ma = 0;
    for (let k = 0; k < 500; k++) {
      const L = korist(G, { foe: f, a: { look: l }, st: {} } as any),
        Z = L.filter(s => ITEMS[s.i].slot && ITEMS[s.i].dmg && !s.jm).map(s => s.i);
      if (new Set(Z).size !== Z.length) dve++;
      if (zbran && Z.includes(zbran)) ma++;
    }
    over(f.id.startsWith('sef_') || !dve, `${f.id}: ${dve}× dvě stejné zbraně`);
    over(!zbran || ma === 500, `${f.id}: zbraň z ruky zmizela (${ma} z 500)`);
  }
}
{
  // ukradený samopal se vrátí, i když má chlap stejný
  const f = Object.values(FOES).find(f => (f.look as any[])?.some(l => l.hand === 'samopal') && f.loot.some(x => x[0] === 'samopal'))!,
    muj = { ...mk('samopal'), o: 99, jm: undefined, up: ['x'] } as St;
  for (let k = 0; k < 200; k++) {
    const L = korist(G, { foe: f, a: { look: { hand: 'samopal' } }, lup: muj, st: {} } as any);
    over(
      L.some(s => s.up?.[0] === 'x'),
      'ukradená zbraň se nevrátila'
    );
  }
}

// ——— co se najde v bytě ———
{
  const roll = Game.prototype.roll as any,
    podil = (danger: number, tbl: string, opt: any = {}) => {
      nova('vorkuta', 9);
      cityS().danger = danger;
      let q3 = 0,
        vse = 0,
        q2 = 0;
      const fl = {
          theme: opt.theme || 'rodina',
          /* stejně bohatý jako město, ať se srovnává jen zámek */ brick: !!opt.brick,
          bl: 2 + 2 * blahoM('vorkuta')
        },
        F = { f: 2, b: { id: 5, kind: opt.kind || 'p5' }, sec: 0, byty: opt.kind ? false : true, rooms: [{ flat: 1 }], flat: () => fl };
      if (opt.muj) (cityS() as any).own = ['5/0/2/1'];
      S.stats.prohledano = 999;
      for (let k = 0; k < 9000; k++)
        for (const s of roll.call({ c: cityS(), floor: F }, { tbl, room: 0, kind: 'x' }) as St[])
          if (ITEMS[s.i].slot && !s.jm) (vse++, (s.q || 0) >= 3 && q3++, (s.q || 0) >= 2 && q2++);
      return { q3: q3 / vse, q2: q2 / vse, vse };
    },
    a1 = podil(1, 'satnik'),
    zed = podil(1, 'satnik', { brick: true }),
    kufr = podil(1, 'zbrane'),
    kufr0 = podil(1, 'zbrane', { kind: 'skola' }),
    a4 = podil(4, 'satnik'),
    z4 = podil(4, 'satnik', { brick: true }),
    skola = podil(1, 'satnik', { kind: 'skola' });
  // zazděný byt nikdo neprohledal: je v něm víc než ve stejném, který zůstal otevřený, ať je město jakékoliv
  const mezi = (x: number, od: number, po: number, co: string) => over(x > od && x < po, `${co}: ${x.toFixed(2)}, má být ${od} až ${po}`);
  mezi(a1.q3 / zed.q3, 0.5, 0.85, 'dovoz v obyčejném bytě proti zazděnému');
  mezi(a1.q2 / zed.q2, 0.7, 0.97, 'nedostatkové věci v obyčejném bytě proti zazděnému');
  mezi(a4.q3 / z4.q3, 0.5, 0.88, 'silné město: dovoz v obyčejném bytě proti zazděnému');
  // škola je chudší než zazděný byt, na skříni se zbraněmi záleží víc než na domě
  mezi(skola.q3 / zed.q3, 0.25, 0.8, 'dovoz ve škole proti zazděnému bytu');
  mezi(kufr.q3 / kufr0.q3, 0.8, 1.7, 'skříň se zbraněmi v bytě proti škole');
}

// ——— pod pultem ———
{
  const sance = (nastav: () => void) => {
    let t = 0;
    nova('vorkuta', 1000);
    nastav();
    for (let k = 0; k < 900; k++) {
      S.seed = 1000 + k;
      cityS().pult = undefined as any;
      if (O.podPultem().L.some(x => !x.s.jm && ['svd', 'kulomet', 'pancir'].includes(x.s.i))) t++;
    }
    return t / 900;
  };
  const doma = () => (((cityS() as any).own = ['x']), ((S as any).domov = 'vorkuta')),
    tma = sance(() => {}),
    silne = sance(() => (cityS().danger = 5)),
    svit = sance(() => ((S.svit ||= {}).vorkuta = 1 as any));
  over(tma > 0.02 && tma < 0.1, `ve tmě má mít těžkou zbraň asi 6 % nabídek, má ${(tma * 100).toFixed(1)} %`);
  over(silne > 0.15 && Math.abs(silne - svit) < 0.06, `rozsvícené a silné město: ${(svit * 100).toFixed(1)} a ${(silne * 100).toFixed(1)} %`);
  nova('vorkuta');
  doma();
  S.mapaD = { sever: 1 } as any;
  over(odjinud() === 0 && O.silaPultu() < 1, 'domov bez věci od sousedů má plný pult');
  S.mapaD = { sever: 1, stred: 5 } as any;
  over(O.silaPultu() < 1, 'pult je plný, i když domů nikdo nic nepřivezl');
  S.mapaD = { sever: 1, stred: 5, pr: 5 } as any;
  over(odjinud() === 1 && O.silaPultu() === 1, 'věc od sousedů doma pult nezlepšila');
  S.cities.inta = mesto('inta', 777);
  over(O.silaPultu(S.cities.inta) < 1, 'věc od sousedů zlepšila i cizí pult');
  // co už na pultu leží, to se nepřelosuje
  const P = O.podPultem();
  S.mapaD = { sever: 1 } as any;
  over(O.podPultem() === P, 'nabídka se přelosovala');
}

// ——— přebytky ze dvorů ———
over(zaPrebytek(30) === 30 && zaPrebytek(40) === 40 && zaPrebytek(80) === 50 && Math.abs(zaPrebytek(172.8) - 73.2) < 1e-9, 'sazba za přebytek');
// malá hromada jako dřív, obrovská skoro nic navíc: přidat se vždycky vyplatí, ale zbohatne se obchodem
for (let x = 100; x < 4e6; x *= 1.37) {
  const y = zaPrebytek(x);
  over(zaPrebytek(x * 1.01) > y && zaPrebytek(x * 1.01) - y <= x * 0.01, `přebytky za ${Math.round(x)} nerostou plynule`);
  if (x > 4000) over(Math.abs(zaPrebytek(x * 2) - y - 500 * Math.LN2) < 1e-6, `dvojnásobek z ${Math.round(x)} přidá ${zaPrebytek(x * 2) - y}`);
}
over(Math.abs(zaPrebytek(2000.001) - zaPrebytek(1999.999)) < 0.01, 'sazba za přebytek skáče');
over(zaPrebytek(2.5e6) < 5000, `obří dvůr dostane za přebytky ${zaPrebytek(2.5e6)} ₽ denně`);
{
  const dvory = (poradi: string[], lim?: number, dni = 7) => {
    nova('vorkuta', 11);
    S.vyz = ['vrt'];
    const V: string[] = [],
      E = makeEstate(777, { biome: 'sever', first: true, ruin: 0.29 } as any);
    for (const id of poradi) {
      const c = (id === 'vorkuta' ? cityS() : mesto(id, 11)) as any;
      delete S.cities[id];
      S.cities[id] = c;
      c.base = E.home;
      S.city = id;
      S.store = [];
      const Y = new Yard(c, E),
        m = Y.put('vrt' as any, 34, 27, 0);
      Y.vyber(
        m,
        Y.recs(m).findIndex(r => r.out === 'voda')
      );
      Y.put('sklad', 32, 26, 0);
      Y.index();
      Y.run(120);
      zapisTok({ c, city: E, yard: Y } as any);
      c.sklad = [{ i: 'voda', n: 9000 }];
      if (lim != null) c.lim = { voda: lim };
    }
    S.cities.nikde = { ...mesto('inta', 12), id: 'nikde' };
    S.city = 'nikde';
    S.rub = 0;
    for (let d = 0; d < dni; d++) ((S.t += 1440), denDvoru({ c: S.cities.nikde, city: E } as any, V));
    return { rub: S.rub, V, osy: S.osy?.rub || 0 };
  };
  const a = dvory(['vorkuta', 'inta']),
    b = dvory(['inta', 'vorkuta']),
    jeden = dvory(['vorkuta']),
    strop = dvory(['vorkuta'], 10);
  over(jeden.rub > 7 * 40, `přebytek nic nevynesl (${jeden.rub})`);
  over(Math.abs(a.rub - b.rub) <= a.rub * 0.03, `záleží na pořadí měst: ${a.rub} a ${b.rub}`);
  over(a.rub < 2 * jeden.rub - 7 * 20, `dva dvory dostaly plnou sazbu dvakrát: ${a.rub} proti ${jeden.rub}`);
  over(!strop.rub && strop.V.every(t => !/přebytky/.test(t)), 'nad vlastní strop se prodávalo');
  over(!jeden.osy, 'peníze jsou i v týdenní zprávě');
  over(
    jeden.V.filter(t => /přebytky/.test(t)).every(t => /: \d+× .+, \+\d+ ₽$/.test(t)),
    `ve zprávě není, co se prodalo: ${jeden.V.find(t => /přebytky/.test(t))}`
  );
  const D = srovnejDen(jeden.V).filter(t => /přebytky/.test(t)),
    c = +(/\+([\d\s\u2009]+)/.exec(D[0] || '')?.[1] || '0').replace(/\D/g, '');
  over(D.length === 1 && Math.abs(c - jeden.rub) <= 4, `ve zprávách je ${D} místo ${jeden.rub}`);
}

// ——— dodávky domů: kolik se slíbí, tolik přijde, a sklad má dno i strop ———
{
  const osadyT = (dni: number, zaplneno = 0) => {
    nova('vorkuta', 11);
    (cityS() as any).own = ['x'];
    S.dom = 'vorkuta';
    S.store = [];
    S.rub = 0;
    const M = ['vorkuta', 'kalinin', 'inta', 'tula'].flatMap(m => okoli(m).map(x => x.id)).filter(vynosZ);
    for (const m of M) S.moc.osady[m] = { den: 1, kdo: 'Z' } as any;
    const D: Record<string, number> = {};
    for (const m of M) {
      const [i, k] = vynosOsady(m)!;
      D[i] = (D[i] || 0) + k;
    }
    if (zaplneno) S.store = Object.keys(D).map(i => ({ i, n: zaplneno }));
    const V: string[] = [];
    for (let d = 0; d < dni; d++) ((S.t += 1440), denOsad(V));
    return { D, V, M };
  };
  const vynosZ = (id: string) => {
    S.moc.osady[id] = { den: 1, kdo: 'Z' } as any;
    const v = vynosOsady(id);
    delete S.moc.osady[id];
    return v;
  };
  const { D, M } = osadyT(1);
  over(M.length > 3 && Object.keys(D).length > 2, `málo druhů osad na zkoušku (${M.length})`);
  for (const [i, k] of Object.entries(D))
    over(has(S.store, i) === Math.min(k, volnoV('vorkuta', i) + has(S.store, i)), `${i}: slíbeno ${k} denně, přišlo ${has(S.store, i)}`);
  over(has(S.store, 'naboje762') === (D.naboje762 || 0), 'náboje se počítají po krabičkách');
  const { V } = osadyT(40);
  for (const i of Object.keys(D))
    over(has(S.store, i) <= 120 * (ITEMS[i].stack || 1), `${i}: za 40 dní se ve skladu pro 60 nahromadilo ${has(S.store, i)}`);
  const rub = S.rub,
    psano = V.filter(t => /přebytky/.test(t)).reduce((a, t) => a + +/\+(\d+)/.exec(t)![1], 0);
  over(rub === psano && rub > 0, `ve zprávách ${psano} ₽, v peněžence ${rub} ₽`);
  over(rub < 40 * (40 + 60), `přebytky z osad vynesly ${rub} ₽ za 40 dní`);
  // co už doma leží nad strop, to nikdo nesebere
  osadyT(5, 5000);
  over(
    Object.keys(D).every(i => has(S.store, i) === 5000),
    'stará zásoba nad strop se změnila'
  );
}

// ——— lidé u strojů pomáhají doma i na cestách stejně ———
for (const lidi of [0, 90, 160]) {
  const E = makeEstate(777, { biome: 'sever', first: true, ruin: 0.29 } as any),
    c = nova('vorkuta', 11) as any;
  S.vyz = ['vrt'];
  Object.assign(c, { base: E.home, own: ['x'], lidi, hlavne: 'stroje' });
  S.dom = 'vorkuta';
  const Y = new Yard(c, E),
    m = Y.put('vrt' as any, 34, 27, 0),
    H: any = { c, city: E, yard: Y, yspeed: Game.prototype.yspeed };
  Y.vyber(
    m,
    Y.recs(m).findIndex(r => r.out === 'voda')
  );
  for (const [x, z] of [[32, 26], [32, 30], [32, 34], [36, 34], [28, 26], [28, 30]] as P2[]) Y.put('sklad', x, z, 0); // prettier-ignore
  Y.index();
  S.store = [];
  Y.run(200, H.yspeed());
  zapisTok(H);
  const doma = () => {
      const a = c.yard.made.voda || 0;
      for (let k = 0; k < 60 * MIN_DEN; k += 10) ((S.store = []), Y.run(10, H.yspeed()));
      return (c.yard.made.voda || 0) - a;
    },
    d = doma(),
    a = c.yard.made.voda || 0;
  S.store = [];
  S.t += 1440;
  denDvoru(H, [], true);
  const pryc = (c.yard.made.voda || 0) - a;
  over(d > 0 && Math.abs(pryc / d - 1) < 0.08, `${lidi} lidí: doma ${d} vody, na cestách ${pryc}`);
}

// ——— odměna za přespolní nic nevyřadí ze světa ———
{
  nova('vorkuta', 13);
  const g: any = { ...G, get c() { return cityS(); }, city: makeEstate(777, { biome: 'sever', first: true, ruin: 0.29 } as any), volnyByt: () => '0/0/1/1', house: () => ({}), me: { x: 0, z: 0 }, roll: Game.prototype.roll, floor: null }; // prettier-ignore
  let prislo = 0;
  for (let k = 0; k < 1500; k++) {
    cityS().board = [];
    if (prijdou(g, 4)) prislo++;
  }
  over(prislo > 1000, `přespolní nepřišli (${prislo})`);
  over(!naslo().length && !S.stats.jmenovane, `odměna za přespolní vyřadila ${naslo().length} pojmenovaných věcí`);
}

// ——— kontakt na překupníka ———
for (const { start, id: kraj } of KRAJE) {
  const c = nova(start, 21) as any;
  c.own = ['x'];
  S.dom = start;
  S.mapaD = { [kraj]: 1 } as any;
  const znal = O.znamPult();
  over(znal === (kraj === 'dalny') && !O.ozveSe() && O.znamPult() === znal, `${start}: kontakt přišel bez cesty`);
  S.mapaD = { [kraj]: 1, [kraj === 'stred' ? 'sever' : 'stred']: 9 } as any;
  over(!O.ozveSe() && O.znamPult() === znal, `${start}: kontakt přišel dřív, než hráč něco přivezl`);
  S.mapaD.pr = 9;
  over(O.ozveSe() === !znal && O.znamPult(), `${start}: po první věci z cizího kraje se překupník neozval`);
  over(!O.ozveSe(), `${start}: překupník se ozval dvakrát`);
  // přestěhuje se jinam: tam ho ještě nikdo nezná, dokud město nerozsvítí
  const jinam = KRAJE.find(k => k.id !== kraj && k.id !== 'dalny')!.start;
  S.cities[jinam] = { ...mesto(jinam, 21), own: ['x'] };
  S.city = S.dom = jinam;
  over(!O.znamPult() && !O.ozveSe() && !O.znamPult(), `${start}: kontakt se přestěhoval s hráčem`);
  S.svit = { [jinam]: 3 } as any;
  over(O.znamPult(), `${jinam}: v rozsvíceném městě ho nikdo nezná`);
}
console.log(zle ? `Neprošlo: ${zle} z ${n}` : `Všechno sedí, ${n} situací`);
if (zle) process.exit(1);

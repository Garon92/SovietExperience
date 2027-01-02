// Čas, peníze a uložení po kouscích: jeden dlouhý spánek dopadne jako několik kratších, prodej po kuse jako prodej najednou
// a zavřená hra uprostřed čehokoliv nic nevezme ani nepřidá. Každé pravidlo i s druhou stranou.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { Dvur } from '../../src/game/dvur';
import { SPD } from '../../src/game/units';
import { POV, SCH } from '../../src/data/postava';
import { ITEMS } from '../../src/data/items';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import * as Moc from '../../src/game/moc';
import * as Pani from '../../src/game/pani';
import * as Vliv from '../../src/game/vliv';
import * as Kr from '../../src/game/kram';
import * as P from '../../src/game/pult';
import * as V from '../../src/game/vztahy';
import { FRAKCE, HLAVNI } from '../../src/data/moc';
import { SIT as SITUACE } from '../../src/data/situace';
import { PROBL } from '../../src/data/problemy';
import { nocT } from '../../src/game/tma';
import { zaNoci } from '../../src/game/noc';
import { ubrani } from '../../src/game/obrana';
import { vyber, ucin, smi, zaplat } from '../../src/game/rezie';
import { mista, prepocti, prijdou } from '../../src/game/obyvatele';
import { hl, vel, pridejHlas, prijelH, odjelH, hlasTady, srovnejHlasy, uzavri, rad, cilH } from '../../src/game/hlasy';
import { potizHlasu } from '../../src/game/hlas-moc';
import { volbyMoci } from '../../src/game/uhlasu-moc';
import { cile, pytle, mujPytel, bezAdresata, adresatN } from '../../src/game/adresa';
import { cilPatro, kdeSidli, skupiny } from '../../src/game/obsazeni';
import { predej } from '../../src/game/stafeta';
import { srovnejLidi } from '../../src/game/domacnost';
import { NOSI_PARTA } from '../../src/game/parta';
import { poSmrti } from '../../src/game/ukoly';
import { vysli } from '../../src/game/vyprava';
import { skore } from '../../src/game/sila';
import { odmena } from '../../src/game/nastenka';
import { kolikPadlo } from '../../src/game/prespolni';
import { znama } from '../../src/game/obchod';
import { jmenovana } from '../../src/game/nalezy';
import { pouzijVec } from '../../src/game/pouziti';
import { uvar } from '../../src/game/hrnec';
import { lideTab } from '../../src/ui/lidi';
import { srovnej, um, prizen, prizenN, prizenZ, dnes, zRuky } from '../../src/core/state';
import { audio } from '../../src/audio/audio';
import { cestuj, objev, prestup } from '../../src/game/cestuj';
import { casti, misto, semeno } from '../../src/data/mista';
import { naUseku, zastM } from '../../src/data/zastavky';
import { RECEPTY, VENKU_BERE } from '../../src/data/kraft';
import { AUT } from '../../src/data/auta';
import * as Z from '../../src/game/zastavky';
import * as K from '../../src/game/koleje';
import * as T from '../../src/game/trasy';
import { planCesty, srovnejSane } from '../../src/game/doprava';
import { nastup } from '../../src/game/jizda-vlaku';
import { mos } from '../../src/game/moskva';
import { VODA } from '../../src/game/vystava-stav';
import { vyplatVystavu } from '../../src/game/moskva-vystava';
import { planSteh } from '../../src/game/stehovani';
import { jasneHorsi } from '../../src/ui/porovnej';
import { bezHrace } from '../../src/game/pani';
import { dvorekZdalky, odhad } from '../../src/game/obrana';
import { spravStroje } from '../../src/game/yard';
import { denDvoru, zapisTok, skladV } from '../../src/game/dvory';
import { denDomova, platny } from '../../src/game/domov';
import { duchV } from '../../src/game/vztahy';
import { odhazetMin } from '../../src/game/vanice';
import { rozpis, uroven, vyrobVse } from '../../src/game/dilna';
import { seberPast } from '../../src/game/umim';
import { stojiJak } from '../../src/game/stojan';
import { zapis } from '../../src/game/denik';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { moznosti, odpovez } from '../../src/game/rozhovor';
import { zClovek } from '../../src/game/people';
import { novyClovek, uloz as ulozCl } from '../../src/game/lide';
import { klidZony, zamrzne, zareniK } from '../../src/game/pravidla';
import { denUmeni } from '../../src/game/umeni';
import { zapisCeny } from '../../src/game/obchod';
import * as U from '../../src/game/mojeulice';
import * as PR from '../../src/game/pristav';
import * as KA from '../../src/game/karty';
import * as DI from '../../src/game/dilna';
import * as DO from '../../src/game/doprava';
import { maVchod } from '../../src/game/adresa';
import { doCasti, doCastiJak } from '../../src/game/cestuj';
import { naCeste } from '../../src/game/rezie';
import { trest } from '../../src/ui/karty';
import { DILY, druhVeci } from '../../src/data/dilna';
import { RECM } from '../../src/data/kraft';
import { TJ } from '../../src/data/lide';
import { ULICE } from '../../src/data/ulice';
import { PROPS } from '../../src/world/props';
import { mojeRany } from '../../src/game/sila';
import { mod, maNastroj } from '../../src/core/state';
import { R, rng } from '../../src/core/rng';
import { save as uloz, S, setS, newSave, zTextu, loadRaw, add, mk, kusy, has, it, dayN, hour, spend, type St } from '../../src/core/state';
import * as fs from 'node:fs';
import * as O from '../../src/game/obchod';
import * as tov from '../../src/game/tovarna';
import { vRozebranem } from '../../src/game/yard';
import { KRAJOVA } from '../../src/data/krajove';
import { LAZEN, STAVBY, STUPNE, VYZKUM } from '../../src/data/vyroba';
import { cenaStroje } from '../../src/game/vliv';
import { maJm, maxHp } from '../../src/core/state';
import { dejUc, ztrataUc } from '../../src/game/ucinky';
import { cile as cileM } from '../../src/game/moc';
import { neumiJidla, naucJidlo } from '../../src/game/hrnec';
import { JIDLA } from '../../src/data/kuchyne';
import { srovnejSliby } from '../../src/game/hlas-moc';
import { domZavrenych } from '../../src/game/uhlasu-moc';
import { ulozSvaz } from '../../src/game/obchod';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 40 && console.log('CHYBA ' + t))),
  bez = () => {};
audio.sfx = audio.scene = audio.svit = audio.slavnost = audio.hlas = bez as any;
SPD.sim = true;
(globalThis as any).innerHeight = 800;
// obrazovka, která všechno přijme a nic neukáže
const nikdo: any = new Proxy(function () {}, {
  get: (_, k) =>
    k === Symbol.toPrimitive
      ? () => ''
      : k === Symbol.iterator
        ? () => [][Symbol.iterator]()
        : k === 'length'
          ? 0
          : k === 'isConnected'
            ? false
            : k === 'then'
              ? undefined
              : nikdo,
  set: () => true,
  apply: () => nikdo
});
(globalThis as any).document = {
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: () => nikdo,
  body: nikdo
};
const sklad = new Map<string, string>();
(globalThis as any).localStorage = {
  setItem: (k: string, v: string) => sklad.set(k, v),
  getItem: (k: string) => sklad.get(k) ?? null,
  removeItem: (k: string) => sklad.delete(k)
};
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 } as any);
function nova(id = 'saratov', seed = 123457) {
  setS(null as any);
  semeno(seed);
  const c = Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), prvni: true } as any),
    city = postav(c, true);
  c.base = city.home!;
  c.own = [[c.base.b, c.base.sec, c.base.floor, c.base.flat].join('/')];
  c.houses = { [c.base.b + '/' + c.base.sec]: { klid: 90, mine: true } } as any;
  const tvar = { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' };
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar, rod: 'sever', str: [], a: { ...POV.hornik.a } } as any, seed, id, c);
  S.dom = id;
  S.t = 1440 * 17 + 477;
  delete (S as any).uvod;
  Object.assign(S, {
    inv: [],
    store: [],
    eq: {},
    parta: [],
    zamky: [],
    umi: [],
    uc: [],
    vyz: [],
    rub: 10000,
    dluhy: [],
    auta: [],
    zver: [],
    volby: []
  });
  const zpravy: string[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{ c, city, yard: new Yard(c, city), units: [], street: [], druzi: [], vzkazy: [], morning: [], rozbiteLampy: [], sacks: [] },
      ...{ floor: null, mode: 'volno', lock: false, xpBody: 0, e: { scene: { add: bez }, shake: 0 }, view: { rechunk: bez, prestav: bez }, yv: {} },
      me: { x: 1, z: 1, px: 1.5, pz: 1.5, path: [], play: bez, face: bez, place: bez, at: bez, goto: bez, head: null },
      ...{ hrozi: () => null, fireNear: () => false, isHome: () => false, naDvore: () => false, power: () => 1, windows: () => 0 },
      ...{ spraviSam: () => 0, catchUp: () => '', tok: () => [0, 0, 0], basePpm: () => 1, get: bez, spust: bez, dim: async () => {} },
      ...{ yspeed: Game.prototype.yspeed, occZaklad: (Game.prototype as any).occZaklad, night: Game.prototype.night },
      ...{ count: Dvur.prototype.count, can: Dvur.prototype.can, pay: Dvur.prototype.pay },
      act: (_: any, __: any, f: any) => f(),
      fade: (f: any) => f(),
      load() {
        G.c = S.cities[S.city];
        U.vratZRuky(G.c);
        G.city = postav(G.c, true);
        G.yard = new Yard(G.c, G.city);
      },
      xp: (x: number) => (G.xpBody += x),
      pass: (m: number) => (S.t += m),
      ui: { toast: (t: string) => zpravy.push(t), cur: '' }
    };
  V.ui.win = () => nikdo;
  for (const k of ['float', 'hud', 'banner', 'close', 'news', 'vyklid', 'odsun', 'zapisnik', 'ctvrt']) V.ui[k] = bez;
  for (const k of ['look2', 'dress', 'checkGoals', 'calm', 'rebuild', 'moodNow', 'drop', 'oblecParty', 'pustDruha', 'bags', 'save', 'packSeen'])
    V[k] = bez;
  for (const k of ['smenaUlice', 'prekresli', 'outLamps', 'solids', 'lit', 'naUlici', 'okoliDvora', 'enterFloor', 'jump']) V[k] = bez;
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  G.ui.G = G;
  return { G, zpravy };
}

const nacti = () => (uloz(false), setS(zTextu(JSON.stringify(loadRaw())) as any));
const presun = (G: any, id: string) => {
  objev(id);
  prestup(G, id, S.t);
};
const pravy = globalThis.setTimeout,
  tik = globalThis.setInterval;
(globalThis as any).setInterval = (f: () => void) => tik(f, 1);
(globalThis as any).setTimeout = (f: () => void) => pravy(f, 0);

const auto = (t: string, id = t, kde = 'vorkuta', x: any = {}) => ({ id, t, kde, st: 100, up: [], nak: [], ...x }) as any,
  text = (x: unknown) => JSON.stringify(x),
  posun = (G: any, dni = 1) => ((S.t += 1440 * dni), G);

const volno = (Y: any, k: string): [number, number] | undefined => {
  for (let z = 2; z < Y.E.h - 3; z++) for (let x = 2; x < Y.E.w - 3; x++) if (!Y.why(k, x, z, 0)) return [x, z];
};
const osoba = (G: any, n: number, x: any = {}) => Object.assign(G.novyCrew(novyClovek('vorkuta/c' + n, rng(n), 'sever')), x),
  dvojice = (a: any, b: any) => [a.id, b.id].sort().join('|'),
  bydlet = (G: any) => {
    Object.assign(Object.values(G.c.houses)[0] as any, { top: 1, el: 1 });
    prepocti(G);
  };

/** Hráč, kterému čas plyne doopravdy: tělo, kamna i účinky, jen dvůr a obraz stojí. */
const telo = (o: any = {}) => {
  const q = nova(o.kde || 'vorkuta', 171995),
    { G } = q,
    P: any = Game.prototype;
  for (const k of [
    'pass',
    'passPo',
    'useky',
    'odhad',
    'tok',
    'warmFlow',
    'telo',
    'ozareni',
    'maska',
    'poSmrti',
    'hurt',
    'night',
    'warn',
    'spi',
    'rad'
  ])
    if (P[k]) Object.defineProperty(G, k, { value: P[k], writable: true, configurable: true });
  let smrti = 0;
  Object.assign(G, {
    ...{ radT: 1, low: new Set(['warm', 'water', 'food', 'nrg']), yard: null, isHome: () => !!o.doma, fireNear: () => false },
    ...{ rad: () => o.zar || 0, newDay: bez, ranoTed: bez, die: () => (smrti++, (G.mode = 'konec')), flowing: false },
    floor: o.doma ? { b: { id: G.c.base.b }, sec: G.c.base.sec, f: G.c.base.floor, lvl: { id: 'x' }, rooms: [], map: [] } : null,
    house: () => ({ klid: 90 })
  });
  S.t = 1440 * 29 + (o.h ?? 8) * 60;
  if (o.kamna) G.c.stations.kamna = o.kamna;
  Object.assign(S, { food: 80, water: 80, warm: 40, nrg: 60, rad: 0, hp: maxHp() }, o.S || {});
  for (const [i, n] of o.zas || []) add(S.store, mk(i, n));
  for (const [u, m] of o.uc || []) dejUc(u, m);
  if (o.S?.hp == null) S.hp = maxHp();
  return { ...q, smrti: () => smrti };
};
const stav = (G: any) => ({
  ...{ jídlo: S.food, voda: S.water, teplo: S.warm, sil: S.nrg, zdraví: S.hp, záření: S.rad },
  ...{
    palivo: has(S.store, 'uhli') + has(S.store, 'vorkut') + has(S.store, 'drevo'),
    hoří: Math.max(0, (G.c.topi || 0) - S.t),
    uc: S.uc
      .map(u => u.id)
      .sort()
      .join()
  }
});
// náhoda by jinak rozhodla, kdo nastydne; tady jde o to, co je jisté
const chR = R.ch;
(R as any).ch = () => false;

// ═════════ čas: najednou, nadvakrát i po kouskách ═════════
{
  const MISTA: [string, any][] = [
    ['doma bez paliva', { doma: 1, kamna: 1 }],
    ['doma s jedním uhlím', { doma: 1, kamna: 1, zas: [['uhli', 1]] }],
    ['doma se dvěma dřevy', { doma: 1, kamna: 2, zas: [['drevo', 2]] }],
    ['doma s vorkutským', { doma: 1, kamna: 1, zas: [['vorkut', 1]] }],
    ['doma s hromadou', { doma: 1, kamna: 3, zas: [['uhli', 40]] }],
    ['venku', {}],
    ['venku v záření', { zar: 0.5, S: { rad: 55, warm: 90 } }]
  ];
  const TELA: [string, any][] = [
    ['zdravý', {}],
    ['krvácí 45', { uc: [['krvaci', 45]], S: { hp: 90 } }],
    ['krvácí 170', { uc: [['krvaci', 170]], S: { hp: 95 } }],
    [
      'otrava a nákaza',
      {
        uc: [
          ['otrava', 100],
          ['nakaza', 600]
        ],
        S: { hp: 80 }
      }
    ],
    ['krvácí a nevydrží', { uc: [['krvaci', 600]], S: { hp: 20 } }],
    ['krvácí doufá', { uc: [['krvaci', 60]], S: { hp: 15 } }],
    ['hladový', { S: { food: 6, water: 37 } }],
    ['po jídle', { uc: [['zrno', 60]] }],
    ['po jídle a hladový', { uc: [['zrno', 60]], S: { food: 28 } }]
  ];
  for (const [mj, m] of MISTA)
    for (const [tj, x] of TELA)
      for (const min of [90, 240, 455])
        for (const rest of [true, false]) {
          const beh = (L: number[]) => {
            const { G, smrti } = telo({ ...m, uc: x.uc, S: { ...m.S, ...x.S } });
            for (const d of L) if (!G.poSmrti()) G.pass(d, { rest });
            return { ...stav(G), smrt: smrti() };
          };
          const A: any = beh([min]);
          for (const L of [[min / 2, min / 2], [min / 3, min / 6, min / 2], Array(Math.round(min / 5)).fill(5)]) {
            const B: any = beh(L);
            over(
              !!A.smrt === !!B.smrt,
              `${mj}, ${tj}, ${min} min, ${L.length} kusů: naráz ${A.smrt ? 'umřel' : 'přežil'}, po kouskách ${B.smrt ? 'umřel' : 'přežil'}`
            );
            // co se s tělem děje po smrti, na tom už nesejde
            for (const k in A.smrt ? {} : A)
              over(
                typeof A[k] === 'number' ? Math.abs(A[k] - B[k]) < (k === 'hoří' ? 1 : 1.2) : A[k] === B[k],
                `${mj}, ${tj}, ${min} min ${rest ? 'v klidu' : 'v pohybu'}, ${L.length} kusů: ${k} ${A[k]} × ${B[k]}`
              );
          }
          // odhad říká totéž, co se pak stane, a nic při tom nespálí
          const { G } = telo({ ...m, uc: x.uc, S: { ...m.S, ...x.S } }),
            vse = () => text([stav(G), S.t, S.store, S.uc, S.dnes]),
            pred = vse(),
            o = G.odhad(min, { rest });
          over(vse() === pred, `${mj}: odhad něco změnil`);
          // a o životě: kdo by se neprobudil, tomu to hra řekne předem
          over(o[5] > 0 === !!A.smrt, `${mj}, ${tj}, ${min} min ${rest ? 'v klidu' : 'v pohybu'}: odhad smrti ${o[5]}, zdraví doopravdy ${A.zdraví}`);
          over(!o[5] || o[5] <= min + 1, `${mj}, ${tj}: zdraví dojde až za ${o[5]} z ${min} min`);
          if (!A.smrt)
            over(Math.abs(A.zdraví - o[4]) < 0.6, `${mj}, ${tj}, ${min} min ${rest ? 'v klidu' : 'v pohybu'}: zdraví ${o[4]} × ${A.zdraví}`);
          if (!A.smrt)
            [A.jídlo, A.voda, A.teplo].forEach((v, i) => over(Math.abs(v - o[i]) < 0.05, `${mj}, ${tj}, ${min} min: odhad ${o[i]} × ${v}`));
          over(A.zdraví <= maxHp() + 40 && S.hp <= maxHp() + 0.01, 'zdraví přes maximum');
        }
  // kdo má čím topit, ten se ohřeje; kdo nemá, ten ne
  const spi = (zas: any[]) => {
    const { G } = telo({ doma: 1, kamna: 1, zas });
    G.pass(240, { rest: true });
    return S.warm;
  };
  {
    const s = spi([['uhli', 1]]),
      b = spi([]);
    over(s > 95 && b < s - 20, `kamna: s uhlím ${s}, bez uhlí ${b}`);
  }
  // zdraví po konci účinku nikdy nepřekročí maximum, ať je hráč sytý, nebo hladový
  for (const food of [20, 28, 60, 90]) {
    const { G } = telo({ uc: [['zrno', 60]], S: { food, warm: 90 } }),
      m0 = maxHp();
    G.pass(70, { rest: true });
    over(maxHp() < m0 && S.hp <= maxHp(), `sytost ${food}: ${S.hp} z ${maxHp()}`);
  }
  // ikona zachrání před celým jedním spánkem, ne jen před jeho půlhodinou
  {
    const { G, smrti } = telo({ uc: [['krvaci', 400]], S: { hp: 20 } });
    S.inv = [{ ...mk('ikona', 1), jm: 'placici' }];
    G.pass(300, { rest: true });
    over(maJm('placici'), 'ikonu hráč nemá');
    over(!smrti() && S.hp >= 1, 'ikona nezachránila celý spánek');
  }
}
(R as any).ch = chR;

// ═════════ cesta: co by vzala rána doma, to vezme i cestou, a ví se to předem ═════════
for (const [u, min, hp] of [
  ['krvaci', 180, 100],
  ['krvaci', 180, 15],
  ['otrava', 420, 100],
  ['otrava', 420, 10],
  ['', 0, 15]
] as [string, number, number][]) {
  const { G } = nova('vorkuta', 171995);
  S.t = 1440 * 43 + 480;
  Object.assign(S, { hp, food: 90, water: 90, warm: 90, nrg: 90 });
  const a = auto('uaz');
  S.auta = [a];
  S.inv = [mk('kanystr', 10), mk('chleb', 10), mk('kozich', 1)];
  if (u) dejUc(u, min);
  objev('inta');
  const c: any = planCesty(G, 'inta', a),
    d = DO.dopad(c),
    h0 = S.hp;
  if (c.ne) continue;
  over(u ? d.rany > 0 : !d.rany, `${u || 'zdravý'}: odhad ran ${d.rany}`);
  const v = cestuj(G, c);
  if (d.hp >= h0) over(v !== 'ok' && S.hp === h0 && S.city === 'vorkuta', `${u}: vyjel na smrt`);
  else over(v === 'ok' && S.hp <= Math.max(1, h0 - d.rany) + 0.5 && S.hp >= 1, `${u}: ${v} ${h0} → ${S.hp}, čekalo se −${d.hp}`);
}
{
  nova();
  dejUc('krvaci', 60);
  over(Math.abs(ztrataUc(600) - 14) < 0.01 && Math.abs(ztrataUc(30) - 7) < 0.01 && ztrataUc(600, 20) === 0, 'ztráta z ran');
}

// ═════════ peníze: přesná částka stačí a po kuse se počítá stejně jako najednou ═════════
for (let a = 1; a < 80; a += 3)
  for (const b of [1, 7, 33, 52]) {
    const { G } = nova('leningrad', 171995);
    void G;
    S.rub = a / 10;
    S.cities.leningrad.ucet = b / 10;
    if (O.smena()) continue;
    const c = (a + b) / 10;
    over(O.naUctu() === c, `na účtu ${O.naUctu()} místo ${c}`);
    if (c >= 9.95) continue;
    const z = O.zaplatim(c),
      v = O.zaplatim(c + 0.1);
    over(z.jde && !z.dluh, `přesná částka ${c} nestačí`);
    over(!v.jde, `chybí desetník a stejně to jde (${c})`);
    S.umi = ['obcSekera'];
    over(!O.zaplatim(c).dluh && O.zaplatim(c + 0.1).dluh >= 1, `dluh u ${c}`);
    over(O.plat(c) && O.naUctu() === 0 && !S.dluhy.length, `zaplaceno ${c}, zbylo ${O.naUctu()}`);
  }
for (const i of ['talon', 'srot', 'ocel', 'chleb'].filter(i => ITEMS[i]))
  for (const po of [1, 7, 60]) {
    const { G } = nova('vorkuta', 171995);
    G.c.sviti = 1;
    S.rub = 0;
    add(S.store, mk(i, 60));
    const kde = () => O.naUctu();
    let c = 0;
    while (has(S.store, i) > 0) {
      const p = kde(),
        n0 = O.prodat(
          G,
          S.store.find(s => s.i === i)!,
          po,
          'sklad'
        );
      c += kde() - p;
      if (!n0) break;
    }
    over(Math.abs((S.stats.prodano || 0) - c) < 0.05, `${i} po ${po}: připsáno ${S.stats.prodano}, dostal ${c}`);
    over(Moc.mer('prodano') === Math.floor(c + 1e-6), `${i}: plán vidí ${Moc.mer('prodano')} z ${c}`);
  }
// přetáčení téhož kusu tam a zpátky nic neučí, opravdový obchod ano
{
  const { G } = nova('vorkuta', 171995);
  S.rub = 5000;
  let v0 = 0;
  const co = ['ocel', 'uhli', 'drevo', 'ryba', 'chleb'].find(i => O.naSklade(i) > 30)!;
  over(!!co, 'na trhu nic není');
  for (let k = 0; k < 20; k++) {
    if (!O.koupit(G, co, 1, 'sklad')) break;
    if (k === 0) v0 = S.stats.koupeno;
    O.prodat(
      G,
      S.store.find(s => s.i === co)!,
      1,
      'sklad'
    );
  }
  over(v0 > 0 && S.stats.koupeno === v0 && !S.stats.prodano, `přetočeno: koupeno ${S.stats.koupeno}, prodáno ${S.stats.prodano}`);
  add(S.store, mk('ocel', 5));
  O.prodat(
    G,
    S.store.find(s => s.i === 'ocel')!,
    5,
    'sklad'
  );
  over(S.stats.prodano > 0, 'vlastní ocel se do prodeje nepočítá');
  // prodej vzatý zpátky jako by nebyl
  const pred = S.stats.prodano,
    p: any = { s: mk('ocel', 3), kam: 'sklad', c: 0 };
  add(S.store, mk('ocel', 3));
  O.predProdejem(p);
  p.c = O.prodat(
    G,
    S.store.find(s => s.i === 'ocel')!,
    3,
    'sklad',
    p
  );
  over(S.stats.prodano > pred && O.vratProdej(G, p) && Math.abs(S.stats.prodano - pred) < 0.05, 'vrácený prodej zůstal v počítadle');
  O.prodat(
    G,
    S.store.find(s => s.i === 'ocel')!,
    3,
    'sklad'
  );
  over(S.stats.prodano > pred, 'po vrácení se prodej podruhé nezapočítá');
}
// zásoba trhu po načtení: ani drobný nákup se neztratí a celá země zůstane, jak byla
{
  const { G } = nova('vorkuta', 171995);
  S.rub = 1e6;
  for (const z of ['uhli', 'drevo', 'ryba', 'ocel'].filter(i => O.naSklade(i) > 5)) {
    const n0 = O.naSklade(z);
    let k = 0;
    for (; k < 5; k++) {
      over(O.koupit(G, z, 1, 'sklad') === 1, z + ' nejde koupit');
      const ted = O.naSklade(z);
      ulozSvaz();
      znovuT();
      over(O.naSklade(z) === ted, `${z}: po načtení ${O.naSklade(z)}, bylo ${ted}`);
      G.c = S.cities.vorkuta;
    }
    over(O.naSklade(z) < n0, `${z}: nákup zásobu neubral`);
  }
  over(Object.keys(S.svaz!.z || {}).length > 0 && Object.keys(S.svaz!.z || {}).length < 40, 'přesných zásob je divně');
}
function znovuT() {
  nacti();
}
// smluvená cena: rada, kam vozit, by lhala
{
  nova('vorkuta', 171995);
  for (const m of ['inta', 'saratov', 'leningrad']) zapisCeny(m);
  S.umi = ['obcPevna'];
  const L = ['drevo', 'uhli', 'ocel', 'obili', 'ryby', 'nafta'].filter(zb => {
    try {
      return O.kamS(zb);
    } catch {
      return false;
    }
  });
  for (const zb of L) {
    S.pevna = { zb, m: 1, do: dayN() + 20 };
    over(!O.kamS(zb), zb + ': radí vozit se smluvenou cenou');
    over(
      L.filter(q => q !== zb).every(q => O.kamS(q)),
      zb + ': zmizela rada u jiného zboží'
    );
    S.pevna = { zb, m: 1, do: dayN() - 1 };
    over(O.kamS(zb), zb + ': prošlá smlouva radu schovala');
  }
}

// ═════════ krám: muzika platí v tu hodinu, kdy hrála ═════════
{
  const k: any = { m: 'vorkuta', l: 2, pov: 60, Z: Array.from({ length: 8 }, () => mk('chleb', 5)), hud: 0 };
  nova('vorkuta', 171995);
  S.t = 1440 * 20 + 17 * 60;
  k.hud = S.t - 150;
  over(
    Kr.navstevnost(k, S.t - 200).n > Kr.navstevnost(k).n && Kr.navstevnost(k, S.t - 100).n === Kr.navstevnost(k).n,
    'muzika platí podle konce, ne podle hodiny'
  );
}

// ═════════ dvůr: vrak, šablona, vozíky ═════════
const dvur = (kde = 'vorkuta') => {
  const q = nova(kde, 171995),
    { G } = q;
  S.vyz = VYZKUM.map((x: any) => x.id);
  Object.assign(G, {
    yv: { spark: bez, aim: new Map() },
    get: (i: string, n: number) => add(S.store, mk(i, n)),
    up: () => 0,
    yspeed: () => 1,
    nid: () => 1
  });
  G.yard.index();
  return q;
};
for (const k of Object.values(KRAJOVA) as any[]) {
  if (!STAVBY[k.vrak as 'pec']) continue;
  const cena = new Map(cenaStroje(k.vrak, undefined).map((c: any) => [c[0], c[1]])),
    m: any = { id: 1, k: k.vrak, x: 1, z: 1, r: 0, hp: 0, kv: 1, rec: 0, in: {}, out: 0, p: 0 };
  nova('vorkuta', 171995);
  const vraci = (o: any) => {
    const q = new Map<string, number>();
    for (const [i, n] of vRozebranem(o)) q.set(i, (q.get(i) || 0) + n);
    return q;
  };
  const V = vraci(m),
    C = vraci({ ...m, kv: undefined, nv: 3 }),
    O2 = vraci({ ...m, hp: 50, nv: 0 });
  const kusu = (q: Map<string, number>) => [...q.values()].reduce((a, n) => a + n, 0),
    oprava = k.dil.reduce((a: number, q: any) => a + q[1], 0);
  over(
    kusu(V) <= Math.max(0, kusu(cena) - Math.min(oprava, 6)) && kusu(V) >= kusu(cena) - oprava,
    `${k.vrak}: z vraku ${kusu(V)} kusů, stojí ${kusu(cena)}, oprava ${oprava}`
  );
  for (const [i, n] of cena) {
    over((V.get(i) || 0) <= Math.max(0, n - (k.dil.find((q: any) => q[0] === i)?.[1] || 0)), `${k.vrak}: z vraku ${i} ${V.get(i)}`);
    over(C.get(i) === n && O2.get(i) === n, `${k.vrak}: vlastní stroj nevrátil celou cenu`);
  }
  over(
    [...cena].some(([i, n]) => (V.get(i) || 0) < n),
    k.vrak + ': vrak vrací všechno'
  );
}
{
  // šablona: co slíbí, to vezme, ať je na vylepšení, jen na základ, nebo na jediný modul
  const s: any = {
    ...{ cs: 'Pece', w: 9, d: 3, b: [], t: [] },
    m: [
      { k: 'pec', x: 0, z: 0, r: 0, rec: 0, lv: 1, mo: ['m_tempo'] },
      { k: 'pec', x: 5, z: 0, r: 0, rec: 0, mo: ['m_tempo'] }
    ]
  };
  let postaveno = 0;
  for (const [cs, zas] of [
    ['všechno', { cihly: 200, srot: 200, soucastky: 50, lozisko: 20, m_tempo: 4 }],
    ['jeden modul', { cihly: 200, srot: 200, soucastky: 50, lozisko: 20, m_tempo: 1 }],
    ['bez modulu', { cihly: 200, srot: 200, soucastky: 50, lozisko: 20 }],
    ['jen základ', { cihly: 16, srot: 8 }],
    ['málo', { cihly: 7, srot: 8 }]
  ] as [string, Record<string, number>][]) {
    const { G } = dvur(),
      Y = G.yard;
    let kde: [number, number] | undefined;
    for (let z = 2; z < 50 && !kde; z++) for (let x = 2; x < 50 && !kde; x++) if (!tov.sablonaJde(G, s, x, z).vadi) kde = [x, z];
    if (!kde) continue;
    for (const [i, n] of Object.entries(zas)) add(S.store, mk(i, n));
    const u = tov.ucetSablony(G, s),
      pred = new Map(S.store.map(q => [q.i, q.n])),
      n0 = Y.y.m.length,
      ok = tov.postavSablonu(G, s, ...kde);
    over(ok === (cs !== 'málo'), `šablona ${cs}: ${ok}`);
    if (!ok) continue;
    postaveno++;
    for (const [i, n] of pred) {
      const vzato = n - has(S.store, i),
        slib = u.c.find((q: any) => q[0] === i)?.[1] || 0;
      over(vzato === slib, `šablona ${cs}: ${i} slíbeno ${slib}, vzato ${vzato}`);
    }
    const N = Y.y.m.slice(n0);
    over(
      (S.stats.vylepseno || 0) === N.reduce((a: number, m: any) => a + (m.lv || 0), 0),
      `šablona ${cs}: vylepšení v počítadle ${S.stats.vylepseno}`
    );
    over(
      (S.stats.modulu || 0) === N.reduce((a: number, m: any) => a + (m.mo?.length || 0), 0),
      `šablona ${cs}: modulů v počítadle ${S.stats.modulu}`
    );
    over(!!u.navic.length === (cs !== 'jen základ'), `šablona ${cs}: co je navíc ${text(u.navic)}`);
    // týž modul dokola nic neučí
    const m = N[0];
    if (m.mo?.length) {
      const st = S.stats.modulu,
        d = S.dov.mec;
      for (let q = 0; q < 6; q++) (tov.vyndejModul(G, m, 0), tov.vlozModul(G, m, 'm_tempo'));
      over(S.stats.modulu === st && S.dov.mec === d, 'přendávání modulu učí mechaniku');
    }
  }
  over(postaveno >= 4, 'šablony se nepostavily: ' + postaveno);
  // vozovna zbouraná a postavená znovu dá za třetí vozík zkušenosti jen jednou
  const { G } = dvur(),
    kde = volno(G.yard, 'vozovna')!;
  let xp = 0;
  G.xp = (x: number) => (xp += x);
  for (let q = 0; q < 4; q++) {
    for (const i of ['aku', 'motor', 'ocel', 'pneu', 'prkna', 'soucastky']) add(S.store, mk(i, 60));
    const m = G.yard.put('vozovna', ...kde);
    over(tov.pridejVozik(G, m), 'vozík nejde přidat');
    G.yard.take(...kde);
  }
  over(xp === 12, `za tentýž vozík ${xp} zkušeností`);
}

// ═════════ kuchyně, léky, večer ═════════
{
  const { G } = telo({ uc: [['nakaza', 600]], S: { hp: 90 } });
  add(S.inv, mk('penicilin', 1));
  pouzijVec(G, S.inv[0]);
  over(!S.uc.some(u => u.id === 'nakaza') && S.hp > maxHp() - 3, `penicilin: ${S.hp} z ${maxHp()}`);
  for (const [str, i] of [
    ['pije', 'vodka'],
    ['', 'vodka'],
    ['pije', 'vino']
  ]) {
    const { G } = telo({ h: 19 });
    if (str) S.str = [str];
    S.inv = [mk(i, 2)];
    pouzijVec(G, S.inv[0]);
    over(has(S.inv, i) === 1, `${str || 'nikdo'} ${i}: zbylo ${has(S.inv, i)}`);
    G.pass(60);
    over(has(S.inv, i) === 1, `${i}: po hodině zmizela další láhev`);
  }
  {
    // kdo ještě nepil, tomu večer láhev nevydrží; kdo spí, ten nepije
    const { G } = telo({ h: 18 });
    S.str = ['pije'];
    S.inv = [mk('vodka', 2)];
    G.spi = () => true;
    G.pass(120, { rest: true });
    over(has(S.inv, 'vodka') === 2, 'pil ze spaní');
    G.spi = () => false;
    G.pass(5);
    over(has(S.inv, 'vodka') === 1, 'večer si nepřihnul');
  }
  // recepty: ptát se jde, dokud je co se naučit
  nova();
  S.hrnec = JIDLA.filter(j => j.id.startsWith('z_')).map(j => j.id);
  let k = 0;
  while (neumiJidla().length && k++ < 200) over(!!naucJidlo(), 'je co učit, a nenaučil');
  over(k === JIDLA.filter(j => !j.id.startsWith('z_') && j.id !== 'sekyrka').length && !naucJidlo(), `naučeno ${k}`);
}
{
  // polní kuchyně krmí město, kde stála
  const { G } = nova('vorkuta', 171995);
  presun(G, 'inta');
  presun(G, 'vorkuta');
  S.umi = ['varMesto'];
  const jidlo = (m: string) => cileM(m).jidlo.z.some((q: any) => q[0] === 'polní kuchyně');
  S.inv = [mk('maso', 6), mk('voda', 3), mk('sekera', 1), mk('varic', 1)];
  G.poSmrti = () => false;
  const b = uvar(G, ['sekera', 'voda']);
  if (b) over(!jidlo('vorkuta') && !jidlo('inta'), 'břečka nakrmila město');
  const j = uvar(G, ['maso', 'maso']);
  if (j) over(jidlo('vorkuta') && !jidlo('inta'), 'vařilo se ve Vorkutě, a jí se jinde');
  over(!!j, 'guláš se neuvařil');
}

// ═════════ slib o domě: jen kde se dá splnit, a starý nesplnitelný se dořeší právě jednou ═════════
{
  const { G } = nova('vorkuta', 171995);
  for (let i = 0; i < 60; i++) {
    const k = domZavrenych(G, { id: 'm:dum:' + i + ':vorkuta:0' } as any);
    if (k) over(maVchod(G, k.split('/').slice(0, 2).join('/')), 'slib v domě bez vchodu ' + k);
  }
  const b = 12;
  S.ukoly = [{ id: 'h1', k: 'h_dum', n: 1, h: 0, mesto: 'vorkuta', od: S.t, hl: 'm:dum:3:vorkuta:0', cs: 'x', ic: 'door', key: b + '/0/0/0' }] as any;
  srovnejSliby(G);
  over(S.ukoly!.length === 1 && !S.stats.slibyHlasu, 'slib se splnil sám');
  G.c.houses[b + '/0'] = { klid: 100, rules: [], known: true, mine: true } as any;
  srovnejSliby(G);
  srovnejSliby(G);
  over(!S.ukoly!.length && S.stats.slibyHlasu === 1, `slib o vlastním domě: ${S.stats.slibyHlasu}`);
}

// ═════════ zapsat dřív, než se něco ukáže: v Moskvě nesmí odměna viset jen na časovači ═════════
{
  const D = 'src/game/';
  let videl = 0;
  for (const f of (fs as any).readdirSync(D).filter(f => /^moskva.*\.ts$/.test(f))) {
    const T = (fs as any).readFileSync(D + f, 'utf8').split('\n');
    T.forEach((r, i) => {
      if (!/fce: \(\) =>/.test(r)) return;
      videl++;
      over(!/fce: \(\) => (void )?setTimeout\(/.test(r), `${f}:${i + 1}: volba jen spustí časovač`);
    });
  }
  over(videl > 25, 'v Moskvě se našlo jen voleb: ' + videl);
}
void [um, nocT, ubrani, KRAJE_SVAZU, zapis, zClovek, LAZEN, STUPNE, bydlet, dvojice, posun];

console.log(zle ? `${zle} vad z ${n}` : `v pořádku: ${n} situací, 0 vad`);
process.exit(zle ? 1 : 0);

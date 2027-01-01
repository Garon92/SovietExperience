// Totéž se musí stát, ať je hráč kdekoliv, ať jede kudykoliv a ať se hra načte kolikrát chce. Každé pravidlo i s druhou stranou:
// co se stát má, to se stane právě jednou, a čeho se to netýká, toho se nedotkne.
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
import { novyClovek } from '../../src/game/lide';
import { klidZony, zamrzne, zareniK } from '../../src/game/pravidla';
import { denUmeni } from '../../src/game/umeni';
import { zapisCeny } from '../../src/game/obchod';
import { R, rng } from '../../src/core/rng';
import { save as uloz, S, setS, newSave, zTextu, loadRaw, add, mk, kusy, has, it, dayN, hour, spend, type St } from '../../src/core/state';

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

// ═════════ darované sáně: jen jednou a jen ty ═════════
for (const kde of ['vorkuta~0', 'vorkuta~1'])
  for (const denik of [false, true])
    for (const sobi of [false, true]) {
      nova('vorkuta', 171995);
      const m = misto(kde);
      if (!m) continue;
      (S as any).hl = { ...(S.hl || {}), dary: [{ id: 'jakut0' }] };
      S.auta = [auto('sane', 'a', kde), auto('sane', 'b', kde, { nak: [kusy('ocel', 5)] }), ...(sobi ? [auto('sobi', 'c')] : [])];
      if (denik) zapis('dog', `${AUT.sane.cs} je tvoje. ${m.cs}`);
      const pred = text(S.auta);
      for (let i = 1; i < 4; i++) {
        nacti();
        srovnejSane();
        const n = S.auta!.filter(a => a.t === 'sobi').length;
        over(n === (sobi || denik ? 1 : 0), `sáně ${kde}: po ${i}. načtení ${n} sobích (deník ${denik}, už měl ${sobi})`);
        if (sobi || !denik) over(text(S.auta) === pred, `sáně ${kde}: ${i}. načtení hnulo s cizími`);
      }
    }

// ═════════ Velká cesta: platí ta, která je celá ═════════
{
  const U = K.useky(),
    vsechny = U.map(u => K.klicTrati(u[0], u[1])),
    klice = (L: string[]) => L.slice(1).map((a, i) => K.klicTrati(a, L[i])),
    mosty = (L: string[]) =>
      L.slice(1)
        .flatMap((a, i) => naUseku(a, L[i]))
        .filter(z => z.typ === 'z_most')
        .map(z => z.id);
  for (const od of ['leningrad', 'murmansk', 'brest', 'odessa', 'riga'])
    for (let i = 0; i < 6; i++) {
      nova('vorkuta', 5000 + i);
      const r = rng(i * 7 + 1);
      // náhodná oklika: část tratí v zemi prostě není
      S.trate = vsechny.filter(() => r() > 0.12);
      const c = K.poKolejich(od, Z.VYCHOD);
      if (!c) continue;
      S.trate = klice(c.L);
      S.zast = Object.fromEntries(mosty(c.L).map(z => [z, 1]));
      S.vcM = 3;
      delete S.expres;
      // a k tomu kusy jiných tratí, po kterých by to bylo blíž, kdyby byly celé
      for (const k of vsechny) if (!S.trate.includes(k) && r() < 0.4) S.trate.push(k);
      const chybi = S.trate.splice(S.trate.indexOf(klice(c.L)[2]), 1)[0],
        rub = S.rub,
        celaBez = !!K.poKolejich(od, Z.VYCHOD);
      if (!celaBez) over(Z.velka()!.p < 1 || Z.velka()!.od !== od, `Velká cesta z ${od}: celá i bez úseku ${chybi}`);
      S.trate.push(chybi);
      over(Z.velka()!.p >= 0.9999 && !Z.velka()!.chybi.length && !Z.velka()!.mosty.length, `Velká cesta z ${od} (${i}): hotová se nepozná`);
      nacti();
      const o = Z.pokrok();
      over(o?.expres && S.rub === rub + 6000, `Velká cesta z ${od} (${i}): expres nevyjel`);
      nacti();
      over(!Z.pokrok() && S.rub === rub + 6000, `Velká cesta z ${od} (${i}): odměna podruhé`);
      over(Z.stojiExpres() === '', `Velká cesta z ${od} (${i}): expres stojí`);
      const r0 = S.rub;
      Z.denZast([]);
      over(S.rub - r0 >= Z.VYDELEK_EXPRESU, `Velká cesta z ${od} (${i}): expres nevydělává`);
      // zbořený most cestu rozdělí
      const M = mosty(Z.velka()!.L);
      delete S.expres;
      S.trate = klice(c.L);
      S.zast = {};
      if (mosty(c.L).length) over(Z.velka()!.p < 1, `Velká cesta z ${od} (${i}): přes zbořený most je celá`);
      void M;
    }
}

// ═════════ výstaviště: co se rozsvítí, to se vyplatí, a jednou ═════════
for (const co of [...KRAJE_SVAZU.map(k => 'pav:' + k.id), VODA])
  for (const mrtvy of [false, true]) {
    let { G } = nova('vorkuta', 171995);
    G.poSmrti = () => S.hp <= 0;
    const k = co.slice(4),
      voda = co === VODA;
    if (!voda) mos().pav[k] = dayN();
    mos().dluzi = [co];
    nacti();
    if (mrtvy) S.hp = 0;
    const p0 = S.pov['k:' + k] || 0;
    vyplatVystavu(G);
    if (mrtvy) {
      over(!G.xpBody && mos().dluzi?.length === 1, `výstaviště ${co}: mrtvý dostal odměnu`);
      continue;
    }
    const x = G.xpBody;
    over(x > 0, `výstaviště ${co}: po načtení bez zkušeností`);
    if (!voda) over((S.pov['k:' + k] || 0) > p0 && S.stats.pavilonu === 1, `výstaviště ${co}: bez pověsti`);
    nacti();
    vyplatVystavu(G);
    over(G.xpBody === x, `výstaviště ${co}: odměna podruhé`);
  }

// ═════════ po smrti se neroste ═════════
for (const zije of [true, false])
  for (const n of [5, 5000]) {
    const { G } = nova();
    S.hp = zije ? 30 : 0;
    S.xp = 0;
    const l = S.lvl;
    Object.assign(G, { poSmrti: (Game.prototype as any).poSmrti, offer: () => [], povyseni: bez });
    G.ui.level = bez;
    (Game.prototype as any).xp.call(G, n);
    over(zije ? S.xp > 0 || S.lvl > l : S.xp === 0 && S.lvl === l && S.hp === 0, `zkušenosti ${n}: ${zije ? 'živý nedostal' : 'mrtvý ožil'}`);
  }

// ═════════ stěhování: co má místo, to i jede; kolona se počítá celá ═════════
function dveMesta() {
  const { G, zpravy } = nova('vorkuta', 171995);
  presun(G, 'inta');
  presun(G, 'vorkuta');
  S.cities.inta.houses = {};
  S.trate = [K.klicTrati('vorkuta', 'inta')];
  return { G, zpravy };
}
const volno = (Y: Yard, k: string, od = 2): [number, number] => {
  for (let z = od; z < Y.E.h - 3; z++) for (let x = od; x < Y.E.w - 3; x++) if (!Y.why(k as any, x, z, 0)) return [x, z];
  throw Error('Nelze postavit ' + k);
};
for (const co of ['nic', 'pasy', 'stroje', 'rozbite', 'pasy+rozbite']) {
  const { G } = dveMesta(),
    Y: Yard = G.yard;
  S.vyz = ['potrubi'];
  if (/stroje|rozbite/.test(co))
    for (let i = 0; i < 3; i++) {
      const m = Y.put('sklad', ...volno(Y, 'sklad'), 0)!;
      if (/rozbite/.test(co)) m.hp = 0;
    }
  if (/pasy/.test(co)) {
    let k = 0;
    for (let z = 4; z < Y.E.h - 4 && k < 8; z++) for (let x = 4; x < Y.E.w - 4 && k < 8; x++) if (!Y.why('pas', x, z, 0) && Y.lay(x, z, 0)) k++;
  }
  Y.index();
  S.store = [kusy('uhli', 90)];
  const p = planSteh(G, 'inta', { vozu: 4 }),
    q = p.K.find(k => k.id === 'stroje')!,
    ma = co === 'stroje' || /pasy/.test(co);
  over(ma === q.chce > 0, `stěhování ${co}: místo ${q.chce}`);
  over(q.chce > 0 ? q.je > 0 && (!q.jede || q.ks > 0) : !q.ks, `stěhování ${co}: místo ${q.chce}, ale jede ${q.ks} z ${q.je}`);
}
for (let k = 0; k < 6; k++) {
  const { G } = dveMesta(),
    L = Array.from({ length: k }, (_, i) => ({ id: 's' + i, name: 'P' + i, job: 'hlida', mood: 1, lvl: 3, rysy: [], dov: {} }));
  S.trate = [];
  S.store = [kusy('kanystr', 90)];
  S.auta = [auto('uaz')];
  S.parta = L as any;
  const p = planSteh(G, 'inta', { vozu: 3 });
  over(!/Místo je|Po zemi/.test(p.ne), `kolona s partou ${k}: ${p.ne}`);
  S.parta = [];
  G.c.crew = L;
  const o = planSteh(G, 'inta', { vozu: 3 });
  over(p.ne === o.ne && p.km === o.km, `kolona ${k}: s partou „${p.ne}“, s lidmi doma „${o.ne}“`);
}

// ═════════ slabší výbava: poslední nástroj zůstane ═════════
for (const i of ['pacidlo', 'sekera', 'krumpac', 'lopatka', 'kladivo', 'hasak', 'kukla', 'svarbryle', 'holinky', 'valenky', 'plast', 'petrolejka']) {
  nova();
  const m = ITEMS[i].slot!,
    lepsi = Object.values(ITEMS)
      .filter(d => d.slot === m && d.id !== i && !d.ammo)
      .map(d => ({ i: d.id, n: 1, q: 3 }) as St);
  for (const l of lepsi) {
    const jeden = [{ i, n: 1, q: 0 } as St],
      dva = [{ i, n: 1, q: 0 } as St, { i, n: 1, q: 0 } as St];
    over(!jasneHorsi(jeden[0], [l], jeden), `slabší výbava: poslední ${i} vedle ${l.i}`);
    over(dva.filter(s => jasneHorsi(s, [l], dva)).length < 2, `slabší výbava: oba kusy ${i} vedle ${l.i}`);
  }
}

// ═════════ dvůr, u kterého hráč není ═════════
/** Dvůr ve Vorkutě s vrtem, hráč je v Intě. */
function dvurVrt() {
  const { G } = dveMesta(),
    c = G.c,
    Y: Yard = G.yard;
  S.vyz = ['vrt', 'izolace', 'cidla', 'delo', 'sirena'];
  S.svit = { vorkuta: 1 } as any;
  S.t = 15 * 1440 + 360;
  const m = Y.put('vrt', ...volno(Y, 'vrt', 6), 0)!;
  Y.vyber(
    m,
    Y.recs(m).findIndex((r: any) => r.out === 'voda')
  );
  for (let x = m.x - 3; x < m.x + 5; x++) for (let z = m.z - 3; z < m.z + 5; z++) if (!Y.why('sklad', x, z, 0)) Y.put('sklad', x, z, 0);
  Y.index();
  zapisTok(G);
  presun(G, 'inta');
  c.sklad ||= [];
  return { G, c, m };
}
{
  const { G, c, m } = dvurVrt(),
    den = () => {
      c.sklad!.length = 0;
      posun(G);
      denDvoru({ c: G.c, yspeed: G.yspeed } as any, []);
      return has(c.sklad!, 'voda');
    },
    zdravy = den();
  over(zdravy > 10, `vrt na dálku vyrobil jen ${zdravy}`);
  m.hp = 0;
  over(den() === 0, 'zničený vrt na dálku vyrábí');
  over(den() === 0, 'zničený vrt na dálku vyrábí i druhý den');
  m.hp = 50;
  over(Math.abs(den() - zdravy) <= 2, 'spravený vrt na dálku nejede jako dřív');
  c.yard!.m = c.yard!.m.filter(x => x !== m);
  over(den() === 0, 'odvezený vrt na dálku vyrábí');
  c.yard!.m.push(m);
  over(Math.abs(den() - zdravy) <= 2, 'vrácený vrt na dálku nejede');
}
{
  // po načtení se rozbitý vrt nerozjede podle starého měření
  const { G, c, m } = dvurVrt();
  posun(G);
  denDvoru({ c: G.c, yspeed: G.yspeed } as any, []);
  m.hp = 0;
  nacti();
  const d = S.cities.vorkuta;
  d.sklad = [];
  posun(G);
  denDvoru({ c: S.cities.inta, yspeed: G.yspeed } as any, []);
  over(has(d.sklad, 'voda') === 0, 'zničený vrt vyrábí po načtení');
  void c;
}
for (const sv of ['', 'doma', 'batoh'])
  for (let n = 0; n < 6; n++) {
    const pokus = (dalku: boolean) => {
      const { G } = dveMesta(),
        Y: Yard = G.yard,
        c = G.c;
      const M = ['sklad', 'plot', 'sklad', 'zed', 'sklad'].map(k => Y.put(k as any, ...volno(Y, k), 0)!);
      M.forEach((m, i) => (m.hp = i % 2 ? m.hp * 0.4 : 0));
      S.store = [kusy('soucastky', 5), kusy('srot', 4), kusy('prkna', 1), kusy('cihly', 9), ...(sv === 'doma' ? [mk('svarecka', 1)] : [])];
      S.inv = sv === 'batoh' ? [mk('svarecka', 1)] : [];
      let k: number;
      if (dalku) {
        presun(G, 'inta');
        k = spravStroje(c, skladV('vorkuta')!, n);
      } else k = (Dvur.prototype.spraviSam as any).call(G, n);
      return text([k, M.map(m => m.hp), ['soucastky', 'srot', 'prkna', 'cihly'].map(i => has(skladV('vorkuta')!, i))]);
    };
    if (sv !== 'batoh') over(pokus(true) === pokus(false), `opravář ${n} (svářečka ${sv || 'není'}): doma ${pokus(false)}, na dálku ${pokus(true)}`);
    else {
      const bez0 = JSON.parse(pokus(true));
      over(bez0[0] <= n, 'opravář na dálku přepočítal');
    }
  }
{
  // dělo bez proudu nestříká ani nebere vodu, a s proudem ano
  const zkus = (delo: boolean, zdroj: boolean) => {
    const { G } = dveMesta(),
      Y: Yard = G.yard,
      c = G.c;
    for (let i = 0; i < 3; i++) Y.put('sklad', ...volno(Y, 'sklad'), 0);
    // dělo potřebuje drát ke zdroji a zdroj palivo v nádrži, stejně jako když je u dvora hráč
    const [x, z] = volno(Y, 'agregat');
    if (zdroj) Y.put('agregat', x, z, 0, { in: { ropa: 5 } } as any);
    if (delo) {
      const L: [number, number][] = [];
      for (let a = -7; a < 8; a++) for (let b = -7; b < 8; b++) if (!Y.why('delo', x + a, z + b, 0)) L.push([a, b]);
      const [a, b] = L.sort((p, q) => Math.hypot(...p) - Math.hypot(...q))[0];
      Y.put('delo', x + a, z + b, 0);
    }
    Y.index();
    S.store = [kusy('voda', 15), kusy('ropa', 20)];
    presun(G, 'inta');
    const d = dvorekZdalky(c),
      o = odhad(d, 'zhari' as any, 3);
    bezHrace(d, 'sever', 'zhari' as any, 3, true);
    return [o.def, has(c.sklad!, 'voda')];
  };
  const [bezD, bezV] = zkus(false, true),
    [tma] = [zkus(true, false)],
    svetlo = zkus(true, true);
  over(tma[1] === 15 && bezV === 15, `dělo bez proudu vzalo vodu, zbylo ${tma[1]}`);
  over(tma[0] <= bezD, `dělo bez proudu brání: ${tma[0]} proti ${bezD}`);
  over(svetlo[0] > bezD && svetlo[1] < 15, `dělo s proudem nebrání: ${svetlo}`);
}
{
  // povaha strážného se řídí jeho městem
  for (const rys of ['pedant', 'zimomrivy', '']) {
    const { G } = dveMesta(),
      c = G.c,
      q: any = { id: 'v', name: 'V', dov: { str: 60 }, ver: 60, mood: 1, lvl: 3, rysy: rys ? [rys] : [], job: 'hlida' };
    c.crew = [q];
    const doma = platny(q);
    presun(G, 'inta');
    for (const klid of [10, 95]) {
      S.cities.inta.houses = { '0/0': { mine: true, klid } } as any;
      over(platny(q) === doma, `${rys || 'obyčejný'} strážný: doma ${doma}, když je hráč jinde ${platny(q)}`);
    }
  }
}
for (let i = 0; i < 60; i++) {
  const { G } = dveMesta(),
    r = rng(i + 1),
    c = G.c;
  S.store = [
    ...Array.from({ length: Math.floor(r() * 4) }, (_, k) => ({ i: 'esus', n: 1, u: [k % 2 ? 'plov' : 'borsc', '60'] }) as any),
    ...(r() < 0.7 ? [kusy('chleb', 1 + Math.floor(r() * 3)), { ...mk('chleb', 1), n: 2 }] : []),
    ...(r() < 0.5 ? [kusy('tusonka', 1 + Math.floor(r() * 9))] : [])
  ];
  const jidla = () => S.store.reduce((a, s) => a + (it(s).food ? s.n : 0), 0),
    pred = jidla(),
    d = { c, sklad: S.store, dum: 8, kour: 0, bezi: () => 0 },
    N = bezHrace(d as any, 'sever', 'dav' as any, 0, false),
    rekl = +(/si (\d+)×/.exec(N[0])?.[1] || 0);
  over(rekl === pred - jidla(), `dav: řekl ${rekl}, vzal ${pred - jidla()}`);
}
{
  // hádka vadí, jen když jsou oba doma
  const q: any = { id: 'a', name: 'A', rysy: [], dov: {}, lvl: 1 },
    x: any = { id: 'b', name: 'B', rysy: [], dov: {}, lvl: 1 };
  nova();
  for (const vyp of [undefined, 'pan', 'vyprava']) {
    x.vyp = vyp;
    for (const v of [-80, 0, 80]) {
      (S as any).vztahy = {};
      const k = duchV(q, [q, x]);
      if (vyp) over(k === 1, `kdo je pryč (${vyp}, ${v}), mění práci na ${k}`);
    }
  }
}

// ═════════ trať: vlak, závěje, fréza ═════════
const pluh = ['pluh', 'pluh2', 'pluh3'];
for (const [a, b] of [
  ['vorkuta', 'inta'],
  ['inta', 'pecora'],
  ['vologda', 'kirov']
] as [string, string][]) {
  nova('vorkuta', 171995);
  const k = K.klicTrati(a, b),
    [x, y] = k.split('|'),
    M = [x, ...naUseku(x, y).map(z => z.id), y],
    p = (id: string) => zastM(id)?.p ?? (id === x ? 0 : 1);
  for (const z of naUseku(x, y)) {
    S.zatar = [{ k, z: z.id, t: 'zavej', kr: 'sever', od: dayN(), do: dayN() + 9 }];
    for (const od of M)
      for (const kam of M) {
        if (od === kam) continue;
        const uvnitr = (z.p - p(od)) * (p(kam) - z.p) > 0;
        over(!!K.naCesteZ([od, kam]).length === uvnitr, `závěj ${z.id}, cesta ${od} → ${kam}: má překážet ${uvnitr}`);
        over(
          !!K.naCesteZ([od, kam], true).length === (uvnitr || z.id === kam),
          `závěj ${z.id}, fréza ${od} → ${kam}: má uklidit ${uvnitr || z.id === kam}`
        );
      }
  }
}
for (const stav of ['jede', 'bez výplaty', 'v opravně', 'stojí', 'bez frézy']) {
  const { G } = dveMesta();
  G.vozySem = bez;
  const a = auto('parni', 'd', 'vorkuta', { up: stav === 'bez frézy' ? [] : pluh, vag: [] });
  G.c.lidi = 9;
  S.auta = [a];
  S.store = [kusy('ocel', 90), kusy('uhli', 90)];
  S.rub = 1000;
  zapisCeny('inta');
  const r = T.zalozTrasu(G, a, 'vorkuta', 'inta', 'kov', '', 0, { sklad: true, tdo: true } as any),
    t = T.trasy()[0];
  over(r === 'ok' && t, 'trasa nešla založit: ' + r);
  if (!t) continue;
  const z = naUseku(...(K.klicTrati('vorkuta', 'inta').split('|') as [string, string]))[0];
  S.zatar = [{ k: K.klicTrati('vorkuta', 'inta'), z: z.id, t: 'zavej', kr: 'sever', od: dayN(), do: dayN() + 30 }];
  if (stav === 'bez výplaty') S.rub = 0;
  if (stav === 'v opravně') a.st = 5;
  if (stav === 'stojí') t.stoji = dayN() + 9;
  const p0 = t.p,
    N: string[] = [];
  posun(G);
  Z.denZatarasu(N);
  T.denTras(G, N);
  const uklidil = !S.zatar?.some(q => q.z === z.id);
  over(stav === 'jede' || !uklidil, `fréza (${stav}) uklidila závěj, i když nejela`);
  if (stav !== 'jede') {
    over(t.p === p0, `vlak (${stav}) přesto jel`);
    continue;
  }
  for (let i = 0; i < 6 && S.zatar?.some(q => q.z === z.id); i++) {
    posun(G);
    T.denTras(G, N);
  }
  over(
    !S.zatar?.some(q => q.z === z.id) && N.some(x => /Fréza/.test(x)),
    `jedoucí fréza závěj neprojela: ${text([z.id, z.p, S.zatar, t.p, t.smer, t.stoji, N])}`
  );
}
for (const kde of ['vorkuta', 'vlak', 'inta'])
  for (const tal of [0, 9]) {
    const { G } = dveMesta();
    G.vozySem = bez;
    G.ui.vyklid = bez;
    const a = auto('drezina', 'd'),
      v = auto('parni', 'p', 'vorkuta', { vag: ['sluzba'], nak: [kusy('uhli', 20), kusy('talony', 5)] });
    S.auta = [a, v];
    S.store = [kusy('ocel', 90), ...(tal ? [kusy('talony', tal)] : [])];
    zapisCeny('inta');
    over(T.zalozTrasu(G, a, 'vorkuta', 'inta', 'kov', '', 0, { sklad: true, tdo: true } as any) === 'ok', 'trasa pro talóny nejde založit');
    S.rub = 0;
    if (kde === 'vlak') over(nastup(G, v), 'nejde nastoupit');
    if (kde === 'inta') presun(G, 'inta');
    const N: string[] = [];
    posun(G);
    T.denTras(G, N);
    over(N.some(x => /výplat/.test(x)) === !tal, `řidič (${kde}, ${tal} talónů doma): ${N}`);
    over(has(v.nak, 'talony') === 5, `řidiče zaplatily talóny z vlaku (${kde})`);
    over(has(skladV('vorkuta')!, 'talony') < tal || !tal, `řidič nedostal talóny z domova (${kde})`);
  }
for (const [t, ceka] of [
  ['parni', true],
  ['drezina', true],
  ['', false]
] as [string, boolean][]) {
  const { G } = dveMesta(),
    z = naUseku('vorkuta', 'inta').at(-1)!;
  const a = t ? auto(t, 'p', 'vorkuta', { vag: t === 'parni' ? ['sluzba'] : [], nak: [kusy('uhli', 90), kusy('chleb', 40)] }) : null;
  S.auta = a ? [a] : [];
  S.inv = [kusy('chleb', 20)];
  S.store = [kusy('uhli', 90), kusy('kanystr', 20)];
  G.c.lidi = 6;
  G.ui.news = bez;
  const c = planCesty(G, z.id, a),
    o = cestuj(G, c, bez);
  if (o !== 'ok') continue;
  over(!!stojiJak() === ceka, `na trati ${t || 'pěšky'}: ${ceka ? 'nikdo nepřijde' : 'hlídá se vlak, který tu není'}`);
}

// ═════════ na těle a v ruce ═════════
{
  const ozar = (eq: any, inv: St[] = []) => {
    const { G } = nova('vorkuta', 171995),
      H: any = Object.create(Game.prototype);
    for (const k of ['c', 'city', 'units', 'me', 'mode', 'ui']) Object.defineProperty(H, k, { value: G[k], writable: true, configurable: true });
    Object.assign(H.ui, { flash: bez, odsun: bez });
    for (const k of ['smenaUlice', 'moodNow', 'look2', 'ranoTed', 'warn', 'dress', 'save', 'checkGoals', 'vozySem'])
      Object.defineProperty(H, k, { value: bez, writable: true });
    Object.defineProperty(H, 'floor', { value: null, writable: true });
    Object.defineProperty(H, 'rad', { value: () => 0.5 });
    Object.defineProperty(H, 'night', { value: () => 0 });
    Object.defineProperty(H, 'fireNear', { value: () => false });
    Object.assign(S, { eq, inv, hp: 90, food: 95, water: 95, nrg: 95, warm: 95, rad: 0, filt: 0, t: 9 * 1440 + 600 });
    H.pass(20);
    return S.rad;
  };
  const nic = ozar({});
  over(nic > 1, 'záření nepůsobí');
  for (const i of ['rukavice', 'sala', 'kukla', 'valenky', 'usanka', 'vatnik', 'vesta']) {
    const sl = ITEMS[i].slot!,
      holy = ozar({ [sl]: { i, n: 1 } }),
      kryty = { i, n: 1, mt: [['svrsek', 'cu']] } as any,
      kryje = (it(kryty).ochr || 0) - (it({ i, n: 1 } as any).ochr || 0),
      s = ozar({ [sl]: kryty });
    over(kryje <= 0 || s < holy - 1e-6, `${i}: ukazuje o ${kryje} % víc proti záření, a neúčinkuje`);
    over(
      Math.abs(s - holy * (kryje > 0 ? (100 - (it(kryty).ochr || 0)) / (100 - (it({ i, n: 1 } as any).ochr || 0)) : 1)) < 0.05,
      `${i}: ${holy} → ${s}, čekáno −${kryje} %`
    );
  }
  const maska = ozar({ oblicej: { i: 'gp5', n: 1 } }, [mk('filtr', 1)]),
    prazdna = ozar({ oblicej: { i: 'gp5', n: 1 } });
  over(Math.abs(maska / nic - 0.08) < 0.03, `plynovka s filtrem propustí ${maska / nic}`);
  over(prazdna > maska * 2, 'plynovka bez filtru chrání stejně');
}
for (const kam of ['inv', 'store', 'zbran', 'zbran2', '']) {
  nova();
  if (kam === 'inv' || kam === 'store') S[kam].push(mk('lopatka', 1));
  else if (kam) (S.eq as any)[kam] = mk('lopatka', 1);
  over(odhazetMin() === (kam ? 35 : 80), `lopatka (${kam || 'není'}): ${odhazetMin()} min`);
}
{
  const { G } = nova('vorkuta', 171995);
  S.umi = ['mecDilna'];
  G.c.stations = { ponk: 3 };
  const [b, sec, f] = G.c.own[0].split('/').map(Number);
  for (const [cs, floor, doma] of [
    ['ulice', null, false],
    ['cizí patro', { b: { id: b }, sec, f: f + 1 }, false],
    ['vlastní byt vedle', { b: { id: b }, sec, f: f + 1 }, true]
  ] as [string, any, boolean][]) {
    G.floor = floor;
    G.isHome = () => doma;
    over(uroven(G, 'ponk' as any) === 3, `pojízdná dílna, ${cs}: stupeň ${uroven(G, 'ponk' as any)}`);
  }
}

// ═════════ výroba: polotovar nesní, co je potřeba přímo ═════════
{
  let zkouseno = 0;
  for (const r of RECEPTY)
    for (const [i, n] of r.need as [string, number][])
      for (const q of RECEPTY.filter(x => x.out === i && !ITEMS[i].slot)) {
        const { G } = nova();
        S.plany = RECEPTY.map(x => x.id);
        for (const d in S.dov) (S.dov as any)[d] = 100;
        S.umi = ['mecDilna'];
        G.c.stations = { ponk: 3, sici: 3, lekar: 3, zbrojnice: 3, kamna: 3 };
        G.isHome = () => true;
        // peče se a škvaří na ohni: vařič u sebe ho dá, aniž by ubral dřevo ze surovin
        S.inv = [kusy('varic', 1)];
        const kol = Math.ceil(n / q.n);
        if (VENKU_BERE[q.out]) continue;
        // přesně to, co je potřeba přímo, a k tomu suroviny na ten jeden polotovar
        S.store = [
          ...(r.need as [string, number][]).filter(x => x[0] !== i).map(([j, m]) => kusy(j, m)),
          ...(q.need as [string, number][]).map(([j, m]) => kusy(j, m * kol))
        ];
        if (q.need.some(x => x[0] === i) || q.need.some(x => ITEMS[x[0]].slot) || r.need.some(x => ITEMS[x[0]].slot)) continue;
        zkouseno++;
        const Z0 = rozpis(G, r);
        over(!Z0.chybi.length, `${r.id} přes ${q.id}: prý chybí ${text(Z0.chybi)}`);
      }
  over(zkouseno > 20, 'málo receptů s polotovarem: ' + zkouseno);
  void vyrobVse;
}

// ═════════ past, která mezitím sklapla ═════════
for (const t of ['drat', 'zelezo', 'medvedi'])
  for (const sklapla of [false, true]) {
    const { G } = nova();
    if (!ITEMS[t]) continue;
    G.skryte = [];
    const p: any = { t, x: 3, z: 3, k: 'ulice' };
    G.c.pasti = [p];
    G.act = (_: any, __: any, f: any) => {
      if (sklapla) G.c.pasti = [];
      f();
    };
    G.view = { ...G.view, props: { add: bez, remove: bez } };
    const t0 = S.t;
    try {
      seberPast(G, p);
    } catch (e) {
      // kreslení pastí tu není
    }
    over(has(S.inv, t) === (sklapla ? 0 : 1), `past ${t}, sklapla ${sklapla}: v batohu ${has(S.inv, t)}`);
    if (sklapla) over(S.t === t0, 'sklaplá past vzala čas');
  }

// ═════════ počasí a tělo ═════════
{
  nova('pripjat' in MESTO ? 'pripjat' : Object.keys(MESTO).find(m => MESTO[m].kraj === 'ukraj')!, 4242);
  for (let i = 0; i < 80; i++) {
    S.t = 1440 * 3 + i * 397;
    S.rod = i % 2 ? 'ukraj' : 'sever';
    const t0 = S.t,
      s = klidZony(),
      [, kdy, h] = /^(dnes|zítra) v (\d+):00$/.exec(s) || [],
      od = Math.ceil(t0 / 60) * 60;
    let naj = 9;
    for (let k = 0; k < 24; k++) ((S.t = od + k * 60), (naj = Math.min(naj, zareniK())));
    S.t = Math.floor(t0 / 1440) * 1440 + (kdy === 'zítra' ? 1440 : 0) + +h * 60;
    over(S.t >= t0 && S.t < t0 + 1500 && Math.abs(zareniK() - naj) < 1e-9, `předpověď záření ${s}: ${zareniK()}, nejlepší ${naj}`);
    void hour;
  }
}
{
  // tělo se čistí jednou za den, ať je hráč kdekoliv; návrat domů k tomu nic nepřidá
  const { G } = nova();
  S.umi = ['cheZareni'];
  S.rad = 90;
  denUmeni(G, [], bez);
  over(S.rad === 0, `Velký úklid: ${S.rad}`);
}
over(/bez ozáření/.test(SCH.cheZareni.t), 'Velký úklid neříká, co dělá');
{
  const jak = Object.keys(MESTO).find(m => MESTO[m].kraj === 'jakut')!;
  for (const [t, i] of [
    ['kamaz', 'ropa'],
    ['zil', 'kanystr'],
    ['uaz', 'kanystr']
  ])
    for (const hromadky of [[], [1], [2], [1, 1], [1, 1, 1]])
      for (const kdo of ['doma', 'na cestě', 'jede jím']) {
        if (AUT[t]?.pali?.[0] !== i) continue;
        nova(jak, 4242);
        S.rod = 'sever';
        S.t = 1440 * 40 + 10;
        const a = auto(t, 'x', jak);
        S.auta = [a];
        S.inv = [];
        S.store = [];
        hromadky.forEach((n, k) => (k % 2 && kdo === 'doma' ? S.inv : k % 3 ? a.nak : S.store).push({ ...mk(i, 1), n }));
        const L = () => [...S.inv, ...S.store, ...a.nak].reduce((q, s) => q + (s.i === i ? s.n : 0), 0),
          pred = L();
        zamrzne([], kdo === 'doma' ? undefined : kdo === 'jede jím' ? a : null);
        const vzal = pred - L();
        if (kdo === 'jede jím') over(a.st === 100 && !vzal, `${t}: jedoucí auto v noci zamrzlo`);
        else {
          over(a.st === (pred ? 100 : 78) || (a.st === 100 && !pred && !vzal), `${t} ${text(hromadky)} ${kdo}: stav ${a.st}`);
          if (pred && i === 'ropa') over(vzal === Math.min(2, pred) || !vzal, `${t} ${text(hromadky)} ${kdo}: spálil ${vzal}`);
        }
      }
}

// ═════════ host na Kavkaze ═════════
for (const vyjde of [true, false])
  for (const kraj of ['kavkaz', 'stred']) {
    const m = Object.keys(MESTO).find(m => MESTO[m].kraj === kraj)!,
      { G } = nova(m, 4242),
      cl: any = novyClovek('zz', rng(5), 'sever');
    S.lide = { zz: cl } as any;
    const p: any = zClovek('u1', cl, 77);
    G.c.host = S.t + 900;
    G.naNoze = () => (p.boj = 1);
    Object.assign(p, { goods: [mk('chleb', 2)], rub: 50, hot: {} });
    p.c.rysy = [];
    const u: any = { id: p.id, npc: p, x: 1, z: 1, head: null, a: { look: { kind: 'clovek' } }, face: bez, dist: () => 1 },
      ch = R.ch;
    S.a.sil = vyjde ? 10 : 1;
    const P = S.pov['k:kavkaz'] || 0;
    let ok: any;
    try {
      ok = odpovez(G, u, 'hrozit');
    } catch (e) {
      over(false, 'pohrůžka spadla: ' + String((e as Error).stack).slice(0, 300));
    }
    (R as any).ch = ch;
    if (p.boj) continue;
    over(
      kraj === 'kavkaz' ? !G.c.host && (S.pov['k:kavkaz'] || 0) <= P - 12 : G.c.host > S.t,
      `pohrůžka v kraji ${kraj}: host ${G.c.host}, ${text(ok)}`
    );
    void moznosti;
  }

console.log(zle ? `${zle} vad z ${n}` : `v pořádku: ${n} situací, 0 vad`);
process.exit(zle ? 1 : 0);

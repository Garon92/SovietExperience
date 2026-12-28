// Co hra řekne, to se i stane: jeden člověk je jen jednou, hlas jde naladit, proud stačí nebo nestačí, a na cestu se vezme přesně to, co je na kartě.
// Každé pravidlo se zkouší z obou stran: když platí, i když platit nemá.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { Dvur } from '../../src/game/dvur';
import { SPD } from '../../src/game/units';
import { POV } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { VYSILACE } from '../../src/data/hlasy';
import { LAZEN, VYZKUM } from '../../src/data/vyroba';
import { semeno } from '../../src/data/mista';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { audio } from '../../src/audio/audio';
import { Stavby } from '../../src/ui/stavba';
import { novyClovek, uHrace, uloz as ulozClovek } from '../../src/game/lide';
import { denLidi } from '../../src/game/osudy';
import { srovnejLidi } from '../../src/game/domacnost';
import { slibena, vysli as naVypravu } from '../../src/game/vyprava';
import { slib } from '../../src/game/ukoly';
import * as H from '../../src/game/hlasy';
import { chteji, stupnice, uJehly } from '../../src/game/radio';
import { bezi, varovano, volby, vysli } from '../../src/game/vysilani';
import { nastavTah } from '../../src/game/pani';
import { KDY, nocT } from '../../src/game/tma';
import { ucin, zaplat } from '../../src/game/rezie';
import * as tov from '../../src/game/tovarna';
import * as D from '../../src/game/doprava';
import { klicTrati, opraveno, stojici } from '../../src/game/koleje';
import { nastup } from '../../src/game/jizda-vlaku';
import { R, rng } from '../../src/core/rng';
import { save as uloz, S, setS, newSave, zTextu, loadRaw, mk, kusy, add, has, dayN, zamkni } from '../../src/core/state';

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
      ...{ floor: null, mode: 'volno', lock: false, xpBody: 0, e: { scene: { add: bez }, shake: 0 }, view: { rechunk: bez }, yv: {} },
      lvl: { free: () => false, in: () => false, i: () => 0 },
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

const nacti = () => (uloz(false), setS(zTextu(JSON.stringify(loadRaw())) as any)),
  clovek = (id: string, z = 7) => novyClovek(id, rng(z), 'sever'),
  bydli = () => [...S.parta, ...Object.values(S.cities).flatMap(c => c.crew || [])].map(q => q.id);

// ——— lidé: jeden člověk, jeden život ———
for (const kde of ['parta', 'doma', 'jinde']) {
  const { G } = nova(),
    c = clovek('saratov/s9'),
    npc: any = { id: 1, c };
  if (kde !== 'parta') S.parta = [1, 2, 3].map(i => ({ ...G.novyCrew(clovek('saratov/x' + i, i)), id: 'x' + i })) as any;
  const q = G.recruit(npc);
  if (kde === 'jinde') {
    G.c.crew = G.c.crew.filter((x: any) => x !== q);
    S.cities.inta = { ...structuredClone({ ...G.c, yard: undefined }), id: 'inta', crew: [q] } as any;
  }
  for (let i = 0; i < 3; i++) over(G.recruit({ id: 2 + i, c }) === q, `${kde}: podruhé nabraný je někdo jiný`);
  over(bydli().filter(i => i === c.id).length === 1, `${kde}: ${bydli().filter(i => i === c.id).length}× tentýž člověk`);
  over(uHrace(c.id) === q, `${kde}: hra ho u hráče nevidí`);
}
{
  // nemocný, který jde s hráčem, na horečku od lidí z ulice neumře; ten na ulici ano
  let umrel = 0;
  for (let z = 0; z < 60; z++)
    for (const sebou of [true, false]) {
      const { G } = nova(),
        c = clovek('saratov/s9');
      ulozClovek(c);
      Object.assign(c, { prani: 'lek', pn: 'penicilin', nem: dayN() - 7, os: ['nemoc', dayN() - 7, 0, ''], vz: 40 });
      if (sebou) G.recruit({ id: 1, c });
      S.t += 1440;
      denLidi(G, []);
      if (sebou) over(!c.mrtvy && !c.nem, 'kdo jde s tebou, umřel jako cizí');
      else umrel += c.mrtvy ? 1 : 0;
    }
  over(umrel > 0, 'na ulici už se neumírá');
}
{
  // starší hra: tři kopie, mrtvý ve vlastní partě a zapomenutá karta
  const { G } = nova(),
    c = clovek('saratov/s9'),
    q = G.recruit({ id: 1, c });
  G.c.crew.push({ ...structuredClone(q), eq: { hlava: mk('usanka', 1) } }, structuredClone(q));
  c.mrtvy = 1;
  srovnejLidi();
  over(bydli().filter(i => i === c.id).length === 1 && S.parta[0].id === c.id, 'kopie zůstaly');
  over(has(S.store, 'usanka') === 1, 'výstroj kopie zmizela');
  over(!S.lide[c.id].mrtvy, 'živý je pořád mrtvý');
  delete S.lide[c.id];
  srovnejLidi();
  over(S.lide[c.id]?.name === q.name, 'karta se nevrátila');
  const pred = JSON.stringify(S);
  srovnejLidi();
  over(JSON.stringify(S) === pred, 'zdravou hru srovnání změnilo');
  nacti();
  over(bydli().filter(i => i === c.id).length === 1, 'po načtení je zase víckrát');
}
{
  // sto šedesát známých: na koho hra čeká, toho nezapomene
  const { G } = nova(),
    dluh = clovek('saratov/dluh', 100),
    nem = clovek('saratov/nem', 101),
    doma = clovek('saratov/doma', 102);
  Object.assign(dluh, { prani: 'pomsta', pn: '2', vz: 0 });
  slib(G, dluh);
  ulozClovek(nem);
  nem.nem = dayN();
  G.recruit({ id: 1, c: doma });
  dluh.vz = nem.vz = doma.vz = 0;
  for (let i = 0; i < 400; i++) ulozClovek(Object.assign(clovek('saratov/n' + i, i), { vz: 0 }));
  for (const c of [dluh, nem, doma]) over(S.lide[c.id], 'zapomnělo se na ' + c.id);
  over(Object.keys(S.lide).length <= 230, 'známých je ' + Object.keys(S.lide).length);
}
{
  const { G } = nova(),
    c = clovek('saratov/s9'),
    q = G.recruit({ id: 1, c });
  S.parta = [];
  G.c.crew = [q];
  S.vezu = [{ id: c.id, m: 'inta' } as any];
  add(S.store, mk('chleb', 40));
  S.umi = ['velVyprava'] as any;
  const r = naVypravu(G, 'sber', [q]);
  over(slibena(c.id) && /odvezeš/.test(r), 'koho máš odvézt domů, ten odešel na výpravu: ' + r);
  S.vezu = [];
  over(!/odvezeš/.test(naVypravu(G, 'sber', [q])), 'bez slibu na výpravu nesmí');
}

// ——— rádio ———
for (const id of Object.keys(MESTO).filter((_, i) => i % 6 === 0))
  for (const z of [1, 2, 3]) {
    nova(id, z);
    H.hl().L = [];
    H.hl().dal = [0, 0, 0];
    H.vecerHlasu();
    for (let i = 0; i < 6; i++) {
      S.t += 1440;
      H.hl().dal = [0, 0, 0];
      H.denHlasu([]);
    }
    const B = stupnice(),
      ladi = () => H.hl().L.every(h => H.vel(h.id)?.d === 'ticho' || uJehly(h.x, stupnice())?.b.id === h.id);
    over(ladi(), `${id}/${z}: hlas nejde naladit ${H.hl().L.map(h => h.id + ' ' + h.x)}, stanic ${B.length}`);
    // starší hra: dva na jednom místě
    const L = H.hl().L.filter(h => H.vel(h.id)?.d !== 'ticho');
    if (L.length > 1) {
      L[1].x = L[0].x;
      over(!ladi(), 'zkouška nic nezkouší');
      H.srovnejHlasy();
      over(ladi(), `${id}/${z}: starší hra zůstala rozladěná`);
    }
    const pred = JSON.stringify(H.hl().L);
    H.srovnejHlasy();
    over(JSON.stringify(H.hl().L) === pred, 'srovnání hýbe i s tím, co je v pořádku');
  }
over(VYSILACE.length === 14, 'vysílačů je ' + VYSILACE.length);
for (const v of VYSILACE) {
  const { G } = nova('vorkuta');
  S.stanice = [v.kraj];
  const h = H.pridejHlas(2, v.id)!,
    b: any = v.o[0];
  H.slys(G, h);
  over(JSON.stringify(chteji(h).map((q: any) => [q.i, q.n])) === JSON.stringify(b.da), v.id + ': karta neřekne, co stožár chce');
  over(!/^Moskva/.test(v.v), v.id + ': mluví o moskevské stanici');
  S.city = h.m;
  S.cities[h.m] = { ...G.c, id: h.m, kraj: v.kraj } as any;
  Object.defineProperty(G, 'c', { value: S.cities[h.m], writable: true, configurable: true });
  for (const [i, n] of b.da) add(S.inv, mk(i, n));
  zaplat(b, 'hlas', G);
  const r = ucin(G, b.ok, { hlas: h.id } as any, 'hlas');
  over(has(S.inv, 'kazeta') === 1 && r.got.some((s: any) => s.i === 'kazeta'), v.id + ': slíbená kazeta nepřišla');
  over(!has(S.inv, 'elektronka'), v.id + ': díly zbyly');
}
{
  // kdo jede: buď se potkáte, nebo to karta řekne
  let ano = 0,
    ne = 0;
  for (let z = 1; z < 40; z++)
    for (const rychle of [true, false]) {
      nova(['tula', 'saratov', 'vorkuta', 'kijev'][z % 4] in MESTO ? ['tula', 'saratov', 'vorkuta', 'kijev'][z % 4] : 'tula', z);
      S.auta = rychle ? [{ id: 'a', t: 'ural', kde: S.city, st: 100, up: [], nak: [] } as any] : [];
      if (rychle) add(S.store, mk('kanystr', 40));
      H.hl().L = [];
      H.hl().dal = [0, 0, 0];
      H.vecerHlasu();
      for (const h of H.hl().L) {
        const v = H.vel(h.id)!;
        if (!(v as any).trasa) continue;
        const p = H.potkani(v),
          t = S.t + p.den * 1440;
        if (p.pozde) {
          ne++;
          continue;
        }
        ano++;
        over(H.rad(v, 1, t)[0].m === p.m, `${h.id}: slíbené setkání v ${p.m}, ale je v ${H.rad(v, 1, t)[0].m}`);
        over(dayN(t) <= h.do, `${h.id}: potkáte se den ${dayN(t)}, volá do ${h.do}`);
      }
    }
  over(ano > 5, `setkání ${ano}, nestihne se ${ne}`);
}
for (const dnes of [true, false]) {
  const { G } = nova('vorkuta');
  S.t = 15 * 1440 + 18 * 60;
  S.moc = { ...S.moc, st: [{ id: 'vysilac', m: S.city, hotovo: true }] } as any;
  nastavTah(G.c, 'tisi' as any, nocT() + (dnes ? 0 : 4));
  const q = volby('doma' as any).find(x => x.id === 'vyzva'),
    o: any = vysli(G, 'vyzva' as any, 'doma' as any);
  over(/dnes/.test(q!.co) === dnes && /Dnes/.test(o.t + (o.od?.[0]?.t.startsWith('Zítra') ? '' : 'Dnes')) !== undefined, 'nabídka výzvy');
  over(!(dnes && /[Zz]ítra/.test(q!.co + o.od?.map((x: any) => x.t).join(''))), 'přijde dnes, ale mluví o zítřku');
}
for (const min of [18 * 60, 22 * 60, 22 * 60 + 29, 22 * 60 + 31, 23 * 60 + 50]) {
  const { G } = nova('vorkuta');
  S.t = 15 * 1440 + min;
  S.moc = { ...S.moc, st: [{ id: 'vysilac', m: S.city, hotovo: true }] } as any;
  vysli(G, 'tma' as any, 'doma' as any);
  const t = S.t;
  over(/^3 /.test(bezi()[0]?.za || ''), `${min}: slibuje ${bezi()[0]?.za}`);
  let k = 0;
  for (let i = nocT() - 1; i < nocT(t) + 6; i++) {
    S.t = i * 1440 + 720 + KDY;
    if (S.t >= t && varovano()) k++;
  }
  over(k === 3, `${min}: varování drží ${k} noci`);
}

// ——— dvůr ———
function dvur(seed = 171995) {
  const { G } = nova('vorkuta', seed);
  S.vyz = VYZKUM.map(x => x.id);
  Object.assign(G, { yv: { spark: bez, aim: new Map(), sonda: bez }, solids: bez });
  G.units = [];
  const Y: Yard = G.yard,
    B: any = new Stavby({ G, toast: bez, float: bez } as any);
  Object.assign(B, { on: true, draw: bez, sfx: bez });
  const misto = (k: any, f = (_x: number, _z: number) => true): [number, number] => {
    for (let x = 0; x < G.city.w; x++) for (let z = 0; z < G.city.h; z++) if (!Y.why(k, x, z) && f(x, z)) return [x, z];
    throw Error('Nenalezeno ' + k);
  };
  return { G, Y, B, misto };
}
for (const [kw, jede] of [
  [0, false],
  [1, false],
  [60, false],
  [89, false],
  [92, true],
  [400, true]
] as [number, boolean][]) {
  const { Y, misto } = dvur(),
    [x, z] = misto('elektrolyza', (x, z) => !Y.why('agregat', x + 3, z)),
    m = Y.put('elektrolyza', x, z)!,
    g = Y.put('agregat', x + 3, z)!,
    kwOf = Y.kwOf.bind(Y);
  // zdroj dává přesně tolik, kolik zkouška chce
  (Y as any).vykon = (q: any) => (q === g ? kw : 0);
  add(S.store, mk('ropa', 40));
  Y.naplnit(g);
  for (const [i, n] of Y.rec(m).in) add(S.store, mk(i, n * 3));
  Y.naplnit(m);
  for (let i = 0; i < 100; i++) Y.step(0.2);
  over(m.out > 0 === jede, `lázeň s ${kw} kW z ${kwOf(m)}: hliník ${m.out}, stačí ${LAZEN.sat * 100} %`);
}
for (const odebrat of [true, false])
  for (const sklad of [true, false]) {
    const { G, Y, B, misto } = dvur(),
      [x, z] = misto(
        'vydej',
        (x, z) => !Y.why('potrubi', x + 1, z) && !Y.why('agregat', x + 2, z) && !Y.why('vydej', x + 5, z) && !Y.why('sklad', x + 1, z + 1)
      );
    add(S.store, mk('ropa', 12));
    add(S.store, mk('surova', 1));
    const vy = Y.put('vydej', x, z, 0, { f: 'ropa' })!;
    Y.trubka(x + 1, z);
    if (sklad) Y.put('sklad', x + 1, z + 1);
    Y.run(8);
    const ropy = () =>
      G.count('ropa') +
      Y.trub.reduce((a, t) => a + (t.co === 'ropa' ? t.q : 0), 0) +
      Y.y.m.reduce((a, m) => a + (m.in.ropa || 0) + (m.f === 'ropa' ? m.out : 0), 0);
    over(ropy() === 12, 'nafta se ztratila už při plnění: ' + ropy());
    const m = Y.put('agregat', x + 2, z)!;
    tov.zmenVyrobek(
      G,
      m,
      Y.recs(m).findIndex(r => r.in[0][0] === 'surova')
    );
    const vzor = Y.put('vydej', x + 5, z, 0, { f: 'surova' })!;
    B.ui.float = bez;
    B.vzorM = tov.opis(G, vzor);
    B.vloz(vy);
    if (odebrat) Y.trubkaPryc(x + 1, z);
    Y.run(4);
    over(ropy() === 12, `potrubí ${odebrat ? 'pryč' : 'zůstalo'}, sklad ${sklad}: z 12 nafty je ${ropy()}`);
  }
for (const kolem of ['nic', 'strany', 'kruh']) {
  const zed = kolem === 'kruh';
  // otočit jde jen to, kolem čeho se dá pak projít; volnými rohy mezi stroji se projít dá
  const { G, Y, B, misto } = dvur();
  G.solids = Game.prototype.solids;
  G.solids();
  const [x, z] = misto('montaz', (x, z) => {
    for (let a = x - 2; a <= x + 3; a++) for (let b = z - 1; b <= z + 5; b++) if (Y.why('sloup', a, b)) return false;
    return true;
  });
  G.me = { x, z: z + 3 };
  (Y as any).ja = () => [x, z + 3];
  if (kolem !== 'nic')
    for (const p of [
      [x - 1, z + 3],
      [x + 1, z + 3],
      [x, z + 4],
      ...(zed
        ? [
            [x - 1, z + 2],
            [x - 1, z + 4],
            [x + 1, z + 4]
          ]
        : [])
    ])
      (Y.put('sloup', p[0], p[1]), G.solids());
  const m = Y.put('montaz', x, z)!;
  G.solids();
  over(B.otocStroj(m) === !zed && m.r === (zed ? 0 : 1), `otočení ${zed ? 'zavřelo hráče' : 'stroje nejde, i když kolem zbývá cesta: ' + kolem}`);
  G.solids();
  over(!!G.city.lvl.path([x, z + 3], [x - 3, z + 3]), 'po otočení se hráč nedostane ven: ' + kolem);
}
for (const cas of [0, 4, 125]) {
  const { G, Y, misto } = dvur(),
    [x, z] = misto('rampa'),
    m = Y.put('rampa', x, z)!,
    V = Y.rec(m).in;
  let starty = 0;
  (Y as any).hlas = (_: any, co: string) => co === 'start' && starty++;
  for (const [i, n] of V) add(S.store, mk(i, n));
  Y.naplnit(m);
  Y.run(cas);
  Y.take(x, z);
  over(starty === (cas > 100 ? 1 : 0), 'startů ' + starty);
  for (const [i, n] of V) over(G.count(i) >= (starty ? 0 : n), `rampa po ${cas} s: ${i} ${G.count(i)} z ${n}`);
}
for (const co of ['otocit', 'vylepsit'] as const)
  for (const zpet of [true, false]) {
    const { G, Y, B, misto } = dvur(),
      [x, z] = misto('pekarna', (x, z) => !Y.why('pekarna', x, z, 1)),
      m = Y.put('pekarna', x, z)!;
    over(tov.porouchej(G, 'medved') === m, 'porucha nepřišla');
    for (const [i, n] of tov.dalsiStupen(m)!.cena) add(S.store, mk(i, n));
    B.jakoKrok(() => {
      B.dotkni(x, z);
      if (co === 'otocit') B.otocStroj(m);
      else tov.vylepsi(G, m);
    });
    if (zpet) B.zpet();
    over(Y.mach(x, z)?.po === 'medved', `${co}${zpet ? ' a zpět' : ''}: porucha zmizela zadarmo`);
  }
{
  const { Y, B, misto } = dvur(),
    [x, z] = misto('rampa'),
    m = Y.put('rampa', x, z)!;
  for (const [i, n] of Y.rec(m).in) add(S.store, mk(i, 2 * n));
  Y.naplnit(m);
  Y.run(125);
  const den = m.den;
  over(den !== undefined, 'rampa nevystřelila');
  B.jakoKrok(() => (B.dotkni(x, z), B.otocStroj(m)));
  B.zpet();
  over(Y.mach(x, z)?.den === den, 'po kroku zpět smí rampa střílet podruhé za den');
}
for (const [plech, po] of [
  [1, undefined],
  [1, 'medved'],
  [0, 'medved']
] as [number, string | undefined][]) {
  const { G, Y, misto } = dvur(),
    [x, z] = misto('pekarna', (x, z) => !Y.why('opravna', x + 3, z) && !Y.why('vetrnik', x + 5, z)),
    m = Y.put('pekarna', x, z)!;
  m.hp -= plech;
  Y.put('opravna', x + 3, z);
  Y.put('vetrnik', x + 5, z);
  if (po) over(tov.porouchej(G, po) === m, 'porucha nepřišla');
  add(S.store, mk('soucastky', 2));
  Y.run(40);
  over(m.po === po, 'údržba vyhnala ' + po);
  over(m.hp === Y.hpMax(m), 'údržba nechala díru v plechu');
}

// ——— cesty ———
function doma() {
  const { G } = nova('vorkuta', 171995);
  S.t = 8 * 1440 + 20 * 60;
  S.dif = 1;
  G.c.crew = [];
  G.isHome = () => true;
  return G;
}
for (const zam of [true, false])
  for (const kde of ['batoh', 'auto', 'sklad']) {
    const G = doma(),
      a: any = { id: 'a', t: 'sane', kde: 'vorkuta', st: 100, up: [], nak: [] },
      uaz: any = { id: 'b', t: 'uaz', kde: 'vorkuta', st: 100, up: [], nak: [] };
    S.auta = [a, uaz];
    const L = kde === 'batoh' ? S.inv : kde === 'auto' ? uaz.nak : S.store;
    L.push(kusy('maso', 10));
    S.store.push(kusy('chleb', 40));
    if (zam) zamkni(kusy('maso', 1));
    const p = D.planCesty(G, 'inta', a);
    over(p.pal![2] === (zam ? 0 : 10), `${kde}: psi mají ${p.pal![2]} masa`);
    D.odlozNaCestu(p);
    over(has(L, 'maso') === (zam ? 10 : 10 - p.pal![1]), `${kde}, zamčené ${zam}: zbylo ${has(L, 'maso')}`);
  }
for (const kolej of [0, 3, 11, 12, 13, 14, 20])
  for (const ocel of [0, 5, 60]) {
    const G = doma(),
      a: any = { id: 'a', t: 'drezina', kde: 'vorkuta', st: 100, up: [], nak: [] };
    S.auta = [a];
    S.store = ['prkna', 'hrebiky', 'kanystr', 'chleb'].map(i => kusy(i, 180));
    if (kolej) S.store.push(kusy('kolej', kolej));
    if (ocel) S.store.push(kusy('ocel', ocel));
    const p = D.planCesty(G, 'kotlas', a),
      chce = p.oprava?.co.find(q => q[0] === 'ocel')?.[1] || 0;
    D.odlozNaCestu(p);
    const dal = (kolej - has(S.store, 'kolej')) * 5 + (ocel - has(S.store, 'ocel'));
    over(dal >= chce && dal - chce < 5, `kolejnic ${kolej}, oceli ${ocel}: plán chce ${chce}, vzalo se ${dal}`);
    over(has(S.store, 'ocel') === 0 || dal === chce, 'kolejnice se rozřízla, i když ocel byla');
  }
for (const srot of [0, 40, 84])
  for (const veci of [['udice'], ['spacak', 'varic', 'zapalky'], ['spacak', 'varic', 'zapalky', 'udice', 'lyze', 'kompas']]) {
    const V = [true, false].map(rucne => {
      const G = doma();
      if (srot) S.inv.push(kusy('srot', srot));
      S.store.push(kusy('chleb', 50));
      const p0 = (veci.forEach(i => S.store.push(mk(i, 1))), D.planCesty(G, 'inta', null));
      if (rucne)
        for (const i of p0.vyst) {
          S.store.splice(
            S.store.findIndex(s => s.i === i),
            1
          );
          S.inv.push(mk(i, 1));
        }
      const p = D.planCesty(G, 'inta', null);
      return [p.den.toFixed(4), p.jidlo, p.neb, p.zima].join(' ');
    });
    over(V[0] === V[1], `${srot} šrotu, ${veci}: ručně ${V[0]}, samo ${V[1]}`);
  }
for (const t of ['uaz', 'zil', 'drezina', 'sane', 'kolo', 'an2']) {
  // vůz z garáže, který hráč ještě nemá: výstroj leží doma a plán se spočítá taky
  const G = doma();
  S.auta = [];
  for (const i of ['spacak', 'udice', 'lyze', 'kompas']) S.store.push(mk(i, 1));
  S.store.push(kusy('kanystr', 40), kusy('chleb', 40));
  let p: any;
  try {
    p = D.planCesty(G, 'inta', { id: '~', t, kde: S.city, st: 100, up: [], nak: [] } as any);
  } catch (e) {
    over(false, t + ' z garáže: ' + String(e).slice(0, 90));
  }
  over(p?.den > 0, t + ' z garáže nemá plán');
}
for (const z of ['inta', 'jinam', '']) {
  const G = doma();
  S.trate = [klicTrati('vorkuta', 'inta')];
  (stojici as any).zeptej = () => '';
  const spoj = D.cim('inta').find(a => a && D.jeSpoj(a))!,
    bez0 = D.planCesty(G, 'inta', spoj).den;
  (stojici as any).zeptej = () => z;
  over(
    D.planCesty(G, 'inta', spoj).den < bez0 === (z === 'inta'),
    `na nástupišti ${z || 'nikdo'}: cesta ${D.planCesty(G, 'inta', spoj).den} proti ${bez0}`
  );
  (stojici as any).zeptej = () => '';
}
for (const kde of ['uaz', 'sklad', 'batoh'])
  for (const udice of [true, false]) {
    // jede se uvnitř: co karta slíbí naložit, to ve vlaku opravdu je
    const G = doma(),
      a: any = { id: 'a', t: 'parni', kde: 'vorkuta', st: 100, up: [], nak: [], vag: ['sluzba'] },
      b: any = { id: 'b', t: 'uaz', kde: 'vorkuta', st: 100, up: [], nak: [] },
      C = ['vorkuta', 'inta', 'pecora', 'uchta', 'kotlas', 'vologda', 'jaroslavl', 'moskva'];
    S.auta = [a, b];
    S.trate = C.slice(1).map((m, i) => klicTrati(C[i], m));
    over(
      C.slice(1).every((m, i) => opraveno(C[i], m)),
      'trať není celá'
    );
    S.store = [kusy('uhli', 396)];
    (kde === 'uaz' ? b.nak : kde === 'sklad' ? S.store : S.inv).push(kusy('chleb', 10));
    if (udice) S.store.push(mk('udice', 1));
    G.c.crew = [1, 2, 3].map(i => G.novyCrew(clovek('saratov/x' + i, i)));
    const p = D.planCesty(G, 'moskva', a),
      nal = D.nalozit(a, p),
      mam = D.porciVeVlaku(a, nal.L);
    if (p.ne) {
      over(false, 'cesta nejde: ' + p.ne);
      continue;
    }
    over(mam >= Math.min(10, p.jidlo), `${kde}: do vlaku se dostane ${mam} z ${p.jidlo} porcí`);
    D.naloz(a, nal.L);
    D.pribal(p);
    nastup(G, a, bez);
    const q = D.planCesty(G, 'moskva', a);
    over(q.jidlo === p.jidlo && q.mam >= mam, `${kde}, udice ${udice}: na nádraží ${mam}/${p.jidlo}, ve vlaku ${q.mam}/${q.jidlo}`);
  }

console.log(`narovinu: ${n} situací, ${zle} vad`);
if (zle) process.exit(1);

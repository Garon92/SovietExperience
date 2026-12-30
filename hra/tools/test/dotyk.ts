// Na koho a na co hráč dosáhne: výprava, zajetí, cizí byt, sklad přes půl města, krám v jiném městě. A co po ráně opravdu platí.
// Každý případ má i dvojče, na kterém se nic měnit nesmí.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { POV } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { ITEMS } from '../../src/data/items';
import { FOES } from '../../src/data/rules';
import { KRAMY } from '../../src/data/kram';
import { semeno } from '../../src/data/mista';
import { R, rng } from '../../src/core/rng';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { novyClovek } from '../../src/game/lide';
import { Fight } from '../../src/game/combat';
import { Level } from '../../src/world/level';
import { Floor } from '../../src/world/interior';
import { cerpej, dole, mistoU, opustPodz, tikPodz, vstupPodz } from '../../src/game/podzemi';
import { denDoma, predtucha } from '../../src/game/domov';
import { denVyprav, srovnejVypravy, vypravy, vysli } from '../../src/game/vyprava';
import { manzel, odejde, stavV } from '../../src/game/vztahy';
import { okrad, smiOkrast } from '../../src/game/umim';
import { lideTab } from '../../src/ui/lidi';
import { prestup } from '../../src/game/cestuj';
import * as K from '../../src/game/kram';
import * as P from '../../src/game/pult';
import { SPD } from '../../src/game/units';
import { audio } from '../../src/audio/audio';
import { S, setS, newSave, zTextu, mk, add, has, take, dayN, nabiti, svetloZ, svit, zamkni, type Crew, type St } from '../../src/core/state';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 30 && console.log('CHYBA ' + t))),
  bez = () => {},
  blizko = (a: number, b: number) => Math.abs(a - b) < 1e-6;
audio.sfx = audio.scene = bez as any;
SPD.sim = true;
(globalThis as any).innerHeight = 800;
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 } as any);
function nova(id = 'vorkuta', seed = 171995) {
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
  S.t = 1440 * 8 + 720;
  S.jasno = S.t + 28000;
  delete (S as any).uvod;
  Object.assign(S, { inv: [], store: [], eq: {}, parta: [], zamky: [], umi: [], uc: [], vyz: [], rub: 10000, dluhy: [], auta: [], zver: [] });
  const zpravy: string[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{
        c,
        city,
        yard: new Yard(c, city),
        units: [],
        street: [],
        druzi: [],
        vzkazy: [],
        morning: [],
        rozbiteLampy: [],
        floor: null,
        mode: 'volno',
        lock: false
      },
      ...{
        me: { x: 1, z: 1, px: 1.5, pz: 1.5, path: [], play: bez, face: bez, place: bez, at: bez, head: null },
        hrozi: () => null,
        fireNear: () => true
      },
      ...{
        isHome: () => true,
        naDvore: () => false,
        power: () => 1,
        windows: () => 0,
        spraviSam: () => 0,
        prekresli: bez,
        catchUp: () => '',
        spust: bez
      },
      ...{
        yspeed: Game.prototype.yspeed,
        occZaklad: (Game.prototype as any).occZaklad,
        night: Game.prototype.night,
        view: { rechunk: bez, prestav: bez }
      },
      ...{ bezDvora: (f: any) => f(), outLamps: bez, solids: bez, basePpm: () => 1, xpBody: 0, fade: (f: any) => f(), lit: bez, save: bez },
      ...{ enterFloor: bez, e: { scene: { add: bez }, shake: 0 } },
      load() {
        G.c = S.cities[S.city];
        G.city = postav(G.c);
        G.yard = new Yard(G.c, G.city);
      },
      xp: (x: number) => (G.xpBody += x),
      pass: (m: number) => (S.t += m),
      ui: {
        toast: (t: string) => zpravy.push(t),
        proKoho: (_: any, f: any) => f(),
        float: bez,
        hud: bez,
        banner: bez,
        close: bez,
        news: bez,
        vyklid: bez,
        odsun: bez,
        zapisnik: bez,
        cur: ''
      }
    };
  for (const k of ['look2', 'dress', 'checkGoals', 'calm', 'rebuild', 'moodNow', 'drop', 'oblecParty', 'pustDruha']) V[k] = bez;
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  G.ui.G = G;
  return { G, c, city, zpravy };
}
const clovek = (G: any, i: number): Crew => G.novyCrew(novyClovek('vorkuta/c' + i, rng(i), 'sever'));

// ——— 1. petrolejka a baterka mají každá svoje a na dělení času nezáleží ———
for (const co of ['petrolejka', 'baterka'])
  for (const zasoba of [0, 1, 3])
    for (const zbyva of [0, 5, 100])
      for (const minut of [1, 100, 480, 1500]) {
        const zkus = (kusy: number[]) => {
          nova();
          S.eq.svetlo = mk(co);
          const { i, k } = svetloZ();
          if (zasoba) S.inv = [{ i, n: zasoba } as St];
          S.light = co === 'baterka' ? zbyva : 44;
          S.lamp = co === 'baterka' ? 44 : zbyva;
          let sviti = true;
          for (const m of kusy) if (sviti) sviti = svit(m).sviti;
          over((co === 'baterka' ? S.lamp : S.light) === 44, `${co}: ubylo i tomu druhému`);
          return { sviti, v: nabiti(), z: has(S.inv, i), k };
        };
        const a = zkus([minut]),
          b = zkus([minut * 0.6, minut * 0.3, minut * 0.1]),
          ma = zbyva + zasoba * 100,
          chce = minut * a.k,
          kdo = `${co}, ${zbyva} % a ${zasoba} v zásobě, ${minut} min`;
        over(a.sviti === ma > chce, `${kdo}: ${a.sviti ? 'svítí' : 'zhasla'}`);
        over(!a.sviti || blizko(a.v + a.z * 100, ma - chce), `${kdo}: zbylo ${a.v} a ${a.z} ks`);
        over(a.sviti || (!a.v && !a.z), `${kdo}: zhaslá má ${a.v}`);
        over(a.sviti === b.sviti && blizko(a.v, b.v) && a.z === b.z, `${kdo}: po částech ${b.v}/${b.z}, najednou ${a.v}/${a.z}`);
      }
nova();
S.light = 33;
delete S.lamp;
{
  const s: any = zTextu(JSON.stringify(S));
  over(s.lamp === 33 && s.light === 33, `starší pozice: lampa ${s.lamp}, baterka ${s.light}`);
}

// ——— 2. kapsa se vybere jednou, ať se patro postaví kolikrát chce ———
for (const npc of [false, true])
  for (const dni of [0, 13, 14]) {
    const { G } = nova(),
      osoba: any = npc ? { hot: {}, rub: 0, goods: [] } : undefined,
      // po každém příchodu na patro stojí v chodbě nová postava s týmž číslem
      nova1 = (id = '0/0/4/1:d') =>
        ({
          id,
          side: npc ? 'npc' : 'zly',
          st: 'klid',
          foe: FOES.lupic,
          npc: osoba,
          a: { look: { kind: 'najemnik' } },
          x: 1,
          z: 2,
          px: 1,
          pz: 2,
          head: null,
          dist: () => 1
        }) as any;
    S.umi = ['ticKapsa'] as any;
    G.sees = G.vnima = () => false;
    G.fight = G.zlodej = bez;
    G.act = (_p: any, _b: any, f: any) => f();
    const u = nova1();
    G.units = [u];
    G.lvl = { path: () => [], los: () => true, mine: (f: any) => f() };
    if (!smiOkrast(G, u)) {
      over(npc, 'domovníka nejde okrást ani napoprvé');
      continue;
    }
    okrad(G, u);
    over(!smiOkrast(G, u) && !smiOkrast(G, nova1()), `${npc ? 'člověk' : 'domovník'}: po schodech má zase plné kapsy`);
    over(npc || smiOkrast(G, nova1('0/0/4/2:d')), 'soused má kapsy prázdné taky');
    S.t += dni * 1440;
    over(npc || smiOkrast(G, nova1()) === dni >= 14, `po ${dni} dnech: ${smiOkrast(G, nova1()) ? 'plné' : 'prázdné'} kapsy`);
  }

// ——— 3. manželé odejdou spolu, nebo vůbec ———
function dvojice(man: boolean) {
  const x = nova(),
    a = clovek(x.G, 1),
    b = clovek(x.G, 2);
  a.rysy = b.rysy = [];
  x.c.crew = [a, b];
  x.c.stations = {} as any;
  S.vzt = { [[a.id, b.id].sort().join('|')]: { v: 90, t: man ? 'man' : 'par', od: 1 } } as any;
  return { ...x, a, b };
}
for (const man of [true, false])
  for (const druhy of ['chce', 'nechce', 'výprava', 'zajetí', 'parta']) {
    const { G, c, a, b } = dvojice(man),
      N: string[] = [];
    over((stavV(a, b) === 'manzele') === man && !!manzel(a) === man, 'dvojice není, co má být');
    Object.assign(a, { ver: 0, mood: -3 });
    Object.assign(b, druhy === 'chce' ? { ver: 0, mood: -3 } : { ver: 90, mood: 2 });
    if (druhy === 'výprava') b.vyp = 'v1';
    if (druhy === 'zajetí') b.vyp = 'pan';
    if (druhy === 'parta') ((c.crew = [a]), (S.parta = [b]));
    S.store = [mk('chleb', 40)];
    denDoma(G, N, (i: string, k = 1) => void add(S.store, mk(i, k)));
    const L = [...c.crew, ...S.parta],
      ma = man ? (druhy === 'chce' ? 0 : 2) : druhy === 'chce' ? 0 : 1;
    over(L.length === ma, `${man ? 'manželé' : 'pár'}, druhý ${druhy}: zůstalo ${L.length}, ${N.join(' · ')}`);
    over(!man || druhy === 'chce' || (N.filter(t => /odejít\. Bez /.test(t)).length === 1 && a.ver! > 4), `druhý ${druhy}: nikdo neřekl proč`);
  }
for (const man of [true, false])
  for (const pan of [true, false]) {
    const { c, a, b } = dvojice(man);
    if (pan) b.vyp = 'pan';
    const L = odejde(a);
    over(L.length === (man && !pan ? 2 : 1) && c.crew.length === 2 - L.length, `odejde: šlo jich ${L.length}`);
  }

// ——— 4. okno Lidé: co jde komu na dálku ———
function okno(G: any, q: Crew) {
  const host: any = {
    innerHTML: '',
    scrollTop: 0,
    addEventListener: bez,
    querySelector() {
      return this;
    }
  };
  lideTab(G.ui, host, q.id);
  const klik = (sel: string, dataset: any, disabled = false) =>
      host.onclick({ stopPropagation: bez, target: { closest: (k: string) => (k === sel ? { dataset, disabled } : null) } }),
    tl = (c: string) =>
      host.innerHTML
        .split('<button')
        .slice(1)
        .map((s: string) => s.split('>')[0])
        .find((s: string) => s.includes(`data-c="${c}"`)) as string | undefined;
  return { host, klik, jde: (c: string) => !!tl(c) && !/\sdisabled/.test(tl(c)!), stisk: (c: string) => klik('[data-c]', { c }) };
}
const chce = (G: any, p: string): Crew => {
  for (let i = 1; i < 3000; i++) {
    const k = novyClovek('vorkuta/f' + i, rng(i), 'sever');
    if (k.prani !== p) continue;
    return G.novyCrew(k);
  }
  throw Error('Chybí ' + p);
};
for (const p of ['spolecnost', 'vec'])
  for (const kde of ['doma', 'výprava', 'parta v cizím bytě', 'hráč venku']) {
    const { G, c } = nova(),
      q = chce(G, p);
    c.crew = kde.startsWith('parta') ? [] : [q];
    if (kde.startsWith('parta')) S.parta = [q];
    if (kde === 'výprava') ((q.vyp = 'v500'), (S.vypravy = [{ id: 'v500', typ: 'pruzkum', kdo: [q.id], m: S.city, do: dayN() + 2 }]));
    if (kde !== 'doma' && kde !== 'výprava') G.isHome = () => false;
    if (kde.startsWith('parta')) G.floor = { b: { id: 0 }, sec: 0, f: 0 };
    const vec = p === 'vec' ? S.lide[q.id].pn! : 'caj';
    S.store = [mk(vec, 1)];
    const O = okno(G, q),
      smi = kde === 'doma',
      ver = q.ver ?? 50,
      t = S.t;
    over(O.jde('prani') === smi, `${p}, ${kde}: přání ${smi ? 'nejde' : 'jde'} splnit`);
    O.stisk('prani');
    over(
      (q.ver ?? 50) > ver === smi && has(S.store, vec) === (smi ? 0 : 1) && S.t > t === (smi && p === 'spolecnost'),
      `${p}, ${kde}: klik dopadl jinak`
    );
    // co má u sebe, dá člověku z party i v cizím bytě
    if (kde.startsWith('parta')) {
      S.inv = [mk(vec, 1)];
      const O2 = okno(G, q);
      over(O2.jde('prani'), `${p}: z batohu to parťákovi nejde`);
      O2.stisk('prani');
      over(!has(S.inv, vec) && has(S.store, vec) === 1, `${p}: vzalo se to ze skladu přes půl města`);
    }
  }
for (const kde of ['doma', 'cizí byt'])
  for (const zdroj of ['sklad', 'batoh']) {
    const { G } = nova(),
      q = clovek(G, 7);
    S.parta = [q];
    q.eq = { zbran: mk('sekera') } as any;
    if (kde !== 'doma') ((G.isHome = () => false), (G.floor = { b: { id: 0 }, sec: 0, f: 0 }));
    const sks = Object.keys(ITEMS).find(i => ITEMS[i].slot === 'zbran' && ITEMS[i].ammo)!;
    (zdroj === 'sklad' ? S.store : S.inv).push(mk(sks));
    const O = okno(G, q),
      dosah = kde === 'doma' || zdroj === 'batoh';
    O.klik('[data-s]', { s: 'zbran' });
    over(O.host.innerHTML.includes('data-k="v0"') === dosah, `výbava, ${kde}, ${zdroj}: věc ${dosah ? 'chybí' : 'je'} v nabídce`);
    if (!dosah) continue;
    O.klik('.gr .it[data-k]', { k: 'v0' });
    over(q.eq!.zbran!.i === sks, `výbava, ${kde}, ${zdroj}: nevzal si ji`);
    over((kde === 'doma' ? has(S.store, 'sekera') : has(S.inv, 'sekera')) === 1, `výbava, ${kde}: stará zbraň je jinde, než má`);
  }
for (const vyp of [undefined, 'v500', 'pan'])
  for (const kdo of ['on', 'manžel']) {
    const { G, c, a, b } = dvojice(true),
      q = kdo === 'on' ? a : b;
    if (vyp) a.vyp = vyp;
    if (vyp === 'v500') S.vypravy = [{ id: 'v500', typ: 'pruzkum', kdo: [a.id], m: S.city, do: dayN() + 2 }];
    a.eq = { zbran: mk('sekera') } as any;
    const O = okno(G, q);
    if (vyp !== 'pan' || kdo !== 'on') over(O.jde('pryc') === !vyp, `poslat pryč, ${vyp || 'doma'}, ${kdo}: ${vyp ? 'jde' : 'nejde'}`);
    O.stisk('pryc');
    O.stisk('pryc');
    over(
      c.crew.length === (vyp ? 2 : 0) && has(S.store, 'sekera') === (vyp ? 0 : 1),
      `poslat pryč, ${vyp || 'doma'}, ${kdo}: zbylo ${c.crew.length}`
    );
  }

// ——— 5. výprava, ve které nikdo není, nezabírá místo ———
for (const zije of [true, false]) {
  const { G, c } = nova(),
    a = clovek(G, 1),
    b = clovek(G, 2);
  S.umi = ['velVyprava'] as any;
  a.zran = b.zran = 0;
  c.crew = zije ? [a, b] : [b];
  if (zije) a.vyp = 'v500';
  S.vypravy = [{ id: 'v500', typ: 'karty', kdo: [a.id], m: S.city, do: dayN() + 2 }];
  S.store = [mk('chleb', 20)];
  srovnejVypravy();
  over(vypravy().length === (zije ? 1 : 0), `výprava, ${zije ? 'někdo na ní je' : 'prázdná'}: zapsaných ${vypravy().length}`);
  const z = vysli(G, 'karty', [b]);
  over(!!z === zije, `další výprava: ${z || 'vyšla'}`);
  S.t += 4 * 1440;
  const N: string[] = [];
  denVyprav(G, N);
  over(!vypravy().length && !a.vyp && !b.vyp && N.length > 0, `návrat: ${N.join(' · ')}`);
}

// ——— 6. předtuchu má jen ten, kdo tu je ———
for (const kde of ['doma', 'výprava', 'zajetí', 'parta', 'nikdo']) {
  const { G, c } = nova(),
    q = clovek(G, 3);
  q.rysy = kde === 'nikdo' ? [] : ['cernovidec'];
  if (kde === 'parta') S.parta = [q];
  else c.crew = [q];
  if (kde === 'výprava') q.vyp = 'v1';
  if (kde === 'zajetí') q.vyp = 'pan';
  over(predtucha() === (kde === 'doma' || kde === 'parta'), `předtucha, ${kde}: ${predtucha()}`);
}

// ——— 7. krám ———
function kram() {
  const x = nova('saratov', 123457);
  x.c.lidi = 5;
  for (const [i, k] of KRAMY[0].cena) add(S.store, mk(i, k));
  const ne = K.stavKram(x.G, 1);
  if (ne) throw Error(ne);
  return { ...x, k: S.kram! };
}
const vystav = (i: string, k: number) => K.vystav(S.store, add(S.store, mk(i, k)) as St, k);
for (const jak of ['Zaplatit', 'Dát vzorek', 'Chtít vidět průkaz', 'nic']) {
  const { G, k } = kram();
  for (const i of ['chleb', 'srot', 'obvaz']) vystav(i, 20);
  const ctx: any = { G, k, p: { d: 'babka', i: 'chleb' }, n: novyClovek('vorkuta/k', rng(3), 'sever'), id: 'h1' },
    Q = P.PRIBEHY.kontrola,
    h = Q.f(ctx)!,
    dalsi = Q.f({ ...ctx, id: 'h2' })!;
  over(Q.kdy!(ctx) && P.plati(k, dalsi), 'kontrola nemá proč přijít');
  if (jak !== 'nic') h.volby.find(v => v.cs === jak)!.f();
  over(
    P.plati(k, dalsi) === (jak === 'nic') && Q.kdy!(ctx) === (jak === 'nic'),
    `kontrola po „${jak}“: ${P.plati(k, dalsi) ? 'přijde hned další' : 'nepřijde'}`
  );
  S.t += 9 * 1440;
  over(Q.kdy!(ctx) === (jak === 'nic'), `kontrola po „${jak}“, devátý den`);
  S.t += 21 * 1440;
  over(Q.kdy!(ctx), `kontrola po „${jak}“ už nikdy nepřijde`);
}
for (const kde of ['sklad', 'batoh', 'regál'])
  for (const zam of [false, true]) {
    const { G, k } = kram(),
      o: any = { i: 'srot', n: 4, c: 30, do: dayN() + 3, kdo: 'Z', por: '' };
    k.ob = [o];
    if (kde === 'regál') vystav('srot', 4);
    else (kde === 'sklad' ? S.store : S.inv).push(...[mk('srot', 4)].flat());
    if (zam) zamkni(mk('srot', 1));
    const jde = !zam || kde === 'regál',
      rub = S.rub;
    over(K.maNaObj(o) === jde, `objednávka, ${kde}, ${zam ? 'zamčeno' : 'volné'}: ${K.maNaObj(o)}`);
    over(jde || K.proObj(o) === 'máš jen zamčené', `objednávka, ${kde}: důvod „${K.proObj(o)}“`);
    over(K.predejObj(G, o) === jde && S.rub - rub === (jde ? 30 : 0), `objednávka, ${kde}, ${zam ? 'zamčeno' : 'volné'}: předání`);
  }
for (const necham of [0, 4, 10]) {
  const { c, k } = kram();
  k.Z = [];
  k.d = { ocel: 10 };
  take(S.store, S.store.find(s => s.i === 'ocel') || mk('ocel'), 999);
  S.store = S.store.filter(s => s.i !== 'ocel').concat(mk('ocel', 10));
  c.min = { ocel: necham } as any;
  k.t = S.t += 1440;
  const kus = ITEMS.ocel.stack || 1,
    zustane = Math.min(10, necham * kus);
  K.denKram([]);
  over(
    has(S.store, 'ocel') === zustane && has(k.Z, 'ocel') === 10 - zustane,
    `ranní doplnění, nechat ${necham}: doma ${has(S.store, 'ocel')}, regál ${has(k.Z, 'ocel')}`
  );
}
for (const zav of [false, true])
  for (const konec of ['odejde', 'načte']) {
    const { G, k } = kram();
    vystav('chleb', 20);
    S.t = Math.floor(S.t / 1440) * 1440 + 720;
    k.t = S.t;
    if (zav) k.zav = 1;
    over(P.stoupniSi(G) && K.otevreno(k), `za pultem je krám ${zav ? 'i tak zavřený' : 'zavřený'}`);
    if (konec === 'odejde') P.odejdi(G);
    else {
      // pozice uložená za pultem: po načtení nikdo za pultem nestojí
      const s = JSON.parse(JSON.stringify(k));
      P.odejdi(G);
      S.kram = s;
      P.kramTick(G, 1 / 60);
    }
    over(
      !!S.kram!.zav === zav && !S.kram!.ja,
      `po obsluze (${konec}): ${S.kram!.zav ? 'zavřeno' : 'otevřeno'}, mělo být ${zav ? 'zavřeno' : 'otevřeno'}`
    );
  }
for (const kde of ['u pultu', 'daleko', 'doma', 'jiné město']) {
  const { G, k } = kram();
  for (const i of ['chleb', 'srot', 'obvaz']) vystav(i, 20);
  const p = K.predPult(k);
  [G.me.px, G.me.pz] = kde === 'daleko' ? [p[0] + 60, p[1]] : p;
  G.ui.cur = 'map';
  P.kramTick(G, 1 / 60);
  if (kde === 'doma') ((G.floor = { b: { id: 0 }, sec: 0, f: 0 }), P.kramTick(G, 1 / 60));
  if (kde === 'jiné město') prestup(G, 'penza', S.t);
  let kradl = 0;
  for (let i = 0; i < 400; i++) {
    k.Z.forEach(s => (s.n = 20));
    if (K.navsteva(k, rng(i)).jak === 'kradl') kradl++;
  }
  over(kradl > 0 === (kde !== 'u pultu'), `krám, hráč ${kde}: ukradeno ${kradl}×`);
}

// ——— 8. rána, střela a kdo krade ———
function boj() {
  const x = nova(),
    { G } = x;
  G.mode = 'boj';
  G.lvl = new Level('patro', 0, 0, 24, 7);
  Object.assign(G.me, { x: 2, z: 3, px: 2.5, pz: 3.5, side: 'ja', fx: {}, face: bez });
  G.night = () => 0;
  G.hurt = (kolik: number) => (S.hp -= kolik);
  G.naDosah = (u: any) => u.dist(G.me) < 12;
  G.klidny = Game.prototype.klidny;
  G.house = () => ({ klid: 0 });
  const V: any = { G, tiles: { count: 0 }, ef: { vKouri: () => false }, my: true, ap: 6, mates: [], foes: [], down: [], round: 1, zuri: new Set() };
  Object.assign(V, { used: new Set(), calc: bez, busy: false, over: false, radKolo: {}, reach: new Map(), part: 'telo', sipky: 0, cd: 0 });
  Object.assign(V, { occ: () => false, blow: bez, blood: bez, done: bez, kill: (u: any) => (u.st = 'mrtvy') });
  const f: any = (G.F = Object.create(Fight.prototype));
  for (const k in V) Object.defineProperty(f, k, { value: V[k], writable: true, configurable: true });
  const zly = (id: string, jm: string, X: number, v: any = {}) => {
    const d = FOES[id],
      u: any = {
        x: X,
        z: 3,
        px: X,
        pz: 3,
        side: 'zly',
        y: 0,
        k: 1,
        mor: 75,
        st: 'klid',
        hp: d.hp,
        max: d.hp,
        fx: {},
        id: jm,
        vis: true,
        ry: 0,
        D: 1,
        uhnul: 0
      };
    Object.assign(u, { a: { look: d.look[0] }, play: bez, face: bez, foe: d, dist: (q: any) => Math.max(Math.abs(X - q.x), Math.abs(3 - q.z)) }, v);
    G.units.push(u);
    return u;
  };
  return { ...x, f, zly };
}
for (const strela of [true, false])
  for (const metru of [1, 9])
    for (const vesta of [true, false]) {
      const { f, zly } = boj(),
        u = zly('vojak', 'a:0', 2 + metru);
      f.foes = [u];
      if (vesta) S.eq.telo = Object.assign(mk(Object.keys(ITEMS).find(i => ITEMS[i].slot === 'telo')!), { jm: 'olovo' });
      S.hp = 100;
      f.meZasah(200, u, false, strela);
      const ubylo = 100 - S.hp;
      over(ubylo <= 15 === (vesta && strela), `${strela ? 'střela' : 'rána'} na ${metru} m, ${vesta ? 've vestě' : 'bez vesty'}: ubylo ${ubylo}`);
    }

// ——— 9. kdo se přidá do cizího boje ———
for (const [jm, v, prida] of [
  ['cizi:0', {}, true],
  ['cizi:0', { spi: 1e6 }, false],
  ['tlupa:1', {}, true],
  ['tlupa:1', { spi: 1e6 }, false],
  ['tlupa:1', { spi: 1e12 }, true],
  ['cizi:0', { pes: 1 }, false],
  ['cizi:0', { pes: 1, angry: true }, true],
  ['cizi:0', { spi: 1 }, true]
] as [string, any, boolean][]) {
  const { f, zly } = boj();
  f.foes = [zly('maroder', 'tlupa:0', 5)];
  if (v.pes) S.str = ['psi'] as any;
  const u = zly(v.pes ? 'pes' : 'maroder', jm, 7, v);
  f.join();
  const kdo = `${jm} ${JSON.stringify(v)}`;
  over(f.foes.includes(u) === prida, `${kdo}: ${prida ? 'nepřidal se' : 'přidal se'}`);
  over(!prida || !(u.spi > S.t), `${kdo}: bojuje a spí`);
  if (prida || v.pes) continue;
  f.hluk(40);
  over(!f.foes.includes(u), `${kdo}: vzbudil ho výstřel`);
}

// ——— 10. čerpadlo doběhne jednou, ať hráč odejde kudykoli ———
for (const jak of ['počká', 'odejde', 'přestaví se patro', 'nečerpal']) {
  const { G, c, city } = nova('vorkuta', 123458),
    pz: any = c.pz;
  pz.sv = 1;
  const patro = () => new Floor(city.blds[pz.b], pz.sec, -2, c.seed, { own: new Set(), fixed: {}, kraj: c.kraj, pz } as any),
    F = (G.floor = patro()),
    A = mistoU(F, 'cerp')!;
  Object.assign(G.me, { x: A[0], z: A[1], px: A[0] + 0.5, pz: A[1] + 0.5 });
  G.xp = (x: number) => (G.xpBody += x);
  vstupPodz(G, F);
  // za první vkročení do podzemí jsou zkušenosti zvlášť
  G.xpBody = 0;
  if (jak !== 'nečerpal') cerpej(G);
  const tiky = (k: number) => {
    for (let i = 0; i < k; i++) {
      if (dole()) (dole() as any).hluk = 100;
      tikPodz(G, 0.1);
    }
  };
  tiky(60);
  if (jak === 'přestaví se patro') {
    const zbyva = dole()!.cerpa;
    vstupPodz(G, (G.floor = patro()));
    over(blizko(dole()!.cerpa, zbyva) && !pz.vo && !G.xpBody, `čerpadlo, ${jak}: zbývá ${dole()!.cerpa} z ${zbyva}`);
  }
  if (jak === 'odejde' || jak === 'nečerpal') ((G.floor = null), opustPodz());
  const hned = !!pz.vo;
  tiky(260);
  opustPodz();
  over(!!pz.vo === (jak !== 'nečerpal') && (jak !== 'odejde' || hned), `čerpadlo, ${jak}: voda ${pz.vo ? 'pryč' : 'stojí'}`);
  over(G.xpBody > 0 === (jak !== 'nečerpal') && G.xpBody < 180, `čerpadlo, ${jak}: zkušeností ${G.xpBody}`);
}

console.log(`${n} situací, ${zle} vad`);
if (zle) process.exit(1);

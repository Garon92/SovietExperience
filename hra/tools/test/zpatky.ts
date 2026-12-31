// Co člověk zvedl, vsadil, poslal na cestu nebo přestavěl, to po něm zůstane tam, kde to nechal: po zavření hry i po návratu.
// Každé pravidlo i s druhou stranou: co se nemělo změnit, to se nezměnilo.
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
import { tma as tmaTed } from '../../src/game/nebe';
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
import { ULICE, cenaU } from '../../src/data/ulice';
import { PROPS } from '../../src/world/props';
import { mojeRany } from '../../src/game/sila';
import { mod, maNastroj } from '../../src/core/state';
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

/** Ulice kolem domova: pokládání a zvedání bez obrazu. */
const naUlici = (id = 'vorkuta', seed = 171995) => {
  const q = nova(id, seed),
    { G } = q;
  S.t = 1440 * 29 + 15 * 60;
  Object.assign(G, { bezDvora: (f: any) => f(), dropProp: (i: number) => (G.city.props[i].off = true) && (() => (G.city.props[i].off = false)) });
  Object.assign(G, { can: () => true, pay: bez, lamps: bez, isHome: () => true });
  return q;
};
const mistoU = (G: any, k: string, od = 0): [number, number] | undefined => {
  const o = U.dvereU(G.c, G.city)!;
  for (let a = -12; a < 26; a++)
    for (let d = 0; d < 26; d++) {
      const x = o[0] + a + (PROPS[k as 'lavicka'].w % 2) / 2,
        z = o[1] + d + (PROPS[k as 'lavicka'].d % 2) / 2;
      if (!U.smiU(G, k as any, x, z, 0) && !U.zahradi(G, k as any, x, z, 0) && od-- <= 0) return [x, z];
    }
};
const postavU = (G: any, k: string, od = 0) => {
  const m = mistoU(G, k, od);
  if (!m) return;
  for (const [i, n] of cenaU(k as any)) add(S.store, mk(i, n));
  over(U.polozU(G, { k, novy: true, seed: 1234 + od } as any, m[0], m[1], 0), k + ': nejde postavit');
  return G.city.props.findLast((p: any) => p.ul && p.k === k && !p.off);
};
const znovu = (G: any) => (nacti(), G.load());

// ═════════ ulice: co drží hráč v ruce, to po načtení stojí právě jednou ═════════
for (const k of ['lavicka', 'lucerna', 'zelnik', 'jablon'].filter(k => ULICE[k]))
  for (const konec of ['ruka', 'nove', 'zpet', 'rozebrat', 'zapis']) {
    const { G } = naUlici(),
      p = postavU(G, k);
    if (!p) continue;
    const kde = p.ul.slice(0, 5).join(),
      id = p.ul[6];
    over(id > 0, k + ': věc nemá své číslo');
    const v = U.zvedniU(G, p)!;
    over(!G.c.ulice.length, k + ': zvednutá věc pořád stojí');
    if (konec === 'nove') {
      const m = mistoU(G, k, 7)!;
      U.polozU(G, v, m[0], m[1], 0);
      over(G.c.ulice.length === 1 && G.c.ulice[0][1] === m[0] && G.c.ulice[0][6] === id, k + ': přenesená věc');
    } else if (konec === 'zpet') U.vratU(G, v);
    else if (konec === 'rozebrat') U.rozeberU(G, v);
    znovu(G);
    const L = (S.cities.vorkuta.ulice || []).map((q: any) => q.slice(0, 5).join()),
      stoji = G.city.props.filter((q: any) => q.ul && !q.off).length;
    if (konec === 'rozebrat') over(!L.length && !stoji, `${k}: rozebraná se vrátila`);
    else over(L.length === 1 && stoji === 1 && (konec === 'nove' || L[0] === kde), `${k} ${konec}: po načtení ${L.length}×, ve městě ${stoji}×`);
    // co stojí z minulého města, to se podruhé nepoloží
    if (konec === 'ruka') over(!U.polozU(G, v, 1, 1, 0) && G.c.ulice.length === 1, k + ': z ruky se položila podruhé');
  }

// ═════════ ulice: co hráč s věcí udělal, patří té věci a ne jejímu pořadí ═════════
for (const pocet of [2, 3])
  for (let ktera = 0; ktera < pocet; ktera++)
    for (const co of ['nacti', 'uklid', 'zvedni']) {
      const { G } = naUlici(),
        P = Array.from({ length: pocet }, (_, i) => postavU(G, 'lavicka', i * 9)).filter(Boolean);
      if (P.length < pocet) continue;
      over(new Set(P.map((p: any) => p.ul[6])).size === pocet, 'dvě věci mají stejné číslo');
      const klic = (p: any) => U.klicVenku(G.city, G.city.props.indexOf(p), p),
        k0 = klic(P[ktera]);
      over(!/^v:/.test(k0) && new Set(P.map(klic)).size === pocet, 'klíč věci ' + k0);
      (G.c.venku ||= {})[k0] = 1e9;
      const cislo = P[ktera].ul[6];
      if (co === 'uklid') {
        const i = G.city.props.findIndex((p: any, i: number) => i < G.city.stale && !p.off && !p.ul && PROPS[p.k as 'lavicka'].solid);
        G.city.props[i].off = true;
      }
      if (co === 'zvedni') U.vratU(G, U.zvedniU(G, P[(ktera + 1) % pocet])!);
      znovu(G);
      for (const p of G.city.props.filter((p: any) => p.ul && !p.off))
        over((G.c.venku[klic(p)] === 1e9) === (p.ul[6] === cislo), `lavička ${p.ul[6]} z ${pocet}: použitá je ${cislo} (${co})`);
    }

// ═════════ ulice: lampa bere proud ze sklepa, lucerna ne ═════════
for (const el of [0, 1, 3])
  for (const tma of [-10, 0, 180])
    for (const h of [6, 12, 18, 23]) {
      const { G } = naUlici();
      S.t = 1440 * 29 + h * 60;
      Object.assign(Object.values(G.c.houses)[0] as any, { el, tma: tma ? S.t + tma : 0 });
      const noc = tmaTed() > 0.4;
      over(U.sviU(G.c, 'lucerna') === noc, `lucerna v ${h}`);
      over(U.sviU(G.c, 'lampa_ulice') === (noc && el > 0 && tma <= 0), `lampa v ${h}, proud ${el}, pojistky ${tma}`);
    }

// ═════════ ulice: dokud je tma, lampy svítí, a za světla ne. Platí i na severu, kde se rozednívá v poledne ═════════
for (const mesto of ['vorkuta', 'dikson', 'saratov'])
  for (const den of [1, 4, 11, 18, 25]) {
    const { G } = naUlici();
    G.c = S.cities[mesto] || G.c;
    S.city = mesto;
    let sviti = true,
      zmen = 0;
    for (let i = 0; i < 144; i++) {
      S.t = den * 1440 + i * 10;
      const n = U.sviU(G.c, 'lucerna', sviti);
      if (n !== sviti) zmen++;
      sviti = n;
      const t = tmaTed();
      over(t < 0.5 || n, `${mesto} den ${den}, ${(i / 6).toFixed(1)} h: tma ${t.toFixed(2)} a nesvítí`);
      over(t > 0.25 || !n, `${mesto} den ${den}, ${(i / 6).toFixed(1)} h: za světla ${t.toFixed(2)} svítí`);
    }
    over(zmen <= 3, `${mesto} den ${den}: za den se lampy přepnuly ${zmen}×`);
  }

// ═════════ dostavěný dům: ví, co je zač, a co stálo na pozemku, je ve skladu ═════════
for (const d of PR.STAVENI)
  for (const kde of ['doma', 'jinde', 'stara']) {
    const { G } = naUlici();
    const q = PR.pozemky(G, d)[0];
    if (!q) continue;
    over(PR.zacniStavbu(G, d, q), d.id + ': nejde začít');
    const p = S.cities.vorkuta.pristav!.at(-1)!;
    if (kde !== 'doma') presun(G, 'inta');
    S.t = 1440 * p.do + 600;
    PR.denStavby([]);
    const D = () => Object.entries(S.cities.vorkuta.houses).filter(([k]) => k.startsWith(p.b + '/'));
    over(p.ok && D().length > 0, `${d.id} ${kde}: dům nestojí`);
    if (kde === 'stara') {
      for (const [, h] of D()) delete (h as any).druh;
      PR.srovnejPristav();
    }
    nacti();
    over(
      D().every(([, h]: any) => h.druh === p.k),
      `${d.id} ${kde}: dům neví, že je ${p.k}`
    );
  }
{
  let zkouseno = 0;
  for (const k of ['zelnik', 'lavicka', 'lucerna'].filter(k => ULICE[k])) {
    const { G } = naUlici(),
      d = PR.DRUHS.chalupa,
      q0 = PR.pozemky(G, d)[0],
      x = q0.x + 3 + (PROPS[k as 'lavicka'].w % 2) / 2,
      z = q0.z + 3 + (PROPS[k as 'lavicka'].d % 2) / 2;
    for (const p of G.city.props) if (Math.abs(p.x - x) < 5 && Math.abs(p.z - z) < 5 && !p.ul) p.off = true;
    for (const [i, n] of cenaU(k as any)) add(S.store, mk(i, n));
    over(U.polozU(G, { k, novy: true, seed: 5 } as any, x, z, 0), k + ' na parcelu');
    const q = PR.pozemky(G, d, 60).find(q => q.x === q0.x && q.z === q0.z);
    if (!q) continue;
    zkouseno++;
    over(q.moje === 1, `${k}: pozemek hlásí ${q.moje} mých věcí`);
    S.store = [];
    PR.zacniStavbu(G, d, q);
    znovu(G);
    const cekam = U.zbudeP({ k, ul: [k, x, z, 0, 5, 0, 1] as any }) || [];
    over(!G.c.ulice.length, k + ': pod stavbou pořád stojí moje věc');
    for (const [i, n] of cekam) over(has(S.store, i) === n, `${k}: do skladu ${has(S.store, i)}× ${i}, má být ${n}`);
    znovu(G);
    for (const [i, n] of cekam) over(has(S.store, i) === n, `${k}: po dalším načtení ${has(S.store, i)}× ${i}`);
  }
  over(zkouseno > 0, 'žádná věc pod stavbou se nezkusila');
}

// ═════════ dopisy, výtahy a sliby jen do domů, do kterých se dá vejít ═════════
for (const seed of [171995, 5, 77]) {
  const { G } = naUlici('vorkuta', seed);
  PR.zacniStavbu(G, PR.DRUHS.vez || PR.STAVENI[0], PR.pozemky(G, PR.DRUHS.vez || PR.STAVENI[0])[0]);
  znovu(G);
  const vchody = new Set(G.city.entries.map((e: any) => e.b + '/' + e.sec));
  for (let i = 0; i < 120; i++) {
    const v = i % 2 ? G.volnyByt() : (Hra.prototype as any).kterykoliByt?.call(G, new Set());
    if (!v) continue;
    const k = Array.isArray(v) ? v.join('/') : typeof v === 'string' ? v : v.key || [v.b, v.sec, v.f, v.a].join('/');
    over(vchody.has(k.split('/').slice(0, 2).join('/')) && maVchod(G, k), `byt ${k} nemá vchod`);
  }
}

// ═════════ trasy: na půl cesty se nevyjede a co došlo, to se dožene ═════════
const naTrasu = (o: { rub?: number } = {}) => {
  const q = nova('vorkuta', 171995),
    { G } = q;
  S.t = 1440 * 8 + 1200;
  presun(G, 'inta');
  presun(G, 'vorkuta');
  S.t = 1440 * 8 + 1200;
  Object.assign(Object.values(G.c.houses)[0] as any, { top: 1, el: 1 });
  prepocti(G);
  prijdou(G.c, 6);
  S.store = [kusy('chleb', 80), kusy('ocel', 90)];
  const a = auto('uaz', 'a');
  S.auta = [a];
  S.rub = 99999;
  zapisCeny('inta');
  const r = T.zalozTrasu(G, a, 'vorkuta', 'inta', 'kov', '', 0, { sklad: true, tdo: true } as any);
  over(r === 'ok', 'trasa: ' + r);
  S.rub = o.rub ?? 99999;
  const den = () => {
    const N: string[] = [];
    S.t += 1440;
    T.denTras(G, N);
    return N;
  };
  return { ...q, a, t: T.trasy()[0], den };
};
{
  const j = naTrasu(),
    p = T.jizda(j.G, j.a, 'vorkuta', 'inta'),
    q = AUT.uaz.pali!,
    pal = (p.km / 100) * q[1] * it(q[0]).val;
  over(!p.ne && pal > 20, 'jízda do Inty ' + text(p));
  for (const rub of [0, 3, 9, 20, pal * 0.6, pal * 2, 9999]) {
    const { t, den, a } = naTrasu({ rub });
    let dopredu = t.p;
    const N = den(),
      jede = t.p > 0 || t.jede;
    over(S.rub >= 0, `${rub} ₽: kasa v mínusu ${S.rub}`);
    if (jede && t.proc === 'palivo') over(T.coDela(t).includes('palivo'), `${rub} ₽: stojí a neví se proč (${T.coDela(t)})`);
    // s dost penězi se dojede, bez nich se ani nevyjede
    if (rub < pal) over(!t.p, `${rub} ₽ z ${pal}: vyjelo se na půl cesty (${t.p}) ${text(N)}`);
    if (rub === 9999) over(t.p > 0.3, 'plná kasa nejede ' + t.p + ' ' + T.coDela(t) + text(N) + text(t) + has(S.store, 'ocel'));
    // a po penězích se rozjede sama
    S.rub = 9999;
    dopredu = t.p;
    den();
    den();
    over(t.p !== dopredu || has(skladV('inta')!, 'ocel') > 0, `${rub} ₽: po doplnění kasy se nerozjela`);
    over(a.st > 0, 'auto');
  }
}
for (const [rub, plne] of [
  [0, false],
  [1, false],
  [40, false],
  [100, false],
  [99999, true]
] as const)
  for (const zrusit of [false, true]) {
    const { t, a, den } = naTrasu();
    a.st = 11;
    t.jede = undefined as any;
    t.p = 0;
    S.rub = rub + 0;
    const pred = S.rub,
      N = den(),
      dal = N.some(x => x.includes('v opravně'));
    if (!dal) {
      over(a.st <= 11.01, `${rub} ₽: opravilo se zadarmo na ${a.st}`);
      continue;
    }
    const dal2 = t.opr!;
    over(dal2.c <= pred && dal2.c > 0 && a.st <= 11.01, `${rub} ₽: opravené dřív, než je hotovo (${a.st})`);
    over(plne ? dal2.st > 69.9 : dal2.st < 70, `${rub} ₽: slíbená oprava na ${dal2.st}`);
    if (zrusit) {
      const kasa = S.rub;
      T.zrusTrasu(t);
      over(Math.abs(S.rub - kasa - dal2.c) < 1e-6 && a.st <= 11.01, `zrušená oprava: vráceno ${S.rub - kasa} z ${dal2.c}, stav ${a.st}`);
    } else {
      S.rub = 9999;
      den();
      den();
      den();
      over(
        a.st >= Math.max(4, dal2.st - 22 - 6), // jedno přepadení po cestě bere dvaadvacet
        `${rub} ₽: po opravě ${a.st}, slíbeno ${dal2.st}`
      );
    }
  }
// Severka jezdí s hráčem, ne s řidičem
for (const kde of ['nikde', 'batoh', 'sklad']) {
  const { G, a } = naTrasu();
  const bezni = T.jizda(G, a, 'vorkuta', 'inta').km;
  if (kde !== 'nikde') (kde === 'batoh' ? S.inv : S.store).push({ i: 'kompas', n: 1, jm: 'sever' } as any);
  over(T.jizda(G, a, 'vorkuta', 'inta').km === bezni, `řidič jede podle Severky (${kde})`);
}

// ═════════ vrak na laně jede s autem a nikdy nezůstane viset za prázdnem ═════════
for (const vlek of [false, true]) {
  const { G } = nova('vorkuta', 171995);
  objev('inta');
  S.umi = ['rizVlek'];
  const a = auto('uaz', 'a'),
    v = auto('ziguli', 'v', 'vorkuta', { vrak: 1, vlek: vlek ? 'a' : undefined });
  S.auta = [a, v];
  zapisCeny('inta');
  S.store = [kusy('ocel', 90)];
  const r = T.zalozTrasu(G, a, 'vorkuta', 'inta', 'kov', '', 0, { sklad: true, tdo: true } as any);
  over(vlek ? r === 'Nejdřív odpoj vrak' : r === 'ok', `trasa s vrakem ${vlek}: ${r}`);
}
for (const [kdeA, trasa] of [
  ['vorkuta', false],
  ['inta', false],
  ['vorkuta', true]
] as const) {
  nova('vorkuta', 171995);
  objev('inta');
  const a = auto('uaz', 'a', kdeA, trasa ? { trasa: 1 } : {}),
    v = auto('ziguli', 'v', 'vorkuta', { vrak: 1, vlek: 'a' });
  S.auta = [a, v];
  DO.srovnejVlek();
  over((v.vlek === 'a') === (kdeA === 'vorkuta' && !trasa), `vrak za autem v ${kdeA}, na trase ${trasa}: ${v.vlek}`);
}
// přes město: stejná pravidla jako na dálku
const mesta = async () => {
  for (const [jm, t, x] of [
    ['jede', 'uaz', {}],
    ['rozbité', 'uaz', { st: 4 }],
    ['sáně v létě', 'sane', {}],
    ['přeložené', 'uaz', { nak: [kusy('ocel', 9000)] }],
    ['s vrakem', 'uaz', { vlecu: 1 }]
  ] as const) {
    const { G } = nova('leningrad', 171995),
      kam = 'leningrad#2';
    S.t = 1440 * 46 + 720;
    G.dim = async () => {};
    S.umi = ['rizVlek'];
    const a = auto(t, 'a', S.city, structuredClone(x)),
      v = auto('ziguli', 'v', S.city, { vrak: 1, vlek: 'a' });
    S.auta = 'vlecu' in x ? [a, v] : [a];
    const k = doCastiJak(G, kam).find(q => q.id === 'auto')!,
      ne = DO.pocastiNe(a, S.city, kam);
    over(!!k && (k.ne || '') === ne, `${jm}: nabídka „${k?.ne}“, pravidlo „${ne}“`);
    over(!!ne === ['rozbité', 'sáně v létě', 'přeložené'].includes(jm), `${jm}: „${ne}“`);
    if (ne) continue;
    await doCasti(G, kam, 'auto');
    over(S.city === kam && a.kde === kam, `${jm}: auto zůstalo v ${a.kde}, hráč v ${S.city}`);
    if ('vlecu' in x) over(v.kde === kam && !!DO.naLane(a, kam), `vrak zůstal v ${v.kde}`);
    // druhé auto se použije, když první nejede
    a.st = 4;
    const b = auto('ziguli', 'b', S.city);
    S.auta.push(b);
    if ('vlecu' in x) delete v.vlek;
    await doCasti(G, 'leningrad', 'auto');
    over(b.kde === 'leningrad' && a.kde === kam, 'jelo auto, které nejede');
  }
};

// ═════════ co se přibalilo na cestu, která se nekonala, je zase doma ═════════
for (const nacte of [false, true])
  for (const co of ['udice', 'stan', 'spacak', 'lampa'].filter(i => ITEMS[i]))
    for (const jeste of [false, true]) {
      const { G } = nova('vorkuta', 171995);
      objev('kirov');
      G.isHome = () => true;
      S.auta = [auto('uaz', 'a')];
      S.inv = jeste ? [kusy(co, 1)] : [];
      S.store = [kusy('kanystr', 14), kusy('chleb', 20), kusy(co, 1)];
      const q = () => [has(S.store, co), has(S.inv, co), has(S.auta[0].nak, co), has(S.store, 'kanystr'), has(S.store, 'chleb')].join(),
        pred = q(),
        p = DO.planCesty(G, 'kirov', S.auta[0]);
      DO.odlozNaCestu(p);
      if (nacte) nacti();
      DO.vratZCesty();
      over(q() === pred, `${co} (načteno ${nacte}, v batohu ${jeste}): před ${pred}, po ${q()}`);
      over(!S.nacestu, 'cesta zůstala připravená');
    }

// ═════════ zdržení na trati: vlak stojí, hodiny jdou ═════════
{
  let min = 0;
  naCeste({ den: 1 } as any, undefined, m => (min += m));
  const { G } = nova('vorkuta', 171995);
  ucin(G, { t: '', h: 7 } as any, {} as any, 'cesta');
  over(min === 420, `zdržení sedm hodin hlásí ${min} minut`);
  naCeste(null as any);
  ucin(G, { t: '', h: 2 } as any, {} as any, 'cesta');
  over(min === 420, 'po dojetí se zdržení počítá dál');
}

// ═════════ karty: vklad se po zavřené hře vrátí a hraje se jen o to, co jde vyhrát ═════════
for (const [jm, z] of [
  ['rubly', { id: 'rub', rub: 20 }],
  ['věc', { id: 'vec', moje: mk('caj', 1), jeho: mk('sul', 1) }],
  ['slovo', { id: 'slovo' }],
  ['nic', { id: 'nic' }],
  ['služba', { id: 'sluzba' }]
] as const)
  for (const konec of ['nacti', 'vyhra', 'prohra', 'odchod']) {
    const { G } = nova('vorkuta', 171995),
      c = novyClovek('vorkuta/u7', rng(9), 'sever');
    S.inv = [kusy('caj', 2)];
    S.rub = 500;
    c.taj = c.taj || (Object.keys(TJ)[0] as any);
    c.dnes = [dayN(), [kusy('sul', 3)], 300] as any;
    ulozCl(c);
    G.maTip = () => false;
    const n: any = { c, rub: 300, goods: c.dnes![1], hot: {}, name: 'Z', f: false },
      p: any = { id: 'n', c, n },
      stav = () => [S.rub, has(S.inv, 'caj'), S.lide[c.id].dnes![2], has(S.lide[c.id].dnes![1], 'sul')].join(),
      pred = stav();
    const zz: any = structuredClone(z);
    over(KA.vloz(p, zz, G), jm + ': vklad neprošel');
    c.dnes![2] = n.rub;
    if (konec === 'nacti') {
      nacti();
      KA.vratVklady();
      over(stav() === pred, `${jm}: po načtení ${stav()}, před ${pred}`);
      KA.vratVklady();
      over(stav() === pred, `${jm}: vklad se vrátil dvakrát`);
    } else {
      KA.dohraj(G, [p], zz, konec === 'vyhra' ? 1 : 0, konec === 'odchod');
      over(!S.stul, `${jm} ${konec}: vklad zůstal na stole`);
      const po = S.rub;
      KA.vratVklady();
      over(S.rub === po, `${jm} ${konec}: po dohrání se vrátil vklad`);
    }
  }
for (const taj of [false, true])
  for (const tip of [false, true])
    for (const zbyva of [false, true]) {
      const { G } = nova('vorkuta', 171995),
        c = novyClovek('vorkuta/u7', rng(9), 'sever');
      c.taj = taj ? (Object.keys(TJ)[0] as any) : undefined;
      G.maTip = () => zbyva;
      const p: any = { id: 'n', c, n: { c, rub: 100, goods: [], hot: tip ? { tip: 1 } : {} } },
        ma = taj || (!tip && zbyva);
      S.rub = 100;
      over(KA.maSlovo(p, G) === ma, `slovo: tajemství ${taj}, už řekl ${tip}, byt ${zbyva}`);
      over(KA.vloz(p, { id: 'slovo' } as any, G) === ma && S.rub === (ma ? 100 - KA.SLOVO : 100), 'o slovo, které nemá, se zaplatilo');
    }
// kolik karet se bere, to se i napíše
for (let b = 0; b < 5; b++) {
  const [a, z] = trest(b),
    n = Math.min(2, b);
  over(
    n === 2 ? /dvě/.test(a) && /dvě/.test(z) : n ? /poslední/.test(a) && /poslední/.test(z) : /prázdn/.test(a) && /prázdn/.test(z),
    `trest při ${b}: ${a}, ${z}`
  );
}
// jen dohraná partie s partou se počítá mezi ty, co sblíží
for (const cizi of [0, 1, 2, 3])
  for (const utek of [0, 1, 2, 3]) {
    const { G } = nova('vorkuta', 171995),
      a = osoba(G, 1),
      c = novyClovek('vorkuta/u7', rng(9), 'sever'),
      doma: any = { id: a.id, c: S.lide[a.id] || a, k: a },
      jiny: any = { id: 'n', c, n: { c, rub: 0, goods: [], hot: {} } };
    S.parta = [a];
    for (let i = 0; i < cizi; i++) KA.dohraj(G, [jiny], { id: 'nic' } as any, 1);
    for (let i = 0; i < utek; i++) KA.dohraj(G, [doma], { id: 'nic' } as any, 1, true);
    const v0 = a.mood + '/' + a.ver;
    KA.dohraj(G, [doma], { id: 'nic' } as any, 1);
    const v1 = a.mood + '/' + a.ver;
    if (cizi === 0 && utek === 0) (globalThis as any).prvni = v0 !== v1;
    over((v0 !== v1) === (globalThis as any).prvni, `po ${cizi} cizích a ${utek} nedohraných partiích: ${v0} → ${v1}`);
  }

// ═════════ první chvíle s cizím: jednou a z jeho kapsy ═════════
for (const rub of [0, 3, 500])
  for (const f of [-20, 0, 50]) {
    const { G } = nova('vorkuta', 171995),
      c = novyClovek('vorkuta/u7', rng(9), 'sever'),
      n: any = { c, rub, goods: [], hot: {}, name: 'Z', f: false };
    S.rub = 100;
    const v = ucin(G, { t: '', rub: f } as any, { c, n } as any, 'ulice');
    over(S.rub + n.rub === 100 + rub, `peníze se ztratily: já ${S.rub}, on ${n.rub}, dohromady mělo být ${100 + rub}`);
    over(S.rub === 100 + (f > 0 ? Math.min(f, rub) : f), `dal ${S.rub - 100} z ${rub}, mělo to být ${f}`);
    void v;
    nacti();
    over(!!S.lide[c.id]?.vst, 'první setkání se zopakuje');
  }
for (const cena of [0, 15]) {
  const { G } = nova('vorkuta', 171995),
    n: any = { c: novyClovek('vorkuta/u7', rng(9), 'sever'), rub: 5, goods: [], hot: {} };
  S.rub = 100;
  zaplat({ cs: '', rub: cena } as any, 'ulice', G, { n } as any);
  over(S.rub === 100 - cena && n.rub === 5 + cena, `zaplaceno ${100 - S.rub}, dostal ${n.rub - 5}`);
}

// ═════════ dílna: původní díl jde vrátit a nic nepřibude ═════════
for (const d of Object.values(ITEMS)) {
  const dr = druhVeci(d);
  if (!dr) continue;
  const { G } = nova('vorkuta', 171995);
  G.isHome = () => true;
  Object.assign(G.c.stations, { ponk: 3, sici: 3 });
  S.dov.mec = 90;
  const s: any = { i: d.id, n: 1 };
  (S.eq as any)[d.slot!] = s;
  const puv = DI.dily(s)[0],
    novy = DILY[dr][0].na.find((m: string) => m !== puv);
  if (!novy) continue;
  S.inv = [kusy(novy, 9), kusy(puv, 9)];
  if (!DI.vymen(G, s, 0, novy)) continue;
  over(DI.vymen(G, s, 0, puv) && DI.dily(s)[0] === puv, `${d.id}: původní díl ${puv} nejde vrátit`);
}
// vyrobit, vyměnit a rozebrat: víc, než se dalo dovnitř, nevypadne
for (const r of RECEPTY.filter(r => druhVeci(ITEMS[r.out]) && r.need.every(([i]) => ITEMS[i]))) {
  const d = ITEMS[r.out],
    dr = druhVeci(d)!;
  for (const novy of DILY[dr][0].na.slice(0, 3)) {
    const { G } = nova('vorkuta', 171995);
    G.isHome = () => true;
    Object.assign(G.c.stations, { ponk: 3, sici: 3 });
    S.dov.mec = 90;
    const s: any = { i: d.id, n: 1 },
      dovnitr: Record<string, number> = {};
    for (const [i, n] of r.need) dovnitr[i] = (dovnitr[i] || 0) + n;
    (S.eq as any)[d.slot!] = s;
    S.inv = [kusy(novy, 30)];
    const m0 = has(S.inv, novy);
    if (!DI.vymen(G, s, 0, novy)) continue;
    dovnitr[novy] = (dovnitr[novy] || 0) + m0 - has(S.inv, novy);
    // co se vrátilo při výměně, to už venku je
    const venku: Record<string, number> = {},
      secti = (L: St[]) => L.forEach(x => x.i !== novy && (venku[x.i] = (venku[x.i] || 0) + x.n));
    secti(S.inv);
    secti(S.store);
    for (const [i, n] of DI.zbytky(s)) venku[i] = (venku[i] || 0) + n;
    for (const i in venku) over(venku[i] <= (dovnitr[i] || 0) + 1e-6, `${d.id} s dílem ${novy}: ven ${venku[i]}× ${i}, dovnitř ${dovnitr[i] || 0}`);
  }
}
over(!!RECM.helma, 'helma');

// ═════════ výstroj: páčidlo platí odkudkoliv, ponožky hřejí jako ponožky ═════════
for (const kde of ['nikde', 'inv', 'zbran', 'zbran2']) {
  nova('vorkuta', 171995);
  const w = { i: 'pacidlo', n: 1, jm: 'hladove' } as any;
  S.eq.zbran = mk('nuz', 1);
  S.hold = 'zbran';
  if (kde === 'inv') S.inv = [w];
  else if (kde !== 'nikde') (S.eq as any)[kde] = w;
  over(!!maNastroj('hladove') === (kde !== 'nikde'), `nástroj ${kde}`);
}
for (let i = 0; i < 40; i++) {
  nova('vorkuta', 171995);
  S.boots = false;
  const bos = mod('heat');
  S.eq.nohy = mk('valenky', 1, 100, 3);
  over(mod('heat') === bos, `zuté boty hřejí: ${bos} → ${mod('heat')}`);
  S.boots = true;
  over(mod('heat') > bos, 'obuté nehřejí');
}
// odhad ran platí pro zbraň, kterou se opravdu bojuje, a ruce nechá, jak byly
for (const r of ['zbran', 'zbran2'] as const) {
  nova('vorkuta', 171995);
  S.eq.zbran = Object.assign(mk('pistole', 1), { z: 0 });
  S.eq.zbran2 = Object.assign(mk('samopal', 1), { z: 30 });
  S.hold = r;
  const a = mojeRany(6, 6);
  over(S.hold === r && a > 0 && a < 99, `odhad změnil zbraň v ruce na ${S.hold}`);
}

// ═════════ boty prohraje jen ten, kdo nějaké má ═════════
{
  const sit = (SITUACE as any).p_boty || Object.values(SITUACE).find((s: any) => s.id === 'p_boty');
  over(!!sit, 'situace o botách');
  for (const kde of ['nikde', 'noha', 'batoh', 'sklad']) {
    const { G } = nova('vorkuta', 171995);
    G.isHome = () => true;
    const b = mk('valenky', 1);
    if (kde === 'noha') S.eq.nohy = b;
    if (kde === 'batoh') S.inv = [b];
    if (kde === 'sklad') S.store = [b];
    const a = osoba(G, 1, {});
    S.lide[a.id] = { ...(S.lide[a.id] || {}), rys: ['hrac'] } as any;
    S.parta = [a];
    let bylo = 0;
    for (let i = 0; i < 300 && !bylo; i++) {
      const v: any = vyber(G, 'domov' as any);
      if (v?.s === sit || v?.s?.id === 'p_boty') bylo = 1;
      S.t += 1440;
    }
    if (kde === 'nikde') over(!bylo, 'bez bot prohrál boty');
  }
}
void [um, nocT, ubrani, KRAJE_SVAZU, zapis, zClovek];

mesta().then(() => {
  console.log(zle ? `${zle} vad z ${n}` : `v pořádku: ${n} situací, 0 vad`);
  process.exit(zle ? 1 : 0);
});

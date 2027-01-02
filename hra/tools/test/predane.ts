// Předat se dá jen jednou a cena, dny i účinek platí tak, jak je hra ukázala: stavby, krám, správa města a boj.
// Každé pravidlo i s druhou stranou, v jiném pořadí a po načtení.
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
import { ST5 } from '../../src/data/moc';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import * as U from '../../src/game/mojeulice';
import * as M from '../../src/game/moc';
import { novyClovek } from '../../src/game/lide';
import { semeno } from '../../src/data/mista';
import { Fight } from '../../src/game/combat';
import { FOES } from '../../src/data/rules';
import { Level } from '../../src/world/level';
import { uc, vezmi } from '../../src/game/vyvoj';
import * as OS from '../../src/game/osady';
import * as KR from '../../src/game/kram';
import { KRAMY } from '../../src/data/kram';
import * as PU from '../../src/game/pult';
import { dejUc } from '../../src/game/ucinky';
import { novyCrew } from '../../src/game/domov';
import { maxHp, it } from '../../src/core/state';
import { audio } from '../../src/audio/audio';
import { R, rng } from '../../src/core/rng';
import { S, setS, newSave, zTextu, add, kusy, has, dayN, type St } from '../../src/core/state';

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

function boj() {
  const { G } = nova('vorkuta', 171995),
    zapis: string[] = [];
  Object.assign(S, { t: 720, hold: 'zbran', stats: {}, hp: 100 });
  Object.assign(G, { floor: null, sees: () => true, night: () => 0, calm: bez, hurt: (Game.prototype as any).hurt, skryte: [], mode: 'boj' });
  Object.assign(G, { drop: bez, music: bez, killed: bez, zahnan: bez, opened: () => true });
  G.ui.dead = G.ui.flash = G.ui.combat = G.ui.odsun = bez;
  G.ui.float = (_: any, t: string) => zapis.push(t);
  G.ui.banner = (t: string) => zapis.push(t);
  G.c.pasti = [];
  G.lvl = new Level('patro', 0, 0, 20, 7);
  const dist = function (this: any, v: any) {
      return Math.max(Math.abs(this.x - v.x), Math.abs(this.z - v.z));
    },
    telo = { side: 'ja', st: 'klid', fx: {}, path: [], play: bez, face: bez, anim: async () => {}, dist, y: 0 };
  Object.assign(G.me, telo, { x: 2, z: 3, fx: {}, a: { look: { kind: 'clovek' } }, goto: bez });
  const plocha = { count: 0, setMatrixAt: bez, instanceMatrix: {}, removeFromParent: bez, traverse: bez, dispose: bez },
    ef: any = { vKouri: () => false, vOhni: () => false };
  for (const k of ['zrusPlan', 'plan', 'kolo', 'ohen', 'zar', 'kour', 'vybuch', 'konec']) ef[k] = bez;
  const f: any = Object.assign(Object.create(Fight.prototype), {
    ...{ G, ef, tiles: plocha, kruhy: plocha, tring: plocha, my: false, ap: 9, mates: [], foes: [], down: [], round: 1, zuri: new Set() },
    ...{ used: new Set(), calc: bez, radKolo: {}, reach: new Map(), part: 'telo', sipky: 0, cd: 0, far: 0, stejne: 0, marne: 0, stav0: '', klid: 0 },
    ...{ blood: bez, hluk: bez }
  });
  G.F = f;
  f.occ = (x: number, z: number) => G.units.some((u: any) => u.st !== 'mrtvy' && u.x === x && u.z === z);
  f.partak = (x: number, z: number) => f.mates.find((u: any) => u.st !== 'mrtvy' && u.x === x && u.z === z);
  f.plno = (x: number, z: number) => f.occ(x, z) && !f.partak(x, z);
  const postav1 = (id: string, x: number, z = 3): any => {
      const d = FOES[id],
        u: any = { ...telo, x, z, px: x, pz: z, side: 'zly', st: 'zly', fx: {}, path: [], k: 1, mor: 75, hp: d.hp, max: d.hp, foe: d, D: 1 };
      Object.assign(u, {
        id: 'e' + G.units.length,
        a: { look: d.look[0] },
        uhnul: 0,
        elite: 0,
        slow: 0,
        vis: true,
        spd: 3,
        goto: ([p]: any) => ([u.x, u.z] = p)
      });
      G.units.push(u);
      f.foes.push(u);
      return u;
    },
    parta = (x: number, z: number): any => {
      const u: any = {
        ...telo,
        x,
        z,
        px: x,
        pz: z,
        side: 'parta',
        fx: {},
        path: [],
        hp: 80,
        max: 80,
        crew: { id: 'p', name: 'Jan', lvl: 3, eq: {} },
        a: { look: {} }
      };
      f.mates.push(u);
      return u;
    };
  return { G, f, zapis, postav: postav1, parta };
}
const dam = (id: string) => {
  const { d, at } = SCH[id];
  uc(d, at - S.dov[d]);
  if (!vezmi(id)) throw Error('nelze získat ' + id);
};
/** náhoda, která se dá zopakovat */
const losuj = (s: number) => {
  const { int, f, pick, ch, w, shuf } = rng(s);
  Object.assign(R, { int, f, pick, ch, w, shuf });
};
const holy = (i: string, x: Partial<St> = {}): St => ({ i, n: 1, q: 0, m: [], ...x }) as St;
const J = (x: any) => JSON.stringify(x),
  blizko = (a: number, b: number, e = 0.02) => Math.abs(a - b) <= e * Math.max(1, Math.abs(b)),
  /** další město nebo čtvrť s bytem a skladem */ nove = (id: string) => {
    const c = zapomen.nove(id, 188, 1, MESTO[id.split('#')[0]]) as any,
      E = postav(c, true);
    c.base = E.home!;
    c.own = [[c.base.b, c.base.sec, c.base.floor, c.base.flat].join('/')];
    c.houses = { [c.base.b + '/' + c.base.sec]: { klid: 90, mine: true } };
    c.sklad = [];
    return c;
  };

// ——— 1. stavby: odměna za fázi je jedna, ať se veze najednou, nebo po kusech; dny platí tak, jak je karta slíbí ———
for (const id of ['vysilac', 'elektrarna'])
  for (const po of [1e9, 7, 1])
    for (const vedci of [0, 4]) {
      const { G } = nova('leningrad', 4242);
      if (vedci) S.pov['f:vedci'] = 100;
      const x: any = { id, m: 'leningrad', f: 0, dano: {}, kde: 'leningrad' };
      M.mocS().st.push(x);
      const T = `${id}, po ${po > 1e6 ? 'všem' : po}, vědci ${vedci}`,
        slib = M.dobaFaze(ST5[id], 0),
        mec0 = S.dov.mec;
      let klik = 0;
      while (!x.do && klik < 400) {
        for (const [i, n] of M.cenaFaze(ST5[id], 0)) {
          const zb = n - (x.dano[i] || 0);
          if (zb > 0) {
            add(S.store, kusy(i, Math.min(po, zb)));
            break;
          }
        }
        if (po > 1e6) for (const [i, n] of M.cenaFaze(ST5[id], 0)) if (has(S.store, i) < n) add(S.store, kusy(i, n - has(S.store, i)));
        M.navez(G, x);
        klik++;
      }
      over(x.do, `${T}: fáze se nerozběhla`);
      over(blizko(G.xpBody, 20), `${T}: zkušenost ${G.xpBody} za ${klik} kliknutí`);
      over(x.do - dayN() === slib, `${T}: karta slibuje ${slib} dní, staví se ${x.do - dayN()}`);
      over(S.dov.mec - mec0 < 0.6, `${T}: Mechanika vyrostla o ${(S.dov.mec - mec0).toFixed(2)}`);
    }
// stavba vyroste ve čtvrti, kde stojí staveniště, i když je hráč jinde; a zmizí právě to její
for (const kde of ['leningrad', 'leningrad#2'])
  for (const jsem of ['leningrad', 'leningrad#2', 'vorkuta'])
    for (const nacist of [false, true])
      for (const stara of [false, true]) {
        const { G } = nova('leningrad', 4242),
          T = `stavba v ${kde}, hráč v ${jsem}${nacist ? ', po načtení' : ''}${stara ? ', ze starší hry' : ''}`;
        for (const m of ['leningrad#2', 'vorkuta']) S.cities[m] ||= nove(m);
        const VEZ = ST5.elektrarna.prop,
          TALIR = ST5.vysilac.prop,
          jdi = (m: string) => {
            S.city = m;
            G.c = S.cities[m];
          };
        jdi(kde);
        const A: any = { id: 'elektrarna', m: 'leningrad', f: 3, dano: {}, kde: stara ? undefined : kde },
          B: any = { id: 'vysilac', m: 'leningrad', f: 0, dano: {}, kde: stara ? undefined : kde };
        M.mocS().st.push(B, A);
        S.cities[kde].nove = [
          [TALIR, 11, 12, 0, 'st0'],
          [VEZ, 22, 23, 0, 'st3']
        ];
        A.do = dayN();
        jdi(jsem);
        if (nacist) setS(zTextu(J(S))!);
        // mimo mapu: záznam stačí, kreslit není kam
        const c = G.c;
        G.c = { ...c, id: 'nikde', nove: [] };
        G.stavbaVeMeste = (Game.prototype as any).stavbaVeMeste;
        (M as any).denMoci(G, []);
        G.c = c;
        const L = S.cities[kde].nove || [],
          jinde = Object.values(S.cities)
            .filter(c => c.id !== kde)
            .flatMap(c => c.nove || []);
        over(J(L.filter(q => q[0] === VEZ)) === J([[VEZ, 22, 23, 0, 'cele']]), `${T}: věž nedorostla na svém staveništi (${J(L)})`);
        over(J(L.filter(q => q[0] === TALIR)) === J([[TALIR, 11, 12, 0, 'st0']]), `${T}: změnila se cizí stavba (${J(L)})`);
        over(!jinde.some(q => q[0] === ST5.elektrarna.prop), `${T}: věž vyrostla jinde`);
      }

// ——— 2. potíž ve městě: poradí jen ten, kdo stojí na nohou, a karta počítá s tím samým ———
for (const stav of ['zdravý', 'leží', 'pryč', 'nikdo']) {
  const { G } = nova('vorkuta', 4242),
    p = M.novyProblem(S.city, { w: () => 'fronta' } as any)!;
  void G;
  S.dov[M.reseni(p).tech.dov] = 1;
  const sam = M.reseni(p).tech.sance,
    c = novyClovek('v', rng(27), 'povolzi'),
    q = novyCrew(c);
  q.dov = { ...q.dov, [M.reseni(p).tech.dov]: 69 } as any;
  if (stav === 'leží') q.zran = S.t + 1440;
  if (stav === 'pryč') q.vyp = 'v1';
  if (stav !== 'nikdo') S.parta = [q];
  const t = M.reseni(p).tech;
  over((t.um === 69) === (stav === 'zdravý'), `pomocník ${stav}: karta ukazuje ${t.um}`);
  over(t.sance > sam === (stav === 'zdravý'), `pomocník ${stav}: šance ${t.sance}, bez něj ${sam}`);
  over(!!t.kdo === (stav === 'zdravý'), `pomocník ${stav}: kdo „${t.kdo}“`);
}
// brigáda kazí náladu jen tomu, kdo na ni chodí
{
  const { G } = nova('vorkuta', 4242),
    L = ['doma', 'pryč', 'leží'].map((k, i) => {
      const q = novyCrew(novyClovek('b' + i, rng(30 + i), 'povolzi'));
      q.mood = 1;
      if (k === 'pryč') q.vyp = 'zajat';
      if (k === 'leží') q.zran = S.t + 5 * 1440;
      return q;
    });
  S.cities.vorkuta.crew = L;
  S.cities.vorkuta.vyhl = 'brigada';
  M.denMoci(G, []);
  over(L[0].mood < 1, 'brigáda: kdo pracuje, tomu nálada neklesla');
  over(L[1].mood === 1 && L[2].mood === 1, `brigáda: nepřítomným klesla na ${L[1].mood} a ${L[2].mood}`);
}
// týdenní zpráva: vždycky sedm dodávek, i ta první
for (const mezi of [false, true]) {
  nova('vorkuta', 4242);
  delete (S as any).osy;
  const Z: number[] = [];
  let od = 0;
  for (let d = 0; d < 29; d++) {
    S.t += 1440;
    const N: string[] = [];
    if (mezi && d === 0) OS.doTydne('elektronka', 0);
    OS.doTydne('elektronka', 3);
    od += 3;
    OS.denOsad(N);
    const z = N.find(t => t.includes('za týden'));
    if (z) {
      Z.push(od);
      over(z.includes(`${od}×`), `týden: přišlo ${od}, zpráva říká „${z}“`);
      od = 0;
    }
  }
  over(Z.length === 4 && Z.every(v => v === 21), `týdny po ${Z.join(', ')} kusech`);
}

// ——— 3. krám ———
const kram = (m = 'vorkuta', Z: St[] = []) => {
  const o = nova(m, 4242);
  S.kram = { m, p: [5, 5, 0], l: 1, jm: 'ЗАРЯ', b: 0, Z, c: {}, d: {}, t: S.t, pov: 50, D: [], dn: [0, 0, 0, 0], den: dayN() } as any;
  Object.assign(S.kram!, { ch: {}, pr: {}, ob: [], dl: [] });
  return { ...o, k: S.kram! };
};
const vzacna = holy('lopatka', { q: 4, m: [['crit', 16]] as any }),
  sesla = holy('lopatka', { o: 95 });
for (const kde of ['regál', 'sklad', 'batoh', 'vzácná na regálu', 'sešlá na regálu'])
  for (const naruby of [false, true]) {
    const { G, k } = kram(),
      A = structuredClone(vzacna),
      B = structuredClone(sesla),
      dej = (L: St[]) => L.push(...(naruby ? [B, A] : [A, B]));
    if (kde === 'regál') dej(k.Z);
    else if (kde === 'sklad') dej(S.store);
    else if (kde === 'batoh') dej(S.inv);
    else if (kde === 'vzácná na regálu') (k.Z.push(A), S.store.push(B));
    else (k.Z.push(B), S.store.push(A));
    k.ob.push({ i: 'lopatka', n: 1, c: 112, do: dayN() + 2, kdo: 'Lovec', por: '' } as any);
    const rub = S.rub;
    over(KR.predejObj(G, k.ob[0]), `lopatka, ${kde}: objednávka nejde vyřídit`);
    const zb = [...k.Z, ...S.store, ...S.inv].filter(s => s.i === 'lopatka');
    over(zb.length === 1 && zb[0].q === 4, `lopatka, ${kde}${naruby ? ', naruby' : ''}: zbylo ${J(zb)}`);
    over(blizko(S.rub - rub, 112, 1) || S.rub > rub, `lopatka, ${kde}: nezaplaceno`);
  }
// poslední kus stažený z regálu se sám nevrátí, ať se stáhne jakkoli; vyprodaný ano
for (const jak of ['naráz', 'po kusech', 'prodej']) {
  const { k } = kram('vorkuta', [kusy('caj', 3)]);
  k.d.caj = 3;
  if (jak === 'naráz') KR.stahni(S.store, k.Z[0], 3);
  else for (let i = 0; i < 3; i++) jak === 'prodej' ? KR.prodano(k, k.Z[0], 1, 5) : KR.stahni(S.store, k.Z[0], 1);
  over(!k.Z.length, `čaj ${jak}: na regálu zbylo ${J(k.Z)}`);
  over(!!k.d.caj === (jak === 'prodej'), `čaj ${jak}: doplňování ${k.d.caj}`);
}
// příběhy u pultu
const ctx = (G: any, k: any, d: string, cat: string): any => ({
  G,
  k,
  p: { d, cat, pen: 100, och: 1.2 },
  n: { name: 'Ivan', por: '', f: false },
  id: 'h1'
});
const kratka = (i: string) => it(i).cat;
for (const lvl of [1, 5, 15, 40])
  for (const cat of ['naboje', 'zbran', 'jidlo', 'leky', 'odev', 'cennost', 'nastroj', 'material'])
    for (let s = 1; s <= 25; s++) {
      const { G, k } = kram();
      S.lvl = lvl;
      losuj(s);
      const h = PU.PRIBEHY.nemas.f(ctx(G, k, 'lovec', cat));
      if (!h) continue;
      const q = h.s!;
      over(kratka(q.i) === cat, `poptávka po ${cat} (úroveň ${lvl}): chce ${q.i}`);
      over(!it(q).slot || !q.q, `poptávka po ${cat}: obrázek slibuje vzácný kus`);
      h.volby[0].f!();
      over(k.ob[0].i === q.i && k.ob[0].n === q.n && k.ob[0].c > 0, `poptávka po ${cat}: v knize ${J(k.ob[0])}`);
      if (cat === 'naboje') over(q.n % (ITEMS[q.i].stack || 1) === 0, `náboje po ${q.n} kusech`);
    }
for (const zb of [holy('svd', { q: 4 }), holy('nuz'), kusy('caj', 2), kusy('srot', 2)])
  for (let s = 1; s <= 40; s++) {
    losuj(s);
    const { G, k } = kram('vorkuta', [structuredClone(zb), structuredClone(zb)]),
      h = PU.PRIBEHY.vymena.f(ctx(G, k, 'lovec', 'zbran'));
    if (!h) continue;
    const [a, b] = h.volby[0].v!.split(' za ').map(t => parseFloat(t.replace(/\s/g, '').replace(',', '.'))),
      A = KR.obvykla(k, h.s!),
      B = KR.obvykla(k, h.za!) * h.za!.n;
    over(Math.abs(a - A) <= 0.6 && Math.abs(b - B) <= 0.6, `výměna ${zb.i}: karta ${a} za ${b}, na regálu ${A.toFixed(1)} a ${B.toFixed(1)}`);
    over(B > A * 0.3, `výměna ${zb.i} za ${h.za!.i}: ${A.toFixed(0)} za ${B.toFixed(0)}`);
  }
// chudák: pověst se počítá stejně jako všude, chodník není muzika
for (const mluvci of [false, true])
  for (const pred of [75, 100]) {
    const { G, k } = kram('vorkuta', [kusy('chleb', 5)]);
    S.pov['m:vorkuta'] = pred;
    S.pov['k:sever'] = 20;
    if (mluvci) dam('recKraj');
    const h = PU.PRIBEHY.chudak.f(ctx(G, k, 'chudak', 'jidlo'))!;
    h.volby[0].f!();
    over(S.pov['m:vorkuta'] === Math.min(100, pred + 1), `dar jídla: pověst města ${pred} → ${S.pov['m:vorkuta']}`);
    over(blizko(S.pov['k:sever'], mluvci ? 20.5 : 20), `dar jídla, mluvčí ${mluvci}: kraj ${S.pov['k:sever']}`);
  }
{
  const { G, k } = kram('vorkuta', [kusy('chleb', 5)]),
    n0 = KR.navstevnost(k).n,
    snih = () => PU.PRIBEHY.chudak.f(ctx(G, k, 'chudak', 'jidlo'))!.volby[1].f!();
  snih();
  const n1 = KR.navstevnost(k).n;
  over(n1 > n0, 'uklizený chodník nepřivedl nikoho');
  over(PU.PRIBEHY.hudba.kdy!(ctx(G, k, 'delnik', 'jidlo')), 'uklizený chodník: muzikant už nepřijde');
  over(!KR.navstevnost(k).z.some(z => z[0] === 'muzika'), 'uklizený chodník: krám tvrdí, že hraje muzika');
  PU.PRIBEHY.hudba.f(ctx(G, k, 'delnik', 'jidlo'))!.volby[0].f!();
  const n2 = KR.navstevnost(k).n;
  over(n2 > n1, 'muzika po úklidu nepřivedla nikoho dalšího');
  S.t += 430;
  over(blizko(KR.navstevnost(k).n / n0, 1.25, 0.05), `po úklidu večer: ${(KR.navstevnost(k).n / n0).toFixed(2)}×`);
}
// krám patří k domovu: když je domov jinde, zavře se, nic se z něj neveze a na novém místě se staví za plnou cenu
for (const uvnitr of [true, false]) {
  const { G, k } = kram('vorkuta', [Object.assign(kusy('caj', 17), { cn: 1.5 }), kusy('chleb', 3)]),
    stary = S.cities.vorkuta,
    T = `krám a nový domov${uvnitr ? ', z bytu' : ''}`;
  Object.assign(k, { d: { ocel: 9 }, pov: 71, c: { caj: 1.5 } });
  k.ob = [{ i: 'caj', n: 2, c: 30, do: dayN() + 1, kdo: 'X', por: '' }];
  k.dl = [
    { c: 40, den: dayN() + 2, kdo: 'A', ok: true },
    { c: 90, den: dayN() + 2, kdo: 'B', ok: false }
  ];
  const starySklad = (stary.sklad = S.store),
    rub = S.rub;
  S.cities.inta ||= nove('inta');
  S.cities.inta.base = structuredClone(stary.base);
  S.dom = S.city = 'inta';
  S.store = [];
  G.c = S.cities.inta;
  G.city = postav(G.c, true);
  if (uvnitr) G.floor = { f: 1 };
  G.bezDvora = (f: any) => f();
  G.view = { rechunk: bez, prestav: bez };
  for (const [i, n] of KRAMY[0].cena) add(S.store, kusy(i as string, n as number));
  add(S.store, kusy('ocel', 30));
  const zaplatili = KR.kramDoma();
  over(!S.kram && S.kramy?.vorkuta === k && KR.zavrenyKram(stary) === k && !KR.uKramu(stary), `${T}: krám se přenesl`);
  over(!k.Z.length && has(starySklad, 'caj') === 17 && has(starySklad, 'chleb') === 3, `${T}: zboží není ve starém skladu`);
  over(!starySklad.some(s => s.cn != null), `${T}: ve skladu zůstaly cenovky`);
  over(zaplatili === 40 && S.rub - rub === 40 && !k.dl.length && !k.ob.length, `${T}: dlužníci dali ${S.rub - rub} ₽`);
  // nic se neprodává ani nedoplňuje z toho, co hráč přivezl
  const pred = J(S.store);
  for (let d = 0; d < 4; d++) ((S.t += 1440), KR.denKram([]), KR.behKramu());
  over(J(S.store) === pred && J(k.Z) === '[]' && S.rub - rub === 40, `${T}: zavřený krám prodává přivezené věci`);
  const E = postav(stary, true);
  over(E.props.filter(p => (p as any).kram).length === 1 && !E.props.find(p => (p as any).kram)!.on, `${T}: starý krám nestojí, nebo svítí`);
  over(!G.city.props.some((p: any) => p.kram), `${T}: v novém městě stojí krám, který nikdo nepostavil`);
  // materiál ve voze před domem nestačí, ale hra řekne, že tam je
  const doma = S.store;
  S.store = [];
  over(KR.neKram(G, 1) === 'Chybí materiál', `${T}: bez materiálu „${KR.neKram(G, 1)}“`);
  S.auta = [{ id: 'z', t: 'zil', kde: 'inta', st: 90, up: [], nak: doma }] as any;
  over(/ve voze/.test(KR.neKram(G, 1)), `${T}: s materiálem ve voze „${KR.neKram(G, 1)}“`);
  S.auta = [];
  S.store = doma;
  // nový se staví za svoje a začíná od nuly
  const e = KR.stavKram(G, 1);
  over(!e && S.kram !== k && S.kram?.m === 'inta' && !Object.keys(S.kram!.d).length, `${T}: nový krám nestojí („${e}“)`);
  for (const [i] of KRAMY[0].cena) over(!has(S.store, i as string), `${T}: ${i} zbylo ${has(S.store, i as string)}`);
  // návrat: každý domov má svůj krám
  const druhy = S.kram!;
  S.dom = 'vorkuta';
  KR.kramDoma();
  over(
    S.kram === k && S.kramy?.inta === druhy && !S.kramy?.vorkuta && k.pov === 71 && k.c.caj === 1.5 && k.d.ocel === 9,
    `${T}: po návratu je krám jiný`
  );
  over(k.t === S.t, `${T}: krám by dohnal měsíc prodeje najednou`);
  over(KR.kramDoma() === 0 && S.kram === k, `${T}: podruhé se něco změnilo`);
}

// ——— 4. boj ———
const tah = (f: any) => ((f.my = true), (f.busy = f.over = false), (f.ap = 30), (f.after = bez), (f.blow = async () => {}), (f.zasek = () => false));
const vyzbroj = (w: St) => ((S.eq.zbran = w), (S.hold = 'zbran'));
await (async () => {
  // Dvě rány: proběhnou obě, dokud je z čeho; jinak druhá počká
  for (const [zbr, z, batoh, ceka] of [
    ['samopal', 3, 12, false],
    ['samopal', 6, 12, false],
    ['samopal', 4, 1, true],
    ['samopal', 5, 1, false],
    ['kuse', 1, 12, false],
    ['kuse', 1, 0, true]
  ] as const) {
    const { f, postav: postav1 } = boj(),
      u = postav1('medved', 5),
      d = it(zbr);
    S.a.sil = 5;
    u.hp = u.max = 5000;
    vyzbroj(holy(zbr, { z }));
    S.inv = batoh ? [kusy(d.ammo!, batoh)] : [];
    tah(f);
    f.twice = true;
    let vystr = 0;
    f.blow = async () => void vystr++;
    await f.attack(u);
    const T = `Dvě rány, ${zbr} ${z} nabito, ${batoh} v batohu`,
      zbylo = S.eq.zbran!.z! + has(S.inv, d.ammo!);
    over(vystr === (ceka ? 1 : 2), `${T}: vystřeleno ${vystr}×`);
    over(!!f.twice === ceka, `${T}: schopnost ${f.twice ? 'čeká' : 'je pryč'}`);
    over(zbylo === z + batoh - vystr * (d.use || 1), `${T}: nábojů zbylo ${zbylo}`);
  }
  // průstřel: soused bokem ho nezruší a v dráze nikdo nedostane dvě rány
  for (const jm of ['dlouhanoc', ''])
    for (const bokem of [false, true])
      for (const vDraze of [7, 8]) {
        const { f, postav: postav1 } = boj();
        dam('strDva');
        const a = postav1('medved', 5),
          b = postav1('medved', vDraze),
          c = bokem ? postav1('medved', 5, 4) : null;
        for (const u of f.foes) u.hp = u.max = 5000;
        vyzbroj(holy('samopal', { z: 20, ...(jm ? { jm } : {}) }));
        S.inv = [kusy(it('samopal').ammo!, 60)];
        tah(f);
        const ran = new Map<any, number>(),
          harm = f.harm;
        f.harm = function (u: any, ...x: any[]) {
          ran.set(u, (ran.get(u) || 0) + 1);
          return harm.call(this, u, ...x);
        };
        f.used.add('+jiste');
        await f.attack(a);
        const T = `průstřel${jm ? ', Dlouhá noc' : ''}${bokem ? ', soused bokem' : ''}, druhý na ${vDraze}`;
        over(ran.get(a) === 1, `${T}: první dostal ${ran.get(a)}×`);
        over(ran.get(b) === 1, `${T}: ten za ním dostal ${ran.get(b) || 0}×`);
        if (c) over((ran.get(c) || 0) === (jm ? 1 : 0), `${T}: soused dostal ${ran.get(c) || 0}×`);
      }
  // Kladivo na pancíře: nůž, pěst, bajonet i Rozmach; střela ne
  for (const cim of ['nůž', 'pěst', 'bajonet', 'rozmach', 'střela'])
    for (const um1 of [true, false]) {
      const { f, postav: postav1 } = boj();
      S.cls = 'hornik';
      if (um1) dam('tezStroj');
      const u = postav1('medved', 3);
      u.foe = { ...u.foe, arm: 19 };
      u.hp = u.max = 5000;
      if (cim === 'pěst') delete S.eq.zbran;
      else if (cim === 'bajonet') vyzbroj(holy('sks', { z: 0, up: ['bajonet'] } as any));
      else if (cim === 'střela') vyzbroj(holy('pistole', { z: 5 }));
      else vyzbroj(holy('nuz'));
      S.inv = [];
      tah(f);
      f.used.add('+jiste');
      f.G.me.anim = async () => {};
      const [, max] = f.odhad(u);
      const hp = u.hp;
      if (cim === 'rozmach') await f.skill();
      else await f.attack(u);
      const T = `pancíř, ${cim}, kladivo ${um1}`;
      over(hp > u.hp, `${T}: rána neseděla`);
      over((u.foe.arm === 0) === (um1 && cim !== 'střela'), `${T}: pancíře zbylo ${u.foe.arm}`);
      if (cim === 'nůž' || cim === 'pěst') over(hp - u.hp <= max * 1.9 + 1, `${T}: odhad do ${max}, rána ${hp - u.hp}`);
    }
  // léčení hlásí, kolik opravdu přibylo; celý a bez krvácení nic neplatí
  for (const [chybi, krev] of [
    [0, false],
    [0, true],
    [1, false],
    [60, false],
    [60, true]
  ] as const) {
    const { f, postav: postav1 } = boj();
    S.cls = 'doktorka';
    postav1('medved', 9);
    S.hp = maxHp() - chybi;
    if (krev) dejUc('krvaci', 500);
    tah(f);
    const zapis: string[] = [];
    f.G.ui.float = (_: any, t: string) => zapis.push(t);
    const pred = S.hp;
    await f.skill();
    const T = `První pomoc, chybí ${chybi}${krev ? ', krvácí' : ''}`,
      nic = !chybi && !krev,
      kus = zapis.find(t => /^\+\d/.test(t));
    over((f.ap === 30) === nic, `${T}: zbylo ${f.ap} akcí`);
    over(!!f.cd === !nic, `${T}: čeká ${f.cd}`);
    over((kus ? +kus.slice(1) : 0) === Math.round(S.hp - pred), `${T}: hlásí ${kus}, přibylo ${S.hp - pred}`);
    over(!S.uc.some(q => q.id === 'krvaci'), `${T}: krvácí dál`);
  }
  // lampa: výstřel stojí náboj, je slyšet a šipka se vrací jen Šeptandě
  for (const [zbr, jm] of [
    ['kuse', 'septanda'],
    ['kuse', ''],
    ['puska', ''],
    ['pistole', '']
  ] as const) {
    const { f, postav: postav1 } = boj(),
      d = it(zbr);
    dam('strLampa');
    postav1('medved', 5);
    f.G.floor = {
      f: 1,
      y: 0,
      lamps: [{ x: f.G.me.x + 0.5, y: 2.4, z: f.G.me.z + 0.5, int: 12, color: 0xffe0b0, dist: 8, flicker: 0, room: 0 }],
      b: { id: 0 },
      sec: 0
    };
    vyzbroj(holy(zbr, { z: d.mag ? 1 : undefined, ...(jm ? { jm } : {}) }));
    S.inv = d.mag ? [] : [kusy(d.ammo!, 1)];
    tah(f);
    let hluk = 0,
      klid = 0;
    f.hluk = (n: number) => (hluk = n);
    f.G.calm = (n: number) => (klid += n);
    await f.udelej('lampa');
    const T = `lampa, ${zbr} ${jm}`,
      zb = (d.mag ? S.eq.zbran!.z! : 0) + has(S.inv, d.ammo!);
    over(f.dark, `${T}: nezhaslo`);
    over(zb === (jm === 'septanda' ? 1 : 0), `${T}: nábojů zbylo ${zb}`);
    over(f.sipky === (zbr === 'kuse' && !jm ? 1 : 0), `${T}: k sebrání ${f.sipky}`);
    over(hluk === (it(S.eq.zbran!).noise || 0), `${T}: hluk ${hluk}`);
    // dům budí až hlasitá rána, tichá střela ne; stejně jako u parťáka
    over(klid < 0 === (it(S.eq.zbran!).noise || 0) > 6, `${T}: klid ${klid}`);
  }
})();
console.log(`${n} situací, chyb ${zle}`);
process.exit(zle ? 1 : 0);

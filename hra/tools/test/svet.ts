// Svět pro zkoušky: hra bez obrazovky a zvuku, ve které jde postavit město, partu, vlak i souboj. Sama nic nezkouší.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { Dvur } from '../../src/game/dvur';
import { SPD } from '../../src/game/units';
import { POV, SCH } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import * as U from '../../src/game/mojeulice';
import { klicTrati } from '../../src/game/koleje';
import { objev, prestup } from '../../src/game/cestuj';
import { novyClovek } from '../../src/game/lide';
import { semeno } from '../../src/data/mista';
import { Fight } from '../../src/game/combat';
import { FOES } from '../../src/data/rules';
import { Level } from '../../src/world/level';
import { uc, vezmi } from '../../src/game/vyvoj';
import * as Z from '../../src/game/zastavky';
import { audio } from '../../src/audio/audio';
import { rng } from '../../src/core/rng';
import { save as uloz, S, setS, newSave, zTextu, loadRaw, kusy, type St } from '../../src/core/state';

let zle = 0,
  n = 0;
/** Tvrzení, které má platit. */
export const over = (ok: unknown, t: string) => (n++, ok || (++zle < 40 && console.log('CHYBA ' + t))),
  bez = () => {};
/** Konec zkoušky: sečte to a skončí. */
export const konec = () => {
  console.log(zle ? `${zle} vad z ${n}` : `v pořádku: ${n} situací, 0 vad`);
  process.exit(zle ? 1 : 0);
};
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
export function nova(id = 'saratov', seed = 123457) {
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

export const nacti = () => (uloz(false), setS(zTextu(JSON.stringify(loadRaw())) as any));
export const presun = (G: any, id: string) => {
  objev(id);
  prestup(G, id, S.t);
};
const pravy = globalThis.setTimeout,
  tik = globalThis.setInterval;
(globalThis as any).setInterval = (f: () => void) => tik(f, 1);
(globalThis as any).setTimeout = (f: () => void) => pravy(f, 0);

export const auto = (t: string, id = t, kde = 'vorkuta', x: any = {}) => ({ id, t, kde, st: 100, up: [], nak: [], ...x }) as any,
  text = (x: unknown) => JSON.stringify(x),
  posun = (G: any, dni = 1) => ((S.t += 1440 * dni), G);

export const volno = (Y: any, k: string): [number, number] | undefined => {
  for (let z = 2; z < Y.E.h - 3; z++) for (let x = 2; x < Y.E.w - 3; x++) if (!Y.why(k, x, z, 0)) return [x, z];
};

/** Postaví víc strojů pohromadě, ať na sebe dosáhnou dráty: [druh, o kolik dál x, z, co v něm je]. */
export const sestava = (Y: any, L: [string, number, number, any?, number?][]): any[] => {
  for (let z = 2; z < Y.E.h - 12; z++)
    for (let x = 2; x < Y.E.w - 12; x++) {
      const M = new Set<string>();
      if (
        L.every(
          ([k, a, b, , r = 0]) =>
            !Y.why(k, x + a, z + b, r) && Y.cells({ k, x: x + a, z: z + b, r }).every((p: number[]) => !M.has(p.join()) && !!M.add(p.join()))
        )
      ) {
        const o = L.map(([k, a, b, x0, r = 0]) => Y.put(k, x + a, z + b, r, x0 || {}));
        Y.index();
        return o;
      }
    }
  throw Error('Není místo pro sestavu');
};
export const osoba = (G: any, n: number, x: any = {}) => Object.assign(G.novyCrew(novyClovek('vorkuta/c' + n, rng(n), 'sever')), x);
export const pocet = (L: St[] | undefined, i: string) => (L || []).reduce((a, s) => a + (s.i === i ? s.n : 0), 0),
  /** další město s bytem a skladem */ druhe = (id: string) => {
    const c = zapomen.nove(id, 188, 1, MESTO[id]) as any,
      E = postav(c, true);
    c.base = E.home!;
    c.own = [[c.base.b, c.base.sec, c.base.floor, c.base.flat].join('/')];
    c.houses = { [c.base.b + '/' + c.base.sec]: { klid: 90, mine: true } };
    c.sklad = [];
    S.cities[id] = c;
    S.moc.osady[id] = { kdo: 'Jan', den: 1 } as any;
    return c;
  };

export function boj() {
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
        a: { look: {} },
        spd: 3,
        goto: ([p]: any) => ([u.x, u.z] = p)
      };
      f.mates.push(u);
      return u;
    };
  return { G, f, zapis, postav: postav1, parta };
}
export const umi = (id: string) => (uc(SCH[id].d as any, SCH[id].at - S.dov[SCH[id].d]), vezmi(id));

/** vlak a trať kolem Vorkuty, Inty a Pečory */
export const KOL = ['vorkuta', 'inta', 'pecora'];
export function kolej(zac = 'vorkuta', vag = ['sluzba', 'spaci']) {
  const q = nova('vorkuta', 171995),
    a = auto('parni', 'v', zac, { vag, nak: [kusy('uhli', 240)] });
  S.auta = [a];
  S.trate = [klicTrati('vorkuta', 'inta'), klicTrati('inta', 'pecora')];
  S.t = 8 * 1440 + 600;
  // parní lokomotiva chce topiče
  S.parta = [osoba(q.G, 40)];
  for (const m of KOL.slice(1)) druhe(m);
  return { ...q, a };
}
export const NA_TRATI = () => Z.naUseku('vorkuta', 'inta').concat(Z.naUseku('inta', 'pecora'));

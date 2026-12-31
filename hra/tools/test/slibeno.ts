// Co hra slíbí nebo ukáže, to taky platí: na trati, u stěhování, v dopisech, ve tmě i v boji. Každé pravidlo i s druhou
// stranou, v jiném pořadí a po načtení.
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
import { AUT } from '../../src/data/auta';
import { STAVBY, VYZKUM } from '../../src/data/vyroba';
import { ST5 } from '../../src/data/moc';
import { SIT } from '../../src/data/situace';
import { ZBOZI } from '../../src/data/zbozi';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import * as U from '../../src/game/mojeulice';
import * as M from '../../src/game/moc';
import * as D from '../../src/game/doprava';
import * as O from '../../src/game/obchod';
import * as T from '../../src/game/trasy';
import * as V from '../../src/game/vztahy';
import { klicTrati } from '../../src/game/koleje';
import { denDvoru, zapisTok, skladV } from '../../src/game/dvory';
import { denDoma } from '../../src/game/domov';
import { denLidi } from '../../src/game/osudy';
import { cestuj, dnyPryc, nove, objev, prestup, zna } from '../../src/game/cestuj';
import { prijezd } from '../../src/game/pravidla';
import { denDluhu } from '../../src/game/vymahaci';
import { papirKUkazani } from '../../src/game/combat';
import { smi, zaplat, ucin, dilJidla } from '../../src/game/rezie';
import { novyClovek } from '../../src/game/lide';
import { zClovek } from '../../src/game/people';
import { moznosti } from '../../src/game/rozhovor';
import { casti, semeno } from '../../src/data/mista';
import { trafVeCtvrti } from '../../src/game/svet';
import { Fight, ranaPesti } from '../../src/game/combat';
import { FOES } from '../../src/data/rules';
import { Level } from '../../src/world/level';
import { uc, vezmi } from '../../src/game/vyvoj';
import * as K from '../../src/game/koleje';
import * as Z from '../../src/game/zastavky';
import * as J from '../../src/game/jizda-vlaku';
import * as UK from '../../src/game/ukoly';
import * as VY from '../../src/game/vysilani';
import * as TM from '../../src/game/tma';
import * as ST from '../../src/game/stehovani';
import { cenaZast, usekZ } from '../../src/data/zastavky';
import { hodiny } from '../../src/game/nebe';
import { hl, zdroje } from '../../src/game/hlasy';
import { tahNoci, panDomova, pamet } from '../../src/game/pani';
import { adresatN, adresatPryc } from '../../src/game/adresa';
import { odpovez } from '../../src/game/rozhovor';
import { misto, VLAK } from '../../src/data/mista';
import { oken, prijdou, prepocti } from '../../src/game/obyvatele';
import { audio } from '../../src/audio/audio';
import { R, rng } from '../../src/core/rng';
import { save as uloz, S, setS, newSave, zTextu, loadRaw, add, mk, kusy, has, dayN, zRuky, type St } from '../../src/core/state';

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

const osoba = (G: any, n: number, x: any = {}) => Object.assign(G.novyCrew(novyClovek('vorkuta/c' + n, rng(n), 'sever')), x);
const pocet = (L: St[] | undefined, i: string) => (L || []).reduce((a, s) => a + (s.i === i ? s.n : 0), 0),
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
const umi = (id: string) => (uc(SCH[id].d as any, SCH[id].at - S.dov[SCH[id].d]), vezmi(id));

/** vlak a trať kolem Vorkuty, Inty a Pečory */
const KOL = ['vorkuta', 'inta', 'pecora'];
function kolej(zac = 'vorkuta', vag = ['sluzba', 'spaci']) {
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
const NA_TRATI = () => Z.naUseku('vorkuta', 'inta').concat(Z.naUseku('inta', 'pecora'));

// ═════════ oprava u trati: co ukazuje karta, to se vezme, a jedna kolejnice nejde dvakrát ═════════
{
  const { G } = kolej();
  let bylo = 0;
  const videno = new Set<string>();
  for (const [x, y] of K.useky())
    for (const z of Z.naUseku(x, y)) {
      if (videno.has(z.typ)) continue;
      videno.add(z.typ);
      const C = cenaZast(z),
        ocel = C.find(q => q[0] === 'ocel')?.[1] || 0,
        kol = C.find(q => q[0] === 'kolej')?.[1] || 0;
      for (const o of [0, 1, 4, 5, ocel - 1, ocel, ocel + 3])
        for (const k of [0, 1, kol, kol + 1, kol + 2, kol + Math.ceil(ocel / 5)]) {
          if (o < 0) continue;
          S.zast = {};
          S.store = C.filter(([i]) => !['ocel', 'kolej'].includes(i)).map(([i, n]) => kusy(i, n));
          S.inv = [];
          if (o) S.store.push(kusy('ocel', o));
          if (k) S.inv.push(kusy('kolej', k));
          const jde = !Z.chybiZ(z).length,
            staci = k >= kol && o + (k - kol) * 5 >= ocel,
            t = `${z.typ}: ocel ${o}/${ocel}, kolejnice ${k}/${kol}: `;
          over(jde === staci, t + (jde ? 'jde opravit a nemělo by' : 'nejde opravit a mělo by'));
          over(K.rozpis(C).every(([i, n, ma]) => ma >= n) === staci, t + 'karta ukazuje něco jiného než tlačítko');
          if (!jde) continue;
          Z.opravZ(G, z);
          bylo++;
          const o2 = pocet(S.store, 'ocel') + pocet(S.inv, 'ocel'),
            k2 = pocet(S.store, 'kolej') + pocet(S.inv, 'kolej');
          over(k - k2 >= kol, t + `kolejnic ubylo ${k - k2}`);
          over(o - o2 + (k - k2 - kol) * 5 >= ocel, t + `zaplaceno málo, zbylo ${o2} oceli a ${k2} kolejnic`);
          over(o - o2 + (k - k2 - kol) * 5 < ocel + 5, t + `zaplaceno moc, zbylo ${o2} oceli a ${k2} kolejnic`);
        }
    }
  over(videno.size > 5 && bylo > 60, `málo zastávek: ${videno.size} druhů, ${bylo} oprav`);
}

// ═════════ zátaras: dojet k němu a zpátky jde, projet ho rozdělením cesty ne, a to ani po načtení ═════════
for (const typ of ['pan', 'zavej'] as const)
  for (const [od, kam] of [
    ['vorkuta', 'inta'],
    ['inta', 'vorkuta'],
    ['vorkuta', 'pecora'],
    ['pecora', 'vorkuta']
  ])
    for (const load of [false, true])
      for (const z of NA_TRATI()) {
        const { G, a } = kolej(od);
        S.zatar = [{ k: usekZ(z), z: z.id, t: typ, kr: z.kraj, od: dayN(), do: dayN() + 11 }];
        const t = `${typ} ${od}→${kam} u ${z.id}${load ? ' po načtení' : ''}: `,
          // zátaras mimo cestu nikomu nevadí
          vadi = K.naCesteZ(K.poKolejich(od, kam, true, 1.6, true)!.L, true).some(x => x.z === z.id);
        S.city = od;
        over(!!D.planCesty(G, kam, a).ne === vadi, t + 'přímá cesta ' + (vadi ? 'projede' : 'nejde'));
        if (!vadi) continue;
        const sem = D.planCesty(G, z.id, a);
        over(!sem.ne, t + 'k zátarasu nejde dojet: ' + sem.ne);
        a.kde = z.id;
        D.prijelK(a, sem.pres);
        let b = a;
        if (load) (nacti(), (b = S.auta![0] as any));
        S.cities[z.id] ||= nove(z.id);
        S.city = z.id;
        const dal = D.planCesty(G, kam, b),
          zpet = D.planCesty(G, od, b);
        over(!!dal.ne, t + 'zátarasem se dá projet na dvakrát');
        over(!zpet.ne, t + 'zpátky to nejde: ' + zpet.ne);
        Z.uklidZatar(z.id);
        over(!D.planCesty(G, kam, b).ne, t + 'po uklizení se dál nejede');
        S.city = 'vorkuta';
      }

// ═════════ zastávka a zase ne: zdržení, zkratka i kilometry zůstanou, ať se mezitím mělo zastavit, nebo ne ═════════
for (const min of [0, 45, 420])
  for (const zkratka of [0, 60])
    for (const napred of [true, false]) {
      const dojezd = (brzda: boolean) => {
        const { G, a } = kolej();
        const p = D.planCesty(G, 'inta', a);
        over(!p.ne, 'vlak nejede: ' + p.ne);
        S.city = 'vorkuta' + VLAK;
        S.cities[S.city] ||= nove('vorkuta');
        S.vlak = { a: a.id } as any;
        S.zna = NA_TRATI().map(z => z.id);
        const j: any = { od: 'vorkuta', kam: 'inta', t0: S.t, t1: S.t + 900, km: p.km, pres: p.pres, ud: [], pal: ['uhli', 9], vc: 1 };
        S.vlak!.j = j;
        S.t += 60;
        const k0 = J.kdeJede(j);
        if (brzda) J.zabrzdi(G);
        over(!brzda || !!j.puv, 'vlak nebrzdí');
        const kroky = [() => (J.zdrz(j, min), (S.t += min)), () => J.zkrat(j, zkratka)];
        for (const f of napred ? kroky : kroky.reverse()) f();
        const palNa = O.nespaleno();
        if (brzda) J.zabrzdi(G);
        over(j.kam === 'inta' && !j.puv, 'zrušená zastávka nevrátila cíl');
        return { t1: j.t1, k: J.kdeJede(j), k0, palNa };
      };
      const s = dojezd(true),
        bez0 = dojezd(false),
        t = `zdržení ${min}, zkratka ${zkratka}, ${napred ? 'v pořadí' : 'obráceně'}: `;
      if (!zkratka) over(Math.abs(s.t1 - bez0.t1) < 0.5, t + `se zastávkou příjezd ${s.t1}, bez ní ${bez0.t1}`);
      if (!zkratka) over(Math.abs(s.k - s.k0) < 1e-6 && Math.abs(bez0.k - bez0.k0) < 1e-6, t + `vlak se pohnul: ${s.k0} → ${s.k}`);
      else over(Math.abs(s.k - s.k0) < 0.002, t + `zkratka vlak posunula: ${s.k0} → ${s.k}`);
      over(s.t1 >= S.t && Math.abs(s.palNa - bez0.palNa) <= 1, t + `místo na uhlí ${s.palNa} a ${bez0.palNa}`);
    }

// ═════════ cestující: víc než míst jich nezaplatí, a kdo změnil cíl, ten je vysadil ═════════
{
  const { a } = kolej();
  for (const mist of [0, 1, 3, 5, 9])
    for (const n0 of [1, 5]) {
      a.dal = { kam: 'inta', cest: [n0, n0 * 22], km: 10 };
      const q = D.zaCestujici({ auto: a, kam: 'inta', cest: mist ? { n: Math.min(mist, 2), mist, rub: 20 } : undefined } as any);
      over((q?.[0] || 0) <= mist, `na ${mist} místech zaplatí ${q?.[0]} lidí`);
      over(!q || q[1] === q[0] * 22, `${q?.[0]} lidí zaplatilo ${q?.[1]}`);
      over(mist < n0 || q?.[0] === n0, `z ${n0} lidí na ${mist} místech zůstalo ${q?.[0]}`);
    }
}

// ═════════ zátaras na trati: auto na silnici jede dál a opravna se nezkrátí ═════════
for (const zbyva of [0, 1, 6])
  for (const t of ['uaz', 'parni']) {
    const { G } = kolej(),
      z = NA_TRATI()[0],
      a = auto(t, 't1', 'vorkuta');
    S.auta!.push(a);
    S.zatar = [{ k: usekZ(z), z: z.id, t: 'pan', kr: z.kraj, od: dayN(), do: dayN() + 11 }];
    S.trasy = [{ id: 'x', a: 'vorkuta', b: 'inta', auto: 't1', p: 0, stoji: zbyva ? dayN() + zbyva : undefined }] as any;
    const pred = (S.trasy as any)[0].stoji || 0;
    Z.denZast([]);
    const po = (S.trasy as any)[0].stoji || 0;
    // na zátaras se čeká, jen dokud tam je: žádný zapsaný den navíc, a kdo je v opravně, tomu se nezkrátí
    over(po === pred, `${t}: zátaras zapsal čekání ${pred} → ${po}`);
    const ne = T.jizda(G, a, 'vorkuta', 'inta').ne;
    over(t === 'uaz' ? !ne : !!ne, `${t} před zátarasem: „${ne}“`);
    S.zatar = [];
    over(!T.jizda(G, a, 'vorkuta', 'inta').ne, `${t}: po rozebrání zátarasu se nejede`);
  }

// ═════════ dopis: dokud adresát v domě bydlí, je jeho, jinak ho dostane tam, kde je, nebo slib skončí ═════════
for (const kde of ['bydlí', 'v partě', 'umřel'])
  for (const byt of [true, false])
    for (const load of [false, true]) {
      const { G } = nova('vorkuta', 171995),
        c = G.c;
      G.adresat = (Game.prototype as any).adresat;
      const k = G.volnyByt();
      over(!!k, 'není volný byt pro dopis');
      const kdo = novyClovek('vorkuta/c77', rng(77), 'sever');
      kdo.prani = 'vzkaz';
      S.lide[kdo.id] = kdo;
      G.adresat(k);
      const n1 = adresatN(G, k),
        u: any = { id: 'u1', k: 'vzkaz', kdo: kdo.id, cs: 'Doručit dopis', ic: 'dopis', n: 1, h: 0, mesto: 'vorkuta', key: k, od: dayN() };
      over(!!n1?.c, 'adresát nemá jméno');
      S.ukoly = [u];
      const t = `dopis, adresát ${kde}, ${byt ? 'jiný byt je' : 'jiný byt není'}${load ? ', po načtení' : ''}: `,
        [b, s] = k.split('/');
      if (kde === 'v partě') S.parta.push(Object.assign(osoba(G, 5), { id: n1.c.id }));
      if (kde === 'umřel') ((S.lide[n1.c.id] = n1.c), (n1.c.mrtvy = 1), (c.met[n1.id] = 1));
      if (kde === 'v partě') c.met[n1.id] = 1;
      c.houses[b + '/' + s] = { klid: 80, mine: true } as any;
      if (!byt) for (const e of G.city.entries) c.houses[e.b + '/' + e.sec] = { klid: 80, mine: true } as any;
      let H = G;
      if (load) (nacti(), (H.c = S.cities.vorkuta));
      H.vyridUkoly();
      const x = S.ukoly!.find((q: any) => q.id === 'u1');
      if (kde === 'bydlí') over(x && !x.hot && x.key === k && !adresatPryc(H, x.key), t + `má jít na stejnou adresu, je ${text(x)}`);
      else if (kde === 'v partě') over(!x || x.hot, t + 'adresát je u hráče a dopis pořád nemá');
      else if (byt) over(x && !x.hot && x.key !== k && !!x.pro, t + `má ho převzít někdo jiný: ${text(x)}`);
      else over(!x, t + 'slib, který nejde splnit, visí dál');
    }

// ═════════ pozvaná rodina se nastěhuje jednou a mapa sklepů prodá jen tolik vchodů, kolik jich zbývá ═════════
{
  const { G } = nova('vorkuta', 171995);
  G.xpBody = 0;
  prepocti(G);
  const zc = (x: any) => {
    const c = Object.assign(novyClovek('vorkuta/c9', rng(9), 'sever'), x);
    S.lide[c.id] = c;
    const n = zClovek(c.id, c, 9);
    return { u: { id: 'u9', npc: n, x: 1, z: 1, fx: {}, st: 'klid' } as any, c, n };
  };
  // cestu podzemím už hráč zná: zbývají adresy po bytech
  if (S.cities.vorkuta.pz) S.cities.vorkuta.pz.o = [0, 1, 2];
  for (const zbyva of [0, 1, 2]) {
    let dano = 0;
    G.maTip = () => dano < zbyva;
    G.tip = () => (dano < zbyva ? 'Dům ' + ++dano : '');
    const { u } = zc({ taj: 'pruchod', tajz: 1, prani: undefined }),
      o = moznosti(G, u).find((q: any) => q.id === 'taj:mapa');
    over(!!o && !!o.off === !zbyva, `zbývá ${zbyva} vchodů: volba je ${text(o)}`);
    const r = odpovez(G, u, 'taj:mapa');
    over(dano === zbyva && (r.pozn || []).every(Boolean), `zbývá ${zbyva}: nakreslil ${dano}, poznámky ${text(r.pozn)}`);
    over(/A ještě jedna/.test(r.t) === zbyva > 1, `zbývá ${zbyva}: „${r.t}“`);
  }
  const { u, c } = zc({ prani: 'prace', prist: 1, mesto: 'vorkuta' });
  c.vz = 90;
  const o = moznosti(G, u).find((q: any) => q.id === 'pozvat');
  over(!o || !!o.off, 'kdo už u hráče bydlí, dá se pozvat znovu');
}

// ═════════ stěhování: svítání podle cíle, vůz bez kol nejede, uhlí na cestu nepotřebuje svůj vagon ═════════
{
  nova('vorkuta');
  for (const m of Object.keys(MESTO).filter((_, i) => i % 9 === 0))
    for (const t of [20 * 1440 + 5, 20 * 1440 + 700, 130 * 1440 + 1300, 200 * 1440 + 60]) {
      const r = ST.svitani(t, m),
        den = Math.floor(r / 1440),
        up = (hodiny(misto(m)?.lat, den + 1).up ?? 8.2) * 60;
      over(r >= t && r - t < 2881 && Math.abs(r - den * 1440 - up - 6) < 0.01, `${m}: svítá v ${r % 1440}, slunce vychází v ${up}`);
    }
}

// ═════════ slíbený odvoz: jede jen kolik je sedadel, napřed ten, kdo čeká nejdéle, a cestou nepracuje ═════════
for (const t of ['uaz', 'zil', 'drezina', ''])
  for (const lidi of [0, 1, 2, 4, 7])
    for (const parta of [0, 1, 3]) {
      const { G } = nova('vorkuta');
      if (t && !AUT[t]) continue;
      S.parta = Array.from({ length: parta }, (_, i) => osoba(G, 40 + i));
      const L = Array.from({ length: lidi }, (_, i) => 'x/s' + i);
      S.vezu = L.map(id => ({ id, kam: 'inta' })) as any;
      S.ukoly = L.map((id, i) => ({ id: 'q' + i, k: 'domu', kdo: id, cs: '', ic: '', n: 1, h: 0, mesto: 'vorkuta', od: 20 - i })) as any;
      const r = UK.svezou('inta', t ? auto(t) : null),
        mist = t ? Math.max(0, AUT[t].mist - 1 - parta) : lidi;
      over(
        r.jede.length === Math.min(lidi, mist) && r.jede.length + r.ceka.length === lidi,
        `${t || 'pěšky'}, parta ${parta}: z ${lidi} jede ${r.jede.length}`
      );
      over(
        r.jede.every((id, i) => id === L[lidi - 1 - i]),
        `${t}: nejede ten, kdo čeká nejdéle: ${r.jede}`
      );
      over(!UK.svezou('pecora', t ? auto(t) : null).jede.length, 'jede i ten, kdo chce jinam');
    }
{
  const { G } = nova('vorkuta'),
    q = osoba(G, 3);
  G.c.crew = [q];
  S.vezu = [{ id: q.id, kam: 'inta' }];
  S.ukoly = [{ id: 'q', k: 'domu', kdo: q.id, cs: '', ic: '', n: 1, h: 0, mesto: 'inta', od: 0 }] as any;
  // jede se jinam, nebo odjinud: zůstává doma a pracuje
  UK.nasedli('pecora', null, 'vorkuta');
  over(!q.vyp && !S.vezu[0].jede, 'nastoupila do vlaku, který jede jinam');
  UK.nasedli('inta', null, 'pecora');
  over(!q.vyp && !S.vezu[0].jede, 'nastoupila v městě, kde není');
  UK.nasedli('inta', null, 'vorkuta');
  over(q.vyp === 'cesta' && !!S.vezu[0].jede, 'kdo nasedl, je pořád doma');
  // zastávka cestou: jede se dál
  UK.vUkolech.mesto(G, 'pecora');
  over(q.vyp === 'cesta' && !!S.vezu[0]?.jede && !S.ukoly![0].hot, 'vystoupila na zastávce, kam nechtěla');
  // z ní na kole nikoho nesveze: vrátí se domů a slib platí dál
  UK.nasedli('inta', auto('kolo'), 'pecora');
  over(!q.vyp && !S.vezu[0].jede && UK.kdeCeka(S.vezu[0]) === 'vorkuta', 'kdo se nevešel, je pořád na cestě');
  UK.nasedli('inta', null, 'vorkuta');
  UK.vUkolech.mesto(G, 'inta');
  over(!q.vyp && !S.vezu.length && !!S.ukoly![0].hot, 'v cíli nevystoupila');
}

// ═════════ slíbená světla se počítají ve svém městě, ať je hráč kdekoliv ═════════
{
  const { G } = nova('vorkuta');
  Object.assign(G.c.houses[G.c.base.b + '/' + G.c.base.sec], { el: 1, top: 1 });
  prepocti(G);
  const u: any = { id: 'u', k: 'svetlo', cs: '', ic: '', n: 5, h: 0, mesto: 'vorkuta', od: dayN() };
  S.ukoly = [u];
  for (let i = 0; i < 6; i++) {
    const tady = UK.hotovoZ(u);
    over(tady === Math.min(5, oken(S.cities.vorkuta)), `svítí ${oken(S.cities.vorkuta)}, slib ukazuje ${tady}`);
    presun(G, i % 2 ? 'vorkuta' : 'inta');
    over(UK.hotovoZ(u) === tady, `po odjezdu ukazuje slib ${UK.hotovoZ(u)} místo ${tady}`);
    prijdou(S.cities.vorkuta, 3);
  }
}

// ═════════ tma: co by nic nezlepšilo, to se neprodá, a dvakrát se neplatí ═════════
{
  const { G } = nova('vorkuta');
  S.t = 20 * 1440 + 600;
  S.dif = 1;
  S.svit = { inta: 1 };
  TM.denTmy([]);
  over(!!S.tma?.hr, 'nic nehrozí');
  const vol = (cs: string) => TM.coSTmou(G, 'inta')?.s.o.find((o: any) => o.cs.startsWith(cs));
  let kol = 0;
  for (; kol < 9; kol++) {
    const o = vol('Poslat žárovky');
    if (!o) break;
    const pred = [TM.odolnost('inta').p, S.tma!.st.inta || 0].join();
    o.ok.fce();
    over([TM.odolnost('inta').p, S.tma!.st.inta || 0].join() !== pred, `${kol + 1}. zásilka lamp nic nezměnila`);
  }
  over(kol > 0 && kol < 5, `lampy se dají poslat ${kol}×`);
  over((S.tma!.la.inta || 0) <= 3, 'víc lamp, než se počítá');
  const stare = TM.varovani(G);
  over(stare.s.plati(), 'čerstvá zpráva neplatí');
  TM.drzi('inta', 99);
  over(!stare.s.plati() && stare.s.znovu(), 'stará nabídka platí i po tom, co se o město někdo postaral');
}
for (const m of ['inta', 'vladivostok']) {
  const { G } = nova('vorkuta');
  S.t = 20 * 1440 + 600;
  S.svit = { [m]: 1 };
  TM.denTmy([]);
  delete S.tma!.hr;
  TM.zhasniMesto(m, 'sever');
  const x = S.tma!.m[m],
    op = TM.denOpravy(m);
  for (const za of [1, 2, 3, 5, 8]) {
    x.zp = TM.nocT() + za;
    const o = TM.zhasleOkno(G, m).s.o.find((q: any) => q.cs.startsWith('Poslat opraváře'));
    over(!!o === op <= za, `${m}: opravář dorazí za ${op}, světlo se vrátí za ${za}, a nabídka ${o ? 'je' : 'není'}`);
  }
}

// ═════════ vynucená noc nepřepíše termín, který si hráč s pánem domluvil ═════════
{
  const { G } = nova('vorkuta');
  S.t = 20 * 1440 + 900;
  const k = panDomova(G.c),
    n1 = TM.nocT();
  over(!!k, 'kraj nemá pána');
  const P = pamet(k);
  P.noc = n1 + 4;
  G.c.vynuc = n1 + 1;
  const a = tahNoci(G.c, n1);
  over(a.k === '' && P.noc === n1 + 4 && P.tahN !== n1, `vynucený nájezd se připsal pánovi: ${text([a, P])}`);
  P.noc = n1;
  over(tahNoci(G.c, n1).k === k, 'pán přijde v den, kdy má, a není to on');
}

// ═════════ pomocník bez postele pár dní počká a rádio to řekne ═════════
{
  const { G } = nova('vorkuta');
  S.lvl = 1;
  G.c.crew = Array.from({ length: 12 }, (_, i) => osoba(G, 60 + i));
  S.vys = { ruce: dayN() } as any;
  prepocti(G);
  let dni = 0;
  while (S.vys!.ruce && dni < 9) {
    const N: string[] = [];
    VY.denVysilani(G, N);
    over(N.length === 1 || !S.vys!.ruce, `den ${dni}: rádio mlčí`);
    if (S.vys!.ruce) over(VY.bezi().some(b => b.cs === 'někdo čeká na místo') || dni === 0, 'v okně rádia nikdo nečeká');
    S.t += 1440;
    dni++;
  }
  over(dni >= VY.VYS.pocka && dni < 9, `čekal ${dni} dní`);
}

// ═════════ přístroj z cest slyší jen doma ═════════
{
  const { G } = nova('vorkuta');
  druhe('inta');
  druhe('pecora');
  const bez0 = zdroje().filter(z => z.k === 'doma').length;
  hl().dary = [{ id: 'vsibir1', x: 48, z: 50, m: 'vorkuta', ry: 0 }] as any;
  const s = zdroje().filter(z => z.k === 'doma');
  over(bez0 === 0 && s.length === 1 && s[0].m === 'vorkuta', `přístroj slyší z ${text(s)}`);
  S.cities.inta.stations = { vysilacka: 1 } as any;
  over(zdroje().filter(z => z.k === 'doma').length === 2, 'anténa v osadě neposlouchá');
  void G;
}

// ═════════ boj: obrany platí i proti ohni, slabosti jen tam, kde je napsáno, a cena rány je na kartě ═════════
for (const co of ['lecKolo', 'vyd', 'ikona', ''])
  for (const [hori, rana] of [
    [0, 1],
    [2, 0],
    [2, 1]
  ]) {
    const { G, f, postav: P } = boj(),
      u = P('vojak', 5);
    S.a.vyd = co === 'vyd' ? 10 : 3;
    S.umi = [];
    if (co === 'lecKolo') over(umi('lecKolo'), 'nejde získat obranu');
    S.inv = co === 'ikona' ? [{ i: 'ikona', n: 1, jm: 'placici' } as any] : [];
    let konec = 0;
    G.die = () => ((konec = 1), (G.mode = 'konec'));
    f.join = bez;
    S.hp = 1;
    f.my = false;
    if (hori) G.me.fx.hori = 2;
    if (rana) f.meRana(15, u, false, false);
    if (!konec && hori) f.mine();
    const dve = hori && rana && co !== 'lecKolo';
    if (!dve) over(!!konec === !co, `${co || 'bez obrany'}, oheň ${hori}, rána ${rana}: ${konec ? 'smrt' : 'přežil'}`);
  }
for (const id of ['pes', 'vlk', 'medved', 'krysa', 'vojak'])
  for (const vzd of [1, 3, 6]) {
    if (!FOES[id]) continue;
    const { f, postav: P } = boj(),
      u = P(id, 2 + vzd);
    S.eq.zbran = { i: 'pistole', n: 1, q: 0, m: [], z: 3 } as any;
    S.str = [];
    const zaklad = f.chance(u);
    S.str = ['strachpsi'];
    over(f.chance(u) < zaklad === ['pes', 'vlk'].includes(u.a.look.kind), `strach ze psů a ${id}: ${zaklad} → ${f.chance(u)}`);
    S.str = ['kratko'];
    over(f.chance(u) < zaklad === vzd > 3 || Math.abs(vzd - 3) < 1, `krátkozrakost na ${vzd} polí: ${zaklad} → ${f.chance(u)}`);
  }
for (const sil of [1, 3, 5, 6, 8, 10])
  for (const id of ['kladivo', 'svd', 'nuz', 'pistole']) {
    const { f } = boj();
    S.a.sil = sil;
    const w = (S.eq.zbran = { i: id, n: 1, q: 0, m: [], z: 0 } as any),
      [ap, pest] = f.cena(w);
    over(ap === f.cost(), `síla ${sil}, ${id}: na kartě ${ap}, stojí ${f.cost()}`);
    over(pest === (f.d().id === 'pest'), `${id} bez nábojů: karta ${pest}, v ruce ${f.d().id}`);
    if (pest) over(text(f.d().dmg) === text(ranaPesti()), `pěst v popisku ${ranaPesti()}, v boji ${f.d().dmg}`);
  }
void [cestuj, volno, has, zRuky, ITEMS, tik, V, M, U];

console.log(zle ? `${zle} vad z ${n}` : `v pořádku: ${n} situací, 0 vad`);
process.exit(zle ? 1 : 0);

// Zaplaceno znamená hotovo: co hráč zaplatil, platí hned, i když hru zavře dřív, než okno odklikne, a podruhé se to nepřičte.
// Stejná věc přes dvě okna má stejnou cenu i následky. A co kde bylo zle, to se počítá tam.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { Dvur } from '../../src/game/dvur';
import { SPD } from '../../src/game/units';
import { DOVN, DOV, POV, dvojice } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { ITEMS } from '../../src/data/items';
import { semeno, kMestu } from '../../src/data/mista';
import { VYSTAVISTE, OSOBY } from '../../src/data/moskva';
import { STANICE_M } from '../../src/data/moskva-metro';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { audio } from '../../src/audio/audio';
import { smi, ucin, zaplat as plat } from '../../src/game/rezie';
import { cvic, doplnVolby, vezmi } from '../../src/game/vyvoj';
import { doCasti, doCastiJak, objev, prestup } from '../../src/game/cestuj';
import { idCtvrti, mos, slovoPana, stalo } from '../../src/game/moskva';
import * as MM from '../../src/game/moskva-metro';
import * as MV from '../../src/game/moskva-vez';
import { fStanice, fTunelu, coJeDole } from '../../src/world/moskva-metro';
import { zapisDite } from '../../src/game/moskva-tunely';
import { denLidi, prijdou, prepocti } from '../../src/game/obyvatele';
import { krokVanice } from '../../src/game/vanice';
import { planSteh } from '../../src/game/stehovani';
import { klicTrati } from '../../src/game/koleje';
import { dejUc } from '../../src/game/ucinky';
import * as O from '../../src/game/obchod';
import { dluznik } from '../../src/game/dluznik';
import { moznosti, odpovez } from '../../src/game/rozhovor';
import { clovekTady } from '../../src/game/people';
import { okrad } from '../../src/game/umim';
import { vloz } from '../../src/game/karty';
import { save as uloz, S, setS, newSave, zTextu, loadRaw, mk, kusy, add, has, maxHp, zamkni, dayN, stejnyKus, type St } from '../../src/core/state';
import { R } from '../../src/core/rng';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 30 && console.log('CHYBA ' + t))),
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
const presun = (G: any, id: string) => {
    if (id === S.city) return;
    objev(id);
    prestup(G, id, S.t);
  },
  /** Hra zavřená a znovu načtená z úložiště. */
  znovu = () => {
    uloz(false);
    setS(zTextu(JSON.stringify(loadRaw())) as any);
  };
/** Časovače si drží zkouška: pustí je, až chce. */
const pravy = globalThis.setTimeout,
  tik = globalThis.setInterval;
(globalThis as any).setInterval = (f: () => void) => tik(f, 1);
let ceka: (() => void)[] = [];
(globalThis as any).setTimeout = (f: () => void, ms = 0) => (ms > 0 ? (ceka.push(f), 0) : pravy(f, 0));
const dobehni = () => {
  for (let i = 0; i < 5 && ceka.length; i++) for (const f of ceka.splice(0)) f();
};

// ═════════ schopnosti: každá hranice jednou, ať se k ní došlo jakkoliv ═════════
nova();
for (const d of DOVN)
  for (const p of [25, 50, 75, 100])
    for (const v of [p - 0.4, p - 0.2, p - 0.1, p - 0.05, p - 0.02, p - 0.004, p - 0.0006]) {
      Object.assign(S, { umi: [], volby: [], cv: {} });
      for (const x of DOVN) S.dov[x] = 0;
      S.dov[d] = v;
      const moje = () => S.volby.filter(x => x[0] === d && x[1] === p).length;
      let k = 0;
      while (S.dov[d] < p && k++ < 400) {
        S.cv = {};
        cvic(d, 60);
        over(moje() === (S.dov[d] >= p ? 1 : 0), `${d} ${p} z ${v}: na ${S.dov[d]} nabídek ${moje()}`);
      }
      for (let i = 0; i < 3; i++) ((S.cv = {}), cvic(d, 60));
      doplnVolby();
      over(moje() === 1, `${d} ${p} z ${v}: po dalším cviku nabídek ${moje()}`);
      // starší hra, která o volbu přišla: dostane ji právě jednou, i když se načte víckrát
      S.volby = S.volby.filter(x => x[0] !== d || x[1] !== p);
      doplnVolby();
      doplnVolby();
      over(moje() === 1, `${d} ${p}: starší hra má nabídek ${moje()}`);
      const s = dvojice(d, p)[0];
      over(vezmi(s.id) && !moje(), `${d} ${p}: schopnost nejde vzít`);
      doplnVolby();
      over(!moje(), `${d} ${p}: nabízí se znovu, i když ji hráč má`);
    }
over(Object.keys(DOV).length === DOVN.length, 'dovedností je jinak');

// ═════════ Moskva: co se zaplatí, to platí hned ═════════
/** Všechno, co dohoda může změnit, bez dne a času. */
const stav = (z: any) =>
  JSON.stringify([
    // že se s ředitelem mluvilo, se zapíše až na konci řeči a nic to nemění
    { ...z.mos.byl, reditel: 0 },
    z.mos.pet,
    z.mos.dole,
    z.mos.dnes,
    Object.entries(z.mos.pan).map(([c, p]: any) => [c, p.s, p.vi]),
    z.mos.vez,
    z.moc.sef.moskva || 0,
    z.rub,
    z.inv.map((s: St) => [s.i, s.n]),
    z.pasky
  ]);
/** Projde všechny volby jednoho okna. `okno` ho otevře, zkouška vybere i-tou volbu a mezi potvrzením a „Dál“ hru uloží. */
async function vsechny(jm: string, priprav: () => any, okno: (G: any) => Promise<unknown>, bezCeny = false) {
  let videl = 0;
  for (let i = 0; i < 9; i++) {
    const G = priprav();
    let pred = '',
      potvrz = '',
      cs = '',
      platil = false,
      kolikrat = 0;
    ceka = [];
    G.ui.situace = async ({ s, k }: any, kde: any) => {
      if (kolikrat++) return;
      const o = s.o[i];
      if (!o || (o.p !== 100 && o.p != null) || !smi(o, G, kde).ok) return;
      cs = o.cs;
      platil = !!(o.pet || o.rub || o.da || o.jid);
      pred = stav(S);
      plat(o, kde, G);
      const zaplaceno = stav(S),
        telo = () => JSON.stringify([S.hp, S.nrg, S.warm, S.uc, S.t, S.eq, G.xpBody]),
        pred2 = telo();
      ucin(G, o.ok, k, kde);
      potvrz = stav(S);
      if (platil && !bezCeny) over(potvrz !== zaplaceno || telo() !== pred2, `${jm} · ${cs}: zaplaceno a nic se nezapsalo`);
      uloz(false);
      over(stav(loadRaw()) === potvrz, `${jm} · ${cs}: v uložené hře je něco jiného`);
    };
    // co se bez obrazu nedá dohrát (rvačka), to zkouška nechá být. Zaplacené dohody dohrát musí
    await okno(G).catch(e => over(!platil, `${jm} · ${cs}: spadlo ${e}`));
    await new Promise(f => pravy(f, 0));
    if (!cs) continue;
    videl++;
    if (platil) {
      over(stav(S) === potvrz, `${jm} · ${cs}: po „Dál“ se změnilo\n   ${potvrz}\n   ${stav(S)}`);
      dobehni();
      over(stav(S) === potvrz, `${jm} · ${cs}: po doběhnutí se změnilo\n   ${potvrz}\n   ${stav(S)}`);
    }
    over(pred !== '', jm);
  }
  return videl;
}
const VSE = [
  'zarovka',
  'soucastky',
  'lozisko',
  'latka',
  'kniha',
  'mydlo',
  'matrjoska',
  'trubka',
  'prkna',
  'lano',
  'ocel',
  'papir',
  'chleb',
  'konzerva'
];
VSE.push(
  'svicka',
  'caj',
  'med',
  'obvaz',
  'uhli',
  'cukr',
  'gramofon',
  'deska',
  'vodka',
  'kytara',
  'sul',
  'drevo',
  'plyn',
  'elektronka',
  'dratek',
  'hracka'
);
const bohaty = (G: any) => {
  S.t = 17 * 1440 + 477;
  delete (S as any).mos;
  delete S.moc.sef.moskva;
  Object.assign(S, { rub: 40000, pasky: [], nrg: 100, hp: 60, uc: [], inv: VSE.filter(i => ITEMS[i]).map(i => mk(i, 30)) });
  mos().pet = 60;
  return G;
};
const run = async () => {
  const { G } = nova();
  presun(G, 'moskva');
  let oken = 0;
  for (let s = 0; s < STANICE_M.length; s++)
    for (const maj of [0, 3]) {
      const q = () => ({ s, t: -1, G, F: { b: { id: 0 }, f: fStanice(s) }, d: {}, lidi: [] }) as any,
        pr = () => {
          bohaty(G);
          for (let c = 0; c < maj; c++) mos().maj[c] = 3;
          return G;
        };
      if (STANICE_M[s].kdo)
        oken += await vsechny(`${STANICE_M[s].cs}/${maj}`, pr, () => {
          const u = q();
          return MM.nanecisto(u).mluvKdo(u);
        });
      if (s === 10)
        oken += await vsechny('Tma', pr, () => {
          const u = q();
          return MM.nanecisto(u).tma10(u);
        });
      if (s === 7)
        oken += await vsechny('Ředitel/' + maj, pr, () => {
          const u = q();
          return MM.nanecisto(u).reditel(u);
        });
    }
  MM.nanecisto(null);
  for (let c = 0; c < 7; c++) {
    presun(G, idCtvrti(c));
    oken += await vsechny(
      'pán ' + c,
      () => bohaty(G),
      () => slovoPana(G, c)
    );
    const vez = (f: number) =>
      ({
        G,
        c,
        f,
        k: 'osoba',
        F: { up: { at: [1, 1] }, down: { at: [2, 2] }, y: 0, b: { id: 0 } },
        ok: false,
        d: {},
        mer: 0,
        mriz: null,
        g: { add: bez }
      }) as any;
    for (const k of Object.keys(OSOBY).filter(x => x.startsWith(c + '/'))) {
      const f = +k.split('/')[1],
        O1 = OSOBY[k];
      oken += await vsechny(
        'věž ' + k,
        () => bohaty(G),
        async () => {
          const u = vez(f);
          await MV.nanecisto(u).rec(u, { id: 'm:' + c + ':osoba', head: null, npc: { por: O1.por, name: O1.jm, f: !!O1.zena } } as any);
        }
      );
    }
    for (const co of ['p0', 'dira'])
      oken += await vsechny(
        `věž ${c} ${co}`,
        () => bohaty(G),
        async () => {
          const u = vez(4),
            M = MV.nanecisto(u);
          if (co === 'dira') await M.preDiru(u).catch(() => 0);
          else await M.rec(u, { id: 'm:' + c + ':p0', head: null, npc: { por: 'l1', name: 'A', f: false } } as any);
        }
      );
    MV.nanecisto(null);
  }
  over(oken > 60, 'oken s volbami bylo jen ' + oken);

  // ——— ošetření srovná i strop života ———
  presun(G, 'moskva');
  for (const N of [[], ['ozar'], ['nakaza'], ['ozar', 'nakaza', 'zlom']]) {
    bohaty(G);
    S.hp = 5;
    for (const x of N) dejUc(x, 1440);
    G.ui.situace = async ({ s, k }: any, kde: any) => {
      const o = s.o.find((x: any) => x.cs === 'Nechat se ošetřit');
      over(o, 'ošetření chybí');
      plat(o, kde, G);
      ucin(G, o.ok, k, kde);
    };
    const u: any = { s: 5, t: -1, G, F: {}, d: {}, lidi: [] };
    await MM.nanecisto(u).mluvKdo(u);
    over(S.hp === maxHp() && !S.uc.length, `ošetření (${N.join('+') || 'rány'}): ${S.hp} z ${maxHp()}`);
  }

  // ——— mýto: ručně i z plánu stejně, zpátky po stejných schodech zadarmo ———
  const H: any = G;
  presun(H, 'moskva');
  H.enterFloor = (b: number, _: number, f: number) => {
    H.floor = { b: H.city.blds[b], f };
    MM.nanecisto({ G: H, F: H.floor, d: {}, lidi: [], ...coJeDole(f) } as any);
  };
  const venku = async () => {
      const q = MM.doleTed()!;
      await MM.nanecisto(q).nahoru(q);
      await Promise.resolve();
    },
    mesto = (id: string) => {
      MM.nanecisto(null);
      H.floor = null;
      H.lock = false;
      presun(H, id);
    },
    vchod = () => H.city.blds.find((b: any) => b.stanic != null).id;
  for (const od of ['moskva', VYSTAVISTE])
    for (const mam of [0, 2, 5]) {
      delete S.moc.sef.moskva;
      mesto(od);
      delete (S as any).mos;
      mos().pet = mam;
      if (od === VYSTAVISTE) await MM.doluZVystaviste(H);
      else MM.sestup(H, vchod(), 0);
      over(MM.jeDole(), `${od}: nejde dolů`);
      znovu();
      H.c = S.cities[S.city];
      await venku();
      over(S.city === od && MM.pet() === mam, `${od}: zpátky nahoru z ${mam} zbylo ${MM.pet()}, hráč je v ${S.city}`);
    }
  for (const vlaky of [0, 1])
    for (const volno of [0, 1])
      for (const mam of [0, 2, 3, 4, 9]) {
        const zac = () => {
          mesto('moskva');
          delete (S as any).mos;
          const m = mos();
          m.pet = mam;
          if (vlaky) stalo('vlaky');
          if (volno) S.moc.sef.moskva = -17;
          else delete S.moc.sef.moskva;
          m.st[0] = m.st[1] = m.tun[0] = 1;
        };
        zac();
        const kam = idCtvrti(STANICE_M[1].c),
          j = doCastiJak(H, kam).find((x: any) => x.id === 'metro')!;
        MM.sestup(H, vchod(), 0);
        await MM.jizda(H, 1);
        const dojel = MM.doleTed()?.s === 1;
        if (dojel) await venku();
        const rucne = [dojel && S.city === kam, MM.pet()];
        zac();
        await doCasti(H, kam, 'metro');
        const planem = [S.city === kam, MM.pet()],
          t = `vlaky ${vlaky}, volno ${volno}, v kapse ${mam}`;
        over(!j.ne === planem[0], `${t}: plán říká „${j.ne || 'jde to'}“, ale ${planem[0] ? 'dojel' : 'nedojel'}`);
        over(rucne[0] === planem[0], `${t}: ručně ${rucne[0]}, plánem ${planem[0]}`);
        if (planem[0])
          over(rucne[1] === planem[1] && mam - (j.pet || 0) === planem[1], `${t}: cena ${j.pet || 0}, ručně zbylo ${rucne[1]}, plánem ${planem[1]}`);
        else over(planem[1] === mam, `${t}: neodjel a zaplatil`);
      }
  // ——— odměna z tunelu ———
  mesto('moskva');
  delete (S as any).mos;
  mos().kon = 0;
  H.floor = { b: H.city.blds.find((b: any) => b.stanic != null), f: fTunelu(6) };
  const u: any = { G: H, F: H.floor, t: 6, s: -1, lidi: [], d: { ruka: 1, u: { px: 12, pz: 12 } } };
  H.me.px = 12;
  H.me.pz = 11;
  MM.nanecisto(u);
  ceka = [];
  H.fade = (f: any) => ceka.push(f);
  zapisDite(u, true);
  MM.zTunelu(H, 6, true);
  const hned = MM.pet();
  dobehni();
  over(hned === 24 && MM.pet() === 24, `odměna z tunelu: hned ${hned}, nakonec ${MM.pet()}`);
  MM.nanecisto(null);
};

// ═════════ vánice: kde bylo zle ═════════
/** První den, kdy se shání aspoň něco, co jde přivézt. */
const shani = () => {
  for (let i = 0; i < 60; i++, S.t += 1440) {
    const z = O.nabidky().find(x => x.typ === 'dovoz');
    if (z) return z;
  }
  return null;
};
function dveMesta() {
  SPD.sim = false;
  const { G, zpravy } = nova('vorkuta', 171995);
  S.trate = [klicTrati('vorkuta', 'inta')];
  presun(G, 'inta');
  presun(G, 'vorkuta');
  S.t = 1440 * 17 + 477;
  const m = S.cities.inta,
    E = postav(m, true);
  m.base = E.home!;
  m.own = [[m.base.b, m.base.sec, m.base.floor, m.base.flat].join('/')];
  m.houses = { [m.base.b + '/' + m.base.sec]: { mine: true, klid: 90, top: 1, el: 1 } } as any;
  S.moc.osady.inta = { kdo: 'Jan', den: 1 } as any;
  Object.assign(Object.values(G.c.houses)[0] as any, { top: 1, el: 1 });
  Object.assign(S, { dif: 1, lvl: 6 });
  G.isHome = () => true;
  prepocti(G);
  G.c.lidi = 20;
  m.lidi = 10;
  return { G, m, zpravy };
}
const bourka = (od: number, h: number, zac?: 1) =>
  (S.van = { od, do: od + h * 60, kr: 'sever', dal: od + 1e6, b: [], ...(zac ? { zac } : {}) } as any);
for (const kde of ['nikde', 'doma', 'jinde', 'obojí']) {
  const { G, m } = dveMesta(),
    c = G.c;
  bourka(S.t, 60, 1);
  const zima = (x: any, k: number) => {
    if (k) (S.van!.kde ||= {})[x.id] = k;
  };
  zima(c, kde === 'doma' || kde === 'obojí' ? 3 : 0);
  zima(m, kde === 'jinde' || kde === 'obojí' ? 3 : 0);
  S.t = S.van!.do + 1;
  const a = c.lidi!,
    b = m.lidi!;
  krokVanice(G);
  over(!S.van, 'vánice neskončila');
  over(c.lidi! < a === (kde === 'doma' || kde === 'obojí'), `zle ${kde}: domov ${a} → ${c.lidi}`);
  over(m.lidi! < b === (kde === 'jinde' || kde === 'obojí'), `zle ${kde}: druhé město ${b} → ${m.lidi}`);
  const po = c.lidi;
  krokVanice(G);
  over(c.lidi === po, 'následky dvakrát');
}
{
  // trpí ten, komu to chybí, a počítá se to jemu
  const { G, m } = dveMesta();
  bourka(S.t - 60, 90, 1);
  S.store = [];
  m.sklad = [kusy('chleb', 300), kusy('uhli', 900)] as any;
  for (let i = 0; i < 2; i++) {
    S.t = dayN() * 1440 + 1;
    denLidi(G, G.c, [], bez as any, true);
    denLidi(G, m, [], bez as any, true);
  }
  over(S.van!.kde?.vorkuta && !S.van!.kde?.inta, 'hlad se zapsal jinam: ' + JSON.stringify(S.van!.kde));
}
{
  // starší hra: jen součet, patří domovu
  const { G, m } = dveMesta();
  bourka(S.t - 6000, 60, 1).zle = 3;
  const b = m.lidi!;
  krokVanice(G);
  over(G.c.lidi! < 20 && m.lidi === b, 'starší hra: ' + G.c.lidi + ' a ' + m.lidi);
}
for (const [od, h, zac] of [
  [-90, 60, 0],
  [-90, 60, 1],
  [-3000, 30, 0]
] as [number, number, 0 | 1][])
  for (const hlad of [0, 3]) {
    // celá vánice přešla, zatímco byl hráč na cestě
    const { G } = dveMesta();
    bourka(S.t + od * 60, h, zac || undefined);
    if (hlad) S.van!.kde = { vorkuta: hlad };
    const konec = S.van!.do;
    krokVanice(G);
    over(!S.van && S.povan?.d === konec, `po cestě (${od} h, začala ${zac}): neuzavřená nebo se špatným koncem`);
    over(hlad ? G.c.lidi! < 20 : G.c.lidi! >= 20, `po cestě, hlad ${hlad}: ${G.c.lidi} lidí`);
    over(S.stats.vanice2 === 1, 'nezapočítala se');
  }
{
  // domov se přestěhoval do kraje, kde vánice nebyla: nic se nepřečkalo
  const { G } = dveMesta();
  bourka(S.t - 6000, 60, 1).kr = 'povolzi';
  krokVanice(G);
  over(!S.van && !S.stats.vanice2 && G.c.lidi === 20, 'odměna za vánici v cizím kraji');
}
for (const v of [0, 1])
  for (const vlak of [0, 1])
    for (const um of [0, 1]) {
      const { G } = dveMesta();
      S.inv = [kusy('uhli', 40), kusy('kanystr', 30)];
      S.auta = [{ id: 'a', t: vlak ? 'parni' : 'ural', kde: 'vorkuta', st: 100, up: [], vag: vlak ? ['sluzba'] : [], nak: [] }] as any;
      if (um) S.umi = ['rizSnih'];
      if (v) bourka(S.t - 60, 60, 1);
      const P = planSteh(G, 'inta');
      if (vlak) over(!!P.ne === !!v, `stěhování vlakem, vánice ${v}: „${P.ne}“`);
      else if (v && !um) over(P.ne, 'stěhování autem ve vánici bez zkušenosti jde');
    }

// ═════════ obchod, kapsy, dárky ═════════
{
  const zak = (G: any, zam: boolean) => {
    const z = shani();
    if (!z || O.vezmiZak(G, z, 'batoh')) return null;
    S.inv = S.inv.filter(x => x.i !== z.i);
    S.store = [kusy(z.i, z.n)];
    if (zam) zamkni(S.store[0]);
    return z;
  };
  for (const zam of [false, true]) {
    const { G } = nova(),
      z = zak(G, zam);
    G.isHome = () => true;
    if (!z) {
      over(false, 'chybí zakázka, kde se něco shání');
      continue;
    }
    over(O.naZak(z.i) === (zam ? 0 : z.n), `zakázka, zámek ${zam}: vidí ${O.naZak(z.i)}`);
    over(O.predejZak(G, z) === !zam && has(S.store, z.i) === (zam ? z.n : 0), `zakázka, zámek ${zam}: zbylo ${has(S.store, z.i)}`);
  }
}
{
  // propadlá zakázka: pokuta není půjčka a neplatí se za ni pochvalou
  const { G } = nova(),
    z = shani()!;
  O.vezmiZak(G, z, 'batoh');
  S.rub = z.pok - 1;
  S.t = (z.do + 2) * 1440;
  O.denSvazu(G, []);
  const d = S.dluhy!.at(-1)!,
    pred = S.pov['f:koop'] || 0;
  over(d?.pok === 1 && d.kolik === 1, 'pokuta: ' + JSON.stringify(d));
  S.rub = 1000;
  S.t += 5 * 1440;
  O.splat(d as any);
  over((S.pov['f:koop'] || 0) <= pred, 'za doplacenou pokutu je pochvala');
}
{
  // plán pod pultem, který už hráč umí, se nenabídne ani nezaplatí
  const { G } = nova('saratov', 123472);
  S.dov.obc = 20;
  const ch = R.ch;
  (R as any).ch = () => false;
  let x: any;
  for (let i = 0; i < 40 && !(x = O.podPultem().L.find(q => q.up)); i++) S.t += 4 * 1440;
  over(x, 'plán pod pultem se neobjevil');
  if (x) {
    S.plany.push(x.up);
    const r = S.rub;
    over(O.koupPult(G, x, 'batoh') === 'umis' && S.rub === r, 'plán, který umím, se zaplatil znovu');
    over(!O.podPultem().L.some(q => q.up === x.up), 'plán, který umím, je pořád v nabídce');
  }
  (R as any).ch = ch;
}
for (const id of ['caj', 'penicilin'])
  for (const zam of [false, true]) {
    const { G } = nova(),
      p = clovekTady('prosi' + id, 77),
      un: any = { id: p.id, npc: p, x: 1, z: 1, head: null, a: { look: { kind: 'clovek' } }, face: bez, dist: () => 1 };
    Object.assign(p.c!, { pn: id, prani: 'vec' });
    S.inv = [mk(id, 1)];
    if (zam) zamkni(S.inv[0]);
    const L = moznosti(G, un)
      .concat(moznosti(G, un, 'spolu'), moznosti(G, un, 'tlak'))
      .filter(m => /^dej|^prani|^dar/.test(m.id) || m.cs.startsWith('Dát:'));
    for (const m of L) {
      if (zam) over(m.off, `zamčené ${id}: „${m.cs}“ jde`);
      if (!m.off) odpovez(G, un, m.id);
    }
    over(!zam || has(S.inv, id) === 1, `zamčené ${id} zmizelo`);
  }
for (const cesta of ['rozhovor', 'mlcky'])
  for (const st of [true, false]) {
    // tatáž kapsa: jeden kus, peníze opravdu jeho, a pak je na čtrnáct dní prázdná odkudkoliv
    const { G } = nova(),
      p = clovekTady('kapsa' + cesta + st, 5),
      un: any = { id: p.id, npc: p, x: 1, z: 1, st: 'klid', side: 'npc', head: null, a: { look: { kind: 'clovek' } }, face: bez, dist: () => 1 };
    p.goods = [mk('caj', 10)];
    p.rub = 20;
    S.rub = 0;
    S.umi = ['ticKapsa', 'recKapsa'];
    S.dov.tic = 100;
    const r0 = Math.random,
      ch = R.ch;
    (R as any).ch = () => st;
    if (cesta === 'mlcky') okrad(G, un);
    else {
      const m = moznosti(G, un, 'tlak').find(x => x.id === 'okrast');
      if (m) odpovez(G, un, 'okrast');
    }
    (R as any).ch = ch;
    Math.random = r0;
    const caj = has(S.inv, 'caj') + has(p.goods, 'caj');
    over(caj === 10 && S.rub + p.rub === 20, `${cesta}: čaje ${caj}, peněz ${S.rub} + ${p.rub}`);
    over(has(S.inv, 'caj') <= 1, `${cesta}: ukradl ${has(S.inv, 'caj')} kusů`);
    if (S.rub || p.hot.obran) {
      over(G.c.okr?.[un.id] === dayN() && p.hot.obran, `${cesta}: kapsa se nezapsala ${JSON.stringify([G.c.okr, un.id, dayN(), p.hot, S.rub])}`);
      over(!moznosti(G, un, 'tlak').some(x => x.id === 'okrast' && !x.off), `${cesta}: jde to hned znovu`);
    }
  }
{
  // dvě jídla ve dvou ešusech: daruje se to vybrané
  const { G } = nova(),
    p = clovekTady('jedlik', 9),
    un: any = { id: p.id, npc: p, x: 1, z: 1, head: null, a: { look: { kind: 'clovek' } }, face: bez, dist: () => 1 };
  S.inv = [mk('esus', 1), mk('esus', 1)];
  S.inv[0].u = ['z_maso'];
  S.inv[1].u = ['z_ryba'];
  const L = moznosti(G, un, 'dat').filter(m => m.id.startsWith('dej:esus'));
  over(new Set(L.map(m => m.id)).size === L.length && L.length === 2, 'dva různé ešusy mají ' + new Set(L.map(m => m.id)).size + ' tlačítek');
  const m = L.find(x => x.id.includes('ryba'));
  if (m) {
    odpovez(G, un, m.id);
    const E = S.inv.filter(s => s.i === 'esus');
    over(E.length === 1 && E[0].u![0] === 'z_maso', 'darovalo se jiné jídlo: ' + JSON.stringify([S.inv, p.goods]));
  }
}
for (const poradi of [0, 1]) {
  // u karet jde na stůl obyčejný kus, ne ten se jménem
  nova();
  const sever: St = { ...mk('kompas', 1), jm: 'sever' },
    kompas = mk('kompas', 1);
  over(!stejnyKus(sever, kompas), 'pojmenovaný kompas je totéž co obyčejný');
  S.inv = poradi ? [sever, kompas] : [kompas, sever];
  const z: any = { id: 'vec', moje: mk('kompas', 1), jeho: mk('caj', 1) },
    p: any = { n: { goods: [mk('caj', 1)], rub: 0 } };
  over(vloz(p, z) && !z.moje.jm && S.inv.length === 1 && S.inv[0].jm === 'sever', 'u karet šel na stůl pojmenovaný kus');
}
{
  // dlužník, který se urazil a odešel: starší hra ho nehledá navždy
  nova();
  S.smenky = [
    { id: 's1', kdo: 'Ivan', kolik: 100, za: 10, mesto: 'saratov', do: 40, key: '1/0/0/1' },
    { id: 's2', kdo: 'Petr', kolik: 100, za: 10, mesto: 'saratov', do: 40, key: '1/0/0/2' }
  ];
  S.cities.saratov.met['dl-s1'] = 1;
  over(dluznik.uklid() === 1 && S.smenky.length === 1 && S.smenky[0].id === 's2', 'dluh po odchodu dlužníka zůstal');
  over(dluznik.uklid() === 0 && S.smenky.length === 1, 'zmizel i dluh, který platí');
}
void add;
void kMestu;
run().then(
  () => {
    console.log(`${n} situací, vad ${zle}`);
    process.exit(zle ? 1 : 0);
  },
  e => {
    console.log('spadlo', e);
    process.exit(1);
  }
);

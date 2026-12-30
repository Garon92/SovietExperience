// Co se rozdělá, to se dodělá: začátek po načtení, záchrana, věci nechané na ulici, přerušená práce. A co se počítá, až když se to opravdu stane.
// Každý případ má i dvojče, na kterém se nic měnit nesmí.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import fs from 'node:fs';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { POV } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { ST5, FR, STUPNE_F } from '../../src/data/moc';
import { KROKY } from '../../src/data/zacatky';
import { FOES } from '../../src/data/rules';
import { semeno } from '../../src/data/mista';
import { R, rng } from '../../src/core/rng';
import { STROP } from '../../src/core/stesti';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { Floor } from '../../src/world/interior';
import { Panels } from '../../src/ui/panels';
import { SPD } from '../../src/game/units';
import { Fight } from '../../src/game/combat';
import { audio } from '../../src/audio/audio';
import { probral, titulek, zacTick, zacTu, zalozZac, zacZnacky } from '../../src/game/zacatky';
import { predej } from '../../src/game/stafeta';
import { zuri } from '../../src/game/vanice';
import { ucin } from '../../src/game/rezie';
import { denMoci, mocS, srovnejStavby, cenaFaze, navez, zadost, stavZadosti, splnZadost, zacniPlan, postupPlanu } from '../../src/game/moc';
import { odlozeno, srovnejVenku, zapis } from '../../src/game/odlozene';
import { mista } from '../../src/game/misto';
import { nejblizVenku, okolo, pouzijVenku, dlazdice } from '../../src/game/venku';
import { denTras, zalozTrasu, zrusTrasu, trasy, SAM } from '../../src/game/trasy';
import { useky, klicTrati, hotovyUsek } from '../../src/game/koleje';
import { clovekTady } from '../../src/game/people';
import { moznosti, odpovez } from '../../src/game/rozhovor';
import { radiem, prodat, zapisCeny } from '../../src/game/obchod';
import { denPraci } from '../../src/game/cestuj';
import { dratDrzi, dvere, trezor } from '../../src/game/umim';
import {
  save as uloz,
  S,
  setS,
  newSave,
  zTextu,
  loadRaw,
  mk,
  add,
  has,
  take,
  dayN,
  prizen,
  prizenN,
  mistoZbrani,
  weapon,
  type St
} from '../../src/core/state';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 30 && console.log('CHYBA ' + t))),
  bez = () => {};
audio.sfx = audio.scene = bez as any;
SPD.sim = true;
(globalThis as any).innerHeight = 800;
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
        sacks: [],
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
  for (const k of ['look2', 'dress', 'checkGoals', 'calm', 'rebuild', 'moodNow', 'drop', 'oblecParty', 'pustDruha', 'bags']) V[k] = bez;
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  G.ui.G = G;
  return { G, c, city, zpravy };
}
const pas = (cls = 'hornik', name = 'Ivan') =>
  ({
    cls,
    name,
    zena: false,
    tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' },
    rod: 'povolzi',
    str: [],
    a: { ...(POV as any)[cls].a }
  }) as any;
/** Hra zavřená a znovu otevřená. */
function znovu(G: any) {
  uloz();
  setS(zTextu(JSON.stringify(loadRaw())) as any);
  G.nacita = true;
  probral();
  G.nacita = false;
  G.c = S.cities[S.city];
  G.city = postav(G.c, true);
  G.yard = new Yard(G.c, G.city);
  Object.assign(G, { lock: false, mode: 'volno', floor: null, zacCeka: false });
  G.ui.cur = '';
}
const klid = async (kolik = 60) => {
  for (let i = 0; i < kolik; i++) await new Promise<void>(r => setImmediate(r));
};
const spis = globalThis.setTimeout;
/** Časovače příběhu: `zive` běží hned, jinak stojí, jako by se stránka zavřela. */
const cas = (zive: boolean) => ((globalThis as any).setTimeout = zive ? (f: any) => (setImmediate(f), 1) : () => 1);
declare const setImmediate: (f: any) => void;

async function vse() {
  const vzor: Record<string, string> = {};
  // ——— 1. začátek, který zůstal viset mezi posledním slovem a cestou domů ———
  SPD.sim = false;
  titulek.f = async () => {};
  for (const id of ['vezeni', 'orbita', 'polar'] as const)
    for (const kdy of ['hned', 'v okně', 'po výsledku', 'dvakrát'] as const) {
      const { G } = nova(id === 'polar' ? 'vorkuta' : 'saratov');
      Object.setPrototypeOf(G, Hra.prototype);
      G.save = uloz;
      G.dim = async () => {};
      G.dohon = bez;
      Object.assign(G.e, { spots: [], naladaHned: bez, nalada: bez, fade: { value: 0 } });
      G.view = { reveal: bez, rechunk: bez, prestav: bez };
      G.act = (_: any, __: any, f: any) => f();
      G.zpet = bez;
      const doma = S.city,
        kdo = `${id}, ${kdy}`;
      zalozZac(id as any);
      znovu(G);
      const z = S.prolog!;
      if (id === 'polar') z.k = KROKY.polar.findIndex(q => q.id === 'sane') - 1;
      else z.k = KROKY[id].length - 1;
      if (id === 'vezeni') {
        const v = z.v!;
        ((S.inv = v.inv), (S.eq = v.eq));
        delete z.v;
      }
      const K0 = z.k;
      cas(kdy === 'hned');
      G.spust = ({ s }: any) => ((G.ui.cur = 'prihoda'), (G.vol = s.o));
      const m = zacZnacky(G, []).find((x: any) => x.k === 'zac');
      if (id === 'polar') {
        // k vysílačce se nejdřív ladí; tady jde o to, co přijde po rozhovoru
        z.k = K0 + 1;
        over(zuri(), `${kdo}: na začátku má být vánice`);
      } else {
        over(m, `${kdo}: chybí značka`);
        m?.f();
        await klid(4);
        if (!G.vol) (over(false, `${kdo}: rozhovor nezačal`), 0);
        else {
          if (kdy === 'v okně') {
            znovu(G);
            over(S.prolog!.k === K0 && zacZnacky(G, []).some((x: any) => x.k === 'zac'), `${kdo}: rozhovor nejde začít znovu`);
            zacZnacky(G, [])
              .find((x: any) => x.k === 'zac')!
              .f();
            await klid(4);
          }
          ucin(G, G.vol.find((q: any) => q.p === 100 || q.p == null)?.ok || G.vol[0].ok, {}, 'ulice');
        }
      }
      G.ui.cur = '';
      if (kdy !== 'hned') znovu(G);
      if (kdy === 'dvakrát') {
        cas(false);
        for (let i = 0; i < 4; i++) zacTick(G, 1);
        await klid(4);
        znovu(G);
      }
      cas(true);
      for (let i = 0; i < 30 && (id === 'polar' ? !!S.van : S.city !== doma); i++) {
        zacTick(G, 1);
        await klid(20);
      }
      await klid(80);
      if (id === 'polar') over(!S.van && zacTu() && S.prolog!.k === K0 + 1, `${kdo}: vánice neustala`);
      else {
        over(S.city === doma, `${kdo}: domů se nedojelo, je v ${S.city}, krok ${S.prolog?.k}`);
        const ma = [S.cities[doma].lidi || 0, S.auta?.length || 0, S.cities[doma].crew.length, S.inv.map(s => s.i + s.n).sort(), S.rub].join('|');
        if (kdy === 'hned') vzor[id] = ma;
        over(ma === vzor[id], `${kdo}: doma je ${ma}, bez přerušení ${vzor[id]}`);
        over(!S.prolog?.v, `${kdo}: věci zůstaly v úschově`);
        const t = S.t;
        for (let i = 0; i < 4; i++) zacTick(G, 1);
        await klid(20);
        over(S.city === doma && S.t === t, `${kdo}: jelo se podruhé`);
      }
    }
  cas(true);
  // ——— 2. omdlení první noc není smrt, ani když se hra zavře v půlce ———
  for (const tvrdy of [false, true])
    for (const kde of ['první noc', 'doma'] as const) {
      const { G } = nova('vorkuta');
      G.save = uloz;
      if (kde === 'první noc') zalozZac('polar' as any);
      S.tvrdy = tvrdy;
      S.hp = 0;
      const t = S.t;
      znovu(G);
      over(S.hp > 0 === (kde === 'první noc'), `omdlení ${kde}, tvrdá ${tvrdy}: života ${S.hp}`);
      over(S.t - t === (kde === 'první noc' ? 40 : 0), `omdlení ${kde}: čas ${S.t - t}`);
    }
  // ——— 3. štafeta z první noci: věci z úschovy a žádná cizí vánice ———
  for (const id of ['', 'vezeni', 'polar', 'orbita', 'vlak'] as const) {
    nova(id === 'polar' ? 'vorkuta' : 'saratov');
    S.inv = [mk('chleb', 2)];
    S.eq = { zbran: mk('sekera') };
    S.rub = 77;
    const doma = S.city;
    if (id) zalozZac(id as any);
    if (id === 'polar') S.hp = 0;
    const s = predej(pas('ridic', 'Pavel'), S) as any;
    setS(s);
    const c = S.cities[S.city],
      h = c.crew.find((q: any) => q.name === 'Z')!;
    over(S.city === doma && !S.prolog && !zuri(), `štafeta ${id || 'doma'}: ${S.city}, začátek ${!!S.prolog}, vánice ${zuri()}`);
    over(h && Object.values(h.eq).some((q: any) => q?.i === 'sekera'), `štafeta ${id || 'doma'}: sekera se ztratila`);
    over(
      has(S.store, 'chleb') + has(c.boxes?.x || [], 'chleb') + has((h as any)?.inv || [], 'chleb') >= 2,
      `štafeta ${id || 'doma'}: chleba je ${has(S.store, 'chleb')}`
    );
  }
  SPD.sim = true;
  // ——— 4. kdo hráče porazil teď, ne kdo ho kousl minule ———
  for (const cim of ['mraz', 'hlad', 'rany'] as const) {
    const { G } = nova();
    G.zabil = { id: 'pes' };
    G.die = bez;
    S.hp = 1;
    Game.prototype.hurt.call(G, 3, true, cim);
    over(!G.zabil && G.cim === cim, `porážka ${cim}: může za ni ${G.zabil?.id}`);
    S.hp = 50;
    Game.prototype.hurt.call(G, 3, true, 'rany', { id: 'vlk' } as any);
    over(G.zabil?.id === 'vlk', 'ránu dal vlk a neví se o něm');
  }
  // ——— 5. co hráč nechal ve skříni na ulici, najde na plánu, i když skříň zmizí ———
  for (const jak of ['stojí', 'dostavěno', 'dostavěno a stará hra', 'dostavěno a nová stavba'] as const) {
    const { G } = nova();
    G.save = bez;
    const load = () => {
      znovuMesto(G);
    };
    // staveniště s bednou stavěly starší verze: po převodu na jejich místě roste rovnou samo dílo
    G.pridejVec(S.city, 'staveniste');
    load();
    let v: any = { id: 'vysilac', m: S.city, f: 0, dano: {}, kde: S.city };
    mocS().st.push(v);
    const st = G.city.lvl.boxes.find((b: any) => b.kind === 'staveniste');
    over(st && /^u@/.test(st.id), `${jak}: staveniště má číslo podle pořadí`);
    if (!st) continue;
    let id = st.id;
    G.c.boxes[id] = [mk('voda', 3), mk('lano', 1)];
    zapis(G.c, id);
    if (jak === 'dostavěno a stará hra') {
      // starý zápis: podle pořadí a bez převodu
      G.c.boxes[st.bylo!] = G.c.boxes[id];
      delete G.c.boxes[id];
      G.c.odl = [st.bylo!];
      delete G.c.bx;
      id = st.bylo!;
    }
    const zn = () => mista(G).filter((m: any) => String(m.id).startsWith('odl')).length;
    if (jak === 'stojí') {
      load();
      over(has(G.c.boxes[id], 'voda') === 3 && zn() === 1, `${jak}: v bedně ${has(G.c.boxes[id] || [], 'voda')}, značek ${zn()}`);
      continue;
    }
    srovnejStavby();
    load();
    v = mocS().st[0];
    over(
      !G.city.lvl.boxes.some((q: any) => q.kind === 'staveniste') && G.city.props.some((q: any) => q.k === 'antena_talir' && q.txt === 'st0'),
      `${jak}: staveniště se nepřevedlo`
    );
    for (let i = 0; i < 40 && !v.hotovo; i++) {
      for (const [q, m] of cenaFaze(ST5.vysilac, v.f)) add(S.inv, mk(q, m));
      navez(G, v);
      while (v.do && dayN() < v.do) ((S.t += 1440), denMoci(G, []));
    }
    over(v.hotovo, `${jak}: vysílač nejde dostavět`);
    if (jak === 'dostavěno a nová stavba') {
      G.pridejVec(S.city, 'staveniste');
      load();
      const b = G.city.lvl.boxes.find((q: any) => q.kind === 'staveniste');
      over(b && !G.c.boxes[b.id], `${jak}: nová stavba má cizí věci`);
    }
    load();
    const L = odlozeno(G.c),
      vody = L.reduce((a: number, q: any) => a + has(q.L, 'voda'), 0);
    over(vody === 3 && L.length === 1 && L[0].p && zn() === 1, `${jak}: vody ${vody}, míst ${L.length}, značek ${zn()}`);
    over(L[0]?.p && G.city.lvl.free(L[0].p[0], L[0].p[1]), `${jak}: na hromádku se nedá dojít`);
  }
  // ——— 6. zkušenosti za trasu jsou za jízdu, ne za podpis ———
  for (const jezdi of [false, true]) {
    const { G } = nova();
    S.store = [mk('kanystr', 60)];
    const a: any = { id: 'a', t: 'uaz', kde: S.city, up: [], nak: [], st: 100 };
    S.auta = [a];
    const b = 'balakovo',
      od = S.city;
    S.cities[b] = Game.fresh(b, 321, 1, G.c.biome, { kraj: 'povolzi', vel: velikost(MESTO[b]) } as any);
    const d0 = [S.dov.obc, S.dov.vel, S.stats.tras || 0].join();
    for (let i = 0; i < 20; i++) {
      over(zalozTrasu(G, a, od, b, SAM, SAM, 0) === 'ok', 'trasa nejde založit');
      if (i < 19) zrusTrasu(trasy()[0]);
    }
    over([S.dov.obc, S.dov.vel, S.stats.tras || 0].join() === d0, `trasa jen na papíře: ${d0} → ${S.dov.obc},${S.dov.vel},${S.stats.tras}`);
    if (!jezdi) continue;
    for (let i = 0; i < 12; i++) ((S.t += 1440), denMoci(G, []), trasyDen(G));
    over((S.stats.tras || 0) === 1 && S.dov.obc > 0, `rozjetá trasa: počet ${S.stats.tras}, obchod ${S.dov.obc}`);
  }
  // ——— 7. místo na ulici se vybere jen jednou, ať se k němu jde odkudkoliv ———
  for (const druh of ['drevnik', 'site', 'pneu']) {
    const { G } = nova();
    Object.assign(R, rng(1134));
    S.inv = [mk('sekera')];
    G.act = (_: any, __: any, f: any) => f();
    G.ui.busy = async () => true;
    Object.defineProperty(G, 'lvl', { get: () => G.city.lvl, configurable: true });
    const i = G.city.props.findIndex((q: any) => q.k === druh && !q.off && !q.broken),
      q = G.city.props[i];
    if (!q) continue;
    const L = G.city.lvl,
      k = dlazdice(q)
        .flatMap(([x, z]: any) => [
          [x - 1, z],
          [x, z - 1],
          [x + 1, z],
          [x, z + 1]
        ])
        .find(([x, z]: any) => L.free(x, z));
    if (!k) continue;
    Object.assign(G.me, { x: k[0], z: k[1], px: k[0] + 0.5, pz: k[1] + 0.5 });
    const kusu = () => S.inv.reduce((a, s) => a + s.n, 0),
      vidim = () => okolo(G).some((x: any) => x.p === q);
    over(vidim(), `${druh}: není na co sáhnout`);
    await pouzijVenku(G, i);
    const po = kusu();
    over(!vidim(), `${druh}: po vybrání pořád nabízí`);
    for (let j = 0; j < 3; j++) await pouzijVenku(G, i);
    over(kusu() === po, `${druh}: podruhé dal dalších ${kusu() - po}`);
    const vec = druh === 'drevnik' ? 'drevo' : druh === 'site' ? 'ryba' : 'pneu',
      nz = nejblizVenku(G, vec);
    over(!nz || druh !== 'drevnik' || !nz.mozna, 'dřevo se slibuje jen „občas“');
    if (druh !== 'drevnik') {
      G.c.venku = {};
      const o = nejblizVenku(G, vec);
      over(!o || o.mozna || !/sít|pneu/i.test(o.cs), `${druh}: ${o?.cs} slibuje jistotu`);
    }
  }
  // ——— 8. prodej se počítá, až když přijdou peníze, a stejně přes pult i přes rádio ———
  {
    const vysl = [true, false].map(radio => {
      const { G } = nova();
      G.c.stations.vysilacka = 1;
      S.umi.push('obcRadio');
      zapisCeny('balakovo');
      S.store = [mk('caj', 160)];
      S.moc.zad.koop = { s: 0, n: 600, od: 0, do: dayN() + 8 } as any;
      for (const k of ['povolzi', 'ural', 'sever', 'sibir', 'kavkaz']) S.moc.kraje[k] = 1;
      zacniPlan(G, 'obchod');
      const rub = S.rub;
      if (radio) {
        over(radiem(G, 'balakovo', 'caj', 160, false) === 'ok', 'rádio neprodalo');
        over((stavZadosti('koop')?.ma || 0) === 0, 'rádio: započteno dřív, než přišly peníze');
        S.t += 2880;
        denPraci(G, []);
      } else prodat(G, S.store[0], 160, 'sklad');
      return { zisk: S.rub - rub, koop: stavZadosti('koop')!.ma, plan: postupPlanu()?.ma };
    });
    for (const v of vysl) over(v.zisk > 0 && v.koop === v.zisk && v.plan === v.zisk, `prodej: přišlo ${v.zisk}, prosba ${v.koop}, plán ${v.plan}`);
  }
  // ——— 9. dva dárky jednomu člověku jsou jeden člověk; přízeň se ukazuje, jak platí ———
  for (const lidi of [1, 2]) {
    const { G } = nova(),
      U = [0, 1].map(i => ({ id: 'x' + i, npc: clovekTady('dar' + i, 123 + i), x: 1, z: 1 }));
    G.units = U;
    S.inv = [mk('caj', 8)];
    S.moc.zad.verici = { s: 2, n: 2, od: S.stats.dary || 0, do: dayN() + 8, kdo: [] } as any;
    let dal = 0;
    for (let i = 0; i < 2; i++) {
      const u: any = U[i % lidi],
        m = moznosti(G, u, 'dat').find((x: any) => x.id === 'dej:caj');
      if (m && odpovez(G, u, m.id)?.ok) dal++;
    }
    over(dal === 2, `dárky: přijali ${dal}`);
    over(stavZadosti('verici')?.ma === lidi, `dárky ${lidi} lidem: počítá se ${stavZadosti('verici')?.ma}`);
    over(!!splnZadost(G, 'verici') === (lidi === 2), `dárky ${lidi} lidem: odměna`);
  }
  for (const f of Object.keys(FR))
    for (const p of STUPNE_F)
      for (const d of [-0.6, -0.4, 0, 0.4]) {
        nova();
        S.pov['f:' + f] = p + d;
        S.a.vyr = 5;
        over(prizen(f) === STUPNE_F.filter((x: number) => prizenN(f) >= x).length, `${f} ${p + d}: ukazuje ${prizenN(f)}, stupeň ${prizen(f)}`);
      }
  // ——— 10. o hotovou železnici už nikdo nežádá ———
  for (const vse of [true, false]) {
    nova();
    S.auta = [{ id: 'a', t: 'drezina', kde: S.city, up: [], nak: [], st: 100 } as any];
    if (vse) for (const [a, b] of useky()) hotovyUsek(klicTrati(a, b));
    let kolik = 0;
    for (let d = 0; d < 80; d++) {
      S.t += 1440;
      delete S.moc.zad.odbory;
      if (FR.odbory.skutek[zadost('odbory')?.s ?? 0][0] === 'trate') kolik++;
    }
    over(vse ? !kolik : kolik > 0, `odbory, trať ${vse ? 'hotová' : 'rozbitá'}: žádostí ${kolik}`);
    if (vse) {
      const s = FR.odbory.skutek.findIndex((q: any) => q[0] === 'trate');
      S.moc.zad.odbory = { s, n: 1, od: useky().length, do: dayN() + 5 } as any;
      const z = zadost('odbory');
      over(FR.odbory.skutek[z?.s ?? 0][0] !== 'trate', 'odbory: stará nesplnitelná prosba zůstala');
    }
  }
  // ——— 11. „Do ruky“ znamená, že se s tím bojuje ———
  for (const [a, b] of [
    ['', ''],
    ['sekera', ''],
    ['', 'sekera'],
    ['sekera', 'nuz']
  ])
    for (const drzi of ['zbran', 'zbran2'] as const) {
      const { G } = nova();
      S.eq = { ...(a && { zbran: mk(a) }), ...(b && { zbran2: mk(b) }) };
      S.hold = drzi;
      S.inv = [mk('sks')];
      const kam = mistoZbrani();
      Panels.prototype.equip.call({ G } as any, S.inv[0], S.inv);
      over(weapon()?.i === 'sks' && S.hold === kam, `do ruky (${a || '-'}, ${b || '-'}, ${drzi}): drží ${weapon()?.i}`);
      const vse = [...Object.values(S.eq), ...S.inv].filter(Boolean).map((s: any) => s.i);
      over([a, b].filter(Boolean).every(x => vse.includes(x)) && vse.filter(x => x === 'sks').length === 1, `do ruky: zbylo ${vse}`);
    }
  // ——— 12. přerušená práce nic nestojí, nic nedá a nezabere čas ———
  for (const konec of ['přeruší', 'boj', 'dodělá'] as const) {
    for (const how of ['drat', 'pacidlo', 'kopat']) {
      const { G, city } = nova(),
        P = patro(G, city);
      if (!P) continue;
      const d = P.d;
      S.inv = [mk('drat', 3), mk('pacidlo'), mk('sekera'), mk('dynamit', 2)];
      G.ui.busy = async () => (konec === 'boj' && (G.mode = 'boj'), konec !== 'přeruší');
      G.house(P.F.b.id, P.F.sec);
      const pred = otisk(G, d);
      G.mode = 'volno';
      const r = await Game.prototype.doorDo.call(G, d, how);
      const po = otisk(G, d);
      if (konec === 'dodělá') over(pred !== po || r === 'otevreno', `dveře ${how}: dodělaná práce nic neudělala`);
      else over(pred === po && r !== 'otevreno', `dveře ${how}, ${konec}: ${pred} → ${po}, ${r}`);
    }
    for (const how of ['drat', 'vrtat', 'pacidlo']) {
      const { G } = nova();
      S.inv = [mk('drat', 3), mk('pacidlo'), mk('vrtak', 2)];
      G.ui.busy = async () => (konec === 'boj' && (G.mode = 'boj'), konec !== 'přeruší');
      G.mode = 'volno';
      G.lockChance = () => 97;
      G.crowChance = () => 97;
      const pred = otisk(G);
      const r = await Game.prototype.trezorDo.call(G, { id: 't', x: 1, z: 1, w: 1, d: 1 } as any, how);
      over(konec === 'dodělá' || (pred === otisk(G) && r === false), `trezor ${how}, ${konec}: ${pred} → ${otisk(G)}, ${r}`);
    }
  }
  // ——— kdo u dveří padne, ten je neotevře, nic si nevezme a nic se nenaučí; a další rána nezmění, na co padl ———
  for (const how of ['drat', 'pacidlo', 'noha', 'klice', 'kopat', 'zed', 'dynamit', 'svarecka'])
    for (const kdy of ['časem', 'kopancem', 'žije'])
      for (const brick of ['kopat', 'zed', 'dynamit'].includes(how) ? [true] : [false]) {
        if (kdy === 'kopancem' && how !== 'noha') continue;
        const { G, city } = nova(),
          P = patro(G, city);
        if (!P) continue;
        const d = P.d;
        d.brick = brick as any;
        // za zdí nikdo není: zkouší se jen dveře
        G.occ = () => 'nic';
        S.inv = [mk('drat', 3), mk('dynamit', 2), mk('klice', 3), mk('krumpac'), ...(how === 'pacidlo' ? [mk('pacidlo')] : [])];
        S.eq = {};
        S.hp = kdy === 'žije' ? 90 : 1;
        G.ui.busy = async () => true;
        G.crowChance = G.lockChance = () => 100;
        G.crowKind = () => (how === 'noha' ? 'noha' : 'pacidlo');
        G.hurt = Game.prototype.hurt;
        G.poSmrti = Game.prototype.poSmrti;
        G.die = () => (G.mode = 'konec');
        G.pass = (m: number) => {
          S.t += m;
          if (kdy === 'časem') G.hurt(5, true, 'hlad');
        };
        G.mode = 'volno';
        G.cim = '';
        const dov = JSON.stringify(S.dov),
          r = await Game.prototype.doorDo.call(G, d, how === 'noha' ? 'pacidlo' : how);
        if (kdy === 'žije') {
          over(S.hp > 0 && G.mode === 'volno', `dveře ${how}: živý padl`);
          continue;
        }
        over(
          r === 'nic' && d.lock > 0 && JSON.stringify(S.dov) === dov,
          `dveře ${how}, padl ${kdy}: ${r}, zámek ${d.lock}, dovednosti ${JSON.stringify(S.dov) === dov}`
        );
        over(!G.c.gone?.['cihly|' + d.id] && has(S.inv, 'cihly') === 0, `dveře ${how}, padl ${kdy}: zeď je pryč`);
        over(G.cim === (kdy === 'časem' ? 'hlad' : 'rany'), `dveře ${how}, padl ${kdy}: příčina ${G.cim}`);
        G.hurt(3, true, 'mraz');
        over(G.cim === (kdy === 'časem' ? 'hlad' : 'rany') && S.hp === 0, `dveře ${how}: rána po porážce změnila příčinu na ${G.cim}`);
      }
  // Pravidlo pro celou hru: výsledek ukazatele práce se nesmí zahodit.
  const projdi = (d: string): string[] =>
    fs
      .readdirSync(d, { withFileTypes: true })
      .flatMap(f => (f.isDirectory() ? projdi(d + '/' + f.name) : f.name.endsWith('.ts') ? [d + '/' + f.name] : []));
  for (const f of projdi('src').filter(f => !/icons\.gen/.test(f)))
    fs.readFileSync(f, 'utf8')
      .split('\n')
      .forEach((r: string, i: number, V: string[]) => {
        if (!/\.busy\(/.test(r) || /Promise<|^\s*\*|\/\//.test(r)) return;
        const jm = r.match(/const (\w+) = await/)?.[1];
        over(
          /if \(!\(await|return .*busy\(/.test(r) || (jm && new RegExp(`\\b${jm}\\b`).test(V.slice(i + 1, i + 26).join('\n'))),
          `${f}:${i + 1}: výsledek práce se zahodí`
        );
      });
  // ——— 14. drát: co slibuje okénko, to se i zaplatí ———
  for (const pak of [0, 1])
    for (const um of ['', 'zamDrat'])
      for (let seed = 1; seed <= 25; seed++) {
        const { G, city } = nova(),
          P = patro(G, city);
        if (!P) continue;
        S.inv = [mk('drat', 1), ...(pak ? [mk('paklice')] : [])];
        if (um) S.umi.push(um);
        G.ui.busy = async () => true;
        Object.assign(R, rng(seed));
        const V = dvere(G, P.d).find((q: any) => q.id === 'drat'),
          slib = /zůstane/.test(V?.t || '');
        over(slib === dratDrzi() && slib === !!(pak || um), `drát: paklíče ${pak}, umí ${um}, okénko „${V?.t}“`);
        await Game.prototype.doorDo.call(G, P.d, 'drat');
        over(has(S.inv, 'drat') === (slib ? 1 : 0), `drát: slíbeno ${slib}, zbylo ${has(S.inv, 'drat')}`);
      }
  // ——— 17. co není jisté, neukazuje víc, než kostka drží ———
  for (let sil = 1; sil <= 10; sil++)
    for (const lock of [0, 1, 2, 3, 4]) {
      const { G } = nova();
      S.a.sil = sil;
      S.inv = [mk('pacidlo')];
      const p = Game.prototype.crowChance.call(G, { lock } as any);
      over(p <= STROP || p === 100, `páčidlo: ${p} %`);
    }
}
/** Město znovu postavené jako po načtení. */
function znovuMesto(G: any) {
  setS(zTextu(JSON.stringify(S)) as any);
  G.c = S.cities[S.city];
  G.city = postav(G.c, true);
  G.yard = new Yard(G.c, G.city);
  srovnejVenku(G);
}
/** První patro s cizími zamčenými dveřmi. */
function patro(G: any, city: any) {
  for (const b of city.blds)
    for (let f = 0; f < Math.min(3, b.floors || 0); f++) {
      let F: any;
      try {
        F = new Floor(b, 0, f, G.c);
      } catch {
        continue;
      }
      const d = F.lvl?.doors?.find((q: any) => q.lock === 1 && q.flat != null && F.flat(q.flat));
      if (!d) continue;
      G.floor = F;
      Object.defineProperty(G, 'lvl', { get: () => F.lvl, configurable: true });
      G.setDoor = (q: any) => (q.open = true);
      G.occ = () => null;
      G.isHome = () => false;
      return { d, F };
    }
  return null;
}
const otisk = (G: any, d?: any) =>
  [S.t, S.nrg, S.hp, S.inv.map(s => s.i + s.n).join(), JSON.stringify(G.c.gone || {}), d?.lock, !!d?.open, JSON.stringify(G.c.houses)].join('|');
const trasyDen = (G: any) => denTras(G, []);

await_();
async function await_() {
  await vse();
  globalThis.setTimeout = spis;
  console.log(`${n} situací, ${zle} vad`);
  if (zle) process.exit(1);
}

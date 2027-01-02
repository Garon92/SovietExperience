// Celé dávky, společné zdroje a věci z ruky do ruky: co se opravdu vyrobí, z čeho se zaplatí řidič, co smí hráč komu dát
// a kdo komu patří. Každé pravidlo i s druhou stranou a s prohozeným pořadím.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { Dvur } from '../../src/game/dvur';
import { SPD } from '../../src/game/units';
import { POV } from '../../src/data/postava';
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
import { cestuj, dnyPryc, objev, prestup, zna } from '../../src/game/cestuj';
import { prijezd } from '../../src/game/pravidla';
import { denDluhu } from '../../src/game/vymahaci';
import { papirKUkazani } from '../../src/game/combat';
import { smi, zaplat, ucin, dilJidla } from '../../src/game/rezie';
import { novyClovek } from '../../src/game/lide';
import { zClovek } from '../../src/game/people';
import { moznosti } from '../../src/game/rozhovor';
import { casti, semeno } from '../../src/data/mista';
import { trafVeCtvrti } from '../../src/game/svet';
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

// ═════════ na dálku vznikne celá dávka, nebo nic ═════════
{
  let zkousek = 0;
  const { G } = nova('vorkuta');
  S.vyz = VYZKUM.map(x => x.id);
  const Y = G.yard,
    c = G.c,
    key = c.base.b + '/' + c.base.sec;
  G.power = Hra.prototype.power;
  for (const k in STAVBY)
    for (const [rec, r] of Y.umim(STAVBY[k].recs || []).entries()) {
      if (!r.in?.length || !r.out || !ITEMS[r.out]) continue;
      for (const [chybi, dni] of [
        [1, 1],
        [1, 3],
        [0, 1]
      ]) {
        const h = { k, rec, n: 1, p: 0 };
        c.haly = { [key]: h };
        c.yard && ((c.yard as any).made = {});
        delete c.tok;
        delete c.tokC;
        delete (c as any).tokH;
        delete (c as any).zlom;
        Y.index();
        if (Y.halaRec(h)?.out !== r.out) continue;
        const [ip, np] = r.in[r.in.length - 1];
        S.store = r.in
          .filter(([, m]: any) => m > 0)
          .map(([i, m]: any) => kusy(i, i === ip ? m - chybi : m))
          .filter((s: St) => s.n > 0);
        if (chybi && np < 1) continue;
        const pred = r.in.map(([i]: any) => pocet(S.store, i)),
          bylo = pocet(S.store, r.out);
        zapisTok(G);
        for (let d = 0; d < dni; d++) ((S.t += 1440), denDvoru(G, [], true));
        const po = r.in.map(([i]: any) => pocet(S.store, i)),
          vzniklo = pocet(S.store, r.out) - bylo;
        zkousek++;
        if (chybi)
          over(vzniklo === 0 && text(po) === text(pred), `${k} ${r.out}: chybí 1× ${ip}, a přesto ${text(pred)} → ${text(po)}, vzniklo ${vzniklo}`);
        else over(!vzniklo || po.every((x: number) => x === 0), `${k} ${r.out}: vzniklo ${vzniklo} a zbylo ${text(po)}`);
        over(
          S.store.every((s: St) => s.n > 0 && Number.isInteger(s.n)),
          `${k} ${r.out}: necelé kusy ${text(S.store)}`
        );
      }
    }
  over(zkousek > 60, 'málo receptů: ' + zkousek);
  c.haly = {};
}

// ═════════ jeden zdroj ve dvou sítích se počítá jednou: co je slíbeno před rozsvícením, to platí i po něm ═════════
for (const vic of [[], ['saratov']]) {
  const { G } = nova('vorkuta');
  S.svit = {};
  for (const m of [
    'joskar-ola',
    'ceboksary',
    'kazan',
    'nabereznyje-celny',
    'niznekamsk',
    'izevsk',
    'uljanovsk',
    'dimitrovgrad',
    'penza',
    'saratov'
  ]) {
    for (const t of casti(m)) {
      const c = ((S.cities[t] as any) = zapomen.nove(t, 171995, 1, MESTO[m]));
      c.trafo = (1 << trafVeCtvrti(t)) - 1;
    }
    if (m !== 'saratov' || vic.includes(m)) S.svit[m] = 1;
  }
  S.city = 'saratov';
  G.c = S.cities.saratov;
  G.city = postav(G.c, false);
  G.yard = new Yard(G.c, G.city);
  over(!M.stavbaNe(ST5.prehrada, 'kazan'), 'přehradu nejde postavit');
  S.moc.st.push({ id: 'prehrada', m: 'kazan', f: 4, dano: {}, hotovo: dayN() } as any);
  if (!vic.length) {
    const z = M.rozsv(G, 'saratov');
    if (z.ved && !z.ved.hotovo) {
      S.inv = z.ved.co.map(([i, n]: [string, number]) => kusy(i, n));
      M.postavVedeni(G, 'saratov');
    }
    const p = M.rozsv(G, 'saratov'),
      zdroje = p.kw.z.reduce((a: number, q: any) => a + q[1], 0),
      vse = M.sit('povolzi');
    over(zdroje <= Math.max(0, vse.ma - vse.chce) + 80 + 1, `Saratov má slíbeno ${zdroje} kW, v síti přitom zbývá ${vse.ma - vse.chce}`);
    if (p.jde) {
      M.rozsvit(G, 'saratov');
      const q = M.sit('povolzi');
      over(q.ma >= q.chce, `po rozsvícení chybí proud: ${q.ma} z ${q.chce}`);
    }
  } else {
    const q = M.sit('povolzi');
    over(new Set(q.z.map((x: any) => x[0])).size === q.z.length, 'zdroj je v síti dvakrát: ' + text(q.z));
  }
}

// ═════════ oprava auta vezme jen díly a čas, které opravdu pomůžou ═════════
{
  const { G } = nova('vorkuta');
  G.pass = (m: number) => (S.t += m);
  for (const t of Object.keys(AUT).filter(t => AUT[t].kudy === 'silnice'))
    for (const mec of [0, 8, 30, 45, 80])
      for (const st of [2, 20, 55, 81, 84, 96]) {
        S.dov.mec = mec;
        const strop = D.stropOpravy();
        if (st >= strop - 0.5) continue;
        const a = auto(t, 'o', 'vorkuta', { st }),
          n = D.cenaOpravy(a);
        const zkus = (ks: number) => {
          const b = { ...a },
            od = S.t;
          S.dov.mec = mec;
          S.inv = [kusy('soucastky', ks)];
          D.opravAuto(G, b);
          return { st: b.st, min: S.t - od, zb: pocet(S.inv, 'soucastky') };
        };
        const presne = zkus(n),
          moc = zkus(n + 5);
        over(Math.abs(presne.st - strop) < 0.01, `${t} ${st} %, mechanik ${mec}: s ${n} díly jen ${presne.st}, umí ${strop}`);
        over(moc.zb === 5 && moc.min === presne.min && moc.st === presne.st, `${t} ${st} %: přebytečné díly zmizely ${text(moc)}`);
        if (n > 1) over(zkus(n - 1).st < strop - 0.001, `${t} ${st} %, mechanik ${mec}: ${n} dílů je moc`);
      }
}

// ═════════ řidič: na jeden nákup nejvýš polovina peněz, výplata se neveze, výkaz sedí s kapsou ═════════
const trasa = (rub: number, sklad: St[] = []) => {
  const { G, zpravy } = nova('vorkuta');
  S.vyz = [];
  druhe('inta');
  S.trate = [klicTrati('vorkuta', 'inta')];
  S.rub = rub;
  S.store = sklad;
  S.lvl = 6;
  const a = auto('uaz');
  S.auta = [a];
  O.zapisCeny('inta');
  return { G, a, zpravy };
};
const den = (G: any) => {
  const N: string[] = [];
  S.t += 1440;
  T.denTras(G, N);
  return N;
};
for (const { id: zb } of ZBOZI)
  for (const rub of [60, 150, 400, 1500, 9000]) {
    const { G, a } = trasa(rub);
    if (T.zalozTrasu(G, a, 'vorkuta', 'inta', zb, '', 0, { tdo: true } as any) !== 'ok') continue;
    let rubly = S.rub;
    const P: number[] = [];
    Object.defineProperty(S, 'rub', { get: () => rubly, set: v => (P.push(v - rubly), (rubly = v)), enumerable: true, configurable: true });
    den(G);
    const koupil = pocet(skladV('inta'), T.vecT(zb)) + (S.trasy![0]?.nak || []).length > 0;
    if (koupil) over(-P[0] <= rub / 2 + 0.5, `${zb} za ${-P[0]} ₽ z ${rub}`);
    over(rubly >= 0, `${zb}: v kapse ${rubly}`);
  }
for (const tal of [0, 5, 9, 18, 27, 60]) {
  const { G, a } = trasa(
    10000,
    [kusy('talony', tal), kusy('dolary', 9)].filter(s => s.n)
  );
  T.zalozTrasu(G, a, 'vorkuta', 'inta', 'i:talony', '', 0, {} as any);
  let vyplaceno = 0;
  for (let d = 0; d < 6; d++) {
    const rub = S.rub,
      kde = () =>
        pocet(skladV('vorkuta'), 'talony') +
        pocet(skladV('inta'), 'talony') +
        (S.trasy![0].nak || []).reduce((x: number, n: any) => x + pocet(n[3], 'talony'), 0),
      pred = kde(),
      N = den(G);
    vyplaceno += pred - kde() + Math.max(0, rub - S.rub);
    over(pred - kde() + rub - S.rub >= T.MZDA - 0.01, `talonů ${tal}, den ${d}: řidič dostal jen ${pred - kde()} talonů a ${rub - S.rub} ₽`);
    const hlasi = N.find(x => x.startsWith('Trasy: '));
    over(Math.abs(rub - S.rub) < 1 || hlasi, `talonů ${tal}, den ${d}: odešlo ${rub - S.rub} ₽ a souhrn mlčí`);
  }
  over(vyplaceno >= 6 * T.MZDA - 0.1, `talonů ${tal}: za šest dní vyplaceno ${vyplaceno}`);
}
for (const [rub, tal, jede] of [
  [0, 0, false],
  [0, 400, true],
  [10000, 0, true]
] as const) {
  const { G, a } = trasa(rub, [kusy('ocel', 90), ...(tal ? [kusy('talony', tal)] : [])]);
  S.inv = [];
  const o = T.odhad(G, a, 'vorkuta', 'inta', 'kov', '', 0, { sklad: true, tdo: true } as any);
  over(!!o.bezMzdy === !jede || (rub === 0 && tal > 0), `bez výplaty (${rub} ₽, ${tal} talonů) odhad slibuje ${o.kusu}`);
  if (!jede) over(o.kusu === 0, 'odhad veze bez řidiče ' + o.kusu);
  if (rub) over(o.kusu > 10, 'odhad neveze nic, i když je z čeho platit');
}
{
  // neznámé ceny se nikam nedopočítají
  const { G, a } = trasa(5000);
  for (const [tam, zpet] of [
    ['', 'kov'],
    ['kov', ''],
    ['leky', 'ryby']
  ]) {
    const o = T.odhad(G, a, 'vorkuta', 'moskva', tam, zpet, 0, { zdo: true, tdo: true } as any);
    over(
      [o.den, o.neb, o.kusu, ...[...o.tam, ...o.zpet].flatMap(q => [q.n, q.cena, q.vynos])].every(Number.isFinite) && !text(o.proc).includes('NaN'),
      `neznámé ceny ${tam}/${zpet}: ${text(o)}`
    );
  }
}
{
  // jistá obrana je jistá, ať řídí kdokoliv
  const V: number[] = [];
  for (const riz of [0, 100]) {
    const { G, a } = trasa(100000);
    a.t = 'kamaz';
    a.up = ['kulomet'];
    O.zapisCeny('moskva');
    const q = osoba(G, 1);
    (q.dov ||= {}).riz = riz;
    G.c.crew = [q];
    V.push(T.odhad(G, a, 'vorkuta', 'moskva', '', 'leky', 3, { zdo: true } as any, q).den);
  }
  over(V[1] >= V[0] - 0.01, 'lepší řidič zhoršil odhad: ' + V);
}
{
  // dvě auta stojí, dvě mzdy ve výkazu; oprava se hlásí zvlášť
  const { G, a } = trasa(10000),
    b = auto('uaz', 'dva');
  S.auta!.push(b);
  for (const q of [a, b]) T.zalozTrasu(G, q, 'vorkuta', 'inta', 'kov', '', 0, { sklad: true, tdo: true } as any);
  a.st = 10;
  for (let d = 0; d < 4; d++) {
    const r = S.rub,
      N = den(G),
      servis = +(N.join(' ').match(/Stálo to ([\d\s ]+) ₽/)?.[1] || '0').replace(/\D/g, ''),
      hl = +(
        N.find(x => x.startsWith('Trasy: '))
          ?.replace(/[^\d,]/g, '')
          .replace(',', '.') || 0
      );
    over(Math.abs(r - S.rub - servis - hl) < 1, `den ${d}: odešlo ${r - S.rub}, oprava ${servis}, výkaz ${hl}`);
  }
}

// ═════════ z ruky do ruky: zamčené nedá v žádné příhodě, i když se tlačítko jmenuje jakkoliv ═════════
{
  // tohle si hráč spotřebuje sám: na opravu, na oheň, na past. Co skončí u někoho jiného, i u zvířete, patří k předání
  const PRO_SEBE = new Set(
    (
      'c_pneu/Vyměnit c_porod/Zatopit jí c_nafta/Zapálit pod ním oheň c_obrazy/Zakrýt je r_jakut1/Rozdělat oheň ' +
      'r_pobalti2/Zapálit svou r_kavkaz2/Opravit lano d_mrkev/Zalít ji d_led/Rozmrazit h_trubka/Vyměnit ji ' +
      'h_trubka/Zalepit h_krysy/Nastražit past p_oslava/Upéct dort p_oltar/Zapálit svíčku ' +
      'm_konec/Slavit y_pasy/Zatopit pod nimi y_kabel/Vyměnit y_kbelik/Nastražit past k_zizen/Zapálit pod ním oheň a_led/Umýt křídla vodkou ' +
      'y_strecha/Podepřít ho h_kapani/Zatlouct škvíry k_pobalti/Zapálit svíčku'
    )
      .split(/ (?=[a-z]+_?[a-z0-9]*\/)/)
      .map(x => x.trim())
  );
  const { G } = nova('vorkuta');
  let rukou = 0;
  for (const s of SIT)
    for (const v of s.o as any[]) {
      if (!v.da) continue;
      const kde = s.kde[0] as any;
      const zkus = (zamek: boolean, vic = false) => {
        S.inv = v.da.map(([i, n]: [string, number]) => kusy(i, n + (vic ? 3 : 0)));
        S.store = [];
        S.zamky = zamek ? v.da.map((q: any) => q[0]) : [];
        if (zamek) for (const s of S.inv) s.zam = 1;
        const bez = { cs: v.cs, ic: v.ic, p: v.p, da: v.da, dar: v.dar, ok: v.ok } as any;
        return smi(bez, G, kde).ok;
      };
      over(zkus(false), `${s.id} ${v.cs}: ani odemčené nejde dát`);
      const sebe = PRO_SEBE.has(s.id + '/' + v.cs);
      over(
        zkus(true) === sebe && zkus(true, true) === sebe,
        `${s.id} „${v.cs}“: zamčené ${zkus(true) ? 'se dá' : 'se nedá'}. Je to pro sebe, nebo pro někoho?`
      );
      if (!sebe) rukou++;
    }
  over(rukou > 25, 'předání jen ' + rukou);
  S.zamky = [];
}

// ═════════ podíl ze skladu je vidět předem a vezme se přesně ten ═════════
for (const [volne, zamcene, jde, vezme] of [
  [0, 0, false, 0],
  [4, 0, false, 0],
  [0, 900, false, 0],
  [5, 0, true, 5],
  [20, 700, true, 5],
  [1000, 0, true, 150]
] as const) {
  const { G } = nova('vorkuta');
  S.store = [kusy('chleb', volne), kusy('tusonka', zamcene)].filter(s => s.n);
  S.zamky = ['tusonka'];
  const v = SIT.flatMap(s => s.o as any[]).find(o => o.jidD)!;
  const m = smi(v, G, 'dvur');
  over(m.ok === jde, `podíl z ${volne} volných a ${zamcene} zamčených: ${m.ok} ${m.proc}`);
  if (!jde) continue;
  over(m.n === vezme && dilJidla(v) === vezme, `na tlačítku ${m.n}, čekáno ${vezme}`);
  zaplat(v, 'dvur', G);
  over(
    pocet(S.store, 'chleb') === volne - vezme && pocet(S.store, 'tusonka') === zamcene,
    `podíl vzal ${volne - pocet(S.store, 'chleb')} a zamčených ${zamcene - pocet(S.store, 'tusonka')}`
  );
}

// ═════════ sázka bez krytí: kdo nemá na prohru, ten nehraje; co v kapse není, to se nehlásí ═════════
{
  const { G } = nova('vorkuta');
  let sazek = 0;
  for (const s of SIT)
    for (const v of s.o as any[]) {
      if (!v.no || !(v.no.rub < 0) || v.ic !== 'dice') continue;
      sazek++;
      for (const [rub, ok] of [
        [0, false],
        [-v.no.rub - 1, false],
        [-v.no.rub, true]
      ] as const) {
        S.rub = rub;
        over(smi({ ...v, rys: undefined } as any, G, s.kde[0] as any).ok === ok, `${s.id} ${v.cs}: s ${rub} ₽ ${ok ? 'nejde' : 'jde'} hrát`);
      }
    }
  over(sazek > 1, 'sázek jen ' + sazek);
  for (const rub of [0, 7, 50]) {
    S.rub = rub;
    const r = ucin(G, { t: 'x', rub: -20 } as any, {} as any, 'ulice') as any,
      rekl = JSON.stringify(r);
    over(
      S.rub === Math.max(0, rub - 20) && (rub >= 20 ? rekl.includes('−20 ₽') : !rekl.includes('−20 ₽')),
      `pokuta 20 z ${rub}: zbylo ${S.rub}, ${rekl}`
    );
  }
}

// ═════════ u brány města: nabídka zmizí, až když si hráč vybere, a stvrzenka je jen za peníze ═════════
{
  const { G } = nova('vorkuta');
  const sem = (id: string, d: number) => {
    S.t = 1440 * d + 600;
    S.city = id;
    S.cities[id] ||= zapomen.nove(id, 5, 1, MESTO[id]) as any;
    G.c = S.cities[id];
  };
  let nabidek = 0;
  for (const [id, d] of [
    ['tbilisi', 4],
    ['vladivostok', 3],
    ['vladivostok', 8],
    ['vladivostok', 12],
    ['nachodka', 5]
  ] as [string, number][]) {
    sem(id, d);
    const a = prijezd(G, null, true) as any;
    if (!a) continue;
    nabidek++;
    const b = prijezd(G, null, false) as any;
    over(b?.s.id === a.s.id, `${id}: nabídka ${a.s.id} zmizela, i když si nikdo nevybral`);
    b?.probehla?.();
    over((prijezd(G, null, false) as any)?.s.id !== a.s.id, `${id}: ${a.s.id} přijde podruhé i po volbě`);
  }
  over(nabidek > 2, 'uvítání jen ' + nabidek);
  // zamčené víno nezakryje volný čaj
  for (const [inv, zam, ok] of [
    [['caj'], ['vino'], true],
    [['vino', 'caj'], ['vino'], true],
    [['vino'], ['vino'], false]
  ] as [string[], string[], boolean][]) {
    sem('tbilisi', 4);
    S.cities.tbilisi.met = {};
    S.inv = inv.map(i => mk(i, 1));
    S.zamky = zam;
    const v = (prijezd(G, null, true) as any)?.s.o.find((o: any) => o.da);
    over(v && smi(v, G, 'cesta').ok === ok, `dar z ${inv} se zámkem na ${zam}: ${v && smi(v, G, 'cesta').proc}`);
  }
  S.zamky = [];
  for (const rub of [0, 5, 15, 19, 20, 21, 100])
    for (const vyhra of [false, true]) {
      sem('rostov-na-donu', 2);
      delete S.stats.myto;
      // z minulého pokusu tu mohlo zůstat nedokončené smlouvání
      delete G.c.draz;
      delete G.c.uv;
      S.rub = rub;
      const dalsi: any[] = [];
      G.spust = (v: any) => dalsi.push(v);
      const m = prijezd(G, null, true) as any,
        v = m?.s.o.find((o: any) => o.cs === 'Smlouvat');
      if (!v) {
        over(false, 'v Rostově není závora');
        break;
      }
      const f = vyhra ? v.ok : v.no,
        cena = +(f.t.match(/(\d+) ₽/)?.[1] || 0);
      ucin(G, f, m.k, 'cesta');
      const stvrzenka = (S.stats.myto || 0) > dayN();
      over(
        vyhra ? stvrzenka && S.rub === rub : stvrzenka === rub >= cena && S.rub === (rub >= cena ? rub - cena : rub),
        `závora, ${rub} ₽, výhra ${vyhra}: zbylo ${S.rub}, stvrzenka ${stvrzenka}`
      );
      if (!vyhra && rub < cena) {
        const w = dalsi[0]?.s;
        over(w && !w.o.some((o: any) => o.cs === 'Smlouvat') && w.o[0].rub === cena, 'po prohraném smlouvání závora nic nenabídne');
      }
      G.spust = bez;
    }
}

// ═════════ dluh zaplacený na trhu a do ruky vymahačům je tentýž dluh ═════════
for (const kdo of ['koop', 'vor', 'lichvar', 'trh'])
  for (const stari of [1, 20])
    for (const pok of [undefined, 1]) {
      const V: string[] = [];
      for (const jak of ['trh', 'vymahaci']) {
        const { G } = nova('vorkuta');
        const d = { kdo, kolik: 331, do: dayN() - 1, ur: dayN(), mesto: 'vorkuta', den: dayN() - stari, ...(pok ? { pok } : {}) } as any;
        S.dluhy = [d];
        S.rub = 1000;
        S.pov = {};
        if (jak === 'trh') O.splat(d);
        else {
          let v: any;
          G.spust = (q: any) => (v = q);
          for (let i = 0; i < 200 && !v; i++) denDluhu(G, []);
          const o = v.s.o[0];
          zaplat(o, 'ulice', G, v.k);
          ucin(G, o.ok, v.k, 'ulice');
        }
        V.push(text([S.rub, S.dluhy, S.pov]));
      }
      over(V[0] === V[1], `dluh ${kdo}, starý ${stari} dní${pok ? ', pokuta' : ''}: trh ${V[0]}, vymahači ${V[1]}`);
    }

// ═════════ přijatá zakázka: kam se veze, to je na mapě; zápisník počítá jen to, co jde odevzdat ═════════
{
  let nove = 0;
  for (const id of ['penza', 'vorkuta', 'saratov']) {
    const { G } = nova(id);
    G.ui.toast = bez;
    for (let d = 2; d < 30; d++) {
      S.t = 1440 * d + 600;
      S.zak = [];
      S.inv = [];
      delete G.c.zakD;
      G.c.zak = [];
      const z = O.nabidky().find(q => !zna(q.kam));
      if (!z) continue;
      nove++;
      S.zna = [];
      over(!O.vezmiZak(G, z, 'batoh' as any) ? zna(z.kam) : true, `zakázka do ${z.kam}: na mapě není`);
    }
    S.store = [kusy('caj', 15)];
    G.isHome = () => true;
    S.zamky = ['caj'];
    over(
      O.naZak('caj') === 0 && O.zamcZak('caj') === (O.poRuce('caj') ? 15 : 0),
      `zamčený čaj: k odevzdání ${O.naZak('caj')}, zamčeno ${O.zamcZak('caj')}`
    );
    S.zamky = [];
    over(O.zamcZak('caj') === 0, 'odemčený čaj se hlásí jako zamčený');
  }
  over(nove > 0, 'žádná zakázka do neznámého města');
}

// ═════════ kdo umřel, ten není: ani na ulici, ani v partě ═════════
{
  let umrelo = 0;
  for (let i = 0; i < 260 && umrelo < 6; i++) {
    const { G } = nova('vorkuta', 9000 + i);
    const c = Object.assign(novyClovek('vorkuta/s1', rng(i + 1), 'sever'), {
      ...{ vek: 78, vz: 95, mesto: 'vorkuta', nem: dayN() - 9, taj: undefined, prani: 'lek', pn: 'obvaz', os: ['nemoc', dayN() - 9] }
    }) as any;
    S.lide[c.id] = c;
    // kdo je hráči na očích, tomu se nic nestane; tenhle je za rohem
    const u: any = { npc: zClovek('s1', c, 1), st: 'idle', side: 'npc', vis: false, x: 1, z: 0, dispose: bez };
    G.units = [u];
    G.street = [u];
    for (let d = 0; d < 6 && !c.mrtvy; d++) ((S.t += 1440), denLidi(G, []));
    if (!c.mrtvy) continue;
    umrelo++;
    over(!G.units.includes(u) && !G.street.includes(u), 'mrtvý zůstal stát na ulici');
    over(!moznosti(G, u).length, 's mrtvým jde mluvit');
    over(!G.recruit(u.npc) && !S.parta.some(q => q.id === c.id), 'mrtvý se dal naverbovat');
    over(c.mrtvy, 'mrtvý ožil');
  }
  over(umrelo > 2, 'nikdo neumřel, není co zkoušet: ' + umrelo);
}

// ═════════ dvojice zůstane dvojicí v jakémkoli pořadí; rozchod je rozchod ═════════
for (const poradi of [
  [0, 1],
  [1, 0]
])
  for (const cizi of [false, true]) {
    const { G } = nova('vorkuta');
    const L = [1, 2, 3].map(
      n => Object.assign(novyClovek('vorkuta/s' + n, rng(n), 'sever'), { mesto: 'vorkuta', vz: 80, f: n === 1, prani: undefined }) as any
    );
    for (const c of L) S.lide[c.id] = c;
    L[0].rod = ['par:' + L[1].id];
    L[1].rod = ['par:' + L[0].id];
    if (cizi) S.parta.push(G.novyCrew(L[2]));
    S.umi = ['velDruhy', 'velParta'];
    const Q = poradi.map(i => G.novyCrew(L[i]));
    S.parta.push(Q[0]);
    V.sparuj();
    over(!V.protejsek(Q[0]), 'dvojice dřív, než přišli oba');
    G.c.crew.push(Q[1]);
    V.sparuj();
    over(V.protejsek(Q[0])?.id === Q[1].id && V.protejsek(Q[1])?.id === Q[0].id, `pořadí ${poradi}: nejsou spolu`);
    const od = text(S.vzt);
    V.sparuj();
    over(od === text(S.vzt), 'druhé srovnání dvojici změnilo');
  }

// ═════════ doktor uzdraví stejně, ať je v seznamu první, nebo poslední ═════════
{
  const V: string[] = [];
  for (const prvni of [true, false]) {
    const { G } = nova('vorkuta');
    const [a, b, q] = [1, 2, 3].map(n => osoba(G, n, { rysy: [], vyp: undefined }));
    Object.assign(a, { job: 'leci' });
    (a.dov ||= {}).lec = 35;
    Object.assign(b, { job: 'prodava', zran: S.t + 200 });
    (b.dov ||= {}).obc = 35;
    Object.assign(q, { job: 'vari', zran: S.t + 5000 });
    G.c.crew = prvni ? [a, b, q] : [q, b, a];
    S.store = [kusy('chleb', 30), kusy('voda', 30)];
    Object.assign(R, rng(5));
    denDoma(G, [], bez, true);
    V.push(text([b.zran - S.t, q.zran - S.t, b.dov!.obc, b.xp || 0]));
  }
  over(V[0] === V[1], 'pořadí v seznamu mění léčení: ' + V.join(' × '));
}

// ═════════ manželé doma mají blíž k domovu, ať je hráč doma, nebo na cestě ═════════
{
  const V: number[] = [];
  for (const cesta of [false, true]) {
    const { G } = nova('vorkuta');
    const [a, b] = [1, 2].map(n => osoba(G, n, { rysy: [], job: 'hlida', mood: 0, ver: 50 }));
    G.c.crew = [a, b];
    S.vzt = { [[a.id, b.id].sort().join('|')]: { v: 80, t: 'man', od: 1 } } as any;
    S.store = [kusy('chleb', 90), kusy('voda', 90), kusy('uhli', 60)];
    for (const h of Object.values(G.c.houses) as any[]) h.druh = 'dum';
    const d0 = dayN();
    if (cesta) {
      G.c.sklad = S.store;
      S.city = 'inta';
      S.cities.inta = zapomen.nove('inta', 7, 1, MESTO.inta) as any;
      G.c = S.cities.inta;
      S.store = [];
      S.t += 1440 * 5;
      dnyPryc(G, d0);
    } else for (let i = 0; i < 5; i++) ((S.t += 1440), V.length || V_den(G));
    V.push(a.ver!);
  }
  over(Math.abs(V[0] - V[1]) < 1.01 && V[1] > 52, `věrnost manželů za pět dní: doma ${V[0]}, na cestě ${V[1]}`);
}
function V_den(G: any) {
  denDoma(G, [], bez);
  V.denVztahu(G);
}

// ═════════ hlídka: papíry, které zůstanou, jdou napřed, a zamčené se neukážou ═════════
{
  nova('vorkuta');
  for (const [inv, zam, co] of [
    [['noviny', 'propustka'], [], 'propustka'],
    [['kniha', 'razitko', 'propustka'], [], 'razitko'],
    [['noviny', 'kniha'], ['noviny'], 'kniha'],
    [['noviny'], ['noviny'], ''],
    [['propustka', 'noviny'], ['propustka'], 'propustka'],
    [[], [], '']
  ] as [string[], string[], string][]) {
    S.inv = inv.map(i => mk(i, 1));
    S.zamky = zam;
    over(papirKUkazani() === co, `z ${inv} (zamčené ${zam}) se ukáže „${papirKUkazani()}“, ne „${co}“`);
  }
  S.zamky = [];
}
void [cestuj, D.cenaOpravy, volno, has, zRuky, nacti, presun, ITEMS, tik];

console.log(zle ? `${zle} vad z ${n}` : `v pořádku: ${n} situací, 0 vad`);
process.exit(zle ? 1 : 0);

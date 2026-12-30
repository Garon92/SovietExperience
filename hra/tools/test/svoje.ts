// Každý má svoje: volající svoji starost, pytel svoji značku, město svoji vyhlášku, vdova svůj život a krám svoji knihu.
// Každé pravidlo i s druhou stranou: čeho se nová věc týká, to se změní, a čeho se netýká, to zůstane.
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

const volno = (Y: any, k: string): [number, number] | undefined => {
  for (let z = 2; z < Y.E.h - 3; z++) for (let x = 2; x < Y.E.w - 3; x++) if (!Y.why(k, x, z, 0)) return [x, z];
};
const osoba = (G: any, n: number, x: any = {}) => Object.assign(G.novyCrew(novyClovek('vorkuta/c' + n, rng(n), 'sever')), x),
  dvojice = (a: any, b: any) => [a.id, b.id].sort().join('|'),
  bydlet = (G: any) => {
    Object.assign(Object.values(G.c.houses)[0] as any, { top: 1, el: 1 });
    prepocti(G);
  };

// ═════════ rádio: kdo volal, ten má svoji starost ═════════
const POTIZE = Object.keys(PROBL).filter(p => vel(`m:potiz:77:inta:${p}`));
over(POTIZE.length > 1, 'volání o potížích');
for (const p of POTIZE)
  for (const jina of ['', p, ...POTIZE.filter(x => x !== p).slice(0, 2)])
    for (const kdy of ['prijezd', 'nacteni']) {
      const { G } = nova('vorkuta', 171998);
      presun(G, 'inta');
      hl().L = [];
      S.moc.prob = jina ? [{ id: jina, m: 'inta', do: dayN() + 3, k: 1 } as any] : [];
      const h = pridejHlas(0, `m:potiz:77:inta:${p}`)!;
      if (kdy === 'prijezd') prijelH();
      else srovnejHlasy();
      const q = potizHlasu(h.id),
        L = Moc.problemyM('inta');
      over(q && q.id === p, `${p}/${jina || '-'} ${kdy}: volající má starost ${q?.id}`);
      over(L.length === (jina && jina !== p ? 2 : 1), `${p}/${jina || '-'}: v okně je starostí ${L.length}`);
      prijelH();
      srovnejHlasy();
      over(Moc.problemyM('inta').length === L.length, `${p}/${jina || '-'}: opakovaný příjezd starost zdvojil`);
      for (let d = 0; d < 6; d++) Moc.denMoci(posun(G, 1), []);
      over(S.moc.prob.filter(x => x.m === 'inta' && !x.jak).length <= L.length, `${p}: město si k volání přidalo další starost`);
      if (!q || S.moc.prob.indexOf(q) < 0) continue;
      const v = volbyMoci(G, vel(h.id)!);
      over(v.length > 0, `${p}: volajícímu není co říct`);
      const cizi = S.moc.prob.find(x => x.m === 'inta' && x !== q && !x.jak);
      G.pridejVec = bez;
      const zaplat1 = (x: any) => {
        const r = Moc.reseni(x)!;
        S.rub = 1e5;
        S.inv = (r.obchod.zbo || []).flatMap(([i, k]: [string, number]) => (ITEMS[i].slot ? Array.from({ length: k }, () => mk(i)) : [kusy(i, k)]));
        return Moc.zaplatProblem(G, x);
      };
      if (cizi) {
        over(zaplat1(cizi), `${cizi.id}: nejde zaplatit`);
        over(hl().L.includes(h), `${p}: vyřešením ${cizi.id} zmizelo volání`);
      }
      over(zaplat1(q), `${p}: nejde zaplatit ${text(Moc.reseni(q).obchod)} ${text(S.inv)}`);
      over(!hl().L.includes(h), `${p}: po vyřešení pořád volá`);
    }

// ═════════ nájezd: petlice a tma platí stejně doma i na dálku ═════════
for (const kde of ['auto', 'venku'])
  for (const umi of [false, true]) {
    const { G } = nova('vorkuta', 171998);
    presun(G, 'inta');
    presun(G, 'vorkuta');
    S.store = [kusy('chleb', 40)];
    G.c.yard && (G.c.yard.wave = 4);
    if (umi) S.umi.push('zamZavora' as any);
    S.vyz = ['vrt'] as any;
    for (let i = 0; i < 5; i++) {
      const p = volno(G.yard, 'sklad');
      if (p) G.yard.put('sklad', p[0], p[1], 0);
    }
    if (G.c.yard) G.c.yard.wave = 4;
    Pani.pamet('sever').n = 3;
    Pani.nastavTah(G.c, 'tisi');
    const c = G.c,
      N: string[] = [];
    if (kde === 'venku') presun(G, 'inta');
    const d = dvorekZdalky(c),
      L = kde === 'venku' ? c.sklad! : S.store;
    d.sklad = L;
    Pani.bezHrace(d, 'sever', 'tisi', 5, false).forEach(x => N.push(x));
    over(N.some(x => /[Zz]ávor/.test(x)) === umi, `petlice ${kde}/${umi}: ${text(N)}`);
    if (kde === 'auto') over((has(L, 'chleb') === 40) === umi, `petlice ${kde}/${umi}: chleba ${has(L, 'chleb')}`);
  }
for (const hrac of ['vorkuta', 'inta'])
  for (const tma of ['', 'vorkuta', 'inta'])
    for (const intaSviti of [false, true]) {
      const { G } = nova('vorkuta', 171998);
      presun(G, 'inta');
      S.svit = { vorkuta: 1, ...(intaSviti ? { inta: 2 } : {}) } as any;
      if (tma) S.cities[tma].vyhl = 'tma';
      presun(G, hrac);
      const mk1 = tma === 'vorkuta' ? 0.15 : 1,
        t = `tma ${tma || '-'}, hráč ${hrac}, Inta ${intaSviti ? 'svítí' : 'tmavá'}`;
      S.city = 'vorkuta';
      const v = Vliv.najezdV(),
        s = Vliv.najezdSila();
      S.city = hrac;
      over(Vliv.najezdV('vorkuta') === v && Vliv.najezdSila('vorkuta') === s, `${t}: o nájezdu rozhoduje, kde je hráč`);
      over(mk1 === 1 ? v >= 0.9 : v < 0.3, `${t}: nájezd chodí ${v}`);
    }

// ═════════ koho mají vorové rádi, tomu ochranu nenabízejí ═════════
for (const p of [0, 44, 95]) {
  const { G } = nova('vorkuta', 171998);
  bydlet(G);
  G.c.lidi = 12;
  S.pov['f:vor'] = p;
  S.t = 8 * 1440 + 13 * 60;
  let nabidl = false;
  for (let i = 0; i < 400 && !nabidl; i++) nabidl = vyber(G, 'mesto')?.s.id === 'm_vor';
  over(nabidl === prizen('vor') < 2, `ochrana při přízni ${p} (stupeň ${prizen('vor')}): ${nabidl}`);
}

// ═════════ vyhláška platí pro celé město i pro jeho čtvrti ═════════
for (const domov of [0, 1])
  for (const vyhl of ['', 'slavnost', 'brigada']) {
    const { G } = nova('leningrad', 171998),
      K1 = casti('leningrad'),
      m = MESTO.leningrad;
    over(K1.length > 1, 'Leningrad má čtvrti');
    const Q = K1.slice(0, 2).map((id, j) => {
      const q = Game.fresh(id, 171998 + j, 1, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: j } as any),
        E = postav(q, true);
      S.cities[id] = q;
      q.base = E.home!;
      q.own = [[q.base.b, q.base.sec, q.base.floor, q.base.flat].join('/')];
      q.houses = { [q.base.b + '/' + q.base.sec]: { mine: true, klid: 90, el: 1, top: 1 } } as any;
      prepocti({ c: q, city: E, occZaklad: G.occZaklad } as any);
      q.crew = [{ id: 'p' + j, name: 'P', job: 'volno', mood: 1, rysy: [], lvl: 2, dov: {} } as any];
      return q;
    });
    over(
      Q.every(q => mista(q) > 3),
      'v obou čtvrtích je místo'
    );
    S.dom = S.city = K1[domov];
    G.load();
    S.svit = { leningrad: 1 } as any;
    if (vyhl) Moc.vyhlas(G, S.city, vyhl as any);
    const lidi = Q.map(q => q.lidi || 0),
      nalada = Q.map(q => q.crew[0].mood);
    Moc.denMoci(G, []);
    over(
      Q.every((q, i) => q.crew[0].mood < nalada[i] === (vyhl === 'brigada')),
      `${vyhl}: nálada ${Q.map(q => q.crew[0].mood)}`
    );
    over((Q[domov].lidi || 0) > lidi[domov] === (vyhl === 'slavnost'), `${vyhl || 'nic'} z ${K1[domov]}: přišlo ${Q.map(q => q.lidi || 0)}`);
  }

// ═════════ pán kraje: značka ukazuje patro, na kterém opravdu sedí ═════════
let panu = 0;
for (const { id: kraj } of KRAJE_SVAZU) {
  const id = HLAVNI[kraj];
  if (!id) continue;
  const { G } = nova('vorkuta', 171998),
    m = MESTO[id];
  if (id !== 'vorkuta') S.cities[id] = Game.fresh(id, 171998, 1, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: 0 } as any);
  S.city = id;
  G.load();
  if (!G.c.sef) continue;
  panu++;
  const [b, s] = G.c.sef.split('/').map(Number),
    f = +kdeSidli(G)!.split('/')[2];
  over(f === cilPatro(G.city.blds[b], s) && skupiny(G.c, G.city.blds[b], s, f).some((q: any) => q.kdo === 'sef_' + kraj), `${id}: pán na patře ${f}`);
  // stará značka v přízemí i nová vedou na totéž místo, a jen na jedno
  for (const k of [G.c.sef + '/0/1', kdeSidli(G)!]) {
    G.c.tips = [{ key: k, ic: 'crown' }];
    const T = cile(G).filter(t => t.t === 'sef');
    over(T.length === 1 && T[0].k === kdeSidli(G), `${id}: značka ${k} vede na ${T.map(t => t.k)}`);
  }
}

over(panu > 10, `zkoušených pánů ${panu}`);

// ═════════ manželé: kdo je na cestě, o toho nikdo nepřijde ═════════
{
  const ODCHOD = SITUACE.filter(s => s.o.some(o => o.ok.odejde || o.no?.odejde)).map(s => s.id);
  over(ODCHOD.length > 0, 'příhody s odchodem');
  for (const kde of ['doma', 'vyprava', 'zajeti']) {
    let potkal = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const { G } = nova('vorkuta', 171990 + seed),
        a = osoba(G, 1, { f: false, rysy: ['lhar', 'lakomy'] }),
        b = osoba(G, 2, { f: true });
      S.vzt = { [dvojice(a, b)]: { t: 'man', od: 1, v: 97 } } as any;
      G.c.crew = [a, b];
      S.umi = ['velVyprava'] as any;
      S.store = [kusy('chleb', 9), kusy('cukr', 9)];
      if (kde === 'vyprava') over(!vysli(G, 'pruzkum', [b]), 'výprava vyrazila');
      if (kde === 'zajeti') Pani.vzalCloveka('sever', b);
      for (let i = 0; i < 300; i++) {
        const v = vyber(G, 'parta');
        if (v && ODCHOD.includes(v.s.id) && v.k.q === a) potkal++;
      }
      const L = V.odejde(a);
      if (kde === 'doma') over(L.length === 2 && !G.c.crew.length, `z domova odešli ${L.length}`);
      else over(L.length === 1 && (kde === 'zajeti' || (S.vypravy || []).length === 1), `${kde}: odešli ${L.length}, výprav ${S.vypravy?.length}`);
    }
    over(potkal > 0 === (kde === 'doma'), `příhoda s odchodem, partner ${kde}: ${potkal}×`);
  }
}

// ═════════ štafeta: výstroj i rádio přejdou na toho, kdo přišel ═════════
const NASTUPCE = () =>
  ({
    name: 'N',
    cls: 'hornik',
    zena: false,
    rod: 'sever',
    str: [],
    a: { ...POV.hornik.a },
    tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' }
  }) as any;
const predat = () => {
  predej(NASTUPCE(), S);
  setS(srovnej(JSON.parse(JSON.stringify(S))));
  srovnejLidi();
  srovnejHlasy();
};
for (const stary of [false, true]) {
  nova('vorkuta', 171995);
  const EQ: Record<string, string> = {
    hlava: 'helma',
    zbran: 'pacidlo',
    zbran2: 'pistole',
    oblicej: 'gp5',
    nohy: 'bagancata',
    zada: 'batoh',
    svetlo: 'baterka'
  };
  S.eq = Object.fromEntries(Object.entries(EQ).map(([k, i]) => [k, mk(i)])) as any;
  predat();
  const q: any = S.cities[S.dom].crew.at(-1);
  if (stary) {
    // tak to zapsala starší verze
    for (const [k, i] of Object.entries(EQ)) q.eq[k] = mk(i);
    S.store = [];
    srovnejLidi();
    srovnejLidi();
  }
  over(
    Object.keys(q.eq).every(k => NOSI_PARTA.includes(k)),
    `náčelník má na sobě ${Object.keys(q.eq)}`
  );
  for (const [k, i] of Object.entries(EQ)) {
    const n1 = has(S.store, i) + +(q.eq[k]?.i === i);
    over(n1 === 1, `${i} po štafetě ${stary ? 've starém zápisu' : ''}: ${n1}`);
  }
}
for (const mesto of ['vorkuta', 'inta']) {
  const { G } = nova('vorkuta', 171995);
  S.t = 1440 * 12 + 900;
  presun(G, 'inta');
  if (mesto === 'vorkuta') presun(G, 'vorkuta');
  hl().L = [];
  delete S.hl!.po;
  const v = pridejHlas(0, `m:vymena:800:${mesto}:0`)!,
    w = pridejHlas(1, 'm:horecka:300:vorkuta:0')!;
  v.st = w.st = 2;
  uzavri(G, v.id, 1);
  const pred = S.hl!.po;
  predat();
  if (mesto === 'inta') {
    over(!S.hl!.po, 'po štafetě drží rádio starou schůzku z jiného města');
    over(hlasTady()?.v.id === w.id, `volající doma není k zastižení: ${hlasTady()?.v.id}`);
  } else over(text(S.hl!.po) === text(pred), 'štafeta ve stejném městě schůzku zrušila');
}
{
  // vlak, který jezdí podle řádu: po předání nestojí tam, kde na něj čekal ten předchozí
  const { G } = nova('vorkuta', 171995),
    v = vel('sever5')!;
  for (let d = 0; d < 40; d++) {
    S.t = 1440 * d + 900;
    const [x, y] = rad(v, 2);
    if (x.m === 'inta' && y.m === 'vorkuta' && x.do! - S.t < 1440) break;
  }
  objev('inta');
  presun(G, 'inta');
  const h = pridejHlas(0, v.id)!;
  h.st = 1;
  prijelH();
  predat();
  S.t += 1440;
  const q = S.hl!.L.find(x => x.id === v.id);
  if (q) over(cilH(q) === rad(v, 1)[0].m, `vlak je v ${rad(v, 1)[0].m}, značka v ${cilH(q)}`);
  void odjelH;
}

// ═════════ páry: jeden s jedním a jen s živým ═════════
{
  const par = (G: any, t = 'par') => {
    const a = osoba(G, 1, { f: true, vek: 30 }),
      L: any[] = [];
    for (let i = 2; i < 400 && L.length < 3; i++) {
      const b = osoba(G, i, { f: false, vek: 30 });
      if (V.mohliBy(a, b)) L.push(b);
    }
    over(L.length === 3, 'je z koho vybírat');
    G.c.crew = [a, ...L];
    S.vzt = { [dvojice(a, L[0])]: { t, v: 98, od: 5 } } as any;
    return [a, ...L];
  };
  for (const t of ['par', 'man'])
    for (const [jak, jde] of [
      ['smrt', (G: any, x: any) => ((G.c.crew = G.c.crew.filter((q: any) => q !== x)), poSmrti(x.id))],
      ['odchod', (G: any, x: any) => (G.c.crew = G.c.crew.filter((q: any) => q !== x))]
    ] as [string, any][]) {
      const { G } = nova('vorkuta', 171995),
        [a, b, c1, d1] = par(G, t);
      over(V.protejsek(a) === b && !V.mohliBy(a, c1), `${t}: kdo někoho má, další dvojici netvoří`);
      jde(G, b);
      over(!V.protejsek(a), `${t}, ${jak}: vdova má pořád ${V.protejsek(a)?.id}`);
      over(V.mohliBy(a, c1), `${t}, ${jak}: vdova už nikoho nepotká`);
      S.vzt![dvojice(a, c1)] = { t: 'par', v: 80, od: 9 } as any;
      over(V.protejsek(a) === c1 && V.protejsek(c1) === a, `${t}, ${jak}: nová láska není vzájemná`);
      over(!V.mohliBy(a, d1), `${t}, ${jak}: druhá láska vedle první`);
    }
  // starší zápis se dvěma láskami najednou
  for (const poradi of [0, 1]) {
    const { G } = nova('vorkuta', 171995),
      [a, b, c1] = par(G, 'man'),
      dve = [
        [dvojice(a, b), { t: 'man', v: 60, od: 5 }],
        [dvojice(a, c1), { t: 'par', v: 99, od: 9 }]
      ];
    S.vzt = Object.fromEntries(poradi ? dve.reverse() : dve) as any;
    V.srovnejPary();
    over(V.protejsek(a) === b && !V.protejsek(c1) && Object.keys(S.vzt!).length === 2, 'ze dvou lásek zůstalo manželství');
  }
  // rodina a ti, na které někdo venku čeká
  const { G } = nova('vorkuta', 171995);
  let rodin = 0,
    zadanych = 0;
  for (let i = 1; i < 500; i++) {
    ulozCl(novyClovek('vorkuta/c' + i, rng(i), 'sever'));
    const id0 = 'vorkuta/c' + i,
      a = { id: id0, vek: 30, f: !!S.lide[id0].f } as any;
    for (const r of S.lide[a.id]?.rod || []) {
      const [druh, id] = [r.slice(0, r.indexOf(':')), r.slice(r.indexOf(':') + 1)];
      if (druh === 'rodina') {
        const b = { id, vek: 30, f: !a.f } as any;
        rodin++;
        over(!V.mohliBy(a, b) && !V.mohliBy(b, a), `příbuzní ${a.id} a ${id}`);
      } else if (druh === 'par') {
        const c1 = { id: 'vorkuta/c' + (700 + i), vek: 30, f: !a.f } as any;
        if (S.lide[id] && !S.lide[id].mrtvy) (zadanych++, over(!V.mohliBy(a, c1), `${a.id} má venku ${id}`));
      }
    }
  }
  over(rodin > 3, `příbuzných ${rodin}, zadaných ${zadanych}`);
}

// ═════════ krám: každý kus se vrátí jednou, každá koruna je v knize ═════════
{
  const stanek = () => {
    const { G } = nova('vorkuta', 171995);
    S.rub = 1000;
    S.kram = {
      m: S.city,
      p: [0, 0, 0],
      l: 1,
      jm: 'Z',
      b: 0,
      Z: [],
      c: {},
      d: {},
      t: S.t,
      pov: 65,
      D: [],
      dn: [0, 0, 0, 0],
      den: dayN(),
      ch: {},
      pr: {},
      ob: [],
      dl: []
    } as any;
    const k = S.kram as any;
    let p = 0;
    S.inv = [kusy('chleb', 24)];
    Kr.vystav(S.inv, S.inv[0], 24);
    return {
      G,
      k,
      host: () =>
        ({ G, k, n: { id: 'x' + ++p, name: 'H' + p, por: '', f: false }, p: { cat: 'jidlo', pen: 100, d: 'delnik', och: 3 }, id: 'x' + p }) as any
    };
  };
  const udelej = (k: any, h: any, i: number) => (!P.plati(k, h) || P.neV(k, h.volby[i]) ? null : (h.volby[i].f(), 1));
  const PR = (P as any).PRIBEHY as Record<string, any>,
    st = PR.stiznost;
  for (const volba of [0, 1, 2])
    for (const ks of [1, 2, 3])
      for (const stara of [false, true]) {
        const { k, host } = stanek();
        over(!st.kdy(host()), 'stížnost bez prodeje');
        S.inv = [kusy('varic', ks)];
        Kr.vystav(S.inv, S.inv[0], ks);
        const s = k.Z.find((x: any) => x.i === 'varic');
        Kr.prodano(k, s, ks, Kr.cenaK(k, s) * ks);
        if (stara) delete k.rk;
        let bylo = 0;
        const fronta = [st.f(host()), st.f(host()), st.f(host()), st.f(host())];
        for (const h of fronta) if (h && udelej(k, h, volba)) bylo++;
        over(bylo === ks, `prodáno ${ks}, stížností ${bylo} (volba ${volba}${stara ? ', starší kniha' : ''})`);
        over(!st.kdy(host()), 'po vyřízení všech kusů si pořád někdo stěžuje');
      }
  // peníze: přes pult, na dluh i na objednávku se počítají stejně
  {
    const { G, k, host } = stanek(),
      vKnize = () => [k.dn[0], S.stats.kramRub || 0],
      sedi = (t: string, a: number[], r: number) => {
        const b = vKnize(),
          d = S.rub - r;
        over(
          d > 0 && Math.abs(b[0] - a[0] - d) < 0.01 && Math.abs(b[1] - a[1] - Math.round(d)) < 1.01,
          `${t}: do kapsy ${d}, do knihy ${b[0] - a[0]}, do součtu ${b[1] - a[1]}`
        );
      };
    let a = vKnize(),
      r = S.rub;
    Kr.prodano(k, k.Z[0], 2, 10);
    sedi('přes pult', a, r);
    k.ob = [{ kdo: 'A', i: 'cukr', n: 3, c: 60, do: dayN() + 3 }];
    S.inv = [kusy('cukr', 3)];
    Kr.vystav(S.inv, S.inv[0], 3);
    ((a = vKnize()), (r = S.rub));
    over(Kr.predejObj(G, k.ob[0]) && k.pr.cukr === 3, 'objednávka je v odbytu');
    sedi('objednávka', a, r);
    k.dl = [{ kdo: 'B', c: 40, den: dayN() + 1, ok: true }];
    k.zav = 1;
    S.t += 1440;
    Kr.denKram([]);
    r = S.rub;
    for (let i = 0; i < 4 && k.dl.length; i++) {
      a = vKnize();
      r = S.rub;
      const dn = k.dn;
      S.t += 1440;
      Kr.denKram([]);
      if (!k.dl.length)
        over(S.rub - r === 40 && (S.stats.kramRub || 0) - a[1] === 40, `dluh: ${S.rub - r} ₽, v součtu ${(S.stats.kramRub || 0) - a[1]}`);
      void dn;
    }
    over(!k.dl.length, 'dluh zaplacen');
  }
  // drb: ceny se hráč dozví, až když je řekne
  for (const i of [0, 1]) {
    const { k, host } = stanek();
    S.cenik = {} as any;
    const h = PR.drb.f(host());
    over(!Object.keys(S.cenik).length, 'ceny se zapsaly dřív, než je kdo řekl');
    if (!h.volby[i] || P.neV(k, h.volby[i])) continue;
    h.volby[i].f();
    over(Object.keys(S.cenik).length >= 1 && Object.keys(S.cenik).every(m => znama(m, 'leky')), `drb, volba ${i}: ${Object.keys(S.cenik)}`);
  }
  // fronta: co stačí jednou, to se podruhé nevezme
  for (const typ of ['staly', 'dluh', 'hudba']) {
    const { G, k, host } = stanek();
    if (typ === 'dluh') k.dl = [1, 2, 3].map(i => ({ kdo: 'N' + i, c: 10, den: dayN() + 5, ok: true }));
    const [a, b] = [host(), host()];
    if (!PR[typ].kdy(a)) continue;
    const L = [PR[typ].f(a), PR[typ].f(b)],
      i = typ === 'staly' ? 1 : 0;
    over(udelej(k, L[0], i), `${typ}: první nabídka jde`);
    const pred = text([k.Z, k.dl, k.hud]);
    G.pass(1);
    over(!udelej(k, L[1], i) && text([k.Z, k.dl, k.hud]) === pred, `${typ}: druhý ve frontě to dostal taky`);
  }
  // vánice zavírá krám jen ve svém kraji
  for (const kr of ['', 'ural', 'sever']) {
    const { G, k } = stanek();
    if (kr) S.van = { od: S.t - 30, do: S.t + 1460, kr, dal: S.t + 10, b: [] } as any;
    k.zav = 0;
    G.floor = null;
    over(/vánic/.test(P.jdeObsluhovat() || '') === (kr === 'sever'), `vánice ${kr || 'žádná'}: ${P.jdeObsluhovat()}`);
    delete S.van;
  }
}

// ═════════ doma se slaví a hraje jen s těmi, kdo jsou doma ═════════
for (const [recept, jidlo] of [
  [['repa', 'maso', 'brambory'], true],
  [['ryba', 'cukr'], false]
] as [string[], boolean][]) {
  const { G } = nova('vorkuta', 171995);
  G.isHome = () => true;
  G.mujVchod = () => true;
  G.floor = { b: { id: G.c.base.b }, sec: G.c.base.sec, f: 0, room: () => ({ flat: 1 }), lvl: { id: 'x' } };
  G.c.crew = ['doma', 'zajatec', 'pruzkumnik'].map(id => ({ id, name: id, por: '', job: 'hlida', lvl: 1, f: false, mood: 0, ver: 40 }));
  S.umi.push('varHostina' as any, 'velVyprava' as any);
  G.c.stations = { kamna: 3 };
  S.store = [kusy('chleb', 2)];
  Pani.vzalCloveka('sever', G.c.crew[1]);
  over(!vysli(G, 'pruzkum', [G.c.crew[2]]), 'výprava vyrazila');
  S.inv = [...recept.map(i => kusy(i, 1)), kusy('varic', 1), kusy('kytara', 1), kusy('voda', 3)];
  const n0 = () => G.c.crew.map((q: any) => q.mood);
  uvar(G, recept);
  const po = n0();
  over(po[0] > 0 === jidlo && !po[1] && !po[2], `${recept}: nálada ${po}`);
  pouzijVec(
    G,
    S.inv.find(s => s.i === 'kytara')!
  );
  const h = n0();
  over(h[0] > po[0] && !h[1] && !h[2], `kytara: nálada ${h}`);
}
// Siréna se nevyčerpá tam, kde se už hrálo, a v jiném městě hraje znovu
for (const kde of ['poprvé', 'po kytaře', 'jinde']) {
  const { G } = nova('vorkuta', 171995),
    dum = () => {
      G.floor = { b: { id: 3 }, sec: 0, f: 0, room: () => ({ flat: 1 }), lvl: { id: 'x' } };
      G.c.houses['3/0'] = { klid: 40, rules: ['pozdrav'] };
    };
  G.mujVchod = () => false;
  G.warn = bez;
  G.rad = () => 0;
  dum();
  const sir = jmenovana('sirena'),
    kyt = kusy('kytara', 1);
  S.inv = [sir, kyt];
  if (kde !== 'poprvé') pouzijVec(G, kyt);
  if (kde === 'jinde') {
    presun(G, 'inta');
    S.t += 200;
    dum();
  }
  G.units = [{ side: 'zly', id: 'zly1', st: 'klid', foe: { id: 'maroder' }, path: [] }];
  const ok = pouzijVec(G, sir);
  over(!!ok === (kde !== 'po kytaře') && !!dnes('sirena') === !!ok && !!G.c.spi?.zly1 === !!ok, `Siréna ${kde}: ${ok}, vyčerpaná ${dnes('sirena')}`);
}

// ═════════ nástěnka: odměna, zámky, přespolní, dopisy ═════════
for (let h = 5; h < 420; h += 7)
  for (const krome of ['cigarety', 'caj', 'tusonka', 'chleb', '']) {
    const L = odmena(h, krome, 0);
    over(L.length > 0 && L.every(s => s.i !== krome && s.n > 0), `práce za ${h} s ${krome}: ${text(L)}`);
    if (ITEMS[krome]?.cat === 'jidlo')
      over(
        L.every(s => ITEMS[s.i].cat !== 'jidlo'),
        `jídlo za jídlo: ${text(L)}`
      );
  }
for (const zam of [false, true]) {
  const { G } = nova('vorkuta', 171995),
    j: any = { id: 'j1', k: 'sezen', i: 'drevo', n: 6, h: 0, r: [], od: 'A', hod: 20, rub: 10 };
  G.c.board = [j];
  S.store = [kusy('drevo', 6)];
  if (zam) S.zamky = ['drevo'] as any;
  over(G.jobHave(j) === (zam ? 0 : 6), `zamčené ${zam}: nástěnka vidí ${G.jobHave(j)}`);
  G.jobDone(j);
  over(has(S.store, 'drevo') === (zam ? 6 : 0) && G.c.board.includes(j) === zam, `zamčené ${zam}: zbylo ${has(S.store, 'drevo')}`);
  over(zRuky([S.store], 'drevo') === 0, 'k předání nic nezbylo');
}
for (const padlo of [0, 1, 3])
  for (const h of [0, 1]) {
    const { G } = nova('vorkuta', 171995),
      e = G.city.entries[1],
      key = `${e.b}/${e.sec}/0/1`;
    G.c.board = [{ id: 'p', k: 'parta', on: 1, key, n: 4, h: Math.max(h, padlo), do: dayN() + 5, kdo: 'od Leny', r: [] }];
    for (let i = 0; i < padlo; i++) G.c.dead[key + ':p' + i] = 1;
    G.c.houses[`${e.b}/${e.sec}`] = { mine: true, klid: 90 };
    G.srovnejUkoly?.();
    const j = G.c.board.find((x: any) => x.id === 'p');
    if (j) over(kolikPadlo(G.c, j) === padlo, `přespolní po převzetí: padlo ${padlo}, zapsáno ${j.h}`);
  }
{
  const { G } = nova('vorkuta', 171995),
    k = G.volnyByt(),
    [b, s, f, n1] = k.split('/').map(Number);
  G.c.adr = { [k]: 'adr-' + k };
  const q = adresatN(G, k)!;
  over(G.occZaklad(b, s, f, n1) === 'lide' && !bezAdresata(G, k), 'adresát bydlí');
  S.ukoly = [{ id: 'u', k: 'vzkaz', mesto: 'inta', key: k, pro: 'Někdo Jiný', n: 1, h: 0 } as any];
  over(adresatN(G, k)!.name === q.name, 'slib z jiného města přejmenoval adresáta');
  S.ukoly = [];
  G.c.met['adr-' + k] = 1;
  over(G.occZaklad(b, s, f, n1) === 'nic' && bezAdresata(G, k), 'po odchodu adresáta je byt prázdný');
  for (let i = 0; i < 60; i++) over(G.volnyByt() !== k, 'nový úkol do opuštěného bytu');
}

// ═════════ pytle: značka platí přesně tak dlouho jako věci ═════════
for (const cs of ['Tvoje věci', 'Roztrhaný batoh', 'Tvoje boty', 'Schovka ve zdi', 'Lupič'])
  for (const tvar of ['?2', '5,7', '5,7|2'])
    for (const znacka of [false, true]) {
      const { G } = nova('vorkuta', 171995),
        e = G.city.entries[1],
        kde = `${e.b}/${e.sec}/0`,
        [xz, byt] = tvar.split('|'),
        id = ['pytel', kde, xz, cs, ...(byt ? [byt] : [])].join('|');
      G.c.boxes[id] = [kusy('caj', 3)];
      if (znacka) G.c.tips.push({ key: kde + '/2', ic: 'poklad' });
      const T = () => cile(G).filter(t => t.k.startsWith(kde + '/')),
        t = `${cs} ${tvar}${znacka ? ' se značkou' : ''}`;
      over(T().length === +(cs !== 'Lupič'), `${t}: značek ${T().length}`);
      over(pytle(G.c).length === +(cs !== 'Lupič'), `${t}: pytlů ${pytle(G.c).length}`);
      if (cs !== 'Lupič') over(T()[0].k === kde + (tvar === '5,7' && !znacka ? '/0' : '/2'), `${t}: vede na ${T()[0]?.k}`);
      G.searched(kde + '/2');
      over(T().length === +(cs !== 'Lupič'), `${t}: po prohledání jiné skříně zbylo ${T().length}`);
      nacti();
      G.c = S.cities[S.city];
      over(T().length === +(cs !== 'Lupič'), `${t}: po načtení ${T().length}`);
      G.c.boxes[id] = [];
      over(!T().length, `${t}: po vybrání pořád vede na ${T().map(x => x.k)}`);
      over(mujPytel(id) === /^(Tvoje|Roztrhaný)/.test(cs), `${t}: komu patří`);
    }

// ═════════ přízeň: co hra slíbí, to se opravdu připíše ═════════
for (const { id: f } of FRAKCE)
  for (const vyr of [0, 10])
    for (const p of [0, 50, 84, 88, 95, 100]) {
      const { G } = nova('vorkuta', 171995);
      S.a.vyr = vyr;
      S.pov['f:' + f] = p;
      const pred = prizenN(f),
        slib = Moc.zaZadost(f as any);
      S.moc.zad[f] = { i: 'caj', n: 2, do: dayN() + 4 } as any;
      S.inv = [kusy('caj', 2)];
      over(Moc.splnZadost(G, f as any), `${f}: žádost nejde splnit`);
      const d = prizenN(f) - pred,
        r = +(slib.match(/\+(\d+)/)?.[1] || 0);
      over(d === r && prizenZ(S.pov['f:' + f]) === prizenN(f), `${f} ${p}+${vyr}: slib ${slib}, přibylo ${d}`);
    }

// ═════════ kdo leží, ten se do odhadu nepočítá ═════════
{
  const { G } = nova('vorkuta', 171995),
    a = osoba(G, 1, { lvl: 6 }),
    b = osoba(G, 2, { lvl: 6 });
  S.parta = [a, b];
  const oba = skore(4);
  b.zran = S.t + 1800;
  const jeden = skore(4);
  S.parta = [a];
  over(jeden < oba && Math.abs(jeden - skore(4)) < 1e-9, `odhad s ležícím ${jeden}, bez něj ${skore(4)}, oba ${oba}`);
}

// ═════════ odcházejícího věci zůstanou v městě, kde bydlí ═════════
for (const [zeny, hrac] of [
  ['vorkuta', 'inta'],
  ['inta', 'vorkuta'],
  ['vorkuta', 'vorkuta']
]) {
  const { G } = nova('vorkuta', 171995);
  presun(G, 'inta');
  presun(G, 'vorkuta');
  const a = osoba(G, 1, { f: false }),
    b = osoba(G, 2, { f: true });
  S.vzt = { [dvojice(a, b)]: { t: 'man', od: 1, v: 98 } } as any;
  S.parta = [a];
  S.cities[zeny].crew = [b];
  b.eq = { hlava: mk('usanka') };
  if (zeny === 'inta') {
    const q = S.cities.inta;
    S.cities.vorkuta.own = [];
    S.cities.vorkuta.houses = {};
    q.base = postav(q, true).home!;
    q.own = [[q.base.b, q.base.sec, q.base.floor, q.base.flat].join('/')];
    q.houses = { [q.base.b + '/' + q.base.sec]: { klid: 90, mine: true } } as any;
  }
  S.dom = zeny;
  if (S.city !== hrac) presun(G, hrac);
  G.isHome = () => zeny === hrac;
  const host: any = { innerHTML: '', addEventListener: bez, scrollTop: 0, querySelector: () => host };
  lideTab(G.ui, host, a.id);
  for (let i = 0; i < 2; i++)
    host.onclick({ stopPropagation: bez, target: { closest: (k: string) => (k === '[data-c]' ? { dataset: { c: 'pryc' } } : null) } });
  over(!S.parta.length && !S.cities[zeny].crew.length, 'odešli oba');
  const doma = S.cities[zeny].id === S.city ? S.store : S.cities[zeny].sklad || [];
  over(has(doma, 'usanka') === 1 && !has(S.inv, 'usanka'), `ušanka zůstala v ${zeny}: ${has(doma, 'usanka')}, v batohu ${has(S.inv, 'usanka')}`);
}
void [um, nocT, ubrani, ucin, smi, zaplat, KRAJE_SVAZU, zapis, zClovek];

console.log(zle ? `${zle} vad z ${n}` : `v pořádku: ${n} situací, 0 vad`);
process.exit(zle ? 1 : 0);

// Co se nabídne, to musí platit i ve chvíli, kdy se to stane: kdo je opravdu doma, na koho se střílí, co je zamčené a kolik je hodin.
// Každé pravidlo se zkouší z obou stran: doma i na výpravě, s věcí i bez ní, před rozhodnutím i po něm.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { Dvur } from '../../src/game/dvur';
import { SPD } from '../../src/game/units';
import { POV } from '../../src/data/postava';
import { ITEMS } from '../../src/data/items';
import { FOES } from '../../src/data/rules';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { JMENA } from '../../src/data/pojmenovane';
import { DILY, UPR, druhVeci, hodiSe, slozeny } from '../../src/data/dilna';
import { RECM } from '../../src/data/kraft';
import { SCENY } from '../../src/data/vztahy';
import { semeno } from '../../src/data/mista';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { audio } from '../../src/audio/audio';
import { Floor } from '../../src/world/interior';
import { jeByty, jeDum } from '../../src/world/domy';
import { braniUprave, brani, minut, rozpis, srovnejDily, vymen, vyrobVse } from '../../src/game/dilna';
import { pouzijVec } from '../../src/game/pouziti';
import { planCesty } from '../../src/game/doprava';
import { denTras, odhad, zalozTrasu } from '../../src/game/trasy';
import { denSvazu, zapisCeny } from '../../src/game/obchod';
import { kusu, srovnej } from '../../src/game/veci';
import { srovnejVyzkum } from '../../src/game/vyzkum';
import { predej } from '../../src/game/stafeta';
import * as K from '../../src/game/kram';
import { KRAMY } from '../../src/data/kram';
import { hlidky, obsad, skupiny } from '../../src/game/obsazeni';
import { okrad, omrac, smiOkrast } from '../../src/game/umim';
import { hodKamen } from '../../src/game/plizeni';
import { denZdravi, druzinaSem } from '../../src/game/parta';
import { novyClovek } from '../../src/game/lide';
import { novyCrew } from '../../src/game/domov';
import { denKrajove } from '../../src/game/krajove';
import { zatop } from '../../src/game/stanice';
import { pripravSvatbu, slavnost } from '../../src/game/svatba';
import { pustScenu, srovnejDeti, vyberScenu, vztah } from '../../src/game/vztahy';
import { R, rng } from '../../src/core/rng';
import { save as uloz, S, setS, newSave, zTextu, loadRaw, mk, kusy, add, has, dayN, zamkni, jeZam, type Crew, type St } from '../../src/core/state';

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

const nacti = () => (uloz(false), setS(zTextu(JSON.stringify(loadRaw())) as any)),
  clovek = (id: string, f = false): Crew => {
    const q = novyCrew(novyClovek(id, rng(7), 'sever'));
    return (Object.assign(q, { id, f, vek: 30, mood: 0, rysy: [], hlad: 0 }), q);
  };

/** Hráč stojí doma u všech stanic. */
const uStanic = (G: any) => {
  const { b, sec, floor } = G.c.base;
  G.isHome = () => true;
  G.floor = { b: { id: b }, sec, f: floor };
  for (const st of ['ponk', 'sici', 'lekar', 'zbrojnice', 'kamna']) G.c.stations[st] = 3;
  for (const k of Object.keys(S.dov)) (S.dov as any)[k] = 100;
};

// ═════════ dílna: na věc jde dát jen to, co na ni patří, a každá zaplacená úprava něco udělá ═════════
{
  const { G } = nova();
  uStanic(G);
  S.plany = [...Object.keys(UPR).map(u => 'up:' + u), ...Object.keys(RECM)];
  const zasob = () => {
    S.store = [];
    for (const i of new Set([...Object.values(UPR).flatMap(u => u.need.map(n => n[0])), ...Object.values(DILY).flatMap(D => D.flatMap(d => d.na))]))
      if (ITEMS[i]) add(S.store, kusy(i, 40));
  };
  zasob();
  for (const i in ITEMS) {
    const d = ITEMS[i],
      k = druhVeci(d);
    if (!k) continue;
    const H = hodiSe(d).map(u => u.id);
    for (const id in UPR) if (!H.includes(id)) over(braniUprave(G, mk(i), id) === 'sem nepatří', `${d.cs}: jde na něj ${UPR[id].cs}`);
    DILY[k].forEach((D, j) => {
      const cizi = Object.keys(ITEMS).find(m => ITEMS[m].cat === 'material' && !D.na.includes(m) && has(S.store, m) > 10);
      if (cizi) over(!vymen(G, mk(i), j, cizi), `${d.cs}: ${D.cs} jde vyměnit za ${ITEMS[cizi].cs}`);
    });
  }
  // pojmenované věci: úprava buď něco změní, nebo se vůbec nedá zaplatit
  let marnych = 0;
  // u čeho je lepší míň, to se zlepší, když klesne; cena a zvuk výstřelu nic neumí
  const lepsi = (a: any, b: any) =>
    Object.keys({ ...a, ...b }).some(k => {
      if (k === 'tich' || k === 'val' || JSON.stringify(a[k]) === JSON.stringify(b[k])) return false;
      const n = (o: any) => (Array.isArray(o[k]) ? o[k].reduce((x: number, y: number) => x + y, 0) : (o[k] ?? { ot: 1, mz: 5 }[k] ?? 0));
      return ['noise', 'kg', 'jam', 'ot', 'ap'].includes(k) ? n(b) < n(a) : n(b) > n(a);
    });
  for (const j of JMENA)
    for (const u of hodiSe(ITEMS[j.i])) {
      const s: St = { ...mk(j.i), jm: j.id },
        bylo = JSON.stringify({ ...slozeny(ITEMS[j.i], s), val: 0 }),
        ne = braniUprave(G, s, u.id),
        je = JSON.stringify({ ...slozeny(ITEMS[j.i], { ...s, up: [u.id] }), val: 0 });
      if (ne) marnych++;
      over(
        ne === 'téhle nic nepřidá' ? !lepsi(JSON.parse(bylo), JSON.parse(je)) : ne || bylo !== je,
        `${j.cs}: ${u.cs} se zaplatí a nic neudělá (${ne})`
      );
    }
  over(marnych < 12, `pojmenovaným věcem se odmítá ${marnych} úprav`);
  // co na věc nepatří a starší hra to dovolila, to se sundá a půlka se vrátí; co patří, zůstane
  const spatne = Object.keys(UPR).find(u => !hodiSe(ITEMS.vatnik).some(h => h.id === u) && UPR[u].need.some(n => n[1] > 1))!,
    dobre = hodiSe(ITEMS.vatnik)[0].id;
  S.store = [];
  S.inv = [
    { ...mk('vatnik'), up: [spatne, dobre], mt: ['titan', ...((slozeny as any) && DILY[druhVeci(ITEMS.vatnik)!].slice(1).map(d => d.na[0]))] }
  ];
  srovnejDily();
  over(String(S.inv[0].up) === dobre, `na vatníku zůstalo ${S.inv[0].up}`);
  over(!S.inv[0].mt?.includes('titan'), 'na vatníku zůstal titan');
  for (const [i, m] of UPR[spatne].need) over(has(S.store, i) >= Math.floor(m / 2), `za ${UPR[spatne].cs} se nevrátilo ${ITEMS[i].cs}`);
  const pred = JSON.stringify([S.inv, S.store]);
  srovnejDily();
  over(JSON.stringify([S.inv, S.store]) === pred, 'druhé srovnání něco změnilo');
}
// ——— polotovary: suroviny na všechno se vezmou naráz a co by mezitím shořelo, to už je na stole ———
{
  let kolik = 0;
  for (const r of Object.values(RECM)) {
    const { G } = nova();
    uStanic(G);
    G.power = () => 3;
    S.plany = Object.keys(RECM);
    // jen základní suroviny: polotovar se musí udělat cestou
    const kroky = r.need.filter(([i]) => RECM[i] || Object.values(RECM).some(q => q.out === i));
    if (!kroky.length || brani(G, r, 1, true)) continue;
    S.store = [];
    for (const [i, m] of r.need) {
      const q = Object.values(RECM).find(q => q.out === i);
      if (!q) add(S.store, kusy(i, m));
      else for (const [j, w] of q.need) add(S.store, kusy(j, w * Math.ceil(m / q.n)));
    }
    const Z = rozpis(G, r, 1);
    if (Z.chybi.length || Z.kroky.length < 2) continue;
    kolik++;
    const bylo = JSON.stringify(S.store);
    let minut0 = 0;
    // zatímco se vyrábí, doma se topí a jí: ze skladu zmizí všechno, co v něm zbylo
    G.pass = (m: number) => ((S.t += m), (minut0 += m), (S.store = S.store.filter(s => s.i === r.out)));
    over(vyrobVse(G, r, 1), `${ITEMS[r.out].cs}: nedodělalo se, měl ${bylo}`);
    over(has(S.store, r.out) + has(S.inv, r.out) === r.n, `${ITEMS[r.out].cs}: vyrobilo se ${has(S.store, r.out) + has(S.inv, r.out)} z ${r.n}`);
    over(Math.abs(minut0 - minut(Z)) < 2, `${ITEMS[r.out].cs}: trvalo ${minut0}, slíbeno ${minut(Z)}`);
  }
  over(kolik > 5, `vyzkoušelo se jen ${kolik} výrob s polotovarem`);
}

// ═════════ pojmenovaná věc: zásoba není památka a její pravidlo platí i na cestě ═════════
for (const j of JMENA.filter(j => j.kapsa)) {
  nova();
  S.inv = [{ ...mk(j.i), jm: j.id }];
  S.nosit = { [j.i]: 1 };
  if (!ITEMS[j.i].slot) S.store = [kusy(j.i, 3)];
  srovnej();
  over(
    S.inv.some(s => s.jm === j.id),
    `${j.cs}: úklid ji odnesl do skladu`
  );
  over(ITEMS[j.i].slot || kusu(j.i) === 1, `${j.cs}: počítá se jako zásoba, obyčejných má hráč ${kusu(j.i)}`);
}
{
  const cesta = (led: boolean) => {
    const { G } = nova('vorkuta', 171995);
    S.t = 1440 * 200 + 600;
    if (led) S.inv = [{ ...mk(JMENA.find(j => j.id === 'srdceledu')!.i), jm: 'srdceledu' }];
    S.eq = {};
    return planCesty(G, 'inta', null);
  };
  const bez0 = cesta(false),
    s = cesta(true);
  over((bez0.zima || 0) > 0 && !s.zima, `na cestě v mrazu: bez věci ${bez0.zima}, s ní ${s.zima}`);
}

// ═════════ stálé trasy: zamčené zboží řidič neprodá a kapsy hráče ho neohrozí ═════════
const trasa = (nastav: (a: any) => void, K0: any = { sklad: true }, kam = 'inta') => {
  const { G } = nova('vorkuta', 171995),
    m = MESTO[kam],
    b = Game.fresh(kam, 182974, 1, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), prvni: true } as any);
  b.base = postav(b, true).home!;
  b.own = [[b.base.b, b.base.sec, b.base.floor, b.base.flat].join('/')];
  b.houses = { [b.base.b + '/' + b.base.sec]: { klid: 90, mine: true } } as any;
  b.sklad = [];
  S.cities[kam] = b;
  S.t = 360;
  S.store = [kusy('ocel', 90)];
  const a: any = { id: 'a', t: 'uaz', kde: S.city, st: 100, up: [], nak: [] };
  S.auta = [a];
  nastav(a);
  zapisCeny(kam);
  zapisCeny();
  const o = odhad(G, a, S.city, kam, 'kov', '', 0, K0),
    r = zalozTrasu(G, a, S.city, kam, 'kov', '', 0, K0);
  over(r === 'ok', `trasu nešlo založit: ${r}`);
  S.t += 1440;
  const ch = R.ch,
    sance: number[] = [];
  denSvazu(G, []);
  R.ch = p => (sance.push(p), false);
  denTras(G, []);
  R.ch = ch;
  return { sance, zbylo: has(S.store, 'ocel'), o, rub: S.rub };
};
{
  const volna = trasa(bez),
    zam = trasa(() => zamkni(S.store[0])),
    prevoz = trasa(() => zamkni(S.store[0]), { sklad: true, tdo: true }, 'novosibirsk');
  over(volna.zbylo === 0, `nezamčená ocel zůstala: ${volna.zbylo}`);
  over(zam.zbylo === 90, `zamčené oceli zbylo ${zam.zbylo} z 90`);
  over(JSON.stringify(zam.o).includes('zamčené'), 'odhad o zámku neřekne');
  over(prevoz.zbylo === 0, `mezi vlastními sklady se zamčené nepřevezlo, zbylo ${prevoz.zbylo}`);
  const zlato = trasa(() => (S.inv = [kusy('zlato', 9), kusy('hodinky', 4)]), { sklad: true, tdo: true }, 'novosibirsk'),
    nic = trasa(bez, { sklad: true, tdo: true }, 'novosibirsk'),
    skrys = trasa(a => a.up.push('skrys'), { sklad: true, tdo: true }, 'novosibirsk');
  over(String(zlato.sance) === String(nic.sance), `zlato v batohu hráče mění řidiči riziko: ${zlato.sance} a ${nic.sance}`);
  over(skrys.sance[0] < nic.sance[0], `skrýš řidiči nepomáhá: ${skrys.sance[0]} a ${nic.sance[0]}`);
}

// ═════════ krám: den se uzavírá o půlnoci, i když se zpráva čte přesně v ní ═════════
for (const po of [0, 1, 2, 480]) {
  const { G } = nova('inta', 171995);
  G.view = { rechunk: bez, prestav: bez };
  G.bezDvora = (f: any) => f();
  G.c.lidi = 20;
  S.store = [];
  for (const [i, m] of KRAMY[0].cena) add(S.store, kusy(i, m));
  S.t = 1440 * 3 + 420;
  const ne = K.stavKram(G, 1);
  over(!ne, 'krám nešel postavit: ' + ne);
  if (ne) break;
  for (const i of ['chleb', 'srot', 'caj']) K.vystav(S.store, add(S.store, kusy(i, 20)) as any, 20);
  const k = S.kram!;
  for (let d = 3; d < 6; d++) {
    for (let h = 480; h < 1440; h += 1) ((S.t = d * 1440 + h), K.behKramu());
    const vcera = k.dn[0];
    S.t = (d + 1) * 1440 + po;
    const N: string[] = [];
    K.denKram(N);
    over(k.den === dayN(), `${po} min po půlnoci: krám má pořád den ${k.den}, je ${dayN()}`);
    over(!k.dn[0] && Math.round(k.D.at(-1)![0]) === Math.round(vcera), `${po} min po půlnoci: včera ${vcera}, uzavřeno ${k.D.at(-1)}, dnes ${k.dn}`);
  }
}

// ═════════ štafeta: co nový člověk umí od začátku, to se už nezkoumá ═════════
for (const cls of Object.keys(POV)) {
  nova();
  S.vyz = [];
  S.vyzT = 'elektro';
  S.vyzF = ['slevarna'];
  S.vyzP = { elektro: 8 };
  const tvar = { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' };
  predej({ cls, name: 'Boris', zena: false, tvar, rod: 'sever', str: [], a: { ...(POV as any)[cls].a } } as any, S);
  const zna = S.vyz.includes('elektro');
  over(!zna || S.vyzT !== 'elektro', `${cls}: zkoumá, co už umí`);
  over(!zna || !S.vyzP?.elektro, `${cls}: zůstaly dávky k hotovému`);
  over(zna || (S.vyzT === 'elektro' && S.vyzP?.elektro === 8), `${cls}: přišel o rozdělaný výzkum`);
  const pred = JSON.stringify([S.vyzT, S.vyzF, S.vyzP]);
  srovnejVyzkum();
  over(JSON.stringify([S.vyzT, S.vyzF, S.vyzP]) === pred, `${cls}: druhé srovnání něco změnilo`);
}

// ═════════ okna z ulice: hlídka, kterou je vidět, je přesně ta, kterou hráč potká uvnitř ═════════
{
  let domu = 0,
    verejnych = 0;
  for (const [id, seed] of [
    ['saratov', 123457],
    ['vorkuta', 4242],
    ['novosibirsk', 77]
  ] as [string, number][]) {
    const { G } = nova(id, seed),
      c = G.c;
    G.occ = Game.prototype.occ;
    G.koho = (i: string) => i;
    for (const [b, B] of G.city.blds.entries() as [number, any][])
      for (let sec = 0; sec < (B.secs || 1) && domu + verejnych < 160; sec++)
        for (let f = 0; f < Math.min(3, B.floors); f++) {
          const verejna = B.styl && !(jeByty(B) || jeDum(B));
          for (const n of verejna ? [1] : [1, 2]) {
            const k = [b, sec, f, n].join('/'),
              H = hlidky(G, b, sec, f, n);
            if (!H.length) continue;
            verejna ? verejnych++ : domu++;
            over(H.length === new Set(H).size && H.every(h => h.startsWith(k + ':')), `${k}: hlídka ${H}`);
            if (verejna) {
              G.units = [];
              G.foe = (fid: string, uid: string, at: any) => {
                const u = { id: uid, fid, x: at[0], z: at[1], place: bez };
                G.units.push(u);
                return u;
              };
              G.npc = bez;
              const F = new Floor(B, sec, f, c.seed, { own: new Set(), fixed: {}, kraj: c.kraj } as any);
              obsad(G, F, k);
              const U = G.units.map((u: any) => u.id);
              over(
                H.every(h => U.includes(h)),
                `${k}: v okně ${H}, uvnitř ${U}`
              );
              // po ráně do okna chybí právě ten jeden
              c.dead[H[0]] = 1;
              G.units = [];
              obsad(G, new Floor(B, sec, f, c.seed, { own: new Set(), fixed: {}, kraj: c.kraj } as any), k);
              over(!G.units.some((u: any) => u.id === H[0]), `${k}: zastřelený ${H[0]} pořád stojí uvnitř`);
              over(skupiny(c, B, sec, f).length > 0, `${k}: prázdné patro má hlídku`);
            } else c.dead[H[0]] = 1;
            // dokud někdo žije, okno svítí a nabízí se další; po posledním zhasne
            for (let i = 0; i < 9 && hlidky(G, b, sec, f, n).length; i++) c.dead[hlidky(G, b, sec, f, n)[0]] = 1;
            over(!hlidky(G, b, sec, f, n).length, `${k}: hlídka nejde vystřílet`);
            if (!verejna && G.occ(b, sec, f, n) === 'marod')
              over(Game.prototype.svetloBytu.call(G, b, sec, f, n) === undefined, `${k}: po poslední hlídce se pořád svítí`);
          }
        }
  }
  over(domu > 10 && verejnych > 3, `hlídek v domech ${domu}, ve veřejných budovách ${verejnych}`);
}

// ═════════ omráčit a okrást: jen toho, u koho hráč opravdu stojí ═════════
for (const uhne of [0, 1, 3, 99])
  for (const co of ['okrast', 'omracit'] as const) {
    const { G } = nova();
    let kroku = 0,
      hlaska = '';
    const u: any = {
      ...{
        id: '0/0/4/1:0',
        side: 'zly',
        st: 'bloudi',
        foe: FOES.lupic,
        a: { look: { kind: 'najemnik' }, ragdoll: bez },
        x: 5,
        z: 5,
        px: 5.5,
        pz: 5.5
      },
      ...{ head: null, path: [], play: bez, face: bez, dist: (q: any) => Math.max(Math.abs(q.x - u.x), Math.abs(q.z - u.z)) }
    };
    S.umi = ['ticKapsa', 'ticOmrac'] as any;
    G.units = [u];
    G.me = { ...G.me, x: 1, z: 5, pliz: true };
    G.sees = G.vnima = () => false;
    G.fight = G.zlodej = G.poBoji = bez;
    G.ui.toast = (t: string) => (hlaska = t);
    G.lvl = {
      los: () => true,
      mine: (f: any) => f(),
      path: (a: number[], b: any) => {
        const t = b[0];
        return Math.max(Math.abs(a[0] - t[0]), Math.abs(a[1] - t[1])) <= 1 ? [] : [t];
      }
    };
    G.act = (_p: any, _n: any, f: any) => {
      // než hráč dojde tam, kde stál, on popojde
      G.me.x = u.x - 1;
      if (kroku++ < uhne) u.x += 3;
      f();
    };
    (co === 'okrast' ? okrad : omrac)(G, u);
    const vedle = u.x - G.me.x <= 1,
      hotovo = co === 'okrast' ? !smiOkrast(G, u) : u.st === 'mrtvy' || !!G.c.dead[u.id];
    if (uhne === 99) over(!hotovo && hlaska === 'Už je pryč', `${co}: na dálku ${u.x - G.me.x} polí (${hlaska})`);
    else over(vedle && (co === 'omracit' || hotovo), `${co}, ${uhne}× popošel: vzdálenost ${u.x - G.me.x}, hotovo ${hotovo}`);
  }

// ═════════ kamínek dopadne jen tam, kde ho hráč hodil ═════════
{
  const casovac = globalThis.setTimeout;
  // mezi dvěma hody uběhnou vteřiny
  const ted = performance.now;
  let cas = 1e6;
  performance.now = () => (cas += 9000);
  for (const jinam of [false, true]) {
    const { G } = nova();
    let dopad: () => void = bez,
      slyseli = 0;
    const L = { los: () => true, free: () => true, in: () => true };
    (globalThis as any).setTimeout = (f: () => void) => ((dopad = f), 0);
    G.lvl = L;
    G.floor = {} as any;
    G.me = { ...G.me, x: 5, z: 5, px: 5.5, pz: 5.5, y: 0 };
    let t: any;
    try {
      t = hodKamen(G, 8, 5);
    } catch {
      t = null;
    }
    if (t) {
      if (jinam) G.lvl = { ...L };
      G.kamen ||= {};
      Object.defineProperty(G, 'units', { get: () => (slyseli++, []), configurable: true });
      dopad();
      over(jinam ? !slyseli && G.kamen === null : slyseli > 0, `kamínek po odchodu ${jinam}: slyšelo ho patro ${slyseli}×`);
    } else over(false, 'kamínek nešel hodit');
    globalThis.setTimeout = casovac;
  }
  performance.now = ted;
}

// ═════════ kdo spí, ten spí: přes schody, přes uložení a i na souseda, který by jinak zaútočil ═════════
{
  const { G } = nova(),
    sir = JMENA.find(j => j.id === 'sirena')!,
    U = (id: string): any => ({
      id,
      side: 'zly',
      st: 'klid',
      foe: FOES.najemnik || FOES.lupic,
      path: [[1, 1]],
      a: { look: { kind: 'najemnik' } },
      dist: () => 3
    }),
    u = U('0/0/4/1:0');
  G.units = [u];
  G.floor = { b: { id: 0 }, sec: 0, f: 4 } as any;
  S.inv = [{ ...mk(sir.i), jm: 'sirena' }];
  pouzijVec(G, S.inv[0]);
  over(u.spi > S.t, 'nikdo neusnul');
  over(G.c.spi?.[u.id] === u.spi, 'město si spícího nepamatuje');
  const doKdy = u.spi;
  nacti();
  over(S.cities[S.city].spi?.[u.id] === doKdy, 'po načtení nespí');
  let boju = 0;
  const idle = (Game.prototype as any).idle;
  Object.assign(G, {
    c: S.cities[S.city],
    sees: () => true,
    house: () => ({ klid: 5 }),
    alarm: () => boju++,
    rule: () => true,
    calm: () => boju++,
    druzi: []
  });
  G.lvl = { los: () => true, mine: (f: any) => f(), path: () => [] };
  u.greet = 1.9;
  u.angry = true;
  u.t = 0;
  for (let i = 0; i < 9; i++) idle.call(G, u, 0.3);
  over(!boju && !u.path.length, `spící soused ${boju}× začal boj nebo se urazil`);
  S.t = doKdy + 1;
  for (let i = 0; i < 9; i++) idle.call(G, u, 0.3);
  over(boju > 0, 'po probuzení soused nezaútočil');
}
// ——— kouř: kdo hráče honí, ten ho v něm ztratí ———
for (const kour of [false, true]) {
  const { G } = nova();
  let boj0 = 0;
  const u: any = {
    ...{
      id: 'x',
      side: 'zly',
      st: 'boj',
      foe: FOES.lupic,
      honi: 9,
      path: [],
      x: 4,
      z: 1,
      t: 0,
      spd: 1,
      a: { look: { kind: 'lupic' } },
      dist: () => 3
    },
    goto: (p: any) => (u.path = p)
  };
  Object.assign(G, { sees: () => true, naDosah: () => !kour, alarm: () => boj0++, occu: () => false });
  G.lvl = { los: () => true, mine: (f: any) => f(), path: () => [[3, 1]] };
  S.stats.kourdo = kour ? S.t + 9 : 0;
  for (let i = 0; i < 5; i++) if (u.honi > 0) (Game.prototype as any).zaHracem.call(G, u, 0.2, 3);
  over(kour ? !boj0 && !u.honi : boj0 === 1, `kouř ${kour}: bojů ${boj0}, honí ${u.honi}`);
}

// ═════════ kdo je doma: byt, čaj, ošetřovna, kamna i svatba počítají jen ty, kdo tu opravdu jsou ═════════
{
  const domaciUkol = () => {
    const { G } = nova('vorkuta', 4242),
      c = G.c,
      L = ['a', 'b', 'd', 'e'].map((x, i) => clovek(x, i % 2 > 0));
    c.crew = L;
    c.lidi = 9;
    const F = new Floor(G.city.blds[c.base.b], c.base.sec, c.base.floor, c.seed, { own: new Set([c.base.flat]), fixed: {}, kraj: c.kraj } as any);
    G.floor = F;
    G.units = [];
    G.npc = (n0: any, at: any) => {
      const u: any = { id: n0.id, npc: n0, x: at[0], z: at[1], px: at[0] + 0.5, pz: at[1] + 0.5, dispose: bez };
      G.units.push(u);
      return u;
    };
    G.domaci = Game.prototype.domaci;
    return { G, c, L };
  };
  const { G, c, L } = domaciUkol(),
    tu = () => G.units.map((u: any) => u.id).join('');
  G.domaci();
  over(tu() === 'abde', `v bytě jsou ${tu()}`);
  G.domaci();
  over(tu() === 'abde', `podruhé jsou v bytě ${tu()}`);
  // jeden na výpravě, jeden odešel s hráčem, jeden v zajetí
  L[1].vyp = 'v1';
  c.crew = L.filter(q => q !== L[0]);
  S.parta = [L[0]];
  G.domaci();
  over(tu() === 'de', `po odchodu dvou jsou v bytě ${tu()}`);
  L[1].vyp = '';
  G.domaci();
  over([...tu()].sort().join('') === 'bde', `po návratu jsou v bytě ${tu()}`);
  // kdo jde s hráčem, ten v bytě nezůstane stát podruhé
  const pred = G.units.length;
  G.units.push({ id: L[0].id, npc: { hired: true }, dispose: bez });
  try {
    druzinaSem(G);
  } catch {
    /* postavu do party tu není kam postavit */
  }
  over(G.units.filter((u: any) => u.npc?.hired && u.id === L[0].id).length === 0 && G.units.length >= pred, `${L[0].id} stojí v bytě i vedle hráče`);
}
for (const pryc of [false, true]) {
  // ošetřovna
  const { G } = nova('vorkuta', 4242),
    c = G.c,
    q = clovek('a');
  c.crew = [q];
  q.vyp = pryc ? 'pan' : '';
  q.zran = S.t + 9 * 1440;
  const leci = (l: number) => {
    const z = q.zran!;
    q.hp = 10;
    c.stations.lekar = l;
    denZdravi(G, c);
    return [z - q.zran!, q.hp || 0];
  };
  const [d0, h0] = leci(0),
    [d1, h1] = leci(1);
  over(!d0 && (pryc ? !d1 && h1 === h0 : d1 > 0 && h1 > h0), `pryč ${pryc}: ošetřovna ubrala ${d1} min a přidala ${h1 - h0} života`);
  // čaj
  c.stations.lekar = 0;
  const m0 = (q.mood = 0);
  S.store = [kusy('caj', 90), kusy('kabat', 40)];
  c.kab = 90;
  c.lidi = 5;
  denKrajove(G, []);
  over(pryc ? q.mood === m0 : true, `pryč ${pryc}: nálada z domova ${q.mood}`);
  // kamna
  c.stations.lekar = 0;
  const horelo = (rys: boolean) => {
    q.rysy = rys ? ['otuzily'] : ([] as any);
    S.store = [kusy('drevo', 9)];
    S.inv = [];
    uStanic(G);
    c.topi = 0;
    zatop(G);
    return Math.round((c.topi || 0) - S.t);
  };
  const o0 = horelo(false),
    o1 = horelo(true);
  over(o0 > 0 && o1 === o0 * (pryc ? 1 : 2), `pryč ${pryc}: kamna vydrží ${o0} a s otužilcem ${o1}`);
}
// ——— svatba: hosté jsou doma a večer uběhne celému domu ———
for (const h of [9, 14, 17.5, 20, 23]) {
  const { G } = nova('vorkuta', 4242);
  S.t = 1440 * 30 + h * 60;
  let beh = 0;
  G.pass = (m: number) => ((S.t += m), (beh += m));
  G.rd = null;
  pripravSvatbu(G);
  const t0 = S.t;
  void slavnost(G, clovek('a'), clovek('b', true));
  over(S.t - t0 === beh && beh === Math.max(0, (17.5 - h) * 60) + 210, `svatba od ${h}: uběhlo ${S.t - t0}, domu ${beh}`);
}

// ═════════ jméno pro dítě: dokud hráč nevybere, otázka se vrací ═════════
for (const kdy of ['pred', 'behem', 'po', 'stara'] as const) {
  const { G } = nova('vorkuta', 4242),
    c = G.c;
  S.t = 1440 * 60 + 15 * 60;
  S.dom = 'vorkuta';
  const a = clovek('a'),
    b = clovek('b', true);
  c.crew = [a, b];
  S.vzt = { 'a|b': { v: 90, t: 'man', od: dayN() - 20, b: {} } } as any;
  const x = vyberScenu(G, 'dite');
  over(x, 'manželům se nic nenabídne');
  if (!x) break;
  let okno: any = null;
  G.spust = (v: any) => (okno = v);
  if (kdy !== 'pred') pustScenu(G, x);
  if (kdy === 'po') {
    over(okno.s.plati(), 'otázka neplatí hned po otevření');
    okno.probehla();
    okno.s.o[0].ok.fce();
    over(!!vztah(a, b).dite, 'dítě nemá jméno');
  }
  // takhle to po sobě nechávala starší verze: den je zapsaný, jméno ne
  if (kdy === 'stara') Object.assign(S.vzt!['a|b'], { b: { dite: dayN() } });
  nacti();
  srovnejDeti();
  Object.defineProperty(G, 'c', { value: S.cities.vorkuta, writable: true, configurable: true });
  for (const d of [0, 1, 16, 80]) {
    const t = S.t;
    S.t += d * 1440;
    over(!!vyberScenu(G, 'dite') === (kdy !== 'po'), `${kdy}, za ${d} dní: otázka na jméno přijde ${!!vyberScenu(G, 'dite')}`);
    S.t = t;
  }
}
void [SCENY, jeZam, rng, Dvur];
console.log(`${n} situací, ${zle} vad`);
process.exitCode = zle ? 1 : 0;

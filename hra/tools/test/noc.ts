// POZOR, PROZRAZUJE: noc. Tma smí vzít nejvýš jedno místo, nikdy domov a všechno jde vrátit; pán kraje si pamatuje; kdo zůstane doma, přežije. node tools/test/spust.mjs noc
import { velikost, zapomen } from '../../src/game/mesto';
import { S, setS, newSave, mk, dayN, City, has } from '../../src/core/state';
import { nove } from '../../src/game/cestuj';
import { CITIES, MESTO } from '../../src/data/cities';
import { KRAJE } from '../../src/data/kraje';
import { HLAVNI } from '../../src/data/moc';
import { TAHY, Tah } from '../../src/data/najezdy';
import { PANI } from '../../src/data/pani';
import { FOES } from '../../src/data/rules';
import { ITEMS } from '../../src/data/items';
import { PLANE } from '../../src/data/neklid';
import { planNoci } from '../../src/game/neklid';
import { KRAJ } from '../../src/data/kraje';
import * as T from '../../src/game/tma';
import * as P from '../../src/game/pani';
import { cenaKlidu, dvorekZdalky, jeMaly, kolik, odhad, ubrani } from '../../src/game/obrana';
import { cenaSefa, cenaTrafa, sefPadl } from '../../src/game/moc';
import { SPD } from '../../src/game/units';
import { R } from '../../src/core/rng';
/** Dvůr, na který se stroj vždycky vejde. */
const DVUR = { zpet: () => true, yard: { rec: () => undefined } };

SPD.sim = true;
let zle = 0,
  n = 0;
const tvrd = (ok: any, t: string) => {
  n++;
  if (ok) return;
  zle++;
  if (zle < 40) console.log('✗', t);
};
zapomen.nove = (id, seed, danger, m) =>
  ({
    ...{ id, seed, danger, biome: 'tajga', gen: 2, kraj: m.kraj, vel: velikost(m), base: { b: -1, sec: 0, floor: 0, flat: 1 }, own: [] },
    ...{
      houses: {},
      doors: {},
      boxes: {},
      dead: {},
      seen: '',
      stations: {},
      puts: {},
      crew: [],
      day: 1,
      trail: [],
      tips: [],
      news: [],
      raid: 0,
      met: {},
      sklad: []
    }
  }) as any;
const G: any = {
  ui: { hud() {}, toast() {}, banner() {}, news() {} },
  xp() {},
  save() {},
  isHome: () => false,
  floor: null,
  city: { sviti: false, props: [] },
  me: null,
  units: [],
  get c() {
    return S.cities[S.city];
  }
};
/** Nová hra s domovem v daném městě. */
function svet(m: string, seed: number, dif: number) {
  setS({ cities: {}, city: m, seed, zna: [], stats: {}, moc: undefined } as any);
  const p: any = {
      name: 'Test',
      cls: 'hornik',
      zena: false,
      tvar: {},
      rod: MESTO[m].kraj,
      str: [],
      a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 }
    },
    c = nove(m);
  c.base = { b: 0, sec: 0, floor: 0, flat: 1 };
  c.own = ['0/0/0/1'];
  c.seed = seed;
  setS(newSave(p, seed, m, c));
  S.dif = dif;
  S.dom = m;
  S.lvl = 6;
}
const rano = () => (S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 360);
/** Lidi doma: bez nich nemá kdo hlídat. */
const clovek = (i: number, job: string): any => ({
  ...{
    id: 'q' + i,
    name: 'Člověk ' + i,
    por: '',
    job,
    lvl: 2,
    f: i % 2 > 0,
    mood: 1,
    ver: 60,
    rysy: [],
    zn: [],
    dov: { strelba: 40 },
    eq: {},
    hp: 100
  }
});
/** Čtyři úrovně obrany: malý byt; dvůr s jedním hlídačem; slušný plot a kulomety; pevnost. */
function dvur(c: City, u: 0 | 1 | 2 | 3) {
  let id = 1;
  const y = (c.yard = { m: [], b: [], n: 1, wave: 0, made: {} } as any),
    stroj = (k: string, n = 1, o: any = {}) => {
      for (let i = 0; i < n; i++)
        y.m.push({ id: id++, k, x: (id * 3) % 40, z: Math.floor(id / 13) * 3, r: 0, hp: 60, rec: 0, in: {}, out: 0, p: 0, ...o });
    };
  c.crew = [];
  if (!u) return;
  stroj('rypadlo', 2);
  stroj('pec', 2);
  stroj('sklad', 2);
  stroj('katr', 2);
  stroj('kotel', 1);
  c.crew = [clovek(1, 'hlida'), clovek(2, 'hleda'), clovek(3, 'hleda')];
  c.stations.zbrojnice = 0;
  if (u === 1) return void stroj('plot', 6);
  stroj('plot', 20);
  stroj('kulomet', u === 2 ? 2 : 5, { am: 400 });
  stroj('reflektor', u === 2 ? 1 : 3);
  c.crew.push(clovek(4, 'hlida'));
  c.stations.zbrojnice = 1;
  if (u === 2) return;
  stroj('zed', 18);
  stroj('vez', 2);
  stroj('sirena', 1);
  c.crew.push(clovek(5, 'hlida'), clovek(6, 'hlida'));
  c.stations.zbrojnice = 3;
}
const zasoby = () => [
  mk('uhli', 60),
  mk('drevo', 60),
  mk('tusonka', 30),
  mk('chleb', 20),
  mk('ocel', 40),
  mk('srot', 80),
  mk('soucastky', 20),
  mk('naboje762', 200)
];

// ——— data: všechno, na co tahy a pánové odkazují, existuje ———
for (const t of Object.values(TAHY)) {
  tvrd(t.jak === 'nic' ? !t.foes.length : t.foes.length >= 3, `${t.id}: sestavy`);
  for (const f of t.foes.flat()) tvrd(FOES[f as keyof typeof FOES], `${t.id}: neznámý soupeř ${f}`);
  tvrd(t.stopa.length >= 3 && t.zn && t.chce && t.rada, `${t.id}: chybí stopa, znamení nebo rada`);
}
tvrd(new Set(Object.values(TAHY).flatMap(t => t.stopa)).size === Object.values(TAHY).flatMap(t => t.stopa).length, 'dvě stopy jsou stejné');
const podpis = new Set<string>();
for (const k of KRAJE) {
  const D = PANI[k.id];
  if (!D) continue;
  podpis.add(D.t.slice(0, 2).join());
  tvrd(D.t.length >= 5, `${k.id}: málo tahů`);
  tvrd(D.t.filter(t => TAHY[t].maly).length >= 2, `${k.id}: na malý domov nemá čím přijít`);
  for (const t of D.t) tvrd(TAHY[t] && D.v.pred[t], `${k.id}: ${t} bez věty předem`);
  for (const s of D.s) tvrd(FOES[s as keyof typeof FOES], `${k.id}: neznámý člověk ${s}`);
  for (const [kdy, L] of Object.entries(D.v))
    if (Array.isArray(L)) tvrd(L.length && L.every(v => v.length <= 62), `${k.id}/${kdy}: dlouhá nebo žádná věta`);
}
tvrd(podpis.size === Object.keys(PANI).filter(k => KRAJE.some(x => x.id === k)).length, 'dva páni začínají stejně');
tvrd(PLANE.length >= 12 && new Set(PLANE.map(p => p.rano)).size === PLANE.length, 'plané poplachy se opakují');

// ——— okraj světla ———
const kmX = (a: string, b: string) => Math.hypot(MESTO[a].lat - MESTO[b].lat, (MESTO[a].lon - MESTO[b].lon) * 0.6);
/** Rozsvítí tolik měst nejblíž domovu. */
const rozsvitK = (d: string, kolik: number) => {
  S.svit = {};
  for (const c of [...CITIES].sort((a, b) => kmX(a.id, d) - kmX(b.id, d)).slice(0, kolik)) S.svit[c.id] = 1;
};
const tab: string[] = [];
for (const dif of [0, 1, 2])
  for (const kolikS of [1, 4, 12, 40, 120]) {
    let zhaslo = 0,
      hrozeb = 0,
      dny = 0,
      nej = 0;
    for (const [i, k] of KRAJE.entries()) {
      if (i % 3 && kolikS > 12) continue;
      const d = HLAVNI[k.id];
      if (!d) continue;
      svet(d, 100 + i, dif);
      dvur(S.cities[d], 1);
      S.t = 10 * 1440 + 360;
      rozsvitK(d, kolikS);
      let vecer: string[] = [];
      for (let den = 0; den < 60; den++) {
        const N: string[] = [],
          pred = new Set(Object.keys(S.tma?.m || {})),
          mel = S.tma?.hr && { ...S.tma.hr };
        rano();
        T.denTmy(N);
        dny++;
        const po = Object.keys(S.tma?.m || {}),
          nove_ = po.filter(m => !pred.has(m));
        zhaslo += nove_.length;
        nej = Math.max(nej, po.length);
        tvrd(nove_.length <= 1, `${dif}/${kolikS}: za noc zhaslo ${nove_.length}`);
        tvrd(po.length <= T.strop(), `${dif}/${kolikS}: ve tmě ${po.length} měst naráz`);
        tvrd(!po.includes(d), `${dif}: zhasl domov`);
        if (!dif) tvrd(!po.length, 'na lehkou obtížnost něco zhaslo');
        for (const m of nove_) {
          tvrd(mel?.m === m && vecer.includes(m), `${m}: zhaslo bez varování den předem`);
          tvrd(
            T.cenaOpravy(m).reduce((a, [q, x]) => a + ITEMS[q].val * x, 0) < cenaTrafa().reduce((a, [q, x]) => a + ITEMS[q].val * x, 0) * 0.8,
            `${m}: oprava není levnější než poprvé`
          );
        }
        const o = T.ohrozene();
        vecer = o.filter(x => x.stav === 'hrozi').map(x => x.m);
        if (S.tma?.hr && S.tma.hr.m !== mel?.m) {
          hrozeb++;
          tvrd(S.tma.hr.n - T.nocT() >= 2, 'hrozba bez času na odpověď');
          // uvnitř světla je klid
          tvrd(
            T.sousedni(S.tma.hr.m).some(x => !S.svit![x] || S.tma!.m[x]),
            `${S.tma.hr.m}: ohrožené město uvnitř světla`
          );
        }
      }
      // všechno, co zhaslo, se samo vrátí
      const zb = Object.keys(S.tma?.m || {});
      S.tma!.hr = undefined;
      S.tma!.od = 1e9;
      for (let den = 0; den < 16; den++) (rano(), T.denTmy([]));
      tvrd(!Object.keys(S.tma!.m).length, `nevrátilo se: ${zb}`);
    }
    if (dif || kolikS === 12)
      tab.push(
        `  obtížnost ${dif}, svítí ${String(kolikS).padStart(3)}: za 30 dní hrozí ${((hrozeb / dny) * 30).toFixed(1)}×, zhasne ${((zhaslo / dny) * 30).toFixed(1)}×, naráz nejvýš ${nej}`
      );
  }
console.log('Okraj světla:\n' + tab.join('\n'));
{
  // kdo pošle lampy, ten město udrží; kdo opraví, má hned světlo; kdo porazí pána, dostane všechno zpátky
  const d = HLAVNI.ural;
  let drzelo = 0,
    zkus = 0;
  for (let s = 0; s < 40; s++) {
    svet(d, 500 + s, 2);
    S.t = 20 * 1440 + 360;
    rozsvitK(d, 8);
    for (let i = 0; i < 40 && !S.tma?.hr; i++) (rano(), T.denTmy([]));
    if (!S.tma?.hr) continue;
    const m = S.tma.hr.m,
      V = T.posily(G);
    zkus++;
    S.store.push(mk('zarovka', 20), mk('kabel', 20));
    (V[s % 2].ok as any).fce();
    tvrd(T.ohrozene()[0].p === 100, 'po zásahu mapa neříká, že město vydrží');
    for (let i = 0; i < 3; i++) (rano(), T.denTmy([]));
    if (!S.tma.m[m]) drzelo++;
    // vypínač v ruce hráče
    T.zhasniMesto(m, 'ural');
    tvrd(!T.krajeHraji().includes(MESTO[m].kraj) || MESTO[m].kraj !== 'ural', 'zhaslému kraji hraje nástroj');
    T.vratSvetlo(m, true);
    // kdo má doma místo, k tomu pár lidí ze tmy dojde, a se světlem se vrátí domů
    const D = S.cities[d];
    D.houses['0/0'] = { ...D.houses['0/0'], el: true, top: true, byt: 10 } as any;
    const pred = D.lidi || 0;
    T.zhasniMesto(m, 'ural');
    const u = S.tma.m[m].u || 0;
    tvrd(u > 0 && D.lidi === pred + u, `ze tmy nikdo nedošel: ${u}`);
    tvrd(T.vratSvetlo(m, true) === Math.ceil(u * 0.75) && D.lidi! < pred + u && D.lidi! >= pred, 'lidé se světlem nevrátili domů');
    tvrd(!S.tma.m[m] && T.ohrozene().every(o => o.stav !== 'tma'), 'světlo se nevrátilo');
    T.zhasniMesto(m, 'ural');
    sefPadl(G, 'ural');
    tvrd(!S.tma.m[m], 'pán padl a jeho město je pořád tma');
  }
  tvrd(zkus > 20 && drzelo === zkus, `podržené město zhaslo: ${zkus - drzelo} z ${zkus}`);
}

// ——— pán kraje ———
interface Vysl {
  tydne: number;
  ubr: number;
  naj: number;
  klid: number;
}
const TB: Record<string, Vysl> = {};
let opak = 0,
  vsech = 0;
const druhu: number[] = [],
  /** jak se šance dvora mění s časem: úroveň/desetidenní */ FAZE: Record<string, [number, number]> = {};
for (const dif of [0, 1, 2])
  for (const u of [0, 1, 2, 3] as const) {
    let naj = 0,
      noci = 0,
      odr = 0,
      boju = 0;
    for (const [i, k] of KRAJE.entries()) {
      const d = HLAVNI[k.id];
      if (!PANI[k.id] || !d) continue;
      svet(d, 900 + i * 7 + u, dif);
      const c = S.cities[d];
      dvur(c, u);
      S.store.length = 0;
      S.store.push(...zasoby());
      const L: Tah[] = [];
      for (let den = 0; den < 40; den++) {
        P.denPanu();
        const noc = T.nocT(Math.floor(S.t / 1440) * 1440 + 1200),
          at = P.kdyPrijde(c, noc);
        noci++;
        if (at) {
          S.t = at;
          const { k: pk, t } = P.tahNoci(c, noc),
            D = dvorekZdalky(c);
          D.sklad = S.store;
          tvrd(pk === k.id, `${k.id}: poslal je někdo jiný`);
          tvrd(noc >= 1, 'nájezd hned první noc');
          tvrd(!jeMaly(c) || TAHY[t].maly || t === 'smecka', `${t} na malý domov`);
          tvrd(L.at(-1) !== t && L.at(-2) !== t, `${k.id}: ${t} dvakrát za sebou`);
          if (L.includes(t)) opak++;
          vsech++;
          L.push(t);
          const o = odhad(D, t),
            p = ubrani(o);
          tvrd(p >= 5 && p <= 95, 'šance mimo meze');
          tvrd(o.n === kolik(D, t) && o.n <= 16, 'počet nesedí');
          naj++;
          if (TAHY[t].jak !== 'nic') {
            boju++;
            odr += p / 100;
            const f = (FAZE[u + '/' + Math.min(3, Math.floor(den / 10))] ||= [0, 0]);
            f[0] += p;
            f[1]++;
          }
          const bylo = S.store.reduce((a, s) => a + s.n, 0),
            stroju = c.yard!.m.length;
          P.bezHrace(D, pk, t, o.n, R.ch(p / 100));
          tvrd(S.store.reduce((a, s) => a + s.n, 0) > bylo * 0.55, `${t}: přišel o víc než polovinu skladu`);
          tvrd(c.yard!.m.length >= stroju - 1, `${t}: zmizel víc než jeden stroj`);
          tvrd(P.kdyPrijde(c, noc) === 0, 'v téže noci přišli dvakrát');
          tvrd(S.pani![k.id].noc! >= noc + (t === 'posel' ? 2 : 3), 'další noc hned po téhle');
        }
        rano();
        T.denTmy([]);
        P.denVraceni([], DVUR as any, true);
        // každý den se něco vyrobí a spraví, jako u živého hráče
        for (const m of c.yard!.m) if (m.hp <= 0 && R.ch(0.5)) m.hp = 60;
        for (const m of c.yard!.m) if (m.k === 'kulomet') m.am = 400;
        for (const [x, q] of [
          ['uhli', 4],
          ['drevo', 3],
          ['tusonka', 2],
          ['ocel', 2]
        ] as [string, number][])
          S.store.push(mk(x, q));
        c.crew.forEach(q => (q.zran = 0));
      }
      druhu.push(new Set(L).size / Math.max(1, L.length));
      // koho a co odvedli, to je po týdnu zpátky
      for (let i = 0; i < 9; i++) (rano(), P.denVraceni([], DVUR as any, true));
      tvrd(!Object.values(S.pani || {}).some(x => x.ma?.length), 'někdo se nevrátil');
      tvrd(!c.crew.some(q => q.vyp === 'pan'), 'člověk zůstal pryč');
      tvrd(dayN() > 40 && has(S.store, 'tusonka') > 0, `${k.id}: po čtyřiceti dnech doma není co jíst`);
      tvrd(T.ohrozene().length === 0, 'kdo nic nerozsvítil, tomu nemá co zhasnout');
    }
    TB[dif + '/' + u] = { tydne: (naj / noci) * 7, ubr: odr / Math.max(1, boju), naj, klid: 1 - naj / noci };
  }
console.log('Nájezdy za 40 dní doma (za týden · dvůr se ubrání sám):');
for (const u of [0, 1, 2, 3])
  console.log(
    `  ${['malý byt      ', 'dvůr, 1 hlídač', '2 kulomety    ', 'pevnost       '][u]} ` +
      [0, 1, 2].map(d => `${TB[d + '/' + u].tydne.toFixed(1)}× · ${Math.round(TB[d + '/' + u].ubr * 100)} %`).join('  |  ')
  );
console.log(
  'Šance dvora po deseti dnech: ' +
    [0, 1, 2, 3]
      .map(u => [0, 1, 2, 3].map(f => (FAZE[u + '/' + f] ? Math.round(FAZE[u + '/' + f][0] / FAZE[u + '/' + f][1]) : '–')).join('/'))
      .join('  ·  ')
);
for (const dif of [0, 1, 2]) {
  tvrd(TB[dif + '/3'].ubr > TB[dif + '/2'].ubr && TB[dif + '/2'].ubr > TB[dif + '/1'].ubr, `obtížnost ${dif}: lepší obrana nepomáhá`);
  tvrd(TB[dif + '/3'].ubr > 0.7, `obtížnost ${dif}: pevnost se neubrání`);
  tvrd(TB[dif + '/1'].tydne < 2.4, `obtížnost ${dif}: nájezdů je moc`);
}
console.log(`  různých tahů mezi ${vsech} nájezdy: opakovaný jich bylo ${opak}`);
{
  // paměť: zaplacený klid, zlost, úcta, pád
  const d = HLAVNI.sever;
  svet(d, 4242, 1);
  const c = S.cities[d];
  dvur(c, 2);
  S.store.push(...zasoby());
  P.denPanu();
  const m = P.pamet('sever');
  tvrd(m.noc! >= 2 && m.noc! <= 3, 'první noc je moc brzy nebo pozdě');
  const po = (jak: P.Konec) => {
    svet(d, 4242, 1);
    dvur(S.cities[d], 2);
    S.t = 10 * 1440 + 1200;
    const x = P.pamet('sever');
    x.noc = T.nocT();
    const t = P.tahNoci(S.cities[d]).t;
    P.konecNoci(S.cities[d], 'sever', t, jak);
    return x.noc! - T.nocT();
  };
  tvrd(po('plat') > po('uspel'), 'zaplacený klid není delší');
  tvrd(po('odrazen') > po('uspel'), 'odražený pán nepotřebuje sbírat lidi');
  svet(d, 4242, 1);
  dvur(S.cities[d], 3);
  const plna = cenaSefa('sever');
  for (let i = 0; i < 4; i++) {
    S.t += 5 * 1440;
    P.nastavTah(S.cities[d], 'zvedove');
    P.konecNoci(S.cities[d], 'sever', 'zvedove', 'odrazen');
  }
  tvrd(P.chceMluvit('sever'), 'čtyřikrát pohořel a pořád nechce mluvit');
  tvrd(cenaSefa('sever') < plna, 'kdo ho odrazil, platí za smír pořád stejně');
  const vet = new Set([1, 2, 3].map(i => ((S.t += 1440 * i), P.veta('sever', 'odrazen'))));
  tvrd(vet.size > 1, 'říká pořád to samé');
  // člověk, kterého drží, se po jeho pádu vrátí
  S.cities[d].crew.push(clovek(9, 'hleda'));
  P.vzalCloveka('sever', S.cities[d].crew.at(-1)!);
  tvrd(S.cities[d].crew.at(-1)!.vyp === 'pan', 'odvedený je pořád doma');
  sefPadl(G, 'sever');
  P.denVraceni([], DVUR as any, true);
  tvrd(!S.cities[d].crew.at(-1)!.vyp, 'pán padl a člověk se nevrátil');
  let klid = true;
  for (let i = 0; i < 60; i++) {
    rano();
    P.denPanu();
    if (P.kdyPrijde(S.cities[d], T.nocT(S.t + 900))) klid = false;
  }
  tvrd(klid, 'po pádu pána chodí nájezdy dál');
  T.panPryc('neznamy');
}
// ——— první dva týdny nového hráče: nejdřív rádio a tma, pak zvědavci, a nikdy strach dvě noci po sobě kvůli ničemu ———
{
  const prvni = new Set<string>(),
    radky: string[] = [];
  for (const dif of [0, 1, 2]) {
    let napjatych = 0,
      najezdu = 0,
      her = 0;
    for (const k of KRAJE)
      for (const seed of [11, 57, 803]) {
        const m = (KRAJ as any)[k.id].start || HLAVNI[k.id];
        svet(m, seed, dif);
        const c = S.cities[m],
          noci: string[] = [];
        dvur(c, 0);
        her++;
        for (let d = 0; d < 14; d++) {
          S.t = d * 1440 + 1080;
          P.denPanu();
          if (d === 4) dvur(c, 1);
          const g: any = { raidAt: () => P.kdyPrijde(c), c, city: { sviti: false } },
            q = planNoci(g);
          noci.push(q.typ);
          if (q.typ !== 'najezd') continue;
          if (noci.filter(x => x === 'najezd').length === 1) {
            prvni.add(q.t!);
            tvrd(d >= 2 && d <= 3, `${m}/${seed}: první návštěva přišla ${d}. noc`);
            tvrd(['zvedove', 'host', 'posel'].includes(q.t!), `${m}/${seed}: první návštěva není mírná, ale ${q.t}`);
          }
          P.konecNoci(c, P.panDomova(c), q.t!, seed % 2 ? 'otocen' : 'uspel');
          tvrd(planNoci(g).typ === 'klid', `${m}/${seed}: po návštěvě přišel ještě planý poplach`);
        }
        noci.forEach((x, i) =>
          tvrd(!(x === 'plane' && noci[i - 1] && noci[i - 1] !== 'klid'), `${m}/${seed}: planý poplach hned po napjaté noci ${i}`)
        );
        napjatych += noci.filter(x => x !== 'klid').length;
        najezdu += noci.filter(x => x === 'najezd').length;
        tvrd(noci.filter(x => x === 'klid').length >= 5, `${m}/${seed}: za čtrnáct nocí jen ${noci.filter(x => x === 'klid').length} klidných`);
      }
    radky.push(`${(najezdu / her).toFixed(1)} návštěv a ${((napjatych - najezdu) / her).toFixed(1)} planých`);
  }
  console.log(`Prvních 14 nocí: ${radky.join('  |  ')}; první přichází ${[...prvni].join(', ')}`);
  tvrd(prvni.size >= 3, 'první návštěva je v každé hře stejná');
  // v kraji bez pána je opravdu klid
  svet(HLAVNI.ural, 5, 1);
  sefPadl(G, 'ural');
  let plane = 0;
  for (let d = 5; d < 105; d++) {
    S.t = d * 1440 + 1080;
    P.denPanu();
    if (planNoci({ raidAt: () => 0, c: S.cities[S.city], city: { sviti: false } } as any).typ === 'plane') plane++;
  }
  tvrd(plane < 18, `bez pána je za sto nocí ${plane} planých poplachů`);
}
// cena klidu roste s tím, co je doma, ale nikdy nezruinuje
tvrd(cenaKlidu([], 1) <= 60 && cenaKlidu(zasoby(), 10) < 500, 'klid je moc drahý');

console.log(zle ? `Noc: ${zle} chyb z ${n} kontrol` : `Noc: ${n} kontrol v pořádku`);
if (zle) process.exitCode = 1;

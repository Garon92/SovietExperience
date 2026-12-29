// Rozdělaná práce: přerušení nic nestojí, výkres patří svému výzkumu, vrácený stroj stojí doma a kdo je pryč, ten nepomáhá.
import '../../src/game/mesto';
import fs from 'node:fs';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard, vRozebranem } from '../../src/game/yard';
import { Floor } from '../../src/world/interior';
import { fk } from '../../src/game/klice';
import { POV } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { UZEL } from '../../src/data/vyroba';
import { ST5 } from '../../src/data/moc';
import { ITEMS } from '../../src/data/items';
import { semeno } from '../../src/data/mista';
import { rng } from '../../src/core/rng';
import { velikost } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { novyClovek } from '../../src/game/lide';
import { zdravy, volniTu } from '../../src/game/parta';
import { barvy, cil, davek, hotovoD, maVyz, udalost, vyndej, zacni, zarad } from '../../src/game/vyzkum';
import { vyzkumHotov } from '../../src/game/tovarna';
import { MIN_DEN } from '../../src/game/dvory';
import { dnyPryc, prestup } from '../../src/game/cestuj';
import { planCesty, zaplatCestu } from '../../src/game/doprava';
import { cetaLidi, klicTrati } from '../../src/game/koleje';
import { zapomenCesty } from '../../src/game/kudytam';
import { bezi, denVysilani, volby, vysli } from '../../src/game/vysilani';
import { zpetOkno } from '../../src/game/tahy';
import * as P from '../../src/game/pani';
import * as KA from '../../src/game/karty';
import { audio } from '../../src/audio/audio';
import { S, setS, newSave, mk, kusy, add, has, dayN, jeZam, stejnyKus, type City, type Mach, type St } from '../../src/core/state';
let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 25 && console.log('CHYBA ' + t))),
  bez = () => {};
audio.sfx = audio.scene = bez as any;
const mestoV = (id: string, seed: number, prvni = false) =>
  Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), prvni } as any);
/** Město v paměti i s dvorem, ale bez obrazu. `load` se chová jako ve hře: vymění město, dvůr a nic víc. */
function nova(id = 'vorkuta', seed = 171995) {
  setS(null as any);
  semeno(seed);
  zapomenCesty();
  const c = mestoV(id, seed, true);
  newSave(
    {
      ...{ cls: 'hornik', name: 'Z', zena: false, tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' }, rod: 'sever', str: [] },
      a: { ...POV.hornik.a }
    } as any,
    seed,
    id,
    c
  );
  S.dom = id;
  S.t = 14 * 1440 + 720;
  delete (S as any).uvod;
  Object.assign(S, { inv: [], store: [], eq: {}, parta: [], stats: {}, zamky: [], vyz: ['elektro'] });
  const city = postav(c, true);
  c.base = city.home!;
  const zpravy: string[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{ c, city, yard: new Yard(c, city), units: [], street: [], druzi: [], vzkazy: [], me: { x: 1, z: 1, play: bez }, lvl: { y: 0 } },
      ...{ e: { shake: 0, scene: { add: bez, remove: bez } }, yv: { showGhost: bez, showPlan: bez, spark: bez }, fast: 0, floor: null },
      ...{ isHome: () => S.city === S.dom, pass: bez, dress: bez, xp: bez, checkGoals: bez, solids: bez, look2: bez, fotoZnovu: bez },
      ...{ rebuild: bez, vyridUkoly: bez, lit: bez, spraviSam: () => 0, mode: 'volno', save: bez, room: () => undefined, zavedeno: bez },
      load() {
        this.c = S.cities[S.city];
        this.city = postav(this.c, S.city === S.dom);
        this.yard = new Yard(this.c, this.city);
      },
      ui: { toast: (t: string) => zpravy.push(t), busy: async () => true, hud: bez, banner: bez, float: bez, close: bez, news: bez }
    };
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  udalost.hotovo = u => vyzkumHotov(G, u);
  return { G, c, zpravy };
}
/** Postaví stroj na první místo, kam se vejde. */
function stroj(Y: Yard, k: string, dal?: (x: number, z: number) => boolean): Mach {
  for (let z = 8; z < Y.E.h - 4; z++)
    for (let x = 8; x < Y.E.w - 4; x++)
      if (!Y.why(k as any, x, z) && (!dal || dal(x, z))) {
        const m = Y.put(k as any, x, z) as Mach;
        Y.index();
        return m;
      }
  throw Error('není místo: ' + k);
}

// ——— 1. nikde se neplatí před prací, kterou jde přerušit ———
{
  const PLATI = /\b(spend|zaplat|this\.pay|G\.pay|M\.vezmi)\(/,
    PRACE = /await (this\.|G\.|ui\.)*(ui\.)?(busy|prace)\(|await prace\(/,
    soubory = (d: string): string[] =>
      fs
        .readdirSync(d, { withFileTypes: true })
        .flatMap(q => (q.isDirectory() ? soubory(d + '/' + q.name) : /\.ts$/.test(q.name) ? [d + '/' + q.name] : []));
  let praci = 0;
  for (const f of soubory('src')) {
    const L = fs.readFileSync(f, 'utf8').split('\n');
    L.forEach((r, i) => {
      if (!PRACE.test(r)) return;
      praci++;
      // zpátky k začátku téže větve: první řádek, který je odsazený míň, ji uzavírá. Větev, která skončila návratem, sem nevede
      const kde = (j: number) => L[j].search(/\S/),
        od = kde(i);
      for (let j = i - 1; j >= 0 && j > i - 40; j--) {
        if (!L[j].trim()) continue;
        if (kde(j) < od || /^\s*\} else/.test(L[j])) break;
        if (/^\s*\}/.test(L[j]) && kde(j) === od && /^\s*return\b/.test(L[j - 1])) while (kde(--j) !== od);
        over(!PLATI.test(L[j].replace(/\/\/.*/, '')), `${f}:${j + 1} platí před prací na řádku ${i + 1}`);
      }
    });
  }
  over(praci > 12, `našlo se jen ${praci} prací`);
}
// byt a stanice doopravdy: uprostřed práce je v uložené hře všechno, co tam bylo
const obsah = (L: St[]) =>
  L.map(s => s.i + s.n)
    .sort()
    .join();
for (const co of ['byt', 'stanice', 'stupeň'])
  for (const jak of ['dokončit', 'materiál zmizel', 'odešel']) {
    const { G, c } = nova(),
      h = c.base,
      kl = fk(h.b, h.sec, h.floor, h.flat);
    c.own = co === 'byt' ? [] : [kl];
    if (co === 'byt') c.base = { b: -1, sec: 0, floor: 0, flat: 0 };
    // některý byt může být zazděný: vezme se první podoba patra, kde se bydlet dá
    for (let i = 1; i < 60; i++) {
      G.floor = new Floor(G.city.blds[h.b], h.sec, h.floor, i, { kraj: 'sever' });
      if (co !== 'byt' || G.canSettle(h.b, h.sec, h.floor, h.flat) === 'ok') break;
    }
    c.stations = {};
    if (co === 'stupeň') (G.placeStation('generator'), (c.stations.generator = 1));
    // stanice počítá s nábytkem bytu; na začátku nic nestojí
    const cena: [string, number][] = co === 'byt' ? G.flatCost() : G.cenaStanice('generator');
    S.store = cena.map(([i, k]) => kusy(i, k));
    const pred = obsah(S.store),
      stav = () => JSON.stringify([c.own, c.stations, c.stan, c.puts]),
      s0 = stav();
    let uprostred = '';
    G.ui.busy = async () => {
      uprostred = obsah(S.store) + stav();
      if (jak === 'materiál zmizel') S.store.length = 0;
      if (jak === 'odešel') G.floor = null;
      return true;
    };
    if (co === 'stupeň') G.isHome = () => true;
    const v = await (co === 'byt' ? G.settle(h.flat) : G.build('generator'));
    over(uprostred === pred + s0, `${co}, ${jak}: uprostřed práce už něco chybělo nebo stálo`);
    if (jak === 'dokončit') over(v && !S.store.length && stav() !== s0, `${co}: hotová práce ${v}, zbylo ${obsah(S.store)}`);
    else {
      over(!v && stav() === s0, `${co}, ${jak}: něco vzniklo i tak`);
      if (jak === 'odešel') over(obsah(S.store) === pred, `${co}, ${jak}: materiál je pryč`);
    }
  }

// ——— 2. výkres patří výzkumu, pro který se dal ———
/** Kolik barev padlo celkem: ze skladu i ze stolů. */
const vykresu = (c: City, L: St[], i: string) =>
  has(L, i) + c.yard!.m.reduce((a, m) => a + (m.in[i] || 0) + (m.p > 0 && m.vy && barvy(UZEL[m.vy]).includes(i) ? 1 : 0), 0);
for (const kde of ['doma', 'pryč'])
  for (const fronta of [['slevarna', 'beton'], ['beton'], ['slevarna']])
    for (const zel of [0, 7, 40]) {
      const { G, c } = nova();
      if (fronta[0] === 'beton') S.vyz.push('slevarna');
      fronta.forEach(zarad);
      const Y: Yard = G.yard,
        u = stroj(Y, 'ustav', (x, z) => !Y.why('vydej', x - 1, z));
      Y.put('vydej', u.x - 1, u.z, 0, { f: 'v_cerv' } as any);
      Y.index();
      // druhý výdej na zelené, na první volné místo u ústavu
      const [ux, uz, uw, ud] = [u.x, u.z, Math.max(...Y.cells(u).map(q => q[0])) - u.x + 1, Math.max(...Y.cells(u).map(q => q[1])) - u.z + 1],
        kol = [...Array(ud)]
          .flatMap((_, i) => [
            [ux - 1, uz + i],
            [ux + uw, uz + i]
          ])
          .concat(
            [...Array(uw)].flatMap((_, i) => [
              [ux + i, uz - 1],
              [ux + i, uz + ud]
            ])
          ),
        v = kol.find(([x, z]) => !Y.why('vydej', x, z));
      over(v, 'druhý výdej se nevešel');
      if (v) Y.put('vydej', v[0], v[1], 0, { f: 'v_zel' } as any);
      Y.index();
      stroj(Y, 'sklad');
      add(S.store, mk('v_cerv', 60));
      if (zel) add(S.store, mk('v_zel', zel));
      Y.run(1, 1);
      if (kde === 'pryč') {
        S.cities.inta = mestoV('inta', 188);
        prestup(G, 'inta', S.t);
      }
      for (let i = 0; i < 4; i++) {
        const d = dayN();
        S.t += 1440;
        if (kde === 'pryč') dnyPryc(G, d);
        else Y.run(MIN_DEN * 60, 1);
      }
      const L = kde === 'doma' ? S.store : c.sklad!,
        ma = (id: string) => (maVyz(id) ? davek(UZEL[id]) : hotovoD(UZEL[id])),
        cerv = 60 - vykresu(c, L, 'v_cerv'),
        zele = zel - vykresu(c, L, 'v_zel'),
        // co stálo hotové i rozdělané: cena Slévárny a Betonu při stejném rozumu
        tC = (fronta.includes('slevarna') ? ma('slevarna') : 0) + (fronta.includes('beton') ? ma('beton') : 0),
        tZ = fronta.includes('beton') ? ma('beton') : 0,
        pop = `výzkum ${kde}, ${fronta.join('+')}, zelených ${zel}: červených ${cerv.toFixed(1)}/${tC.toFixed(1)}, zelených ${zele.toFixed(1)}/${tZ.toFixed(1)}`;
      // modul ani náhoda tu nic nepřidávají, jedna dávka je jeden výkres; na dálku se zaokrouhluje po kusech
      over(Math.abs(cerv - tC) <= 2.01 && Math.abs(zele - tZ) <= 2.01, pop);
      over(zel || !maVyz('beton'), pop + ' – Beton hotový bez zelených');
      over(!fronta.includes('slevarna') || maVyz('slevarna'), pop + ' – Slévárna se nedodělala');
      over(zel < 40 || !fronta.includes('beton') || maVyz('beton'), pop + ' – Beton se nedodělal');
    }
{
  // přepínání: dávka rozdělaná pro jeden výzkum nejde připsat druhému a výkres se neztratí
  const { G, c } = nova();
  S.vyz.push('slevarna');
  const Y: Yard = G.yard,
    m = stroj(Y, 'ustav');
  zarad('katr');
  add(S.store, mk('v_cerv', 6));
  for (let i = 0; i < 12; i++) {
    Y.naplnit(m);
    Y.run(1.5, 1);
    zacni('beton');
    (Y as any).znovu = true;
    Y.run(4, 1);
    over(!hotovoD(UZEL.beton) && !maVyz('beton'), 'přepnutí: Beton dostal dávku bez zeleného výkresu');
    vyndej('beton');
    (Y as any).znovu = true;
  }
  over(Math.abs(6 - vykresu(c, S.store, 'v_cerv') - hotovoD(UZEL.katr)) < 0.01, 'přepínání snědlo výkres');
  // rozebraný ústav vrátí i rozdělanou dávku
  m.p = 0.5;
  m.vy = 'beton';
  const L = vRozebranem(m, undefined).filter(q => q[0].startsWith('v_'));
  over(L.some(q => q[0] === 'v_zel') && L.some(q => q[0] === 'v_cerv'), 'rozebraný ústav si nechal výkresy');
}
{
  // zlevnění: co má dávek dost, je hotové hned a další výkres to nestojí
  const { G, c } = nova(),
    Y: Yard = G.yard,
    m = stroj(Y, 'ustav');
  zarad('katr');
  S.a.roz = 9;
  const d0 = davek(UZEL.katr);
  S.a.roz = 10;
  const d1 = davek(UZEL.katr);
  over(d1 < d0, 'Rozum 10 nezlevnil výzkum');
  (S.vyzP ||= {}).katr = d1 + 0.5;
  add(S.store, mk('v_cerv', 3));
  Y.naplnit(m);
  Y.run(2, 1);
  over(
    maVyz('katr') && vykresu(c, S.store, 'v_cerv') === 3,
    `zlevněný výzkum: hotový ${maVyz('katr')}, výkresů ${vykresu(c, S.store, 'v_cerv')} ze 3`
  );
  over(cil()?.id !== 'katr', 'hotový výzkum je pořád na řadě');
}

// ——— 3. stroj vykoupený na dálku stojí doma, ne tam, kde je zrovna hráč ———
for (const kde of ['doma', 'pryč', 'zabrané', 'přestěhováno'])
  for (const stary of kde === 'přestěhováno' ? [false] : [false, true]) {
    const { G, c, zpravy } = nova(),
      Y: Yard = G.yard,
      m = stroj(Y, 'pec');
    Object.assign(m, { mo: ['m_tempo'], lv: 1 });
    c.yard!.m = c.yard!.m.filter(q => q !== m);
    Y.index();
    P.vzalStroj('sever', m, 'Pec');
    if (stary) delete S.pani!.sever.ma![0].kde;
    if (kde === 'zabrané') (Y.put('pec', m.x, m.z), Y.index());
    if (kde !== 'doma') {
      S.cities.inta = mestoV('inta', 188);
      if (kde !== 'zabrané') prestup(G, 'inta', S.t);
    }
    if (kde === 'přestěhováno') ((S.cities.inta.base = G.city.home || { b: 0, sec: 0, floor: 0, flat: 0 }), (S.dom = 'inta'));
    const x = P.drzi('sever')[0],
      veta = P.vrat('sever', x, G),
      peci = (id: string) => S.cities[id].yard?.m.filter(q => q.k === 'pec').length || 0,
      dily = () => has(S.store, 'm_tempo');
    if (kde === 'pryč') {
      over(/doma/.test(veta) && !peci('inta') && !peci('vorkuta'), `vykoupený z dálky: „${veta}“`);
      over(!P.drzi('sever').length && !P.kdoDrzi(x.id) && !zpetOkno(G, 'sever', x.id), 'zaplacený stroj jde vykoupit podruhé');
      const N: string[] = [];
      P.denVraceni(N, G, false);
      over(!N.length && !peci('inta'), 'ráno se stroj objevil v cizím městě');
      G.vzkazy = [];
      prestup(G, 'vorkuta', S.t);
      over(peci('vorkuta') === 1 && /na svém místě/.test(G.vzkazy.join()), `po návratu stojí doma ${peci('vorkuta')}, zpráva ${G.vzkazy}`);
      over(S.cities.vorkuta.yard!.m.find(q => q.k === 'pec')?.mo?.[0] === 'm_tempo', 'vrácený stroj přišel o modul');
    } else if (kde === 'doma') over(peci('vorkuta') === 1 && !dily(), `doma: „${veta}“`);
    else {
      over(dily() === 1 && has(S.store, 'cihly') > 0 && peci(S.dom!) === (kde === 'zabrané' ? 1 : 0), `${kde}: „${veta}“, sklad ${obsah(S.store)}`);
    }
    over(!S.pani!.sever.ma?.length, `${kde}: pán ho má pořád v seznamu`);
    void zpravy;
  }

// ——— 4. kdo je na výpravě, v zajetí nebo leží, ten nikde nepomáhá ———
for (const [jak, f] of [
  ['doma', (_q: any) => {}],
  ['výprava', (q: any) => (q.vyp = 'pruzkum')],
  ['zajetí', (q: any) => (q.vyp = 'pan')],
  ['leží', (q: any) => (q.zran = S.t + 3000)]
] as const) {
  const { G, c } = nova(),
    q = G.novyCrew(novyClovek('vorkuta/c7', rng(7), 'sever')),
    je = jak === 'doma' ? 1 : 0;
  c.crew.push(q);
  f(q);
  over(+zdravy(q) === je && volniTu(c) === je, `${jak}: k ruce je ${volniTu(c)}`);
  over(cetaLidi('vorkuta', 'inta') === je, `${jak}: na trať jde ${cetaLidi('vorkuta', 'inta')}`);
  S.trate = [klicTrati('vorkuta', 'inta')];
  S.auta = [{ id: 'a', t: 'parni', kde: 'vorkuta', st: 100, up: [], vag: ['sluzba'], ukaz: 'parnisluzba', nak: [kusy('uhli', 90)] }] as any;
  S.store = [kusy('chleb', 20)];
  const p = planCesty(G, 'inta', S.auta![0]);
  // vlak vyjede vždycky; topí jen ten, kdo jede s hráčem a stojí na nohou, jinak je to pomalejší
  over(!p.ne && p.ruce === 1, `${jak}, zůstal doma: ${p.ne}, chybí ${p.ruce}`);
  c.crew = c.crew.filter(x => x !== q);
  S.parta.push(q);
  const s = planCesty(G, 'inta', S.auta![0]);
  over(!s.ne && !!s.ruce === !je && (je ? s.den < p.den : s.den === p.den), `${jak}, jede s sebou: ${s.ne}, chybí ${s.ruce}, ${s.den} dní`);
  S.parta = S.parta.filter(x => x !== q);
  c.crew.push(q);
  // vypnutá hra: pracuje jen ten, kdo doma doopravdy byl
  G.catchUp = bez;
  S.last = Date.now() - 12 * 36e5;
  S.store = [];
  G.offline();
  over(!!S.store.length === !!je, `${jak}: za vypnuté hry přibylo ${obsah(S.store) || 'nic'}`);
}

// ——— 5. co sežere spřežení, s tím už jídlo na cestu nepočítá ———
for (const kde of ['sklad', 'batoh', 'jiné auto', 'půl na půl', 'zamčené maso', 'zamčený chléb'])
  for (const navic of [0, 2, 6]) {
    const { G } = nova();
    S.auta = [{ id: 'a', t: 'sane', kde: 'vorkuta', st: 100, up: [], nak: [] }] as any;
    const maso = kusy('maso', 6);
    if (kde === 'batoh') S.inv = [maso];
    else if (kde === 'půl na půl') ((S.store = [kusy('maso', 3)]), (S.inv = [kusy('maso', 3)]));
    else if (kde === 'jiné auto') S.auta!.push({ id: 'b', t: 'uaz', kde: 'vorkuta', st: 100, up: [], nak: [maso] } as any);
    else S.store = [maso];
    if (navic) S.store.push(kusy('chleb', navic));
    S.zamky = kde === 'zamčené maso' ? ['maso'] : kde === 'zamčený chléb' ? ['chleb'] : [];
    const p = planCesty(G, 'pecora', S.auta![0]);
    if (!p.pal || p.pal[2] < p.pal[1]) {
      over(kde === 'zamčené maso', `sáně, ${kde}: palivo ${p.pal}`);
      continue;
    }
    const moje = () => [...S.inv, ...S.store].filter(s => ITEMS[s.i].food && !jeZam(s)).reduce((a, s) => a + s.n, 0),
      pred = moje(),
      slib = Math.min(p.mam, p.jidlo);
    over(p.mam >= 0 && p.mam <= pred, `sáně, ${kde}+${navic}: plán ${p.mam} z ${pred}`);
    S.food = 100;
    zaplatCestu(G, p);
    const snedl = pred - moje() - (kde === 'jiné auto' || kde === 'zamčené maso' ? 0 : p.pal[1]);
    over(snedl === slib, `sáně, ${kde}+${navic}: slíbeno ${slib} porcí, snědeno ${snedl}`);
  }

// ——— 6. slíbený pomocník dojde, i když je hráč na cestě ———
for (const cesta of [0, 1, 2, 4, 9]) {
  const { G, c } = nova();
  S.moc!.st.push({ id: 'vysilac', m: 'vorkuta', hotovo: true } as any);
  S.store = [kusy('chleb', 200), kusy('uhli', 200)];
  S.t = 15 * 1440 + 19 * 60;
  const v = volby('doma').find(q => q.id === 'ruce');
  over(!!v && !v.ne, 'výzva nejde vyslat: ' + v?.ne);
  vysli(G, 'ruce', 'doma');
  const slib = S.vys!.ruce!;
  over(slib > dayN(), 'výzva nic neslíbila');
  if (cesta) {
    S.cities.inta = mestoV('inta', 188);
    prestup(G, 'inta', S.t);
    const d = dayN();
    S.t += cesta * 1440;
    dnyPryc(G, d);
  }
  const doma = () => c.crew.length + (c.lidi || 0);
  if (dayN() < slib) {
    over(!!S.vys!.ruce && bezi().length > 0 && !!volby('doma').find(q => q.id === 'ruce')?.ne, `cesta ${cesta}: slib není vidět nebo jde přepsat`);
    while (dayN() < slib) ((S.t += 1440), denVysilani(G, []));
  }
  over(doma() === 1 && !S.vys!.ruce, `cesta ${cesta} dní: doma je ${doma()}, slib ${S.vys!.ruce}`);
}

// ——— 7. dvě jídla v ešusu jsou dvě různé věci ———
{
  nova();
  const jidlo = (r: string): St => ({ ...kusy('esus', 1), u: [r, 1] }) as any,
    a = jidlo('gulas'),
    b = jidlo('rybi');
  over(stejnyKus(a, jidlo('gulas')) && !stejnyKus(a, b), 'dvě různá jídla platí za jedno');
  for (const batoh of [
    [a, b],
    [b, a]
  ])
    for (const [moje, zbyde] of [
      [a, 'rybi'],
      [b, 'gulas']
    ] as const) {
      S.inv = batoh.map(s => ({ ...s }));
      const p: any = { n: { rub: 0, goods: batoh.map(s => ({ ...s })), hot: {} }, c: {} },
        z: any = { id: 'vec', jeho: { ...moje }, moje: { ...moje } };
      over(KA.vloz(p, z), 'vklad s jídlem neprošel');
      over(z.moje.u[0] === moje.u![0] && S.inv.length === 1 && S.inv[0].u![0] === zbyde, 'na stůl šlo jiné moje jídlo');
      over(z.jeho.u[0] === moje.u![0] && p.n.goods.length === 1 && p.n.goods[0].u[0] === zbyde, 'na stůl šlo jiné jeho jídlo');
    }
}
console.log(zle ? `rozdělané: ${zle} chyb z ${n}` : `rozdělané v pořádku: ${n} situací`);
if (zle) process.exit(1);

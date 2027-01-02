// Doma a na ulici ve skutečné hře: stanice opravená po někom cizím, její zásuvky, palandy, které zůstanou ve starém domově, první oheň
// a chůze, kterou přeruší okno, náklad, plížení nebo vlastní plot.
// Pouští se: node tools/build.mjs --robot && node tools/test/doma.mjs
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=4242&kraj=sever&q=0`, {
    w: 1200,
    h: 760,
    limit: 100000,
    jenTohle: true
  });
/** Běží uvnitř hry. */
async function uvnitr() {
  const { G, ui, T, SPD } = se,
    { STAN, ZARID, MOJEU } = T,
    vady = [],
    plati = (co, v, x) => v || vady.push(co + (x === undefined ? '' : ' ' + JSON.stringify(x))),
    kus = (i, n) => ({ i, n, q: se.IT(i).q || 0 }),
    volno = () => {
      ui.cur && ui.close(true);
      G.mode = 'volno';
      G.lock = false;
    },
    vloz = L => (se.S.store = (L || []).map(([i, n]) => kus(i, n))),
    toasty = [];
  ui.busy = async () => true;
  ui.situace = async () => {};
  ui.level = () => {};
  const toast = ui.toast.bind(ui);
  ui.toast = (t, ...z) => (toasty.push(String(t)), toast(t, ...z));
  SPD.sim = true;
  delete se.S.uvod;
  se.S.goals.uvod = 1;
  se.S.parta = [];
  G.c.crew = [];
  ZARID.priprav(G);
  volno();
  const zaklad = JSON.stringify(se.S),
    /** Nová hra ze stejného začátku. */
    znovu = (z = zaklad) => {
      volno();
      T.nacti(z);
      volno();
      Object.assign(se.S, z === zaklad ? { t: 720, inv: [], store: [], eq: {}, rub: 0 } : {});
      return se.S;
    },
    uloz = () => znovu(JSON.stringify(se.S)),
    bedna = kind => G.lvl.boxes.find(b => b.kind === kind && G.isStore(b)),
    postav = async id => {
      vloz(G.cenaStanice(id));
      const ok = await G.build(id);
      volno();
      return ok;
    },
    /** Prázdný byt v Intě, kde tenhle kus po někom zůstal. Město se s verzemi přestavuje, proto se hledá. */
    bytS = k => {
      znovu();
      T.objev('inta');
      T.prestup(G, 'inta', se.S.city);
      for (const { b, sec } of G.city.entries)
        for (let f = 0; f < G.city.blds[b].floors; f++)
          for (const n of [1, 2]) {
            if (!G.city.blds[b].kind.startsWith('p') || G.occ(b, sec, f, n) !== 'nic') continue;
            G.enterFloor(b, sec, f, 'zpet', { x: 0, z: 0 });
            if (G.floor.puts.some(q => q.k === k && G.floor.rooms[q.room]?.flat === n)) return [b, sec, f, n];
          }
      throw Error('v Intě není volný byt, kde stojí ' + k);
    },
    /** Zabydlí se v Intě v bytě, kde už něco z výbavy stojí. */
    inta = async (b, s, f, n) => {
      znovu();
      se.S.dom = se.S.city;
      T.objev('inta');
      T.prestup(G, 'inta', se.S.city);
      G.enterFloor(b, s, f, 'zpet', { x: 0, z: 0 });
      volno();
      const m = G.floor.rooms
        .filter(r => r.flat === n)
        .flatMap(r => r.cells)
        .find(c => G.lvl.free(...c));
      G.me.at(...m);
      se.S.inv = G.flatCost().map(([i, n]) => kus(i, n));
      plati(`Inta ${b}/${s}/${f}/${n}: nejde se zabydlet`, await G.settle(n));
      volno();
    },
    /** Domov je od teď jinde: co bylo ve starém, v něm zůstane do posledního kusu. */
    jinam = () => {
      const c = G.c,
        pred = JSON.stringify([c.puts, c.boxes, c.stations, c.komora]);
      T.OS.staneSeDomovem(G.c);
      se.S.parta = [];
      plati('nový domov nejde', se.cesta.steh.daSeBydlet('vorkuta'));
      T.prestup(G, 'vorkuta', 'inta');
      plati('ve Vorkutě nejde bydlet: ' + se.cesta.steh.tadyNe(G), se.cesta.steh.zacniTady(G) && se.S.dom === 'vorkuta');
      plati('starý byt se změnil', JSON.stringify([c.puts, c.boxes, c.stations, c.komora]) === pred);
      volno();
    },
    kusu = (id, k) => {
      const c = se.S.cities[id];
      return c.own.flatMap(b => c.puts[b] || []).filter(q => q.k === k).length + (c.komora || []).filter(q => q.k === k).length;
    },
    /** Kolik toho je ve všech skladech, zásuvkách a v batohu. */
    vsude = i =>
      [se.S.store, se.S.inv, ...Object.values(se.S.cities).flatMap(c => [...(c.id === se.S.city ? [] : [c.sklad || []]), ...Object.values(c.boxes)])]
        .flat()
        .reduce((a, s) => a + (s.i === i ? s.n : 0), 0);

  // ——— první kamna ———
  {
    znovu();
    const cena = JSON.stringify(G.cenaStanice('kamna'));
    plati('úkol chce na kamna něco jiného než karta', JSON.stringify(G.naUkol('kamna')) === cena, [G.naUkol('kamna'), cena]);
    vloz(G.cenaStanice('kamna'));
    plati('se vším na opravu pořád něco chybí', !G.chybiNa('kamna').length, G.chybiNa('kamna'));
    G.naUlici(G.city.start, 0);
    plati('z ulice chtějí kamna víc než doma', JSON.stringify(G.naUkol('kamna')) === cena, G.naUkol('kamna'));
    znovu();
    vloz(G.cenaStanice('kamna'));
    plati('kamna nejdou opravit', await G.build('kamna'));
    G.checkGoals();
    plati('opravená studená kamna splnila „Zatop“', !se.S.goals.kamna);
    plati('kamnům bez paliva se neradí dřevo', JSON.stringify(G.naUkol('kamna')) === '[["drevo",1]]', G.naUkol('kamna'));
    vloz([['drevo', 2]]);
    plati('s dřevem doma ještě něco chybí', !G.naUkol('kamna').length);
    volno();
    const rada = T.kamUkol(ui, 'kamna');
    rada?.f();
    const cesta = G.me.path.length;
    for (let i = 0; i < 900 && G.me.path.length; i++) G.update(0.05);
    for (let i = 0; i < 4; i++) G.update(0.05);
    G.checkGoals();
    plati('rada u kamen nezatopila', STAN.hori(G) && se.S.goals.kamna, [rada?.t, cesta, STAN.hori(G), se.S.goals.kamna, toasty.slice(-2), G.mode]);
    uloz();
    plati('po načtení úkol zase visí', !!se.S.goals.kamna);
  }
  // ——— co se dá prohledat ———
  {
    znovu();
    plati('ponk nejde postavit', await postav('ponk'));
    const b = bedna('ponk');
    plati('nový ponk se hlásí jako neprohledaný', b && G.empty(b) && !G.neprohledana(b));
    for (const x of G.lvl.boxes.filter(x => G.isStore(x))) plati('prázdné se má prohledávat: ' + x.id, !(G.empty(x) && G.neprohledana(x)));
    // k ponku nejblíž: rada na skříně ho musí přeskočit
    const u = G.boxTiles(b).flatMap(([x, z]) => [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]).find(c => G.lvl.free(...c)); // prettier-ignore
    G.me.at(...u);
    const pred = G.lvl.boxes.filter(x => G.opened(x)).length;
    T.kamUkol(ui, 'krabice')?.f();
    for (let i = 0; i < 900 && G.me.path.length; i++) G.update(0.05);
    await new Promise(r => setTimeout(r, 30));
    plati('rada na skříně otevřela batoh u ponku', ui.cur !== 'bag', ui.cur);
    plati('rada na skříně nic neotevřela', G.lvl.boxes.filter(x => G.opened(x)).length === pred + 1);
    volno();
  }
  // ——— ponk po někom cizím ———
  const SPONKEM = bytS('ponk'),
    SESTROJEM = bytS('siciak');
  for (const kdy of ['hned', 'po načtení', 'po přestavění']) {
    await inta(...SPONKEM);
    let b = bedna('ponk');
    plati('v bytě není ponk', !!b);
    if (!b) break;
    plati('nejde opravit', await postav('ponk'));
    if (kdy === 'po načtení') uloz();
    b = bedna('ponk');
    if (kdy === 'po přestavění') {
      const v = ZARID.zvedni(
        G,
        G.floor.puts.find(q => q.k === 'ponk')
      );
      ZARID.vratNaMisto(G.c, v);
      G.rebuild();
      b = bedna('ponk');
    }
    plati(`opravený ponk (${kdy}) už nejde prohledat`, G.neprohledana(b));
  }
  for (const [byt, kind, id] of [
    [SPONKEM, 'ponk', 'ponk'],
    [SESTROJEM, 'siciak', 'sici']
  ]) {
    await inta(...byt);
    const b = bedna(kind);
    if (!b) {
      plati('v bytě chybí ' + kind, false);
      continue;
    }
    G.c.boxes[b.id] = [kus('latka', 3), kus('med', 2)];
    // starší hra: opravený kus zůstal zapsaný jako rozbitý
    plati('nejde zprovoznit ' + id, await postav(id));
    const q = G.c.puts[STAN.kdeStoji(G.c, id)].findLast(q => q.k === kind);
    plati(id + ': po opravě je pořád rozbité', !q.broken);
    q.broken = true;
    uloz();
    plati(id + ': starší hra zůstala s rozbitým kusem', !G.c.puts[STAN.kdeStoji(G.c, id)].findLast(q => q.k === kind).broken);
    vloz([]);
    const pred = [vsude('latka'), vsude('med')];
    jinam();
    plati(id + ': věci ze zásuvek se ztratily', vsude('latka') === pred[0] && vsude('med') === pred[1], [pred, vsude('latka'), vsude('med')]);
    plati(id + ': věci ze zásuvek přijely samy', !se.S.store.some(s => s.i === 'med' || s.i === 'latka'));
    uloz();
    plati(id + ': po načtení se věci ze zásuvek ztratily', vsude('med') === pred[1]);
  }
  {
    // pozice, kde se to už stalo: zásuvky zůstaly na patře bez ponku
    znovu();
    const id = `${G.lvl.id}:ponk1,1`;
    G.c.boxes[id] = [kus('soucastky', 4)];
    uloz();
    plati('ztracené zásuvky ze starší hry se nevrátily', !G.c.boxes[id] && vsude('soucastky') === 4 && se.S.store.some(s => s.i === 'soucastky'));
  }
  // ——— palandy ———
  for (const stupen of [1, 2]) {
    await inta(...SPONKEM);
    // čtyři palandy, které tu nechal někdo před hráčem
    for (const q of G.c.puts[G.c.own[0]].filter(q => q.k !== 'ponk').slice(0, 4)) q.k = 'palanda';
    G.rebuild();
    const bylo = kusu('inta', 'palanda');
    plati('v bytě nejsou čtyři palandy', bylo === 4, bylo);
    for (let i = 0; i < stupen; i++) plati('palanda nejde postavit', await postav('palanda'));
    const kde = [kusu('inta', 'palanda'), kusu('vorkuta', 'palanda')].join();
    jinam();
    plati(`palandy ${stupen}. stupně se při změně domova hnuly`, [kusu('inta', 'palanda'), kusu('vorkuta', 'palanda')].join() === kde, kde);
    uloz();
    plati(`palandy ${stupen}. stupně se po načtení změnily`, [kusu('inta', 'palanda'), kusu('vorkuta', 'palanda')].join() === kde, kde);
  }

  // ——— jaké pravidlo v domě platí, je vidět na jeho kartě ———
  {
    znovu();
    const D = G.city.entries.slice(0, 4).map(e => G.house(e.b, e.sec)),
      karty = () => [...document.querySelectorAll('.obk')].map(k => k.querySelector('.obpr')?.innerText.replace(/\s+/g, ' ').trim() || ''),
      mesto = () => document.querySelector('.obpm')?.innerText.replace(/\s+/g, ' ') || '';
    for (const h of Object.values(G.c.houses)) delete h.my;
    D.forEach((h, i) => Object.assign(h, { mine: true, my: ['ucit', 'ucit', 'topit', undefined][i] }));
    delete G.c.prav;
    ui.base('domy');
    const K = karty();
    plati(
      'karty domů neříkají, co v nich platí',
      ['Děti se učí zkušenosti +12 %', 'Topí se všem teplo +3°', 'Bez pravidla'].every(t => K.some(k => k.includes(t))),
      K
    );
    plati('součet za město nesedí', /Děti se učí 2× zkušenosti \+24 %/.test(mesto()) && /Topí se všem 1× teplo \+3°/.test(mesto()), mesto());
    const i = K.findIndex(k => k.includes('Bez pravidla'));
    document.querySelectorAll('.obk')[i].querySelector('.obpr').click();
    plati('výběr neříká, kde už pravidlo platí', /máš v 2 domech/.test(document.querySelector('#wn [data-r="ucit"]')?.innerText || ''));
    document.querySelector('#wn [data-r="ucit"]')?.click();
    plati('nové pravidlo na kartě není', /Děti se učí/.test(karty()[i] || '') && /Děti se učí 3× zkušenosti \+36 %/.test(mesto()), [
      karty()[i],
      mesto()
    ]);
    volno();
  }
  // ——— celý batoh do skladu jedním klikem ———
  {
    znovu();
    const V = [['drevo', 12], ['chleb', 4], ['obvaz', 2], ['naboje9', 20], ['ocel', 3]], // prettier-ignore
      kolik = L => V.map(([i]) => L.reduce((a, s) => a + (s.i === i ? s.n : 0), 0)).join(),
      klik = q => document.querySelector('.btv ' + q)?.click();
    se.S.inv = V.map(([i, n]) => kus(i, n));
    se.S.eq = { hlava: { i: 'usanka', n: 1, q: 0 } };
    vloz([['drevo', 5]]);
    ui.bag();
    klik('[data-c="jidlo"]');
    klik('[data-vse]');
    plati('s vybraným jídlem se uklidilo i něco jiného', kolik(se.S.inv) === '12,0,2,20,3' && kolik(se.S.store) === '5,4,0,0,0', [
      kolik(se.S.inv),
      kolik(se.S.store)
    ]);
    klik('[data-c=""]');
    klik('[data-vse]');
    plati('batoh se neuklidil celý', !se.S.inv.length && kolik(se.S.store) === '17,4,2,20,3', [kolik(se.S.inv), kolik(se.S.store)]);
    plati('uklidilo se i to, co je na sobě', se.S.eq.hlava?.i === 'usanka');
    plati('prázdný batoh jde uklízet znovu', document.querySelector('.btv [data-vse]')?.disabled);
    volno();
  }
  // ——— co jídlo udělá, je vidět už na receptu ———
  {
    znovu();
    plati('kamna nejdou opravit', await postav('kamna'));
    vloz([['drevo', 20], ['maso', 6], ['ryze', 6], ['cesnek', 6]]); // prettier-ignore
    se.S.hrnec = ['harco'];
    ui.hrnec(['maso', 'ryze', 'cesnek']);
    const cislo = q => +(document.querySelector(q)?.textContent.match(/\+(\d+)/)?.[1] || 0),
      slib = cislo('.hr .vs .uc span'),
      vSeznamu = cislo('.hr .za [data-j="harco"] .udl span');
    document.querySelector('.hr [data-va="1"]')?.click();
    const e = se.S.inv.find(s => s.i === 'esus');
    se.S.food = 5;
    plati('uvařené jídlo nejde sníst', e && G.use(e));
    plati('jídlo zasytí jinak, než slíbil recept', slib > 20 && slib === vSeznamu && Math.round(se.S.food) - 5 === slib, [
      slib,
      vSeznamu,
      se.S.food - 5
    ]);
    volno();
    ui.dilna('vyrob', undefined, undefined, 'chleb');
    const chleb = cislo('.dw .de .udl span');
    volno();
    se.S.food = 5;
    se.S.inv = [kus('chleb', 1)];
    G.use(se.S.inv[0]);
    plati('chleba zasytí jinak, než píše dílna', chleb > 5 && Math.round(se.S.food) - 5 === chleb, [chleb, se.S.food - 5]);
    volno();
  }

  // ——— na ulici ———
  znovu();
  Object.assign(se.S, { dom: se.S.city, lvl: 6, nrg: 90, boots: true, dif: 1 });
  G.naUlici(G.city.start, 0);
  volno();
  G.units = [];
  const m = G.me,
    L = G.lvl;
  let X = 0,
    Z = 0;
  for (let z = 20; z < L.h - 20 && !X; z++)
    for (let x = 20; x < L.w - 30 && !X; x++) {
      let ok = !G.yard.inZone(x, z);
      for (let i = -1; i <= 16 && ok; i++) ok = L.free(x + i, z) && L.free(x + i, z + 1);
      if (ok) [X, Z] = [x, z];
    }
  plati('není kde chodit', X > 0);
  const krok = (n, dt = 0.04) => {
      for (let i = 0; i < n; i++) G.update(dt);
    },
    odnova = () => {
      volno();
      G.plizi = m.pliz = false;
      m.at(X, Z);
      m.path = [];
      G.goalAct = null;
      Object.assign(se.S, { nrg: 90, t: 720, inv: [], eq: {} });
      krok(6);
    },
    souvisla = () => m.path.every((q, i) => {
      const a = m.path[i - 1] || [m.x, m.z];
      return Math.max(Math.abs(q[0] - a[0]), Math.abs(q[1] - a[1])) <= 1;
    }); // prettier-ignore
  SPD.sim = false;
  // nový cíl z otevřeného okna: ze staré cesty nezbude nic
  for (const okno of ['mesto', 'bag', 'base']) {
    odnova();
    G.walk(X + 12, Z, true);
    krok(2);
    okno === 'mesto' ? ui.map('mesto') : ui[okno]();
    krok(9);
    let dosel = 0;
    const cil = G.city.entries.map(e => e.out).find(c => (L.mine(() => L.path([m.x, m.z], c)) || []).length > 40);
    ui.close();
    G.act(cil, false, () => (dosel = 1), true);
    krok(1);
    plati(`${okno}: nová cesta navázala na starou`, souvisla() && m.path.at(-1)?.join() === cil.join(), [m.path.at(-1), cil]);
    for (let i = 0; i < 4000 && m.path.length; i++) G.update(0.04);
    krok(3);
    plati(`${okno}: na místo se nedošlo`, dosel && m.x === cil[0] && m.z === cil[1], [m.x, m.z, cil]);
    // zavřené okno bez nového cíle: jde se dál
    odnova();
    G.walk(X + 12, Z, true);
    krok(2);
    okno === 'mesto' ? ui.map('mesto') : ui[okno]();
    krok(9);
    const stoji = m.path.length;
    ui.close();
    krok(400);
    plati(`${okno}: po zavření se nedošlo, kam se šlo`, stoji < 2 && m.x === X + 12 && m.z === Z, [stoji, m.x, m.z]);
  }
  // kdo doběhl, stojí: plížení se chytí hned
  odnova();
  G.walk(X + 1, Z, true);
  krok(25);
  plati('doběhnutá postava pořád běží', !m.run && !m.path.length);
  await p_klavesa('c');
  krok(6);
  plati('po doběhnutí se nejde přikrčit', G.plizi && m.pliz && !m.run, [G.plizi, m.pliz, m.run]);
  // náklad a krosna
  odnova();
  se.S.eq.zada = { i: 'krosna', n: 1, q: 1 };
  se.S.inv = [kus('obili', Math.floor(se.maxKg()) - 1)];
  G.walk(X + 14, Z, true);
  krok(2);
  const rychle = m.spd;
  ui.bag();
  krok(9);
  delete se.S.eq.zada;
  ui.close();
  krok(2);
  plati('bez krosny běží dál, jako by ji měl', m.path.length > 3 && !m.run && m.spd < rychle && Math.abs(m.spd - G.speed(false)) < 0.01, [
    rychle,
    m.spd
  ]);
  odnova();
  se.S.inv = [kus('obili', Math.ceil(se.maxKg() * 1.8))];
  const R = [];
  for (const run of [false, true]) {
    m.at(X, Z);
    G.walk(X + 6, Z, run);
    R.push([m.run, m.spd]);
    m.path = [];
    G.rozbehni(run);
    R.push([m.run, m.spd]);
  }
  plati(
    'přetížený běží jinak myší a jinak klávesou',
    R.every(r => r.join() === R[0].join()),
    R
  );
  G.plizi = true;
  const Q = [false, true].map(run => {
    m.at(X, Z);
    G.walk(X + 6, Z, run);
    return m.spd;
  });
  plati('přetížený se se Shiftem plíží rychleji', Q[0] === Q[1] && Q[0] < R[0][1], [Q, R[0]]);
  odnova();
  // vlastní plot kolem dokola: hráč ho přeleze, a tak to má říct i mapa a odhad cesty
  {
    const e = MOJEU.dvereU(G.c, G.city),
      Y = G.yard,
      M = [...Array(400).keys()]
        .map(i => [e[0] + (i % 20) - 10, e[1] + Math.floor(i / 20) - 10])
        .find(([x, z]) => {
          const O = [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]; // prettier-ignore
          return (
            Math.hypot(x - e[0], z - e[1]) > 4 &&
            L.free(x, z) &&
            O.every(o => !Y.why('plot', ...o, 0, () => true)) &&
            (L.mine(() => L.path([x, z], e)) || []).length
          );
        });
    plati('není kde stavět plot', !!M);
    if (M) {
      m.at(...M);
      const domu = [G.c.base.b, G.c.base.sec, G.c.base.floor, G.c.base.flat].join('/'),
        pred = T.chuzeMin(G, domu);
      for (const o of [[M[0] + 1, M[1]], [M[0] - 1, M[1]], [M[0], M[1] + 1], [M[0], M[1] - 1]]) Y.put('plot', ...o); // prettier-ignore
      G.solids();
      plati('za vlastním plotem mapa neví, jak je to daleko', pred > 0 && T.chuzeMin(G, domu) === pred, [pred, T.chuzeMin(G, domu)]);
      plati(
        'vlastní plot hráče nepustí',
        G.act(e, false, () => {})
      );
      Y.y.m = Y.y.m.filter(q => q.k !== 'plot');
      G.solids();
    }
  }
  // stromy nesmí zavřít cestu domů tomu, kdo je sází
  odnova();
  {
    const e = MOJEU.dvereU(G.c, G.city),
      O = ([x, z]) => [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]], // prettier-ignore
      M = [...Array(2500).keys()]
        .map(i => [e[0] + (i % 50) - 25, e[1] + Math.floor(i / 50) - 25])
        .sort((a, b) => Math.hypot(a[0] - e[0], a[1] - e[1]) - Math.hypot(b[0] - e[0], b[1] - e[1]))
        .find(
          c =>
            Math.hypot(c[0] - e[0], c[1] - e[1]) > 4 &&
            L.free(...c) &&
            O(c).every(o => L.free(...o) && !MOJEU.smiU(G, 'briza', o[0] + 0.5, o[1] + 0.5, 0)) &&
            (L.mine(() => L.path(c, e)) || []).length
        );
    plati('není kde sázet', !!M);
    if (M) {
      m.at(...M);
      se.S.inv = [kus('drevo', 60), kus('lano', 9)];
      const V = O(M).map(([a, b]) => {
        const ne = MOJEU.zahradi(G, 'briza', a + 0.5, b + 0.5, 0);
        if (!ne) (MOJEU.polozU(G, { k: 'briza', novy: true, seed: 904 }, a + 0.5, b + 0.5, 0), G.pass(21));
        return ne;
      });
      plati('stromy zavřely hráče na jednom políčku', V.slice(0, 3).every(v => !v) && !!V[3] && G.act(e, false, () => {}), V);
    }
  }
  // ═════════ parťák na zavolání počká: nesejdou se na jedné dlaždici a po řeči jde zase s hráčem ═════════
  {
    znovu();
    volno();
    const q = G.novyCrew(null),
      m = G.me,
      L = G.lvl;
    se.S.parta = [q];
    G.oblecParty();
    T.druzinaSem(G);
    const u = G.druzi.find(u => u.crew === q);
    plati('parťák nepřišel', !!u);
    if (u)
      for (const daleko of [6, 9, 12]) {
        volno();
        const C = [...Array(3600).keys()]
          .map(i => [m.x + (i % 60) - 30, m.z + Math.floor(i / 60) - 30])
          .find(c => L.free(...c) && Math.round(Math.hypot(c[0] - m.x, c[1] - m.z)) === daleko && (L.path([m.x, m.z], c) || []).length === daleko);
        if (!C) continue;
        u.at(...C);
        // vyšel hráči naproti
        for (let i = 0; i < 3; i++) G.update(0.05);
        G.talk(u);
        for (let i = 0; i < 900 && !ui.cur; i++) G.update(0.05);
        plati(`na ${daleko} kroků: řeč nezačala`, ui.cur === 'talk');
        plati(`na ${daleko} kroků: stojí na sobě`, u.dist(m) >= 1, [u.x, u.z, m.x, m.z]);
        volno();
        // hráč odejde a parťák jde zase za ním
        const pryc = C.map((v, i) => (i ? m.z : m.x) - (v - (i ? m.z : m.x)));
        if (!G.act(pryc, true, () => {})) continue;
        for (let i = 0; i < 1500 && (m.path.length || u.path.length || u.dist(m) > 4); i++) G.update(0.05);
        plati(`na ${daleko} kroků: po řeči zůstal stát`, u.dist(m) <= 4, [u.x, u.z, m.x, m.z]);
      }
  }
  return vady;
  async function p_klavesa(k) {
    for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { key: k, code: 'Key' + k.toUpperCase(), bubbles: true }));
  }
}
let vady = [];
try {
  await p.until('!!(window.se && se.G && se.G.me && se.S?.cities && !se.G.lock)', 60000);
  await p.eval('window.bezOken = 1; se.ui.cur && se.ui.close(); 1');
  await p.eval(`window.vys = null; (${uvnitr})().then(v => (window.vys = v), e => (window.vys = ['spadlo to: ' + (e.stack || e)])); 1`);
  await p.until('!!window.vys', 80000);
  vady = await p.eval('window.vys');
  const l = p.logs.find(l => /CHYBA|Uncaught/.test(l));
  if (l) vady.push('chyba v konzoli: ' + l);
} catch (e) {
  vady.push('spadlo to: ' + e.message);
} finally {
  await p.close();
}
console.log(vady.length ? `${vady.length} vad\n  ` + vady.join('\n  ') : 'doma i na ulici v pořádku');
process.exit(vady.length ? 1 : 0);

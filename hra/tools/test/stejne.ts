// Co hra slíbí před cestou, to platí i na ní: jídlo, kamna, kolejnice, výstroj. Kdo po hráči střílí, toho nesetřásl, a kdo u něj bydlí, ten je jen jeden.
import { boj, druhe, kolej, konec, nova, osoba, over, pocet, text } from './svet';
import { Hra } from '../../src/game/base';
import * as D from '../../src/game/doprava';
import * as N from '../../src/game/naklad';
import { porceLidi } from '../../src/game/domov';
import * as V from '../../src/game/souprava';
import { nastup, rozjed } from '../../src/game/jizda-vlaku';
import { zatop, hori } from '../../src/game/stanice';
import { kJidlu } from '../../src/game/paluba';
import { cimZaplatit } from '../../src/game/koleje';
import { volnoNa } from '../../src/game/obchod';
import { objem } from '../../src/data/zbozi';
import { bydliDoma, denLidi, svedci, tikLidi, vratPozvane, znamyVBoji } from '../../src/game/osudy';
import { odnesRanu, zbylaRana, zivoty } from '../../src/game/parta';
import { novyCrew } from '../../src/game/domov';
import { novyClovek } from '../../src/game/lide';
import * as Di from '../../src/game/dilna';
import { slozky } from '../../src/game/hrnec';
import { samo } from '../../src/game/samo';
import { DOSAH_HODU } from '../../src/data/boj';
import { dejUc, ucTik } from '../../src/game/ucinky';
import { JIDLA } from '../../src/data/kuchyne';
import { RECEPTY } from '../../src/data/kraft';
import { VAG } from '../../src/data/vagony';
import { FOES } from '../../src/data/rules';
import { ITEMS } from '../../src/data/items';
import { Level } from '../../src/world/level';
import { rng } from '../../src/core/rng';
import { S, has, kg, kusy, maxKg, mk, vahaKs, zamkni } from '../../src/core/state';

const bez = () => {},
  /** jeden krok automatického boje, i s čekáním */ sam = async (f: any) => {
    samo(f);
    while (f.krokuje) await new Promise(r => setTimeout(r, 1));
  },
  KAMNA = VAG.sluzba.st?.kamna ? 'sluzba' : Object.keys(VAG).find(v => VAG[v].st?.kamna)!,
  /** hráč doma u stolu, na kterém jde všechno */
  doma = (G: any) => {
    const [b, sec, f] = G.c.own[0].split('/').map(Number);
    G.c.stations = Object.fromEntries(['ponk', 'sici', 'lekar', 'zbrojnice'].map(k => [k, 3]));
    Object.assign(G, { isHome: () => true, floor: { b: { id: b }, sec, f } });
    Object.assign(S, { umi: ['mecDilna'], str: [], dov: Object.fromEntries(Object.keys(S.dov).map(k => [k, 100])) });
  },
  /** vlak ve Vorkutě a hráč doma, bez topiče i bez zásob */
  vlak = (nak: any[], vag = [KAMNA]) => {
    const q = kolej('vorkuta', vag);
    S.parta = [];
    q.a.nak = nak;
    Object.assign(S, { inv: [], store: [], umi: [], uvnitr: 1, food: 60, water: 90, warm: 90, nrg: 90, hp: 90 });
    return q;
  };

(async () => {
  // ═════════ cesty 1. a 2. vaří se jen na tom, co kotel nespálí, a na kamnech, která ještě hoří ═════════
  {
    const { G, a } = vlak([kusy('uhli', 240)]);
    const treba = D.planCesty(G, 'pecora', a, 'vorkuta').pal![1];
    for (const navic of [-1, 0, 1, 5])
      for (const drev of [0, 1])
        for (const doma of [0, 12]) {
          const { G, a } = vlak([kusy('uhli', treba + navic), kusy('brambory', 2), ...(drev ? [kusy('drevo', drev)] : [])]);
          if (doma) S.store = [kusy('tusonka', doma)];
          const c = D.planCesty(G, 'pecora', a, 'vorkuta'),
            nal = D.nalozit(a, c),
            zbude = navic > 0 || (navic === 0 && drev > 0),
            kdo = `uhlí ${navic} navíc, dřeva ${drev}, doma konzerv ${doma}`,
            konz = nal.L.find(q => q[0] === 'tusonka')?.[1] || 0;
          if (navic < 0 && !drev) continue;
          if (navic < 0) {
            // dřevo dohoří v kotli místo uhlí
            over(
              !N.variVlak(a, [
                ['uhli', treba - 1],
                ['drevo', 1]
              ]),
              `${kdo}: vaří se na dřevě, které je v kotli`
            );
            continue;
          }
          const slibi = D.porciVeVlaku(a, nal.L, c);
          over(slibi === (zbude ? 2 : 0) + konz, `${kdo}: slíbí ${slibi} porcí, konzerv naloží ${konz}`);
          over(D.porciNavic(a, c, nal.L) === (zbude ? 0 : 2), `${kdo}: co se nesní, ${D.porciNavic(a, c, nal.L)}`);
          over(!doma || slibi >= c.jidlo, `${kdo}: doma jídlo je, a naloží se ${slibi} z ${c.jidlo}`);
          D.naloz(a, nal.L);
          over(nastup(G, a), `${kdo}: nenastoupí`);
          const c2 = D.planCesty(G, 'pecora', a, 'vorkuta');
          over(D.porciVeVlaku(a, [], c2) === slibi, `${kdo}: na nádraží ${slibi} porcí, uvnitř ${D.porciVeVlaku(a, [], c2)}`);
          over(rozjed(G, c2) === 'ok', `${kdo}: neodjede`);
          S.food = 3;
          const [b, sec, f] = S.cities[S.city].own[0].split('/').map(Number);
          Object.assign(G, { isHome: () => true, floor: { b: { id: b }, sec, f } });
          const sni = kJidlu(G).reduce((n, q) => n + q[1].n, 0);
          over(sni === slibi, `${kdo}: slíbeno ${slibi} porcí, za jízdy se sní ${sni}`);
        }
    for (const [je, spali, pribyde] of [
      [0, 5, 6],
      [0, 5, 5],
      [3, 5, 0],
      [6, 5, 0],
      [2, 5, 4]
    ])
      over(
        N.variVlak(vlak(je ? [kusy('uhli', je)] : []).a, [['uhli', spali]], [['uhli', pribyde]]) === je + pribyde > spali,
        `uhlí ${je}, naloží se ${pribyde}, spálí ${spali}`
      );
    // kamna, ve kterých hoří, uvaří i bez dalšího polena; dohořívající ne
    for (const zbyva of [0, 20, 59, 60, 600]) {
      const { a } = vlak([kusy('ropa', 60), kusy('brambory', 2)]);
      a.ves = { ...(a.ves || {}), topi: S.t + zbyva } as any;
      over(N.variVlak(a) === zbyva >= 60, `kamna hoří ještě ${zbyva} min: vaří ${N.variVlak(a)}`);
      over(N.vydrzi(a, 'jidlo') > 0 === zbyva >= 60, `kamna hoří ještě ${zbyva} min: jídlo vydrží ${N.vydrzi(a, 'jidlo')}`);
    }
    {
      const { G, a } = vlak([kusy('ropa', 100), kusy('brambory', 2), kusy('drevo', 1)]);
      a.t = 'vlak';
      over(nastup(G, a), 'nenastoupí');
      Object.assign(G, { floor: { b: { id: 0 }, sec: 0, f: 0 }, isHome: () => true });
      if (zatop(G)) {
        over(hori(G) && !has(a.nak, 'drevo'), 'kamna nehoří');
        over(D.planCesty(G, 'pecora', a, 'vorkuta').mam === 2, 'na hořících kamnech se brambory nepočítají');
      }
    }
    // bez kamen se nevaří na ničem
    const bezK = Object.keys(VAG).filter(v => !VAG[v].st?.kamna);
    for (const v of bezK) over(!N.variVlak(vlak([kusy('uhli', 50)], [v]).a), `${v}: vaří bez kamen`);
  }
  // ═════════ cesty 3. co zůstalo ve vagonu, to je po odpojení v nákladu a jede i s připojeným strojem ═════════
  for (const pocetV of [1, 2, 3])
    for (const kde of ['past', 'bedna', 'obojí']) {
      const { G, a } = vlak([], Array(pocetV).fill(KAMNA));
      over(nastup(G, a), 'nenastoupí');
      const ves = a.ves!,
        vse = (x: any) => pocet(x.nak, 'past') + pocet(x.nak, 'sekera') + (x.ves?.pasti?.length || 0) + pocet(Object.values(x.ves?.boxes || {}).flat() as any, 'sekera') + pocet(Object.values(x.ves?.boxes || {}).flat() as any, 'past'); // prettier-ignore
      if (kde !== 'bedna') ves.pasti = [{ t: 'past', x: 13, z: 13, f: '0/0/0' }] as any;
      if (kde !== 'past') ves.boxes['pytel|0/0/0|13,13|Tvoje věci|1'] = [mk('sekera', 1)];
      const pred = vse(a);
      while (a.vag!.length) V.odpoj(a, a.vag!.length - 1);
      over(vse(a) === pred, `${kde}, vagonů ${pocetV}: po odpojení ${vse(a)} z ${pred}`);
      over(!a.ves?.pasti?.length && !Object.values(a.ves?.boxes || {}).flat().length, `${kde}: zůstalo to v prázdném stroji`);
      over(pocet(a.nak, 'past') + pocet(a.nak, 'sekera') === pred, `${kde}: k ničemu z toho se nedá`);
      const x: any = { id: 'x', t: 'vlak', kde: 'vorkuta', st: 100, up: [], nak: [], vag: [KAMNA] };
      S.auta = [a, x];
      over(V.volneLok(x).includes(a), 'stroj s nákladem nejde připojit a hra neřekne proč');
      over(!V.nejdePripojit(x, a), 'pár kusů se do vlaku nevejde');
      over(V.pripojLok(x, a) === pred && vse(x) === pred, `${kde}: po připojení ${vse(x)} z ${pred}`);
      over(pocet(x.nak, 'past') + pocet(x.nak, 'sekera') === pred, `${kde}: po připojení to není v nákladu`);
    }
  for (const [ks, jde] of [
    [1, true],
    [4000, false]
  ] as [number, boolean][]) {
    const { a } = vlak([kusy('ocel', ks)], []),
      x: any = { id: 'x', t: 'vlak', kde: 'vorkuta', st: 100, up: [], nak: [], vag: [KAMNA] };
    over(!V.nejdePripojit(x, a) === jde, `stroj veze ${ks} oceli: „${V.nejdePripojit(x, a)}“`);
    // starší hra: věci zbyly ve stroji, který už vagon nemá
    a.nak = [];
    a.ves = { boxes: { p: [mk('sekera', 1)] }, pasti: [], doors: {}, puts: {} } as any;
    S.auta = [a, x];
    V.pripojLok(x, a);
    over(pocet(x.nak, 'sekera') === 1, 'věci z dřívějška se připojením ztratily');
  }
  // ═════════ cesty 4. a 5. na opravu trati se naloží přesně to, co by se zaplatilo z nádraží ═════════
  for (const kolV of [0, 2])
    for (const ocV of [0, 2])
      for (const kolS of [0, 1, 3])
        for (const ocS of [0, 1, 3, 13]) {
          const q = vlak([kusy('uhli', 200), kusy('tusonka', 12), kusy('prkna', 60), kusy('hrebiky', 60)]),
            { G, a } = q,
            kdo = `ve vlaku ${kolV} kol. a ${ocV} oc., ve skladu ${kolS} a ${ocS}`;
          S.trate = [];
          if (kolV) a.nak.push(kusy('kolej', kolV));
          if (ocV) a.nak.push(kusy('ocel', ocV));
          S.store = [...(kolS ? [kusy('kolej', kolS)] : []), ...(ocS ? [kusy('ocel', ocS)] : [])];
          const c = D.planCesty(G, 'inta', a, 'vorkuta'),
            chce = c.oprava?.co.find(q => q[0] === 'ocel')?.[1] || 0,
            je = (kolV + kolS) * 5 + ocV + ocS;
          if (!chce || je < chce) continue;
          const nal = D.nalozit(a, c),
            v = (i: string) => has(a.nak, i) + (nal.L.find(x => x[0] === i)?.[1] || 0);
          over(!nal.ne, `${kdo}: „${nal.ne}“`);
          over(v('kolej') * 5 + v('ocel') >= chce, `${kdo}: naloží se málo, ${text(nal.L)}`);
          // rychlá cesta z nádraží a jízda uvnitř stojí totéž
          const vsude = () => [has(a.nak, 'kolej') + has(S.store, 'kolej'), has(a.nak, 'ocel') + has(S.store, 'ocel')],
            kolik = (i: string) => (i === 'kolej' ? kolV + kolS : i === 'ocel' ? ocV + ocS : has(a.nak, i)),
            Z = cimZaplatit(c.oprava!.co, kolik),
            U = cimZaplatit(c.oprava!.co, v);
          over(
            text(Z.filter(q => q[0] === 'ocel' || q[0] === 'kolej')) === text(U.filter(q => q[0] === 'ocel' || q[0] === 'kolej')),
            `${kdo}: z nádraží ${text(Z)}, uvnitř ${text(U)}, bylo ${vsude()}`
          );
        }
  for (const volna of [0.12, 0.2, 0.5, 3])
    for (const kolS of [0, 1]) {
      // když je místa málo, vezme se to, co se vejde
      const { G, a } = vlak([kusy('uhli', 200), kusy('tusonka', 12), kusy('prkna', 30), kusy('hrebiky', 30), kusy('kolej', 2), kusy('ocel', 2)]);
      S.trate = [];
      S.store = [kusy('ocel', 1), ...(kolS ? [kusy('kolej', kolS)] : [])];
      const c = D.planCesty(G, 'inta', a, 'vorkuta');
      const m = Math.floor((volnoNa(a, 'srot') - volna) / objem('srot'));
      a.nak.push(kusy('srot', Math.max(0, m)));
      const nal = D.nalozit(a, c);
      over(!nal.ne, `volno ${volna} bedny, ve skladu kolejnic ${kolS}: „${nal.ne}“`);
      over(nal.L.reduce((n, [i, k]) => n + objem(i) * k, 0) <= volnoNa(a, 'srot') + 1e-6, `volno ${volna}: naloží se přes míru ${text(nal.L)}`);
    }
  {
    // čtyři oceli se nevejdou, jedna kolejnice ano; když se vejde obojí, vezme se to, po čem nic nezbude
    for (const tesno of [true, false]) {
      const { G, a } = vlak([kusy('uhli', 200), kusy('tusonka', 12), kusy('kolej', 2)]);
      S.trate = [];
      S.store = [kusy('ocel', 4), kusy('kolej', 1)];
      const c = D.planCesty(G, 'inta', a, 'vorkuta'),
        volna = tesno ? (objem('kolej') + objem('ocel') * 4) / 2 : 2;
      over(objem('kolej') < objem('ocel') * 4, 'kolejnice zabere víc než ocel, ze které je');
      c.oprava = { ...c.oprava!, co: [['ocel', 14]] };
      a.nak.push(kusy('srot', (volnoNa(a, 'srot') - volna) / objem('srot')));
      const { L, ne } = D.nalozit(a, c);
      over(!ne && text(L.filter(q => q[1])) === (tesno ? '[["kolej",1]]' : '[["ocel",4]]'), `místa ${tesno ? 'málo' : 'dost'}: ${text(L)} ${ne}`);
    }
  }
  // ═════════ cesty 6. do batohu se přibalí jen to, co se tam vejde i ručně ═════════
  for (const ks of [0, 40, 70, 80, 88, 93, 120])
    for (const kde of ['doma', 'batoh']) {
      const { G } = nova('vorkuta', 171995);
      druhe('inta');
      const V6 = ['spacak', 'varic', 'zapalky', 'kompas', 'lyze', 'udice'].map(i => kusy(i, 1));
      S.t = 20 * 1440 + 600;
      S.inv = [...(ks ? [kusy('srot', ks)] : []), ...(kde === 'batoh' ? V6 : [])];
      S.store = [kusy('chleb', 40), ...(kde === 'doma' ? V6 : [])];
      const pred = kg(),
        c = D.planCesty(G, 'inta', null),
        prib = D.pribalit(c),
        pak = pred + prib.reduce((n, i) => n + vahaKs(i), 0),
        kdo = `šrotu ${ks}, výstroj ${kde}`;
      over(!prib.length || pak <= maxKg() * 1.25 + 1e-6, `${kdo}: přibalí se ${prib} a batoh má ${pak.toFixed(1)} z ${maxKg() * 1.25}`);
      over(kde === 'doma' || !c.necha.length, `${kdo}: co už v batohu je, to se nenechává doma: ${c.necha}`);
      over(!c.necha.some(i => c.vyst.includes(i)), `${kdo}: ${c.necha} se bere i nechává`);
      for (const i of c.necha) over(pred + vahaKs(i) + prib.reduce((n, q) => n + vahaKs(q), 0) > maxKg() * 1.25, `${kdo}: ${i} by se vešlo`);
      S.inv = S.inv.filter(q => q.i !== 'srot');
      const lehce = D.planCesty(G, 'inta', null).vyst;
      if (ks) S.inv.unshift(kusy('srot', ks));
      over(
        lehce.every(i => c.vyst.includes(i) || c.necha.includes(i)),
        `${kdo}: s prázdným batohem by šlo ${lehce}, teď ${c.vyst} a nechá se ${c.necha}`
      );
      D.pribal(c);
      over(Math.abs(kg() - pak) < 1e-6, `${kdo}: slíbeno ${pak}, v batohu ${kg()}`);
    }
  // ═════════ cesty 7. zamčené se z batohu nenaloží samo, ani když je to palivo nebo kolej ═════════
  for (const [i, z] of [
    ['kolej', 'trat'],
    ['ocel', 'trat'],
    ['uhli', 'pal'],
    ['chleb', 'jidlo']
  ] as [string, any][])
    for (const zam of [false, true])
      for (const kde of ['batoh', 'sklad']) {
        const { a } = vlak([]);
        S.zamky = [];
        // z batohu se doplňuje jen tam, kde hráč nebydlí
        if (kde === 'batoh') S.cities.vorkuta.base.b = -1;
        const L = kde === 'batoh' ? S.inv : S.store;
        L.push(kusy(i, 6));
        if (zam) zamkni(L[0]);
        const jidlo = !!ITEMS[i].food,
          smi = !zam || (kde === 'sklad' && !jidlo),
          nabizi = N.davkaZ(a, z).reduce((n, q) => n + q[2], 0),
          pred = L[0].n;
        over(nabizi > 0 === smi, `${i} ${zam ? 'zamčené' : 'volné'}, ${kde}: tlačítko nabízí ${nabizi}`);
        N.dopln(a, z);
        over(has(L, i) < pred === smi, `${i} ${zam ? 'zamčené' : 'volné'}, ${kde}: zbylo ${has(L, i)} ze ${pred}`);
      }

  // ═════════ výstroj 1. skafandr šetří jídlo a vodu i na cestě, a jen tomu, kdo ho má ═════════
  for (const lidi of [0, 1, 3]) {
    const mer = (sk: boolean) => {
      const { G } = nova('vorkuta', 171995);
      druhe('inta');
      druhe('pecora');
      S.parta = Array.from({ length: lidi }, (_, i) => osoba(G, 30 + i));
      S.inv = [kusy('chleb', 90)];
      S.eq = sk ? ({ telo: { ...mk('oblek', 1), jm: 'skafandr' } } as any) : ({ telo: mk('oblek', 1) } as any);
      const c = D.planCesty(G, 'pecora', null);
      return { jidlo: c.jidlo, den: c.den, porci: N.porciZaDen(), parta: porceLidi(S.parta) };
    };
    const a = mer(false),
      b = mer(true),
      // střídmý parťák jí míň: počítá se, kolik opravdu sní
      pomer = (a.parta + 0.5) / (a.parta + 1);
    over(Math.abs(b.porci / a.porci - pomer) < 1e-9, `skafandr, parťáků ${lidi}: za den ${b.porci} místo ${a.porci}`);
    over(b.jidlo < a.jidlo && Math.abs(b.jidlo - a.jidlo * pomer) <= 1.5, `skafandr, parťáků ${lidi}: na cestu ${b.jidlo}, bez něj ${a.jidlo}`);
  }
  {
    const mer = (sk: boolean) => {
      const { G } = nova('vorkuta', 171995);
      S.eq = { telo: { ...mk('oblek', 1), ...(sk ? { jm: 'skafandr' } : {}) } } as any;
      Object.assign(S, { food: 90, water: 90, inv: [kusy('chleb', 5)] });
      D.zaplatCestu(G, { ...D.planCesty(G, 'inta', null), den: 0.2, jidlo: 0, mam: 0, vyst: [], zima: 0 } as any);
      return [90 - S.food, S.water];
    };
    const [a, b] = [mer(false), mer(true)];
    over(a[0] > 0 && Math.abs(b[0] - a[0] / 2) < 0.01, `skafandr na krátké cestě: hlad ${b[0]}, bez něj ${a[0]}`);
    over(b[1] > a[1], `skafandr na krátké cestě: voda ${b[1]}, bez něj ${a[1]}`);
  }
  // ═════════ výstroj 2. „opravit vše“ slíbí, kolik se opravdu opraví ═════════
  for (const kusu of [1, 3, 5])
    for (const oceli of [0, 3, 7, 9, 40])
      for (const zam of [false, true]) {
        const { G } = nova('vorkuta', 171995);
        doma(G);
        const Z = Array.from({ length: kusu }, () => Object.assign(mk('sekera', 1), { o: 90 }));
        S.inv = [...Z, ...(oceli ? [kusy('ocel', oceli)] : [])];
        S.zamky = zam ? ['ocel'] : [];
        const slib = Di.keOprave(G, Z).length;
        for (const s of Z) if (!Di.braniOprave(G, s)) Di.oprav(G, s);
        const hotovo = Z.filter(s => !s.o || s.o < 90).length;
        over(oceli < 40 || hotovo === kusu, `sekyr ${kusu}, oceli ${oceli}: opraveno jen ${hotovo}`);
        over(slib === hotovo, `sekyr ${kusu}, oceli ${oceli}${zam ? ' zamčené' : ''}: slíbeno ${slib}, opraveno ${hotovo}`);
      }
  // ═════════ výstroj 3. na zamčené se sáhne, jen když to z volného nevyjde ═════════
  {
    const suroviny = [...new Set(JIDLA.flatMap(j => j.z.flatMap(t => (ITEMS[t] ? [t] : []))))],
      vse = Object.keys(ITEMS).filter(i => ITEMS[i].food || suroviny.includes(i));
    let zkouset = 0;
    for (const j of JIDLA) {
      nova('vorkuta', 171995);
      const cele = vse.map(i => ({ i, n: 5 }));
      S.zamky = [];
      const prvni = slozky(j, cele);
      if (!prvni) continue;
      for (const z of prvni) {
        S.zamky = [z];
        const bezZ = slozky(
            j,
            cele.filter(q => q.i !== z)
          ),
          ted = slozky(j, cele);
        zkouset++;
        over(!!ted && (bezZ ? !ted.includes(z) : ted.includes(z)), `${j.id}, zamčeno ${z}: vezme se ${ted}`);
      }
    }
    over(zkouset > 20, `zamčené suroviny: vyzkoušeno jen ${zkouset}`);
  }
  // ═════════ výstroj 4. dílna počítá i to, k čemu si chybějící kus sama vyrobí ═════════
  {
    let pres = 0;
    for (const r of RECEPTY) {
      const { G } = nova('vorkuta', 171995);
      doma(G);
      S.inv = [];
      // suroviny bez jedné, na kterou jde vyrobit z něčeho dalšího
      const prime = Object.keys(ITEMS).filter(i => !ITEMS[i].slot && !RECEPTY.some(q => q.out === i));
      S.store = prime.map(i => kusy(i, 99));
      const jde = Di.jdeHned(G, r);
      over(jde === Di.nejvic(G, r, 1) > 0 || !Di.brani(G, r), `${r.id}: počítadlo ${jde}, vyrobí se ${Di.nejvic(G, r, 1)}`);
      if (jde && Di.brani(G, r)) pres++;
    }
    over(pres > 0, 'přes polotovar nejde nic');
  }

  // ═════════ lidé 1. kdo u hráče bydlí, ten mu sám neodejde, a stěhuje se s ním ═════════
  const clovek = (n: number, x: any = {}) => {
    const c = Object.assign(
      novyClovek('vorkuta/s' + n, rng(n), 'sever'),
      { mesto: 'vorkuta', rod: [], vz: 20, vek: 32, pam: [['dal', 60]], rysy: ['drsny'] },
      x
    );
    S.lide[c.id] = c;
    return c;
  };
  for (let seed = 0; seed < 60; seed++) {
    const { G } = nova('vorkuta', 171995);
    S.lide = {};
    G.c.lidi = 6;
    const c = clovek(100 + seed, { prist: 1, vz: seed % 2 ? 20 : -40 });
    over(bydliDoma(c), 'pozvaný u hráče nebydlí');
    for (let d = 0; d < 12; d++) {
      S.t += 5 * 1440;
      denLidi(G, []);
    }
    over(c.mrtvy || (c.mesto === 'vorkuta' && !c.gang), `pozvaný po čase: ${c.mesto}, parta ${c.gang}, ${text(c.os)}`);
    over(G.c.lidi === (c.mrtvy ? 5 : 6), `pozvaný ${c.mrtvy ? 'zemřel' : 'žije'}, obyvatel je ${G.c.lidi}`);
  }
  {
    const { G } = nova('vorkuta', 171995);
    S.lide = {};
    const c = clovek(1, { prist: 1 });
    druhe('inta');
    // domov je jinde: kdo bydlí ve starém, zůstane tam a sám neodejde
    S.dom = 'inta';
    S.moc.osady.vorkuta = { kdo: 'Jan', den: 1 } as any;
    over(bydliDoma(c), 'pozvaný ve starém domově u hráče najednou nebydlí');
    S.dom = 'vorkuta';
    delete S.moc.osady.vorkuta;
    // starší hra: odešel za jídlem, a hra ho mezi obyvateli vedla dál
    for (const [os, zpet] of [
      ['hlad', true],
      ['svetlo', true],
      ['nemoc', false]
    ] as [string, boolean][]) {
      Object.assign(c, { mesto: 'uchta', os: [os, 3] });
      vratPozvane();
      over((c.mesto === 'vorkuta') === zpet, `starší hra, ${os}: ${c.mesto}`);
    }
    void G;
  }
  // ═════════ lidé 2. a 3. koho má hráč před očima, ten není zároveň jinde ═════════
  for (let seed = 0; seed < 80; seed++) {
    const { G } = nova('vorkuta', 171995);
    S.lide = {};
    const c = clovek(200 + seed, { f: true }),
      d = clovek(300 + seed, { f: false, name: 'Druhý' });
    G.units = [{ vis: true, npc: { c }, x: 1, z: 1 }];
    for (let k = 0; k < 6; k++) {
      S.t += 5 * 1440;
      denLidi(G, []);
    }
    over(!c.os && !c.rod.length && c.mesto === 'vorkuta', `před očima se změnil: ${text(c.os)} ${c.rod}`);
    over(!d.rod.some((r: string) => r.includes(c.id)), 'dal se dohromady s někým, kdo stál u hráče');
  }
  for (const kde of ['ulice', 'schovaný', 'nikde']) {
    let poznal = 0;
    for (let k = 0; k < 40; k++) {
      const { G } = nova('vorkuta', 171995);
      S.lide = {};
      const c = clovek(5, { vz: -28, gang: 1, f: false }),
        u: any = { vis: true, npc: { c }, x: 2, z: 2, st: 'klid' },
        e: any = { foe: FOES.lupic, name: 'Lupič', a: { look: { kind: 'clovek' } }, x: 5, z: 5, head: {} };
      G.units = kde === 'ulice' ? [u, e] : [e];
      G.schovani = kde === 'schovaný' ? [{ u }] : [];
      znamyVBoji(G, [e]);
      poznal += +(e.znamy === c.id);
    }
    over(kde === 'nikde' ? poznal > 5 : !poznal, `${kde}: tentýž člověk stojí jinde a zároveň se pere, ${poznal}× ze 40`);
  }
  // ═════════ lidé 4. a 5. kdo není vidět, toho nikdo nepozdraví ani nedosvědčí ═════════
  for (const kour of [false, true]) {
    const { G } = nova('vorkuta', 171995);
    S.lide = {};
    G.lvl = new Level('patro', 0, 0, 24, 12);
    const c = clovek(6, { vz: 30 }),
      hlasy: string[] = [],
      u: any = {
        vis: true,
        npc: { c, hot: {} },
        x: 4,
        z: 3,
        px: 4.5,
        pz: 3.5,
        st: 'klid',
        side: 'npc',
        path: [],
        head: {},
        dist: () => 2,
        face: bez,
        goto: bez,
        play: bez,
        klidne: bez
      };
    Object.assign(G.me, { x: 2, z: 3, px: 2.5, pz: 3.5 });
    G.units = [u];
    G.street = [u];
    G.ui.float = (_: any, t: string) => hlasy.push(t);
    S.stats.kourdo = kour ? S.t + 20 : 0;
    const pred = c.pam.length;
    svedci(G, 'videldat', 6);
    over(c.pam.length > pred === !kour, `dar ${kour ? 'v kouři' : 'na očích'}: viděl ho ${c.pam.length - pred}`);
    for (let i = 0; i < 40; i++) tikLidi(G, 5);
    over(!kour || !hlasy.length, `v kouři: ozval se „${hlasy[0]}“`);
  }
  // ═════════ lidé 6. rána se nezahojí tím, že se člověk rozloučí a zase přidá ═════════
  for (const hp of [8, 40, 81])
    for (const dni of [0, 0.5, 1, 5]) {
      const { G } = nova('vorkuta', 171995);
      S.lide = {};
      const c = clovek(7),
        q = novyCrew(c),
        cele = Hra.prototype.novyCrew.call(G, c);
      void cele;
      const max = zivoty(q);
      q.hp = Math.min(hp, max - 1);
      odnesRanu(q);
      S.t += dni * 1440;
      const z = novyCrew(c),
        ma = z.hp ?? max,
        cekam = Math.min(max, q.hp + max * 0.4 * dni);
      over(Math.abs(ma - cekam) <= 1.01, `rána ${q.hp}/${max} po ${dni} dnech: ${ma}, mělo být ${cekam.toFixed(1)}`);
      over((zbylaRana(z) === undefined) === ma >= max, `rána ${q.hp}/${max} po ${dni} dnech: zbylo ${zbylaRana(z)}`);
    }

  // ═════════ boj ═════════
  const mriz = () => {
    const B = boj(),
      { G, f } = B;
    G.lvl = new Level('patro', 0, 0, 34, 12);
    Object.assign(f, { calc: bez, busy: false, over: false, my: true, ap: 12, done: bez, check: bez, after: bez });
    G.naDosah = () => false;
    G.klidny = () => false;
    S.umi = [];
    S.eq = {};
    return B;
  };
  const Z = (i: string, z?: number, x: any = {}): any => ({ ...mk(i, 1), ...(z === undefined ? {} : { z }), ...x });
  // 1. kdo po hráči střílí nebo na něj míří, toho nesetřásl; koho nic nespojuje, toho ano
  for (const co of ['míří', 'střílí', 'nic', 'za zdí'])
    for (const dal of [12, 16, 24]) {
      const { G, f, postav: P } = mriz(),
        u = P('snajpr', 2 + dal);
      let konecB = '';
      f.foeTurn = async () => {
        if (co === 'střílí') f.zive = true;
        if (co === 'míří' || co === 'za zdí') u.plan = { t: 'mir', x: G.me.x, z: G.me.z };
      };
      G.lvl.los = () => co !== 'za zdí' && co !== 'nic';
      f.start = bez;
      f.end = (k: string) => (konecB = k || 'konec');
      f.setrasl = undefined;
      f.far = 0;
      const F: number[] = [];
      for (let i = 0; i < 2 && !konecB; i++) {
        await f.enemies();
        F.push(f.far);
      }
      over(co === 'nic' || co === 'za zdí' ? F.at(-1)! > 0 || !!konecB : F.every(x => !x) && !konecB, `${co} na ${dal}: počítadlo ${F}, ${konecB}`);
    }
  // 3. oslepený se trefuje hůř i ve skoku
  for (const id of ['vlk', 'medved', 'ozarpes']) {
    const sance: number[] = [];
    for (const slepy of [false, true]) {
      const { G, f, postav: P } = mriz(),
        u = P(id, 7);
      f.udri = async (_: any, __: any, s: number) => void sance.push(s);
      await f.skoc(u, { x: G.me.x, z: G.me.z }, slepy);
    }
    over(sance.length < 2 || sance[0] - sance[1] === 30, `${id}: skok ${sance[0]}, oslepený ${sance[1]}`);
  }
  // 4. a 5. bodnutí bajonetem je rána jako každá jiná
  for (const part of ['telo', 'hlava', 'ruce', 'nohy'])
    for (const jiste of [false, true]) {
      const { f, postav: P } = mriz(),
        u = P('vojak', 3);
      S.eq = { zbran: Z('sks', 0, { up: ['bajonet'] }) } as any;
      f.part = part;
      f.sure = jiste;
      const s = f.chance(u);
      over(part === 'telo' || jiste ? s === 100 : s < 100 && s > 0, `bajonet na ${part}${jiste ? ', jistá rána' : ''}: šance ${s}`);
      const [a, b] = f.odhad(u);
      f.sure = false;
      const [c] = f.odhad(u);
      over(jiste ? a > c : a === c, `bajonet na ${part}: jistá rána ${a}–${b}, obyčejná ${c}`);
      f.sure = jiste;
      f.blow = bez;
      await f.click(3, 3);
      over(!f.sure, `bajonet na ${part}: přichystaná rána zbyla na příště`);
    }
  // 6. a 7. co zbraň dělá, to udělá každému, koho trefí
  for (const [zbran, jm, um] of [
    ['nuz', '', 'tezRozmach'],
    ['obrez', 'plamen', ''],
    ['brokovnice', 'domaci', ''],
    ['samopal', '', 'strDva']
  ] as string[][]) {
    const { f, postav: P } = mriz(),
      u = P('plechovy', 3),
      v = P('plechovy', zbran === 'samopal' ? 4 : 3, zbran === 'samopal' ? 3 : 4);
    S.eq = { zbran: Z(zbran, ITEMS[zbran].mag, jm ? { jm } : {}) } as any;
    S.umi = [um, 'tezStroj', 'strKryci'].filter(Boolean);
    Object.assign(S.dov, { tez: 100, str: 75 });
    for (const x of [u, v]) x.hp = x.max = 900;
    f.blow = bez;
    f.sure = true;
    await f.click(3, 3);
    over(v.hp < v.max, `${zbran}: vedlejší rána nesedla`);
    if (jm === 'plamen') over(!!u.fx.hori && !!v.fx.hori, `plamen: hoří ${u.fx.hori} a ${v.fx.hori}`);
    if (jm === 'domaci') over(!!u.fx.omracen && !!v.fx.omracen && v.slow === u.slow, `domácí: omráčen ${u.fx.omracen} a ${v.fx.omracen}`);
    if (ITEMS[zbran].ammo) over(u.uhnul === v.uhnul && u.uhnul > 0, `${zbran}: krycí palba ${u.uhnul} a ${v.uhnul}`);
    else over(text(u.foe.arm) === text(v.foe.arm), `${zbran}: pancíř ${u.foe.arm} a ${v.foe.arm}`);
  }
  // 8. pancíř z ničeho drží do konce boje
  {
    nova('vorkuta', 171995);
    const { f } = mriz();
    S.cls = 'mechanik';
    f.ap = 12;
    await f.skill();
    const zbyva = () => (S.uc || []).find((q: any) => q.id === 'improvizace' || q[0] === 'improvizace');
    over(!!zbyva(), 'schopnost nic nedala');
    for (let i = 0; i < 90; i++) {
      S.t++;
      ucTik(1, f.G.ui);
    }
    over(!!zbyva(), 'pancíř z ničeho vypršel uprostřed boje');
    void dejUc;
  }
  // 2. automatický boj nevleze tam, kam za chvíli něco dopadne, a mimo dosah bojuje jako dřív
  for (const kdo of ['metac', 'chemik'])
    for (const maska of [false, true])
      for (const hrozi of [false, true])
        for (const dal of [2, 4]) {
          const { G, f, postav: P } = mriz(),
            u = P(kdo, 12, 8);
          u.hp = u.max = 900;
          delete f.calc;
          S.eq = { zbran: Z('nuz'), ...(maska ? { oblicej: mk(kdo === 'metac' ? 'svarbryle' : 'gp5', 1) } : {}) } as any;
          Object.assign(G.me, { x: 12 - dal, z: 8 });
          G.me.goto = ([p]: any) => p && Object.assign(G.me, { x: p[0], z: p[1] });
          if (hrozi) u.plan = { t: 'hod', x: 12 - dal, z: 8 };
          let hotovo = false;
          f.done = () => (hotovo = true);
          f.ap = 14;
          f.calc();
          f.sam = true;
          for (let i = 0; i < 8 && f.ap >= 1 && !hotovo; i++) await sam(f);
          const h = ITEMS[FOES[kdo].hod || 'molotov'].hod!,
            chrani = maska && ['zar', 'plyn'].includes(h),
            blizko = Math.hypot(G.me.x - (12 - dal), G.me.z - 8) <= DOSAH_HODU[h],
            pop = `${kdo}${maska ? ' a maska' : ''}, ${dal} pole, ${hrozi ? 'hází' : 'nehází'}`;
          if (hrozi && !chrani) over(!blizko, `${pop}: samo skončilo v místě dopadu (${G.me.x}, ${G.me.z})`);
          else over(u.hp < u.max, `${pop}: samo neudeřilo`);
        }
  konec();
})();

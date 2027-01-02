// Co hráč vidí, než se rozhodne, to i dostane: srovnání dvorů před změnou domova, byt, který si vybral,
// „Obléct lepší“ bez zpomalení a horšího dojmu, rychlé jídlo napřed z vlastního a léky, které přidají, co slibují.
import { konec, nova, osoba, over } from './svet';
import { S, add, brzda, has, kg, kusy, maxHp, maxKg, mk, type St } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { rypadloU } from '../../src/game/naloziste';
import { beden } from '../../src/game/obchod';
import { ITEMS } from '../../src/data/items';
import { UCINKY } from '../../src/data/ucinky';
import { Yard } from '../../src/game/yard';
import { postav } from '../../src/game/svet';
import { nove } from '../../src/game/cestuj';
import { dojem } from '../../src/game/dojem';
import { coDoplni, kolikDa, pomocZdravi, pouzijVec, spravi, stropPo } from '../../src/game/pouziti';
import { bedenV, bytV, daSeBydlet, novyByt, okoloDomu, maMesto, prijelo, procSem, sem, tadyNe, zacniTady, zustane } from '../../src/game/stehovani';
import { noveMisto } from '../../src/game/osady';
import { domov, jeDomov, jeOsada, maDomov } from '../../src/game/svet';
import { dozen } from '../../src/game/cestuj';
import { kamNovy, kolikParty, vem } from '../../src/game/parta';
import { kolikJmen, volnoJmen } from '../../src/game/obyvatele';
import { zaKoho } from '../../src/game/druh';
import { jeMale, okoli } from '../../src/data/mista';
import { CITIES } from '../../src/data/cities';
import { bytyPatra, jeDum, obytny } from '../../src/world/domy';
import { cenaPrevleku, coObleci, poPrevleceni, pohorsi } from '../../src/ui/porovnej';

/** Města jako ve hře: domovské je to první, ostatní se staví jako každá jiná. */
const svet = (start: string, seed: number) => {
  const { G } = nova(start, seed) as any;
  G.load = () => {
    G.c = S.cities[S.city];
    G.city = postav(G.c);
    G.yard = new Yard(G.c, G.city);
  };
  return G;
};
const klic = (b: any) => [b.b, b.sec, b.floor, b.flat].join('/');

// ——— 1. nový domov: dvůr, ložiska i domy jsou přesně ty, které okno ukázalo, a srovnání samo nic nezmění ———
/** Dojede do města a zabydlí tam daný byt. */
const dojed = (G: any, kam: string, byt: any) => {
  S.cities[S.city].sklad = S.store;
  S.cities[S.city].left = S.t;
  S.city = kam;
  S.store = S.cities[kam].sklad || [];
  G.load();
  if (!byt) return;
  S.cities[kam].base = byt;
  S.cities[kam].own.push(klic(byt));
  noveMisto(S.cities[kam]);
};
{
  let bydli = 0,
    lisi = 0,
    jiny = 0;
  for (const [start, seed, kam, vybral] of [
    ['vorkuta', 4242, 'murmansk', false],
    ['vorkuta', 4242, 'inta', true],
    ['saratov', 123457, 'kazan', false],
    ['saratov', 99, 'perm', true],
    ['vorkuta', 171995, 'pecora', true]
  ] as const) {
    const G = svet(start, seed);
    delete S.uvod;
    S.cities[kam] ||= nove(kam);
    if (!daSeBydlet(kam)) continue;
    // hra by vybrala byt s nejlepším dvorem; když hráč stojí v jiném, platí ten jeho
    const sam = novyByt(G, kam),
      muj = vybral ? bytV(G, kam) : sam,
      byt = novyByt(G, kam, muj || undefined);
    if (!byt || !muj || !sam) continue;
    over(klic(byt) === klic(muj), `${kam}: hráč stojí v ${klic(muj)}, okno mluví o ${klic(byt)}`);
    if (klic(sam) !== klic(muj)) jiny++;
    const otisk = () => JSON.stringify([S.store, S.cities[kam].yard, S.cities[kam].houses, S.cities[kam].ulicky, G.c.ulicky, G.c.yard]),
      pred = otisk(),
      doma = okoloDomu(G, start, G.c.base),
      tam = okoloDomu(G, kam, byt);
    over(otisk() === pred, `${kam}: srovnání změnilo svět`);
    over(doma.pole > 300 && tam.pole > 300 && doma.domu > 0 && tam.domu > 0, `${kam}: ${JSON.stringify([doma, tam])}`);
    if (doma.pole !== tam.pole) lisi++;
    dojed(G, kam, byt);
    over(zacniTady(G), `${kam}: ${tadyNe(G)}`);
    over(S.dom === kam && klic(S.cities[kam].base) === klic(byt), `${kam}: slíbený byt ${klic(byt)}, dostal ${klic(S.cities[kam].base)}`);
    bydli++;
    // tatáž kontrola, kterou se pak staví
    const c = S.cities[kam],
      E = G.city,
      Y = new Yard({ ...c, yard: { m: [], b: [], n: 1, wave: 0, made: {} } } as any, E);
    let plocha = 0,
      holo = 0;
    for (let z = 1; z < E.h - 1; z++)
      for (let x = 1; x < E.w - 1; x++) {
        if (Y.inZone(x, z)) plocha++;
        if (!Y.why('pas', x, z)) holo++;
      }
    over(tam.pole <= plocha && tam.pole >= holo, `${kam}: slíbeno ${tam.pole} polí, bez úklidu ${holo}, celkem ${plocha}`);
    const po = okoloDomu(G, kam, c.base);
    over(
      JSON.stringify(po.haldy) === JSON.stringify(tam.haldy),
      `${kam}: předtím se kopalo ${JSON.stringify(tam.haldy)}, potom ${JSON.stringify(po.haldy)}`
    );
    over(po.pole === tam.pole && po.domu === tam.domu, `${kam}: předtím ${JSON.stringify(tam)}, potom ${JSON.stringify(po)}`);
  }
  over(bydli >= 3 && lisi >= 3, `bydlelo se ${bydli}×, dvůr se lišil ${lisi}×`);
  over(jiny > 0, 'vybraný byt byl pokaždé týž, který by vybrala hra');
}

// ——— 1b. i s dalšími vchody: co karta řekne, že se tu kope, to plán města dovolí, a naopak ———
{
  let napul = 0,
    dvojic = 0;
  // v Saransku kope rypadlo jen díky tomu, že stojí napůl u jednoho vchodu a napůl u druhého
  for (const [kam, kde] of [['vorkuta'], ['inta'], ['kirov'], ['saransk', { b: 6, sec: 1, floor: 1, flat: 1 }]] as [string, any?][]) {
    const G = svet('vorkuta' === kam ? 'jakutsk' : 'vorkuta', 4242);
    delete S.uvod;
    S.cities[kam] ||= nove(kam);
    const byt = kde || novyByt(G, kam);
    if (!byt) continue;
    dojed(G, kam, byt);
    zacniTady(G);
    const c = S.cities[kam],
      tam = G.city.entries.find((e: any) => e.b === byt.b && e.sec === byt.sec)!,
      L = G.city.entries
        .filter((e: any) => e !== tam)
        .sort((a: any, b: any) => Math.hypot(a.out[0] - tam.out[0], a.out[1] - tam.out[1]) - Math.hypot(b.out[0] - tam.out[0], b.out[1] - tam.out[1]))
        .slice(0, kde ? 40 : 12);
    for (const e of L) {
      const h = (c.houses[e.b + '/' + e.sec] ||= {} as any),
        bylo = h.mine;
      h.mine = true;
      G.yard.setZone();
      dvojic++;
      const karta = okoloDomu(G, kam, c.base)
          .haldy.map(([k, n]) => `${k} ${n}`)
          .sort(),
        plan: Record<string, number> = {},
        zvlast = new Set<string>();
      for (const q of G.city.heaps) if (rypadloU(G, q).moje) plan[q.k] = (plan[q.k] || 0) + 1;
      for (const [d, dum] of [
        [tam, true],
        [e, false]
      ] as const)
        for (const q of G.haldyU(d.b, d.sec, dum)) zvlast.add(q.k);
      over(
        karta.join() ===
          Object.entries(plan)
            .map(([k, n]) => `${k} ${n}`)
            .sort()
            .join(),
        `${kam} a ${e.b}/${e.sec}: karta ${karta}, plán ${JSON.stringify(plan)}`
      );
      if (Object.keys(plan).some(k => !zvlast.has(k))) napul++;
      h.mine = bylo;
      G.yard.setZone();
    }
  }
  console.log(`dvojic ${dvojic}, ložisko přes dva vchody ${napul}×`);
  over(dvojic > 30 && napul > 0, `dvojic bylo ${dvojic}, ložisko přes dva vchody ${napul}×`);
}

// ——— 2. karta neslibuje dvůr, který nezměřila, a kde se bydlet nedá, tam to nenabízí ———
{
  nova('vorkuta', 4242);
  delete S.uvod;
  for (const m of okoli('vorkuta').slice(0, 24)) S.cities[m.id] ||= nove(m.id);
  const L = Object.keys(S.cities).filter(id => id !== domov() && daSeBydlet(id));
  over(L.length > 3, `míst k bydlení je jen ${L.length}`);
  for (const id of L) over(!/dvůr/.test(procSem(id)) || procSem(id) === 'rychlejší dvůr', `${id}: karta slibuje „${procSem(id)}“`);
  for (const id of Object.keys(S.cities)) over((sem(id) === 'jde') === L.includes(id), `${id}: karta říká „${sem(id)}“`);
}

// ——— 3. s čím se začíná: parta, co už tu leží, a náklad ve vozech, které tu stojí ———
{
  const G = svet('vorkuta', 4242);
  S.cities.inta ||= nove('inta');
  S.parta = [osoba(G, 5)];
  S.auta = [
    { id: 'v', t: 'parni', kde: 'inta', st: 90, up: [], vag: ['sluzba'], nak: [kusy('prkna', 30)] },
    { id: 'u', t: 'uaz', kde: 'vorkuta', st: 90, up: [], nak: [kusy('ocel', 30)] }
  ] as any;
  dojed(G, 'inta', null);
  const p = prijelo();
  over(
    p.kdo.length === 1 && p.vozy.length === 1 && p.vozy[0].a.id === 'v' && p.vozy[0].beden! > 0 && maMesto('inta').beden == null,
    `přijelo ${JSON.stringify(p)}`
  );
  // jediný kus čehokoliv je náklad, i když je skoro bez objemu
  for (const i of Object.keys(ITEMS)) {
    over(bedenV([kusy(i, 1)]) != null && !/^0 /.test(beden(bedenV([kusy(i, 1)])!)), `${i}: ${beden(bedenV([kusy(i, 1)]) || 0)}`);
  }
  over(bedenV([]) === null, 'prázdný náklad není prázdný');
  // byt se zaplatí i z vagonu před domem
  S.inv = [];
  over(!G.mamNaByt(), 'na byt stačí samotná prkna');
  (S.auta as any)[0].nak = G.flatCost().map(([i, n]: [string, number]) => kusy(i, n));
  over(G.mamNaByt() && !G.can(G.flatCost()), 'materiál ve vagonu před domem se na byt nepočítá');
  (S.auta as any)[0].kde = 'vorkuta';
  over(!G.mamNaByt(), 'na byt se počítá i vlak, který stojí jinde');
}

// ——— 3b. ve městě se bydlet dá vždycky: hra to předpokládá a kvůli nabídce ho nestaví ———
{
  nova('vorkuta', 4242);
  const M = CITIES.filter(m => !jeMale(m.id));
  for (let i = 3; i < M.length; i += 9) {
    const c = ((S.cities[M[i].id] as any) = nove(M[i].id)),
      E = postav(c);
    over(
      E.entries.some(e => E.blds[e.b] && (obytny(E.blds[e.b]) || jeDum(E.blds[e.b])) && bytyPatra(E.blds[e.b], e.sec, 0).length),
      `${M[i].id}: nedá se tu bydlet`
    );
  }
}

// ——— 4. „Obléct lepší“: nikdy pomaleji a nikdy v horším dojmu; co stojí víc, má u sebe napsanou cenu ———
{
  nova('vorkuta', 4242);
  const r = rng(77),
    VYB = Object.values(ITEMS).filter(d => d.slot && d.slot !== 'zbran'),
    jeden = (): St => {
      const d = VYB[Math.floor(r() * VYB.length)];
      return { i: d.id, n: 1, q: Math.floor(r() * 4), m: [], o: r() < 0.4 ? Math.floor(r() * 90) : 0 } as any;
    };
  let zmen = 0,
    drahych = 0;
  for (let k = 0; k < 900; k++) {
    S.eq = {};
    for (let i = 0; i < 4; i++) {
      const s = jeden();
      S.eq[ITEMS[s.i].slot!] = s;
    }
    S.inv = [jeden(), jeden()];
    // kolem hranice toho, co unese: tam se rozhoduje, jestli ho kus zpomalí
    const zbyva = maxKg() - kg() + (r() - 0.6) * 12;
    if (zbyva > 0) S.inv.push({ ...kusy('srot', 1), n: Math.max(1, Math.round(zbyva / ITEMS.srot.kg)) } as St);
    S.store = [jeden(), jeden(), jeden()];
    const doma = k % 2 === 0,
      stare = doma ? S.store : S.inv,
      Ls = doma ? [...S.inv, ...S.store] : S.inv,
      a = { prebyva: Math.max(0, kg() - maxKg()), dojem: dojem().n, brzda: brzda() },
      volne = coObleci(S.eq, Ls),
      V = coObleci(S.eq, Ls, L => pohorsi(L, stare)),
      slib = poPrevleceni(V, stare);
    if (volne.length && pohorsi(volne, stare)) {
      drahych++;
      over(cenaPrevleku(volne, stare) !== '', 'sada něco stojí, a popisek nic neříká');
    } else over(V.length === volne.length, 'sada nic nestojí, a přesto se ořízla');
    // opravdu se převlékne stejně jako v okně
    for (const s of V) {
      const z = S.inv.includes(s) ? S.inv : S.store,
        m = ITEMS[s.i].slot!,
        ma = S.eq[m];
      z.splice(z.indexOf(s), 1);
      S.eq[m] = s;
      if (ma) add(stare, ma);
    }
    if (V.length) zmen++;
    over(
      Math.max(0, kg() - maxKg()) <= a.prebyva + 0.06,
      `převlečení přitížilo: ${kg().toFixed(1)} z ${maxKg()}, předtím přes ${a.prebyva.toFixed(1)}`
    );
    over(dojem().n >= a.dojem && brzda() <= a.brzda, `dojem ${a.dojem} → ${dojem().n}, brzda ${a.brzda} → ${brzda()}`);
    over(
      Math.abs(slib.kg - kg()) < 0.01 && slib.max === maxKg() && slib.dojem === dojem().n,
      `slíbeno ${JSON.stringify(slib)}, je ${kg()} / ${maxKg()} / ${dojem().n}`
    );
  }
  over(zmen > 200 && drahych > 60, `převlečeno ${zmen}×, drahých sad ${drahych}`);
}

// ——— 5. rychlé jídlo a léky: vlastní kus odkudkoliv dřív než zásilka ———
for (const [i, k] of [
  ['ryba', 'food'],
  ['lekarnicka', 'hp'],
  ['chleb', 'food']
] as const)
  for (const kde of ['batoh', 'sklad', 'nikde']) {
    const { G } = nova('vorkuta', 4242) as any;
    S.zak = [{ id: 'a', typ: 'odvoz', i, n: 5, z: 'vorkuta', kam: 'inta', cena: 90, pok: 90, do: 99, den: 1, kdo: 'Z', u: [['batoh', 5]] }] as any;
    S.hp = 40;
    S.food = S.water = 30;
    S.inv = [kusy(i, kde === 'batoh' ? 6 : 5)];
    S.store = kde === 'sklad' ? [kusy(i, 1)] : [];
    const kolik = (s: St) => (k === 'hp' ? pomocZdravi(G, s) : kolikDa(G, s, k)),
      { L } = coDoplni(S.inv, S.store, kolik, () => 0),
      s = L.find(q => q.i === i)!;
    over(!!s, `${i} ${kde}: v nabídce není`);
    over(kde !== 'sklad' || S.store.includes(s), `${i}: vlastní ve skladu, a nabízí se zásilka`);
    G.zle = () => 0;
    if (kde !== 'nikde' && s) {
      pouzijVec(G, s);
      over(has(S.inv, i) === 5, `${i} ${kde}: ze zásilky zbylo ${has(S.inv, i)} z 5`);
    }
  }

// ——— 6. lék přidá, co je na něm napsané, i když napřed spraví nemoc, která zdraví držela dole ———
{
  let srovnano = 0;
  for (const u of Object.keys(UCINKY).filter(u => (UCINKY[u].m?.hp || 0) < 0 && UCINKY[u].lek?.length))
    for (const i of UCINKY[u].lek!.filter(i => ITEMS[i]))
      for (const chybi of [0, 1, 5, 12, 24, 40]) {
        const { G } = nova('vorkuta', 4242) as any;
        S.uc = [{ id: u, do: S.t + 5000, n: 1 }] as any;
        S.hp = maxHp() - chybi;
        S.inv = [kusy(i, 1)];
        const s = S.inv[0],
          pred = S.hp,
          slib = Math.round(Math.min(kolikDa(G, s, 'hp'), stropPo(s) - S.hp));
        over(spravi(s).includes(u), `${i} nespraví ${u}`);
        over(S.uc.length === 1, 'náhled vyléčil nemoc');
        pouzijVec(G, s);
        if (!(ITEMS[i].hp! > 0)) continue;
        srovnano++;
        over(Math.abs(Math.round(S.hp - pred) - slib) <= 1, `${i} na ${u}, chybí ${chybi}: slíbeno +${slib}, přibylo ${(S.hp - pred).toFixed(1)}`);
      }
  over(srovnano >= 6, `porovnáno léků ${srovnano}`);
}

// ——— 7. „Bydlet tady“: domov je hned tam, kde hráč stojí, nic se nepoveze a nikomu se nic nestane ———
for (const [kam, seed, prazdno] of [
  ['moskva', 4242, false],
  ['inta', 99, true]
] as const) {
  const G = svet('vorkuta', seed),
    lide = [1, 2, 3].map(i => osoba(G, i, { mood: 60 }));
  const stary = S.cities.vorkuta;
  delete S.uvod;
  S.cities[kam] ||= nove(kam);
  const [a, b, c] = lide as any[];
  S.parta = [c];
  stary.crew = prazdno ? [] : [a, b];
  stary.lidi = prazdno ? 0 : 23;
  S.store = [mk('ocel', 40), mk('uhli', 7)];
  over(tadyNe(G) !== '', 'doma se nabízí bydlet doma');
  // odjede se a v cíli ještě nic není: napřed se musí zabydlet byt
  stary.sklad = S.store;
  stary.left = S.t;
  S.city = kam;
  S.store = [];
  G.load();
  over(/byt/.test(tadyNe(G)) && !zacniTady(G), `${kam}: domov bez bytu (${tadyNe(G)})`);
  const n = S.cities[kam],
    byt = bytV(G, kam)!;
  n.base = byt;
  n.own.push(klic(byt));
  noveMisto(n);
  over(jeOsada(n) && !jeDomov(n) && domov() === 'vorkuta', `${kam}: po zabydlení to není osada`);
  over(tadyNe(G) === '', `${kam}: nejde bydlet: ${tadyNe(G)}`);
  const z = zustane(),
    pred = JSON.stringify([stary.sklad, stary.yard, stary.puts, stary.stations, stary.lidi, stary.crew.map(q => q.id)]),
    t = S.t;
  over(z.lidi === stary.lidi && z.kdo.length === stary.crew.length, `${kam}: co zůstane ${JSON.stringify(z)}`);
  S.kram = {
    m: 'vorkuta',
    p: [1, 1, 0],
    l: 1,
    jm: 'K',
    b: 0,
    Z: [mk('chleb', 9)],
    c: {},
    d: {},
    t: S.t,
    pov: 0,
    D: [],
    dn: [0, 0, 0, 0],
    den: 1,
    ch: {},
    pr: {},
    ob: [],
    dl: []
  } as any;
  // kdo tu na hráče čeká z dřívějška, toho karta řekne a místo mu počítá
  {
    const crew = n.crew,
      pred = volnoJmen(kam);
    n.crew = [osoba(G, 700), osoba(G, 701)];
    over(
      maMesto(kam).kdo.length === 2 && volnoJmen(kam) === Math.max(0, pred - 2),
      `${kam}: se dvěma lidmi v cíli slibuje ${volnoJmen(kam)} míst, bez nich ${pred}`
    );
    n.crew = crew;
  }
  const slibMist = volnoJmen(kam);
  over(zacniTady(G), `${kam}: nepovedlo se`);
  over(volnoJmen() === slibMist, `${kam}: slíbeno ${slibMist} míst, je ${volnoJmen()}`);
  over(S.t === t, `${kam}: uběhlo ${S.t - t} minut`);
  over(domov() === kam && jeDomov(n) && !S.moc.osady[kam], `${kam}: domov je ${domov()}`);
  over(jeOsada(stary) && !!S.moc.osady.vorkuta?.kdo, `${kam}: ze starého domova není osada se správcem`);
  over(has(stary.sklad!, 'chleb') === 9 && !S.kram && !S.kramy!.vorkuta.Z.length, `${kam}: krám se přenesl, nebo se zboží svezlo`);
  const ch = stary.sklad!.findIndex(s => s.i === 'chleb');
  stary.sklad!.splice(ch, 1);
  over(
    JSON.stringify([stary.sklad, stary.yard, stary.puts, stary.stations, stary.lidi, stary.crew.map(q => q.id)]) === pred,
    `${kam}: starý domov se změnil`
  );
  over(S.parta.length === 1 && S.parta[0] === c && !n.crew.length, `${kam}: s hráčem je ${S.parta.length}, v novém domově ${n.crew.length}`);
  over(!zacniTady(G), `${kam}: dvakrát totéž`);
  // kdo zůstal ve starém domově, nebere místo v partě: v novém se dá přibrat plná parta, a ani tady ne přes strop
  {
    const umi = S.umi;
    S.umi = [...umi, 'velDruhy', 'velCeta'] as any;
    const bylo = S.parta.slice(),
      crew = stary.crew.slice();
    while (stary.crew.length < kolikJmen()) stary.crew.push(osoba(G, 400 + stary.crew.length));
    over(volnoJmen() === kolikJmen() - 1, `${kam}: po změně domova je volno ${volnoJmen()} z ${kolikJmen() - 1}`);
    over(!zaKoho().some(z => z.jak === 'pryc'), `${kam}: kvůli novému člověku by někdo odešel nadobro`);
    for (let i = 1; S.parta.length < kolikParty(); i++) {
      over(kamNovy() === 'parta', `${kam}: ${i + 1}. člověk nemůže jít s hráčem (${kamNovy() || 'nikam'})`);
      S.parta.push(osoba(G, 500 + i));
    }
    for (let i = 0; i < 20 && kamNovy() === 'doma'; i++) n.crew.push(osoba(G, 600 + i));
    over(
      S.parta.length + n.crew.length === kolikJmen() && !kamNovy(),
      `${kam}: v novém domově je ${S.parta.length + n.crew.length} lidí se jménem, strop ${kolikJmen()}`
    );
    S.parta = bylo;
    stary.crew = crew;
    n.crew = [];
    S.umi = umi;
  }
  // za měsíc tam pořád jsou, nikdo neodešel hlady a jde si pro ně dojít
  n.sklad = S.store;
  n.left = S.t;
  S.t += 30 * 1440;
  S.city = 'vorkuta';
  S.store = stary.sklad!;
  G.load();
  dozen(G);
  over(stary.crew.length === z.kdo.length, `${kam}: ze starého domova ubylo lidí: ${stary.crew.length} z ${z.kdo.length}`);
  for (const q of stary.crew) over(q.mood > 20 && !((q.zran || 0) > S.t), `${q.name}: nálada ${q.mood}`);
  if (stary.crew[0]) {
    const q = stary.crew[0];
    S.parta = [];
    over(vem(q) && S.parta.includes(q) && !stary.crew.includes(q), `${q.name}: nejde vzít s sebou`);
  }
  // a zpátky to jde stejně
  over(maDomov(stary) && zacniTady(G) && domov() === 'vorkuta' && jeOsada(n), `${kam}: zpátky to nejde (${tadyNe(G)})`);
  over(S.kram?.m === 'vorkuta' && !S.kramy!.vorkuta, `${kam}: starý krám se po návratu neotevřel`);
}
konec();

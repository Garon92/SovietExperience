// POZOR, PROZRAZUJE: kam se dá dojet, odtud se dá i zpátky, a kdo co dělá, ten to dělá doopravdy. Metro má stanici na obou koncích,
// vlak u nástupiště odjíždí na všechny strany stejně, expres jezdí podle řádu a u pultu stojí ti, kdo prodávají.
// node tools/test/spust.mjs tamizpet
import { konec, nova, osoba, over, pocet, presun } from './svet';
import { dayN, mk, S } from '../../src/core/state';
import { hash, R, rng } from '../../src/core/rng';
import { KRAJ } from '../../src/data/kraje';
import { MESTO } from '../../src/data/cities';
import { STANICE_M, TUNELY } from '../../src/data/moskva-metro';
import { PANI, SOK, VYSTAVISTE } from '../../src/data/moskva';
import { doCasti, doCastiJak, nove, uMetra } from '../../src/game/cestuj';
import { planCesty } from '../../src/game/doprava';
import { platny } from '../../src/game/domov';
import { novyClovek, tajnaCesta, tajRec, uloz, znami } from '../../src/game/lide';
import { drziM, kamMestem, mos, slovoPana } from '../../src/game/moskva';
import { makeNpc, zClovek } from '../../src/game/people';
import { odpovez } from '../../src/game/rozhovor';
import { slib, vUkolech } from '../../src/game/ukoly';
import { postav } from '../../src/game/svet';
import * as K from '../../src/game/koleje';
import * as KR from '../../src/game/kram';
import * as P from '../../src/game/pult';
import * as X from '../../src/game/expres';
import * as Z from '../../src/game/zastavky';

const POLEDNE = 16 * 1440 + 720;
// ═════════ metro: kam se jede, odtud se dá zpátky ═════════
for (const seed of [4242, 222, 1287]) {
  const { G } = nova('vorkuta', seed);
  S.t = POLEDNE;
  S.rub = 1e5;
  const M = mos();
  Object.assign(M, {
    pet: 99,
    dnes: {},
    st: Object.fromEntries(STANICE_M.map((_, i) => [i, 4])),
    tun: Object.fromEntries(TUNELY.map((_, i) => [i, 5]))
  });
  const jde = new Set<string>(),
    L: [string, string][] = [];
  for (const a of Object.keys(MESTO)) {
    const C = kamMestem(a);
    if (C.length < 2) continue;
    for (const id of C) {
      S.city = id;
      G.c = S.cities[id] ||= nove(id);
      G.city = postav(G.c);
      const metro = G.city.blds.filter((b: any) => b.kind === 'metro').length;
      over(metro < 2, `${id}: ${metro} stanice metra`);
      for (const k of C)
        if (k !== id) {
          const q = doCastiJak(G, k).find(q => q.id === 'metro');
          if (!q || q.ne) continue;
          jde.add(id + '>' + k);
          L.push([id, k]);
          // kde se vychází, tam se dá stát a je to u vchodu
          const p = uMetra(G)!;
          over(
            G.city.lvl.free(Math.round(p[0]), Math.round(p[1])) || G.city.lvl.free(Math.floor(p[0]), Math.floor(p[1])),
            `${id}: před metrem se nedá stát`
          );
        }
    }
  }
  over(L.length > 90, `metro (${seed}): jen ${L.length} směrů`);
  for (const [a, b] of L) over(jde.has(b + '>' + a), `metro (${seed}): z ${a} do ${b} jen tam`);
  if (seed === 4242) console.log(`  metro: ${L.length} směrů tam i zpátky`);
}
{
  // Výstaviště: vyjde se u vestibulu a zpátky to stojí tolik co tam
  const { G } = nova('vorkuta', 4242);
  S.t = POLEDNE;
  Object.assign(mos(), {
    pet: 99,
    dnes: {},
    st: Object.fromEntries(STANICE_M.map((_, i) => [i, 4])),
    tun: Object.fromEntries(TUNELY.map((_, i) => [i, 5]))
  });
  presun(G, 'moskva');
  G.city = postav(G.c);
  const load = G.load;
  G.load = () => (load.call(G), (G.city = postav(G.c)));
  const tam = doCastiJak(G, VYSTAVISTE).find(q => q.id === 'metro')!;
  let kde: any = null;
  G.naUlici = (p: any) => (kde = p);
  await doCasti(G, VYSTAVISTE, 'metro');
  over(S.city === VYSTAVISTE && kde && Math.hypot(kde[0] - uMetra(G)![0], kde[1] - uMetra(G)![1]) < 1, 'Výstaviště: hráč nevyšel u metra');
  const zpet = doCastiJak(G, 'moskva').find(q => q.id === 'metro');
  over(zpet && zpet.min === tam.min && zpet.ne === '', `Výstaviště: zpátky ${zpet?.min} min (${zpet?.ne}), tam ${tam.min}`);
}

// ═════════ osobní vlak: do první zastávky i dál odjíždí tentýž ═════════
{
  nova('vorkuta', 4242);
  S.rub = 1e5;
  S.trate = K.useky().map(u => K.klicTrati(u[0], u[1]));
  S.zast = {};
  for (const [a, b] of K.useky()) for (const z of Z.naUseku(a, b)) S.zast[z.id] = 1;
  let n = 0;
  for (const t of [9 * 1440 + 795, 30 * 1440 + 100]) {
    S.t = t;
    for (const [a, b] of K.useky())
      for (const z of Z.naUseku(a, b).filter(z => Z.stavi(z.id)))
        for (const [od, dal] of [
          [a, b],
          [b, a]
        ]) {
          S.city = od;
          const c = planCesty({ c: { met: {} } } as any, z.id, K.SPOJ()),
            d = planCesty({ c: { met: {} } } as any, dal, K.SPOJ());
          if (c.ne || d.ne || d.pres?.length !== 2) continue;
          const o = (q: any) => q.rych.find((r: any) => r[0].startsWith('odjezd') || r[0].startsWith('vlak už'))?.[0];
          n++;
          over(o(c) === o(d), `${od} → ${z.id}: ${o(c)}, dál do ${dal} ${o(d)}`);
          over(c.den < d.den, `${od}: zastávka ${z.id} je dál než ${dal}`);
        }
  }
  over(n > 300, 'osobní vlak: porovnáno jen ' + n);
  console.log(`  osobní vlak: ${n} směrů k polostanicím`);
}

// ═════════ expres od moře k moři ═════════
{
  const cela = () => {
    S.trate = K.useky().map(u => K.klicTrati(u[0], u[1]));
    S.zast = {};
    for (const [a, b] of K.useky()) for (const z of Z.naUseku(a, b)) S.zast[z.id] = 1;
    S.vcM = 3;
  };
  for (const [seed, kde] of [
    [4242, 'vorkuta'],
    [77, 'omsk'],
    [901, '']
  ] as [number, string][]) {
    nova(kde || 'gorkij', seed);
    S.t = 40 * 1440 + 700;
    S.rub = 1e5;
    cela();
    const c = Z.velka()!;
    over(!X.expresyTed().length && !X.expresV(c.L[3]).length, 'expres jezdí před dostavěním');
    // dostavěno na místě: tam projede první za hodinu a půl
    const most = Z.naUseku(c.L[4], c.L[5])[0];
    if (!kde && most) S.city = most.id;
    over(Z.pokrok()?.expres, 'expres nevyjel');
    if (!kde && most) over(X.expresV(most.id)[0]?.za < 130, `u posledního mostu projede až za ${X.expresV(most.id)[0]?.za}`);
    const L = c.L,
      n = L.length - 1;
    if (L.includes(kde)) {
      const v = X.expresV(kde).find(x => x.kam === L[n])!,
        h = ((S.t + v.za) % 1440) / 60;
      over(Math.abs(h - 21.67) < 0.1, `domov ${kde}: projede v ${h.toFixed(1)}`);
    }
    // co říká tabule, to se na mapě stane: v tu chvíli tam opravdu je a předtím není
    const t0 = S.t;
    let sledovano = 0;
    for (const dny of [0, 3.3, 11, 30]) {
      S.t = t0 + dny * 1440;
      const T = X.expresyTed();
      over(T.length >= (dny > 12 ? 5 : 1), `${dny}. den jezdí jen ${T.length}`);
      over(
        T.every(q => q.t >= 0 && q.t <= 1 && K.usek(q.a, q.b)),
        `${dny}. den: vlak mimo trať`
      );
      for (const m of L) {
        const V = X.expresV(m);
        over(V.length === (m === L[0] || m === L[n] ? 1 : 2), `${m}: ${V.length} směrů`);
        for (const v of V) {
          over(v.za <= v.odj && v.odj < (dny ? 21 : 12) * 1440, `${m}: odjezd za ${v.odj}`);
          const A = X.expresyTed(S.t + v.za + 1),
            // do minuty po příjezdu je nejdál pár kilometrů odsud
            blizko = A.some(q => (q.b === m ? 1 - q.t : q.a === m ? q.t : 9) * K.usek(q.a, q.b)[2] < 3);
          over(blizko, `${m} (${dny}. den): v ${Math.round(v.za)} tam žádný není`);
          sledovano++;
        }
      }
    }
    over(sledovano > 60, 'expres: málo průjezdů');
    // jízdenka: čas z tabule, stejný jízdní řád tam i na místě
    S.t = t0 + 20 * 1440;
    const velka = L.filter((m, i) => !i || i === n || MESTO[m].pop >= 4);
    over(velka.length > 5, 'expres staví jen v ' + velka.length);
    for (const od of velka)
      for (const kam of velka) {
        if (od === kam) continue;
        S.city = od;
        const c = planCesty({ c: { met: {} } } as any, kam, X.EXPRES()),
          e = X.expresem(od, kam)!;
        over(!c.ne && Math.abs(c.den * 1440 - e.za - e.jede) < 1 && c.jizdne! > 0, `expres ${od} → ${kam}: ${c.ne} ${c.den}`);
        const p = X.expresV(kam, S.t + e.za + e.jede + 1);
        over(p.some(q => q.za < 2 || q.odj < 500) || kam === L[0] || kam === L[n], `expres ${od} → ${kam}: v cíli v tu chvíli není`);
      }
    S.city = L.find(m => !velka.includes(m))!;
    over(planCesty({ c: { met: {} } } as any, L[n], X.EXPRES()).ne, 'expres nabízí jízdenku, kde nestaví');
    // zátaras: před ním všichni počkají, za ním nikdo není
    S.t = t0 + 20 * 1440;
    const i = Math.floor(n / 2),
      k = K.klicTrati(L[i], L[i + 1]),
      z = Z.naUseku(L[i], L[i + 1])[0];
    if (z) {
      S.zatar = [{ k, z: z.id, t: 'zavej', kr: z.kraj, od: dayN(), do: dayN() + 60 } as any];
      over(!X.expresV(L[2]).length, 'expres slibuje příjezd přes zátaras');
      S.t += 25 * 1440;
      const T = X.expresyTed();
      over(
        T.length > 4 && T.every(q => q.stoji && (q.b === L[i] || q.b === L[i + 1])),
        'před zátarasem: ' + T.map(q => q.b + (q.stoji ? '' : '!')).join()
      );
      S.zatar = [];
      over(X.expresV(L[2]).length === 2, 'po uvolnění trati expres nejezdí');
    }
  }
}

// ═════════ krám: kdo stojí u pultu, ten prodává, a kdo se nevejde, má svou práci ═════════
{
  const { G } = nova('vorkuta', 4242);
  S.t = 1440 * 6 + 480;
  S.rub = 900;
  G.c = S.cities.vorkuta;
  const krm = (l: number): KR.Kram => {
    const k = {
      m: 'vorkuta',
      p: [0, 0, 0],
      l,
      jm: 'A',
      b: 0,
      Z: [],
      c: {},
      d: {},
      t: S.t,
      pov: 50,
      D: [],
      dn: [0, 0, 0, 0],
      den: dayN(),
      ch: {},
      pr: {},
      ob: [],
      dl: []
    } as any;
    k.Z = [mk('chleb', 9), mk('caj', 9), mk('svicka', 6), mk('hodinky', 1)];
    return (S.kram = k);
  };
  for (const l of [1, 2, 3]) {
    const k = krm(l),
      L = [11, 12, 13, 14, 15].map((n, i) => osoba(G, n, { job: 'odpociva', dov: { obc: 10 + i * 15, mec: 5 } }));
    G.c.crew = L;
    let pred = KR.navstevnost(k).n,
      lidi = 0,
      sila = 0;
    for (const q of L) {
      const odejde = KR.vystrida(k);
      KR.kPultu(k, q);
      const V = L.filter((x: any) => x.job === 'prodava');
      over(V.length <= l, `krám ${l}: u pultu stojí ${V.length}`);
      over(q.job === 'prodava', `krám ${l}: kdo přišel, u pultu nestojí`);
      over(!odejde || (odejde.job !== 'prodava' && odejde.job !== 'odpociva'), `krám ${l}: kdo odešel, nemá co dělat (${odejde?.job})`);
      over(KR.prodavaci(k).length === V.length, `krám ${l}: počítá se ${KR.prodavaci(k).length} z ${V.length}`);
      // každý, kdo u pultu stojí, je v počtu zákazníků znát
      const n = KR.navstevnost(k).n,
        s = V.reduce((a: number, x: any) => a + platny(x, 'prodava'), 0);
      over(V.length > lidi ? n > pred : n === pred && s > sila, `krám ${l}: s ${q.dov.obc} u pultu ${pred.toFixed(1)} → ${n.toFixed(1)}`);
      pred = n;
      lidi = V.length;
      sila = s;
    }
    over(KR.prodavaci(k)[0] === L[4], `krám ${l}: v čele nestojí nejlepší`);
    KR.kPultu(k, L[4]);
    over(L[4].job !== 'prodava' && KR.navstevnost(k).n < pred, `krám ${l}: kdo odešel od pultu, pořád prodává`);
    G.c.crew = [];
    // hudba a zametený chodník zkrátí čekání i tomu, kdo prodává sám
    const cas = () => {
      let s = 0;

      for (let i = 0; i < 6000; i++) s += P.doDalsiho(k);
      return s / 6000;
    };
    const bez = cas();
    k.hud = S.t + 300;
    const hud = cas();
    k.uk = S.t + 300;
    const oboje = cas();
    over(
      hud < bez * 0.9 && oboje < hud * 0.95,
      `krám ${l}: čekání ${bez.toFixed(1)} → s hudbou ${hud.toFixed(1)} → i s čistým chodníkem ${oboje.toFixed(1)}`
    );
  }
  // zloděj, kontrola a dětské razítko: co je na tlačítku, to se stane
  const cty = (k: KR.Kram, d = 'delnik') => ({ G, k, p: { ...KR.prani(k, R), d }, n: P.clovek(d as any), id: 'h1' }) as any;
  let zamet = 0,
    vratil = 0;
  for (let i = 0; i < 120; i++) {
    const k = krm(2);
    if (i % 2) k.Z = k.Z.filter(s => !['chleb'].includes(s.i));
    const h = P.PRIBEHY.zlodej.f(cty(k))!,
      v = h.volby[1],
      chleb = pocet(k.Z, 'chleb');
    k.uk = 0;
    const r = v.f() as any;
    if (r.q !== 1) continue;
    if (v.cs === 'Nabídnout práci')
      (zamet++, over(k.uk! > S.t && pocet(k.Z, 'chleb') === chleb - 1, 'zloděj dostal práci, ale nezametl nebo nejedl'));
    else (vratil++, over(!k.uk && i % 2 === 1, 'bez oběda se nabízí práce'));
  }
  over(zamet > 10 && vratil > 10, `zloděj: ${zamet} zametlo, ${vratil} vrátilo`);
  {
    const k = krm(2);
    S.t = 9 * 1440 + 600;
    over(!P.PRIBEHY.kontrola.kdy!(cty(k, 'dite')) && P.PRIBEHY.kontrola.kdy!(cty(k)), 'na kontrolu chodí dítě');
    over(P.PRIBEHY.razitko.kdy!(cty(k, 'dite')) && !P.PRIBEHY.razitko.kdy!(cty(k)), 'dětské razítko nosí dospělý');
    const h = P.PRIBEHY.kontrola.f(cty(k))!,
      s = h.volby[0].da![0][0],
      n = s.n;
    over(/^1× /.test(h.volby[0].v!), 'kontrola: neřekne, kolik vezme');
    h.volby[0].f();
    over((k.Z.includes(s) ? s.n : 0) === n - 1, 'kontrola vzala víc než jeden kus');
    P.PRIBEHY.razitko.f(cty(k, 'dite'))!.volby.at(-1)!.f();
    over(!k.raz || k.raz <= dayN() + 10, 'dětské razítko platí jako úřední');
  }
}

// ═════════ koho hráč dovezl domů, ten tam žije dál ═════════
{
  const { G } = nova('vorkuta', 4242);
  G.mode = 'volno';
  S.cities.inta = nove('inta');
  let potkan = 0;
  for (let i = 0; i < 24; i++) {
    const c = novyClovek('vorkuta/s' + i, rng(i + 3), 'sever');
    uloz(c);
    c.pam.push(['caj', S.t]);
    c.prani = 'domu';
    c.pn = 'inta';
    c.taj = undefined;
    slib(G, c);
    over(
      (S.vezu || []).some((v: any) => v.id === c.id),
      'slíbený odvoz nečeká na cestu'
    );
    for (const v of S.vezu!) v.jede = 1 as any;
    S.city = 'inta';
    vUkolech.mesto(G, 'inta');
    over(c.mesto === 'inta', `${c.name} dojel domů a bydlí ve ${c.mesto}`);
    over(
      c.pam.some((p: any) => p[0] === 'odvez'),
      'na cestu si nevzpomene'
    );
    for (let n = 0; n < 30; n++)
      if (znami(rng(n * 7 + i), 's' + n)) {
        potkan++;
        break;
      }
    S.city = 'vorkuta';
    S.ukoly = [];
  }
  over(potkan > 20, `v novém městě se potká jen ${potkan} z 24`);
  // kdo bydlí s hráčem, ten u něj má postel dál
  const q = osoba(G, 77);
  G.c.crew = [q];
  S.lide[q.id].mesto = '';
  S.vezu = [{ id: q.id, kam: 'inta', jede: 1 } as any];
  S.city = 'inta';
  vUkolech.mesto(G, 'inta');
  over(S.lide[q.id].mesto === '', 'domácí se návštěvou odstěhoval');
}

// ═════════ skrytá cesta: dva poklopy, které spojuje podzemí, jinak se slibuje jen to, co je po bytech ═════════
{
  const { G } = nova('vorkuta', 4242);
  let cest = 0,
    skrysi = 0;
  for (const id of Object.values(KRAJ).map(k => k.start)) {
    presun(G, id);
    G.c = S.cities[id];
    G.city = postav(G.c);
    G.floor = null;
    G.view = { rechunk() {} };
    for (let n = 0; n < 4; n++) {
      const c = novyClovek(`${id}/s${n}`, rng(n + 40), 'sever');
      uloz(c);
      c.rysy = ['hodny'];
      c.taj = 'pruchod';
      G.c.tips = [];
      const pz = G.c.pz,
        pred = pz ? [...pz.o] : [],
        tipu = G.c.tips.length,
        je = tajnaCesta() >= 0;
      over(je ? /Pod městem/.test(tajRec(c)) : !/Pod městem/.test(tajRec(c)), `${id}: řekne „${tajRec(c)}“`);
      c.tajz = 1;
      const u = { npc: zClovek('s' + n, c, 5), x: 0, z: 0, head: null, klidne() {}, st: 'volno' } as any,
        r = odpovez(G, u, 'taj:mapa');
      if (je) {
        cest++;
        over(pz!.o.length === pred.length + 1 && G.c.tips.length === tipu, `${id}: skrytá cesta neotevřela druhý poklop`);
        over(r.pozn?.length === 3 && r.pozn[0].slice(5) !== r.pozn[1].slice(4), `${id}: cesta vede tam, odkud začíná (${r.pozn})`);
      } else {
        skrysi++;
        over(!/druhý vchod/.test(r.t), `${id}: slibuje druhý vchod: ${r.t}`);
        over(G.c.tips.length > tipu || /znáš/.test(r.t), `${id}: žádná adresa`);
      }
    }
  }
  over(cest > 8 && skrysi > 8, `skrytá cesta: ${cest} cest a ${skrysi} skrýší`);
}

// ═════════ koho odvedli, ten se nevrátí; jeho stánek má někdo jiný ═════════
{
  const { G } = nova('vorkuta', 4242);
  let trhu = 0,
    stejnych = 0;
  for (const m of Object.values(MESTO).slice(0, 90)) {
    presun(G, m.id);
    G.c = S.cities[m.id];
    for (const co of ['udat', 'vyhnat']) {
      const pred = makeNpc('trh', hash('trh' + G.c.seed), true),
        c = pred.c!;
      uloz(c);
      c.taj = co === 'udat' ? 'dezerter' : 'spion';
      c.tajz = 1;
      const u = { npc: pred, x: 0, z: 0, head: null, klidne() {}, st: 'volno' } as any;
      odpovez(G, u, 'taj:' + co);
      const po = makeNpc('trh', hash('trh' + G.c.seed), true);
      trhu++;
      stejnych += +(po.c!.por === c.por);
      over(po.c!.id !== c.id && po.c!.name !== c.name, `${m.id}: ${c.name} po „${co}“ zase prodává`);
      over(po.trader && po.goods.length > 0, `${m.id}: stánek po něm nic nemá`);
      over(co === 'udat' ? c.mesto === '' : !!MESTO[c.mesto] && c.mesto !== m.id, `${m.id}: po „${co}“ bydlí v „${c.mesto}“`);
    }
  }
  over(trhu > 100, 'málo trhů');
  over(stejnych < trhu * 0.12, `u stánku stojí někdo jiný se stejnou tváří: ${stejnych} z ${trhu}`);
  console.log(`  stánek převzatý: ${trhu}`);
}

// ═════════ dohoda, která stojí jiného spojence, to řekne předem; co kdo vrací, to hráč dostane ═════════
{
  const { G } = nova('vorkuta', 4242);
  presun(G, 'moskva');
  for (let c = 0; c < 7; c++)
    for (const stav of [0, 1, 2]) {
      S.mos = undefined as any;
      const M = mos(),
        sok = SOK[c];
      if (sok != null) M.pan[sok] = { s: stav, d: 1, vi: {} } as any;
      let okno: any;
      G.ui.situace = async (q: any) => {
        okno ||= q.s;
      };
      G.save = () => {};
      await slovoPana(G, c);
      over(!!okno, `pán ${c}: neřekl nic`);
      over(!!okno.ztrata === (sok != null && stav > 0), `pán ${c}, sok ${stav}: varování ${JSON.stringify(okno.ztrata)}`);
      if (stav === 2 && sok != null) {
        over(okno.ztrata.t.includes(PANI[sok].cs) && okno.ztrata.m.includes(PANI[sok].darK), `pán ${c}: neřekne, o co hráč přijde`);
        okno.o[0].ok.fce();
        over(!drziM(sok), `pán ${c}: varoval zbytečně`);
      }
      const f = okno.o[0].ok;
      over(/podal zpátky/.test(f.t) === !!f.give, `pán ${c}: vrací jen slovem`);
      over(!/do rána|celou noc/.test(f.t) || (f.h || 0) !== 6, `pán ${c}: šest hodin přes den skončí ráno`);
    }
}
konec();

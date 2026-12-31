// Který kus je lepší: batoh, výkup, parta i dílna musí říct totéž a co hra slíbí předem, to musí vyjít.
import { ITEMS } from '../../src/data/items';
import { MOD, type Mod } from '../../src/data/rules';
import { MESTO } from '../../src/data/cities';
import { RECEPTY } from '../../src/data/kraft';
import { dilyVeci, druhVeci } from '../../src/data/dilna';
import { S, St, has, it, mk, vyrobene } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { coObleci, jasneHorsi, jasneLepsi, lepsiNaDruha, rozdily, score, silaDruha } from '../../src/ui/porovnej';
import { facts, pruhQ, schovej } from '../../src/ui/kit';
import { T } from '../../src/ui/rozhovor';
import { zapis } from '../../src/ui/tip';
import * as D from '../../src/game/dilna';
import { kdeStoji } from '../../src/game/stanice';
import { akceDruha, dostrelDruha } from '../../src/game/parta';
import { ochranaKusu, zasekne } from '../../src/game/vystroj';
import { vybavaTam } from '../../src/game/sila';
import { boj, konec, nova, over } from './svet';

const VYB = Object.values(ITEMS).filter(d => d.slot),
  kus = (i: string, o: Partial<St> = {}): St => ({ i, n: 1, q: 1, m: [], ...o }) as St,
  r = rng(2410);
/** Hráč stojí doma u ponku, šicího stroje i kamen daného stupně. */
const uPonku = (G: any, l: number, c = G.c) => {
  G.isHome = () => true;
  for (const st of ['ponk', 'sici', 'lekar', 'zbrojnice', 'kamna']) c.stations[st] = l;
  const [b, sec, f] = kdeStoji(c, 'ponk')!.split('/').map(Number);
  G.floor = { b: { id: b }, sec, f };
};

// ——— 1. dva stejné kusy, jeden s bonusem navíc: lepší přežije výkup a oblékne se sám, ať se začne kterýmkoliv ———
{
  nova('vorkuta', 4242);
  let dvojic = 0;
  const M = (Object.keys(MOD) as Mod[]).filter(m => !['eat', 'nafta'].includes(m));
  for (const d of VYB)
    for (const m of M)
      for (const [a, b] of [
        [0, 1],
        [3, 6]
      ]) {
        const hor = kus(d.id, { m: a ? [[m, a]] : [] }),
          lep = kus(d.id, { m: [[m, b]] });
        dvojic++;
        over(!jasneHorsi(lep, [hor], [hor, lep]), `${d.id} ${m} ${a}/${b}: lepší kus by šel do výkupu`);
        over(jasneHorsi(hor, [lep], [lep, hor]), `${d.id} ${m} ${a}/${b}: horší kus by ve výkupu zůstal`);
        over(jasneLepsi(lep, hor) && !jasneLepsi(hor, lep), `${d.id} ${m} ${a}/${b}: sám se neoblékne ten lepší`);
        if (d.slot !== 'zbran')
          for (const L of [
            [hor, lep],
            [lep, hor]
          ])
            over(coObleci({}, L)[0] === lep, `${d.id} ${m} ${a}/${b}: záleží na pořadí v batohu`);
      }
  over(dvojic > 1500, `málo dvojic: ${dvojic}`);
}
// ——— 2. náhodný batoh: obléct lepší nic neubere, na pořadí nezáleží a podruhé už není co ———
{
  nova('vorkuta', 4242);
  const nahodny = () => {
    const s = mk(r.pick(VYB).id, 1, 0, r.int(0, 3), 0.4, 4, 1);
    s.o = r.int(0, 90);
    return s;
  };
  let obleceno = 0;
  for (let k = 0; k < 150; k++) {
    const eq: Partial<Record<string, St>> = {};
    for (let j = 0; j < 8; j++) {
      const s = nahodny();
      eq[it(s).slot!] = s;
    }
    const L = Array.from({ length: 24 }, nahodny),
      a = coObleci(eq, L),
      b = coObleci(eq, [...L].reverse());
    over(
      a.length === b.length && a.every(s => b.some(x => it(x).slot === it(s).slot && Math.abs(score(x) - score(s)) < 0.01)),
      'jiné pořadí v batohu obleče něco jiného'
    );
    for (const s of a) {
      const ma = eq[it(s).slot!];
      obleceno++;
      if (ma) for (const x of rozdily(s, ma)) over(x.v > 0 || !!x.jen || x.cs === 'opotřebení', `${s.i} místo ${ma.i}: ubere ${x.o} ${x.cs}`);
      eq[it(s).slot!] = s;
    }
    over(!coObleci(eq, L).length, 'po obléknutí lepšího zbylo ještě něco lepšího');
    // co by šlo pryč jedním tlačítkem, to není v ničem lepší než to, co má na sobě
    for (const s of L)
      if (jasneHorsi(s, [eq[it(s).slot!]], L))
        over(
          !rozdily(s, eq[it(s).slot!]!).some(x => x.v > 0 && !x.jen && x.cs !== 'opotřebení'),
          `${s.i}: výkup by vzal kus, který je v něčem lepší`
        );
  }
  over(obleceno > 60, `málo oblékání: ${obleceno}`);
}
// ——— 3. parťák: Vybavit nikdy neubere ránu a karta říká, co s tou zbraní svede on ———
{
  nova('vorkuta', 4242);
  const Z = VYB.filter(d => d.slot === 'zbran');
  let zmen = 0;
  for (const lvl of [1, 2, 6])
    for (const mrs of [4, 8]) {
      S.a.mrs = mrs;
      const q: any = { id: 'p', name: 'Jan', lvl, dov: { str: 30, tez: 30 } };
      for (const d of Z) {
        for (let k = 0; k < 30; k++) {
          const a = kus(d.id, { q: r.int(0, 3), o: r.int(0, 90) }),
            b = kus(d.id, {
              q: r.int(0, 3),
              o: r.int(0, 90),
              m: [
                ['ap', 1],
                ['gun', 14]
              ] as any
            }),
            z = lepsiNaDruha('zbran', [b], a, q);
          if (!z) continue;
          zmen++;
          over(it(b).dmg![0] + it(b).dmg![1] > it(a).dmg![0] + it(a).dmg![1], `${d.id}: parťák dostal slabší kus ${it(a).dmg} → ${it(b).dmg}`);
        }
        const s = kus(d.id, { m: [['ap', 1]] as any }),
          F = facts(s, q),
          ran = Math.floor(akceDruha(q) / d.ap!);
        over(F.includes(`${ran}× za tah`), `${d.id} úroveň ${lvl}: karta ${F.find(f => /za tah/.test(f))}, zvládne ${ran}`);
        over(!F.some(f => f.startsWith(MOD.ap[0])), `${d.id}: karta parťáka slibuje bonus, který nevyužije`);
        if (d.rng! > 14) over(F.includes(`dostřel ${dostrelDruha(d)} z ${d.rng} m`), `${d.id}: dostřel na kartě ${F.find(f => /dostřel/.test(f))}`);
      }
      // napříč druhy: po výměně nesmí mít menší sílu
      for (let k = 0; k < 200; k++) {
        const a = kus(r.pick(Z).id, { q: r.int(0, 3), o: r.int(0, 90) }),
          b = kus(r.pick(Z).id, { q: r.int(0, 3), o: r.int(0, 90) });
        if (lepsiNaDruha('zbran', [b], a, q)) over(silaDruha(b, q) > silaDruha(a, q), `${a.i} → ${b.i}: síla klesla`);
      }
    }
  over(zmen > 300, `málo výměn: ${zmen}`);
}
// ——— 4. zdokonalení: náboje se neztratí a na díly padne jen to, co sedne ———
{
  const Z = VYB.filter(d => d.slot === 'zbran' && d.ammo);
  for (const d of Z)
    for (const q of [1, 2])
      for (const kde of ['inv', 'store'] as const) {
        const { G } = nova('vorkuta', 4242);
        uPonku(G, 3);
        const s = kus(d.id, { q, z: 1 }),
          dil = kus(d.id, { q, z: d.mag || 1 }),
          cizi = Z.filter(x => x.ammo !== d.ammo).map(x => kus(x.id, { q }));
        S.inv = [s, { i: d.ammo!, n: 3 } as St];
        S.store = [...cizi, { i: 'soucastky', n: 50 }, { i: 'izolepa', n: 50 }, { i: 'hrebiky', n: 50 }, { i: 'ocel', n: 50 }] as St[];
        over(!G.naDily(s) && !G.upgrade(s), `${d.id}: na díly by padla zbraň na jiný náboj (${G.naDily(s)?.i})`);
        S[kde].push(dil);
        const nab = () =>
            has(S.inv, d.ammo!) + has(S.store, d.ammo!) + [...S.inv, ...S.store].reduce((a, x) => a + (ITEMS[x.i].ammo === d.ammo ? x.z || 0 : 0), 0),
          pred = nab();
        over(G.naDily(s) === dil && G.upgrade(s) && s.q === q + 1, `${d.id} ${q}: zdokonalit nešlo`);
        over(![...S.inv, ...S.store].includes(dil), `${d.id}: díl zůstal ležet`);
        over(nab() === pred, `${d.id} ${q} ${kde}: nábojů ${pred} → ${nab()}`);
      }
  // o hodně lepší kus se sám nevezme, ale vybrat jde
  const { G } = nova('vorkuta', 4242);
  uPonku(G, 3);
  const s = kus('samopal', { q: 1 }),
    drahy = kus('samopal', { q: 4 }),
    svd = kus('svd', { q: 1 });
  S.inv = [s, drahy];
  S.store = [
    { i: 'soucastky', n: 50 },
    { i: 'izolepa', n: 50 },
    { i: 'hrebiky', n: 50 },
    { i: 'ocel', n: 50 }
  ] as St[];
  over(!G.naDily(s) && G.kNaDilum(s).includes(drahy) && !G.upgrade(s), 'kus ze Západu by padl na díly sám');
  S.inv.push(svd);
  over(G.naDily(s) === svd, 'zbraň na stejný náboj na díly nesedla');
  over(G.upgrade(s, drahy) && S.inv.includes(svd) && !S.inv.includes(drahy), 'vybraný kus na díly nepadl');
}
// ——— 5. výroba: co karta slíbí, je nejhorší, co může vyjít, a ze Západu se nevyrobí nic ———
{
  const { G } = nova('vorkuta', 4242),
    R = RECEPTY.filter(x => ITEMS[x.out].slot);
  let ruzne = 0;
  for (const mesto of ['vorkuta', 'moskva'])
    for (const [lvl, mec] of [
      [1, 0],
      [2, 30],
      [3, 60],
      [3, 100]
    ]) {
      (S.cities as any)[mesto] ||= { ...G.c, id: mesto, stations: {} };
      S.city = mesto;
      const c = S.cities[mesto] as any;
      uPonku(G, lvl, c);
      for (const k in S.dov) (S.dov as any)[k] = mec;
      for (const x of R) {
        if (x.lvl > lvl) continue;
        const J = D.jakostVyroby(G, x);
        over(
          Math.abs(J.P.reduce((a, y) => a + y, 0) - 100) < 0.01 && J.P.every(y => y >= -1e-9) && !J.P[4],
          `${x.id}: poměr ${J.P.map(y => y.toFixed(1))}`
        );
        over(J.jiste <= 2 && !J.P.slice(0, J.jiste).some(y => y > 0), `${x.id} dílna ${lvl}: jisté ${J.jiste}`);
        const dobre = it(kus(x.out, { q: J.jiste }));
        for (let k = 0; k < 12; k++) {
          S.store = x.need.map(([i, n]) => ({ i, n: n * 3 }) as St);
          S.inv = [];
          if (!S.plany.includes(x.id)) S.plany.push(x.id);
          if (!D.vyrob(G, x)) break;
          const s = [...S.store, ...S.inv].find(y => y.i === x.out && ITEMS[y.i].slot);
          if (!s) continue;
          ruzne++;
          over((s.q || 0) >= J.jiste && (s.q || 0) <= 3, `${x.id} ${mesto} dílna ${lvl}: vyšlo ${s.q}, jisté je ${J.jiste}`);
          const d = it(s) as any;
          for (const p of ['arm', 'heat', 'cap'])
            if ((dobre as any)[p] > 0) over(d[p] >= (dobre as any)[p], `${x.id}: ${p} ${d[p]} místo slíbených ${(dobre as any)[p]}`);
          if (d.dmg) over(d.dmg[0] >= dobre.dmg![0] && d.dmg[1] >= dobre.dmg![1], `${x.id}: rána ${d.dmg} místo ${dobre.dmg}`);
        }
      }
    }
  // ani dvůr v bohatém městě neušije nic ze Západu
  S.city = 'moskva';
  const L: St[] = [];
  vyrobene(L, 'vatnik', 1200);
  over(
    L.length === 1200 && L.every(s => (s.q || 0) <= 3) && L.some(s => s.q === 0) && L.some(s => (s.q || 0) >= 2),
    `dvůr ušil ${[0, 1, 2, 3, 4].map(q => L.filter(s => (s.q || 0) === q).length)}`
  );
  over(ruzne > 800, `málo výroby: ${ruzne}`);
}
// ——— 6. výměna dílu: náhled je přesně to, co z ponku vyjde ———
{
  const { G } = nova('vorkuta', 4242);
  uPonku(G, 2);
  let vymen = 0,
    mlada = 0;
  for (const d of VYB) {
    if (!druhVeci(d)) continue;
    dilyVeci(d).forEach((p, j) => {
      for (const m of p.na)
        for (const o of [0, 40, 60]) {
          const s = kus(d.id, { o, q: r.int(0, 3) });
          if (D.dily(s)[j] === m) continue;
          S.inv = [s];
          S.store = [{ i: m, n: 20 } as St];
          const slib = it(D.poVymene(G, s, j, m)),
            slibO = D.poVymene(G, s, j, m).o || 0;
          if (!D.vymen(G, s, j, m)) continue;
          vymen++;
          if (slibO < o) mlada++;
          over(
            JSON.stringify(it(s)) === JSON.stringify(slib) && (s.o || 0) === slibO,
            `${d.id} ${p.cs} ${m} při ${o} %: vyšlo něco jiného než v náhledu`
          );
        }
    });
  }
  over(vymen > 400 && mlada > 200, `málo výměn: ${vymen}, omlazených ${mlada}`);
}
// ——— 7. záření: karta, rada i dávka počítají stejně a filtr se radou nespotřebuje ———
{
  const { G } = nova('vorkuta', 4242);
  for (const i of ['gp5', 'sala', 'kukla', 'svarbryle'])
    for (const q of [0, 1, 2, 3, 4])
      for (const o of [0, 50, 90])
        for (const filtr of [true, false]) {
          S.eq = { oblicej: kus(i, { q, o }) } as any;
          S.inv = [];
          S.filt = filtr ? 90 : 0;
          const karta = ochranaKusu(S.eq.oblicej!),
            zb = S.filt;
          over(S.filt === zb, 'karta spotřebovala filtr');
          S.rad = 0;
          (G as any).ozareni(1, 10);
          const davka = S.rad;
          S.eq = {} as any;
          S.rad = 0;
          (G as any).ozareni(1, 10);
          over(
            Math.abs((1 - davka / S.rad) * 100 - karta) < 0.6,
            `${i} ${q} opotřebení ${o}${filtr ? '' : ' bez filtru'}: karta ${karta} %, zastaví ${((1 - davka / S.rad) * 100).toFixed(1)} %`
          );
        }
  S.filt = 90;
  over(ochranaKusu(kus('gp5', { q: 3 })) > ochranaKusu(kus('gp5', { q: 0 })), 'lepší plynovka nechrání líp');
}
// ——— 8. bubliny: co je v textu, to se v nich ukáže, i když jsou v něm znaky, kterými se řádky dělí ———
{
  nova('vorkuta', 4242);
  const cti = (t: string) => zapis({ dataset: { tip: t.slice(10, -1).replace(/&quot;/g, '"') }, textContent: '' } as any)!,
    b = cti(
      T(
        'a|b;c=d',
        'x|y',
        [
          ['r=1;', 'v|2', 1],
          ['druhý', 3, -1]
        ],
        'k|1'
      )
    );
  over(b.h === 'a|b;c=d' && b.p === 'x|y' && b.d === 'k|1', `bublina: ${JSON.stringify(b)}`);
  over(
    JSON.stringify(b.r) ===
      JSON.stringify([
        ['r=1;', 'v|2', 1],
        ['druhý', '3', -1]
      ]),
    `řádky bubliny: ${JSON.stringify(b.r)}`
  );
  for (const m of Object.values(MESTO)) {
    const p = pruhQ(vybavaTam(m.id)),
      x = cti(T('Síla místa', 'věta', [['výbava', p]]));
    over(x.r!.length === 1 && x.r![0][1] === p, `${m.id}: bublina síly místa se rozsypala`);
  }
  over(!/[|;=]/.test(schovej('|;=')), 'oddělovače se neschovaly');
}
// ——— 9. Jistota a zaseknutí: co ukazuje karta v boji, to rána udělá ———
await (async () => {
  const Z = VYB.filter(d => d.slot === 'zbran' && d.id !== 'raketnice');
  let ran = 0;
  for (const d of Z)
    for (const jista of [false, true]) {
      const { f, postav } = boj(),
        u = postav('medved', 3);
      S.a.sil = 5;
      S.eq = { zbran: kus(d.id, { z: d.mag || 0 }) } as any;
      S.hold = 'zbran';
      S.inv = d.ammo ? [{ i: d.ammo, n: 200 } as St] : [];
      for (let k = 0; k < 25; k++) {
        u.hp = u.max = 5000;
        u.fx = {};
        u.foe = { ...u.foe };
        f.used = new Set(jista ? ['+jiste'] : []);
        f.my = true;
        const [a, b] = f.odhad(u),
          crit = Math.ceil(b * 1.8) + 2;
        if (jista) over(f.chance(u) === 100, `${d.id}: Jistota má šanci ${f.chance(u)}`);
        await f.zasah(u, it(S.eq.zbran!), {});
        const ubylo = Math.round(5000 - u.hp);
        ran++;
        over(ubylo >= a - 1 && ubylo <= (jista ? b + 1 : crit), `${d.id}${jista ? ' s Jistotou' : ''}: karta ${a}–${b}, ubylo ${ubylo}`);
      }
    }
  over(ran > 900, `málo ran: ${ran}`);
  const { f } = boj();
  for (const o of [0, 45, 70, 88, 100])
    over(f.selze(kus('pistole', { o })) === Math.round(zasekne(kus('pistole', { o }), true)), `zaseknutí při ${o} %`);
})();
konec();

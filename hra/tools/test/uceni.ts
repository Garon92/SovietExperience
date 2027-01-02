// Lidé doma si předávají, co umí: učeň se vyučí, zůstane u práce a mistr může jít. A vlastní hlídka podrží světlo jinde.
import { over, konec, nova, osoba } from './svet';
import { S, dayN } from '../../src/core/state';
import { denDoma, hlidkuji, jinaPrace, PRACED, uciSe } from '../../src/game/domov';
import { dejPraci, doUceni, dniUceni, krokUcne, mistri, mistrU, procStoji, svojePrace, zUceni } from '../../src/game/uceni';
import { kPultu, prodavaci } from '../../src/game/kram';
import { delaCo } from '../../src/ui/lidi';
import { denVyprav } from '../../src/game/vyprava';
import { odolnost, posily, vyjezd, naOkraji } from '../../src/game/tma';
import { kmCesty } from '../../src/game/doprava';
import { MESTO } from '../../src/data/cities';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { dozen } from '../../src/game/cestuj';

const DEN = (G: any, N: string[]) => {
  S.t += 1440;
  denVyprav(G, N);
  denDoma(G, N, () => {});
};
{
  const { G } = nova('vorkuta', 11),
    c = G.c,
    m = osoba(G, 1, { job: 'opravuje', dov: { mec: 72 }, ver: 90, rysy: [] }),
    q = osoba(G, 2, { job: 'hleda', dov: { mec: 6, zam: 20 }, ver: 90, rysy: [] }),
    sam = osoba(G, 3, { job: 'opravuje', dov: { mec: 6 }, ver: 90, rysy: [] });
  c.crew = [m, q, sam];
  for (let i = 0; i < 400; i++) S.store.push({ i: 'tusonka', n: 1 } as any);
  over(!mistri(m, c).length, 'mistr se od nikoho neučí');
  const L = mistri(q, c);
  over(L.length === 1 && L[0].m === m && L[0].p === 'opravuje', 'učeň má na výběr mistra');
  doUceni(q, m, 'opravuje');
  const slib = dniUceni(q, m, 'opravuje');
  over(q.job === 'opravuje' && !jinaPrace(q), 'učeň dělá to, co se učí');
  const N: string[] = [];
  let dni = 0;
  while (q.uci && dni < 60) (dni++, (m.ver = q.ver = sam.ver = 90), (m.mood = q.mood = sam.mood = 1), DEN(G, N));
  over(!q.uci && q.vyuc === 'opravuje', `vyučil se (${dni} dní)`);
  over(dni === slib, `slíbeno ${slib} dní, trvalo ${dni}`);
  over(dni > 5 && dni < 25, `učení trvá rozumně dlouho (${dni} dní)`);
  over(N.filter(x => /vyučen/.test(x)).length === 1, 'ráno se to hráč dozví jednou');
  over((q.dov!.mec || 0) > (sam.dov!.mec || 0) + 20, 'sám by se to tak rychle nenaučil');
  q.dov!.zam = 90;
  over(!jinaPrace(q) && q.job === 'opravuje', 'vyučený u práce zůstane');
  // mistr odjel: učení počká; odešel navždy: učeň dělá zase to svoje
  const r = osoba(G, 4, { job: 'hleda', dov: { mec: 5, zam: 30 }, ver: 90, rysy: [] });
  c.crew.push(r);
  doUceni(r, m, 'opravuje');
  c.crew = c.crew.filter((x: any) => x !== m);
  S.parta = [m];
  const b = r.dov!.mec!;
  DEN(G, N);
  over(!!r.uci && r.dov!.mec! - b < 1.5, 'bez mistra to stojí');
  S.parta = [];
  DEN(G, N);
  over(!r.uci && r.job === 'hleda', 'když mistr odešel navždy, dělá zase to svoje');
  doUceni(r, q, 'opravuje');
  zUceni(r);
  over(r.job === 'hleda' && !r.uci, 'učení jde zrušit');
}
// kdo se učí a zrovna stojí u pultu, ten tam zůstane, ať učení zruší hráč, nebo mistr odejde navždy. Od pultu jde k tomu, co umí nejlíp
for (const { start } of KRAJE_SVAZU)
  for (const [p, dov] of [
    ['opravuje', 'mec'],
    ['hlida', 'str'],
    ['leci', 'lec'],
    ['pestuje', 'var']
  ] as const)
    for (const jak of ['hráč', 'mistr', 'u práce'] as const) {
      const { G } = nova(start, 77),
        c = G.c,
        m = osoba(G, 1, { job: p, dov: { [dov]: 72 }, ver: 90, rysy: [] }),
        q = osoba(G, 2, { job: 'hleda', dov: { [dov]: 6, zam: 30, obc: 20 }, ver: 90, rysy: [] }),
        kdo = `${start}, ${p}, končí ${jak}`;
      c.crew = [m, q];
      for (let i = 0; i < 60; i++) S.store.push({ i: 'tusonka', n: 1 } as any);
      S.kram = { m: S.city, p: [20, 20, 0], l: 1, jm: 'ЗАРЯ', b: 0, Z: [], c: {}, d: {}, t: S.t, pov: 75, D: [], dn: [0, 0, 0, 0], den: dayN(), ch: {}, pr: {}, ob: [], dl: [] } as any; // prettier-ignore
      doUceni(q, m, p);
      if (jak !== 'u práce') {
        kPultu(S.kram!, q);
        over(q.job === 'prodava' && !!q.uci, `${kdo}: k pultu si nestoupl`);
      }
      if (jak === 'mistr') {
        c.crew = [q];
        DEN(G, []);
      } else zUceni(q);
      over(!q.uci && !q.vyuc, `${kdo}: učí se dál`);
      if (jak === 'u práce') over(q.job === 'hleda', `${kdo}: místo svého dělá ${q.job}`);
      else {
        over(q.job === 'prodava' && prodavaci(S.kram!).includes(q), `${kdo}: krám zůstal bez prodavače, dělá ${q.job}`);
        kPultu(S.kram!, q);
        over(q.job === 'hleda' && !q.pred, `${kdo}: od pultu šel dělat ${q.job}`);
      }
    }
// co se stalo lidem, to se hráč dozví i po návratu z cesty, a napřed
for (const zprav of [0, 1, 2, 3, 5]) {
  const { G } = nova('vorkuta', 11),
    c = G.c,
    N: string[] = [];
  c.crew = [osoba(G, 1, { job: 'hleda', ver: 90, rysy: [] })];
  c.bez = {
    dni: 1,
    co: {},
    N: [...Array.from({ length: zprav }, (_, i) => `Domluvili se, že pokoj ${i} vymalují`), 'Boris je vyučený. Ivan už doma být nemusí']
  } as any;
  c.left = S.t - 1440;
  N.push(...dozen(G as any));
  over(N.filter(x => /vyučený/.test(x)).length === 1, `${zprav} zpráv navíc: o vyučení se po návratu neví: ${N.join(' · ')}`);
  over(
    N.filter(x => /Domluvili/.test(x)).length === Math.min(2, zprav),
    `${zprav} zpráv navíc: ostatních je ${N.filter(x => /Domluvili/.test(x)).length}`
  );
}
{
  const { G } = nova('vorkuta', 11),
    c = G.c;
  c.crew = [1, 2, 3].map(i => osoba(G, i, { job: 'hlida', dov: { str: 20 * i }, ver: 60, rysy: [], lvl: 4 }));
  for (let i = 0; i < 200; i++) S.store.push({ i: 'tusonka', n: 1 } as any);
  for (const id of Object.keys(MESTO)) if (MESTO[id].kraj === MESTO.vorkuta.kraj && id !== 'vorkuta') (S.svit ||= {})[id] = 1;
  const km = (m: string) => kmCesty('vorkuta', m),
    O = naOkraji().sort((a, b) => km(a.m) - km(b.m)),
    cil = O[0],
    zitra = Math.floor(S.t / 1440);
  over(km(O[O.length - 1].m) > 900 && !vyjezd(O[O.length - 1].m, zitra).length, 'kam by to do večera nestihli, tam nejedou');
  over(cil, 'nějaké město je na okraji světla');
  if (cil) {
    const n = Math.floor(S.t / 1440) + 2;
    S.tma = { m: {}, od: 0, st: {}, la: {}, hr: { m: cil.m, n, k: cil.k } } as any;
    (S as any).dif = 1;
    const P = odolnost(cil.m, cil.k).p,
      V = vyjezd(cil.m, n),
      v = posily(G).find(x => /svoje/.test(x.cs))!;
    over(V.length === 2 && V[0].dov!.str === 60 && V[1].dov!.str === 40, 'jedou dva nejlepší');
    over(v && v.cs.length <= 26 && v.ok.t!.length <= 90, 'volba je v nabídce a vejde se');
    v.ok.fce!();
    over(V.every(q => q.vyp === 'hlidka') && hlidkuji(c).length === 1, 'doma nehlídají');
    over(S.tma!.st[cil.m] >= n, 'světlo tu noc vydrží');
    over(!posily(G).some(x => /svoje/.test(x.cs)), 'podruhé se nenabízí');
    const slib = +v.vp!.match(/\d+/)![0],
      N: string[] = [],
      od = dayN();
    while (V.some(q => q.vyp) && dayN() - od < 20) DEN(G, N);
    over(dayN() - od === slib, `slíbeno ${slib} dní, vrátili se za ${dayN() - od}`);
    over(hlidkuji(c).length === 3 && N.some(x => /zpátky z hlídky/.test(x)), 'vrátí se na svoje místa a hráč to ví');
    over(odolnost(cil.m, cil.k).p >= Math.min(94, P + 12), `město se to naučilo napořád (${P} → ${odolnost(cil.m, cil.k).p})`);
  }
}
// ——— kdo odskočí k pultu, lehne nebo odjede, tomu se učení ani řemeslo neztratí ———
const PRACE = Object.keys(PRACED).filter(p => !['hleda', 'prodava', 'vari'].includes(p));
const novyKram = (G: any) =>
  (S.kram = {
    m: G.c.id,
    p: [20, 20, 0],
    l: 1,
    jm: 'ЗАРЯ',
    b: 0,
    Z: [],
    c: {},
    d: {},
    t: S.t,
    pov: 75,
    D: [],
    dn: [0, 0, 0, 0],
    den: dayN(),
    ch: {},
    pr: {},
    ob: [],
    dl: []
  } as any);
const klid = (...L: any[]) => L.forEach(q => ((q.ver = 60), (q.mood = 1)));
for (const p of PRACE)
  for (const jak of ['nic', 'zaskok', 'mistruPultu', 'mistrLezi', 'mistrPryc', 'ucenLezi']) {
    const { G } = nova('vorkuta', 4242),
      c = G.c,
      d = PRACED[p];
    (c.stations as any).truhlik = 1;
    const m = osoba(G, 1, { job: p, dov: { [d]: 72 }, ver: 49, rysy: [] }),
      q = osoba(G, 2, { job: 'hleda', dov: { [d]: 6, zam: 34 }, ver: 49, rysy: [] }),
      k = novyKram(G);
    c.crew = [m, q];
    for (let i = 0; i < 500; i++) S.store.push({ i: 'tusonka', n: 1 } as any);
    const v = mistri(q, c).find(x => x.m === m && x.p === p);
    over(v && !v.umi, `${p}: mistr se nabízí`);
    doUceni(q, m, p);
    const slib = dniUceni(q, m, p);
    over(krokUcne(q, c) > 1 && mistrU(q, c) === m && !procStoji(q, c), `${p}: učí se`);
    let stalo = 0;
    const stoji = (co: string) => {
      over(krokUcne(q, c) === 1 && !mistrU(q, c) && procStoji(q, c), `${p}, ${co}: učení stojí a je řečeno proč`);
      over(delaCo(G, q).includes(co === 'ucenLezi' ? 'Stůně' : procStoji(q, c)), `${p}, ${co}: karta to ukáže`);
      const b = q.dov![d]!;
      for (let i = 0; i < 3; i++) {
        klid(m, q);
        // doktor doma by nemoc zkrátil
        for (const x of [m, q]) if (x.zran) x.zran = S.t + 1440 * 3;
        DEN(G, []);
        stalo++;
      }
      over(q.dov![d]! - b < 2.6 && q.uci?.u === m.id, `${p}, ${co}: mezitím se skoro nic nenaučí (${(q.dov![d]! - b).toFixed(1)})`);
    };
    if (jak === 'zaskok') {
      kPultu(k, q);
      over(prodavaci(k)[0] === q, `${p}: stojí u pultu`);
      stoji(jak);
      kPultu(k, q);
    } else if (jak === 'mistruPultu') {
      kPultu(k, m);
      stoji(jak);
      over(!mistri(osoba(G, 9, { job: 'hleda', dov: { zam: 20 }, rysy: [] }), c).some(x => x.m === m), `${p}: od pultu neučí`);
      kPultu(k, m);
      over(m.job === p, `${p}: mistr se vrátil ke svému (${m.job})`);
    } else if (jak === 'mistrLezi') {
      m.zran = S.t + 1440 * 3.2;
      stoji(jak);
    } else if (jak === 'mistrPryc') {
      m.vyp = 'trasa';
      stoji(jak);
      delete m.vyp;
    } else if (jak === 'ucenLezi') {
      q.zran = S.t + 1440 * 3.2;
      stoji(jak);
    }
    if (m.zran) m.zran = 0;
    if (q.zran) q.zran = 0;
    over(q.job === p && krokUcne(q, c) > 1, `${p}, ${jak}: učení jde dál (${q.job})`);
    let dni = 0;
    while (q.uci && dni < 60) (klid(m, q), dni++, DEN(G, []));
    over(q.vyuc === p && q.job === p && dni <= slib + 1 && dni >= slib - 2 - stalo, `${p}, ${jak}: slíbeno ${slib} dní, trvalo ${dni}`);
    // vyučený si od pultu odskočí a je zase u řemesla, i když umí něco líp
    q.dov!.zam = 95;
    kPultu(k, q);
    kPultu(k, q);
    over(q.job === p && svojePrace(q) === p, `${p}, ${jak}: vyučený se vrátil k ${q.job}`);
    // vyučit ho znovu nejde, a tak ani nahnat věrnost
    const pred = [q.ver, m.ver];
    over(!mistri(q, c).some(x => x.p === p), `${p}: vyučený se znovu neučí`);
    over(q.ver === pred[0] && m.ver === pred[1], 'věrnost stojí');
    zUceni(q);
    over(q.job === 'hleda' && !q.vyuc, `${p}: pustit ho jde k tomu, co umí nejlíp (${q.job})`);
    // umí to dost: dostane práci hned, bez učení a bez odměny
    const u = mistri(q, c).find(x => x.p === p);
    if (u) {
      over(u.umi, `${p}: kdo to umí, toho nikdo neučí`);
      const ver = q.ver;
      dejPraci(q, p);
      over(q.job === p && !q.uci && q.ver === ver && !jinaPrace(q), `${p}: dělá to hned`);
      klid(m, q);
      const N: string[] = [];
      DEN(G, N);
      over(!N.some(x => /vyučen/.test(x)), `${p}: o vyučení se nemluví`);
    }
  }
// ——— mistr je ten, kdo tu práci opravdu dělá, ne ten nejlepší, který odjel ———
for (const pryc of ['trasa', 'pan', 'hlidka', 'lezi', 'pult']) {
  const { G } = nova('vorkuta', 4242),
    c = G.c,
    k = novyKram(G),
    naj = osoba(G, 1, { job: 'opravuje', dov: { mec: 90 }, rysy: [] }),
    dr = osoba(G, 3, { job: 'opravuje', dov: { mec: 61 }, rysy: [] }),
    q = osoba(G, 2, { job: 'hleda', dov: { mec: 10, zam: 34 }, rysy: [] });
  c.crew = [naj, dr, q];
  over(mistri(q, c)[0]?.m === naj, 'když jsou doma oba, učí lepší');
  if (pryc === 'lezi') naj.zran = S.t + 4000;
  else if (pryc === 'pult') kPultu(k, naj);
  else naj.vyp = pryc;
  over(mistri(q, c)[0]?.m === dr, `${pryc}: učí ten, kdo tu je`);
  // mistr, od kterého se někdo učí, si jinou práci nenajde
  doUceni(q, dr, 'opravuje');
  dr.dov!.str = 99;
  over(!jinaPrace(dr) && dr.job === 'opravuje', 'mistr u učně zůstane');
  zUceni(q);
  over(jinaPrace(dr), 'bez učně už jít může');
}
// Na kartě je každé řemeslo, které se doma dá naučit, ať v partě stojí kdokoliv první, a i když ten člověk zrovna čeká na zahrádku.
// A kolik dní karta slíbí, tolik jich to opravdu trvá, i když se mistr mezitím sám zlepší.
{
  const OBORY = ['hlida', 'leci', 'opravuje', 'pestuje', 'vari'] as const,
    nabidka = (G: any, q: any) => [...delaCo(G, q).matchAll(/data-uc="(\w+):/g)].map(m => m[1]).sort();
  let doba = 0;
  for (const mesto of ['tula', 'vorkuta', 'surgut', 'samarkand']) {
    const { G } = nova(mesto, 4242) as any,
      c = G.c;
    G.naDvore = () => true;
    (c.stations as any).truhlik = 1;
    const M = OBORY.map((p, i) => osoba(G, i + 1, { job: p, dov: { [PRACED[p]]: 67 }, ver: 80, mood: 1, rysy: [] })),
      q = osoba(G, 20, { job: 'hleda', dov: { zam: 31, str: 6 }, ver: 80, mood: 1, rysy: [] });
    for (let i = 0; i < M.length; i++) {
      c.crew = [...M.slice(i), ...M.slice(0, i), q];
      const moz = mistri(q, c)
        .map(x => x.p)
        .sort();
      over(
        moz.length === OBORY.length && nabidka(G, q).join() === moz.join(),
        `${mesto}, pořadí ${i}: jde se učit ${moz}, na kartě je ${nabidka(G, q)}`
      );
    }
    // čeká na zahrádku: zatím hledá, ale učit se může hned
    delete (c.stations as any).truhlik;
    const z = osoba(G, 30, { job: 'pestuje', dov: { var: 32, str: 6 }, ver: 80, mood: 1, rysy: [] });
    c.crew = [M[0], M[1], z];
    over(
      delaCo(G, z).includes('data-kzahradce') && nabidka(G, z).join() === 'hlida,leci',
      `${mesto}: kdo čeká na zahrádku, má na kartě ${nabidka(G, z)}`
    );
    for (const u of [40, 47, 55, 64])
      for (const rysM of [[], ['chytry']])
        for (const rysQ of [[], ['chytry']]) {
          const m = osoba(G, 50, { job: 'opravuje', dov: { mec: u }, ver: 90, mood: 1, rysy: rysM }),
            n = osoba(G, 51, { job: 'hleda', dov: { zam: 32, mec: 6 }, ver: 90, mood: 1, rysy: rysQ });
          c.crew = [m, n];
          S.store = [{ i: 'tusonka', n: 400 } as any];
          doUceni(n, m, 'opravuje');
          const slib = dniUceni(n, m, 'opravuje');
          let d = 0;
          while (n.uci && d < 60) (d++, (m.ver = n.ver = 90), (m.mood = n.mood = 1), DEN(G, []));
          over(d === slib, `${mesto}, mistr ${u}${rysM}, učeň ${rysQ}: slíbeno ${slib} dní, trvalo ${d}`);
          doba++;
        }
  }
  over(doba === 64, 'málo učňů');
}
konec();

// POZOR, PROZRAZUJE: co hra nabídne, to se opravdu stane. U každého ohně se dá ohřát i uvařit, prodavač je jen na jednom místě,
// přes město se jede tím, co si hráč vybral, a co slibuje vylepšení, to vylepšení udělá.
// node tools/test/spust.mjs ohne
import { auto, konec, nova, osoba, over } from './svet';
import { dayN, mk, obdobi, S } from '../../src/core/state';
import { AUT } from '../../src/data/auta';
import { MESTO } from '../../src/data/cities';
import { hori } from '../../src/world/hori';
import { ohne } from '../../src/world/pridane';
import { postav } from '../../src/game/svet';
import { doCasti, doCastiJak, nove } from '../../src/game/cestuj';
import * as KR from '../../src/game/kram';
import * as D from '../../src/game/doprava';
import { kontext, naCeste } from '../../src/game/rezie';
import { denKrajove, kabatu } from '../../src/game/krajove';
import { zije } from '../../src/game/obyvatele';
import { SITM } from '../../src/data/situace';
import { slotu, STAVBY } from '../../src/data/vyroba';
import { prekvapeni } from '../../src/ui/cesta';
import { Hra } from '../../src/game/base';
import { ohneKolem } from '../../src/game/ohen';
import { ohen } from '../../src/game/hrnec';
import { znackyOhne } from '../../src/ui/ohen';
import { dlazdice } from '../../src/game/venku';

const uhli = (a: any) => a.nak.reduce((s: number, x: any) => s + (x.i === 'uhli' ? x.n : 0), 0),
  { G } = nova('vorkuta');
G.fireNear = (Hra.prototype as any).fireNear;
G.warmSpot = () => false;
const stoj = (x: number, z: number) => Object.assign(G.me, { x, z, px: x + 0.5, pz: z + 0.5 });
const VEDLE = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0]
];
let sudu = 0,
  kuchyni = 0;
const L = Object.keys(MESTO).filter((_, i) => i % (+process.env.KROK! || 4) === 0);
for (const id of L) {
  S.t = 1440 * 3 + 22 * 60;
  S.warm = 25;
  const c = (S.cities[id] ||= nove(id));
  S.city = id;
  G.c = c;
  const E = (G.city = postav(c, true));
  ohne(E, true);
  const D = E.lvl.dosah(E.start![0], E.start![1], true),
    kam = (T: [number, number][]) =>
      T.flatMap(([x, z]) => VEDLE.map(([a, b]) => [x + a, z + b] as [number, number])).filter(([x, z]) => E.lvl.in(x, z) && D[E.lvl.i(x, z)]);
  for (const b of E.lvl.boxes)
    over(
      !E.props.some(p => p.k === b.kind && hori(p) && Math.hypot(p.x - b.x - b.w / 2, p.z - b.z - b.d / 2) < 0.6),
      `${id}: v ohni se dá hrabat (${b.kind})`
    );
  for (const p of E.props) {
    if (p.k === 'polni_kuchyne') {
      kuchyni++;
      const b = E.lvl.boxes.find(b => b.tbl === 'kuchyn' && Math.hypot(b.x + 0.5 - p.x, b.z + 0.5 - p.z) < 5);
      over(b, `${id}: kuchyně na ${p.x}/${p.z} nemá zásoby`);
    }
    if (!hori(p)) continue;
    sudu++;
    const M = kam(dlazdice(p));
    over(M.length, `${id}: k ohni ${p.k} ${p.x}/${p.z} se nedá dojít`);
    if (!M.length) continue;
    for (const [x, z] of M) {
      stoj(x, z);
      over(G.fireNear() && ohen(G) === 'sud', `${id}: u ohně ${p.k} ${p.x}/${p.z} na ${x}/${z} nehřeje`);
      const Z = znackyOhne({ G, hrnec() {} } as any, 0);
      over(Z.some(q => q.l === 'Vařit') && Z.some(q => q.l === 'Ohřát se'), `${id}: u ohně ${p.k} ${p.x}/${p.z} chybí nabídka`);
    }
    // z dálky: kam nabídka pošle, tam hřeje
    const [x, z] = M[0];
    stoj(x, z);
    for (const o of ohneKolem(G, 15)) {
      const C = kam(o.T);
      for (const [a, b] of C) {
        stoj(a, b);
        over(G.fireNear(), `${id}: nabídka ohně na ${o.p.x}/${o.p.z} vede na ${a}/${b}, kde nehřeje`);
      }
      stoj(x, z);
    }
  }
}
console.log(`${L.length} měst, ${sudu} ohňů, ${kuchyni} kuchyní`);
over(sudu > L.length * 4 && kuchyni > 1, 'ohňů je málo, zkouška nic nezkouší');

// ——— u pultu ———
{
  const { G } = nova('vorkuta', 4242),
    k = {
      ...{ m: 'vorkuta', p: [0, 0, 0], l: 1, jm: 'A', b: 0, Z: [mk('chleb', 9)], c: {}, d: {}, t: S.t, pov: 50, D: [], dn: [0, 0, 0, 0] },
      ...{ den: dayN(), ch: {}, pr: {}, ob: [], dl: [] }
    } as any as KR.Kram,
    L = [30, 30, 30, 60, 10].map((o, i) => osoba(G, i + 11, { job: 'odpociva', dov: { obc: o, mec: 5 } })),
    prodava = () => L.filter(q => q.job === 'prodava').length;
  S.kram = k;
  G.c.crew = L;
  for (const l of [1, 2, 3] as const) {
    k.l = l;
    for (const q of L) q.job = 'odpociva';
    for (const q of L) {
      // koho okno řekne, ten opravdu odejde, i když to dvěma jde stejně
      const ven = KR.vystrida(k),
        pred = KR.prodavaci(k).slice();
      KR.kPultu(k, q);
      const po = KR.prodavaci(k),
        pryc = pred.filter(x => !po.includes(x));
      over(pryc.length === +!!ven && pryc[0] === ven, `krám ${l}: odejít měl ${ven?.id}, odešli ${pryc.map(x => x.id)}`);
      over(prodava() === po.length, `krám ${l}: prodává ${prodava()}, u pultu ${po.length}`);
    }
    // nemocný od pultu odejde sám, zaskočí jiný a po uzdravení se vrátí
    for (const q of L) (delete q.zas, (q.job = 'odpociva'));
    for (const q of L.slice(0, l)) KR.kPultu(k, q);
    const [nem] = KR.prodavaci(k),
      zas = L[4];
    nem.zran = S.t + 600;
    over(!KR.prodavaci(k).includes(nem) && KR.stunou(k).includes(nem), `krám ${l}: nemocný pořád prodává`);
    KR.kPultu(k, zas);
    over(KR.prodavaci(k).includes(zas), `krám ${l}: záskok u pultu nestojí`);
    const leh = L.find(q => q !== nem && q.job !== 'prodava')!;
    leh.zran = S.t + 600;
    KR.kPultu(k, leh);
    over(leh.job !== 'prodava', `krám ${l}: k pultu jde někdo, kdo leží`);
    delete leh.zran;
    delete nem.zran;
    KR.srovnejPult(k);
    over(KR.prodavaci(k).includes(nem) && zas.job !== 'prodava', `krám ${l}: uzdravený se nevrátil (${KR.prodavaci(k).map(q => q.id)})`);
  }
  // menší krám má míň míst
  k.l = 3;
  for (const q of L) (delete q.zas, (q.job = 'odpociva'));
  for (const q of L.slice(0, 3)) KR.kPultu(k, q);
  over(KR.prodavaci(k).length === 3, 'v univermagu neprodávají tři');
  k.l = 1;
  KR.srovnejPult(k);
  over(prodava() === 1, 'do stánku se vešli tři');
}
// ——— přes město tím, co si hráč vybral ———
for (const [t, u] of [
  ['uaz', 'zil'],
  ['zil', 'uaz'],
  ['ziguli', 'uaz']
]) {
  const { G } = nova('leningrad', 171995),
    kam = 'leningrad#2';
  S.t = 1440 * 46 + 720;
  const a = auto(t, 'a', S.city),
    b = auto(u, 'b', S.city, { nak: [mk('uhli', 30)] }),
    r = auto('uaz', 'r', S.city, { st: 3 });
  S.auta = [a, b, r];
  const N = doCastiJak(G, kam).filter(j => j.id === 'auto');
  over(N.map(j => j.vuz).join() === 'b,a,r', `nabízí se ${N.map(j => j.vuz)}`);
  over(N[0]?.nak && !N[1]?.nak && N[2]?.ne, 'není vidět, co veze a co nejede');
  await doCasti(G, kam, 'auto', undefined, 'a');
  over(S.city === kam && a.kde === kam && b.kde === 'leningrad', `jel jiný vůz: ${a.kde} ${b.kde}`);
  over(uhli(b) === 30, 'náklad stojícího vozu zmizel');
}
// ——— závěj a to, co má vlak na předku ———
{
  const { G } = nova('vorkuta', 4242);
  S.t = 1440 * 3 + 720;
  for (const [t, up, ma] of [
    ['parni', [], 'k_zavej'],
    ['parni', ['pluh'], 'k_zavej_pluh'],
    ['parni', ['pluh', 'pluh2'], 'k_zavej_pluh'],
    ['parni', ['pluh', 'pluh2', 'pluh3'], 'k_zavej_freza'],
    ['drezina', [], 'k_zavej']
  ] as const) {
    naCeste({ kam: 'inta', auto: auto(t, 'v', 'vorkuta', { up: [...up] }), cs: 'Vlakem', ic: 'train', den: 1, L: ['vorkuta', 'inta'] } as any);
    const k = kontext(G, 'cesta'),
      jde = ['k_zavej', 'k_zavej_pluh', 'k_zavej_freza'].filter(i => SITM[i].kdy!(k));
    over(jde.join() === ma, `${t} ${up}: čeká ho ${jde}, má ${ma}`);
  }
  over(
    SITM.k_zavej_freza.o.every(v => v.p === 100),
    'fréza může v závěji uvíznout'
  );
  naCeste(null);
}
// ——— na letadlo si počkají až u cíle ———
for (const t of ['an2', 'uaz']) {
  const { G } = nova('vorkuta', 4242),
    a = auto(t, 'a', 'vorkuta');
  S.auta = [a];
  S.store = [mk('kanystr', 400), mk('ropa', 400)];
  const c = D.planCesty(G, 'inta', a);
  Object.assign(c, { neb: 100, led: 0, por: 0, noc: false });
  let nej = 1;
  for (let i = 0; i < 60; i++)
    for (const z of prekvapeni(
      G,
      c,
      async () => {},
      () => false
    ))
      if (z.zem) nej = Math.min(nej, z.k);
  over(t === 'an2' ? nej > 0.93 && nej < 1 : nej < 0.8, `${t}: čekají na něj ve ${nej.toFixed(2)} cesty`);
}
// ——— zimníky: každému jeden, na víc zim ———
for (const lidi of [1, 2, 6]) {
  const { G } = nova('vorkuta', 4242);
  S.t = 1440 * 2 + 480;
  G.c.crew = [];
  G.c.lidi = lidi;
  S.store = Array.from({ length: 40 }, () => mk('kabat', 1));
  const n = zije(G.c),
    zbylo = () => S.store.reduce((a, s) => a + (s.i === 'kabat' ? s.n : 0), 0);
  for (let i = 0; i < 12; i++) (denKrajove(G, []), (S.t += 1440));
  over(G.c.kab === n && 40 - zbylo() === n, `${n} lidí si vzalo ${40 - zbylo()} kabátů`);
  over(kabatu(G.c) === 1, `${n} lidí v kabátech, a hra říká ${kabatu(G.c)}`);
  let leto = 0;
  const pred = zbylo();
  for (let i = 0; i < 400 && !(leto && obdobi() === 0); i++) {
    if (obdobi() === 2) ((leto = 1), over(G.c.kab, 'v létě kabáty zmizely'));
    denKrajove(G, []);
    S.t += 1440;
  }
  over(leto && pred - zbylo() <= Math.round(n / 4), `druhá zima si vzala ${pred - zbylo()} kabátů pro ${n}`);
  over(kabatu(G.c) === 1, 'druhou zimu nemají co na sebe');
}
// ——— modul navíc jen tam, kam jde ———
for (const k of ['vetrnik', 'delo', 'kulomet', 'pole']) over(!STAVBY[k as 'pole'] || slotu(k, 1) === slotu(k, 0), `${k}: místo na modul nepřibude`);
// ——— dojezd na kanystr ———
for (const t of Object.keys(AUT)) {
  if (AUT[t].pali?.[0] !== 'kanystr') continue;
  const km = parseInt(D.spotreba(t)[2]),
    n = km * D.spalNaKm(auto(t));
  over(n <= 1.001 && n > 0.95, `${t}: slibuje ${km} km na kanystr, spálí ${n.toFixed(3)}`);
}
konec();

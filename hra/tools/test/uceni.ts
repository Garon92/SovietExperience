// Lidé doma si předávají, co umí: učeň se vyučí, zůstane u práce a mistr může jít. A vlastní hlídka podrží světlo jinde.
import { over, konec, nova, osoba } from './svet';
import { S, dayN } from '../../src/core/state';
import { denDoma, hlidkuji, jinaPrace } from '../../src/game/domov';
import { doUceni, dniUceni, mistri, zUceni } from '../../src/game/uceni';
import { denVyprav } from '../../src/game/vyprava';
import { odolnost, posily, vyjezd, naOkraji } from '../../src/game/tma';
import { kmCesty } from '../../src/game/doprava';
import { MESTO } from '../../src/data/cities';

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
  over(Math.abs(dni - slib) <= 2, `slíbeno ${slib} dní, trvalo ${dni}`);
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
konec();

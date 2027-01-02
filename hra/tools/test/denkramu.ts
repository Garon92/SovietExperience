// Den v krámě má vždycky stejné pořadí: včerejšek se uzavře, ráno se doplní regály a teprve potom chodí lidé. Platí to, ať je hráč doma,
// nebo zrovna na cestě. A tržba patří do dne, kdy se vydělala, i když se mezitím domov přestěhuje tam a zpátky.
import { S, dayN, mk } from '../../src/core/state';
import { CITIES, MESTO } from '../../src/data/cities';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { cestuj, prestup } from '../../src/game/cestuj';
import { dopad, minutCesty, odlozNaCestu, planCesty } from '../../src/game/doprava';
import * as K from '../../src/game/kram';
import { noveMisto } from '../../src/game/osady';
import { bytV, zacniTady } from '../../src/game/stehovani';
import { postav } from '../../src/game/svet';
import { kmM } from '../../src/game/vzdalenosti';
import { Yard } from '../../src/game/yard';
import { auto, bez, konec, nova, osoba, over } from './svet';

const ZAS = 50,
  NA = 20;
/** Krám, ve kterém se včera všechno prodalo a ve skladu na ráno něco zbylo. */
function novyK(G: any, obor: string, i: string) {
  const k: any = (S.kram = {
    m: S.city,
    p: [20, 20, 0],
    l: 2,
    jm: 'ЗАРЯ',
    b: 0,
    Z: [],
    c: { [i]: 0.5 },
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
  G.c.lidi = 35;
  G.c.crew = [osoba(G, 1, { job: 'prodava', ver: 70, mood: 0, dov: { obc: 50 } })];
  if (obor) K.naObor(G, obor);
  K.vystav(
    S.store,
    S.store.find(q => q.i === i),
    NA
  );
  k.d[i] = NA;
  K.prodano(k, k.Z[0], NA, 10);
  return k;
}
let cest = 0,
  bezLidi = 0,
  navratu = 0;
for (const { start: od } of KRAJE_SVAZU)
  for (const [obor, i, hod] of [
    ['leky', 'obvaz', 23],
    ['', 'tusonka', 21],
    ['', 'tusonka', 5]
  ] as const) {
    const { G } = nova(od, 4242) as any,
      a = auto('uaz', 'u', od),
      kdo = `${od}, ${obor || 'smíšené'}, odjezd v ${hod}`;
    G.load = () => {
      G.c = S.cities[S.city];
      G.city = postav(G.c);
      G.yard = new Yard(G.c, G.city);
    };
    G.fotoZnovu = bez;
    S.lvl = 12;
    delete (S as any).prolog;
    delete (S as any).uvod;
    S.t = 17 * 1440 + hod * 60;
    S.inv = [];
    S.auta = [a] as any;
    a.nak = [mk('kanystr', 8), mk('tusonka', 12)];
    S.store = [mk('kanystr', 35), mk('tusonka', 170), mk('obvaz', ZAS)];
    S.dov.riz = 70;
    Object.assign(S, { food: 100, water: 100, warm: 100, nrg: 100, hp: 100 });
    const C = CITIES.filter(m => m.id !== od && m.kraj === MESTO[od].kraj && kmM(od, m.id) < 980)
      .map(m => planCesty(G, m.id, a))
      .filter(c => !c.ne && !(c.pal && c.pal[2] < c.pal[1]) && dopad(c).hp < S.hp && minutCesty(c) < 1490 && minutCesty(c) > 800)
      .sort((x, y) => Math.abs(minutCesty(x) - 1300) - Math.abs(minutCesty(y) - 1300));
    if (!C[0]) continue;
    const k = novyK(G, obor, i),
      rano = K.ranoDoplni(k)[i].n,
      dnuPred = dayN();
    over(rano > 0, `${kdo}: ráno se nic nedoplní`);
    odlozNaCestu(C[0]);
    over(cestuj(G, C[0]) === 'ok', `${kdo}: nedojel`);
    K.behKramu();
    // do cíle se dojelo odpoledne nebo večer: krám měl otevřeno a na regálech bylo zboží
    const h = (S.t % 1440) / 60;
    if (dayN() > dnuPred && h > 13) {
      cest++;
      if (!k.dn[1]) bezLidi++;
      over(k.Z.length && k.Z[0].n < rano + 1, `${kdo}: regály ${JSON.stringify(k.Z.map((s: any) => s.n))}, ráno mělo přijít ${rano}`);
      over(k.D.at(-1)![1] <= 1 || hod < 20, `${kdo}: dnešní zákazníci jsou zapsaní ve včerejšku`);
    }
    // ——— domov jinde a za čtyři dny zpátky ———
    const byt = bytV(G, S.city);
    if (!byt) continue;
    G.c.base = byt;
    G.c.own.push([byt.b, byt.sec, byt.floor, byt.flat].join('/'));
    noveMisto(G.c);
    if (!zacniTady(G) || S.kram) continue;
    for (const dni of [0, 1, 4, 30]) {
      const bylo = k.dn.slice(),
        den = k.den,
        sCim = k.D.slice();
      S.t += dni * 1440;
      // zpátky: krám stojí, kde stál
      const tam = S.city;
      prestup(G, od, S.t);
      over(zacniTady(G), `${kdo}: domov zpátky nejde`);
      const z = S.kram!;
      over(z === k && z.den === dayN(), `${kdo}, ${dni} dní: krám se neotevřel`);
      if (!dni) over(z.dn.join() === bylo.join(), `${kdo}: tentýž den přišel o tržbu`);
      else over(!z.dn.some(Boolean), `${kdo}, ${dni} dní: stará tržba je v dnešku, ${z.dn}`);
      const kniha = dni
        ? [...sCim, [Math.round(bylo[0]), bylo[1], bylo[2]], ...Array.from({ length: dayN() - den - 1 }, () => [0, 0, 0])].slice(-14)
        : sCim;
      over(z.D.join('|') === kniha.join('|'), `${kdo}, ${dni} dní: kniha ${z.D.join('|')} místo ${kniha.join('|')}`);
      // druhý den ráno nesmí přijít zpráva o tom, co se prodalo před odchodem
      const N: string[] = [],
        sT = S.t;
      z.Z = [];
      z.d = {};
      S.t = dayN() * 1440;
      const nic = !z.dn[1] && !z.dn[2];
      K.denKram(N);
      over(!nic || !N.some(x => x.startsWith('Krám:')), `${kdo}, ${dni} dní: ráno hlásí ${N}`);
      navratu++;
      // a zase tam, ať se dá vrátit znovu
      S.t = Math.max(S.t, sT);
      prestup(G, tam, S.t);
      if (!zacniTady(G) || S.kram) break;
    }
  }
over(cest > 15 && bezLidi < cest * 0.1, `cest ${cest}, z toho bez jediného zákazníka ${bezLidi}`);
over(navratu > 40, `málo návratů: ${navratu}`);
konec();

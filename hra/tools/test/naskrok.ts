// Společný tanec: kdo z hráčových lidí je poblíž, tančí s ním. Sám tančí jako dřív, jedním kliknutím a za totéž.
import { S, dayN } from '../../src/core/state';
import { domluv, gesto, KROKY, tanecnik, tikKroku, zdravi } from '../../src/game/krok';
import { VENKU_D } from '../../src/game/venku';
import { konec, nova, osoba, over } from './svet';

const P = VENKU_D['tanecni' as keyof typeof VENKU_D] as any;
const { G } = nova('tula', 4242) as any;
G.me = { px: 30.5, pz: 30.5, x: 30, z: 30, path: [] };
G.floor = null;
const ptal: string[] = [];
G.ui.krok = (q: any) => ptal.push(q.name);
const clovek = (n: number, d: number, x: object = {}) => {
  const q = osoba(G, n, { ver: 50, mood: 0 }) as any;
  return { crew: q, st: 'klid', cin: undefined, x: 30 + d, z: 30, px: 30.5 + d, pz: 30.5, path: [], vis: true, dist: () => d, face() {}, ...x };
};
G.units = [];
over(!tanecnik(G), 'sám na parketu');
let r = P.f(G, {});
over(r.nrg === 3 && r.t === 'Na chvíli ti je zase osm' && !ptal.length, 'sólový tanec zůstal, jak byl');
const a = clovek(1, 5),
  b = clovek(2, 3),
  c = clovek(3, 20);
G.units = [a, b, c];
over((tanecnik(G)?.u as any) === b, 'tančí ten nejbližší');
b.cin = 'spi' as any;
over((tanecnik(G)?.u as any) === a, 'kdo spí, netančí');
a.crew.stav = undefined;
const ver = a.crew.ver,
  nrg = (P.f(G, {}) as any).nrg;
over(nrg === 3 && a.crew.ver > ver && a.crew.mood > 0, 'potěší to jako hudba a hráči dá totéž co sólo');
setTimeout(() => {
  over(ptal.length === 1 && ptal[0] === a.crew.name, 'poprvé se zeptá na třetí krok');
  for (const k of Object.keys(KROKY) as (keyof typeof KROKY)[]) {
    domluv(G, a.crew, k);
    over(a.crew.krok === k && a.crew.krokD === dayN(), 'krok zůstane u člověka');
  }
  over(JSON.parse(JSON.stringify(a.crew)).krok === 'uklona', 'krok přežije uložení');
  // podruhé se neptá
  P.f(G, {});
  setTimeout(() => {
    over(ptal.length === 1, 'podruhé už krok mají');
    G.units = [c];
    over(!tanecnik(G), 'kdo je daleko, netančí');
    G.floor = {};
    G.units = [a];
    over(!tanecnik(G), 'parket je venku');
    // pozdrav: na dvoře i v bytě, kdekoli se ten den potkají poprvé, a jen jednou
    for (const k of Object.keys(KROKY) as (keyof typeof KROKY)[]) {
      const q = osoba(G, 7, { ver: 50, mood: 0, krok: k, krokD: dayN() - 1 }) as any;
      G.c.crew = [q];
      const dvur = { ...clovek(1, 2), crew: q, id: q.id } as any,
        byt = { ...clovek(1, 2), crew: undefined, id: q.id, npc: { hired: true, id: q.id } } as any,
        cizi = { ...byt, id: 'nikdo' };
      over(zdravi(dvur) && zdravi(byt), `${k}: doma ani na dvoře nepozdraví`);
      over(!zdravi(cizi), 'zdraví někdo, kdo k hráči nepatří');
      for (const x of [{ vis: false }, { cin: 'spi' }, { st: 'mrtvy' }, { path: [[1, 1]] }, { stune: 1 }])
        over(!zdravi({ ...byt, ...x }), `zdraví i ${JSON.stringify(x)}`);
      q.krokD = dayN();
      over(!zdravi(dvur) && !zdravi(byt), `${k}: týž den zdraví podruhé`);
      q.krokD = 0;
      S.parta = [q];
      over(!zdravi(byt), 'kdo jde s hráčem, zdravit nemusí');
      S.parta = [];
      // kdo sedí doma, s tím se krok domluví stejně
      G.units = [byt];
      domluv(G, q, k);
      over(q.krok === k && q.krokD === dayN(), `${k}: doma se nedomluví`);
    }
    void gesto;
    void tikKroku;
    void S;
    konec();
  }, 800);
}, 800);

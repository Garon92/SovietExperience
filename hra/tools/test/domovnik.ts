// Klidný domovník: šance na domluvu a na hrozbu dávají smysl a odmítnutí platí do zítřka.
import { S, setS, newSave, maxHp, dayN } from '../../src/core/state';
import { sanceDomluva, sanceHrozba, uzNechce, jeDomovnik } from '../../src/game/domovnik';
let zle = 0;
const over = (co: string, ok: boolean) => (console.log((ok ? '✓ ' : '✗ ') + co), ok || zle++);
const c: any = {
  id: 'jakutsk',
  kraj: 'jakut',
  base: { b: 0, sec: 0, floor: 2, flat: 1 },
  own: [],
  houses: {},
  stations: {},
  lidi: 0,
  doors: {},
  boxes: {},
  met: {},
  dead: {}
};
setS({ cities: {}, city: 'jakutsk', seed: 77, zna: [], stats: {} } as any);
setS(
  newSave(
    { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'jakut', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } } as any,
    77,
    'jakutsk',
    c
  )
);
S.city = 'jakutsk';
const dum = { klid: 80 },
  G: any = { c, floor: { b: { id: 3 }, sec: 0 }, house: () => dum, druzi: [], zdravil: (q: any) => c.zdrav?.[q.id] === dayN() },
  u: any = { id: '3/0/8/1:d', foe: { id: 'domovnik' }, max: maxHp(), greet: 0 };
over('je to domovník', jeDomovnik(u) && !jeDomovnik({ foe: { id: 'pes' } } as any));
const d0 = sanceDomluva(G, u).p;
(c as any).zdrav = { [u.id]: dayN() };
over('pozdrav domluvě pomůže', sanceDomluva(G, u).p > d0);
dum.klid = 35;
over('neklidný dům domluvě škodí', sanceDomluva(G, u).p < d0);
const h0 = sanceHrozba(G, u).p;
G.druzi = [1, 2];
over('s partou je hrozba silnější', sanceHrozba(G, u).p > h0);
G.druzi = [];
u.max = maxHp() * 3;
over('silnějšího hrozba spíš nezlomí', sanceHrozba(G, u).p < h0 && sanceHrozba(G, u).p >= 5);
over(
  'rozpis dá dohromady šanci',
  [sanceDomluva(G, u), sanceHrozba(G, u)].every(q => q.p >= 5 && q.p <= 95 && q.z.every(z => z[1]))
);
over('dokud se neptal, neodmítl', !uzNechce(G, u));
process.exit(zle ? 1 : 0);

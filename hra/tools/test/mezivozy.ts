// Přestavba vlaku: kdo stojí mezi vozy, nezůstane pod vlakem. Všechny mezery, přidávání, odpojování i výměna stroje.
import { S } from '../../src/core/state';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import * as Q from '../../src/game/odstavna';
import { auto, bez, konec, nova, over } from './svet';
type P = [number, number];
const VOZY = ['sluzba', 'cisterna', 'dilna', 'spaci'];
let uhnul = 0,
  stal = 0;
// každý druhý kraj, v dalším běhu ty zbylé (SEMINKO)
for (const k of KRAJE_SVAZU.filter((_, i) => i % 2 === (+process.env.SEMINKO! || 0) % 2)) {
  const { G } = nova(k.start, 4242),
    E = G.city,
    L = ((G as any).lvl = E.lvl),
    T = E.trat!,
    clovek = (x: number, z: number, st = 'klid') => ({
      x,
      z,
      st,
      at(a: number, b: number) {
        this.x = a;
        this.z = b;
      }
    });
  if (!T) continue;
  const dum = E.entries.find(e => e.b === G.c.base.b && e.sec === G.c.base.sec)!.out as P;
  (G.view as any).root = { add: bez };
  let videl = 0;
  (G as any).look2 = () => videl++;
  const me = ((G as any).me = clovek(...dum)),
    odDomu = () => L.mine(() => L.dosah(...dum, true)),
    jde = (p: P, D = odDomu()) => L.in(...p) && !!D[L.i(...p)];
  for (const n of [1, 3]) {
    const a = auto('vlak', 'v', S.city, { vag: VOZY.slice(0, n + 1) });
    S.auta = [a] as typeof S.auta;
    S.odst = [];
    S.sest = [];
    Q.ulozSestavu(a);
    const rozpoj = () => {
        for (let i = a.vag!.length - 1; i >= 1; i--) {
          Q.odstav(a, i);
          G.vozySem();
        }
      },
      // každé volné políčko na koleji a těsně u ní, kde se dá stát a odkud se dá dojít domů
      mista = () => {
        const M: P[] = [];
        for (let u = T.ao[0]; u <= T.ao[1]; u++)
          for (const b of [-2, -1, 0, 1, 2]) {
            const p: P = T.svisle ? [Math.floor(T.od) + b, Math.floor(u)] : [Math.floor(u), Math.floor(T.od) + b];
            if (L.in(...p) && L.free(...p) && (b || u % 3 < 1 || [1, -1].some(d => !L.free(p[0] + (T.svisle ? 0 : d), p[1] + (T.svisle ? d : 0)))))
              M.push(p);
          }
        const D = odDomu();
        return M.filter(p => jde(p, D));
      },
      zkus = (kde: P, zmena: () => void, co: string) => {
        me.at(...kde);
        const byl = videl,
          druh = clovek(kde[0], kde[1] + 1);
        (G as any).units = L.free(druh.x, druh.z) ? [me, druh] : [me];
        zmena();
        const D = odDomu(),
          ted: P = [me.x, me.z],
          stoji = ted[0] === kde[0] && ted[1] === kde[1];
        over(L.free(...ted), `${k.start} ${co}: stojí ve voze`);
        over(jde(ted, D), `${k.start} ${co}: nedojde domů z ${ted}`);
        over(stoji ? videl === byl : videl > byl, `${k.start} ${co}: výhled se ${stoji ? 'obnovil zbytečně' : 'neobnovil'}`);
        over(Math.hypot(ted[0] - kde[0], ted[1] - kde[1]) < 9, `${k.start} ${co}: odskočil o kus dál`);
        if ((G as any).units.length > 1) {
          over(L.free(druh.x, druh.z) && jde([druh.x, druh.z], D), `${k.start} ${co}: parťák zůstal ve voze`);
          over(druh.x !== me.x || druh.z !== me.z, `${k.start} ${co}: stojí na sobě`);
        }
        // komu se vozy vyhnuly, ten se nehne
        stoji ? stal++ : uhnul++;
      };
    me.at(...dum);
    (G as any).units = [me];
    G.vozySem();
    rozpoj();
    const M = mista(),
      // v mezeře mezi vozy se zkusí všechna, jinde každé několikáté
      v = (p: P) => [1, -1].every(d => !L.free(p[0] + (T.svisle ? 0 : d), p[1] + (T.svisle ? d : 0))),
      vyber = M.filter((p, i) => v(p) || i % 97 === 0);
    over(n < 2 || M.some(v), `${k.start}: mezi odstavenými vozy není mezera`);
    for (const p of vyber) {
      me.at(...dum);
      (G as any).units = [me];
      rozpoj();
      if (!jde(p)) continue;
      zkus(p, () => (Q.postavSestavu(a, Q.sestavy()[0]), G.vozySem()), 'sestava');
    }
    // zpátky: stojí mezi vozy vlaku a odpojuje je po jednom
    me.at(...dum);
    (G as any).units = [me];
    if (a.vag!.length < n + 1) (Q.postavSestavu(a, Q.sestavy()[0]), G.vozySem());
    for (const p of mista().filter((p, i) => v(p) || i % 149 === 0)) {
      me.at(...dum);
      (G as any).units = [me];
      if (a.vag!.length < n + 1) (Q.postavSestavu(a, Q.sestavy()[0]), G.vozySem());
      if (!jde(p)) continue;
      zkus(p, rozpoj, 'odpojení');
    }
  }
  G.vozy!.dispose?.();
}
over(uhnul > 25, `uhnul jen ${uhnul}×`);
over(stal > 25, `zůstal jen ${stal}×`);
console.log(`uhnul ${uhnul}×, zůstal ${stal}×`);
konec();

// Ke každému vchodu, který hráč získá, se musí dát natáhnout drát od domova: po sloupech, které mu hra dovolí postavit.
import { MESTO } from '../../src/data/cities';
import { DRAT } from '../../src/data/vyroba';
import { rng } from '../../src/core/rng';
import type { Estate } from '../../src/world/estate';
import { Yard } from '../../src/game/yard';
import { nova, over, konec } from './svet';

const [cast, casti] = (process.env.CAST || '1/1').split('/').map(Number),
  BEZ = !!process.env.BEZ,
  MESTA = Object.keys(MESTO).filter((_, i) => i % casti === cast - 1 && (casti > 1 || i % 5 === 0));
/** Kam až se dá od dveří `od` dojít sloupy, když mezi dvěma smí být nejvýš dosah drátu. */
function sit(Y: any, od: [number, number]): Set<number> {
  const E = Y.E,
    W = E.w,
    jde = new Uint8Array(W * E.h),
    R: number[] = [],
    V = new Set<number>(),
    r = Math.floor(DRAT);
  for (let z = 0; z < E.h; z++)
    for (let x = 0; x < W; x++) jde[z * W + x] = Y.inZone(x, z) && !E.lvl.solid[z * W + x] && !Y.why('sloup', x, z) ? 1 : 0;
  for (let z = od[1] - 8; z < od[1] + 9; z++)
    for (let x = od[0] - 8; x < od[0] + 9; x++) if (jde[z * W + x] && !V.has(z * W + x)) (V.add(z * W + x), R.push(z * W + x));
  for (const i of R)
    for (let b = -r; b <= r; b++)
      for (let a = -r; a <= r; a++) {
        const x = (i % W) + a,
          z = Math.floor(i / W) + b,
          j = z * W + x;
        if (x > 0 && z > 0 && x < W && z < E.h && jde[j] && !V.has(j) && Math.hypot(a, b) <= DRAT - 0.01) (V.add(j), R.push(j));
      }
  return V;
}
let vchodu = 0,
  ulicek = 0,
  nespojenych = 0,
  nejdelsi = 0,
  ms = 0;
for (const m of MESTA) {
  const { G } = nova(m, 4242),
    c = G.c,
    E: Estate = G.city,
    Y = G.yard,
    r = rng(MESTA.indexOf(m) + 77),
    en = E.entries.filter(e => !(e.b === c.base.b && e.sec === c.base.sec)),
    domov = E.entries.find(e => e.b === c.base.b && e.sec === c.base.sec)!;
  if (!en.length) continue;
  const moje = (r.shuf(en.slice()) as typeof en).slice(0, 5);
  for (const [i, e] of moje.entries()) {
    (c.houses[e.b + '/' + e.sec] ||= { rep: 0, mine: false, rules: [] } as any).mine = true;
    const pred = JSON.stringify(c.ulicky || []);
    const t = performance.now();
    Y.setZone();
    ms = Math.max(ms, performance.now() - t);
    // co už hráč má rozestavěné, to mu další vchod nezmění
    over(JSON.stringify(c.ulicky || []).startsWith(pred.slice(0, -1)), `${m}: po ${i + 1}. vchodu se staré uličky přeložily jinam`);
  }
  if (BEZ) {
    // jak to bylo bez uliček
    Y.zone.fill(0);
    for (const [e, R] of [[domov, 34], ...moje.map(e => [e, 22])] as [typeof domov, number][])
      for (let z = 1; z < E.h - 1; z++) for (let x = 1; x < E.w - 1; x++) if (Math.hypot(x - e.out[0], z - e.out[1]) <= R) Y.zone[z * E.w + x] = 1;
  }
  const V = sit(Y, domov.out);
  for (const e of moje) {
    vchodu++;
    let ok = false;
    for (let z = e.out[1] - 9; z < e.out[1] + 10 && !ok; z++) for (let x = e.out[0] - 9; x < e.out[0] + 10 && !ok; x++) ok = V.has(z * E.w + x);
    if (!ok) nespojenych++;
    over(
      ok,
      `${m}: od domova se nedá natáhnout drát ke vchodu ${e.b}/${e.sec} (${Math.round(Math.hypot(e.out[0] - domov.out[0], e.out[1] - domov.out[1]))} m)`
    );
  }
  const U = c.ulicky || [];
  ulicek += U.length;
  nejdelsi = Math.max(nejdelsi, ...U.map(u => u.length));
  // načtená hra má uličky na stejných místech
  const Z = Y.zone.slice(),
    Y2 = new Yard(c, E);
  if (!BEZ)
    over(
      Z.every((v: number, i: number) => v === Y2.zone[i]),
      `${m}: po načtení je stavební plocha jiná`
    );
  // kdo o vchody přijde, tomu uličky nezůstanou
  for (const e of moje) c.houses[e.b + '/' + e.sec].mine = false;
  Y2.setZone();
  over(!c.ulicky, `${m}: bez dalších vchodů zůstaly uličky`);
}
over(BEZ || ulicek > MESTA.length, `uliček vzniklo jen ${ulicek}`);
console.log(
  `měst ${MESTA.length}, vchodů ${vchodu}, nespojených ${nespojenych}, uliček ${ulicek}, nejdelší ${nejdelsi}, nejpomaleji ${ms.toFixed(0)} ms`
);
konec();

// Každá věc ve hře má jednu podobu: když se rozsvítí, zůstane stejně velká a všechno na ní stojí tam, kde předtím.
import { konec, over } from './svet';
import { addProp, PROPS } from '../../src/world/props';
import { GB } from '../../src/render/geo';
const tvar = (k: string, o: any) => {
  const g = new GB(5) as any;
  addProp(g, k as any, 77, o);
  const v = g.raw ? g.raw() : { p: g.pos, e: g.emi };
  const P: number[][] = [];
  const push = (p: any) => {
    for (let i = 0; i < p.length / 3; i++) P.push([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]);
  };
  push(g.pos);
  for (const q of g.kusy || []) push(q.p);
  return P;
};
/** podíl bodů z A, které v B nemají souseda do 6 cm, a nejvyšší takový */
const chybi = (A: number[][], B: number[][]) => {
  const K = new Map<string, number[][]>(),
    kl = (x: number, y: number, z: number) => x + ',' + y + ',' + z,
    c = 0.06;
  for (const q of B) {
    const k = kl(Math.floor(q[0] / c), Math.floor(q[1] / c), Math.floor(q[2] / c));
    (K.get(k) || K.set(k, []).get(k)!).push(q);
  }
  let n = 0,
    top = -9,
    lo = 9;
  for (const q of A) {
    const [x, y, z] = q.map(v => Math.floor(v / c));
    let ok = false;
    for (let i = -1; i < 2 && !ok; i++)
      for (let j = -1; j < 2 && !ok; j++)
        for (let m = -1; m < 2 && !ok; m++)
          for (const w of K.get(kl(x + i, y + j, z + m)) || [])
            if (Math.hypot(w[0] - q[0], w[1] - q[1], w[2] - q[2]) < c) {
              ok = true;
              break;
            }
    if (!ok) {
      n++;
      top = Math.max(top, q[1]);
      lo = Math.min(lo, q[1]);
    }
  }
  return [n / A.length, top, lo];
};
/** Co se při zapnutí hýbe schválně: stroje, závory, víka, vrata a voda. */
const HYBE = ['ventilator', 'vytah', 'p_poklop', 'p_stavidlo', 'vodotrysk', 'pav_model', 'zavora', 'navestidlo', 'bazen', 'lis'];
let n = 0;
for (const k of Object.keys(PROPS)) {
  const a = tvar(k, { on: false }),
    [x, top, lo] = chybi(a, tvar(k, { on: true }));
  n++;
  over(a.length > 0, `${k}: nic se nekreslí`);
  if (!HYBE.includes(k))
    over(x < 0.075, `${k}: po rozsvícení ${Math.round(x * 100)} % věci zmizí nebo se posune (ve výšce ${lo.toFixed(1)}–${top.toFixed(1)} m)`);
}
over(n > 500, `věcí je jen ${n}`);
konec();

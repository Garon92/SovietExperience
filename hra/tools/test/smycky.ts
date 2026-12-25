// Z ničeho nesmí nic vzniknout. Hledá se, jestli výroba, stroje a rozebírání dohromady neumí z hromádky věcí udělat větší
// hromádku týchž věcí. Zadarmo je jen voda, a co roste na poli a ve skleníku.
import { ITEMS } from '../../src/data/items';
import { RECEPTY, zbude } from '../../src/data/kraft';
import { STAVBY } from '../../src/data/vyroba';
interface P {
  cs: string;
  z: [string, number][];
  na: [string, number][];
}
const L: P[] = [];
for (const r of RECEPTY) L.push({ cs: 'recept ' + r.id, z: r.need as [string, number][], na: [[r.out, r.n]] });
for (const k in STAVBY) {
  if (k === 'pole' || k === 'sklenik') continue;
  for (const r of (STAVBY as any)[k].recs || [])
    if (r.out && ITEMS[r.out] && !r.h && r.in?.length) L.push({ cs: `stroj ${k} → ${r.out}`, z: r.in, na: [[r.out, r.n || 1]] });
}
for (const i in ITEMS)
  for (const u of [0.5, 0.75]) {
    const Z = zbude(i, u);
    if (Z.length) L.push({ cs: `rozebrat ${i}${u > 0.5 ? ' s dovedností' : ''}`, z: [[i, 1]], na: Z });
  }
// Lineární program: kolikrát se který krok udělá, aby ničeho neubylo a hodnota toho, co přibylo, byla co největší.
// Vyjde-li nula, žádná smyčka není. Řeší se simplexovou tabulkou; nuly vpravo jsou o chlup zvednuté, ať se nezacyklí.
const V = Object.keys(ITEMS).filter(i => i !== 'voda');
export function smycka(L: P[]): { zisk: number; kroky: [string, number][] } {
  const R = new Map(V.map((i, j) => [i, j])),
    m = V.length + 1,
    n = L.length,
    T = Array.from({ length: m + 1 }, () => new Float64Array(n + m + 1)),
    B = Array.from({ length: m }, (_, j) => n + j);
  L.forEach((p, k) => {
    let zisk = 0;
    for (const [i, q] of p.z) if (R.has(i)) ((T[R.get(i)!][k] += q), (zisk -= q * ITEMS[i].val));
    for (const [i, q] of p.na) if (R.has(i)) ((T[R.get(i)!][k] -= q), (zisk += q * ITEMS[i].val));
    T[m - 1][k] = 1;
    T[m][k] = -zisk;
  });
  for (let j = 0; j < m; j++) {
    T[j][n + j] = 1;
    T[j][n + m] = j === m - 1 ? 1 : 1e-7 * (1 + ((j * 37) % 101) / 101);
  }
  for (let krok = 0; krok < 20000; krok++) {
    let s = -1,
      nej = -1e-9;
    for (let k = 0; k < n + m; k++) if (T[m][k] < nej) ((nej = T[m][k]), (s = k));
    if (s < 0) break;
    let r = -1,
      min = Infinity;
    for (let j = 0; j < m; j++)
      if (T[j][s] > 1e-9) {
        const q = T[j][n + m] / T[j][s];
        if (q < min) ((min = q), (r = j));
      }
    if (r < 0) break;
    const d = T[r][s];
    for (let k = 0; k <= n + m; k++) T[r][k] /= d;
    for (let j = 0; j <= m; j++) {
      const f = T[j][s];
      if (j === r || Math.abs(f) < 1e-12) continue;
      for (let k = 0; k <= n + m; k++) T[j][k] -= f * T[r][k];
    }
    B[r] = s;
  }
  const kroky = B.map((k, j) => [k, T[j][n + m]] as const)
    .filter(([k, x]) => k < n && x > 1e-3)
    .sort((a, b) => b[1] - a[1])
    .map(([k, x]) => [L[k].cs, x] as [string, number]);
  return { zisk: T[m][n + m], kroky };
}
// že zkouška smyčku vážně pozná: dvě dřeva z prkna a tři prkna ze dvou dřev
const Z = smycka([...L, { cs: 'zkouška', z: [['prkna', 1]], na: [['drevo', 2]] }]);
if (Z.zisk < 0.1) {
  console.log('CHYBA: zkouška nepoznala schválně přidanou smyčku');
  process.exit(1);
}
const { zisk, kroky } = smycka(L);
if (zisk > 0.01) {
  console.log(`CHYBA: z ničeho vzniká něco. Smyčka: ${kroky.map(k => k[0]).join(', ')}`);
  process.exit(1);
}
console.log(`smyčky: ${L.length} výrob a rozebírání, z ničeho nic nevzniká`);
console.log('OK');

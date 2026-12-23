// Pět poloh pro malá místa kolem každého města: na souši, uvnitř Svazu, ne v jezeře a ne na jiném městě. Výstup assets/mista.json (posun v km).
// npx esbuild tools/mista.ts --bundle --platform=node --format=esm --loader:.woff2=empty | node --input-type=module -
import M from '../assets/ussr.json';
import { project } from '../src/map/worldmap';
import { CITIES } from '../src/data/cities';
import { rng, hash } from '../src/core/rng';
import { writeFileSync } from 'node:fs';
type P = [number, number];
const dec = (o: number[]) => {
  const p: P[] = [];
  let X = 0,
    Y = 0;
  for (let i = 0; i < o.length; i += 2) p.push([(X += o[i]), (Y += o[i + 1])]);
  return p;
};
const U = (M.ussr as any[]).map(dec),
  J = (M.lakes as any[]).map((l: any) => dec(Array.isArray(l) ? l : l.p || l.r || []));
const box = (R: P[]) => [Math.min(...R.map(p => p[0])), Math.min(...R.map(p => p[1])), Math.max(...R.map(p => p[0])), Math.max(...R.map(p => p[1]))];
const UB = U.map(box),
  JB = J.map(box);
const inR = (R: P[], x: number, y: number) => {
  let c = false;
  for (let i = 0, j = R.length - 1; i < R.length; j = i++)
    if (R[i][1] > y !== R[j][1] > y && x < ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) c = !c;
  return c;
};
const inside = (x: number, y: number) => {
  let c = false;
  U.forEach((R, i) => {
    const b = UB[i];
    if (x > b[0] && x < b[2] && y > b[1] && y < b[3] && inR(R, x, y)) c = !c;
  });
  return (
    c &&
    !J.some((R, i) => {
      const b = JB[i];
      return x > b[0] && x < b[2] && y > b[1] && y < b[3] && inR(R, x, y);
    })
  );
};
const C = CITIES.map(c => project(c.lat, c.lon) as P),
  vse: P[] = [];
let spatne = 0;
const out = CITIES.map((c, i) => {
  const r = rng(hash('mista' + c.id)),
    L: number[] = [],
    a0 = r() * 6.28;
  for (let k = 0; k < 5; k++) {
    let ok = false;
    for (let t = 0; t < 160 && !ok; t++) {
      const a = a0 + k * 2.4 + (r() - 0.5) * (0.7 + t * 0.05),
        d = [24, 38, 58, 84, 112][k] * (0.8 + 0.45 * r()) * (t > 60 ? 1.25 : 1),
        x = C[i][0] + Math.cos(a) * d,
        y = C[i][1] + Math.sin(a) * d;
      if (!inside(x, y) || !inside(x + 6, y) || !inside(x - 6, y) || !inside(x, y + 6) || !inside(x, y - 6)) continue;
      if (C.some((q, j) => j !== i && Math.hypot(q[0] - x, q[1] - y) < 13) || vse.some(q => Math.hypot(q[0] - x, q[1] - y) < 13)) continue;
      vse.push([x, y]);
      L.push(Math.round(x - C[i][0]), Math.round(y - C[i][1]));
      ok = true;
    }
    if (!ok) spatne++;
  }
  return L;
});
writeFileSync('assets/mista.json', JSON.stringify(out));
console.log(
  'měst',
  out.length,
  'míst',
  vse.length,
  'nevešlo se',
  spatne,
  'bez jediného',
  out.filter(l => !l.length).length,
  'kB',
  (JSON.stringify(out).length / 1024).toFixed(1)
);
console.log(
  CITIES.map((c, i) => [c.id, out[i].length / 2] as const)
    .filter(x => x[1] < 3)
    .map(x => x.join(' '))
    .join(', ')
);

// Pět poloh pro malá místa kolem každého města: na souši, uvnitř Svazu, ne v jezeře a ne na jiném městě.
// Výstup assets/mista.json: posun v km a co je poblízku (1 moře nebo jezero, 2 řeka, 4 koleje, 8 hory), ať lodě neleží v tajze.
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
/** Vzdálenost bodu od lomené čáry. */
const kCare = (L: P[], x: number, y: number) => {
  let m = 1e9;
  for (let i = 1; i < L.length; i++) {
    const [ax, ay] = L[i - 1],
      dx = L[i][0] - ax,
      dy = L[i][1] - ay,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return m;
};
const okraj = M.clip as number[],
  naOkraji = (p: P) =>
    Math.abs(p[0] - okraj[0]) < 3 || Math.abs(p[1] - okraj[1]) < 3 || Math.abs(p[0] - okraj[2]) < 3 || Math.abs(p[1] - okraj[3]) < 3,
  // břeh: kousky obrysu pevniny, které neleží na okraji výřezu, a břehy jezer
  BREH = [...(M.land as any[]).map(dec), ...J]
    .flatMap(R => R.map((p, i) => [p, R[(i + 1) % R.length]] as P[]))
    .filter(([p, q]) => !naOkraji(p) || !naOkraji(q)),
  REKY = [...(M.rivers as any[]).map(l => dec(l.slice(2))), ...(M.dams as any[]).map(l => dec(l.slice(1)))],
  KOLEJE = (M.rails as any[]).map(dec),
  HORY = (M.ranges as any[]).map(l => [l[0], dec(l.slice(2))] as [number, P[]]);
const poblizku = (x: number, y: number) =>
  (BREH.some(L => kCare(L, x, y) < 24) ? 1 : 0) +
  (REKY.some(L => kCare(L, x, y) < 16) ? 2 : 0) +
  (KOLEJE.some(L => kCare(L, x, y) < 26) ? 4 : 0) +
  (HORY.some(([w, L]) => kCare(L, x, y) < w * 0.6) ? 8 : 0);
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
      L.push(Math.round(x - C[i][0]), Math.round(y - C[i][1]), poblizku(x, y));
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
  CITIES.map((c, i) => [c.id, out[i].length / 3] as const)
    .filter(x => x[1] < 3)
    .map(x => x.join(' '))
    .join(', ')
);
const F = out.flatMap(l => l.filter((_, i) => i % 3 === 2));
console.log(
  'u moře nebo jezera',
  F.filter(f => f & 1).length,
  'u řeky',
  F.filter(f => f & 2).length,
  'u kolejí',
  F.filter(f => f & 4).length,
  'v horách',
  F.filter(f => f & 8).length
);

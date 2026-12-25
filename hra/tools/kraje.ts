// Hranice krajů na mapě: každý bod patří kraji, jehož města jsou nejblíž; Moskva je malý kruh uvnitř Středu. Výstup assets/kraje.json (km, posuny).
// npx esbuild tools/kraje.ts --bundle --platform=node --format=esm --loader:.woff2=empty | node --input-type=module -
import { project } from '../src/map/worldmap';
import { CITIES } from '../src/data/cities';
import { KRAJE_SVAZU as KRAJE } from '../src/data/kraje';
import M from '../assets/ussr.json';
import { writeFileSync } from 'node:fs';
type P = [number, number];
const [X0, Y0, X1, Y1] = M.box as number[],
  G = 20,
  gw = Math.ceil((X1 - X0) / G),
  gh = Math.ceil((Y1 - Y0) / G);
const pt = CITIES.map(c => project(c.lat, c.lon) as P),
  // Moskva se mezi čtrnáct krajů neplete, půda kolem ní patří Středu
  kr = CITIES.map(c => KRAJE.findIndex(k => k.id === (c.kraj === 'moskva' ? 'stred' : c.kraj)));
const id = new Int8Array((gw + 2) * (gh + 2)).fill(-1),
  at = (i: number, j: number) => id[(j + 1) * (gw + 2) + i + 1];
for (let j = 0; j < gh; j++)
  for (let i = 0; i < gw; i++) {
    const x = X0 + (i + 0.5) * G,
      y = Y0 + (j + 0.5) * G,
      wx = x + 42 * Math.sin(y * 0.0042 + x * 0.0027) + 18 * Math.sin(y * 0.013),
      wy = y + 42 * Math.sin(x * 0.0048 - y * 0.0022) + 18 * Math.sin(x * 0.011),
      sc = new Float64Array(14);
    for (let k = 0; k < pt.length; k++) {
      const d2 = (pt[k][0] - wx) ** 2 + (pt[k][1] - wy) ** 2;
      sc[kr[k]] += 1 / (d2 * d2 + 1e7);
    }
    let b = 0;
    for (let k = 1; k < 14; k++) if (sc[k] > sc[b]) b = k;
    id[(j + 1) * (gw + 2) + i + 1] = b;
  }
const hrany = (f: (a: number, b: number) => boolean) => {
  const E = new Map<string, Set<string>>(),
    lnk = (a: string, b: string) => {
      (E.get(a) || E.set(a, new Set()).get(a)!).add(b);
      (E.get(b) || E.set(b, new Set()).get(b)!).add(a);
    };
  for (let j = 0; j <= gh; j++)
    for (let i = 0; i <= gw; i++) {
      if (f(at(i - 1, j), at(i, j)) && j < gh) lnk(i + ',' + j, i + ',' + (j + 1));
      if (f(at(i, j - 1), at(i, j)) && i < gw) lnk(i + ',' + j, i + 1 + ',' + j);
    }
  return E;
};
const cary = (E: Map<string, Set<string>>) => {
  const o: P[][] = [],
    p = (k: string): P => {
      const [i, j] = k.split(',').map(Number);
      return [X0 + i * G, Y0 + j * G];
    };
  const jdi = (a: string, b: string) => {
    const L = [a, b];
    E.get(a)!.delete(b);
    E.get(b)!.delete(a);
    for (;;) {
      const u = L[L.length - 1],
        n = E.get(u)!;
      if (n.size !== 1 || u === a) break;
      const v = [...n][0];
      n.delete(v);
      E.get(v)!.delete(u);
      L.push(v);
    }
    return L.map(p);
  };
  const deg = new Map([...E].map(([k, s]) => [k, s.size]));
  for (const [k] of E) if (deg.get(k) !== 2) while (E.get(k)!.size) o.push(jdi(k, [...E.get(k)!][0]));
  for (const [k] of E) while (E.get(k)!.size) o.push(jdi(k, [...E.get(k)!][0]));
  return o;
};
const hladce = (L: P[], z: boolean) => {
  let q = L;
  for (let k = 0; k < 5; k++)
    q = q.map((p, i) => {
      const n = q.length,
        a = z ? q[(i - 1 + n - (i === 0 ? 1 : 0)) % n] : q[Math.max(0, i - 1)],
        b = z ? q[(i + 1) % n] : q[Math.min(n - 1, i + 1)];
      return !z && (i === 0 || i === n - 1) ? p : ([(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4] as P);
    });
  return q;
};
const dp = (L: P[], e: number): P[] => {
  if (L.length < 3) return L;
  const [a, b] = [L[0], L[L.length - 1]];
  let m = 0,
    k = 0;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 1; i < L.length - 1; i++) {
    const d = l < 1 ? Math.hypot(L[i][0] - a[0], L[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - L[i][1]) - (a[0] - L[i][0]) * (b[1] - a[1])) / l;
    if (d > m) ((m = d), (k = i));
  }
  return m > e ? [...dp(L.slice(0, k + 1), e).slice(0, -1), ...dp(L.slice(k), e)] : [a, b];
};
const kod = (L: P[]) => {
  let x = 0,
    y = 0;
  return L.flatMap(p => {
    const a = Math.round(p[0]),
      b = Math.round(p[1]),
      r = [a - x, b - y];
    x = a;
    y = b;
    return r;
  });
};
const hr = cary(hrany((a, b) => a !== b && a >= 0 && b >= 0))
  .filter(l => l.length > 3)
  .map(l => kod(dp(hladce(l, false), 7)));
const pl = KRAJE.map((_, k) =>
  cary(hrany((a, b) => (a === k) !== (b === k)))
    .filter(l => l.length > 8)
    .map(l => kod(dp(hladce(l, true), 9)))
);
const [mx, my] = pt[CITIES.findIndex(c => c.id === 'moskva')];
pl.push([kod(Array.from({ length: 20 }, (_, i): P => [mx + Math.cos((i / 20) * 2 * Math.PI) * 30, my + Math.sin((i / 20) * 2 * Math.PI) * 30]))]);
writeFileSync('assets/kraje.json', JSON.stringify({ hr, pl }));
console.log(
  'hranic',
  hr.length,
  'bodů',
  hr.reduce((a, l) => a + l.length / 2, 0),
  'ploch',
  pl.map(l => l.length).join(' '),
  'kB',
  (JSON.stringify({ hr, pl }).length / 1024).toFixed(1)
);

// Železniční síť mezi městy: které město leží na trati a které dvojice spojuje úsek bez dalšího města. Výstup assets/trate.json.
// npx esbuild tools/trate.ts --bundle --platform=node --format=esm | node --input-type=module -
import M from '../assets/ussr.json';
import { project } from '../src/map/worldmap';
import { CITIES } from '../src/data/cities';
import { writeFileSync } from 'node:fs';
type P = [number, number];
const dec = (o: number[]) => {
  const p: P[] = [];
  let X = 0,
    Y = 0;
  for (let i = 0; i < o.length; i += 2) p.push([(X += o[i]), (Y += o[i + 1])]);
  return p;
};
const N: P[] = [],
  E: [number, number][][] = [];
const add = (p: P) => (N.push(p), E.push([]), N.length - 1);
const lnk = (a: number, b: number, k = 1) => {
  const d = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]) * k;
  E[a].push([b, d]);
  E[b].push([a, d]);
};
for (const l of [...M.rails, ...M.dead].map(dec)) {
  let q = -1;
  for (let i = 0; i < l.length; i++) {
    const n = i ? Math.max(1, Math.ceil(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) / 18)) : 1;
    for (let j = 1; j <= n; j++) {
      const t = j / n,
        p: P = i ? [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t] : l[0],
        k = add(p);
      if (q >= 0) lnk(q, k);
      q = k;
    }
  }
}
for (let i = 0; i < N.length; i++)
  for (let j = 0; j < i; j++) if (Math.hypot(N[i][0] - N[j][0], N[i][1] - N[j][1]) < 34 && !E[i].some(e => e[0] === j)) lnk(i, j, 1.5);
// města na trati
const at: (number | null)[] = CITIES.map(c => {
  const p = project(c.lat, c.lon) as P;
  let b = -1,
    m = 42;
  N.forEach((q, i) => {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (d < m) {
      m = d;
      b = i;
    }
  });
  return b < 0 ? null : b;
});
const pos = CITIES.map(c => project(c.lat, c.lon) as P);
const L: any[] = [];
const seen = new Set<string>();
CITIES.forEach((c, a) => {
  if (at[a] == null) return;
  const D = new Float64Array(N.length).fill(1e9),
    F = new Int32Array(N.length).fill(-1),
    done = new Uint8Array(N.length);
  D[at[a]!] = 0;
  const cityAt = new Map<number, number[]>();
  at.forEach((n, i) => {
    if (n != null && i !== a) cityAt.set(n, [...(cityAt.get(n) || []), i]);
  });
  for (;;) {
    let u = -1,
      m = 1400;
    for (let i = 0; i < N.length; i++)
      if (!done[i] && D[i] < m) {
        m = D[i];
        u = i;
      }
    if (u < 0) break;
    done[u] = 1;
    const tu = cityAt.get(u);
    if (tu && u !== at[a]) {
      for (const b of tu) {
        const k = a < b ? a + '|' + b : b + '|' + a;
        if (seen.has(k)) continue;
        seen.add(k);
        const o: P[] = [pos[b]];
        for (let i = u; i >= 0; i = F[i]) o.push(N[i]);
        o.push(pos[a]);
        o.reverse();
        // zjednodušení
        const s: P[] = [o[0]];
        for (let i = 1; i < o.length - 1; i++) {
          const p = s[s.length - 1],
            q = o[i + 1],
            r = o[i];
          const h = Math.abs((q[0] - p[0]) * (p[1] - r[1]) - (p[0] - r[0]) * (q[1] - p[1])) / Math.max(1, Math.hypot(q[0] - p[0], q[1] - p[1]));
          if (h > 4 || Math.hypot(r[0] - p[0], r[1] - p[1]) > 90) s.push(r);
        }
        s.push(o[o.length - 1]);
        let km = 0;
        for (let i = 1; i < o.length; i++) km += Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]);
        L.push([CITIES[a].id, CITIES[b].id, Math.round(km * 1.08), s.slice(1, -1).flatMap(q => [Math.round(q[0]), Math.round(q[1])])]);
      }
      continue; // za město se dál nejde
    }
    for (const [v, w] of E[u])
      if (D[u] + w < D[v]) {
        D[v] = D[u] + w;
        F[v] = u;
      }
  }
});
// úsek, který jde obejít přes jiné město skoro stejně dlouhou cestou, je zbytečný
const G: Record<string, [string, number][]> = {};
for (const [a, b, km] of L) {
  (G[a] ||= []).push([b, km]);
  (G[b] ||= []).push([a, km]);
}
const out = L.filter(
  ([a, b, km]) => !(G[a] || []).some(([c, k1]) => c !== b && (G[c] || []).some(([d, k2]) => d === b && k1 + k2 < km * 1.12 && k1 < km && k2 < km))
);
// trať, kterou do té noci nestihli dostavět: na mapě chybí, ale dá se položit
out.push(['nerjungri', 'aldan', 242, [1730, -562]], ['aldan', 'jakutsk', 501, [1697, -789, 1662, -956]]);
writeFileSync('assets/trate.json', JSON.stringify(out));
const deg = new Set(out.flatMap(e => [e[0], e[1]]));
console.log(
  'úseků',
  out.length,
  'z',
  L.length,
  '· měst na trati',
  deg.size,
  '· km',
  out.reduce((a, e) => a + e[2], 0),
  '· kB',
  (JSON.stringify(out).length / 1024).toFixed(1)
);
console.log(
  ['vorkuta', 'sverdlovsk', 'moskva', 'chabarovsk', 'taskent']
    .map(
      c =>
        c +
        ': ' +
        out
          .filter(e => e[0] === c || e[1] === c)
          .map(e => (e[0] === c ? e[1] : e[0]) + ' ' + e[2])
          .join(', ')
    )
    .join('\n')
);

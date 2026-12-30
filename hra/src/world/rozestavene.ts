// Velká stavba po etapách: roste z ní přesně to, co na tom místě nakonec zůstane. Pod řezem hotové zdivo, nad ním armatura,
// kolem lešení, jeřáb a materiál. Dálková trať se místo toho klade: štěrk, pražce, kolejnice, návěstidlo.
import { GB } from '../render/geo';
import { rng, type Rng } from '../core/rng';
import { kv, mezi, mriz, nos, roh, valec, zatek } from './dominanty';
type V3 = [number, number, number];
type Bod = { p: V3; n: V3; c: V3; e: number };
type Kresli = (g: GB, kind: string, seed: number, o: { on?: boolean; txt?: string }) => void;
const ROURA = '#8b8270',
  ROURA2 = '#7a7260',
  PRKNA = ['#7a6446', '#6d583c', '#86704f'],
  ARMATURA = '#8a4a2a',
  ZLUTA = '#cf9a34';
/** Kam až po které etapě sahá: základy, dvě patra, a pak už jen dodělávky. */
const VYSKA = [0.07, 0.36, 0.7, 1];
/** Odřízne všechno nad výškou h. Vrátí hrany řezu, ze kterých ven kouká armatura. */
function orez(q: GB, h: number, g: GB): [V3, V3][] {
  const hrany: [V3, V3][] = [],
    P: number[] = [],
    N: number[] = [],
    C: number[] = [],
    E: number[] = [],
    bod = (i: number): Bod => ({
      p: [q.pos[i * 3], q.pos[i * 3 + 1], q.pos[i * 3 + 2]],
      n: [q.nor[i * 3], q.nor[i * 3 + 1], q.nor[i * 3 + 2]],
      c: [q.col[i * 3], q.col[i * 3 + 1], q.col[i * 3 + 2]],
      e: q.emi[i]
    }),
    mezi2 = (a: Bod, b: Bod): Bod => {
      const t = (h - a.p[1]) / (b.p[1] - a.p[1]),
        m = (u: V3, v: V3) => u.map((x, i) => x + (v[i] - x) * t) as V3;
      return { p: m(a.p, b.p), n: m(a.n, b.n), c: m(a.c, b.c), e: a.e };
    },
    dej = (T: Bod[]) => {
      for (const b of T) (P.push(...b.p), N.push(...b.n), C.push(...b.c), E.push(b.e));
      // shora je vidět dovnitř: rub zdi je tmavý, ne průhledný
      if (T.some(b => b.p[1] > h - 5))
        for (const b of [T[0], T[2], T[1]])
          (P.push(b.p[0] - b.n[0] * 0.02, b.p[1], b.p[2] - b.n[2] * 0.02),
            N.push(-b.n[0], -b.n[1], -b.n[2]),
            C.push(...(b.c.map(x => x * 0.42) as V3)),
            E.push(0));
    };
  for (let i = 0; i < q.emi.length; i += 3) {
    const T = [bod(i), bod(i + 1), bod(i + 2)],
      pod = T.filter(b => b.p[1] <= h).length;
    if (!pod) continue;
    if (pod === 3) {
      dej(T);
      continue;
    }
    const V: Bod[] = [],
      R: V3[] = [];
    for (let k = 0; k < 3; k++) {
      const a = T[k],
        b = T[(k + 1) % 3];
      if (a.p[1] <= h) V.push(a);
      if (a.p[1] <= h !== b.p[1] <= h) {
        const m = mezi2(a, b);
        V.push(m);
        R.push(m.p);
      }
    }
    for (let k = 1; k < V.length - 1; k++) dej([V[0], V[k], V[k + 1]]);
    if (R.length === 2) hrany.push([R[0], R[1]]);
  }
  g.pridej({ p: Float32Array.from(P), n: Float32Array.from(N), c: Float32Array.from(C), e: Float32Array.from(E) });
  return hrany;
}
/** Pruty trčící z řezu, rovnoměrně po celé délce hran. */
function pruty(g: GB, r: Rng, H: [V3, V3][], h: number) {
  const delka = H.reduce((a, [p, q]) => a + Math.hypot(p[0] - q[0], p[2] - q[2]), 0),
    krok = Math.max(0.55, delka / 150);
  let zb = krok * 0.5;
  for (const [a, b] of H) {
    const L = Math.hypot(a[0] - b[0], a[2] - b[2]);
    for (; zb < L; zb += krok) {
      const t = zb / L,
        x = a[0] + (b[0] - a[0]) * t,
        z = a[2] + (b[2] - a[2]) * t;
      nos(g, [x, h - 0.05, z], [x + r.f(-0.07, 0.07), h + r.f(0.45, 1.05), z + r.f(-0.07, 0.07)], 0.05, 0.05, ARMATURA, { cap: false });
    }
    zb -= L;
  }
}
/** Trubkové lešení podél jedné strany: od a do b, výška h, prkna na každém patře. */
function leseni(g: GB, r: Rng, a: V3, b: V3, h: number, ven: [number, number]) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.max(1, Math.round(L / 2.4)),
    pat = Math.max(1, Math.floor(h / 2.1)),
    B = (t: number, y: number, k: number): V3 => [a[0] + (b[0] - a[0]) * t + ven[0] * k, y, a[2] + (b[2] - a[2]) * t + ven[1] * k];
  for (let i = 0; i <= n; i++)
    for (const k of [0, 0.95]) nos(g, B(i / n, 0, k), B(i / n, pat * 2.1 + 1 + r.f(-0.2, 0.3), k), 0.075, 0.075, ROURA, { cap: false, n: 2 });
  for (let p = 1; p <= pat; p++) {
    const y = p * 2.1;
    for (const k of [0, 0.95]) for (const d of [0, 1]) nos(g, B(0, y + d * 0.95, k), B(1, y + d * 0.95, k), 0.055, 0.055, ROURA2, { cap: false });
    for (let i = 0; i <= n; i++) nos(g, B(i / n, y - 0.06, 0), B(i / n, y - 0.06, 0.95), 0.05, 0.05, ROURA2, { cap: false });
    for (let i = 0; i < n; i++) {
      if (r.ch(0.14)) continue;
      for (const k of [0.2, 0.48, 0.76])
        nos(
          g,
          B(i / n + 0.005, y + 0.02 + r.f(0, 0.03), k),
          B((i + 1) / n - 0.005, y + 0.02 + r.f(0, 0.03), k + r.f(-0.03, 0.03)),
          0.25,
          0.05,
          r.pick(PRKNA)
        );
    }
    const i = r.int(0, n - 1);
    nos(g, B(i / n, y - 2.1, 0.95), B((i + 1) / n, y, 0.95), 0.05, 0.05, ROURA2, { cap: false });
  }
}
/** Stavební jeřáb: příhradový stožár, výložník s kočkou, protiváha a hák s paletou. */
function jerab(g: GB, r: Rng, h: number, dosah: number, kam: number, on: boolean) {
  const S = 0.6;
  kv(g, 0, 0, 0, 2.4, 0.5, 2.4, zatek('#98948a', { s: 3 }), { b: 0.05 });
  mriz(g, mezi(roh(-S, S, -S, S, 0.5), roh(-S, S, -S, S, h)), Math.round(h / 1.5), 0.14, 0.08, ZLUTA, { vzor: 'Z' });
  g.push().t(0, h, 0).ry(kam);
  kv(g, 0, 0, 0, 1.5, 0.35, 1.5, '#4a4640', { plain: true });
  kv(g, 0.95, 0.1, 0.85, 1.1, 1.5, 1, ZLUTA, { b: 0.04 });
  kv(g, 1.35, 0.75, 0.87, 0.36, 0.65, 0.8, on ? '#ffdf9a' : '#2c3438', { plain: true, e: on ? 1.2 : -0.8 });
  const ram = (x0: number, x1: number): ((t: number) => V3[]) =>
    mezi(
      [
        [x0, 0.45, 0.45],
        [x0, 0.45, -0.45],
        [x0, 1.35, 0]
      ],
      [
        [x1, 0.45, 0.45],
        [x1, 0.45, -0.45],
        [x1, 1.15, 0]
      ]
    );
  mriz(g, ram(0.6, dosah), Math.round(dosah / 1.4), 0.1, 0.06, ZLUTA, { vzor: 'Z' });
  mriz(g, ram(-0.6, -dosah * 0.38), 3, 0.1, 0.06, ZLUTA, { vzor: 'Z' });
  kv(g, -dosah * 0.36, -0.35, 0, 1.5, 1.1, 1, zatek('#8d887c', { s: 5 }), { b: 0.04 });
  nos(g, [0, 0.4, 0], [0, 3.6, 0], 0.2, 0.2, ZLUTA, { cap: false });
  for (const x of [dosah * 0.72, -dosah * 0.34]) nos(g, [0, 3.5, 0], [x, 1.2, 0], 0.05, 0.05, '#3a3733', { cap: false });
  const kx = dosah * r.f(0.55, 0.8),
    dolu = Math.min(h - 2.5, h * r.f(0.2, 0.42));
  kv(g, kx, 0.2, 0, 0.8, 0.28, 0.8, '#4a4640', { plain: true });
  nos(g, [kx, 0.2, 0], [kx, -dolu, 0], 0.045, 0.045, '#2a2826', { cap: false });
  // na háku visí svazek trubek
  for (const s of [-0.7, 0.7]) nos(g, [kx, -dolu, 0], [kx + s, -dolu - 0.8, 0], 0.035, 0.035, '#2a2826', { cap: false });
  for (const [y, z] of [
    [0, -0.12],
    [0, 0.12],
    [0.2, 0]
  ])
    valec(g, [kx - 1.3, -dolu - 1 + y, z], [kx + 1.3, -dolu - 1 + y, z], 0.11, '#7a5a44', 6);
  if (on) kv(g, 0, 3.6, 0, 0.22, 0.22, 0.22, '#ff3a24', { plain: true, e: 1.6 });
  g.pop();
}
/** Co na staveništi leží: pytle, prkna, panely, trubky. */
function material(g: GB, r: Rng, co: number) {
  if (co === 0)
    for (let i = 0; i < 7; i++)
      kv(g, r.f(-0.05, 0.05) + (i % 3) * 0.62 - 0.6, Math.floor(i / 3) * 0.24, r.f(-0.05, 0.05), 0.58, 0.23, 0.42, '#a59c86', { b: 0.07 });
  else if (co === 1)
    for (let i = 0; i < 9; i++)
      kv(g, (i % 3) * 0.3 - 0.3, 0.08 + Math.floor(i / 3) * 0.09, 0, 0.26, 0.07, 2.6 + r.f(-0.2, 0.2), r.pick(PRKNA), {
        plain: true,
        ry: r.f(-0.03, 0.03)
      });
  else if (co === 2)
    for (let i = 0; i < 4; i++) kv(g, r.f(-0.06, 0.06), i * 0.24, r.f(-0.05, 0.05), 2.4, 0.2, 1.1, zatek('#a09b8e', { s: i * 7 }), { b: 0.02 });
  else
    for (const [x, y] of [
      [-0.24, 0.12],
      [0, 0.12],
      [0.24, 0.12],
      [-0.12, 0.33],
      [0.12, 0.33]
    ])
      valec(g, [-1.3, y, x], [1.3, y, x], 0.11, ARMATURA, 6);
}
/** Dálková trať u nádraží: napřed štěrk a hranice pražců, nakonec kolejnice a návěstidlo. Lokomotiva přijede, až bude po čem. */
function trat(g: GB, r: Rng, f: number, w: number) {
  const X = w / 2 - 0.2;
  kv(g, 0, 0, 0, w - 0.3, 0.16, 2.5, zatek('#7d776a', { s: 2, f: 2 }), { b: 0.07 });
  const n = Math.round((w - 1) / 0.62),
    kolik = f > 0 ? n : Math.round(n * 0.4);
  for (let i = 0; i <= kolik; i++)
    kv(g, -X + 0.35 + i * 0.62, 0.15, r.f(-0.04, 0.04), 0.24, 0.13, 2.2, r.pick(PRKNA), { plain: true, ry: r.f(-0.02, 0.02) });
  if (f > 0) {
    const kam = f > 1 ? X : X * 0.1;
    for (const z of [-0.76, 0.76]) nos(g, [-X, 0.36, z], [kam, 0.36, z], 0.1, 0.16, '#6d5a4c', { n: 6 });
  }
  if (f === 0)
    for (let v = 0; v < 4; v++)
      for (let i = 0; i < 4; i++)
        kv(
          g,
          X - 1.5 + (v % 2 ? 0 : i * 0.42 - 0.63),
          0.18 + v * 0.17,
          v % 2 ? i * 0.42 - 0.63 : 0,
          v % 2 ? 2 : 0.24,
          0.15,
          v % 2 ? 0.24 : 2,
          r.pick(PRKNA),
          { plain: true }
        );
  if (f === 1) for (const z of [-0.3, 0.1, 0.5]) nos(g, [X * 0.22, 0.42, z], [X - 0.3, 0.42, z + r.f(-0.1, 0.1)], 0.1, 0.16, '#6d5a4c', { n: 3 });
  if (f > 1) {
    // ruční vozík s nářadím
    kv(g, X * 0.45, 0.52, 0, 1.9, 0.14, 1.5, '#7a6446', { b: 0.02 });
    for (const x of [-0.6, 0.6])
      for (const z of [-0.76, 0.76]) valec(g, [X * 0.45 + x, 0.6, z - 0.05], [X * 0.45 + x, 0.6, z + 0.05], 0.22, '#3a3733', 10);
    kv(g, X * 0.45 + 0.4, 0.66, 0.2, 0.6, 0.35, 0.5, '#8a5a3a', { b: 0.03 });
  }
  if (f > 2) {
    nos(g, [X - 0.6, 0, -1.2], [X - 0.6, 3.9, -1.2], 0.14, 0.14, '#a8a294', { n: 3 });
    kv(g, X - 0.6, 3, -1.06, 0.42, 0.9, 0.2, '#23211e', { b: 0.03 });
    kv(g, X - 0.6, 3.56, -0.95, 0.18, 0.18, 0.06, '#ff4a2c', { plain: true, e: 1.7 });
  }
}
/** Nakreslí stavbu v etapě f (0 až 3). `oprava` = stojí tu stará, jen se spravuje: neřeže se, dostane lešení. */
export function rozestavena(g: GB, kind: string, seed: number, d: { w: number; d: number; h: number }, f: number, oprava: boolean, kresli: Kresli) {
  const r = rng(seed + 77),
    w = d.w / 2,
    z = d.d / 2;
  if (kind === 'lokomotiva') return trat(g, r, f, d.w);
  const k = oprava ? 1 : VYSKA[Math.min(f, 3)],
    h = Math.max(0.35, d.h * k),
    q = new GB(seed);
  kresli(q, kind, seed, { on: false, txt: oprava ? 'bez' : 'cele' });
  const hrany = orez(q, k >= 1 ? 1e6 : h, g);
  if (k < 1) pruty(g, r, hrany, h);
  // deska pod stavbou je vidět od prvního dne
  if (!oprava) kv(g, 0, 0, 0, d.w - 0.2, 0.09, d.d - 0.2, zatek('#8d8778', { s: 4, f: 0.7 }), { b: 0.03 });
  const velka = Math.min(d.w, d.d) > 8 || d.w > 16,
    // u opravy leze lešení každou etapu výš a nakonec jde zase dolů
    vys = oprava ? d.h * [0.3, 0.6, 1, 0.45][Math.min(f, 3)] : Math.min(d.h, h + 1.6);
  if (f > 0 || oprava) {
    // zadní strany celé, přední jen u rohu, ať je na dílo vidět
    leseni(g, r, [-w + 0.2, 0, -z + 1.15], [w - 1.4, 0, -z + 1.15], vys, [0, -1]);
    leseni(g, r, [-w + 1.15, 0, -z + 1.2], [-w + 1.15, 0, z - 0.4], Math.min(vys, d.h * 0.8), [-1, 0]);
    if (d.d > 5) leseni(g, r, [w * 0.35, 0, z - 1.15], [w - 0.3, 0, z - 1.15], Math.min(vys, d.h * 0.42), [0, 1]);
  }
  // na konec opravy čekají u rampy nádrže s hadicemi
  if (oprava && f >= 3)
    for (const [x, b] of [
      [-w * 0.2, '#8f9a92'],
      [w * 0.2, '#a4684a']
    ] as [number, string][]) {
      const Z = z - 1.3,
        C = zatek(b, { s: 3 + x, f: 0.8 });
      valec(g, [x, 1.05, Z], [x, 4.3, Z], 0.72, C, 14);
      valec(g, [x, 4.3, Z], [x, 4.62, Z], 0.72, C, 14, { R2: 0.3 });
      for (const y of [1.7, 2.8, 3.9]) valec(g, [x, y, Z], [x, y + 0.09, Z], 0.76, ROURA2, 14);
      valec(g, [x + 0.5, 1.4, Z - 0.5], [x + 0.9, 1.12, Z - 1.6], 0.08, '#2c2a27', 6);
      valec(g, [x + 0.9, 1.12, Z - 1.6], [w * 0.29, 1.12, 0.5], 0.08, '#2c2a27', 6);
    }
  if (velka)
    g.at(w - 1.3, 0, -z + 1.3, g =>
      jerab(g, r, Math.max(9, Math.min(d.h * 1.12, (oprava ? vys : h) + 7)), Math.min(13, d.w * 0.75), Math.PI * 1.18, f > 0)
    );
  const L = r.shuf([0, 1, 2, 3]).slice(0, velka ? 4 : 2);
  L.forEach((co, i) =>
    g.at(-w + 1.6 + i * Math.min(3.1, (d.w - 2.6) / L.length), 0.08, z - (d.d > 5 ? 0.9 : 0.5), g => material(g, r, co), r.f(-0.15, 0.15))
  );
}

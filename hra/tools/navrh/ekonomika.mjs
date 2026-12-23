// Zkušební model ekonomiky Svazu: 343 měst, 12 druhů zboží, zásoby, výroba, spotřeba, karavany na cestě, roční doby a nehody.
// node tools/navrh/ekonomika.mjs            → vypíše měření
// node tools/navrh/ekonomika.mjs --data     → navíc uloží .tmp/eko.json pro obrázky v plánu
import fs from 'node:fs';
import { CITIES } from '../../src/data/cities.ts';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  pow = Math.pow;
let seed = 12345;
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

// ——— zboží: základní cena kusu, hodnota plné bedny, spotřeba na obyvatele ———
export const G = ['obili', 'ryby', 'uhli', 'ropa', 'kov', 'drevo', 'bavlna', 'leky', 'elektro', 'naboje', 'caj', 'sul'];
const BASE = [6, 9, 3, 30, 9, 4, 5, 30, 26, 3, 10, 4],
  BEDNA = [60, 80, 45, 90, 90, 45, 65, 210, 190, 150, 150, 45],
  NEED = [10, 3, 6, 1.2, 2, 4, 1.6, 0.35, 0.5, 3, 0.8, 1.2];
const BOX = BASE.map((b, g) => b / BEDNA[g]); // kolik beden zabere jeden kus
const M = G.length,
  N = CITIES.length,
  POP = [0, 1, 3, 8, 20, 50];

// ——— kde co vzniká (násobek celostátní potřeby na hlavu) ———
const KRAJ = {};
{
  let k = '';
  for (const l of fs.readFileSync(new URL('../../src/data/cities.ts', import.meta.url), 'utf8').split('\n')) {
    const m = l.match(/\/\/ — (.*) —/),
      q = l.match(/^\s*\['([^']+)'/);
    if (m) k = m[1];
    else if (q && k) KRAJ[q[1]] = k;
  }
}
const VYROBA = {
  'střed Ruska': { elektro: 2.4, leky: 2 },
  'severozápad a sever': { ryby: 3, drevo: 2.5, uhli: 1.2 },
  Povolží: { obili: 1.6, ropa: 2, naboje: 1.5 },
  Ural: { kov: 5, naboje: 4, uhli: 1 },
  'západní Sibiř': { ropa: 7, drevo: 2.5, uhli: 3 },
  'východní Sibiř': { drevo: 6, kov: 3.5, uhli: 2 },
  Jakutsko: { kov: 3, ryby: 2 },
  'Dálný východ': { ryby: 8, drevo: 4 },
  'jih Ruska': { obili: 3.4, sul: 3, uhli: 1.4 },
  Ukrajina: { obili: 2.2, uhli: 2.6, kov: 2, sul: 2 },
  'Bělorusko, Pobaltí, Moldavsko': { elektro: 3.4, leky: 2.4, obili: 1 },
  Zakavkazí: { ropa: 4, caj: 9 },
  Kazachstán: { obili: 2.2, uhli: 3, sul: 2.4, kov: 2 },
  'Střední Asie': { bavlna: 8, caj: 1.5, obili: 0.6 }
};
const TAG = { ropa: ['ropa', 2.5], uhli: ['uhli', 4], kov: ['ocel', 2.2], ryby: ['pristav', 1.8] };

// ——— vzdálenosti po silnici ———
const rad = x => (x * Math.PI) / 180,
  km = (a, b) =>
    6371 *
    2 *
    Math.asin(
      Math.sqrt(Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2)
    ) *
    1.25;
const D = CITIES.map(a => Float64Array.from(CITIES, b => km(a, b))),
  NEAR = D.map((r, i) =>
    [...r.keys()]
      .filter(j => j !== i)
      .sort((a, b) => r[a] - r[b])
      .slice(0, 45)
  );

export class Svaz {
  constructor() {
    this.d = 0;
    this.road = [];
    this.shock = [];
    this.w = new Float32Array(N * M).fill(1); // w = jak se kde zrovna daří
    this.u = CITIES.map((c, i) =>
      Float64Array.from(
        G,
        (g, k) => NEED[k] * POP[c.pop] * (g === 'uhli' || g === 'drevo' ? (c.lat > 62 ? 1.6 : c.lat < 45 ? 0.7 : 1) : 1) * (0.8 + 0.4 * rnd())
      )
    );
    this.p = CITIES.map((c, i) =>
      Float64Array.from(G, (g, k) => {
        const t = TAG[g];
        return NEED[k] * POP[c.pop] * (VYROBA[KRAJ[c.id]]?.[g] || 0.42) * (0.6 + 0.8 * rnd()) * (t && c.tags.includes(t[0]) ? t[1] : 1);
      })
    );
    G.forEach((_, k) => {
      const q = this.u.reduce((a, x) => a + x[k], 0) / this.p.reduce((a, x) => a + x[k], 0);
      this.p.forEach(x => {
        x[k] *= q;
      });
    }); // země jako celek vyjde nastejno, rozdíly dělá zeměpis
    this.s = this.u.map(u => u.map(v => v * 20 * (0.6 + 0.8 * rnd())));
  }
  /** Násobek základní ceny. Zásoba na 20 dní = 1, prázdný sklad = až 5. */
  mul(i, k, st = this.s[i][k]) {
    return clamp(pow((this.u[i][k] * 20) / Math.max(st, 1e-6), 0.55), 0.3, 5);
  }
  price(i, k, st) {
    return BASE[k] * this.mul(i, k, st);
  }
  /** Roční doba: rok má 28 dní, sklizeň je třetí týden, topí se první a poslední. */
  season(k) {
    const w = Math.floor((this.d % 28) / 7);
    return G[k] === 'obili'
      ? [[0.6, 0.6, 2.2, 0.6][w], 1]
      : G[k] === 'uhli' || G[k] === 'drevo'
        ? [1, [1.5, 0.8, 0.6, 1.1][w]]
        : G[k] === 'ryby'
          ? [[0.7, 1.1, 1.2, 1][w], 1]
          : [1, 1];
  }
  day(vans = 900, cut = null) {
    this.d++;
    this.road = this.road.filter(r => r.d > this.d || ((this.s[r.b][r.k] += r.n), false));
    // nehody a zprávy: důl stojí, přišli uprchlíci, někdo skupuje
    this.shock = this.shock.filter(z => z.d > this.d);
    for (let q = 0; q < 10; q++)
      if (rnd() < 0.5)
        this.shock.push({
          i: Math.floor(rnd() * N),
          k: Math.floor(rnd() * M),
          d: this.d + 8 + Math.floor(rnd() * 16),
          p: rnd() < 0.6 ? 0.1 : 1,
          u: rnd() < 0.5 ? 2.2 : 1
        });
    const P = new Float32Array(N * M).fill(1),
      U = new Float32Array(N * M).fill(1);
    for (const z of this.shock) {
      P[z.i * M + z.k] *= z.p;
      U[z.i * M + z.k] *= z.u;
    }
    const need = new Float64Array(N);
    for (let k = 0; k < M; k++) {
      const [sp, su] = this.season(k);
      for (let i = 0; i < N; i++) {
        const q = i * M + k;
        this.w[q] = clamp(this.w[q] + (1 - this.w[q]) * 0.06 + (rnd() - 0.5) * 0.34, 0.35, 1.8);
        const m = this.mul(i, k),
          made = this.p[i][k] * sp * P[q] * this.w[q] * clamp(pow(m, 0.35), 0.5, 1.6),
          eaten = this.u[i][k] * su * U[q] * clamp(pow(m, -0.8), 0.1, 1.7);
        this.s[i][k] = clamp(this.s[i][k] + made - eaten, this.u[i][k] * 0.3, this.u[i][k] * 170);
        need[i] += pow(this.mul(i, k), 2);
      }
    }
    // karavany: táhne je nouze. Vyberou hladové město a hledají, odkud se tam vyplatí jet
    for (let q = 0; q < vans; q++) {
      let b = -1;
      for (let t = 0; t < 3; t++) {
        const j = Math.floor(rnd() * N);
        if (b < 0 || need[j] * (0.6 + 0.8 * rnd()) > need[b]) b = j;
      }
      if (cut?.has(b)) continue;
      let best = null;
      for (let t = 0; t < 12; t++) {
        const a = rnd() < 0.3 ? Math.floor(rnd() * N) : NEAR[b][Math.floor(rnd() * 45)];
        if (a === b || cut?.has(a)) continue;
        for (let k = 0; k < M; k++) {
          const n = Math.min(this.s[a][k] * 0.25, 90 / BOX[k], this.u[b][k] * 14),
            g = n * (this.price(b, k, this.s[b][k] + n / 2) * 0.86 - this.price(a, k, this.s[a][k] - n / 2)) - D[a][b] * 0.55;
          if (g > 0 && (!best || g > best.g)) best = { g, n, a, k };
        }
      }
      if (best) {
        this.s[best.a][best.k] -= best.n;
        this.road.push({ b, k: best.k, n: best.n, d: this.d + 1 + Math.round(D[best.a][b] / 500) });
      }
    }
  }
}
const ix = id => CITIES.findIndex(c => c.id === id),
  avg = L => L.reduce((a, x) => a + x, 0) / L.length;

/** Hráč vozí zboží: pokaždé nejlepší obchod v dosahu. Čistý zisk na den po odečtení nafty, mezd, oprav a přepadení. */
function hrac(E, n, train) {
  const cap = train ? 600 : 40,
    reach = train ? 3500 : 1400,
    speed = train ? 900 : 600,
    V = Array.from({ length: n }, () => ({ at: ix('vorkuta'), free: 0 })),
    log = [];
  let sum = 0,
    day0 = 0,
    cash = 600 * n * (train ? 30 : 1);
  const oil = G.indexOf('ropa');
  for (let d = 1; d <= 90; d++) {
    E.day();
    for (const v of V) {
      if (v.free > d) continue;
      const a = v.at;
      let best = null;
      for (let b = 0; b < N; b++) {
        const L = D[a][b];
        if (b === a || L > reach) continue;
        const days = Math.max(1, L / speed),
          cost = (L / 100) * (train ? 2.4 : 0.1) * this_oil(E, a, oil) + days * (train ? 160 : 14) + (L / 100) * (train ? 22 : 3);
        let room = cap,
          gain = 0;
        const T = [],
          C = [];
        for (let k = 0; k < M; k++) {
          const q = Math.min(E.s[a][k] * 0.3, cap / BOX[k]);
          if (q > 0) {
            const m = E.price(b, k, E.s[b][k] + q / 2) * 0.92 - E.price(a, k, E.s[a][k] - q / 2) * 1.08;
            if (m > 0) C.push([m / BOX[k], k, q, m]);
          }
        }
        C.sort((x, y) => y[0] - x[0]);
        let spend = cash;
        for (const [, k, q, m] of C) {
          const u = Math.min(q, room / BOX[k], spend / (E.price(a, k) * 1.08));
          if (u <= 0) break;
          T.push([k, u]);
          room -= u * BOX[k];
          spend -= u * E.price(a, k) * 1.08;
          gain += u * m;
          if (room < 1) break;
        }
        const net = (gain - cost) / days;
        if (gain > cost && (!best || net > best.net)) best = { net, gain, cost, T, b, days, L };
      }
      if (!best) {
        v.at = NEAR[a][Math.floor(rnd() * 8)];
        v.free = d + 1;
        cash -= 20;
        sum -= 20;
        continue;
      }
      for (const [k, u] of best.T) E.s[a][k] -= u;
      const robbed = rnd() < Math.min(0.3, (best.L / 1000) * 0.05 * (1 + n / 20));
      if (!robbed) for (const [k, u] of best.T) E.s[best.b][k] += u;
      const z = robbed ? -best.cost - best.T.reduce((s, [k, u]) => s + u * E.price(a, k), 0) * 0.5 : best.gain - best.cost;
      sum += z;
      cash = Math.max(100, cash + z);
      v.at = best.b;
      v.free = d + best.days;
    }
    if ([10, 30, 60, 90].includes(d)) {
      log.push(Math.round(sum / (d - day0)));
      sum = 0;
      day0 = d;
    }
  }
  return log;
}
const this_oil = (E, a, k) => E.price(a, k);

if (process.argv[1]?.endsWith('ekonomika.mjs')) {
  const t0 = Date.now(),
    E = new Svaz(),
    KM = ['vorkuta', 'norilsk', 'archangelsk', 'moskva', 'riga', 'kyjev', 'baku', 'magnitogorsk', 'novosibirsk', 'taskent', 'jakutsk', 'vladivostok'],
    hist = Object.fromEntries(KM.map(c => [c, G.map(() => [])])),
    mm = Array.from({ length: N * M }, () => [9, 0]);
  for (let d = 0; d < 270; d++) E.day();
  for (let d = 0; d < 30; d++) {
    E.day();
    for (const c of KM) G.forEach((_, k) => hist[c][k].push(+E.price(ix(c), k).toFixed(2)));
    for (let i = 0; i < N; i++)
      for (let k = 0; k < M; k++) {
        const v = E.mul(i, k),
          r = mm[i * M + k];
        r[0] = Math.min(r[0], v);
        r[1] = Math.max(r[1], v);
      }
  }
  const ms = Date.now() - t0;
  console.log(`300 dní ${ms} ms, tedy ${(ms / 300).toFixed(1)} ms na den`);
  console.log('násobek základní ceny: 5 % / střed / 95 % měst');
  G.forEach((g, k) => {
    const r = CITIES.map((_, i) => E.mul(i, k)).sort((a, b) => a - b);
    console.log(g.padEnd(9), [r[(N * 0.05) | 0], r[N >> 1], r[(N * 0.95) | 0]].map(v => v.toFixed(2)).join(' / '));
  });
  const sw = mm.map(([a, b]) => b / a - 1).sort((a, b) => a - b);
  console.log(
    `strop 5×: ${((mm.filter(r => r[0] > 4.95).length / mm.length) * 100).toFixed(1)} % cen, za 30 dní se cena pohne o ${Math.round(sw[sw.length >> 1] * 100)} % (střed), stojí jich ${((sw.filter(v => v < 0.05).length / sw.length) * 100).toFixed(1)} %`
  );
  console.log('\nceny teď');
  console.log(''.padEnd(9), KM.map(c => c.slice(0, 8).padStart(9)).join(''));
  G.forEach((g, k) => console.log(g.padEnd(9), KM.map(c => E.price(ix(c), k).toFixed(1).padStart(9)).join('')));
  if (process.argv.includes('--data'))
    fs.writeFileSync(
      new URL('../../.tmp/eko.json', import.meta.url),
      JSON.stringify({
        G,
        BASE,
        BOX,
        hist: Object.fromEntries(KM.map(c => [c, Object.fromEntries(G.map((g, k) => [g, hist[c][k]]))])),
        stock: Object.fromEntries(KM.map(c => [c, Object.fromEntries(G.map((g, k) => [g, +(E.s[ix(c)][k] / E.u[ix(c)][k]).toFixed(1)]))])),
        km: Object.fromEntries(KM.map(c => [c, Math.round(D[ix('vorkuta')][ix(c)])])),
        cs: Object.fromEntries(KM.map(c => [c, CITIES[ix(c)].cs]))
      })
    );
  // odříznutý Dálný východ
  const cut = new Set(CITIES.map((c, i) => (KRAJ[c.id] === 'Dálný východ' ? i : -1)).filter(i => i >= 0)),
    v = ix('vladivostok'),
    f = () => ['obili', 'ropa', 'bavlna', 'leky'].map(g => `${g} ${E.price(v, G.indexOf(g)).toFixed(1)}`).join('  '),
    keep = structuredClone(E.s),
    state = [E.d, E.road, E.shock];
  console.log('\nVladivostok teď            ', f());
  for (let d = 0; d < 20; d++) E.day(900, cut);
  console.log('po 20 dnech bez vlaků      ', f());
  for (let d = 0; d < 20; d++) E.day();
  console.log('20 dní po obnovení         ', f());
  console.log('\nčistý zisk za den (dny 1–10, 11–30, 31–60, 61–90; průměr tří pokusů) a na jeden kus');
  for (const [nm, n, tr] of [
    ['1 auto', 1],
    ['5 aut', 5],
    ['20 aut', 20],
    ['60 aut', 60],
    ['1 vlak', 1, 1],
    ['4 vlaky', 4, 1],
    ['12 vlaků', 12, 1]
  ]) {
    const L = [1, 2, 3].map(z => {
        seed = z * 7919;
        E.s = structuredClone(keep);
        [E.d, E.road, E.shock] = [state[0], [...state[1]], [...state[2]]];
        return hrac(E, n, tr);
      }),
      l = L[0].map((_, i) => Math.round(avg(L.map(q => q[i]))));
    console.log(nm.padEnd(9), l.map(x => String(x).padStart(7)).join(''), '   na kus', Math.round(avg(l.slice(1)) / n));
  }
}

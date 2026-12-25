// Měření skutečné ekonomiky hry: rozptyl cen, pohyb za měsíc, strop a výdělek hráčových aut. node tools/test/spust.mjs ekonomika
import { Svaz, N, M, kmI, IX, BASE } from '../../src/game/svaz';
import { AUT } from '../../src/data/auta';
import { CITIES } from '../../src/data/cities';
import { ZBOZI } from '../../src/data/zbozi';
const t0 = Date.now(),
  E = new Svaz(12345);
for (let d = 0; d < 60; d++) E.den();
const mm = Array.from({ length: N * M }, () => [9, 0]);
for (let d = 0; d < 28; d++) {
  E.den();
  for (let q = 0; q < N * M; q++) {
    mm[q][0] = Math.min(mm[q][0], E.m[q]);
    mm[q][1] = Math.max(mm[q][1], E.m[q]);
  }
}
console.log(`den trvá ${((Date.now() - t0) / 88).toFixed(1)} ms, uložený stav ${JSON.stringify(E.uloz()).length} znaků, otřesů ${E.otresy.length}`);
console.log('násobek ceny: 5 % / střed / 95 % měst');
for (let k = 0; k < M; k++) {
  const r = CITIES.map((_, i) => E.m[i * M + k]).sort((a, b) => a - b);
  console.log(' ', ZBOZI[k].id.padEnd(9), [r[(N * 0.05) | 0], r[N >> 1], r[(N * 0.95) | 0]].map(v => v.toFixed(2)).join(' / '));
}
const sw = mm.map(([a, b]) => b / a - 1).sort((a, b) => a - b);
console.log(
  `na stropu ${((mm.filter(r => r[0] > 4.95).length / mm.length) * 100).toFixed(1)} %, za měsíc se cena pohne o ${Math.round(sw[sw.length >> 1] * 100)} % (střed), stojí ${((sw.filter(v => v < 0.05).length / sw.length) * 100).toFixed(1)} %`
);
// výdělek: každé auto jede vždycky tam, kde se to z toho, co se dá vědět do dálky reach, vyplatí nejvíc
const keep = E.s.slice(),
  km = E.m.slice(),
  d0 = E.d;
function hrac(n: number, cap: number, reach: number, speed: number, nafta: number, mzda: number, start = 'vorkuta') {
  E.s.set(keep);
  E.m.set(km);
  E.d = d0;
  const V = Array.from({ length: n }, () => ({ at: IX[start], free: 0 }));
  let sum = 0,
    cash = 40 * cap * n;
  for (let d = 1; d <= 40; d++) {
    E.den();
    for (const v of V) {
      if (v.free > d) continue;
      const a = v.at;
      let best: any = null;
      for (let b = 0; b < N; b++) {
        const L = kmI(a, b);
        if (b === a || L > reach) continue;
        const days = Math.max(1, L / speed),
          cost = (L / 100) * nafta * BASE[3] * E.m[a * M + 3] + days * mzda + (L / 100) * 3;
        let room = cap,
          gain = 0,
          pen = cash;
        const T: [number, number][] = [],
          C: number[][] = [];
        for (let k = 0; k < M; k++) {
          const q = Math.min(E.s[a * M + k] * 0.3, cap * ZBOZI[k].ks);
          const m = BASE[k] * (E.mul(b * M + k, E.s[b * M + k] + q / 2) * 0.9 - E.mul(a * M + k, E.s[a * M + k] - q / 2) * 1.1);
          if (m > 0) C.push([m * ZBOZI[k].ks, k, q, m]);
        }
        C.sort((x, y) => y[0] - x[0]);
        for (const [, k, q, m] of C) {
          const c = BASE[k] * E.m[a * M + k] * 1.1,
            u = Math.min(q, room * ZBOZI[k].ks, pen / c);
          if (u <= 0) break;
          T.push([k, u]);
          room -= u / ZBOZI[k].ks;
          pen -= u * c;
          gain += u * m;
          if (room < 0.5) break;
        }
        const net = (gain - cost) / days;
        if (gain > cost && (!best || net > best.net)) best = { net, z: gain - cost, T, b, days };
      }
      if (!best) {
        // nic se nevyplatí: přejede kousek vedle
        const L = CITIES.map((_, b) => b)
          .filter(b => b !== a)
          .sort((x, y) => kmI(a, x) - kmI(a, y));
        v.at = L[(d * 3 + n) % 6];
        v.free = d + 1;
        sum -= 20;
        continue;
      }
      for (const [k, u] of best.T) E.presun(a, best.b, k, u);
      sum += best.z;
      cash += best.z;
      v.at = best.b;
      v.free = d + best.days;
    }
  }
  return Math.round(sum / 40);
}
// jedna cesta umí uvíznout v chudém kraji, proto průměr z několika startů; čísla aut jsou ta ze hry
const STARTY = ['vorkuta', 'moskva', 'zitomir', 'magnitogorsk', 'bratsk', 'samarkand'].filter(k => IX[k] !== undefined);
console.log(`čistý výdělek za den při dokonalé znalosti cen (40 dní, průměr ze ${STARTY.length} startů):`);
for (const [nm, n, id, mz] of [
  ['pěšky (3 bedny)', 1, '', 5],
  ['Žiguli', 1, 'ziguli', 14],
  ['Bochánek', 1, 'uaz', 14],
  ['ZiL', 1, 'zil', 14],
  ['5× ZiL', 5, 'zil', 14],
  ['20× ZiL', 20, 'zil', 14],
  ['vlak', 1, 'vlak', 160],
  ['4 vlaky', 4, 'vlak', 160]
] as [string, number, string, number][]) {
  const a = AUT[id],
    L = STARTY.map(k =>
      hrac(n, a?.bedny ?? 3, a ? (id === 'vlak' ? 3500 : 1300) : 400, a?.km ?? 110, (a?.pali?.[1] ?? 0) * (a?.pali?.[0] === 'kanystr' ? 5 : 1), mz, k)
    ),
    q = Math.round(L.reduce((x, y) => x + y, 0) / L.length);
  console.log(' ', nm.padEnd(16), q, n > 1 ? `(na kus ${Math.round(q / n)})` : '', `od ${Math.min(...L)} do ${Math.max(...L)}`);
}

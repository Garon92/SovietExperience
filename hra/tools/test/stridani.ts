// Kdo bere totéž, toho má dvůr obsloužit na střídačku: nezáleží na tom, co stojí dřív postavené.
import '../../src/game/mesto';
import { S, add, kusy } from '../../src/core/state';
import { VYZKUM } from '../../src/data/vyroba';
import { denDvoru, zapisTok } from '../../src/game/dvory';
import { SPD } from '../../src/game/units';
import { nova, over, konec } from './svet';

SPD.sim = true;

/** Prázdná rovina w × h na dvoře. */
function rovina(Y: any, w: number, h: number): [number, number] {
  for (let z = 2; z < 200; z++)
    for (let x = 2; x < 260; x++) {
      let ok = true;
      for (let a = 0; a < w && ok; a++) for (let b = 0; b < h && ok; b++) ok = !Y.why('sloup', x + a, z + b) && !Y.belt(x + a, z + b);
      if (ok) return [x, z];
    }
  throw new Error('není kde stavět');
}
const ven = (Y: any, b: any) => {
  const n = b.its.length;
  b.its.length = 0;
  return n;
};
const rovne = (N: number[], o = 1) => Math.max(...N) - Math.min(...N) <= o + Math.ceil((Math.max(...N) * 3) / 100);
/** Dvůr, kde se každých `T` s objeví kus uhlí, a pásy, ze kterých se hned odebírá. */
function dvur() {
  const { G } = nova('vorkuta', 4242),
    Y = G.yard;
  S.store = [];
  G.c.min = {};
  Y.env = { vitr: 1, T: 0, led: false, snih: false, obd: 1, spi: false };
  return { G, Y };
}
function bez(Y: any, pasy: any[], sec: number, T: number, i = 'uhli', kdy: (t: number) => boolean = () => true) {
  const N = pasy.map(() => 0);
  let pr = 0;
  for (let t = 0; t < sec; t += 0.25) {
    pr += 0.25;
    if (T && pr >= T) ((pr -= T), add(S.store, kusy(i, 1)));
    Y.step(0.25, 1);
    if (kdy(t)) pasy.forEach((b, k) => (N[k] += ven(Y, b)));
  }
  return N;
}

// ═════════ 1. víc výdejů téže věci a ve skladu jí je málo ═════════
for (const [n, T] of [
  [2, 1],
  [3, 0.5],
  [4, 2],
  [6, 0.25]
] as [number, number][]) {
  // prettier-ignore
  const { Y } = dvur(),
    [x, z] = rovina(Y, n * 2, 4),
    konce: any[] = [];
  for (let k = 0; k < n; k++) {
    Y.put('vydej', x + k * 2, z, 0, { f: 'uhli' });
    for (let j = 1; j < 4; j++) Y.lay(x + k * 2, z + j, 2);
    konce.push([x + k * 2, z + 3]);
  }
  Y.index();
  const N = bez(Y, konce.map(([a, b]) => Y.belt(a, b)), 400, T); // prettier-ignore
  console.log(`  ${n} výdeje, kus za ${T} s: ${N.join(' ')}`);
  over(N.reduce((a, b) => a + b, 0) > 50, `${n} výdejů: po pásu nic nejede (${N})`);
  over(rovne(N), `${n} výdejů téže věci si nedělí stejně: ${N.join(' ')}`);
}

// ═════════ 2. když jeden stojí plný, ostatní si rozdělí jeho díl a nic se neztratí ═════════
{
  const { Y } = dvur(),
    [x, z] = rovina(Y, 6, 4);
  for (let k = 0; k < 3; k++) {
    Y.put('vydej', x + k * 2, z, 0, { f: 'uhli' });
    for (let j = 1; j < 4; j++) Y.lay(x + k * 2, z + j, 2);
  }
  Y.index();
  const N = bez(Y, [Y.belt(x + 2, z + 3), Y.belt(x + 4, z + 3)], 400, 1);
  console.log(`  první plný, další dva: ${N.join(' ')}`);
  over(rovne(N) && N[0] + N[1] > 340, `první výdej je plný a zbylé dva si nedělí stejně: ${N.join(' ')}`);
}

// ═════════ 3. když je věcí dost, nikdo na nikoho nečeká ═════════
{
  const mer = (n: number) => {
    const { Y } = dvur(),
      [x, z] = rovina(Y, n * 2, 4);
    for (let k = 0; k < n; k++) {
      Y.put('vydej', x + k * 2, z, 0, { f: 'uhli' });
      for (let j = 1; j < 4; j++) Y.lay(x + k * 2, z + j, 2);
    }
    Y.index();
    add(S.store, kusy('uhli', 5000));
    return bez(Y, Array.from({ length: n }, (_, k) => Y.belt(x + k * 2, z + 3)), 120, 0); // prettier-ignore
  };
  const [a] = mer(1),
    B = mer(4);
  console.log(`  dost uhlí: sám ${a}, čtyři ${B.join(' ')}`);
  over(
    B.every(n => n >= a - 1),
    `když je uhlí dost, čtyři výdeje jedou pomaleji než jeden: ${a} proti ${B.join(' ')}`
  );
}

// ═════════ 4. jeden výdej, víc pásů kolem něj ═════════
{
  const { Y } = dvur(),
    [x, z] = rovina(Y, 9, 9),
    c = [x + 4, z + 4];
  Y.put('vydej', c[0], c[1], 0, { f: 'uhli' });
  const D = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // prettier-ignore
  D.forEach(([a, b], d) => {
    for (let j = 1; j < 4; j++) Y.lay(c[0] + a * j, c[1] + b * j, d);
  });
  Y.index();
  const N = bez(Y, D.map(([a, b]) => Y.belt(c[0] + a * 3, c[1] + b * 3)), 400, 1); // prettier-ignore
  console.log(`  jeden výdej, čtyři pásy: ${N.join(' ')}`);
  over(rovne(N), `výdej nedává na pásy kolem stejně: ${N.join(' ')}`);
}

// ═════════ 5. výhybka: dělí i slévá napůl ═════════
{
  const { Y } = dvur(),
    [x, z] = rovina(Y, 9, 9),
    c = [x + 4, z + 4];
  Y.put('vydej', c[0] - 3, c[1], 0, { f: 'uhli' });
  for (let j = 2; j > 0; j--) Y.lay(c[0] - j, c[1], 1);
  Y.put('vyhybka', c[0], c[1], 0);
  for (let j = 1; j < 4; j++) (Y.lay(c[0], c[1] + j, 2), Y.lay(c[0], c[1] - j, 0), Y.lay(c[0] + j, c[1], 1));
  Y.index();
  const N = bez(Y, [Y.belt(c[0] + 3, c[1]), Y.belt(c[0], c[1] + 3), Y.belt(c[0], c[1] - 3)], 400, 1);
  console.log(`  výhybka na tři: ${N.join(' ')}`);
  over(rovne(N) && N[0] > 50, `výhybka nedělí na tři stejně: ${N.join(' ')}`);
}
for (const [co, K] of [
  ['výhybky', 'vyhybka'],
  ['jednoho pásu', '']
] as [string, string][]) {
  // prettier-ignore
  // dva plné pásy tečou do jednoho, který stačí odvézt jen půlku
  const { Y } = dvur(),
    [x, z] = rovina(Y, 9, 9),
    c = [x + 4, z + 4];
  Y.put('vydej', c[0], c[1] - 4, 0, { f: 'uhli' });
  Y.put('vydej', c[0], c[1] + 4, 0, { f: 'drevo' });
  for (let j = 3; j > 0; j--) (Y.lay(c[0], c[1] - j, 2), Y.lay(c[0], c[1] + j, 0));
  if (K) Y.put(K, c[0], c[1], 0);
  else Y.lay(c[0], c[1], 1);
  for (let j = 1; j < 4; j++) Y.lay(c[0] + j, c[1], 1);
  Y.index();
  for (const i of ['uhli', 'drevo']) add(S.store, kusy(i, 3000));
  const k = Y.belt(c[0] + 3, c[1]),
    N = [0, 0];
  for (let t = 0; t < 400; t += 0.25) {
    Y.step(0.25, 1);
    for (const q of k.its) N[q[0] === 'uhli' ? 0 : 1]++;
    k.its.length = 0;
  }
  console.log(`  dva pásy do ${co}: ${N.join(' ')}`);
  over(N[0] + N[1] > 50 && rovne(N), `dva pásy do ${co} se nestřídají: ${N.join(' ')}`);
}

// ═════════ 6. haly: materiálu je málo a dělají z něj dvě ═════════
for (const daleko of [false, true]) {
  const { G, Y } = dvur();
  S.vyz = VYZKUM.map((x: any) => x.id);
  const c = G.c,
    k0 = Object.keys(c.houses)[0],
    K = [k0, k0.split('/')[0] + '/' + (+k0.split('/')[1] ? 0 : 1)];
  c.houses[K[1]] = { ...c.houses[k0] };
  // obě dělají z oceli, každá něco jiného, a tak je vidět, kolik které zbylo
  c.haly = Object.fromEntries(K.map((k, j) => [k, { k: 'dilna', rec: j, n: 3, p: 0 }])) as any;
  const R = K.map(k => (Y as any).halaRec(c.haly![k])),
    spol = R[0].in.map((q: any) => q[0]).find((i: string) => R[1].in.some((q: any) => q[0] === i));
  over(!!spol, `haly nemají nic společného: ${JSON.stringify(R.map(r => r.in))}`);
  if (!spol) continue;
  for (const r of R) for (const [i] of r.in) if (i !== spol) add(S.store, kusy(i, 20000));
  // hotové se hned odveze, ať haly nestojí kvůli plnému skladu
  const odvez = () => (S.store = S.store.filter((q: any) => !R.some(r => r.out === q.i)));
  const bylo = R.map(r => G.yard.y.made[r.out] || 0);
  if (!daleko) {
    Y.index();
    for (let t = 0; t < 5000; t += 0.25) {
      if (t % 100 === 0) (odvez(), add(S.store, kusy(spol, 1)));
      Y.step(0.25, 1);
    }
  } else {
    zapisTok(G);
    Y.naloz();
    for (let d = 0; d < 20; d++) {
      odvez();
      add(S.store, kusy(spol, 3));
      S.t += 1440;
      denDvoru(G, [], true);
    }
  }
  const N = R.map((r, j) => Math.round(((c.yard!.made[r.out] || 0) - bylo[j]) / r.n));
  console.log(`  dvě haly${daleko ? ' na dálku' : ''}, ${spol}: dávek ${N.join(' ')}`);
  over(N[0] + N[1] > 20 && rovne(N, 2), `dvě haly${daleko ? ' na dálku' : ''} si materiál nedělí: dávek ${N.join(' ')}`);
}
konec();

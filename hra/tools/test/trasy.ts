// Stálé trasy: odhad musí odpovídat tomu, co auto opravdu vydělá, a dobře vybraná trasa se musí vyplatit. node tools/test/spust.mjs trasy
import '../../src/game/mesto';
import { S, setS, newSave } from '../../src/core/state';
import * as TR from '../../src/game/trasy';
import { denSvazu, svaz, zapisCeny, ix } from '../../src/game/obchod';
import { kmI } from '../../src/game/svaz';
import { skladV } from '../../src/game/dvory';
import { objem } from '../../src/data/zbozi';
import { CITIES, MESTO } from '../../src/data/cities';
import { AUT } from '../../src/data/auta';
import { R, rng } from '../../src/core/rng';
const G: any = { ui: { hud() {}, toast() {} }, xp() {}, pass() {}, isHome: () => true, save() {}, c: { crew: [] } };
/** Hráč ve městě m: nováček, zběhlý, nebo mistr obchodu. */
function svet(m: string, seed: number, dov: number, umi: string[] = []) {
  setS({ cities: {}, city: m, seed, zna: [], stats: {}, moc: undefined } as any);
  const c: any = {
    ...{ id: m, seed, danger: 2, biome: 'tajga', kraj: MESTO[m].kraj, base: { b: 0, sec: 0, floor: 0, flat: 0 } },
    ...{
      own: ['b0'],
      houses: {},
      doors: {},
      boxes: {},
      dead: {},
      seen: '',
      stations: {},
      puts: {},
      crew: [],
      day: 20,
      trail: [],
      tips: [],
      news: [],
      raid: 0,
      met: {}
    }
  };
  const p: any = { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'jih', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } };
  setS(newSave(p, seed, m, c));
  S.t = 1440 * 20 + 600;
  S.rub = 60000;
  S.umi = umi;
  for (const k of Object.keys(S.dov)) (S.dov as any)[k] = k === 'obc' ? dov : 10;
  svaz();
}
interface Vysl {
  slib: number;
  je: number;
  cekal: number;
}
/** Přepadení přichází přesně tak často, jak říká šance, ne náhodně: měření pak nekolísá. */
let lupici = 0,
  obrana = 0,
  prave = false;
const sance = (p: number) => {
  if (prave) {
    prave = false;
    return (obrana += p) >= 1 && ((obrana -= 1), true);
  }
  return (lupici += p) >= 1 && ((lupici -= 1), (prave = true));
};
/** Rozjede trasu se stráží, jakou navrhne okno, a změří ji za n dní, i s přepadením. Co je potřeba spravit, se odečte na konci. */
function jed(auto: string, a: string, b: string, n = 24, kolik = 1): Vysl {
  zapisCeny(a);
  zapisCeny(b);
  S.auta = Array.from({ length: kolik }, (_, i) => ({ id: 'a' + i, t: auto, kde: a, st: 95, nak: [], up: [] })) as any;
  S.trasy = [];
  let slib = 0;
  for (const x of S.auta as any[]) {
    const st = TR.kolikStrazi(G, x, a, b, TR.SAM, TR.SAM),
      o = TR.odhad(G, x, a, b, TR.SAM, TR.SAM, st);
    if (o.ne) return { slib: NaN, je: 0, cekal: 0 };
    slib += o.den;
    TR.zalozTrasu(G, x, a, b, TR.SAM, TR.SAM, st);
  }
  let sum = 0,
    cekal = 0;
  for (let d = 0; d < n; d++) {
    S.t += 1440;
    denSvazu(G, []);
    const ch = R.ch;
    R.ch = sance;
    TR.denTras(G, []);
    R.ch = ch;
    for (const t of TR.trasy()) {
      sum += t.dnes;
      if (t.ceka) cekal++;
    }
  }
  for (const x of S.auta as any[]) sum -= Math.max(0, 95 - x.st) * 0.4 * Math.sqrt(AUT[x.t].cena / 100);
  return { slib: slib / kolik, je: sum / n / kolik, cekal: cekal / n / kolik };
}
const ok = (o: string, b: boolean, t = '') => {
  console.log(b ? '  ok   ' : 'CHYBA  ', o, t);
  if (!b) process.exitCode = 1;
};
const r = rng(2024),
  V = CITIES.filter(c => c.pop >= 3).map(c => c.id),
  prum = (L: number[]) => L.reduce((x, y) => x + y, 0) / Math.max(1, L.length),
  z = (v: number) => (v < 0 ? '−' : '+') + Math.abs(Math.round(v)),
  blizko = (a: string) => CITIES.filter(c => c.id !== a && c.pop >= 2 && kmI(ix(a), ix(c.id)) < 1100).map(c => c.id),
  /** nejlepší cíl podle cen, které hráč zná */
  vyber = (auto: string, a: string) => {
    const x: any = { id: 'zk', t: auto, kde: a, st: 95, nak: [], up: [] };
    let nej = '',
      top = -1e9;
    zapisCeny(a);
    for (const m of blizko(a)) {
      zapisCeny(m);
      const o = TR.odhad(G, x, a, m, TR.SAM, TR.SAM, 1);
      if (!o.ne && o.den > top) ((top = o.den), (nej = m));
    }
    return nej;
  };
console.log('jedno auto, 24 dní: slib → skutečnost ₽ za den (kolik dní čekalo)');
const RAD: [string, number, string[]][] = [
    ['nováček', 5, []],
    ['zběhlý', 50, []],
    ['mistr', 100, ['rizNafta']]
  ],
  N: Vysl[] = [],
  D: Vysl[] = [];
for (const [jm, dov, umi] of RAD)
  for (const auto of ['ural', 'ziguli', 'uaz', 'zil', 'kamaz']) {
    const n: Vysl[] = [],
      d: Vysl[] = [];
    for (let i = 0; i < 3; i++) {
      const a = r.pick(V);
      svet(a, 900 + i * 13, dov, umi);
      n.push(jed(auto, a, r.pick(blizko(a))));
      svet(a, 900 + i * 13, dov, umi);
      const nej = vyber(auto, a);
      if (nej) d.push(jed(auto, a, nej));
    }
    const s = (L: Vysl[]) => {
      const Q = L.filter(q => !isNaN(q.slib));
      return `${z(prum(Q.map(q => q.slib)))} → ${z(prum(Q.map(q => q.je)))} (${Math.round(prum(Q.map(q => q.cekal)) * 100)} %)`;
    };
    N.push(...n.filter(q => !isNaN(q.slib)));
    D.push(...d);
    console.log(' ', jm.padEnd(8), AUT[auto].cs.padEnd(18), 'náhodná', s(n).padEnd(24), 'dobře vybraná', s(d));
  }
const slib = prum(D.map(q => q.slib)),
  je = prum(D.map(q => q.je));
// na 135 trasách jich vydělá 90 %; ze 45 se to podle počasí a zakázek zhoupne o pár na obě strany
ok(
  'dobře vybraná trasa se vyplatí',
  D.filter(q => q.je > 0).length / D.length > 0.8,
  `${D.filter(q => q.je > 0).length} z ${D.length}, průměr ${z(je)}`
);
ok('odhad sedí se skutečností', je > slib * 0.6 && je < slib * 1.6, `${z(slib)} → ${z(je)}`);
ok(
  'náhodná trasa neprodělává',
  // herní náhoda není v téhle zkoušce pevná: jedna smolná trasa ještě nic neříká, druhá už ano
  prum(N.map(q => q.je)) > -9 && N.map(q => q.je).sort((a, b) => a - b)[1] > -200,
  `průměr ${z(prum(N.map(q => q.je)))}, nejhorší ${z(Math.min(...N.map(q => q.je)))}`
);

// víc aut na jedné trase si navzájem sráží ceny: pět aut nesmí vydělat pětkrát tolik
{
  const A: number[] = [],
    B: number[] = [];
  for (const a of ['moskva', 'gorkij', 'charkov', 'sverdlovsk']) {
    svet(a, 77, 50);
    const b = vyber('zil', a);
    svet(a, 77, 50);
    A.push(jed('zil', a, b).je);
    svet(a, 77, 50);
    S.rub = 400000;
    B.push(jed('zil', a, b, 24, 5).je);
  }
  ok('pět aut na jedné trase vydělá na auto míň', prum(B) < prum(A) * 0.75, `jedno ${z(prum(A))}, pět po ${z(prum(B))}`);
}
// vlastní věci ze skladu do skladu: nic se nesmí ztratit ani přibýt a plný sklad auto zastaví
{
  const a = 'magnitogorsk',
    b = 'ufa';
  svet(a, 5, 20);
  zapisCeny(a);
  const kus = (L: any[]) => L.filter(s => s.i === 'ocel').reduce((q, s) => q + s.n, 0);
  S.store.push({ i: 'ocel', n: 60, q: 0 } as any);
  const c2: any = { ...JSON.parse(JSON.stringify(S.cities[a])), id: b, store: [] };
  S.cities[b] = c2;
  const sk = skladV(b);
  ok('v cíli je vlastní sklad', !!sk);
  if (sk) {
    const x: any = { id: 'a0', t: 'ural', kde: a, st: 95, nak: [], up: [] };
    S.auta = [x] as any;
    S.trasy = [];
    TR.zalozTrasu(G, x, a, b, 'i:ocel', '', 0);
    const pred = kus(skladV(a)!) + kus(sk);
    for (let d = 0; d < 40; d++) {
      S.t += 1440;
      const ch = R.ch;
      R.ch = () => false;
      TR.denTras(G, []);
      R.ch = ch;
      x.st = 95;
      const vez = (TR.trasy()[0].nak || []).reduce((q, n) => q + Math.round(n[1] / objem('ocel')), 0),
        ted = kus(skladV(a)!) + kus(skladV(b)!) + vez;
      if (ted !== pred) {
        ok('náklad se neztrácí', false, `den ${d}: bylo ${pred}, je ${ted}`);
        break;
      }
    }
    const t = TR.trasy()[0];
    ok('vlastní věci dojely do skladu', kus(skladV(b)!) > 40, `${kus(skladV(b)!)} ze ${pred}, zbylo ${kus(skladV(a)!)}`);
    ok('s prázdným skladem auto čeká a neutrácí za naftu', t.p === 0 && !!t.ceka && t.proc === 'sklad', TR.coDela(t));
  }
}
// bez peněz se nejezdí do mínusu
{
  svet('gorkij', 3, 50);
  const b = vyber('zil', 'gorkij');
  svet('gorkij', 3, 50);
  S.rub = 40;
  const v = jed('zil', 'gorkij', b);
  ok('bez peněz se do mínusu nejde', S.rub >= 0 && v.je > -20, `zbylo ${Math.round(S.rub)} ₽, ${TR.coDela(TR.trasy()[0])}`);
}

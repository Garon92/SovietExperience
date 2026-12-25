// Domy: každý druh v každém kraji se postaví v každém stavu i s každým osudem; opravený dům nemá díry a stupeň jen roste.
// moskevské domy staví stavitel ve slohu Středu, vlastní sloh tedy nemají
import { KRAJE_SVAZU as KRAJE } from '../../src/data/kraje';
import { skorapka } from '../../src/world/domy3d';
import { DOMY, pudorysy } from '../../src/world/domy';
import { byty, maOsud, Osud, osudDomu } from '../../src/world/osud';
import { stupenVchodu, stavDomu, otisk } from '../../src/game/dum';
import type { BK, Bld } from '../../src/world/panelak';
import { rng } from '../../src/core/rng';

const chyby: string[] = [],
  zle = (s: string) => void chyby.push(s),
  t0 = Date.now(),
  r = rng(+(process.env.SEED || 7)),
  OSUDY: Osud[] = ['pozar', 'otevreny', 'zasah', 'ledopad', 'porost', 'zavej', 'leseni', 'panel'];
let domu = 0,
  nejT = 0,
  nejMs = 0;
const dum = (kind: BK, styl: string, n: number, ruin: number, dir: 0 | 1): Bld => {
  const d = DOMY[kind],
    floors = r.int(...d.p),
    pl = pudorysy(kind, r, d.byty ? n : 1, floors, {});
  return {
    id: 0,
    kind,
    x: 0,
    z: 0,
    dir,
    L: pl.tpl.reduce((a, t) => a + t.rows[0].length, 0),
    D: pl.tpl[0].rows.length,
    floors,
    ...pl,
    secW: 16,
    seed: r.int(1, 1e9),
    ruin,
    no: 12,
    styl,
    y0: styl === 'jakut' && !d.dum ? 1.2 : 0
  } as Bld;
};
const postav = (b: Bld, co: string) => {
  const t = Date.now();
  let g: any, wins: any[];
  try {
    ({ g, wins } = skorapka(b, r.ch(0.5)));
  } catch (e: any) {
    zle(`${co}: ${e.message}`);
    return [];
  }
  const q = g.build(),
    P = q.attributes.position.array as Float32Array,
    C = q.attributes.color.array as ArrayLike<number>;
  nejMs = Math.max(nejMs, Date.now() - t);
  nejT = Math.max(nejT, (q.index ? q.index.count : P.length / 3) / 3);
  domu++;
  for (let i = 0; i < P.length; i++) if (!Number.isFinite(P[i])) return (zle(`${co}: bod bez polohy`), wins);
  for (let i = 0; i < C.length; i += 7) if (!Number.isFinite(C[i])) return (zle(`${co}: bod bez barvy`), wins);
  // nic nesmí trčet daleko od domu
  for (let i = 0; i < P.length; i += 3)
    if (P[i] < -9 || P[i] > b.L + 9 || P[i + 2] < -9 || P[i + 2] > b.D + 9 || P[i + 1] < -3) return (zle(`${co}: kus domu je mimo`), wins);
  return wins;
};
const BYTOVE: BK[] = ['p5', 'p9', 'vez', 'stalinka', 'drevak', 'mestan', 'chalupa', 'jurta'],
  VEREJNE = Object.keys(DOMY).filter(k => !BYTOVE.includes(k as BK)) as BK[];
for (const K of KRAJE.map(k => k.id)) {
  for (const kind of BYTOVE) {
    if (kind === 'jurta' && !['kazach', 'asie', 'vsibir', 'zsibir'].includes(K)) continue;
    const n = r.int(2, 3);
    // stupně
    for (const k of [0, 1, 2, 3, 4]) {
      const b = dum(kind, K, n, r.f(0.2, 0.9), r.ch(0.5) ? 1 : 0),
        S = b.tpl.length;
      b.osud = null;
      b.stav = k
        ? { k: Array(S).fill(k), byt: Object.fromEntries(Array.from({ length: S }, (_, s) => [`${s}/${Math.min(1, b.floors - 1)}/1`, 1 + (k % 2)])) }
        : undefined;
      const w = postav(b, `${kind} ${K} stupeň ${k}`);
      if (!w.length) zle(`${kind} ${K} stupeň ${k}: žádná okna`);
      if (k > 1 && w.some(q => q.state === 'broken' || q.state === 'burnt')) zle(`${kind} ${K} stupeň ${k}: opravený dům má rozbitá okna`);
      if (k === 1 && b.stav && w.some(q => q.floor === Math.min(1, b.floors - 1) && q.flat === 1 && ['broken', 'burnt', 'boards'].includes(q.state)))
        zle(`${kind} ${K}: v obydleném bytě jsou rozbitá okna`);
    }
    // osudy
    if (maOsud({ kind } as Bld))
      for (const d of OSUDY.filter((_, i) => (i + domu) % 3 === 0)) {
        const b = dum(kind, K, n, 0.7, r.ch(0.5) ? 1 : 0);
        b.osud = { d, s: r.int(0, n - 1), f0: 0, f1: Math.min(b.floors - 1, 2), p: r.ch(0.5) ? 1 : 0 };
        postav(b, `${kind} ${K} osud ${d}`);
      }
  }
  const v = r.pick(VEREJNE),
    b = dum(v, K, 1, 0.6, 0);
  b.stav = { k: [r.int(1, 4)], byt: {} };
  postav(b, `${v} ${K} v rukou hráče`);
}
// osud je pevný, týká se nejvýš jednoho vchodu a domovu se vyhne
const osudy: Record<string, number> = {};
let bez = 0;
for (let i = 0; i < 1500; i++) {
  const b = dum(r.pick(['p5', 'p9', 'stalinka', 'drevak'] as BK[]), r.pick(KRAJE).id, 3, r.f(0.1, 0.8), 0),
    o = osudDomu(b, 1);
  if (!o) {
    bez++;
    continue;
  }
  osudy[o.d] = (osudy[o.d] || 0) + 1;
  if (o.s === 1) zle('osud padl na vchod, kde se začíná');
  if (o.f1 < o.f0 || o.f1 >= b.floors) zle(`osud ${o.d}: patra ${o.f0}–${o.f1} z ${b.floors}`);
  if (osudDomu({ ...b, osud: undefined } as Bld, 1)?.d !== o.d) zle('osud se mění');
  if (o.d !== 'porost' && o.d !== 'zavej' && !Array.from({ length: b.floors }, (_, f) => byty(b, o.s, f).size).some(Boolean))
    zle(`osud ${o.d} se netýká žádného bytu`);
}
for (const o of OSUDY) if (!osudy[o]) zle(`osud ${o} nikdy nepadl`);
// stupeň: nic neudělal → 0, první byt → 1, a s každou další věcí nikdy neklesne
const c: any = { id: 'x', own: [], houses: {}, crew: [], base: { b: 0, sec: 0, floor: 2, flat: 1 } };
let pred = stupenVchodu(c, 0, 0);
if (pred !== 0) zle('cizí vchod má stupeň ' + pred);
const kroky: [string, () => void][] = [
  ['první byt', () => c.own.push('0/0/2/1')],
  ['proud', () => (c.houses['0/0'] = { el: 1 })],
  ['topení', () => (c.houses['0/0'].top = 1)],
  ['deset lidí', () => (c.lidi = 10)],
  ['druhý byt', () => c.own.push('0/0/2/2')],
  ['výtah', () => (c.houses['0/0'].vytah = 1)],
  ['třicet lidí', () => (c.lidi = 30)],
  ['parta', () => c.crew.push({}, {}, {}, {})],
  ['devadesát lidí', () => (c.lidi = 90)]
];
const R: number[] = [];
for (const [co, f] of kroky) {
  f();
  const k = stupenVchodu(c, 0, 0);
  if (k < pred) zle(`${co}: stupeň klesl z ${pred} na ${k}`);
  R.push((pred = k));
}
if (R[0] !== 1) zle('první byt má být stupeň 1');
if (R[1] !== 2) zle('oprava proudu má být na domě vidět hned');
if (R[3] !== 3) zle('první nastěhovaní lidé mají dům natřít: ' + R.join());
if (pred !== 4) zle('hotový dům nedosáhl na nejvyšší stupeň: ' + R.join());
const B = dum('p5', 'stred', 2, 0.4, 0),
  a = stavDomu(c, B, (s, f, n) => (s === 0 && f === 2 && n === 1 ? 0xffb35a : undefined));
if (!a || a.byt['0/2/1'] !== 2 || otisk(a) === otisk(undefined)) zle('stav domu nesedí');
if (chyby.length) {
  console.log([...new Set(chyby)].slice(0, 30).join('\n'));
  console.log(`CHYB: ${chyby.length}`);
  process.exit(1);
}
console.log(
  `domy v pořádku: ${domu} domů, nejvíc ${Math.round(nejT / 1000)} tisíc trojúhelníků, nejdéle ${nejMs} ms, osudy ${Object.entries(osudy)
    .map(q => q.join(' '))
    .join(', ')}, bez osudu ${bez}, ${Math.round((Date.now() - t0) / 1000)} s`
);

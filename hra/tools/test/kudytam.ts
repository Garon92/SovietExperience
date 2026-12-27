// Rádio slibuje stejnou cestu jako mapa: pěšky, autem, drezínou i vlakem, po rozbité i opravené trati.
import { velikost, zapomen } from '../../src/game/mesto';
import { S, setS, newSave, add, mk, take, kg, maxKg } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { POV } from '../../src/data/postava';
import { CITIES } from '../../src/data/cities';
import { cimTam, dnyTam, kudyTam, zapomenCesty } from '../../src/game/kudytam';
import { cim, kmM, planCesty, poKolejich } from '../../src/game/doprava';
import { klicTrati } from '../../src/game/koleje';

let zle = 0;
/**
 * Kolikrát je tenhle počítač pomalejší než ten, na kterém vznikl limit 400 ms: stejná drobná práce, kterou tam zvládne za 60 ms.
 * Nejvýš dvakrát, ať zkouška pořád pozná, když se zpomalí hra.
 */
const pomaleji = () => {
  let nej = 1e9;
  for (let j = 0; j < 5; j++) {
    const t0 = performance.now(),
      M = new Map<string, number>();
    for (let i = 0, a = 1; i < 300000; i++) {
      a = (a * 48271) % 2147483647;
      const k = 'm' + (a % 5000);
      M.set(k, (M.get(k) || 0) + Math.sqrt(a));
    }
    nej = Math.min(nej, performance.now() - t0);
  }
  return Math.min(2, Math.max(1, nej / 60));
};
const ok = (o: string, b: boolean, t = '') => {
  if (!b) zle++;
  console.log(b ? '  ok   ' : 'CHYBA  ', o, t);
};
const now = () => performance.now(),
  misto = (id: string) =>
    ({
      id,
      seed: 1,
      danger: 1,
      biome: 'tajga',
      gen: 2,
      kraj: 'stred',
      vel: velikost(CITIES.find(c => c.id === id)! as any),
      base: { b: 0, sec: 0, floor: 0, flat: 1 },
      own: [],
      houses: {},
      doors: {},
      boxes: {},
      dead: {},
      seen: '',
      stations: {},
      puts: {},
      crew: [],
      day: 1,
      trail: [],
      tips: [],
      news: [],
      raid: 0,
      met: {},
      lidi: 4
    }) as any;
zapomen.nove = misto;
const A = (t: string) => ({ id: t, t, kde: 'tula', st: 80, nak: [], up: [] }) as any;
function hra(auta: any[], trate: string[] = []) {
  setS(null as any);
  newSave(
    {
      cls: 'hornik',
      name: 'Z',
      zena: false,
      tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' },
      rod: 'stred',
      str: [],
      a: { ...(POV as any).hornik.a }
    } as any,
    5,
    'tula',
    misto('tula')
  );
  S.t = 9 * 1440 + 600;
  S.rub = 2000;
  S.store = [
    { i: 'ropa', n: 900 },
    { i: 'uhli', n: 900 },
    { i: 'kanystr', n: 200 }
  ] as any;
  S.auta = auta;
  S.trate = trate;
}
/** Úseky po cestě, jako by je hráč opravil. */
const cesta = (a: string, b: string) => {
  const L = poKolejich(a, b, false)!.L;
  return L.slice(1).map((x, i) => klicTrati(L[i], x));
};
hra([]);
const TR = cesta('tula', 'charkov');
for (const [n, a, t] of [
  ['pěšky', [], []],
  ['autem', [A('uaz')], []],
  ['drezínou po rozbité', [A('drezina')], []],
  ['drezínou po opravené', [A('drezina')], TR],
  ['vlakem po opravené', [A('parni')], TR],
  ['osobním vlakem', [], TR],
  ['vším', [A('uaz'), A('drezina'), A('motorova')], TR]
] as [string, any[], string[]][]) {
  const V: Record<string, number> = {};
  let jinak = 0,
    pomalejsi = 0;
  // čas se měří na čerstvé hře a na vytíženém počítači ještě dvakrát: jde o rychlost výpočtu, ne o to, co běží vedle
  let ms = 1e9;
  const limit = 400 * pomaleji();
  const casy: number[] = [];
  for (let i = 0; i < 3 && ms >= limit; i++) {
    hra(a, t);
    zapomenCesty();
    const t0 = now();
    for (const k in V) delete V[k];
    for (const c of CITIES) {
      if (c.id === S.city) continue;
      const k = kudyTam(c.id);
      V[k.t || 'nohy'] = (V[k.t || 'nohy'] || 0) + 1;
    }
    casy.push(now() - t0);
    ms = Math.min(...casy);
  }
  for (const c of CITIES.filter((_, i) => i % 7 === 0)) {
    if (c.id === S.city) continue;
    const k = kudyTam(c.id),
      P = cim(c.id)
        .map(x => planCesty({ c: S.cities[S.city] } as any, c.id, x))
        .filter(p => !p.ne && !(p.pal && p.pal[2] < p.pal[1]));
    if (!P.some(p => Math.abs(p.den - k.den) < 0.001)) jinak++;
    if (P.some(p => p.den < k.den - 0.001) && !k.malo) pomalejsi++;
  }
  ok(
    `${n}: dny jsou z plánu cesty a rychleji to nejde`,
    !jinak && !pomalejsi,
    `${JSON.stringify(V)}, ${ms.toFixed(0)} ms, Charkov ${dnyTam('charkov').toFixed(1)} dne ${cimTam(kudyTam('charkov'))[1]}`
  );
  ok(`${n}: rychle`, ms < limit, casy.length > 1 ? casy.map(Math.round).join(', ') + ' ms z ' + Math.round(limit) : '');
}
// po každé změně, na které cesta závisí, musí odhad sedět hned, bez mazání paměti
{
  const auto = [A('uaz')],
    dolu = (i: string) =>
      take(
        S.inv,
        S.inv.find(s => s.i === i)!
      ),
    lod = Math.floor((maxKg() * 1.4 - kg()) / ITEMS.srot.kg);
  const zmena = (o: string, f: () => void, mesta = ['charkov', 'moskva', 'gorkij']) => {
    zapomenCesty();
    mesta.forEach(m => kudyTam(m));
    f();
    const po = mesta.map(m => ({ ...kudyTam(m) }));
    zapomenCesty();
    const jina = mesta.filter((m, i) => {
      const k = kudyTam(m);
      return k.t !== po[i].t || !!k.malo !== !!po[i].malo || Math.abs(k.den - po[i].den) > 0.001;
    });
    ok('změna: ' + o, !jina.length, jina.join(', '));
  };
  hra([], TR);
  const cena = cim('charkov').map(x => planCesty({ c: S.cities[S.city] } as any, 'charkov', x)).find(p => p.jizdne)!.jizdne!; // prettier-ignore
  S.rub = cena;
  zmena('na jízdenku chybí rubl', () => (S.rub -= 1));
  zmena('na jízdenku zase je', () => (S.rub += 1));
  hra([]);
  S.t = 3 * 1440 + 600;
  for (const i of ['kompas', 'lyze']) {
    zmena('přibyl ' + i, () => add(S.inv, mk(i, 1)));
    zmena('ubyl ' + i, () => dolu(i));
  }
  zmena('přetížený batoh', () => add(S.inv, mk('srot', lod)));
  zmena('odlehčený batoh', () => (S.inv = S.inv.filter(s => s.i !== 'srot')));
  zmena('umí jít mimo cesty', () => S.umi.push('rizTeren'));
  zmena('umí jít sněhem', () => S.umi.push('rizSnih'));
  zmena('začala vánice', () => (S.van = { od: S.t - 10, do: S.t + 2000, kr: 'stred', dal: 1e9, b: [] } as any));
  zmena('vánice skončila', () => (S.van = undefined));
  hra(auto);
  for (const [a, b] of [[39, 40], [7, 8], [32, 80], [80, 5]]) { auto[0].st = a; zmena(`auto ${a} → ${b} %`, () => (auto[0].st = b)); } // prettier-ignore
  auto[0].st = 80;
  zmena('naložené auto', () => auto[0].nak.push(mk('srot', 4000)));
  zmena('vyložené auto', () => (auto[0].nak = []));
  zmena('bez paliva', () => (S.store = []));
  zmena('natankováno', () => add(S.store, mk('kanystr', 100)));
  hra([A('parni')], TR);
  zmena('město bez lidí', () => (S.cities.tula.lidi = 0));
  zmena('lidi zpátky', () => (S.cities.tula.lidi = 4));
}
void kmM;
if (zle) process.exitCode = 1;
console.log(zle ? `Chyb: ${zle}` : 'Rádio i mapa říkají totéž');

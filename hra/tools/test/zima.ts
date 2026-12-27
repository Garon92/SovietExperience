// Zima: velká vánice chodí jen v mrazu, ohlásí se včas a dá se na ni připravit. Stopy vedou k věcem, které hra zná. node tools/test/spust.mjs zima
import '../../src/game/mesto';
import { S, setS, newSave, has } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { ITEMS, LOOT } from '../../src/data/items';
import { FOES } from '../../src/data/rules';
import { UCINKY } from '../../src/data/ucinky';
import { VANICE } from '../../src/data/vanice';
import { PLACHY, SLIDY, STINY } from '../../src/data/slidy';
import { PROPS } from '../../src/world/props';
import { IC } from '../../src/ui/icons.gen';
import * as V from '../../src/game/vanice';
import { hladce, otisky } from '../../src/game/otisky';
import { nejedeSe } from '../../src/game/vanice';
import { denLidi } from '../../src/game/obyvatele';

const mesto = (id: string, seed: number): any => ({
  ...{ id, seed, danger: 2, biome: 'tajga', kraj: MESTO[id].kraj, base: { b: 0, sec: 0, floor: 0, flat: 0 }, own: ['b0'], houses: {}, doors: {} },
  ...{ boxes: {}, dead: {}, seen: '', stations: { kamna: 1 }, puts: {}, crew: [], day: 20, trail: [], tips: [], news: [], raid: 0, met: {}, lidi: 12 }
});
const G: any = { ui: { hud() {}, toast() {} }, xp() {}, pass() {}, isHome: () => true, save() {}, spraviSam: () => 0, c: null };
function svet(m: string, seed: number, den = 4) {
  setS({ cities: {}, city: m, seed, zna: [], stats: {}, moc: undefined } as any);
  const p: any = { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'jih', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } };
  setS(newSave(p, seed, m, mesto(m, seed)));
  S.t = 1440 * den + 420;
  S.lvl = 12;
  G.c = S.cities[m];
}
let zle = 0;
const ok = (o: string, b: boolean, t: any = '') => {
  console.log(b ? '  ok   ' : 'CHYBA  ', o, t);
  if (!b) zle = process.exitCode = 1;
};

// ——— co vánice a stopy slibují, to hra zná ———
{
  const Z: string[] = [],
    ik = (i: string, k: string) => IC[i] || Z.push(`ikona ${i} (${k})`),
    fx = (f: any, k: string) => {
      if (!f) return;
      if (f.loot && !LOOT[f.loot]) Z.push(`kořist ${f.loot} (${k})`);
      if (f.give && !ITEMS[f.give]) Z.push(`věc ${f.give} (${k})`);
      for (const [i] of f.skl || []) if (!ITEMS[i]) Z.push(`věc ${i} (${k})`);
      if (f.boj && !FOES[f.boj[0]]) Z.push(`soupeř ${f.boj[0]} (${k})`);
      if (f.uc && !(UCINKY as any)[f.uc[0]]) Z.push(`účinek ${f.uc[0]} (${k})`);
    },
    vol = (o: any, k: string) => {
      ik(o.ic, k);
      fx(o.ok, k);
      fx(o.no, k);
      if (o.p < 100 && !o.no) Z.push(`${o.cs}: může selhat a neví jak (${k})`);
      for (const [i] of o.da || []) if (!ITEMS[i]) Z.push(`cena ${i} (${k})`);
      for (const i of o.ma || []) if (!ITEMS[i]) Z.push(`potřeba ${i} (${k})`);
    };
  for (const q of VANICE)
    (ik(q.ic, q.id), q.o.forEach(o => vol(o, q.id)), q.o.some(o => !o.da && !o.ma && !o.lidi) || Z.push(`${q.id}: nemá volbu, která nic nechce`));
  for (const q of SLIDY) {
    if (q.cestou) (ik(q.cestou[0], q.id), fx(q.cestou[2], q.id));
    for (const k of q.kon) {
      ik(k.ic, q.id);
      if (k.k && !(PROPS as any)[k.k]) Z.push(`věc venku ${k.k} (${q.id})`);
      k.o.forEach(o => vol(o, q.id));
    }
  }
  PLACHY.forEach(q => (ik(q.ic, 'plachý'), q.o.forEach(o => vol(o, 'plachý'))));
  STINY.forEach(q => (ik(q.ic, q.id), q.foe && !FOES[q.foe[0]] && Z.push('soupeř ' + q.foe[0])));
  ok('ikony, věci, soupeři a účinky ve vánici i ve stopách existují', !Z.length, Z.join('; '));
}
// ——— otisky ———
{
  const L = Array.from({ length: 50 }, (_, i): [number, number] => (i < 25 ? [10 + i, 10] : [34, 10 + i - 25])),
    P = hladce(L),
    N: Record<string, number> = {};
  let mimo = 0;
  for (const k of new Set(SLIDY.map(q => q.krok).concat(STINY.map(q => q.krok)))) {
    otisky(k, P, (x, z) => {
      N[k] = (N[k] || 0) + 1;
      if (!L.some(q => Math.hypot(q[0] + 0.5 - x, q[1] + 0.5 - z) < 2.6)) mimo++;
    });
  }
  ok('každý druh stopy se otiskne a drží se cesty', !mimo && Object.values(N).every(n => n > 20 && n < 900), JSON.stringify(N));
}
// ——— kdy vánice chodí ———
for (const m of ['vorkuta', 'moskva', 'taskent']) {
  if (!MESTO[m]) continue;
  svet(m, 7);
  const O: [number, number][] = [];
  let kratko = 1e9;
  for (let d = 4; d < 28 * 6; d++) {
    S.t = 1440 * d + 420;
    if (S.van && S.t >= S.van.do) delete S.van;
    const byla = !!S.van;
    V.denVanice([]);
    if (S.van && !byla) {
      O.push([d, Math.round((S.van.do - S.van.od) / 60)]);
      kratko = Math.min(kratko, (S.van.od - S.t) / 60);
    }
  }
  const mezi = O.slice(1).map((q, i) => q[0] - O[i][0]);
  if (m === 'taskent') ok(`${m}: kde nemrzne, tam nepřijde`, !O.length, JSON.stringify(O));
  else
    ok(
      `${m}: přijde zhruba jednou za rok a ohlásí se den předem`,
      O.length >= 4 && O.length <= 9 && kratko >= 24 && mezi.every(q => q >= 21),
      JSON.stringify(O)
    );
}
// ——— co stojí ———
{
  svet('vorkuta', 7);
  for (let d = 4; !S.van && d < 60; d++) ((S.t = 1440 * d + 420), V.denVanice([]));
  const v = S.van!;
  ok('ve Vorkutě se první vánice dočkáš', !!v);
  const P = V.priprava();
  ok('přehled říká, kolik jídla a topiva to chce', P.length === 2 && P.every(q => q.treba > q.ma), JSON.stringify(P));
  const t0 = P.find(q => q.k === 'teplo')!.treba;
  v.ut = 1;
  const t1 = V.priprava().find(q => q.k === 'teplo')!.treba;
  ok('utěsněná okna ušetří aspoň pětinu topiva', t1 < t0 * 0.8, `${t0} → ${t1}`);
  ok('než přijde, cestovat se dá', !nejedeSe('vorkuta', 'moskva'));
  S.t = v.od + 60;
  ok(
    'když zuří, nejede nikam nic',
    !!nejedeSe('vorkuta', 'moskva') && !!nejedeSe('moskva', 'vorkuta') && !nejedeSe('moskva', 'taskent'),
    nejedeSe('vorkuta', 'moskva')
  );
  // den ve vánici spálí víc než obyčejný
  const spal = (van: boolean) => {
    svet('vorkuta', 7, 30);
    S.cities.vorkuta.lidi = 90;
    S.store.push({ i: 'uhli', n: 400 } as any, { i: 'tusonka', n: 400 } as any);
    if (van) S.van = { od: S.t - 2000, do: S.t + 2000, kr: 'sever', dal: 0, b: [] };
    const a = has(S.store, 'uhli'),
      N: string[] = [];
    denLidi(G, S.cities.vorkuta, N, () => {}, true);
    return a - has(S.store, 'uhli');
  };
  const bez = spal(false),
    se = spal(true);
  ok('den ve vánici stojí o polovinu uhlí víc', se > bez && se <= bez * 2, `${bez} → ${se}`);
  // kdo nemá nic, ten lidi hned neztratí, vánice si to jen zapamatuje
  svet('vorkuta', 7, 30);
  S.van = { od: S.t - 2000, do: S.t + 2000, kr: 'sever', dal: 0, b: [] };
  S.cities.vorkuta.lidi = 90;
  S.store = [];
  const l = 90;
  for (let i = 0; i < 3; i++) denLidi(G, S.cities.vorkuta, [], () => {}, true);
  const zlych = S.van!.kde?.vorkuta || 0;
  ok('hladoví ve vánici neodejdou, není kam', S.cities.vorkuta.lidi === l && zlych > 0, `${l} lidí, zlých dní ${zlych}`);
}
console.log(zle ? 'NEPROŠLO' : 'zima v pořádku');

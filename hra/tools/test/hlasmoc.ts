// Hlasy, které vedou k moci: ozvou se, dají se splnit a splněný slib se opravdu vyplatí. node tools/test/spust.mjs hlasmoc
import { velikost, zapomen } from '../../src/game/mesto';
import { S, setS, newSave, dayN, sviti } from '../../src/core/state';
import { nove } from '../../src/game/cestuj';
import { hl, pridejHlas, vecerHlasu, vel, denHlasu, prijelH, slovoH, dnyH } from '../../src/game/hlasy';
import { slib, splnenoMoc } from '../../src/game/hlas-moc';
import { cenaSefa, naProblem, rozsvit, sefDohoda, trafa, vyreseno } from '../../src/game/moc';
import { straze } from '../../src/game/obsazeni';
import { pamet } from '../../src/game/pani';
import { zDaru, radkyDaru } from '../../src/game/dary';
import { MOCNE, SLABINY, VIDI_SVETLO, VOLA_POTIZ } from '../../src/data/hlasy-moc';
import { PROBLEMY } from '../../src/data/problemy';
import { KRAJE_SVAZU as KRAJE } from '../../src/data/kraje';
import { MESTO } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { PROPS } from '../../src/world/props';
import { IC } from '../../src/ui/icons.gen';

let zle = 0;
const chyba = (t: string) => {
  zle++;
  if (zle < 40) console.log('✗', t);
};
const T = (co: string, ok: unknown) => void (ok || chyba(co));
const G: any = {
  ui: { hud() {}, toast() {}, banner() {}, goal() {} },
  xp() {},
  pass() {},
  isHome: () => false,
  save() {},
  checkGoals() {},
  pridejVec() {},
  outLamps() {},
  floor: null,
  yard: { kw: 0, kwNeed: 0 },
  city: { props: [], blds: [], lamps: [], trafo: [] },
  get c() {
    return S.cities[S.city];
  }
};
zapomen.nove = (id, seed, danger, m) =>
  ({
    ...{ id, seed, danger, biome: 'tajga', gen: 2, kraj: m.kraj, vel: velikost(m), base: { b: 0, sec: 0, floor: 0, flat: 1 }, own: [] },
    ...{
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
      met: {}
    }
  }) as any;
function svet(m: string, seed: number, den: number) {
  setS({ cities: {}, city: m, seed, zna: [], stats: {}, moc: undefined } as any);
  const c = nove(m);
  c.seed = seed;
  setS(
    newSave(
      { name: 'T', cls: 'hornik', zena: false, tvar: {}, rod: MESTO[m].kraj, str: [], a: { sil: 6, mrs: 6, vyd: 6, roz: 6, vyr: 6, ste: 6 } } as any,
      seed,
      m,
      c
    )
  );
  S.t = 1440 * (den - 1) + 19 * 60;
  S.lvl = 4 + den;
  S.stats.hlasu = 3;
  S.auta = den > 10 ? ([{ id: 'a', t: 'uaz', kde: m, st: 80, nak: [], up: [] }] as any) : [];
}
// ——— co je napsané ———
const slov = (t: string) => t.split(/\s+/).length;
for (const p of PROBLEMY) if (p.id !== 'odchod') T(`${p.id}: v rádiu nemá co říct`, VOLA_POTIZ[p.id]);
for (const [k, t] of Object.entries({ ...VOLA_POTIZ, ...Object.fromEntries(VIDI_SVETLO.map((t, i) => ['vidi' + i, t])) }))
  T(`${k}: ${slov(t)} slov je moc`, slov(t) <= 8);
for (const m of MOCNE) {
  for (const t of m.v) T(`${m.id}: „${t}“ je dlouhé`, slov(t) <= 8);
  T(`${m.id}: ikona ${m.ic}`, m.ic in IC);
  for (const k of [...m.kul, m.dar[0]].filter(Boolean)) T(`${m.id}: neznámá věc ${k}`, k in PROPS);
  for (const i of m.vez) T(`${m.id}: neznámá odměna ${i}`, i[0] === '@' ? i.slice(1).split(':')[0] in IC : i in ITEMS);
}
for (const s of SLABINY) T(`slabina ${s.id}: ikona`, s.ic in IC);
// ——— kdo se ozve ———
const druhy: Record<string, number> = {};
let vsech = 0,
  moc = 0;
for (const K of KRAJE)
  for (const den of [4, 12, 30])
    for (let seed = 1; seed <= 10; seed++) {
      svet(K.start, seed * 7919 + den, den);
      hl();
      S.hl!.dal = [0, 0, 0];
      vecerHlasu();
      const M = S.hl!.L.filter(h => vel(h.id)?.maly?.moc);
      vsech++;
      if (M.length) moc++;
      T(`${K.id} den ${den}: ${M.length} hlasy k moci najednou`, M.length < 2);
      for (const h of M) {
        const v = vel(h.id)!;
        druhy[v.maly!.moc!] = (druhy[v.maly!.moc!] || 0) + 1;
        T(`${h.id}: míří do Moskvy`, v.u !== 'moskva');
        T(`${h.id}: hráč na to nestačí`, slovoH(h) !== 'jestene');
        T(`${h.id}: ${dnyH(h).toFixed(1)} dne cesty`, dnyH(h) <= 4.6);
        T(`${h.id}: zmlkne dřív, než tam hráč dojede`, h.do - dayN() > dnyH(h));
        T(`${h.id}: nemá co říct (${v.cs})`, v.v && v.cs && v.t);
      }
    }
console.log(`k moci vede ${moc} z ${vsech} stupnic:`, JSON.stringify(druhy));
T(`k moci vede ${moc} z ${vsech} stupnic`, moc > vsech * 0.25 && moc < vsech * 0.75);
for (const k of ['potiz', 'svetlo', 'dum', 'pan']) T(`${k} se neozval ani jednou`, druhy[k]);
// první dny patří seznámení
svet('omsk' in MESTO ? 'omsk' : KRAJE[0].start, 5, 2);
hl();
S.hl!.dal = [0, 0, 0];
vecerHlasu();
T('druhý den už někdo volá kvůli moci', !S.hl!.L.some(h => vel(h.id)?.maly?.moc));

// ——— potíž ———
const z = KRAJE[0].start,
  jina = Object.values(MESTO).find(c => c.kraj === KRAJE[0].id && c.id !== z && c.pop <= 2)!.id,
  prijed = (m: string) => {
    if (!S.cities[m]) S.cities[m] = nove(m);
    S.city = m;
    prijelH();
  };
for (const p of PROBLEMY.filter(p => p.id !== 'odchod')) {
  svet(z, 11, 9);
  hl().L = [];
  const h = pridejHlas(0, `m:potiz:77:${jina}:${p.id}`)!;
  T(`${p.id}: jmenuje se jinak než potíž`, vel(h.id)!.cs === p.cs);
  T(`${p.id}: známá dřív, než hráč přijel`, !naProblem(jina));
  prijed(jina);
  const q = naProblem(jina);
  T(`${p.id}: po příjezdu o ní okno Moc neví`, q?.id === p.id);
  const tr = trafa(jina).ma;
  vyreseno(G, q!, 'obchod');
  T(`${p.id}: vyřešená potíž volá dál`, !S.hl!.L.length);
  T(`${p.id}: město se neodvděčilo světlem`, trafa(jina).ma === tr + 1);
  T(`${p.id}: doma stojí dárek, který nikdo neslíbil`, !S.hl!.dary.length);
}
// vyřešená na dálku: tam, kde hráč zrovna je, po ní nic nezůstane
svet(z, 11, 9);
hl().L = [];
pridejHlas(0, `m:potiz:77:${jina}:krysy`);
prijed(jina);
S.city = z;
vyreseno(G, naProblem(jina)!, 'obchod');
T('potíž vyřešená na dálku nechala stopu tam, kde hráč je', !S.hl!.po && !S.hl!.L.length);

// ——— světlo ———
svet(z, 12, 9);
hl().L = [];
prijed(jina);
const vs = vel(pridejHlas(0, `m:svetlo:5:${jina}:0`)!.id)!;
slib(G, vs, 'svetlo', { cs: 'Rozsvítit', ic: 'bulb' });
T(
  'slib není vidět',
  S.ukoly?.some(u => u.hl === vs.id)
);
denHlasu([]);
const prizne = { ...S.pov };
rozsvit(G, jina);
T('město nesvítí', sviti(jina));
T('komu světlo neudělalo radost', S.pov['f:verici'] > (prizne['f:verici'] || 0) && S.pov['f:koop'] > (prizne['f:koop'] || 0));
T(
  'za rozsvícené město někdo ubral přízeň',
  Object.keys(S.pov).every(k => !k.startsWith('f:') || S.pov[k] >= (prizne[k] || 0))
);
T('slib světla zůstal viset', !S.ukoly!.some(u => u.hl));
T(
  'za světlo doma nic nestojí',
  S.hl!.dary.some(d => d.id === vs.id)
);
S.hl!.dary[0].m = z;
T('lampa doma nic nedělá', zDaru('obrana') === 2 && radkyDaru(vs.id).length === 1);

// ——— zavření v budově ———
svet(z, 13, 9);
hl().L = [];
prijed(jina);
const vd = vel(pridejHlas(0, `m:dum:6:${jina}:0`)!.id)!;
slib(G, vd, 'dum', { cs: 'Dostat je ven', ic: 'door', key: '3/0/1/0' });
G.c.houses['3/0'] = { klid: 0, rules: [], left: 0, mine: true };
splnenoMoc(G, 'dum', '4/0');
T('slib splnila jiná budova', S.ukoly!.length === 1);
splnenoMoc(G, 'dum', '3/0');
T('budova nedává dvojnásob', G.c.houses['3/0'].lide === 1 && !S.ukoly!.length);

// ——— pán kraje ———
const k = KRAJE[0].id;
svet(z, 14, 9);
hl().L = [];
const c0 = cenaSefa(k),
  s0 = straze(k).length;
pamet(k).slab = 'upis';
T('dlužní úpis nic nezlevnil', cenaSefa(k) < c0 * 0.7);
pamet(k).slab = 'straze';
T('stráže zůstaly všechny', s0 < 2 || straze(k).length < s0);
const HL = Object.values(MESTO).find(c => c.kraj === k && c.id !== z)!.id;
slib(G, vel(`m:pan:7:${HL}:0`)!, 'pan', { cs: 'Zbavit', ic: 'crown' });
sefDohoda(G, k);
T('slib o pánovi zůstal viset', !S.ukoly!.length);
T(
  'po pánovi nezbylo křeslo',
  S.hl!.dary.some(d => d.id.startsWith('m:pan'))
);
if (zle) {
  console.error(`hlasy k moci: ${zle} chyb`);
  process.exit(1);
}
console.log('hlasy k moci v pořádku');

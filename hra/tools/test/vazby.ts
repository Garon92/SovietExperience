// Pravidla platí stejně, ať se změní cokoliv, co s nimi nesouvisí: pořadí věcí ve skladu, kde hráč zrovna je, čím jel,
// kolik je vedle jiné suroviny. Pokaždé stejná situace s jednou změněnou okolností.
import '../../src/game/obdobi';
import { Game } from '../../src/game/game';
import { POV } from '../../src/data/postava';
import { semeno } from '../../src/data/mista';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { ITEMS } from '../../src/data/items';
import { velikost, zapomen } from '../../src/game/mesto';
import { S, setS, newSave, cityS, mk, has, spend, temp, tempV, svoje } from '../../src/core/state';
import { useky, klicTrati } from '../../src/game/koleje';
import { planCesty } from '../../src/game/doprava';
import { cestuj } from '../../src/game/cestuj';
import { denDoma } from '../../src/game/domov';
import { vlakU } from '../../src/game/souprava';
import { postav, trafVeCtvrti } from '../../src/game/svet';
import { topiSe, oken } from '../../src/game/obyvatele';
import { mer, rozsv, postavVedeni, rozsvit, potreba } from '../../src/game/moc';
import { casti } from '../../src/data/mista';
import { makeEstate } from '../../src/world/estate';
import { Yard } from '../../src/game/yard';
import { denDvoru, zapisTok } from '../../src/game/dvory';
import { jasneHorsi } from '../../src/ui/porovnej';
let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 25 && console.log('CHYBA ' + t)));

const G: any = {
  domaci: () => [],
  get c() {
    return cityS();
  },
  power: () => 1,
  haldyU: () => [],
  occZaklad: Game.prototype.occZaklad,
  load() {
    this.city = postav(this.c, false);
  },
  yv: {},
  yard: { live: () => false, setZone() {}, naloz() {}, prebytek: 0, mereno: true, y: { m: [] } },
  ui: { toast() {} },
  vzkazy: [],
  catchUp: () => 0
};
for (const k of ['enterFloor', 'rebuild', 'xp', 'save', 'checkGoals', 'chceKourit']) G[k] = () => {};
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m) } as any);
function zacni() {
  setS(null as any);
  const seed = 123458,
    k = KRAJ.sever;
  semeno(seed);
  const c = Game.fresh(k.start, seed, 1, k.biome, { kraj: k.id, vel: velikost(MESTO[k.start]), prvni: true } as any);
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar: {}, rod: k.id, str: [], a: { ...POV.hornik.a } } as any, seed, k.start, c);
  S.uvod = undefined as any;
  S.hp = 100;
  S.inv = [];
  G.vzkazy = [];
  return c;
}

// ——— zámek: výbavu, kterou si hráč zamkl, nic nespotřebuje, a z ostatní padne ta nejhorší ———
zacni();
for (const i of Object.keys(ITEMS).filter(i => ITEMS[i].slot)) {
  const kusy = () => [
    { i, n: 1, q: 4, zam: 1 },
    { i, n: 1, q: 2 },
    { i, n: 1, q: 0 }
  ];
  for (const p of [
    [0, 1, 2],
    [2, 1, 0],
    [1, 0, 2],
    [2, 0, 1]
  ]) {
    const L: any[] = p.map(x => kusy()[x]);
    spend([L], i, 1);
    over(L.length === 2 && L.some(s => s.zam) && L.some(s => s.q === 2), `${i}: v pořadí ${p} padl jiný kus než nejhorší`);
  }
  const Z: any[] = [{ i, n: 1, q: 4, zam: 1 }];
  spend([Z], i, 1);
  over(Z.length === 1 && svoje(Z[0]), `${i}: zamčený kus se spotřeboval`);
}

// ——— počasí doma nezávisí na tom, kde je hráč ———
{
  const c = zacni();
  for (let d = 3; d < 28; d += 3)
    for (const h of [3, 14]) {
      S.t = d * 1440 + h * 60;
      S.city = c.id;
      const t = temp();
      for (const m of ['vorkuta', 'tula', 'tbilisi', 'jakutsk']) {
        S.cities[m] ||= { ...c, id: m, kraj: MESTO[m].kraj };
        S.city = m;
        over(tempV(c) === t && topiSe(c) === t < 5, `den ${d}: doma je ${tempV(c)}°, když je hráč v ${m}, jinak ${t}°`);
      }
      S.city = c.id;
    }
}

// ——— vlak: jízdné zaplatí i rychlá cesta, a parta jí i z toho, co veze vlak ———
const souprava = () => {
  zacni();
  S.trate = useky().map(([a, b]) => klicTrati(a, b));
  S.store = [mk('tusonka', 120), mk('ropa', 1000)];
  S.parta = ['Věra', 'Ivan'].map((name, i) => ({ id: 'c' + i, name, lvl: 5, ver: 50, mood: 1, rysy: [], dov: {}, job: 'hleda' })) as any;
  const a: any = { id: 'zk', t: 'vlak', kde: S.city, st: 100, up: [], vag: ['sluzba', 'spaci', 'jidelni'], nak: [] };
  S.auta = [a];
  return a;
};
{
  const a = souprava(),
    c = planCesty(G, 'leningrad', a),
    rub = S.rub;
  over(!c.ne && c.cest?.rub, `vlak s cestujícími má mít slíbené jízdné: ${c.ne}`);
  cestuj(G, c, () => {});
  over(S.rub - rub >= (c.cest?.rub || 0) && S.stats.cestujicich === c.cest?.n, `rychlá cesta: slib ${c.cest?.rub}, přišlo ${S.rub - rub}`);
  over(S.rub - rub < (c.cest?.rub || 0) * 2, 'jízdné přišlo dvakrát');
}
for (const [vlak, batoh] of [
  [20, 0],
  [0, 20],
  [1, 19]
]) {
  const a = souprava();
  S.inv = batoh ? [mk('tusonka', batoh)] : [];
  S.store = vlak ? [mk('tusonka', vlak)] : [];
  a.nak = S.store;
  G.c.sklad = [];
  S.vlak = { a: a.id } as any;
  vlakU(a, S.city);
  for (let i = 0; i < 3; i++) ((S.t += 1440), denDoma(G, [], () => {}));
  over(
    S.parta.every(q => q.ver >= 50),
    `ve vlaku ${vlak} porcí a v batohu ${batoh}: parta hladověla`
  );
  over(has(S.inv, 'tusonka') + has(S.store, 'tusonka') < 20, `ve vlaku ${vlak} a v batohu ${batoh}: nikdo nejedl`);
}

// ——— vlak vyjede i s jediným člověkem: málo rukou ho zpomalí, ale nikdy nezastaví ———
{
  const a = souprava(),
    plna = planCesty(G, 'leningrad', a);
  over(!plna.ne && !plna.ruce, `celá osádka: ${plna.ne}, chybí ${plna.ruce}`);
  S.parta = [];
  const c = planCesty(G, 'leningrad', a);
  over(!c.ne && c.ruce === 2 && c.den > plna.den * 1.3, `sám: ${c.ne}, chybí ${c.ruce}, ${c.den} dní proti ${plna.den}`);
}

// ——— žádost o okna počítá všechna, za kterými někdo bydlí ———
{
  const c = zacni();
  over(mer('okna') === oken(c), 'okna v jednom městě');
  S.cities.tula = { ...c, id: 'tula', kraj: 'stred' };
  over(mer('okna') === oken(c) + oken(S.cities.tula), 'okna ve dvou městech');
}

// ——— zaplacené vedení vede pořád odtamtud, i když se mezitím rozsvítí něco blíž ———
{
  const c: any = zacni();
  S.svit = {};
  S.store = [mk('cu', 1000), mk('drevo', 1000)];
  G.city = postav(c, false);
  const mesto = (m: string, kw: number) => {
    for (const id of casti(m)) S.cities[id] = { ...c, id, kraj: MESTO[m].kraj, kwp: id === m ? kw : 0, trafo: (1 << trafVeCtvrti(id)) - 1 };
  };
  mesto('tula', 240);
  S.svit.tula = 1;
  S.moc.sef.stred = 1;
  mesto('kursk', 0);
  over(postavVedeni(G, 'kursk'), 'vedení do Kurska se nepostavilo');
  const pred = rozsv(G, 'kursk');
  mesto('sumy', potreba('sumy'));
  rozsvit(G, 'sumy');
  const po = rozsv(G, 'kursk');
  over(pred.jde && po.jde && po.ved?.od === pred.ved?.od, `vedení z ${pred.ved?.od} se přepojilo na ${po.ved?.od}`);
}

// ——— dvůr bez hráče: co na chybějící vodě nezávisí, jede dál, a vlastní strop platí přesně ———
const E = makeEstate(777, { biome: 'sever', first: true, ruin: 0.29 } as any);
function dvur(stroje: [string, string][], sklad: [string, number][], lim?: Record<string, number>) {
  const c: any = { id: 'zitomir', kraj: MESTO.zitomir.kraj, seed: 777, danger: 1, biome: 'sever', base: E.home, seen: '', day: 1, raid: 0, lim };
  for (const q of ['own', 'crew', 'trail', 'tips', 'news']) c[q] = [];
  for (const q of ['houses', 'doors', 'boxes', 'dead', 'stations', 'puts', 'met']) c[q] = {};
  newSave(
    { name: 'Z', cls: 'hornik', zena: false, tvar: {}, rod: 'sever', str: [], a: { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 } } as any,
    777,
    c.id,
    c
  );
  S.vyz = ['pole', 'vrt', 'sklenik'];
  S.store = sklad.filter(q => q[1]).map(([i, k]) => mk(i, k));
  S.t = 16 * 1440 + 720;
  const Y = new Yard(c, E);
  stroje.forEach(([k, out], j) => {
    const x = 34,
      z = 27 + j * 7,
      m = Y.put(k as any, x, z, 0),
      r = Y.recs(m).findIndex(r => r.out === out);
    if (r < 0) throw Error(`${k} neumí ${out}`);
    Y.vyber(m, r);
    Y.put('sklad', x - 2, z - 1, 0);
    const V = Y.rec(m)!.in;
    V.forEach(([f], q) => Y.put('vydej', x + q + (V.length < 2 ? 1 : 0), z - 1, 0, { f } as any));
  });
  Y.index();
  for (let i = 0; i < 12; i++) Y.run(10, 1);
  const H: any = { c, yard: Y, city: E, isHome: () => true, yspeed: () => 1 };
  zapisTok(H);
  c.tok ||= {};
  c.sklad = S.store;
  S.store = [];
  S.city = 'tula';
  S.cities.tula = { ...c, id: 'tula', kraj: 'stred', yard: undefined, tok: undefined, sklad: [] };
  return { c, den: () => ((S.t += 1440), denDvoru({ ...H, c: S.cities.tula }, [], false)) };
}
{
  const vysl = [0, 2, 6, 20, 60].map(v => {
    const { c, den } = dvur(
      [
        ['pole', 'brambory'],
        ['vrt', 'sul']
      ],
      [['voda', v]]
    );
    den();
    den();
    return [v, has(c.sklad, 'brambory'), has(c.sklad, 'sul')];
  });
  const t = JSON.stringify(vysl);
  over(vysl[0][2] > 0, `samostatný vrt na sůl stojí: ${t}`);
  over(
    vysl.every(q => Math.abs(q[2] - vysl[0][2]) <= Math.max(3, vysl[0][2] * 0.1)),
    `sůl závisí na vodě pro pole: ${t}`
  );
  over(
    vysl.every((q, i) => !i || q[1] >= vysl[i - 1][1] - 3),
    `víc vody dalo míň brambor: ${t}`
  );
}
for (const l of [undefined, 10, 0]) {
  const { c, den } = dvur(
      [['pec', 'ocel']],
      [
        ['srot', 900],
        ['uhli', 900]
      ],
      l == null ? undefined : { ocel: l }
    ),
    m0 = c.yard.made.ocel || 0;
  den();
  den();
  const je = has(c.sklad, 'ocel'),
    made = (c.yard.made.ocel || 0) - m0;
  over(l == null ? je > 10 && made >= je - 2 : je <= l && (l ? je >= l - 1 : !je), `strop ${l}: ve skladu ${je}, vyrobeno ${made}`);
}

// ——— zbraň s o hodně silnější ranou není nikdy „jasně horší“ ———
zacni();
const zbrane = Object.keys(ITEMS).filter(i => ITEMS[i].dmg && ITEMS[i].slot),
  rana = (i: string) => (ITEMS[i].dmg![0] + ITEMS[i].dmg![1]) / 2;
for (const a of zbrane)
  for (const b of zbrane)
    if (a !== b && rana(a) > rana(b) * 1.2)
      over(!jasneHorsi({ i: a, n: 1 } as any, [{ i: b, n: 1 }] as any), `${a} má silnější ránu než ${b}, a přesto je „jasně horší“`);

if (zle) {
  console.log(`Chyb ${zle} z ${n}`);
  process.exit(1);
}
console.log(`pravidla drží, ať se vedle změní cokoliv: ${n} situací`);

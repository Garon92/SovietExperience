// Hraniční chvíle: sleva doplatí stavbu, po smrti se už neléčí, výbuch se vyhodnotí najednou a nabídka po rádiu platí do posledního kusu.
import '../../src/game/mesto';
import * as THREE from 'three';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Fight } from '../../src/game/combat';
import { SPD } from '../../src/game/units';
import { Yard } from '../../src/game/yard';
import { FOES } from '../../src/data/rules';
import { POV } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { ST5 } from '../../src/data/moc';
import { ITEMS } from '../../src/data/items';
import { JM } from '../../src/data/pojmenovane';
import { ZBOZI } from '../../src/data/zbozi';
import { RECEPTY } from '../../src/data/kraft';
import { semeno } from '../../src/data/mista';
import { rng } from '../../src/core/rng';
import { velikost } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { novyClovek } from '../../src/game/lide';
import { novyCrew } from '../../src/game/domov';
import { pustDruha, zivoty } from '../../src/game/parta';
import { porazka } from '../../src/game/porazka';
import { dejUc } from '../../src/game/ucinky';
import { hodiny } from '../../src/game/nebe';
import { cenaFaze, rozbehniStavby } from '../../src/game/moc';
import { stranou } from '../../src/game/prace';
import { necha } from '../../src/game/dvory';
import { zapomenCesty } from '../../src/game/kudytam';
import * as O from '../../src/game/obchod';
import { casOkno } from '../../src/ui/cas';
import { Tip } from '../../src/ui/tip';
import { audio } from '../../src/audio/audio';
import {
  S,
  setS,
  newSave,
  mk,
  kusy,
  add,
  has,
  volne,
  volneBonusy,
  pridejBonus,
  srovnej,
  maxHp,
  maxAp,
  dayN,
  it,
  type Mach,
  type St
} from '../../src/core/state';
let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 25 && console.log('CHYBA ' + t))),
  bez = () => {},
  blizko = (a: number, b: number, o = 0.02) => Math.abs(a - b) <= o;
audio.sfx = audio.scene = bez as any;
SPD.sim = true;
/** Město v paměti i s dvorem. Čas, spánek, zranění i prohra běží doopravdy. */
function nova(id = 'vorkuta', seed = 171995) {
  setS(null as any);
  semeno(seed);
  zapomenCesty();
  const c = Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), prvni: true } as any);
  newSave(
    {
      ...{ cls: 'hornik', name: 'Z', zena: false, tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' }, rod: 'sever', str: [] },
      a: { ...POV.hornik.a }
    } as any,
    seed,
    id,
    c
  );
  S.dom = id;
  S.t = 4 * 1440 + 600;
  delete (S as any).uvod;
  Object.assign(S, { inv: [], store: [], eq: {}, parta: [], stats: {}, zamky: [], umi: [], food: 100, water: 100, warm: 100, nrg: 100, rad: 0 });
  const city = postav(c, true);
  c.base = city.home!;
  c.topi = S.t + 9e4;
  const zpravy: string[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{ c, city, yard: null, units: [], street: [], druzi: [], vzkazy: [], morning: [], me: { x: 1, z: 1, play: bez, path: [] }, lvl: { y: 0 } },
      ...{ e: { shake: 0, scene: { add: bez, remove: bez } }, mode: 'volno', low: new Set(), cim: '', zabil: null },
      ...{ floor: { b: { id: 0 }, sec: 0, f: 0 }, house: () => ({ klid: 100 }), isHome: () => true, fireNear: () => false, rad: () => 0 },
      ...{ smenaUlice: bez, ranoTed: bez, moodNow: bez, warn: bez, hrozi: () => null, dim: async () => {}, vKostele: () => false, vzbudi: bez },
      ...{ look2: bez, save: bez, dress: bez, xp: bez, checkGoals: bez, fotoZnovu: bez, dluh: bez, newDay: bez, mojePatro: () => false },
      ui: { toast: (t: string) => zpravy.push(t), hud: bez, banner: bez, float: bez, close: bez, flash: bez, dead: () => zpravy.push('PROHRA') }
    };
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  return { G, c, zpravy };
}

// ——— 1. sleva doplatí fázi stavby a stavba se tím nikdy nezasekne ———
for (const s of Object.values(ST5))
  for (let f = 0; f < s.f.length; f++) {
    nova();
    const x: any = { id: s.id, m: 'vorkuta', f, dano: {} };
    S.moc.st = [x];
    S.moc.dary = ['k:kazach'];
    const po = cenaFaze(s, f);
    S.moc.dary = [];
    const pred = cenaFaze(s, f);
    x.dano = Object.fromEntries(po);
    if (pred.some(([i, k]) => (x.dano[i] || 0) < k)) over(!rozbehniStavby() && !x.do, `${s.id}/${f}: rozjela se bez materiálu`);
    S.moc.dary = ['k:kazach'];
    const kdy = dayN();
    x.do ||= undefined;
    if (!x.do) over(rozbehniStavby() === 1, `${s.id}/${f}: sleva ji nerozjela`);
    over(x.do > kdy && !Object.keys(x.dano).length, `${s.id}/${f}: nemá termín`);
    const t = x.do;
    S.t += 1440;
    over(!rozbehniStavby() && x.do === t, `${s.id}/${f}: termín se posunul`);
  }

// ——— 2. čas: spánek při únavě, konec po smrti, příčina prohry, filtr ———
for (const zdravi of [5, 40, 90]) {
  const V: number[] = [];
  for (const nrg of [0, 1]) {
    const { G } = nova();
    Object.assign(S, { hp: zdravi, nrg });
    await G.sleep(8);
    over(G.mode === 'volno' && S.hp > zdravi, `spánek při odpočinku ${nrg} a zdraví ${zdravi} ublížil`);
    V.push(S.hp);
  }
  over(blizko(V[0], V[1]), `odpočinek 0 a 1 se vyspí jinak: ${V}`);
}
for (const jak of ['spát', 'čekat'])
  for (const [co, cim] of [
    ['krev', 'rany'],
    ['zima', 'mraz'],
    ['hlad', 'hlad'],
    ['žízeň', 'hlad']
  ]) {
    const { G, zpravy } = nova();
    Object.assign(S, { hp: 6, warm: co === 'zima' ? 0 : 60, food: co === 'hlad' ? 0 : 90, water: co === 'žízeň' ? 0 : 90 });
    if (co === 'krev') dejUc('krvaci', 300);
    if (co === 'zima') G.warmFlow = () => -0.3;
    const t0 = S.t;
    // čekat se dá nejdéle do nuly: kdo už na ní je, ten se do čekání nedá a neumře jím
    if (jak === 'čekat' && co !== 'krev') {
      const [n, proc] = G.pockej(8);
      over(!n && !!proc && G.mode === 'volno' && S.hp === 6 && S.t === t0, `čekat, ${co} na nule: ${n} h, „${proc}“, zdraví ${S.hp}`);
      continue;
    }
    jak === 'spát' ? await G.sleep(8) : G.pockej(8);
    over(G.mode === 'konec' && S.hp === 0, `${jak}, ${co}: po smrti má ${S.hp} zdraví, ${G.mode}`);
    over(jak === 'spát' || S.t - t0 <= 180, `${jak}, ${co}: po smrti uběhlo ještě ${S.t - t0} minut`);
    const p = porazka(G);
    over(p.id === cim, `${co}: prohra říká ${p.id}`);
    over(!!S.tvar.omrzlina === (cim === 'mraz'), `${co}: omrzlina ${S.tvar.omrzlina}`);
    over(!zpravy.includes('Něco tě vzbudilo'), `${jak}, ${co}: mrtvého něco vzbudilo`);
  }
{
  const { G } = nova();
  // zranění odjinud, když je hráči zrovna zima: omrzlina to není
  Object.assign(S, { hp: 5, warm: 20 });
  G.hurt(9);
  over(porazka(G).id === 'rany' && !S.tvar.omrzlina, 'pád skončil omrzlinou');
}
for (const zbyva of [0, 30, 60, 90])
  for (const nahr of [0, 1, 3])
    for (const min of [30, 60, 200]) {
      const V = [1, 2, 10].map(d => {
        const { G } = nova();
        S.eq = { oblicej: { i: 'gp5', n: 1, q: 1, m: [] } };
        S.filt = zbyva;
        if (nahr) add(S.inv, mk('filtr', nahr));
        let k = 0;
        for (let i = 0; i < d; i++) k += (G.maska(min / d) * min) / d;
        over(S.filt! >= 0, `filtr ${zbyva}+${nahr}, ${min} min: zbývá ${S.filt}`);
        return [k, S.filt!, has(S.inv, 'filtr')];
      });
      for (const v of V.slice(1))
        over(
          v.every((x, i) => blizko(x, V[0][i], 0.01)),
          `filtr ${zbyva}+${nahr}, ${min} min vcelku ${V[0]}, po částech ${v}`
        );
      const cel = zbyva + nahr * 90 - min;
      over(blizko(V[0][1] + V[0][2] * 90, Math.max(0, cel)), `filtr ${zbyva}+${nahr}, ${min} min: zbylo ${V[0][1]} a ${V[0][2]} v batohu`);
    }

// ——— 3. boj: výbuch se vyhodnotí najednou, akce jen přibývají ———
const jednotka = (x: number, side: string): any => ({
  ...{
    x,
    z: 0,
    px: x,
    pz: 0,
    side,
    y: 0,
    k: 1,
    mor: 75,
    st: 'klid',
    hp: 1,
    max: FOES.krysa.hp,
    fx: {},
    id: side + x,
    play: bez,
    face: bez,
    anim: async () => {}
  },
  ...{ dispose: bez, a: { look: { kind: side === 'zly' ? 'krysa' : 'clovek' } } },
  dist(v: any) {
    return Math.hypot(this.x - v.x, this.z - v.z);
  }
});
function souboj(krys: number[], sPartakem = true) {
  const { G, zpravy } = nova(),
    cl = novyClovek('q', rng(552), 'sever'),
    q = novyCrew(((S.lide[cl.id] = cl), cl)),
    u = Object.assign(jednotka(3, 'druh'), { name: q.name, crew: q, hp: 1, max: zivoty(q) }),
    foes = krys.map(x => Object.assign(jednotka(x, 'zly'), { foe: FOES.krysa, D: 1, st: 'zly' })),
    scena = new THREE.Scene(),
    dr = sPartakem ? [u] : [];
  S.parta = sPartakem ? [q] : [];
  S.umi = ['lecVstan'] as any;
  Object.assign(G, {
    ...{ me: jednotka(0, 'ja'), units: [...foes, ...dr], street: [...foes, ...dr], druzi: dr, mode: 'boj', floor: null, view: { root: scena } },
    ...{ lvl: { los: () => true, doors: [], y: 0 }, music: bez, drop: bez, calm: bez, packSeen: bez, pustDruha: (v: any) => pustDruha(G, v) },
    save: () => zpravy.push(`ULOŽENO ${S.hp > 0 ? 'živý' : 'mrtvý'} ${G.F ? 'v boji' : ''}${S.parta.includes(q) && u.hp <= 0 ? 's padlým' : ''}`)
  });
  Object.assign(G.e, { scene: scena });
  Object.assign(G.ui, { combat: bez, float: (_: any, t: string) => zpravy.push(t) });
  const f: any = (G.F = Object.assign(Object.create(Fight.prototype), {
    ...{ G, tiles: new THREE.Group(), kruhy: new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1), calc: bez },
    ...{ ef: { zrusPlan: bez, konec: bez, vybuch: bez, ohen: bez }, my: true, ap: maxAp(), mates: dr, foes, down: [], round: 1 },
    ...{ zuri: new Set(), used: new Set(), busy: false, over: false, vybuch: false }
  }));
  f.fx = bez;
  return { G, f, u, q, zpravy };
}
for (const co of ['granat', 'molotov']) {
  const d = Object.values(ITEMS).find(x => x.hod === (co === 'granat' ? 'vybuch' : 'ohen'))!,
    silny = { ...d, dmg: [400, 400] } as any;
  {
    const { G, f, zpravy } = souboj([1], false);
    S.hp = 5;
    await f.dopad(silny, 0.5, 0, G.me);
    over(S.hp === 0 && G.mode === 'konec' && f.over, `${co}: hráč i poslední soupeř, boj neskončil prohrou`);
    over(!zpravy.includes('Vítězství') && !S.stats.vyhry && S.stats.smrti === 1, `${co}: mrtvý vyhrál`);
    over(!zpravy.some(t => t.startsWith('ULOŽENO živý')), `${co}: uložil se živý`);
  }
  {
    const { G, f, u, q, zpravy } = souboj([3.5]);
    S.hp = maxHp();
    await f.dopad(silny, 3.2, 0, G.me);
    over(u.hp <= 0 && f.over && S.stats.vyhry === 1, `${co}: výhra s padlým parťákem se nepočítá`);
    over(!f.down.length && !S.parta.includes(q), `${co}: padlý zůstal v partě`);
    over(zpravy.includes('ULOŽENO živý ') && !zpravy.some(t => /s padlým/.test(t)), `${co}: uložilo se dřív, než se o něj kdo postaral`);
  }
}
for (const [ap, ma] of [
  [13, 13],
  [9, 9],
  [1, 5],
  [0.4, 4.4]
]) {
  const { f, zpravy } = souboj([3, 5], false),
    m = maxAp();
  f.ap = ap;
  const p = f.pridejAp(4, m),
    ceka = Math.max(ap, Math.min(m, ma));
  over(blizko(f.ap, ceka, 0.06) && blizko(p, ceka - ap, 0.06), `z ${ap} akcí je ${f.ap}, čeká se ${ceka}`);
  over(p ? zpravy.includes(`+${String(p).replace('.', ',')} akce`) : !zpravy.some(t => /akce/.test(t)), `hlásí ${zpravy} místo +${p}`);
}
for (const [z, vBatohu] of [
  [0, 0],
  [0, 3],
  [1, 0],
  [-1, 0],
  [4, 2]
]) {
  const { G, f } = souboj([3], false);
  G.floor = {
    b: { id: 0 },
    sec: 0,
    f: 0,
    y: 0,
    lamps: [{ x: G.me.x + 0.5, y: 2.4, z: G.me.z + 0.5, int: 12, color: 0xffe0b0, dist: 8, flicker: 0, room: 0 }]
  };
  S.umi = ['strLampa'] as any;
  S.eq = { zbran: { ...mk('revolver'), z } };
  S.hold = 'zbran';
  if (vBatohu) add(S.inv, kusy(it(S.eq.zbran!).ammo!, vBatohu));
  f.zhasni = () => (f.dark = true);
  const ap = f.ap;
  await f.udelej('lampa');
  over(!!f.dark === z > 0, `Zhasni s ${z} náboji: ${f.dark ? 'zhaslo' : 'nezhaslo'}`);
  over(f.ap === (z > 0 ? ap - 3 : ap), `Zhasni s ${z} náboji stálo ${ap - f.ap} akcí`);
  over(
    f.nabito(S.eq.zbran!) === Math.max(0, z > 0 ? z - 1 : 0) && has(S.inv, it(S.eq.zbran!).ammo!) === vBatohu,
    `Zhasni s ${z} náboji: náboje nesedí`
  );
}
{
  const { G, f, u, q, zpravy } = souboj([9]);
  G.floor = { b: { id: 0 }, sec: 0, f: 0 };
  S.a.sil = 8;
  u.x = u.px = 1;
  f.mateZasah(u, 99);
  await f.udelej('odnes');
  over(q.zran === S.t + 1440, `Na záda: leží ${(q.zran! - S.t) / 1440} dne`);
  over(
    zpravy.some(t => /1 den/.test(t)),
    `Na záda hlásí ${zpravy.at(-1)}`
  );
}
{
  nova();
  const s = structuredClone(S);
  s.inv = [{ ...mk('revolver'), z: -2 }];
  over(srovnej(s)!.inv[0].z === 0, 'záporný zásobník přežil načtení');
}

// ——— 4. věci: pojmenované se nespotřebují ani nerozmnoží, náboje se vracejí, zdokonalení vždy něco přidá ———
for (const j of Object.values(JM)) {
  if (ITEMS[j.i].slot) continue;
  const { c, G } = nova(),
    Y: any = new Yard(c, G.city),
    m: Mach = { k: 'vydej', x: 0, z: 0, r: 0, hp: 9, p: 0, in: {}, out: 0, f: j.i } as any;
  S.store = [{ i: j.i, n: 1, jm: j.id }];
  over(!Y.zeSkladu(j.i, 1) && S.store.length === 1, `výdej vzal: ${j.i}`);
  add(S.store, kusy(j.i, 2));
  let dal = 0;
  for (let k = 0; k < 5; k++) dal += Y.zeSkladu(m.f!, 1) ? 1 : 0;
  over(dal * (ITEMS[j.i].cat === 'naboje' ? ITEMS[j.i].stack || 1 : 1) <= 2 && S.store.some(s => s.jm === j.id), `výdej ze dvou ${j.i} vydal ${dal}`);
}
for (const r of RECEPTY) {
  const zb = (r.need as [string, number][]).filter(([i]) => ITEMS[i].ammo);
  if (!zb.length) continue;
  for (const zamcena of [false, true]) {
    const { G } = nova();
    const [i, k] = zb[0],
      nab = ITEMS[i].ammo!;
    for (const [a, b] of r.need as [string, number][]) if (a !== i) add(S.store, kusy(a, b));
    for (let q = 0; q < k; q++) S.store.push({ i, n: 1, q: 0, z: 2 });
    // druhá, lepší zbraň s jiným počtem zůstane i se svými náboji
    S.store.push({ i, n: 1, q: 3, z: 1, ...(zamcena ? { zam: 1 } : {}) } as St);
    stranou(G.isHome() ? [S.store, S.inv] : [S.inv], r.need as [string, number][])!.spotrebuj();
    const L = S.store.filter(s => s.i === i);
    over(L.length === 1 && L[0].q === 3 && L[0].z === 1, `${r.id}: zmizela lepší zbraň`);
    over(has(S.inv.concat(S.store), nab) === 2 * k, `${r.id}: vrátilo se ${has(S.inv, nab)} nábojů`);
  }
}
for (const d of Object.values(ITEMS)) {
  if (!d.slot || d.hod || d.slot.startsWith('zbran')) continue;
  nova();
  for (let q = 0; q < 4; q++) {
    const s: St = { ...mk(d.id), q, m: [] };
    for (let k = 0; k < q; k++) pridejBonus(s);
    const pred = new Map(s.m),
      vol = volneBonusy(s).length;
    s.q = q + 1;
    pridejBonus(s);
    const soucet = (m: Iterable<readonly [any, number]>) => [...m].reduce((a, [, v]) => a + v, 0);
    over(
      vol ? s.m!.length === pred.size + 1 : s.m!.length === pred.size && soucet(s.m!) > soucet(pred),
      `${d.id}, jakost ${q + 1}: zdokonalení nepřidalo nic`
    );
    over(new Set(s.m!.map(e => e[0])).size === s.m!.length, `${d.id}: jeden bonus dvakrát`);
  }
}

// ——— 5. rádio a pult: nabídka je přesně to, co se stane ———
const sklad = (i: string) => S.store.reduce((a, s) => a + (s.i === i ? s.n : 0), 0);
for (const z of ZBOZI)
  for (const jak of ['volné', 'zámek', 'rezerva', 'rezerva a auto']) {
    const { G, c } = nova(),
      k = z.ks * 10;
    c.stations.vysilacka = 1;
    S.store = [kusy(z.i, k)];
    if (jak === 'zámek') S.zamky = [z.i];
    if (jak.startsWith('rezerva')) c.min = { [z.i]: k / (ITEMS[z.i].cat === 'naboje' ? ITEMS[z.i].stack || 1 : 1) } as any;
    if (jak === 'rezerva a auto') S.auta = [{ id: 'a1', t: 'gaz', kde: S.city, st: 80, nak: [kusy(z.i, k)], up: [] }] as any;
    if (jak.startsWith('rezerva') && necha(S.city, z.i) !== k) {
      over(false, 'zkouška neumí nastavit rezervu');
      break;
    }
    const smi = jak === 'volné' || jak === 'rezerva a auto',
      N = O.nabidkaRadia('inta', z.i, k, false);
    over(N.n === (smi ? k : 0), `${z.i}, ${jak}: po rádiu jde poslat ${N.n}`);
    const r = O.radiem(G, 'inta', z.i, k, false);
    over((r === 'ok') === smi, `${z.i}, ${jak}: prodej ${r}`);
    over(sklad(z.i) === (jak === 'volné' ? 0 : k), `${z.i}, ${jak}: doma zbylo ${sklad(z.i)}`);
    if (smi) over(S.dodavky!.length === 1 && S.dodavky![0].n === N.c, `${z.i}, ${jak}: slíbeno ${N.c}, přijde ${S.dodavky?.[0]?.n}`);
  }
for (const misto of ['vorkuta', 'kronstadt'])
  for (const z of ZBOZI)
    for (const penez of ['dost', 'málo', 'jen účet']) {
      const { G } = nova();
      S.city = misto in S.cities ? misto : ((S.cities[misto] = { ...G.c, id: misto, ucet: 0 }), misto);
      const je = O.naSklade(z.i, 'inta'),
        N0 = ((S.rub = 1e6), O.nabidkaRadia('inta', z.i, z.ks * 10, true));
      over(N0.n <= je && N0.n <= z.ks * 10, `${z.i}: nabízí ${N0.n}, mají ${je}`);
      S.rub = penez === 'dost' ? Math.ceil(N0.c) : penez === 'málo' ? Math.floor(N0.c) - 1 : 0;
      S.cities[S.city].ucet = penez === 'jen účet' ? 1e6 : 0;
      const pred = S.rub,
        ucet = S.cities[S.city].ucet,
        N = O.nabidkaRadia('inta', z.i, z.ks * 10, true),
        r = O.radiem(G, 'inta', z.i, z.ks * 10, true);
      over((r === 'ok') === !N.ne, `${misto}, ${z.i}, ${penez}: nabídka „${N.ne}“, výsledek ${r}`);
      over(!N.ne === (penez === 'dost' && N.n > 0), `${misto}, ${z.i}, ${penez}: ${N.ne}`);
      over(S.cities[S.city].ucet === ucet, `${misto}, ${z.i}: rádio sáhlo na místní účet`);
      if (r === 'ok')
        over(
          blizko(pred - S.rub, N.c, 0.06) && S.dodavky![0].n === N.n,
          `${misto}, ${z.i}: zaplaceno ${pred - S.rub} za ${S.dodavky![0].n}, nabídka ${N.c} za ${N.n}`
        );
    }
for (const [umi, dluzi, podil, jde] of [
  [true, false, 0.5, true],
  [true, false, 0.3, true],
  [true, false, 0.2, false],
  [true, true, 0.5, false],
  [false, false, 0.5, false],
  [false, false, 1, true],
  [true, false, 1, true]
] as const) {
  const { G } = nova(),
    kolik = Math.min(10, O.naSklade('ocel')),
    c = O.naCenu(O.cenaKoupe('ocel', kolik));
  if (umi) S.umi = ['obcSekera'] as any;
  if (dluzi) S.dluhy = [{ kdo: 'trh', kolik: 5, do: 99, mesto: S.city }] as any;
  S.rub = Math.ceil(c * podil);
  const Z = O.zaplatim(c),
    dluhu = (S.dluhy || []).length,
    k = O.koupit(G, 'ocel', kolik, 'sklad');
  over(Z.jde === jde && !!k === jde, `pult: ${podil} ceny, umí ${umi}, dluží ${dluzi}: nabídka ${Z.jde}, koupeno ${k}`);
  over(
    (S.dluhy || []).length - dluhu === (Z.dluh ? 1 : 0) && (!Z.dluh || S.dluhy!.at(-1)!.kolik === Z.dluh),
    `pult: slíbený dluh ${Z.dluh}, zapsaný ${S.dluhy?.at(-1)?.kolik}`
  );
}

// ——— 6. okna: čísla pro spánek a čekání, zítřejší svítání ———
function okno(G: any, h: number) {
  const ok = { innerHTML: '' },
    A: any = {};
  casOkno({ G, win: () => ({ querySelector: () => ok, addEventListener: (s: string, f: any) => (A[s] = f) }) } as any);
  A.click({ stopPropagation: bez, target: { closest: (s: string) => (s === '[data-n]' ? { dataset: { n: h } } : null) } });
  return [
    ...ok.innerHTML
      .split('class="casu">')[1]
      .split('class="casb"')[0]
      .matchAll(/<b>(\d+)<\/b>/g)
  ].map(x => +x[1]);
}
for (const venku of [false, true])
  for (const h of [1, 4]) {
    const { G } = nova();
    if (venku) {
      Object.assign(G, { floor: null, isHome: () => false });
      add(S.inv, mk('spacak'));
    }
    Object.assign(S, { warm: 80, nrg: 20, hp: maxHp() });
    const V = okno(G, h);
    await G.sleep(h);
    const P = [S.food, S.water, S.warm, S.nrg];
    over(
      V.length === 4 && V.every((v, i) => blizko(v, P[i], 3)),
      `okno Čas ${venku ? 'venku' : 'doma'}, ${h} h: slíbilo ${V}, po spánku ${P.map(Math.round)}`
    );
  }
// samo nabídne spánek přesně do plného odpočinku: ani o čtvrt hodiny víc
for (const venku of [false, true])
  for (const nrg of [5, 40, 88, 100]) {
    const { G } = nova();
    if (venku) Object.assign(G, { floor: null, isHome: () => false });
    Object.assign(S, { warm: 80, nrg, food: 90, water: 90, hp: maxHp() });
    const ok = { innerHTML: '' };
    casOkno({ G, win: () => ({ querySelector: () => ok, addEventListener: bez }) } as any);
    const h = +ok.innerHTML.match(/value="([\d.]+)"/)![1],
      slib = +ok.innerHTML
        .split('class="casu">')[1]
        .match(/<b>(\d+)<\/b>/g)![3]
        .slice(3, -4);
    if (nrg === 100) {
      over(h === 1, `odpočatý: okno Čas nabízí ${h} h`);
      continue;
    }
    over(slib === 100 || h === 16, `okno Čas samo nabízí ${h} h a odpočinek ${slib}`);
    const kus = (x: number) => okno(G, x)[3];
    over(h <= 0.5 || kus(h - 0.25) < 100, `okno Čas nabízí o čtvrt hodiny víc, než je potřeba (${h} h)`);
    await G.sleep(h);
    over(S.nrg > 97, `po nabídnutém spánku ${h} h je odpočinek ${Math.round(S.nrg)}`);
  }
for (const id of ['vorkuta', 'baku'])
  for (let d = 1; d <= 28; d++) {
    if (!MESTO[id]) continue;
    const { G } = nova(id);
    const tip = Object.assign(Object.create(Tip.prototype), { ui: { G } }),
      e = { matches: (q: string) => q.startsWith('.clk .w'), dataset: {} };
    S.t = 1440 * (d - 1) + 23.9 * 60;
    const dnes = hodiny(),
      vecer = tip.find(e)[1].r[0];
    S.t += 20;
    const rano = tip.find(e)[1].r[0];
    if (dnes.up == null || 23.9 < dnes.dark!) continue;
    if (hodiny().up == null) over(/^zítra/.test(vecer[0]), `${id}, den ${d}: večer tvrdí ${vecer}`);
    else over(vecer.join() === rano.join(), `${id}, den ${d}: večer svítá ${vecer[1]}, po půlnoci ${rano[1]}`);
  }
console.log(zle ? `hranice: ${zle} chyb z ${n}` : `hranice v pořádku: ${n} situací`);
if (zle) process.exit(1);

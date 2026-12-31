// Kdo vládne, kam se dá dojít a co zůstane na dvoře: pán se nesmí ztratit s vládou, sídlo musí mít schody, Moskvu rozsvítí jen věže,
// výprava najde domov a z potrubí, pásů ani vozíků nic nezmizí ani nepřibude.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import * as THREE from 'three';
import { bytDomovnika } from '../../src/game/domovnik';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { Dvur } from '../../src/game/dvur';
import { Fight } from '../../src/game/combat';
import { Stavby } from '../../src/ui/stavba';
import { mocOkno } from '../../src/ui/moc';
import { POV } from '../../src/data/postava';
import { CITIES, MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { HLAVNI } from '../../src/data/moc';
import { FOES } from '../../src/data/rules';
import { casti, semeno } from '../../src/data/mista';
import { rng } from '../../src/core/rng';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav, domov } from '../../src/game/svet';
import { nove } from '../../src/game/cestuj';
import { novyClovek } from '../../src/game/lide';
import { novyCrew } from '../../src/game/domov';
import { cilPatro, skupiny } from '../../src/game/obsazeni';
import { bytyPatra, jeByty, patro } from '../../src/world/domy';
import { denVyprav, srovnejVypravy, vypravy, vysli } from '../../src/game/vyprava';
import { nastup, vystup } from '../../src/game/jizda-vlaku';
import { denDvoru, zapisTok } from '../../src/game/dvory';
import { samo, prepniSam } from '../../src/game/samo';
import { zapomenCesty } from '../../src/game/kudytam';
import { hotovyUsek, klicTrati, trate, useky } from '../../src/game/koleje';
import * as tov from '../../src/game/tovarna';
import * as M from '../../src/game/moc';
import { SPD } from '../../src/game/units';
import { audio } from '../../src/audio/audio';
import { S, setS, newSave, zTextu, mk, kusy, has, it, maxAp, maxHp, pan, zamkni } from '../../src/core/state';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 25 && console.log('CHYBA ' + t))),
  bez = () => {};
audio.sfx = audio.scene = audio.slavnost = bez as any;
SPD.sim = true;
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 } as any);
/** Domov v paměti. Dvůr, sklady i vláda běží doopravdy, jen se nic nekreslí. */
function nova(id = 'vorkuta', seed = 171995) {
  setS(null as any);
  semeno(seed);
  zapomenCesty();
  const c = Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), prvni: true } as any),
    city = postav(c, true);
  c.base = city.home!;
  c.own = [[c.base.b, c.base.sec, c.base.floor, c.base.flat].join('/')];
  const tvar = { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' };
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar, rod: 'sever', str: [], a: { ...POV.hornik.a } } as any, seed, id, c);
  S.dom = id;
  S.t = 12 * 1440 + 720;
  delete (S as any).uvod;
  Object.assign(S, { inv: [], store: [], eq: {}, parta: [], zamky: [], umi: [] });
  const zpravy: string[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{ c, city, yard: new Yard(c, city), units: [], street: [], druzi: [], vzkazy: [], pastiM: [], floor: null, mode: 'volno' },
      ...{ me: { x: 1, z: 1, px: 1, pz: 1, path: [], play: bez }, lvl: { y: 0 }, yv: { aim: new Map() } },
      ...{ e: { shake: 0, scene: new THREE.Scene() }, isHome: () => S.city === domov(), house: () => ({ klid: 100 }), hrozi: () => null },
      ...{
        zmizi: bez,
        dropItems: bez,
        enterFloor: bez,
        rebuild: bez,
        xp: bez,
        pass: bez,
        hud: bez,
        look2: bez,
        dress: bez,
        checkGoals: bez,
        moodNow: bez,
        music: bez
      },
      ...{ solids: bez, naUlici: bez, packSeen: bez, calm: bez, drop: bez, fade: (f: () => void) => f(), night: () => 0 },
      ui: { toast: (t: string) => zpravy.push(t), float: (_: any, t: string) => zpravy.push(t) }
    };
  for (const k of ['hud', 'banner', 'close', 'odsun', 'news', 'vyklid', 'combat', 'flash']) V.ui[k] = bez;
  V.save = () => G.yard.naloz();
  V.load = () => {
    G.c = S.cities[S.city];
    G.city = postav(G.c);
    G.yard?.naloz();
    G.yard = new Yard(G.c, G.city);
  };
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  V.ui.G = G;
  return { G, c, zpravy };
}
/** Zavřít hru a znovu ji otevřít, i s tím, co se při načtení srovnává po starších verzích. */
const znovu = (G: any) => {
  G.yard.naloz();
  setS(zTextu(JSON.stringify(S))!);
  G.yard = undefined;
  G.load();
  M.srovnejPany(G);
  srovnejVypravy();
};
const KRAJE = Object.keys(HLAVNI),
  kusVeci = (i: string) => it(i).stack || 1;

// ——— 1. pán kraje: v boji odejde jen za to, co chce za penzi, a s ním i jeho vláda ———
function boj(G: any, L: [string, string, number][]) {
  const J = (x: number, side: string, o: any) => ({
    ...{ x, z: 0, px: x, pz: 0, side, y: 0, k: 1, mor: 75, st: 'zly', fx: {}, D: 1, uhnul: 0, ry: 0, head: { x, y: 2, z: 0 } },
    ...{ a: { look: { kind: 'clovek' } }, play: bez, face: bez, anim: bez, dispose: bez, say: bez, path: [] },
    dist(v: any) {
      return Math.max(Math.abs(this.x - v.x), Math.abs(this.z - v.z));
    },
    ...o
  });
  const foes = L.map(([id, foe, x]) => J(x, 'zly', { id, foe: FOES[foe], hp: FOES[foe].hp, max: FOES[foe].hp, a: { look: FOES[foe].look[0] } }));
  G.me = J(0, 'ja', { hp: 50, max: 50 });
  G.units = [...foes];
  G.street = G.units;
  G.lvl = { los: () => true, doors: [], in: () => false, y: 0 };
  G.view = { root: new THREE.Scene() };
  G.mode = 'boj';
  const f: any = Object.assign(Object.create(Fight.prototype), {
    ...{ G, tiles: new THREE.Group(), kruhy: new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 1) },
    ...{ ef: { zrusPlan: bez, konec: bez, vybuch: bez, vKouri: () => false }, my: true, ap: maxAp(), mates: [], foes, down: [], round: 2 },
    ...{ zuri: new Set(), used: new Set(), calc: bez, busy: false, over: false, radKolo: {}, reach: new Map(), part: 'telo' },
    ...{ sipky: 0, cd: 0, occ: () => false, end: bez, win: bez, konec: bez }
  });
  return (G.F = f);
}
for (const k of KRAJE) {
  // Moskva se řídí jinak, její pán je v podzemí a příplatek nebere
  if (k === 'moskva') continue;
  const { G } = nova(HLAVNI[k]),
    c = G.c;
  const [b, s] = c.sef.split('/').map(Number),
    klic = `${c.sef}/${cilPatro(G.city.blds[b], s)}/1:`;
  S.umi = ['obcUplatek', 'recDost'];
  S.rub = 40000;
  const f = boj(G, [
      [klic + 'd', 'sef_' + k, 2],
      [klic + 's0', 'lupic', 3]
    ]),
    v = f.umi().find((x: any) => x.id === 'uplatek'),
    chce = M.cenaSefa(k);
  // kdo není člověk, ten peníze nechce
  if (FOES['sef_' + k].look[0].kind !== 'clovek') {
    over(!v, `${k}: zvíře bere peníze`);
    continue;
  }
  over(v?.ok && v.n === chce + ' ₽', `${k}: v boji chce ${v?.n}, za penzi ${chce} ₽`);
  // křik: jeho lidé můžou odejít, on nikdy
  const R0 = Math.random;
  Math.random = () => 0;
  f.sanceDost = () => 100;
  await f.udelej('dost');
  over(!pan(k) && f.foes.some((u: any) => u.foe.id === 'sef_' + k), `${k}: pána zahnal křik`);
  Math.random = R0;
  delete f.sanceDost;
  f.used.clear();
  f.busy = f.over = false;
  f.my = true;
  f.ap = maxAp();
  if (!f.foes.some((u: any) => u.foe.id !== 'sef_' + k)) over(!f.umi().some((x: any) => x.id === 'dost'), `${k}: „Dost!" platí na samotného pána`);
  const pred = S.rub,
    pani = S.stats.pani || 0;
  f.cil = f.foes.find((u: any) => u.foe.id === 'sef_' + k);
  await f.udelej('uplatek');
  over(pan(k) && pred - S.rub === chce, `${k}: po úplatku vládne dál, zaplaceno ${pred - S.rub} z ${chce}`);
  over((S.stats.pani || 0) === pani + 1, `${k}: pán se počítá ${(S.stats.pani || 0) - pani}×`);
  over(!f.foes.length, `${k}: po odchodu pána zůstalo ${f.foes.length} lidí`);
  over(!M.rozsv(G, S.city).pan, `${k}: město se kvůli němu pořád nedá rozsvítit`);
  // a pozice ze starší verze, kde zmizel, ale vládl dál: srovná se jednou
  for (let i = 0; i < 2; i++) {
    if (!i) {
      delete S.moc!.sef[k];
      S.stats.pani = 0;
    }
    znovu(G);
    over(pan(k) && S.stats.pani === 1, `${k}, stará pozice, načtení ${i + 1}: vláda ${pan(k)}, pánů ${S.stats.pani}`);
  }
  // vchod je hráčův, ale pán tam nikdy nepadl: zůstává a dá se za ním dojít
  const q = nova(HLAVNI[k]).G;
  q.c.houses[q.c.sef] = { klid: 90, mine: true };
  znovu(q);
  const B = q.city.blds[b],
    F = cilPatro(B, s);
  over(!pan(k), `${k}: pán skončil jen proto, že je vchod hráčův`);
  over(skupiny(q.c, B, s, F)[0]?.kdo === 'sef_' + k, `${k}: ve vchodu hráče není za kým dojít`);
}

// ——— 2. ke každému, kdo má v domě vládnout, vedou schody ———
{
  const schody = (t: any) => !!t && t.rows.some((r: string) => [...r].some(x => t.map[x] === 'schody'));
  for (const k of KRAJE)
    for (const seed of [4242, 123457, 422, 424, 7, 171995]) {
      const { G, c } = nova(HLAVNI[k], seed);
      for (const b of G.city.blds)
        for (let s = 0; s < b.tpl.length; s++) {
          if (jeByty(b)) continue;
          const f = cilPatro(b, s);
          if (f < 0 || f === 99) continue;
          let jde = true;
          for (let i = 0; i <= f && f; i++) jde &&= schody(patro(b, s, i));
          over(jde, `${k}/${seed}: v domě ${b.kind} se do patra ${f} nedá dojít`);
          if (c.sef === `${b.id}/${s}`)
            over(
              [...Array((b.top?.[s] ?? b.floors) + 1).keys()].filter(i => skupiny(c, b, s, i).some(q => q.kdo === 'sef_' + k)).length === 1,
              `${k}/${seed}: pán není v jednom patře`
            );
        }
    }
}

// ——— 3. Moskva: proud odjinud nic nerozsvítí, jen věže ———
{
  const { G } = nova('tula');
  S.svit = { tula: 3 };
  S.cities.moskva = nove('moskva');
  S.cities[S.city].sklad = S.store;
  S.city = 'moskva';
  G.load();
  M.mocS().ved.moskva = 'tula';
  S.rub = 1e6;
  for (const maj of [0, 3, 7]) {
    S.mos = { ...(S.mos || {}), maj: Object.fromEntries([...Array(maj)].map((_, i) => ['x' + i, 5])) } as any;
    const r = M.rozsv(G, 'moskva');
    over(!r.jde && !r.ved && r.veze?.ma === maj && r.veze.chce === 7, `Moskva, věží ${maj}: jde ${r.jde}, vedení ${!!r.ved}, ukazuje ${r.veze?.ma}`);
    const e: any = { innerHTML: '', addEventListener: bez, querySelector: () => null, querySelectorAll: () => [] };
    mocOkno({ ...G.ui, G, win: () => ({ firstElementChild: e }) } as any);
    over(!e.innerHTML.includes('data-x="svit"') && (maj === 7 || e.innerHTML.includes(`Věže ${maj} ze 7`)), `okno Moc v Moskvě, věží ${maj}`);
  }
  over(!M.rozsv(G, 'tula').veze, 'věže se počítají i jinde než v Moskvě');
}

// ——— 4. výprava se vrátí domů, i když se domov mezitím přestěhoval ———
for (const prestehovat of [false, true])
  for (const nacist of [false, true]) {
    const { G } = nova('saratov');
    S.umi = ['velVyprava', 'velOddily'];
    S.store = [mk('chleb', 60)];
    const L = ['a', 'b'].map((id, i) => {
      const cl = novyClovek(id, rng(122 + i), 'povolzi');
      S.lide[cl.id] = cl;
      return novyCrew(cl);
    });
    G.c.crew.push(...L);
    over(!vysli(G, 'sber', [L[0]]) && !vysli(G, 'sber', [L[1]]), 'dvě výpravy ve stejnou minutu nešly vyslat');
    over(new Set(vypravy().map(v => v.id)).size === 2, 'dvě výpravy mají stejné jméno');
    const kam = 'penza';
    if (prestehovat) {
      const c = (S.cities[kam] ||= nove(kam));
      c.crew.push(...G.c.crew.splice(0));
      S.cities[S.city].sklad = S.store;
      S.store = c.sklad || [];
      c.sklad = undefined;
      S.city = S.dom = kam;
      G.load();
    }
    if (nacist) znovu(G);
    const pred = S.store.reduce((a, s) => a + s.n, 0);
    S.t += 9 * 1440;
    denVyprav(G, []);
    if (nacist) znovu(G);
    const kdo = Object.values(S.cities).flatMap(c => c.crew),
      jm = `výprava, stěhování ${prestehovat}, načtení ${nacist}`;
    over(kdo.length === 2 && kdo.every(q => !q.vyp), `${jm}: vrátili se ${kdo.filter(q => !q.vyp).length} ze 2`);
    over(!vypravy().length && S.store.reduce((a, s) => a + s.n, 0) > pred, `${jm}: kořist nedošla domů`);
    // kdo zůstal zapsaný na výpravě, která už není
    kdo[0].vyp = 'v123';
    kdo[1].vyp = 'pan';
    znovu(G);
    znovu(G);
    const po = Object.values(S.cities).flatMap(c => c.crew);
    over(!po[0].vyp && po[1].vyp === 'pan', `${jm}: ztracený parťák se nenašel (${po.map(q => q.vyp)})`);
  }

// ——— 5–8. dvůr: počítá se každý kus ———
function plocha(Y: any, w: number, h: number) {
  for (let z = 8; z < Y.E.h - h; z++)
    for (let x = 8; x < Y.E.w - w; x++) {
      let ok = !Y.why('vydej', x, z, 0);
      for (let i = 0; i < w && ok; i++) for (let j = 0; j < h && ok; j++) ok = !Y.why('pas', x + i, z + j, 0);
      if (ok) return [x, z];
    }
  throw Error('na dvoře není místo');
}
const bez2 = (Y: any, k: number) => {
  for (let j = 0; j < k; j++) Y.step(0.25);
};
{
  const { G } = nova();
  S.vyz = ['agregat'];
  S.store = [mk('ropa', 18)];
  let Y = G.yard;
  const [x, z] = plocha(Y, 11, 3),
    vse = () => {
      const a = Y.mach(x + 7, z);
      return (
        has(S.store, 'ropa') + (Y.mach(x, z)?.out || 0) + (a?.in.ropa || 0) + Y.trub.reduce((q: number, t: any) => q + (t.co === 'ropa' ? t.q : 0), 0)
      );
    };
  Y.put('vydej', x, z, 0, { f: 'ropa' });
  for (let j = 1; j <= 6; j++) Y.trubka(x + j, z);
  Y.put('agregat', x + 7, z, 0, {});
  bez2(Y, 100);
  const m = vse();
  over(
    Y.trub.some((t: any) => t.q > 0),
    'v potrubí nic neteče'
  );
  for (let i = 0; i < 3; i++) {
    znovu(G);
    Y = G.yard;
    over(vse() === m, `nafta po ${i + 1}. načtení: ${vse()} z ${m}`);
  }
  // cizí díl, přestavba, rozpojení, zase spojení
  Y.lay(x + 10, z + 2, 1);
  over(vse() === m, `nafta po položení pásu: ${vse()} z ${m}`);
  Y.trubkaPryc(x + 3, z);
  Y.index();
  over(vse() === m, `nafta po rozpojení: ${vse()} z ${m}`);
  Y.trubka(x + 3, z);
  Y.index();
  over(vse() === m, `nafta po spojení: ${vse()} z ${m}`);
}
{
  const { G } = nova(),
    Y = G.yard;
  Object.assign(G, { can: Dvur.prototype.can, pay: Dvur.prototype.pay, uklidCena: () => ({ ne: '' }) });
  const B: any = new Stavby({ G, toast: bez, float: bez, hud: bez } as any);
  Object.assign(B, { tool: 'pas', on: true, draw: bez, sfx: bez, hint: bez });
  S.store = [mk('motor', 6), mk('srot', 40)];
  const [x, z] = plocha(Y, 4, 4),
    V = Y.put('vydej', x, z, 0, { f: 'motor' }),
    vse = () => has(S.store, 'motor') + V.out + Y.y.b.reduce((a: number, b: any) => a + b.its.filter((i: any) => i[0] === 'motor').length, 0);
  for (const [a, b, d] of [
    [x + 1, z, 2],
    [x + 1, z + 1, 1],
    [x + 2, z + 1, 1]
  ])
    Y.lay(a, b, d);
  bez2(Y, 100);
  B.jakoKrok(() => {
    B.extend(x + 1, z + 2);
    B.extend(x + 1, z);
  });
  over(vse() === 6, `motory po křížení pásů: ${vse()} z 6`);
  B.zpet();
  over(vse() === 6, `motory po kroku zpět: ${vse()} z 6`);
}
{
  const { G } = nova(),
    Y = G.yard;
  S.store = [mk('ocel', 40), mk('trubka', 60), mk('soucastky', 40), mk('srot', 60), mk('prkna', 40)];
  S.vyz = ['vrt', 'cidla', 'prednost'];
  Object.assign(G, { can: Dvur.prototype.can, pay: Dvur.prototype.pay });
  const [x, z] = plocha(Y, 11, 3),
    m = Y.put('vrt', x, z, 0, {});
  Y.put('sklad', x + 2, z, 0, {});
  m.kdy = { p: [{ k: 'n', o: 1 }], a: 1 } as any;
  m.pt = 1;
  const s = tov.ulozSablonu(G, x, z, x + 3, z + 1)!;
  over(tov.postavSablonu(G, s, x + 5, z, true), 'šablona nejde postavit');
  const q = Y.mach(x + 5, z);
  over(q?.kdy?.p?.[0]?.k === 'n' && q.pt === 1, `stroj ze šablony ztratil nastavení: ${JSON.stringify([q?.kdy, q?.pt])}`);
}
// vlak, který nikam nejel: nastoupit a vystoupit nesmí nic přidat ani ubrat
for (const [jm, ulozit, dal] of [
  ['uloženo těsně před nástupem', true, 0],
  ['neuloženo', false, 0],
  ['uloženo a dovezeno', true, 20]
] as [string, boolean, number][]) {
  const { G } = nova(),
    Y = G.yard,
    a: any = { id: 'a', t: 'motorova', kde: S.city, st: 100, up: [], nak: [], vag: ['sluzba'], ukaz: 'motorovasluzba' };
  S.auta = [a];
  S.store = [mk('uhli', 4)];
  S.vyz = ['vozovna', 'vetrnik'];
  const [x, z] = plocha(Y, 11, 3);
  Y.put('vozovna', x, z, 0, {});
  Y.put('vetrnik', x + 3, z, 0, {});
  Y.put('pec', x + 8, z, 0, {});
  bez2(Y, 1);
  if (ulozit) G.save();
  bez2(Y, dal);
  for (let i = 0; i < 2; i++) {
    nastup(G, a);
    vystup(G);
    const veze = (G.yard.y.nv || []).reduce((q: number, w: any) => q + w[1], 0),
      ma = has(S.store, 'uhli') + veze + (G.yard.mach(x + 8, z)?.in.uhli || 0);
    over(ma === 4, `vlak, ${jm}, ${i + 1}. nástup: uhlí ${ma} ze 4`);
  }
}

// dvůr, u kterého hráč není: náboje se dopočítávají po krabičkách, takže na zásobě ve skladu výroba nezávisí
{
  const den: number[] = [];
  for (const ma of [5, 30, 50]) {
    const { G } = nova(),
      Y = G.yard,
      c = G.c;
    S.vyz = ['vozovna', 'vetrnik', 'municka'];
    S.store = [mk('ocel', 60), mk('uhli', 60), mk('naboje9', ma), mk('chleb', 9)];
    const [x, z] = plocha(Y, 14, 4);
    Y.put('vozovna', x, z, 0, {});
    for (let i = 0; i < 4; i++) Y.put('vetrnik', x + 3 + i, z + 3, 0, {});
    Y.put('sklad', x + 5, z, 0, {});
    Y.put('municka', x + 8, z, 0, { r: 0 });
    Y.env = { vitr: 1.5, T: -5, led: false, snih: false, obd: 0 };
    bez2(Y, 400);
    zapisTok(G);
    c.sklad = S.store;
    c.lim = { chleb: 5 };
    S.cities.kirov ||= nove('kirov');
    S.city = 'kirov';
    S.store = [];
    const pred = has(c.sklad, 'naboje9');
    denDvoru(G, []);
    den.push((has(c.sklad, 'naboje9') - pred) / kusVeci('naboje9'));
  }
  over(Math.min(...den) > 20 && Math.max(...den) - Math.min(...den) <= 2, `vzdálený dvůr udělá za den nábojů podle zásoby: ${den}`);
}

// ——— 9–11. plány: splnitelné, dokud svět něco nabízí, a termín se shoduje s nápisem ———
{
  const { G } = nova('saratov'),
    K = useky().map(([a, b]) => klicTrati(a, b));
  for (const k of K.slice(0, K.length - 6)) if (!trate().includes(k)) hotovyUsek(k);
  // plán z doby, kdy se ještě nabízel i tak
  M.zacniPlan(G, 'trat');
  for (const k of K) if (!trate().includes(k)) hotovyUsek(k);
  over(trate().length === new Set(trate()).size, 'úsek trati je opravený dvakrát');
  over(M.zkusPlan(G), 'plán trati se zasekl, i když je všechno opravené');
  M.zacniPlan(G, 'cesty');
  S.stats.mest = 1;
  M.mocS().p5!.z = 1;
  let z = 0;
  for (const c of CITIES)
    for (const k of casti(c.id)) if (!S.cities[k] && c.kraj !== 'moskva' && (z++, z > 3)) S.cities[k] = { crew: [], dead: {} } as any;
  for (const c of CITIES)
    for (const k of casti(c.id))
      if (!S.cities[k] && c.kraj !== 'moskva') {
        S.cities[k] = { crew: [], dead: {} } as any;
        S.stats.mest++;
      }
  over(M.postupPlanu()!.ma === M.postupPlanu()!.n, 'plán Dálek se zasekl, i když je svět projetý');
}
for (const d of [27, 28, 29]) {
  const { G } = nova('saratov');
  M.zacniPlan(G, 'trat');
  S.t += d * 1440;
  const e: any = { innerHTML: '', addEventListener: bez, querySelector: () => null, querySelectorAll: () => [] };
  mocOkno({ ...G.ui, G, win: () => ({ firstElementChild: e }) } as any, 'svaz' as any);
  const slib = e.innerHTML.includes('předčasně ještě');
  for (const [a, b] of useky()) if (!trate().includes(klicTrati(a, b))) hotovyUsek(klicTrati(a, b));
  over(M.zkusPlan(G)?.predem === slib && slib === d < 29, `den ${d}: okno slibuje předčas ${slib}`);
}

// ——— 13–14. výtah se koupí vchodu neopraví a dopis má vždycky adresu ———
{
  const { G, c } = nova('saratov'),
    k = Object.keys(c.houses)[0] || `${c.base.b}/${c.base.sec}`;
  c.board = [{ id: 'j', k: 'oprav', i: 'vytah', key: k, r: [], rub: 0, on: 1, do: 99, h: 1 }] as any;
  c.houses[k] = { klid: 90, mine: true } as any;
  G.srovnejUkoly?.();
  over(!c.board![0].h, 'výtah je opravený jen proto, že je dům hráčův');
  c.houses[k].vytah = 1 as any;
  G.srovnejUkoly?.();
  over(c.board![0].h, 'opravený výtah se nepočítá');
  // skoro všichni už jsou pryč: zbyl jediný cizí byt
  let zbyl = '';
  for (const b of G.city.blds)
    if (jeByty(b))
      for (let s = 0; s < b.tpl.length; s++)
        for (let f = 0; f < (b.top?.[s] ?? b.floors); f++)
          for (const q of bytyPatra(b, s, f)) {
            const u = [b.id, s, f, q].join('/');
            if (c.own.includes(u) || c.houses[`${b.id}/${s}`]?.mine || u === bytDomovnika(G, b.id, s)) continue;
            if (!zbyl) zbyl = u;
            else c.dead[u + ':0'] = 1;
          }
  for (let i = 0; i < 40; i++) over(G.volnyByt() === zbyl, 'dopis nenašel jediný obydlený byt');
}

// ——— 15–18. boj: zamčené se nezahodí, zahozeným se nedá házet, čísla sedí ———
for (const [co, zam] of [
  ['ocel', true],
  ['granat', false]
] as [string, boolean][]) {
  const { G } = nova(),
    f = boj(G, [['e:1', 'spr_gastronom', 4]]),
    s = kusy(co, 1);
  Object.assign(f.foes[0], { rad: 'poradek', zn: true });
  S.inv = [s];
  if (zam) zamkni(s);
  else f.hazi = s;
  const t = f.umi().find((q: any) => q.id === 'smeti');
  over(!!t && !!t.ok === !zam, `odhodit smetí, zamčené ${zam}: nabízí se ${t?.ok}`);
  if (t?.ok) await f.udelej('smeti');
  over(has(S.inv, co) === +zam && !f.hazi, `po odhození: ${co} ${has(S.inv, co)}, v ruce ${!!f.hazi}`);
  if (!zam) {
    f.hazi = s;
    const ap = f.ap,
      hp = f.foes[0].hp;
    await f.hod(4, 0);
    over(f.ap === ap && f.foes[0].hp === hp, 'hodil granátem, který už nemá');
  }
}
for (const rychle of [false, true]) {
  const { G, zpravy } = nova(),
    f = boj(G, [['e:1', 'krysa', 4]]),
    s = kusy('adrenalin', 1);
  if (rychle) ((S.umi = ['lecObvaz']), (S.dov.lec = 50));
  S.inv = [s];
  const pred = f.ap;
  await f.item(s);
  over(
    zpravy.some(t => t.startsWith(`+${f.ap - pred} akc`)),
    `adrenalin: přibylo ${f.ap - pred}, napsáno ${zpravy}`
  );
}
{
  const { G } = nova(),
    f = boj(G, [['e:1', 'krysa', 4]]);
  S.umi = ['strNabij'];
  S.dov.str = 50;
  S.inv = [kusy('naboje9', 8)];
  S.eq.zbran = { i: 'pistole', n: 1, z: 0 } as any;
  S.hold = 'zbran';
  S.hp = maxHp();
  let konec = 0,
    ran = 0;
  f.done = async () => (konec++, (f.my = false));
  f.fire = f.shoot = f.utok = async () => (ran++, (f.ap = 0));
  prepniSam(f, true);
  samo(f);
  for (let i = 0; f.krokuje && i < 60; i++) await new Promise(r => setTimeout(r, 10));
  over(S.eq.zbran!.z! > 0, 'automat nepřebil');
  over(!(konec && f.ap === maxAp()), 'automat přebil zdarma a zahodil celý tah');
}
console.log(zle ? `chyb: ${zle}` : `vláda a dvůr v pořádku: ${n} situací`);
process.exit(zle ? 1 : 0);

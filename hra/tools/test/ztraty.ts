// Nic se nesmí ztratit potichu: uložená hra v plném úložišti, svět při štafetě, náklad na trase a ve vlaku, náboje ze zásobníku, boty po porážce.
import '../../src/game/obdobi';
import { Game } from '../../src/game/game';
import { Fight } from '../../src/game/combat';
import { POV } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { FOES } from '../../src/data/rules';
import { KRAJ } from '../../src/data/kraje';
import { UPR } from '../../src/data/dilna';
import { PLANY, RECM } from '../../src/data/kraft';
import { JIDLA } from '../../src/data/kuchyne';
import { semeno, VLAK } from '../../src/data/mista';
import { velikost } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { Yard } from '../../src/game/yard';
import * as D from '../../src/game/dilna';
import * as TR from '../../src/game/trasy';
import { zapisCeny } from '../../src/game/obchod';
import { naloz } from '../../src/game/doprava';
import { sniSe } from '../../src/game/naklad';
import { predej } from '../../src/game/stafeta';
import { porazka } from '../../src/game/porazka';
import * as ST from '../../src/core/state';
import { S, setS, newSave, mk, kusy, add, has, it, dayN, hook, type St } from '../../src/core/state';
let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 25 && console.log('CHYBA ' + t)));
const bez = () => {};
const pas = (cls = 'hornik', str: string[] = [], rod = 'sever'): any => ({
  cls,
  name: 'Z',
  zena: false,
  tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' },
  rod,
  str,
  a: { ...POV[cls].a }
});
const mesto = (id: string, seed = 171995, prvni = true) =>
  Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), ...(prvni ? { prvni } : {}) } as any);
function nova(id = 'vorkuta', seed = 171995) {
  setS(null as any);
  semeno(seed);
  newSave(pas(), seed, id, mesto(id, seed));
  S.dom = id;
  S.t = 14 * 1440 + 720;
  return {
    c: S.cities[id],
    isHome: () => true,
    poSmrti: () => false,
    pass: bez,
    dress: bez,
    xp: bez,
    save: bez,
    ui: { toast: bez, hud: bez, banner: bez }
  } as any;
}

// ——— 1. úložiště ———
/** Úložiště prohlížeče v paměti: `strop` = kolik znaků unese, `ziva` = funguje databáze záloh. */
const LS = new Map<string, string>(),
  DB = new Map<string, string>(),
  U = { strop: 1e9, ziva: true };
(globalThis as any).localStorage = new Proxy(
  {
    getItem: (k: string) => LS.get(k) ?? null,
    removeItem: (k: string) => void LS.delete(k),
    setItem(k: string, v: string) {
      let q = v.length;
      for (const [a, b] of LS) if (a !== k) q += b.length;
      if (q > U.strop) throw Error('QuotaExceededError');
      LS.set(k, v);
    }
  },
  { ownKeys: () => [...LS.keys()], getOwnPropertyDescriptor: (_, k) => ({ value: LS.get(k as string), enumerable: true, configurable: true }) }
);
(globalThis as any).indexedDB = {
  open() {
    const q: any = {},
      pozd = (o: any, f: () => any) => setTimeout(() => (U.ziva ? ((o.result = f()), o.onsuccess?.()) : o.onerror?.()), 1);
    q.result = {
      transaction() {
        const t: any = {};
        t.objectStore = () => ({
          put: (v: string, k: string) => setTimeout(() => (U.ziva ? (DB.set(k, v), t.oncomplete?.()) : t.onerror?.()), 1),
          delete: (k: string) => setTimeout(() => (U.ziva ? (DB.delete(k), t.oncomplete?.()) : t.onerror?.()), 1),
          get: (k: string) => {
            const o: any = {};
            pozd(o, () => DB.get(k));
            return o;
          },
          getAllKeys: () => {
            const o: any = {};
            pozd(o, () => [...DB.keys()]);
            return o;
          }
        });
        return t;
      }
    };
    setTimeout(() => q.onsuccess?.(), 1);
    return q;
  }
};
const KLIC = 'sovietexperience.v4',
  /** Počká, až doběhne i celý řetěz odložených zápisů. Po krocích: na vytíženém stroji by samotné milisekundy nestačily. */
  chvili = async (ms = 12) => {
    for (let i = 0; i < 12; i++) await new Promise(r => setTimeout(r, Math.ceil(ms / 12) + 1));
  };
async function uloziste() {
  const hlaseno: boolean[] = [];
  hook.plno = nic => void hlaseno.push(nic);
  nova();
  S.t = 700;
  ST.save();
  await chvili();
  over(LS.has(KLIC) && DB.has('v4:ted') && !hlaseno.length, 'obyčejné uložení nejde do obou úložišť');
  const den1 = LS.get(KLIC)!;
  // plné úložiště: nová verze se nevejde, stará nesmí zůstat ležet jako poslední
  U.strop = den1.length;
  S.t += 4320;
  S.store.push(...Array.from({ length: 20 }, () => mk('nuz')));
  ST.save();
  over(dayN(ST.loadRaw()!.t) === 4, 'hned po nepovedeném zápisu se čte starý den ' + dayN(ST.loadRaw()!.t));
  await chvili();
  over(!LS.has(KLIC), 'v běžném úložišti zůstala stará kopie');
  over(dayN((await ST.loadIdb())!.t) === 4 && hlaseno.join() === 'false', 'záloha nemá poslední den nebo se to nenahlásilo: ' + hlaseno);
  // každé další uložení jde do zálohy hned, ne po dvaceti vteřinách
  S.t += 1440;
  ST.save();
  await chvili();
  over(dayN((await ST.loadIdb())!.t) === 5, 'druhé uložení v plném úložišti čeká');
  // stará kopie, kterou se nepodařilo smazat: rozhoduje pořadí zápisů
  const z = (await ST.loadIdb())!,
    st = ST.zTextu(den1)!;
  over(ST.novejsi(st, z) === z && ST.novejsi(z, st) === z && ST.novejsi(null, z) === z && ST.novejsi(st, null) === st, 'novejsi vybírá špatně');
  // hráč se schválně vrátil o pár dní: tahle volba platí, i když má menší číslo dne
  const zpet = structuredClone(st);
  zpet.last = ST.ted();
  ST.setRaw(zpet);
  await chvili();
  over(dayN((await ST.loadIdb())!.t) === 1 && dayN(ST.loadRaw()!.t) === 1, 'návrat o den přebije novější záloha');
  // nefunguje ani záloha: platí paměť, stará kopie se nemaže a hráč se to dozví
  U.strop = 1e9;
  ST.save();
  await chvili();
  over(LS.has(KLIC), 'uvolněné místo se nevyužije');
  U.strop = 10;
  U.ziva = false;
  hlaseno.length = 0;
  S.t += 1440;
  ST.save();
  await chvili();
  over(LS.has(KLIC) && hlaseno.join() === 'true' && dayN(ST.loadRaw()!.t) === dayN(), 'bez záloh se hra ztratí nebo se to nenahlásí');
  over(!(await ST.odloz({ ...structuredClone(S), seed: 5 } as any)), 'odložení nahlásilo úspěch, i když nebylo kam');
  U.ziva = true;
  U.strop = 1e9;
  // hodiny počítače skočily o den zpátky: pořadí zápisů zůstane
  const ted = Date.now,
    pred = S.last;
  Date.now = () => ted() - 864e5;
  ST.save();
  Date.now = ted;
  over(S.last > pred, 'po posunu hodin je novější zápis starší');
  await chvili();
  // odložený svět: starší kopie nepřepíše novější a v seznamu je každý jednou
  const a = structuredClone(S),
    b = structuredClone(S);
  a.t += 1440;
  a.last = ST.ted();
  await ST.odloz(a);
  await ST.odloz(b);
  LS.set('sovietexperience.v4svet' + S.seed, JSON.stringify(b));
  const L = await ST.odlozene();
  over(L.length === 1 && L[0].t === a.t, 'odložený svět přepsala starší kopie');
  LS.clear();
  DB.clear();
}

// ——— 2. štafeta ———
function stafety() {
  for (const cls of ['hornik', 'ridic', 'mechanik'])
    for (const str of [[], ['dluh'], ['cejch', 'dluh']])
      for (const bylo of ['nic', 'prazdne', 'plne'] as const) {
        nova();
        const old: any = S,
          kde = `štafeta ${cls} ${str} ${bylo}`;
        S.pov = { 'f:armada': 10, 'k:sever': 60 };
        S.vyz = ['x_neco'];
        if (bylo === 'nic') (delete old.auta, delete old.dluhy);
        else old.auta = [];
        if (bylo === 'prazdne') old.dluhy = [];
        if (bylo === 'plne') {
          old.auta = [{ id: 'q1', t: 'uaz', kde: 'vorkuta', st: 90, nak: [kusy('ryba', 3)], up: [] }];
          old.dluhy = [{ kdo: 'Petr', kolik: 50, do: 20, mesto: 'vorkuta' }];
        }
        old.kram = { m: 'vorkuta', p: [1, 1, 0], l: 2, jm: 'U Z', Z: [kusy('tusonka', 17)], prod: 'q', dn: [5, 1, 0, 0], D: [] };
        old.mapaD = { sever: 1, stred: 5 };
        old.krj = { ural: 4 };
        old.ukoly = [
          { id: 'h1', k: 'h_svetlo', hl: 'm:1', mesto: 'vorkuta', n: 1, h: 0 },
          { id: 'u1', k: 'vec', kdo: 'x', mesto: 'vorkuta', n: 1, h: 0 }
        ];
        old.inv = [kusy('ryba', 2), mk('nuz')];
        S.store = [kusy('ryba', 5)];
        const lide = S.cities.vorkuta.crew.length;
        S.parta.push({ id: 'p1', name: 'P', hp: 5 } as any);
        const N: any = predej(pas(cls, str), old),
          aut = bylo === 'plne' ? 1 : 0;
        over(N === S, kde + ': hraje se jiná hra, než jaká vznikla');
        over((N.auta || []).length === aut + (cls === 'ridic' ? 1 : 0), `${kde}: aut ${N.auta?.length}`);
        over(new Set((N.auta || []).map((a: any) => a.id)).size === (N.auta || []).length, kde + ': dvě auta se stejným číslem');
        over((N.dluhy || []).length === aut + (str.includes('dluh') ? 1 : 0), `${kde}: dluhů ${N.dluhy?.length}`);
        if (str.includes('dluh')) over(N.dluhy.at(-1).do === 6 + dayN() - 1, `${kde}: dluh má splatnost ${N.dluhy.at(-1).do}`);
        over(N.kram?.l === 2 && has(N.kram.Z, 'tusonka') === 17 && N.kram.prod === 'q', kde + ': krám zmizel');
        over(N.mapaD?.stred === 5 && N.krj?.ural === 4, kde + ': rozsvícený kraj zhasl');
        over(N.ukoly.length === 1 && N.ukoly[0].hl, kde + ': sliby hlasům');
        over(has(N.store, 'ryba') === 7 && has(N.store, 'nuz') === 1, kde + ': batoh nepřišel do skladu');
        over(N.cities.vorkuta.crew.length === lide + 2, kde + ': lidí doma ' + N.cities.vorkuta.crew.length);
        over(N.pov['k:sever'] === 60 && N.pov['f:armada'] === (str.includes('cejch') ? -15 : 10), `${kde}: pověst ${JSON.stringify(N.pov)}`);
        over(N.vyz.includes('x_neco') && N.vyz.includes('elektro') === (cls === 'mechanik'), kde + ': výzkum');
        // po uložení a načtení je všechno pořád jednou
        const z: any = ST.zTextu(JSON.stringify(N));
        over(has(z.kram.Z, 'tusonka') === 17 && (z.auta || []).length === (N.auta || []).length, kde + ': po načtení se krám nebo auta rozešly');
      }
  // z cizího města a z vlastního vlaku
  for (const vlak of [false, true]) {
    nova();
    const old: any = S;
    old.cities.inta = mesto('inta', 5, false);
    old.cities.inta.sklad = [kusy('uhli', 9)];
    old.cities.vorkuta.sklad = [kusy('ryba', 4)];
    old.cities.vorkuta.base = { b: 1, sec: 0, floor: 0, flat: 1 };
    old.city = 'inta';
    old.store = old.cities.inta.sklad;
    delete old.cities.inta.sklad;
    if (vlak) {
      const nak = [kusy('kanystr', 4)];
      old.auta = [{ id: 'v', t: 'parovoz', kde: 'inta', st: 100, up: [], nak, ves: { id: 'inta' + VLAK, houses: {}, crew: [] } }];
      old.cities.inta.sklad = old.store;
      old.vlak = { a: 'v' };
      old.city = 'inta' + VLAK;
      ST.zavesVlak(old);
    }
    old.inv = [];
    const N: any = predej(pas(), old),
      z: any = ST.zTextu(JSON.stringify(N));
    over(N.city === 'vorkuta' && has(N.store, 'ryba') === 4, `štafeta odjinud (vlak ${vlak}): stojí v ${N.city}`);
    over(has(z.cities.inta.sklad || [], 'uhli') === 9, `štafeta odjinud (vlak ${vlak}): sklad v Intě ${JSON.stringify(z.cities.inta.sklad)}`);
    over(!N.vlak && !Object.keys(z.cities).some(m => m.endsWith(VLAK)), 'štafeta z vlaku: vlak zůstal rozjetý');
    if (vlak) over(has(z.auta[0].nak, 'kanystr') === 4, 'štafeta z vlaku: náklad ' + JSON.stringify(z.auta[0].nak));
  }
}

// ——— 3. trasy: co se vyplatí jede přes trh, ať bylo předtím zvoleno cokoliv ———
function trasy() {
  const jed = (K: TR.Sklady, tam: string, zpet: string, natvrdo: boolean) => {
    const G = nova();
    S.rub = 10000;
    S.store = [kusy('ryba', 30)];
    G.c.min = { ryba: 30 };
    S.cities.kazan = { ...structuredClone(G.c), id: 'kazan', sklad: [kusy('ryba', 30)], yard: undefined } as any;
    const a: any = { id: 'a', t: 'uaz', kde: 'vorkuta', st: 100, up: [], nak: [] };
    S.auta = [a];
    zapisCeny('kazan');
    zapisCeny();
    const o = TR.odhad(G, a, 'vorkuta', 'kazan', tam, zpet, 3, K);
    if (TR.zalozTrasu(G, a, 'vorkuta', 'kazan', tam, zpet, 3, natvrdo ? {} : K) !== 'ok') throw Error('trasa nevznikla');
    // trasa z dřívější verze má volby uložené i u automatického zboží
    if (natvrdo) for (const [k, v] of Object.entries(K)) if (v) (S.trasy![0] as any)[k] = 1;
    for (let d = 0; d < 9; d++) {
      S.t += 1440;
      TR.denTras(G, []);
    }
    // přepadení a ceny jsou náhodné: porovnává se jen to, co musí být stejné vždycky
    return [
      has(S.store, 'ryba'),
      has(S.cities.kazan.sklad!, 'ryba'),
      S.cities.kazan.sklad!.length,
      S.store.length,
      (S.trasy![0].nak || []).every((q: any) => q[2] > 0)
    ].join();
  };
  for (const [tam, zpet] of [
    [TR.SAM, ''],
    ['', TR.SAM],
    [TR.SAM, TR.SAM]
  ]) {
    const ma = jed({}, tam, zpet, false);
    over(ma === '30,30,1,1,true', 'trasa bez voleb sáhla na sklad: ' + ma);
    for (const K of [{ sklad: true }, { zsk: true }, { tdo: true }, { zdo: true }, { sklad: true, zsk: true, tdo: true, zdo: true }])
      for (const stara of [false, true]) {
        const je = jed(K, tam, zpet, stara);
        over(je === ma, `trasa ${tam || '–'}/${zpet || '–'} ${Object.keys(K)} ${stara ? 'z dřívějška' : 'nová'}: ${je} místo ${ma}`);
      }
  }
}

// ——— 4. vlak a překladiště ———
function naklad() {
  const G = nova();
  let necha = 0;
  for (const r of JIDLA) {
    const u = [r.id, '75'],
      jine = r.id === 'gulas' ? 'ucha' : 'gulas',
      a: any = { id: 'v', t: 'parni', kde: 'vorkuta', st: 100, up: [], nak: [] };
    S.auta = [a];
    S.inv = [];
    S.store = [
      { i: 'esus', n: 4, u: [...u] },
      { i: 'esus', n: 2, u: [jine, '40'] }
    ] as St[];
    // co si ve vlaku nikdo sám nevezme, to zůstane doma, a naloží se jen to druhé
    const jde = sniSe(a, S.store[0]);
    if (!jde) necha++;
    naloz(a, [['esus', 5]]);
    const v = a.nak.find((s: St) => s.i === 'esus' && s.u?.[0] === r.id);
    over(jde ? v?.n === 4 && v.u[1] === '75' && it(v).food === 75 : !v, `vlak: ${r.id} přijel jako ${JSON.stringify(a.nak)}`);
    over(has(a.nak, 'esus') === (jde ? 5 : 2) && has(S.store, 'esus') === (jde ? 1 : 4), `vlak: ${r.id}, porce nesedí`);
  }
  over(necha > 0 && necha < JIDLA.length / 2, `vlak: doma zůstalo ${necha} jídel z ${JIDLA.length}`);
  // pojmenovaný kus se jako obyčejný náklad nepřeloží
  const a: any = { id: 'v', t: 'parni', kde: 'vorkuta', st: 100, up: [], nak: [] };
  S.auta = [a];
  S.store = [mk('nuz')];
  S.store[0].jm = 'atamanka';
  naloz(a, [['nuz', 1]]);
  over(S.store.length === 1 && !a.nak.length, 'vlak si vzal pojmenovaný kus');
  // rampa: kolik kusů přijede, tolik jich je, ať je krabička po kolika chce
  const city = postav(S.cities.vorkuta, true),
    Y = new Yard(G.c, city);
  S.vyz = ['k_dalny'];
  Y.put('prekladiste', 13, 13);
  for (const i of ['naboje762', 'naboje9', 'naboje12', 'uhli', 'ryba', 'hrebiky'].filter(i => ITEMS[i]))
    for (const ks of [1, 4, 5, 6, 7, 30, 60, 61, 299]) {
      S.store = [];
      const m = Y.y.m.find(q => q.k === 'prekladiste')!;
      m.pri = [];
      over(Y.privez(i, ks), 'rampa náklad nevzala');
      const ceka = m.pri!.reduce((q, x) => q + x[1], 0) * (ITEMS[i].stack || 1);
      over(ceka + has(S.store, i) === ks, `rampa: ${ks} × ${i} je ${ceka + has(S.store, i)}`);
    }
}

// ——— 5. zásobníky a bajonet ———
function zbrane() {
  const G = nova();
  for (const d of Object.values(ITEMS).filter(d => d.slot === 'zbran' && d.ammo && d.mag))
    for (const u of Object.values(UPR).filter(u => u.na.includes('strel' as any) && (!(u as any).jen || (u as any).jen.includes(d.id))))
      for (const kolik of [undefined, 0, 1, d.mag!, 999]) {
        S.inv = [];
        S.store = [];
        const s = mk(d.id);
        s.up = [u.id];
        S.eq = { zbran: s };
        if (kolik === undefined) delete s.z;
        else s.z = Math.min(kolik, it(s).mag!);
        const pred = s.z || 0;
        D.sundej(G, s, u.id);
        over(
          (s.z || 0) + has(S.inv, d.ammo!) === pred && (s.z || 0) <= it(s).mag!,
          `${d.id} bez ${u.id}: z ${pred} nábojů zbylo ${s.z || 0} + ${has(S.inv, d.ammo!)}`
        );
        // stejně tak úprava, která zásobník zmenší
        S.inv = [];
        s.z = d.mag;
        for (const [i, q] of u.need) add(S.store, kusy(i, q + 2));
        S.dov = Object.fromEntries(Object.keys(S.dov).map(k => [k, 100])) as any;
        S.plany = ['up:' + u.id];
        if (D.uprav(G, s, u.id)) over(s.z! + has(S.inv, d.ammo!) === d.mag, `${d.id} s ${u.id}: náboje zmizely`);
      }
}
async function bajonety() {
  for (const i of ['puska', 'sks', 'samopal', 'svd', 'ppsh'])
    for (const [z, rezerva, dal, chce] of [
      [0, 0, 1, 'bodne'],
      [0, 1, 1, 'bodne'],
      [0, 90, 1, 'bodne'],
      [5, 0, 1, 'strili'],
      [0, 0, 6, 'daleko'],
      [0, 9, 6, 'nabije']
    ] as [number, number, number, string][])
      for (const nuz of [true, false]) {
        const G = nova(),
          s = mk(i),
          kde = `${i} ${nuz ? 's bajonetem' : 'bez bajonetu'} ${z}/${rezerva} na ${dal}`;
        if (nuz) s.up = ['bajonet'];
        s.z = z;
        S.eq = { zbran: s };
        S.hold = 'zbran';
        S.inv = rezerva ? [kusy(it(s).ammo!, rezerva)] : [];
        let rana: any = null,
          hluk = 0,
          klid = 0;
        Object.assign(G, {
          me: { x: 0, z: 0, fx: {}, face: bez, head: null },
          lvl: { los: () => true, free: () => false, solid: [], in: () => false, doors: [] },
          night: () => 0,
          units: [],
          calm: (n: number) => (klid = n)
        });
        G.ui.float = bez;
        const u: any = { foe: FOES.maroder, fx: {}, x: dal, z: 0, D: 1, max: 50, hp: 50, dist: () => dal },
          F: any = Object.assign(Object.create(Fight.prototype), {
            G,
            my: true,
            busy: false,
            over: false,
            foes: [u],
            ap: 20,
            tiles: {},
            part: 'telo',
            used: new Set(),
            zasek: () => false,
            cover: () => false,
            zady: () => false,
            ef: { vKouri: () => false },
            blow: (_: any, __: any, d: any) => void (rana = d),
            kNemu: () => [null, 0],
            zasah: bez,
            harm: bez,
            after: bez,
            hluk: (n: number) => void (hluk = n)
          }),
          nab = () => (s.z || 0) + has(S.inv, it(s).ammo!),
          pred = nab(),
          rada = F.coKlik(u),
          san = F.chance(u);
        await F.attack(u);
        if (nuz && chce === 'bodne') {
          over(rana?.id === 'nuz' && rana.dmg[0] === 9 && rana.noise === 3, `${kde}: útočí ${rana?.id} ${rana?.dmg}`);
          over(!hluk && !klid && nab() === pred, `${kde}: hluk ${hluk}, klid ${klid}, nábojů ${nab()} z ${pred}`);
          over(rada === 'Klik: bodneš.' && san === 100, `${kde}: vysvětlivka „${rada}“, šance ${san}`);
        } else if (chce === 'strili') over(rana?.ammo && hluk >= 6 && rada === 'Klik: vystřelíš.', `${kde}: „${rada}“ a útočí ${rana?.id}`);
        // nabíjí se, jen když z toho bude rána: na dávku jeden náboj nestačí a místo přebíjení se udeří
        else if (chce === 'nabije' || (!nuz && rezerva >= (it(s).use || 1)))
          over(!rana && s.z! > 0 && nab() === pred && rada === 'Klik: nabiješ.', `${kde}: „${rada}“, v zásobníku ${s.z}`);
        else if (chce === 'daleko') over(!rana, `${kde}: útočí na dálku ${rana?.id}`);
        else over(rana?.id === 'pest' && !s.z && nab() === pred && rada === 'Klik: udeříš.', `${kde}: „${rada}“ a útočí ${rana?.id}`);
      }
}

// ——— 6. výrobní plány: co dílna slíbí, to se stane ———
function plany() {
  for (const cls of ['hornik', 'mechanik'])
    for (const p of PLANY) {
      const G = nova();
      S.cls = cls;
      S.plany = [];
      S.stats = {};
      const i = RECM[p].out,
        k = D.kPlanu(i),
        slib = D.kdePlan(i);
      if (!D.jdeRozebrat({ i, n: 1 })) {
        over(!k && /nejde/.test(slib), `plán ${p}: rozebrat nejde, ale dílna říká „${slib}“`);
        continue;
      }
      over(k?.[1] === (cls === 'mechanik' ? 1 : 3) && /ozebr|ozeber/.test(slib) && !/nejde/.test(slib), `plán ${p}: ${k} a „${slib}“`);
      for (let q = 0; q < k![1]; q++) {
        over(!S.plany.includes(p), `plán ${p} přišel moc brzy`);
        const s = mk(i);
        S.store = [s];
        D.rozeber(G, s);
      }
      over(S.plany.includes(p) && !D.kPlanu(i), `plán ${p}: po ${k![1]} rozebraných kusech ho hráč neumí`);
      over(new Set(S.plany).size === S.plany.length, `plán ${p} je v zápisníku dvakrát`);
    }
}

// ——— 7. porážka: co soupeř sebere, to někde leží ———
function boty() {
  for (const venku of [true, false]) {
    const G = nova();
    G.c.boxes = {};
    Object.assign(G, {
      floor: venku ? null : { lvl: { id: '3/1/0' }, b: { id: 3 }, sec: 1, f: 0, rooms: [{ flat: 1 }], map: [0] },
      lvl: { i: () => 0 },
      me: { x: 46, z: 20 },
      fotoZnovu: bez,
      bags: bez,
      tipSem: bez,
      drop: Game.prototype.drop,
      house: () => ({ klid: 10 })
    });
    for (const i of ['valenky', 'bagancata']) {
      S.eq.nohy = mk(i);
      S.hp = 0;
      G.zabil = { id: 'najemnice', k: 'najemnik', cs: 'X' };
      const p = porazka(G),
        lezi = Object.entries(G.c.boxes as Record<string, St[]>).flatMap(([k, L]) =>
          k.startsWith(venku ? 'pytel|ulice|' : 'pytel|3/1/0|') ? L : []
        );
      over(!S.eq.nohy && has(lezi, i) === 1, `porážka ${venku ? 'venku' : 'v domě'}: ${i} zmizely`);
      over(!venku || !/nahoře|schodech/.test(JSON.stringify(p)), 'porážka venku mluví o schodech');
      if (i === 'bagancata') over(lezi.length === 2, `porážka ${venku ? 'venku' : 'v domě'}: leží tu jen ${lezi.length} páry`);
    }
  }
}
stafety();
trasy();
naklad();
zbrane();
plany();
boty();
await bajonety();
await uloziste();
console.log(zle ? `✗ ${zle} z ${n} se neztratit nepovedlo` : `Nic se neztrácí: ${n} situací v pořádku`);
process.exit(zle ? 1 : 0);

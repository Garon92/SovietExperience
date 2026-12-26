// Hlasy: ozvou se vždycky tři různé, aspoň jeden jde zvládnout, a kdo za nimi chodí, ten projde celý Svaz. Z každého začátku jinudy. node tools/test/spust.mjs hlasy
import { velikost, zapomen } from '../../src/game/mesto';
import { S, setS, newSave, mk, dayN } from '../../src/core/state';
import { nove } from '../../src/game/cestuj';
import {
  vecerHlasu,
  hl,
  vel,
  dnyH,
  slovoH,
  sigH,
  uzavri,
  denHlasu,
  slova,
  presne,
  slys,
  cilH,
  kruh,
  rad,
  potkani,
  kmDen
} from '../../src/game/hlasy';
import { VSECHNY, VELKE } from '../../src/data/hlasy';
import { misto, kMestu } from '../../src/data/mista';
// nová hra začíná v některém ze čtrnácti krajů, v Moskvě ne
import { KRAJE_SVAZU as KRAJE } from '../../src/data/kraje';
import { CITIES, MESTO } from '../../src/data/cities';
import { project } from '../../src/map/worldmap';
import { kmM } from '../../src/game/doprava';
import { ITEMS } from '../../src/data/items';
const G: any = {
  ui: { hud() {}, toast() {}, banner() {} },
  xp() {},
  pass() {},
  isHome: () => false,
  save() {},
  floor: null,
  c: { crew: [], stations: {} }
};
/** Nové město bez domů a bez 3D: hlasům stačí vědět, kde hráč je. */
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
let zle = 0;
const chyba = (t: string) => {
  zle++;
  if (zle < 40) console.log('✗', t);
};
/** Jak je hráč vyzbrojený po tolika dnech; po padesáti má to nejlepší. */
const VYBAVA: [number, Record<string, string>, number][] = [
  [1, {}, 1],
  [4, { zbran: 'sekera', telo: 'vatnik' }, 4],
  [10, { zbran: 'pistole', telo: 'kozich', hlava: 'usanka' }, 8],
  [18, { zbran: 'ppsh', telo: 'kozich', vesta: 'vesta', hlava: 'helma' }, 13],
  [30, { zbran: 'samopal', telo: 'kozich', vesta: 'vesta', hlava: 'helma' }, 19],
  [48, { zbran: 'samopal', telo: 'plast', vesta: 'pancir', hlava: 'helma' }, 27]
];
function vyzbroj(den: number) {
  const [, E, l] = VYBAVA.filter(v => v[0] <= den).at(-1)!;
  S.lvl = l;
  for (const [k, i] of Object.entries(E)) {
    if (!ITEMS[i]) chyba('neznámá výbava ' + i);
    else (S.eq as any)[k] = mk(i, 1, 0, den > 45 ? 3 : den > 18 ? 2 : 1);
  }
  S.inv = S.inv.filter(x => !/^naboje/.test(x.i));
  for (const i of ['naboje9', 'naboje762', 'naboje12']) S.inv.push(mk(i, 60));
  for (const a of Object.keys(S.a)) (S.a as any)[a] = Math.min(10, 5 + Math.floor(den / 10));
}
function svet(m: string, seed: number, den = 1) {
  setS({ cities: {}, city: m, seed, zna: [], stats: {}, moc: undefined } as any);
  const p: any = {
    name: 'Test',
    cls: 'hornik',
    zena: false,
    tvar: {},
    rod: MESTO[m].kraj,
    str: [],
    a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 }
  };
  const c = nove(m);
  c.seed = seed;
  setS(newSave(p, seed, m, c));
  if (den > 1) S.t = 1440 * (den - 1) + 19 * 60;
  vyzbroj(den);
}
/** Město nejblíž středu kruhu, ve kterém ten, koho je slyšet slabě, asi je. */
function bliz(h: any): string {
  const k = kruh(h)!,
    [X, Y] = project(MESTO[k.m].lat, MESTO[k.m].lon);
  return CITIES.map(c => {
    const [x, y] = project(c.lat, c.lon);
    return [Math.hypot(x - X - k.dx, y - Y - k.dz), c.id] as const;
  }).sort((a, b) => a[0] - b[0])[0][1];
}
const jdi = (m: string) => {
  if (!S.cities[m]) S.cities[m] = nove(m);
  S.city = m;
};
// ——— co je na stupnici ———
const slozeni: Record<string, number> = {};
let tri = 0,
  vse = 0,
  nejblizsi: number[] = [];
for (const K of KRAJE)
  for (const den of [1, 5, 15, 40])
    for (let seed = 1; seed <= 12; seed++) {
      svet(K.start, seed * 7919 + den, den);
      if (den > 1) S.auta = den > 10 ? [{ id: 'a', t: 'uaz', kde: K.start, st: 80, nak: [], up: [] }] : [];
      hl();
      if (den === 1) {
        // začátek hry: první hlas hned, druhý za soumraku, třetí až další večer
        const a = vecerHlasu();
        if (a.length !== 1) chyba(`${K.id} den 1: hned po začátku ${a.length} hlasů`);
        else if (slovoH(a[0]) !== 'zvladnes') chyba(`${K.id} den 1: první hlas ${a[0].id} je ${slovoH(a[0])}`);
        S.t = 19 * 60;
        vecerHlasu();
        S.t = 1440 + 19 * 60;
        vecerHlasu();
      } else {
        S.hl!.mal = ['x'];
        S.stats.hlasu = den;
        for (let i = 0; i < 3; i++) S.hl!.dal[i] = 0;
        vecerHlasu();
      }
      const L = S.hl!.L;
      vse++;
      if (L.length === 3) tri++;
      else chyba(`${K.id} den ${den} semínko ${seed}: jen ${L.length} hlasy`);
      const D = L.map(h => vel(h.id)!.d);
      if (new Set(D.map(d => (d === 'past' ? 'nabidka' : d))).size < D.length) chyba(`${K.id} den ${den}: dva stejné druhy ${D}`);
      const W = L.map(slovoH);
      if (W.every(w => w === 'jestene')) chyba(`${K.id} den ${den} semínko ${seed}: na nic nestačí (${L.map(h => h.id)})`);
      if (!L.some(h => slovoH(h) !== 'jestene' && dnyH(h) < 2.2))
        chyba(`${K.id} den ${den} semínko ${seed}: nic blízkého (${L.map(h => h.id + ' ' + dnyH(h).toFixed(1))})`);
      nejblizsi.push(Math.min(...L.map(h => dnyH(h))));
      for (const h of L) {
        const v = vel(h.id)!;
        slozeni[v.d] = (slozeni[v.d] || 0) + 1;
        if (!misto(cilH(h))) chyba(h.id + ': neznámé místo ' + cilH(h));
        const s = sigH(h),
          t = slova(h.id, s);
        if (s > 0.6 && t !== v.v) chyba(`${h.id}: signál ${s.toFixed(2)}, a věta není celá`);
        if (s < 0.3 && t === v.v && v.v.split(' ').length > 3) chyba(`${h.id}: signál ${s.toFixed(2)}, a slyší všechno`);
        slys(G, h);
        if (!h.st) chyba(h.id + ': poslech se nezapsal');
        const k = kruh(h);
        if (presne(h) === !!k) chyba(h.id + ': kruh a přesné místo si odporují');
        if (k && Math.hypot(k.dx, k.dz) > k.r * 0.95) chyba(h.id + ': místo leží mimo kruh');
        if (v.trasa) {
          const z = potkani(v),
            j = rad(v, 14).find(q => q.m === z.m && q.do === z.do);
          if (!j || S.t + z.den * 1440 > z.do + 1) chyba(h.id + ': tam, kde se mají potkat, už nestojí');
        }
      }
    }
console.log(
  `${vse} večerů, tři hlasy ${tri}×, nejbližší za ${(nejblizsi.reduce((a, b) => a + b, 0) / nejblizsi.length).toFixed(2)} dne, druhy`,
  slozeni
);
// ——— poutník ———
/** Jde vždycky za tím, co ho nejvíc láká: na co stačí, co je nové a co není na konci světa. */
const cesty: string[] = [];
let nejmin = 99;
for (const K of KRAJE.filter(k => !process.env.JEN || k.start === process.env.JEN)) {
  const N: number[] = [];
  let ukazka = '';
  for (let seed = 1; seed <= 3; seed++) {
    svet(K.start, seed * 104729);
    const kraje: string[] = [K.id];
    let vyresil = 0;
    for (let krok = 0; krok < 160 && dayN() < 200; krok++) {
      const den = dayN();
      vyzbroj(den);
      if (den > 9) S.auta = [{ id: 'a', t: den > 25 ? 'uaz' : 'ziguli', kde: S.city, st: 80, nak: [], up: [] }];
      // poslouchá se po setmění; anténa doma roste s domovem
      S.t = Math.max(S.t, Math.floor(S.t / 1440) * 1440 + 20 * 60);
      if (den > 7) S.cities[K.start].stations.vysilacka = den > 40 ? 3 : den > 20 ? 2 : 1;
      vecerHlasu();
      for (const h of S.hl!.L) slys(G, h);
      const L = S.hl!.L.map(h => {
        // koho je slyšet slabě, za tím jde aspoň směrem, odkud volá
        const p = presne(h),
          m = p ? cilH(h) : bliz(h);
        return { h, p, m, w: slovoH(h), d: p ? dnyH(h) : kmM(S.city, m) / kmDen(), k: MESTO[kMestu(m)].kraj };
      }).filter(x => x.w !== 'jestene' && x.m !== S.city);
      if (!L.length) {
        S.t += 1440;
        denHlasu([]);
        continue;
      }
      const x = L.sort((a, b) => q(b) - q(a))[0],
        dny = Math.max(0.1, x.d);
      function q(x: (typeof L)[0]) {
        return ((x.w === 'zvladnes' ? 1 : 0.8) * (x.p ? 1 : 0.7) * (kraje.includes(x.k) ? 1 : 1.7) * (vel(x.h.id)!.maly ? 1 : 3)) / (1 + x.d);
      }
      for (let i = 0; i < Math.ceil(dny); i++) {
        S.t += Math.min(1440, dny * 1440 - i * 1440);
        denHlasu([]);
      }
      jdi(x.p ? cilH(x.h) : x.m);
      if (!kraje.includes(x.k)) kraje.push(x.k);
      if (!x.p) continue;
      uzavri(G, x.h.id, 1);
      delete S.hl!.po;
      vyresil++;
      S.t += 420;
      if (S.hl!.L.some(h => h.id === x.h.id)) chyba(x.h.id + ': vyřešený hlas zůstal na stupnici');
    }
    N.push(kraje.length);
    if (seed === 1) ukazka = kraje.join(' → ') + ` · ${vyresil} hlasů, den ${dayN()}`;
    cesty.push(kraje.slice(0, 7).join());
  }
  nejmin = Math.min(nejmin, ...N);
  console.log(K.start.padEnd(13), `krajů ${N.join(' ')} ze 14 |`, ukazka);
  // jedna cesta z tří se může vrátit dojít, co na východě zbylo; vada je, když se odtud nedá projít svět
  if (Math.min(...N) < 5 || N.slice().sort((a, b) => a - b)[1] < 10 || N.reduce((a, b) => a + b, 0) / N.length < 9.5)
    chyba(`${K.start}: poutník prošel jen ${N} krajů`);
}
if (new Set(cesty).size < cesty.length * 0.85) chyba(`cesty jsou si moc podobné: ${new Set(cesty).size} různých z ${cesty.length}`);
console.log(`různých pořadí krajů ${new Set(cesty).size} z ${cesty.length}, velkých hlasů ${VELKE.length}, všech ${VSECHNY.length}`);
if (zle) {
  console.log('potíží', zle);
  process.exit(1);
}
console.log('v pořádku');

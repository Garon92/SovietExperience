// POZOR, PROZRAZUJE: jména hlasů. Stupnice a mapa: každý hlas má na stupnici svoje místo, jehla na něj dosedne z obou stran a na mapě je vidět tam, odkud volá. node tools/test/spust.mjs radio
import { zapomen, velikost } from '../../src/game/mesto';
import { S, setS, newSave, dayN } from '../../src/core/state';
import { nove } from '../../src/game/cestuj';
import { hl, vel, kruh, pridejHlas, sigH, slova, slys, uzavri, vecerHlasu, denHlasu, cilH } from '../../src/game/hlasy';
import { VSECHNY } from '../../src/data/hlasy';
import { MALE } from '../../src/data/hlasy-male';
import { KRAJE } from '../../src/data/kraje';
import { CITIES, MESTO } from '../../src/data/cities';
import { kMestu, misto } from '../../src/data/mista';
import { STANICE, khz } from '../../src/data/radio';
import { CHYT, DOSED, signal, silaBodu, stupnice, uJehly, zmlkla } from '../../src/game/radio';
import { bod, hlasPod, hlasyNaMape, mistoH } from '../../src/map/kresba';

const G: any = {
  ui: { hud() {}, toast() {}, banner() {} },
  xp() {},
  pass() {},
  save() {},
  isHome: () => true,
  floor: null,
  c: { crew: [], stations: {}, puts: {}, own: [] }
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
let zle = 0;
const chyba = (t: string) => {
  if (++zle < 40) console.log('✗', t);
};
function svet(m: string, seed: number) {
  setS({ cities: {}, city: m, seed, zna: [], stats: {}, moc: undefined } as any);
  const p: any = {
      name: 'Test',
      cls: 'hornik',
      zena: false,
      tvar: {},
      rod: MESTO[m].kraj,
      str: [],
      a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 }
    },
    c = nove(m);
  c.seed = seed;
  setS(newSave(p, seed, m, c));
  hl();
}
// ——— pevná místa ———
const X0 = Object.values(STANICE)
  .map(s => s.x)
  .sort((a, b) => a - b);
X0.forEach((x, i) => {
  if (x < 2 || x > 98) chyba('místo mimo stupnici: ' + x);
  if (i && x - X0[i - 1] < 2 * CHYT) chyba(`na stupnici je těsno: ${X0[i - 1]} a ${x}`);
});
for (let x = 1; x <= 100; x++) if (!(khz(x) >= khz(x - 1)) || khz(x) > 1700) chyba('kHz neroste u ' + x);
/** Dá se jehla na tenhle bod postavit? Zkusí to zleva i zprava, přesně jak to dělá dosedání v přijímači. */
function doladi(id: string, x: number) {
  const L = stupnice();
  for (const d of [-1, 1]) {
    let k = -1;
    for (let q = 0.05; q < DOSED; q += 0.05) if (L.reduce((a, b) => (Math.abs(b.x - x - d * q) < Math.abs(a.x - x - d * q) ? b : a)).id === id) k = q;
    if (k < 0.45) return `dosedne jen na ${k.toFixed(2)} z ${d < 0 ? 'leva' : 'prava'}`;
  }
  const u = uJehly(x, L);
  return !u || u.b.id !== id ? 'u jehly je ' + u?.b.id : u.p < 0.99 ? 'jehla nestojí přesně' : '';
}
function stav(kde: string) {
  const L = hl().L,
    M = hlasyNaMape();
  for (const h of L) {
    const v = vel(h.id)!,
      r = doladi(h.id, h.x);
    if (r) chyba(`${kde} ${h.id} na ${h.x}: ${r}`);
    const s = silaBodu(G, { k: 'hlas', id: h.id, x: h.x });
    if (!(s > 0.03 && s <= 1)) chyba(`${kde} ${h.id}: síla ${s}`);
    if (!slova(h.id, sigH(h)).trim()) chyba(`${kde} ${h.id}: prázdná věta`);
    if (!h.st) continue;
    const m = M.find(q => q.id === h.id),
      p = mistoH(h.id);
    if (!m) chyba(`${kde} ${h.id}: slyšel ho, a na mapě není`);
    else {
      if (!m.p.every(Number.isFinite)) chyba(`${kde} ${h.id}: na mapě nikde`);
      // klik doprostřed značky ho musí najít
      const w: any = {
        s: 0.6,
        W: 1500,
        H: 860,
        cx: 750,
        cy: 430,
        x: m.p[0],
        y: m.p[1],
        X: (x: number) => (x - m.p[0]) * 0.6 + 750,
        Y: (y: number) => (y - m.p[1]) * 0.6 + 430
      };
      if (!hlasPod(M, w, 750, 430)) chyba(`${kde} ${h.id}: na mapě se na něj nedá kliknout`);
      if (!!kruh(h) === !!p) chyba(`${kde} ${h.id}: kruh ${!!kruh(h)}, místo ${p}`);
      if (p && !misto(p)) chyba(`${kde} ${h.id}: neznámé místo ${p}`);
      if (p && !v.trasa && Math.hypot(bod(p)[0] - m.p[0], bod(p)[1] - m.p[1]) > 1) chyba(`${kde} ${h.id}: značka stojí jinde než místo`);
    }
  }
  if (!stupnice().some(b => b.k === 'moskva')) chyba(kde + ': Moskva není na stupnici');
}
// ——— čtrnáct začátků, dvanáct dní, každý večer jiný ———
let vecery = 0,
  hlasu = 0;
for (const K of KRAJE.filter(k => STANICE[k.id]))
  for (let seed = 1; seed <= 6; seed++) {
    svet(K.start, seed * 7919);
    for (let den = 1; den <= 12; den++) {
      S.t = 1440 * (den - 1) + 19 * 60;
      if (den > 1) denHlasu([]);
      vecerHlasu();
      stav(`${K.id}/${seed} den ${dayN()}`);
      for (const h of hl().L) if (!h.st) slys(G, h);
      stav(`${K.id}/${seed} den ${dayN()} po poslechu`);
      vecery++;
      hlasu += hl().L.length;
      // každý třetí den za někým dojde
      if (den % 3 === 0 && hl().L[0]) {
        const m = cilH(hl().L[0]);
        if (!S.cities[m]) S.cities[m] = nove(m);
        S.city = m;
        uzavri(G, hl().L[0].id, 1);
        stav(`${K.id}/${seed} den ${dayN()} jinde`);
      }
    }
  }
// ——— každý hlas hry, sám i s dalšími dvěma, poprvé i zdaleka ———
let kazdy = 0;
const V = [...VSECHNY.map(v => v.id), ...MALE.map(m => `m:${m.id}:7:`)];
for (const [i, zac] of ['tula', 'jakutsk', 'taskent'].entries()) {
  if (!MESTO[zac]) chyba('neznámé město ' + zac);
  for (const [j, id0] of V.entries()) {
    svet(zac, 31 * (j + 1) + i);
    S.t = 1440 * 3 + 21 * 60;
    let id = id0;
    if (id0.startsWith('m:')) {
      const kraj = CITIES[(j * 17 + i * 5) % CITIES.length].id;
      id = `m:${id0.split(':')[1]}:${j * 13 + 5}:${kraj}:0`;
    }
    if (!vel(id)) {
      chyba('neznámý hlas ' + id);
      continue;
    }
    hl().L = [];
    for (const [sl, q] of [VSECHNY[(j * 7 + 3) % VSECHNY.length].id, VSECHNY[(j * 11 + 50) % VSECHNY.length].id, id].entries())
      if (!hl().L.some(h => h.id === q)) pridejHlas(sl as 0 | 1 | 2, q);
    const h = hl().L.find(q => q.id === id);
    if (!h) {
      chyba(id + ': na stupnici se nedostal');
      continue;
    }
    stav('hlas ' + id);
    slys(G, h);
    stav('hlas ' + id + ' po poslechu');
    kazdy++;
    const v = vel(id)!;
    if (v.d === 'ticho') {
      if (h.x !== STANICE[v.kraj].x) chyba(id + ': mlčí jinde, než hrávala stanice');
      if (!zmlkla(v.kraj) || signal(G, v.kraj).s > 0 || stupnice().some(b => b.id === v.kraj)) chyba(id + ': stanice hraje, i když mlčí');
      uzavri(G, id, 1);
      if (zmlkla(v.kraj) || !stupnice().some(b => b.id === v.kraj)) chyba(id + ': po opravě se stanice nevrátila');
    }
    if (!v.maly && kMestu(cilH(h)) && !MESTO[kMestu(cilH(h))]) chyba(id + ': bez města');
  }
}
console.log(`${vecery} večerů, ${hlasu} hlasů na stupnici, každý z ${V.length} hlasů ze tří míst (${kazdy})`);
console.log(zle ? `Chyb: ${zle}` : 'Stupnice i mapa v pořádku');
process.exitCode = zle ? 1 : 0;

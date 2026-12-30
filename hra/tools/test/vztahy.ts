// Vztahy v partě: každá scéna jde dohrát, nálada dvojic se nerozjede a za hru vzniknou přátelství, spory i páry.
import '../../src/game/mesto';
import { S, setS, newSave, type Crew } from '../../src/core/state';
import { rng, R } from '../../src/core/rng';
import { MESTO } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { IC } from '../../src/ui/icons.gen';
import { SCENY, STAV_V } from '../../src/data/vztahy';
import { novyClovek } from '../../src/game/lide';
import { novyCrew } from '../../src/game/domov';
import { text } from '../../src/game/rezie';
import * as VZ from '../../src/game/vztahy';
import { rozves } from '../../src/ui/vztahy';
let zle = 0;
const chyba = (t: string) => (zle++, console.log('CHYBA ' + t)),
  vypis = process.argv.includes('vypis');
const G: any = { ui: { hud() {}, toast() {} }, xp() {}, pass() {}, save() {}, domaci() {}, isHome: () => true, c: null, floor: null, druzi: [] };
let posledni: any = null;
G.spust = (v: any) => (posledni = v);
function svet(seed: number, n: number, doma: number) {
  setS({ cities: {}, city: 'vorkuta', seed, zna: [], stats: {}, moc: undefined } as any);
  const c: any = {
    ...{
      id: 'vorkuta',
      seed,
      danger: 2,
      biome: 'tajga',
      kraj: MESTO.vorkuta.kraj,
      base: { b: 0, sec: 0, floor: 0, flat: 0 },
      own: ['b0'],
      houses: {},
      doors: {}
    },
    ...{
      boxes: {},
      dead: {},
      seen: '',
      stations: { kamna: 1 },
      puts: {},
      crew: [],
      day: 20,
      trail: [],
      tips: [],
      news: [],
      raid: 0,
      met: {},
      lidi: 12
    }
  };
  setS(
    newSave(
      { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'jih', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } } as any,
      seed,
      'vorkuta',
      c
    )
  );
  S.dom = 'vorkuta';
  S.t = 1440 * 3 + 900;
  G.c = S.cities.vorkuta;
  const r = rng(seed * 7 + 1),
    kdo = (i: number): Crew => novyCrew(novyClovek(`t${seed}_${i}`, r, 'sever'));
  S.parta = Array.from({ length: n }, (_, i) => kdo(i));
  G.c.crew = Array.from({ length: doma }, (_, i) => kdo(100 + i));
}
for (const s of SCENY) {
  for (const o of s.o) {
    if (!(IC as any)[o.ic]) chyba(`${s.id}: ikona ${o.ic}`);
    for (const [i] of o.da || []) if (!ITEMS[i]) chyba(`${s.id}: věc ${i}`);
  }
  if (!(IC as any)[s.ic]) chyba(`${s.id}: ikona ${s.ic}`);
  if (!s.o.some(o => !o.da && !o.jid)) chyba(`${s.id}: všechny volby něco stojí`);
}
for (const k in STAV_V) if (!(IC as any)[(STAV_V as any)[k].ic]) chyba('ikona ' + k);
const bylo: Record<string, number> = {},
  konec: Record<string, number> = {};
let svateb = 0,
  deti = 0,
  odeslo = 0;
// vzácné scény přijdou jen některým dvojicím: když ve čtyřiceti domech nějaká chybí, hledá se dál
let domu = 0;
for (let seed = 1; seed <= 40 || (seed <= 160 && SCENY.some(s => !bylo[s.id] && s.id !== 'stesk')); seed++) {
  domu++;
  svet(seed, 4, 6);
  const N0 = VZ.vsichni().length;
  for (let d = 0; d < 60; d++) {
    S.t += 1440;
    VZ.denVztahu(G);
    if (R.ch(0.4)) VZ.poBojiV(S.parta, R.ch(0.2) ? S.parta.slice(0, 1) : []);
    const x = VZ.vyberScenu(G, 'svatba') || VZ.vyberScenu(G, 'dite') || (d % 2 ? VZ.vyberScenu(G) : null);
    for (const q of VZ.vsichni()) q.zran = undefined;
    if (!x) continue;
    bylo[x.s.id] = (bylo[x.s.id] || 0) + 1;
    posledni = null;
    VZ.pustScenu(G, x);
    const s = posledni?.s;
    if (!s) {
      chyba(x.s.id + ': nepustilo se');
      continue;
    }
    const t = text(s.t, posledni.k);
    if (/[{}]|undefined/.test(t)) chyba(`${x.s.id}: ${t}`);
    // jako ve hře: nejdřív se zapíše, že se to stalo, pak následky
    posledni.probehla?.();
    const o = R.pick(s.o as any[]),
      f = o.no && R.ch(0.4) ? o.no : o.ok,
      z = f.fce();
    const odp = text(f.t, posledni.k);
    if (/[{}]|undefined/.test(odp + (z || ''))) chyba(`${x.s.id}: ${odp} ${z}`);
    if (vypis && seed < 3) console.log(`${String(d).padStart(2)} ${x.s.id.padEnd(9)} ${t} → ${o.cs}: ${odp}${z ? ` (${z})` : ''}`);
    if (x.s.id === 'svatba') svateb++;
    if (x.s.id === 'dite') deti++;
  }
  odeslo += N0 - VZ.vsichni().length;
  const L = VZ.vsichni();
  for (const [a, b] of VZ.dvojice(L)) konec[VZ.stavV(a, b)] = (konec[VZ.stavV(a, b)] || 0) + 1;
  for (const q of L) if (!(q.mood >= -3 && q.mood <= 3) || !((q.ver ?? 50) >= 0 && (q.ver ?? 50) <= 100)) chyba('nálada ' + q.mood);
  // na nástěnce se nikdo nepřekrývá
  const P = rozves(L);
  for (let i = 0; i < P.length; i++)
    for (let j = 0; j < i; j++) if (Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y) < 60) chyba(`nástěnka ${seed}: fotky přes sebe`);
}
console.log('scény:', JSON.stringify(bylo));
console.log('po 60 dnech:', JSON.stringify(konec), `svateb ${svateb}, dětí ${deti}, odešlo ${odeslo} z ${domu * 10}`);
for (const s of SCENY) if (!bylo[s.id] && s.id !== 'stesk') chyba('nikdy nepřišlo: ' + s.id);
if (!konec.pratele || !konec.spor || !konec.manzele) chyba('chybí nějaký druh vztahu');
if (odeslo > 60) chyba('odchází moc lidí');
console.log(zle ? `chyb: ${zle}` : 'vztahy v pořádku');
process.exitCode = zle ? 1 : 0;

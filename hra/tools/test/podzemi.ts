// POZOR, PROZRAZUJE: Moskva pod zemí. Stojí v každé stanici všechno, co má, a dá se ke všemu dojít? Vedou tunely z konce na konec? A nejsou pětníky stroj na peníze?
//   node tools/test/spust.mjs podzemi
import '../../src/game/mesto';
import { S, kusy, setS, newSave } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { makeMesto } from '../../src/world/mesto2';
import { Floor } from '../../src/world/interior';
import { BEROU_M, NSTANIC, POVEST, STANICE_M, TUNELY, VZACNE_M, ZBOZI_M } from '../../src/data/moskva-metro';
import { fStanice, fTunelu, tvarTunelu, USTI, zabydliVolok, zarizeniStanice } from '../../src/world/moskva-metro';
import { trasaM, tunelZ } from '../../src/game/moskva-metro';
import { mos } from '../../src/game/moskva';
import { pultM } from '../../src/ui/moskva-plan';
import { cenaProdeje } from '../../src/game/obchod';

const chyby: string[] = [],
  chci = (ok: any, t: string) => void (ok || chyby.push(t));
const c0: any = {
  ...{
    id: 'moskva',
    seed: 77,
    danger: 5,
    biome: 'tajga',
    gen: 2,
    kraj: 'moskva',
    vel: 5,
    base: { b: 0, sec: 0, floor: 0, flat: 1 },
    own: [],
    houses: {}
  },
  ...{ doors: {}, boxes: {}, dead: {}, seen: '', stations: {}, puts: {}, crew: [], day: 1, trail: [], tips: [], news: [], raid: 0, met: {} }
};
setS({ cities: {}, city: 'moskva', seed: 77, zna: [], stats: {}, moc: undefined } as any);
setS(
  newSave(
    { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'stred', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } } as any,
    77,
    'moskva',
    c0
  )
);
/** Za kolik to nahoře v Moskvě vykoupí. */
const prodej = (i: string, n: number) => cenaProdeje(kusy(i, n), n, 'moskva');

// ——— vchod má každá čtvrť a všude vede do stejného podzemí ———
const E = [...Array(7).keys()].map(c => makeMesto(4711 + c, { kraj: 'moskva', vel: 5, tags: [], obd: 0, ruin: 0.3, cast: c } as any)),
  M = E.map((e, c) => {
    const b = e.blds.find(q => q.stanic != null)!;
    chci(b, `čtvrť ${c} nemá metro`);
    if (!b) return b;
    chci(STANICE_M[b.stanic!]?.c === c, `čtvrť ${c}: stanice ${b.stanic} pod ní není`);
    chci(b.pod?.length === NSTANIC + TUNELY.length, `čtvrť ${c}: podzemí má ${b.pod?.length} pater`);
    chci(
      e.entries.some(q => q.b === b.id),
      `čtvrť ${c}: metro nemá vchod`
    );
    return b;
  });

// ——— stanice ———
type P2 = [number, number];
let nemistu: string[] = [];
const puv = Floor.prototype.polozka;
Floor.prototype.polozka = function (this: any, ...a: any[]) {
  const r = (puv as any).apply(this, a);
  if (!r) nemistu.push(`${a[1]} [${a[2] - this.lvl.ox}, ${a[3] - this.lvl.oz}]`);
  return r;
} as any;
/** Kam všude se z políčka dojde. */
function dojde(F: Floor, od: P2): Set<string> {
  const V = new Set([od.join()]),
    f = [od];
  while (f.length) {
    const [x, z] = f.pop()!;
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const q: P2 = [x + a, z + b],
        k = q.join();
      if (V.has(k) || !F.lvl.free(...q)) continue;
      V.add(k);
      f.push(q);
    }
  }
  return V;
}
/** Nejbližší volné políčko: tam hráče hra po příchodu postaví. */
const nejbliz = (F: Floor, x: number, z: number): P2 => {
  let m: P2 = [-1, -1],
    n = 1e9;
  for (const q of F.rooms.filter(R => (R.type as string) !== 'skala').flatMap(R => R.cells)) {
    const d = Math.hypot(q[0] - x, q[1] - z);
    if (d < n && F.lvl.free(...q)) ((n = d), (m = q));
  }
  return m;
};
/** Stejný prstenec, jaký hledá značka ve hře. */
function kolem(F: Floor, x: number, z: number): P2[] {
  const o: P2[] = [];
  for (let d = 0; d < 4 && !o.length; d++)
    for (let a = -d; a <= d; a++)
      for (let b = -d; b <= d; b++) if (Math.max(Math.abs(a), Math.abs(b)) === d && F.lvl.free(x + a, z + b)) o.push([x + a, z + b]);
  return o;
}
let veci = 0;
for (const volok of [false, true])
  for (let s = 0; s < NSTANIC; s++) {
    if (volok && s !== 10) continue;
    const Z = STANICE_M[s];
    zabydliVolok(() => volok);
    nemistu = [];
    const F = new Floor(M[0], 0, fStanice(s), 99, { kraj: 'moskva' } as any),
      L = F.lvl,
      B = F.body!,
      od = nejbliz(F, L.ox + 2, L.oz + 9),
      V = dojde(F, od);
    veci += zarizeniStanice(s).v.length;
    for (const x of nemistu) chyby.push(`${Z.id}${volok ? ' (zabydlená)' : ''}: nevejde se ${x}`);
    const cile: [string, number[]][] = Object.entries(B).filter(([k]) => {
      if (/^x\d/.test(k)) return tunelZ(s, +k[1]) >= 0;
      if (k === 'kdo') return !!Z.kdo;
      if (k === 'prace') return !!Z.prace;
      return true;
    });
    for (const [k, p] of cile) {
      const R = kolem(F, Math.floor(p[0]), Math.floor(p[1]));
      if (!R.some(q => V.has(q.join()))) chyby.push(`${Z.id}: k „${k}“ se nedá dojít`);
    }
    // hráč, který vyjde z tunelu, nesmí zůstat zavřený
    USTI.forEach(([x, z], i) => {
      if (tunelZ(s, i) < 0) return;
      const q = nejbliz(F, L.ox + x, L.oz + z);
      chci(V.has(q.join()), `${Z.id}: od ústí ${i} se nedá jít dál`);
      chci(Math.hypot(q[0] - L.ox - x, q[1] - L.oz - z) < 3, `${Z.id}: ústí ${i} je zastavěné`);
    });
    const volno = F.rooms[0].cells.filter(q => L.free(...q)).length;
    chci(volno > 180, `${Z.id}: na nástupišti je jen ${volno} volných míst`);
    chci(V.size > volno * 0.93, `${Z.id}: dojde se jen na ${V.size} z ${volno} míst`);
  }
zabydliVolok(() => false);

// ——— tunely ———
TUNELY.forEach((T, t) => {
  const F = new Floor(M[0], 0, fTunelu(t), 99, { kraj: 'moskva' } as any),
    L = F.lvl,
    Q = tvarTunelu(t),
    a = nejbliz(F, L.ox + Q.start[0], L.oz + Q.start[1]),
    b = nejbliz(F, L.ox + Q.cil[0], L.oz + Q.cil[1]),
    V = dojde(F, a);
  // na Tichou se jde na kusy: každý hudební sál vede dál jen správnou chodbou
  if (T.k !== 'hudba') chci(V.has(b.join()), `tunel ${t} (${T.k}): z konce na konec se nedojde`);
  for (const v of Q.vyk) chci(V.has([L.ox + v.x, L.oz + v.z].join()), `tunel ${t} (${T.k}): do výklenku se nedá`);
  chci(Math.hypot(a[0] - L.ox - Q.start[0], a[1] - L.oz - Q.start[1]) < 2.5, `tunel ${t}: začátek leží ve skále`);
  chci(Math.hypot(b[0] - L.ox - Q.cil[0], b[1] - L.oz - Q.cil[1]) < 2.5, `tunel ${t}: konec leží ve skále`);
});
// odkudkoliv kamkoliv: když hráč projde všechno, vede cesta všude
const G = mos();
TUNELY.forEach((_, t) => (G.tun[t] = 1));
for (let a = 0; a < NSTANIC; a++) for (let b = 0; b < NSTANIC; b++) if (a !== b) chci(trasaM(a, b).length, `ze stanice ${a} se nedá do ${b}`);
G.tun = {};
// a než je projde, musí z každé jít aspoň jeden tunel, ve kterém ještě nebyl
for (let a = 0; a < NSTANIC; a++)
  chci(
    TUNELY.some(T => T.a === a || T.b === a),
    `stanice ${a} nemá tunel`
  );

// ——— pětníky ———
const jm = (i: string) => chci(ITEMS[i], `neznámá věc ${i}`);
for (const [i] of [...ZBOZI_M, ...VZACNE_M, ...BEROU_M]) jm(i);
for (let s = 0; s < NSTANIC; s++) for (const v of zarizeniStanice(s).v) chci(typeof v[0] === 'string', `stanice ${s}: věc bez jména`);
/** Co se dá za den dole vydělat a nahoře utržit: na začátku pomoc, později drobné. */
const mzda = STANICE_M.reduce((a, Z) => a + (Z.prace?.pet || 0), 0),
  berou = BEROU_M.reduce((a, [, c, max]) => a + c * max, 0);
let nej = 0,
  prum = 0;
const DNI = 200;
for (let d = 1; d <= DNI; d++) {
  // nejlepší nákup: nejdřív to, co se nahoře prodá nejvýhodněji
  // výdělek ze všech stanic a k tomu všechno, co dole berou z povrchu (nahoře se to musí koupit)
  let k = mzda + berou,
    r = -BEROU_M.reduce((a, [i, , max]) => a + ITEMS[i].val * max, 0);
  for (const q of pultM(d)
    .flatMap(q =>
      Array(q.max)
        .fill(0)
        .map(() => ({ c: q.c, r: prodej(q.i, q.n) }))
    )
    .sort((a, b) => b.r / b.c - a.r / a.c)) {
    if (q.c > k) continue;
    k -= q.c;
    r += q.r;
  }
  nej = Math.max(nej, r);
  prum += r / DNI;
}
chci(nej <= 900, `za jeden den dole se nahoře utrží až ${Math.round(nej)} ₽`);
chci(POVEST[0][0] === 0, 'pověst nezačíná od nuly');
void S;
console.log(
  `stanic ${NSTANIC}, tunelů ${TUNELY.length}, věcí ${veci}; mzda za všechny stanice ${mzda} pětníků a výkup ${berou}; nahoře z toho průměrně ${Math.round(prum)} ₽ denně, nejvýš ${Math.round(nej)} ₽`
);
if (chyby.length) {
  console.log(chyby.slice(0, 60).join('\n'));
  console.log('CHYB', chyby.length);
  process.exitCode = 1;
} else console.log('OK');

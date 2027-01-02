// Vozy se při přestavbě posunou po koleji. Kdo mezi nimi stál, ustoupí stranou, ať nezůstane zavřený pod vlakem.
import type { Level } from '../world/level';
import type { Game } from './game';
import type { Unit } from './units';
const kolik = (D: Uint8Array) => D.reduce((n, x) => n + x, 0);
/** Kam až od původního místa se hledá volno. */
const KAM = 26;
/**
 * Provede změnu na ulici a nikoho v ní nenechá. Koho změna zavřela, ten stojí potom na nejbližším místě,
 * kam se předtím dalo dojít a odkud se dá jít dál. Kdo má cestu volnou, zůstane, kde je. Vrátí, kdo uhnul.
 */
export function uhnout(G: Game, zmen: () => void): Unit[] {
  const L: Level = G.city.lvl,
    kdo = G.floor || !G.me ? [] : [...new Set([G.me, ...(G.units || [])])].filter(u => u.st !== 'mrtvy' && L.in(u.x, u.z) && !L.solid[L.i(u.x, u.z)]),
    pred = kdo.length ? L.solid.slice() : undefined,
    uhnuli: Unit[] = [];
  zmen();
  if (!pred) return uhnuli;
  const pribylo = (x: number, z: number) => L.in(x, z) && !!L.solid[L.i(x, z)] && !pred[L.i(x, z)],
    dosah = (x: number, z: number) => L.mine(() => L.dosah(x, z, true));
  for (const u of kdo) {
    let vadi = false;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) vadi ||= pribylo(u.x + a, u.z + b);
    if (!vadi) continue;
    // kam všude mohl, než se vozy pohnuly
    const ted = L.solid;
    L.solid = pred;
    const D0 = dosah(u.x, u.z);
    L.solid = ted;
    const svet = kolik(D0) / 2;
    if (kolik(dosah(u.x, u.z)) >= svet) continue;
    const plno = new Set(kdo.filter(q => q !== u).map(q => L.i(q.x, q.z))),
      zavrene = new Uint8Array(D0.length),
      M: [number, number, number][] = [];
    for (let z = u.z - KAM; z <= u.z + KAM; z++)
      for (let x = u.x - KAM; x <= u.x + KAM; x++) {
        if (!L.in(x, z) || !L.free(x, z)) continue;
        const i = L.i(x, z);
        if (D0[i] && !plno.has(i)) M.push([Math.hypot(x - u.x, z - u.z), x, z]);
      }
    M.sort((a, b) => a[0] - b[0]);
    for (const [, x, z] of M) {
      if (zavrene[L.i(x, z)]) continue;
      const D = dosah(x, z);
      if (kolik(D) < svet) {
        D.forEach((v, i) => v && (zavrene[i] = 1));
        continue;
      }
      u.at(x, z);
      uhnuli.push(u);
      break;
    }
  }
  return uhnuli;
}

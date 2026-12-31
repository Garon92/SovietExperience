// Co v tomhle kraji žádný stroj neudělá: na čem to vázne, odkud se to vozí a kolik toho denně přibude na zdejším trhu.
import { S, cityS, dayN } from '../core/state';
import { CITIES } from '../data/cities';
import { jeMale, odVlaku } from '../data/mista';
import { PORADI, STAVBY, type Rec, type Stavba } from '../data/vyroba';
import { ZBOZI, type Zbozi } from '../data/zbozi';
import { kmCesty } from './doprava';
import { ix, naSklade, svaz } from './obchod';
import { Svaz } from './svaz';

import { kdyRoste, umiStavet } from './yard';

/** Postupy, které tu tu věc dají. O krajových, které hráč nezná, se nemluví, leda se ptá `vse`: šlo by to tu, kdyby je znal? */
function postupy(i: string, kraj: string, vse = false): [Stavba, Rec][] {
  const o: [Stavba, Rec][] = [];
  for (const k of PORADI) {
    const B = STAVBY[k]!;
    if ((!vse && B.v?.startsWith('k_') && !umiStavet(k)) || (k === 'pole' && !kdyRoste(kraj).length)) continue;
    for (const r of B.recs || [])
      if ((r.out === i || r.b?.[0] === i) && (!r.kr || r.kr.includes(kraj)) && (vse || !r.v?.startsWith('k_') || S.vyz.includes(r.v))) o.push([k, r]);
  }
  return o;
}
let klic = '',
  uz = new Map<string, boolean>();
/** Vznikne to tady od začátku do konce? Stroj na to nestačí, musí tu být i suroviny pro něj. */
export function vznikaTady(i: string, kraj = cityS()?.kraj || '', cesta: string[] = [], vse = false): boolean {
  const k = [S.seed, kraj, S.vyz.join()].join('|');
  if (k !== klic) ((klic = k), (uz = new Map()));
  const q = i + (vse ? '!' : ''),
    vim = uz.get(q);
  if (vim !== undefined) return vim;
  if (cesta.includes(i)) return false;
  const o = postupy(i, kraj, vse).some(([, r]) => r.h || r.in.every(([x]) => vznikaTady(x, kraj, [...cesta, i], vse)));
  // uprostřed kruhu (šrot z oceli, ocel ze šrotu) ještě nic jistého není
  if (o || !cesta.length) uz.set(q, o);
  return o;
}
/** Kraj na to má, jen to hráč ještě neumí: do té doby se to vozí. */
export const zatimNe = (i: string, kraj = cityS()?.kraj || '') => !vznikaTady(i, kraj) && vznikaTady(i, kraj, [], true);
/** Zboží, na kterém to tady vázne: samo tu nevzniká, a bez něj ani to, co se z něj dělá. */
export function vazne(i: string, kraj = cityS()?.kraj || '', cesta: string[] = []): Zbozi | undefined {
  if (cesta.includes(i) || vznikaTady(i, kraj)) return undefined;
  const z = ZBOZI.find(z => z.i === i);
  if (z) return z;
  for (const [, r] of postupy(i, kraj))
    for (const [x] of r.in) {
      const q = vazne(x, kraj, [...cesta, i]);
      if (q) return q;
    }
  return undefined;
}
/** Nejbližší město, kde toho mívají tolik, že to uživí dvůr. Měří se odtud, odkud se pojede; malá místa a tohle město se nepočítají. */
export function kdeMaji(z: Zbozi, odkud = odVlaku(S.city)): { id: string; km: number } | undefined {
  const tu = odkud.split(/[~#]/)[0];
  return CITIES.filter(c => c.id !== tu && !jeMale(c.id) && naSklade(z.i, c.id) >= z.ks * 6 && svaz().potrebaDne(c.id, z.id) >= z.ks)
    .map(c => ({ id: c.id, km: kmCesty(odkud, c.id) }))
    .sort((a, b) => a.km - b.km)[0];
}
const DEN = new Map<string, number>();
/** Kolik kusů denně přibude na trhu, když ho hráč každé ráno vykoupí. Spočítá se na opravdové ekonomice, jen nanečisto. */
export function dennePribude(z: Zbozi, mesto = S.city): number {
  const k = [S.seed, dayN(), mesto, z.id].join('|'),
    vim = DEN.get(k);
  if (vim !== undefined) return vim;
  const E = svaz(),
    X = new Svaz(E.seed, E.uloz()),
    i = ix(mesto),
    q = i * ZBOZI.length + ZBOZI.indexOf(z),
    dno = X.u[q] * 1.2;
  X.svit.set(E.svit);
  let n = 0;
  for (let d = 0; d < 4; d++) {
    if (X.s[q] > dno) X.zmena(i, ZBOZI.indexOf(z), dno - X.s[q]);
    X.den();
    n += Math.max(0, (X.s[q] - dno) * 0.7);
  }
  if (DEN.size > 60) DEN.clear();
  DEN.set(k, n / 4);
  return n / 4;
}

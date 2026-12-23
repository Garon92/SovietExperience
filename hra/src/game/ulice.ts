// POZOR, PROZRAZUJE: koho hráč potká venku. Každé místo na ulici má svoje lidi a svoje nebezpečí, den co den jiné.
import type { Game } from './game';
import type { P2 } from '../world/level';
import { S, dayN, neb, navic } from '../core/state';
import { rng, hash, clamp } from '../core/rng';
import type { Stav } from '../world/pridane';
import { FOES } from '../data/rules';
import { makeNpc } from './people';
import { maDomov, prvni, stavM } from './svet';
/** kdo, váha, přírůstek za nebezpečí, od, do, jen v noci (1) nebo ve dne (2) */
type Kdo = [string, number, number, number, number, (1 | 2)?];
const ZLE = ['lupic', 'maroder', 'pes', 'vlk', 'vojak'];
const MISTA: Record<string, Kdo[]> = {
  barel: [
    ['clovek', 58, 0, 1, 2],
    ['obchodnik', 14, 0, 1, 1],
    ['nic', 18, 0, 0, 0],
    ['lupic', 10, 3, 1, 2]
  ],
  silnice: [
    ['nic', 34, 0, 0, 0],
    ['pes', 18, 0, 2, 3],
    ['clovek', 18, 0, 1, 1],
    ['lupic', 12, 4, 1, 2],
    ['maroder', 0, 4, 1, 3],
    ['vlk', 26, 0, 2, 3, 1]
  ],
  hriste: [
    ['nic', 42, 0, 0, 0],
    ['clovek', 24, 0, 1, 1],
    ['pes', 20, 3, 2, 3],
    ['gopnik', 8, 2, 1, 2],
    ['vlk', 24, 0, 2, 3, 1]
  ],
  garaze: [
    ['clovek', 26, 0, 1, 1],
    ['obchodnik', 14, 0, 1, 1],
    ['lupic', 24, 4, 1, 2],
    ['pes', 18, 0, 2, 3],
    ['nic', 22, 0, 0, 0]
  ],
  zahrada: [
    ['clovek', 46, 0, 1, 1, 2],
    ['pes', 16, 0, 1, 2],
    ['nic', 30, 0, 0, 0],
    ['krysa', 14, 0, 2, 3],
    ['lupic', 6, 3, 1, 2, 1]
  ],
  krater: [
    ['nic', 26, 0, 0, 0],
    ['maroder', 16, 5, 1, 3],
    ['ozarpes', 6, 3, 1, 2],
    ['pes', 22, 0, 2, 4],
    ['stalker', 10, 2, 1, 2],
    ['clovek', 14, 0, 1, 1]
  ],
  vojaci: [
    ['vojak', 42, 4, 1, 3],
    ['strazny', 16, 3, 1, 1],
    ['nic', 14, 0, 0, 0],
    ['snajpr', 0, 2, 1, 1],
    ['maroder', 10, 3, 2, 3]
  ],
  ulicka: [
    ['gopnik', 26, 2, 2, 3],
    ['rvac', 6, 2, 1, 1],
    ['lupic', 22, 3, 1, 2],
    ['clovek', 24, 0, 1, 1],
    ['nic', 22, 0, 0, 0]
  ],
  ranni: [
    ['clovek', 56, 0, 1, 2],
    ['najemnice', 14, 0, 1, 2],
    ['nic', 16, 0, 0, 0],
    ['lupic', 8, 3, 1, 2]
  ],
  park: [
    ['clovek', 30, 0, 1, 2, 2],
    ['pes', 24, 2, 2, 3],
    ['nic', 30, 0, 0, 0],
    ['vlk', 34, 0, 2, 4, 1],
    ['gopnik', 8, 2, 1, 2]
  ],
  nadrazi: [
    ['clovek', 42, 0, 1, 2],
    ['obchodnik', 18, 0, 1, 1],
    ['lupic', 14, 3, 1, 2],
    ['pes', 12, 0, 2, 3],
    ['nic', 12, 0, 0, 0]
  ],
  tovarna: [
    ['lupic', 24, 3, 1, 3],
    ['clovek', 22, 0, 1, 1],
    ['pes', 18, 0, 2, 3],
    ['maroder', 6, 5, 1, 2],
    ['ostraha', 6, 3, 1, 1],
    ['plechovy', 0, 1.6, 1, 1],
    ['nic', 18, 0, 0, 0]
  ],
  dul: [
    ['havir', 20, 2, 1, 2],
    ['clovek', 34, 0, 1, 2],
    ['pes', 14, 0, 2, 3],
    ['lupic', 10, 3, 1, 2],
    ['nic', 16, 0, 0, 0]
  ],
  ropa: [
    ['vrtar', 22, 3, 1, 2],
    ['lupic', 18, 3, 1, 2],
    ['clovek', 26, 0, 1, 1],
    ['metac', 4, 2, 1, 1],
    ['pes', 12, 0, 2, 3],
    ['nic', 14, 0, 0, 0]
  ],
  pila: [
    ['clovek', 30, 0, 1, 1],
    ['vlk', 20, 2, 2, 4],
    ['medved', 4, 1.4, 1, 1],
    ['lupic', 14, 3, 1, 2],
    ['nic', 24, 0, 0, 0]
  ],
  pristav: [
    ['paserak', 18, 3, 1, 2],
    ['clovek', 30, 0, 1, 2],
    ['obchodnik', 18, 0, 1, 1],
    ['krysa', 12, 0, 2, 4],
    ['gopnik', 8, 2, 1, 3],
    ['nic', 14, 0, 0, 0]
  ],
  kolchoz: [
    ['clovek', 42, 0, 1, 2],
    ['pes', 16, 0, 1, 3],
    ['lupic', 12, 3, 1, 2],
    ['krysa', 8, 0, 2, 4],
    ['nic', 18, 0, 0, 0]
  ],
  zona: [
    ['ozarpes', 26, 3, 1, 3],
    ['stalker', 22, 2, 1, 2],
    ['vlk', 12, 0, 2, 3],
    ['laborant', 4, 2, 1, 1],
    ['nic', 20, 0, 0, 0]
  ],
  ves: [
    ['clovek', 66, 0, 1, 2],
    ['obchodnik', 14, 0, 1, 1],
    ['pes', 8, 0, 1, 2],
    ['nic', 10, 0, 0, 0],
    ['lupic', 2, 2, 1, 2]
  ],
  metro: [
    ['clovek', 32, 0, 1, 1],
    ['metrar', 14, 3, 1, 2],
    ['obchodnik', 12, 0, 1, 1],
    ['lupic', 18, 2, 1, 2],
    ['nic', 18, 0, 0, 0]
  ],
  kostel: [
    ['clovek', 62, 0, 1, 2],
    ['obchodnik', 8, 0, 1, 1],
    ['nic', 22, 0, 0, 0],
    ['krysa', 6, 0, 2, 3]
  ],
  hroby: [
    ['nic', 40, 0, 0, 0],
    ['krysa', 16, 0, 2, 3],
    ['clovek', 16, 0, 1, 1, 2],
    ['omrzlik', 26, 2, 1, 2, 1],
    ['pes', 14, 0, 2, 3]
  ],
  hostina: [
    ['clovek', 68, 0, 1, 3],
    ['obchodnik', 22, 0, 1, 1],
    ['nic', 8, 0, 0, 0]
  ],
  ustav: [
    ['laborant', 24, 3, 1, 2],
    ['clovek', 28, 0, 1, 1],
    ['ostraha', 12, 3, 1, 2],
    ['plechovy', 0, 2, 1, 1],
    ['nic', 18, 0, 0, 0]
  ],
  bazar: [
    ['obchodnik', 62, 0, 1, 1],
    ['clovek', 28, 0, 1, 2],
    ['gopnik', 4, 2, 1, 2],
    ['nic', 6, 0, 0, 0]
  ],
  letiste: [
    ['maroder', 18, 4, 1, 3],
    ['vojak', 18, 3, 1, 2],
    ['clovek', 24, 0, 1, 1],
    ['pes', 14, 0, 2, 3],
    ['nic', 18, 0, 0, 0]
  ],
  tabor: [
    ['clovek', 34, 0, 1, 2],
    ['obchodnik', 14, 0, 1, 1],
    ['maroder', 24, 4, 2, 3],
    ['lupic', 18, 2, 2, 3],
    ['nic', 6, 0, 0, 0]
  ],
  konvoj: [
    ['maroder', 26, 4, 2, 3],
    ['vojak', 18, 3, 1, 2],
    ['lupic', 18, 0, 2, 3],
    ['clovek', 16, 0, 1, 1],
    ['pes', 12, 0, 2, 3],
    ['nic', 8, 0, 0, 0]
  ],
  brana: [
    ['ostraha', 28, 3, 1, 2],
    ['strazny', 24, 2, 1, 2],
    ['vojak', 20, 2, 1, 2],
    ['nic', 18, 0, 0, 0]
  ],
  vrtulnik: [
    ['maroder', 50, 0, 1, 2],
    ['vojak', 18, 5, 1, 1],
    ['vlk', 14, 0, 2, 3],
    ['nic', 18, 0, 0, 0]
  ],
  jine: [
    ['nic', 34, 0, 0, 0],
    ['pes', 24, 0, 2, 3],
    ['clovek', 18, 0, 1, 1],
    ['lupic', 12, 4, 1, 2],
    ['vlk', 18, 0, 2, 3, 1],
    ['maroder', 0, 3, 1, 2]
  ]
};
/** Rozestaví na dnešek lidi a tvory kolem míst, která město má. */
export function rozestav(G: Game) {
  const c = G.c,
    E = G.city,
    d = dayN(),
    r = rng(hash(c.seed + '/ulice/' + d)),
    noc = G.night() > 0.5,
    L = E.lvl,
    ulice = G.street,
    trh = E.spots.find(s => s.t === 'trh'),
    volne = (x: number, z: number) => L.free(x, z) && !ulice.some(u => u.x === x && u.z === z) && !(G.me && G.me.x === x && G.me.z === z);
  const put = (s: { x: number; z: number }, q: number): P2 => {
    for (let t = 0; t < 40; t++) {
      const x = s.x + r.int(-q, q),
        z = s.z + r.int(-q, q);
      if (volne(x, z)) return [x, z];
    }
    return [s.x, s.z];
  };
  if (trh && !c.dead['trh']) {
    // na tržišti stojí pořád stejný člověk
    const n = makeNpc('trh', hash('trh' + c.seed), true);
    n.line = 'Co bude dneska?';
    G.npc(n, volne(trh.x, trh.z) ? [trh.x, trh.z] : put(trh, 2), ulice, 0);
  }
  // rozsvícené město žije: víc lidí, míň vlků. Vystrašené se schovává a ulice patří jiným
  const st = stavM(c.id),
    lidiK = st ? 1.5 * clamp((100 - st.strach) / 60, 0.3, 1.6) : 1,
    zleK = st ? clamp(0.2 + st.strach / 75, 0.3, 1.5) : 1;
  // kolik smeček a kolik zlých skupin najednou ulice unese
  let zver = 0,
    zle = 0;
  const he = maDomov(c) ? E.entries.find(e => e.b === c.base.b && e.sec === c.base.sec)?.out : null,
    start = E.start;
  E.spots.forEach((s, i) => {
    if (s === trh || (s as any).cs) return;
    const id = 's' + d + ':' + i;
    if (c.met[id] || c.dead[id]) return;
    const poprve = prvni(c) && d === 1,
      klid = poprve && !!he && Math.hypot(s.x - he[0], s.z - he[1]) < 30,
      // u vjezdu nikdo nečíhá, hráč se nejdřív rozhlédne
      vjezd = !he && !!start && Math.hypot(s.x - start[0], s.z - start[1]) < 16;
    const T = MISTA[s.t] || MISTA.jine,
      W: Record<string, number> = {};
    T.forEach((q, j) => {
      const mir = q[0] === 'clovek' || q[0] === 'obchodnik' || q[0] === 'nic';
      let w = Math.max(0, q[1] + q[2] * (neb(c) - 1));
      if (q[5] && (q[5] === 1) !== noc) w *= q[5] === 1 ? 0.15 : 0.4;
      if ((klid || vjezd) && !mir) w = 0;
      if (q[0] !== 'nic') w *= mir ? lidiK : zleK;
      // co v kraji nežije, to tu nebude
      const kr = FOES[q[0]]?.kr;
      if (kr?.length && c.kraj && !kr.includes(c.kraj)) w = 0;
      W[j] = w;
    });
    const q = poprve && i === 0 ? (['clovek', 1, 0, 1, 1] as Kdo) : T[+r.w(W)];
    if (!q || q[0] === 'nic') return;
    if (q[0] !== 'clovek' && q[0] !== 'obchodnik') {
      if (['pes', 'vlk', 'krysa', 'medved', 'ozarpes'].includes(q[0]) && ++zver > (noc ? 2 : 1) + (c.vel === 3 ? 1 : 0)) return;
      if (++zle > Math.min(3 + Math.floor(neb(c)), 3 + Math.floor(d / 2)) + (c.vel === 3 ? 2 : 0)) return;
    }
    const n0 = r.int(q[3], q[4]),
      n =
        n0 +
        (ZLE.includes(q[0])
          ? navic(
              c,
              id,
              [...Array(n0).keys()].some(j => c.dead[id + ':' + j])
            )
          : 0);
    if (q[0] === 'clovek' || q[0] === 'obchodnik') {
      for (let j = 0; j < n; j++) {
        const k = j ? id + 'n' + j : id;
        if (!c.met[k] && !c.dead[k]) G.npc(makeNpc(k, hash(k + c.seed), q[0] === 'obchodnik'), put(s, j ? 2 : 1), ulice, 0);
      }
      return;
    }
    for (let j = 0; j < n; j++) {
      const k = id + ':' + j;
      if (!c.dead[k]) G.foe(ZLE.includes(q[0]) ? G.koho(q[0] as any, k) : q[0], k, put(s, 3), ulice, 0, 'bloudi', n);
    }
  });
  if (st) chodci(G, st, noc);
}
/** Kolemjdoucí rozsvíceného města. Když dochází jídlo, stojí frontu. */
function chodci(G: Game, st: Stav, noc: boolean) {
  const c = G.c,
    E = G.city,
    L = E.lvl,
    d = dayN(),
    r = rng(hash(c.seed + '/chodci/' + d)),
    T = E.spots.find(s => s.t === 'trh'),
    [x, z] = T ? [T.x, T.z] : [Math.round(E.w / 2), Math.round(E.h / 2)],
    volne = (a: number, b: number) => L.free(a, b) && !G.street.some(u => u.x === a && u.z === b) && !(G.me && G.me.x === a && G.me.z === b),
    dej = (k: string, p: P2, chodi: boolean, ry?: number) => {
      if (c.met[k] || c.dead[k]) return;
      const n = makeNpc(k, hash(k + c.seed)),
        u = G.npc(n, p, G.street, 0);
      if (chodi) u.st = 'bloudi';
      if (ry != null) u.ry = u.tr = ry;
    },
    n = Math.round((1.5 + st.lide / 22) * clamp((110 - st.strach) / 70, 0.3, 1.3) * (noc ? 0.35 : 1));
  for (let k = 0; k < Math.min(7, n); k++)
    for (let t = 0; t < 30; t++) {
      const a = x + r.int(-13, 13),
        b = z + r.int(-13, 13);
      if (!volne(a, b)) continue;
      dej(`z${d}:${k}`, [a, b], true);
      break;
    }
  if (st.jidlo < 40 && !noc) {
    // fronta: stojí za sebou a nikdo přesně neví na co
    for (let t = 0; t < 60; t++) {
      const a = x + r.int(-10, 8),
        b = z + r.int(-8, 8),
        m = st.jidlo < 25 ? 6 : 4;
      if (![...Array(m).keys()].every(i => volne(a + i, b))) continue;
      for (let i = 0; i < m; i++) dej(`f${d}:${i}`, [a + i, b], false, -Math.PI / 2);
      break;
    }
  }
}

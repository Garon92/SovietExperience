// Linka 13: trasa nevede přes nic, co stojí, autobus vždycky dojede, na zastávku i z města, a nezasekne se o nikoho.
import * as THREE from 'three';
import { over, konec, nova, pocet } from './svet';
import { S } from '../../src/core/state';
import { SPD } from '../../src/game/units';
import { mrizka, pozice, podVozem, trasaU, trasaMesta, jeZastavka, ODKLID, type Trasa } from '../../src/world/linka';
import {
  cenaLinky,
  chybiLince,
  hnedBus,
  kamBusem,
  LIDI_LINKY,
  obnovLinku,
  procNejede,
  projedSe,
  prelozLinku,
  stavBusu,
  tikLinka,
  uZastavky,
  vrakBusu
} from '../../src/game/linka';
import { lakaU } from '../../src/game/mojeulice';
import { postav } from '../../src/game/svet';
import { dropProp } from '../../src/world/estate';

// trasa je hladká, nikde se neotáčí na místě a nevede zdí
function trasa(E: any, T: Trasa, kde: string) {
  let ostre = 0,
    kolize = 0;
  const pr = new Set(T.pr.flatMap(i => [...bunky(E, i)]));
  for (let s = T.od; s < T.do - 4; s += 2) {
    const a = pozice(T, s),
      b = pozice(T, s + 4);
    if (Math.abs(Math.atan2(Math.sin(b.ry - a.ry), Math.cos(b.ry - a.ry))) > 0.95) ostre++;
    for (const i of podVozem(E, a)) if (E.lvl.solid[i] && !E.lvl.vozy?.has(i) && !pr.has(i)) kolize++;
  }
  over(!ostre, `${kde}: ${ostre}× se otočí na místě`);
  over(!kolize, `${kde}: ${kolize}× jede přes něco, co stojí`);
  over(
    T.pr.every(i => ODKLID.has(E.props[i].k) && !E.props[i].ul && !E.props[i].dar),
    `${kde}: uklízí jen to, co uklidit jde`
  );
  over(T.stoj > T.od + 20 && T.stoj < T.do - 20, `${kde}: zastávka je uprostřed trasy`);
  const z = pozice(T, T.stoj);
  over(Math.hypot(z.x - T.z[0], z.z - T.z[1]) < 9, `${kde}: staví u zastávky (${Math.hypot(z.x - T.z[0], z.z - T.z[1]).toFixed(1)} m)`);
}
function* bunky(E: any, i: number) {
  const p = E.props[i];
  for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) if (Math.hypot(a, b) < 6) yield E.lvl.i(Math.floor(p.x) + a, Math.floor(p.z) + b);
}
const clovek = (G: any, id: string, x: number, z: number): any => {
  const u: any = { id, x, z, px: x + 0.5, pz: z + 0.5, path: [], st: 'klid', ry: 0, tr: 0, spd: 1, skryt: false, dispose() {}, a: { root: {} } };
  u.at = (a: number, b: number) => Object.assign(u, { x: a, z: b, px: a + 0.5, pz: b + 0.5, path: [] });
  // dojde hned, nebo vůbec: záleží na tom, koho hraje
  u.goto = (p: any[]) => p?.length && !u.hluchy && u.at(...(p[p.length - 1] as [number, number]));
  return u;
};
let jezdi = 0,
  tras = 0;
const MESTA = ['vorkuta', 'tula', 'jakutsk', 'norilsk', 'saratov', 'bratsk', 'tomsk', 'kazan', 'omsk', 'perm'];
for (const [m, sem] of [4, 11, 23].flatMap(x => MESTA.map(m => [m, x] as [string, number]))) {
  if (jezdi > 5) break;
  const { G } = nova(m, sem),
    E = G.city,
    M = mrizka(E),
    Z = E.props.filter(jeZastavka),
    T = Z.map((p: any) => [p, trasaU(E, p, M)] as const).filter((q: any) => q[1]);
  for (const [p, t] of T) (tras++, trasa(E, t, `${m}/${sem} u ${Math.round(p.x)},${Math.round(p.z)}`));
  const kus = T.find(([, t]: any) => !t.pr.length) || T[0];
  if (!kus) continue;
  const [p, t] = kus;
  // silnici uvolní hráč
  for (const i of t.pr) dropProp(E, i);
  const t2 = trasaU(E, p);
  over(t2 && !t2.pr.length, `${m}/${sem}: uvolněnou silnicí se projede`);
  if (!t2 || t2.pr.length) continue;
  G.c.lidi = LIDI_LINKY - 1;
  over(/Lidí/.test(chybiLince(G.c, E, t2)), 'bez řidiče linka nevyjede');
  G.c.lidi = LIDI_LINKY;
  over(/materiál/i.test(chybiLince(G.c, E, t2)), 'bez dílů linka nevyjede');
  const pred = lakaU(G.c),
    C = cenaLinky(E);
  over(vrakBusu(E) < 0 || C[0][1] === 14, 'se starým autobusem je to levnější');
  for (const [i, n] of C) S.store.push({ i, n } as any);
  S.t = Math.floor(S.t / 1440) * 1440 + 12 * 60;
  Object.assign(G, {
    view: { rechunk() {}, root: new THREE.Group(), reveal() {} },
    night: () => 0.8,
    outLamps() {},
    solids() {},
    zadrz: () => () => {}
  });
  Object.assign(G.e, { kuzely: [] });
  G.dropProp = (i: number) => void (E.props[i].off = true);
  Object.assign(G.me, clovek(G, 'ja', 1, 1));
  G.npc = (o: any, q: [number, number]) => {
    const u = clovek(G, o.id || 'n' + Math.random(), ...q);
    G.street.push(u);
    return u;
  };
  over(obnovLinku(G, p), `${m}/${sem}: linka se obnoví`);
  over(
    C.every(([i]) => !pocet(S.store, i)),
    'zaplatí se právě cena'
  );
  over(lakaU(G.c) > pred, 'sousedů přibývá rychleji');
  // jízda: nahluchlý chodec, parťák i hráč stojí v silnici. Kamera se nesmí rozjet, ta se zkouší jinde
  SPD.sim = false;
  G.mode = 'volno';
  G.ui.cur = 'x';
  const na = (s: number) => pozice(t2, s),
    v0 = na(t2.stoj - 50),
    v1 = na(t2.stoj - 34),
    v2 = na(t2.stoj + 40);
  const H = clovek(G, 'hluchy', Math.floor(v0.x), Math.floor(v0.z));
  H.hluchy = true;
  G.street.push(H);
  G.druzi = [clovek(G, 'druh', Math.floor(v1.x), Math.floor(v1.z))];
  G.me.at(Math.floor(v2.x), Math.floor(v2.z));
  hnedBus();
  let stalo = -1,
    odjelo = -1,
    nastup = false;
  for (let i = 0; i < 3000 && odjelo < 0; i++) {
    tikLinka(G, 0.05);
    const s = stavBusu()!;
    if (s.st === 'stoji' && stalo < 0) stalo = i * 0.05;
    if (s.st === 'stoji' && uZastavky(G)) nastup = true;
    if (stalo >= 0 && s.st === 'nic') odjelo = i * 0.05;
  }
  over(stalo > 0 && stalo < 60, `${m}/${sem}: k zastávce dojede (${stalo.toFixed(0)} s)`);
  over(nastup, `${m}/${sem}: dá se do něj nastoupit`);
  over(odjelo > 0 && odjelo < 130, `${m}/${sem}: z města odjede (${odjelo.toFixed(0)} s)`);
  over(![H, G.me, ...G.druzi].some(u => podVozem(E, na(t2.stoj)).includes(E.lvl.i(u.x, u.z))), `${m}/${sem}: nikdo nezůstal pod vozem`);
  over(!procNejede(G), `${m}/${sem}: linka jezdí`);
  jezdi++;
  // po načtení jezdí dál
  const E2 = postav(G.c, true);
  over(trasaMesta(E2, G.c.linka.z), `${m}/${sem}: po načtení má kudy jet`);
  for (const k of kamBusem(G)) over(E.lvl.in(Math.floor(k.p[0]), Math.floor(k.p[1])), `${m}/${sem}: ${k.cs} je ve městě`);
  prelozLinku(G, p);
  over(G.c.linka.z[0] === p.x, 'přeložená linka staví tam, kde má');
  SPD.sim = true;
}
over(tras > 8, `tras je jen ${tras}`);
over(jezdi > 3, `jezdí jen v ${jezdi} městech`);
void projedSe;
konec();

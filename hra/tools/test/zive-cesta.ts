// Zkoušky cestování: stěhování domova tam a zpátky bez jediné ztracené věci, dosah kolejí ze všech začátků a pohledy z očí všude a za každého počasí.
import { G as G0, spi } from './robot';
import { S, City, St, add, mk, has } from '../../src/core/state';
import { KRAJE } from '../../src/data/kraje';
import { CITIES } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { STATIONS } from '../../src/data/rules';
import { VYZKUM } from '../../src/data/vyroba';
import { misto, kMestu, okoli } from '../../src/data/mista';
import { nove } from '../../src/game/cestuj';
import { postav, domov, jeOsada } from '../../src/game/svet';
import { Yard } from '../../src/game/yard';
import { planSteh, prestehuj, vyloz, daSeBydlet, nalozit } from '../../src/game/stehovani';
import { sousedi, trate, klicTrati, opraveno, poKolejich, naTrati, useky } from '../../src/game/koleje';
import { objem } from '../../src/game/obchod';
import { kmM } from '../../src/game/doprava';
import { R, rng } from '../../src/core/rng';

const G = G0 as any;
export interface Pomoc {
  ano: (k: string) => void;
  vada: (t: string) => void;
  pozn: (t: string) => void;
  klid: () => Promise<void>;
}
type Mapa = Map<string, number>;
const pricti = (M: Mapa, L: St[]) => L.forEach(s => M.set(s.i, (M.get(s.i) || 0) + s.n));
/** Z čeho je dvůr města: přesně to, co by hráč dostal, kdyby ho rozebral. */
function zDvora(c: City): St[] {
  if (!c.yard) return [];
  const kopie = { ...c, yard: JSON.parse(JSON.stringify(c.yard)) } as City,
    sklad = S.store,
    E = c.id === S.city ? G.city : postav(c),
    Y = new Yard(kopie, E);
  Y.index();
  S.store = [];
  for (const o of [...Y.y.m, ...Y.y.b]) Y.take(o.x, o.z, true);
  const L = S.store;
  S.store = sklad;
  if (Y.y.tr?.length) L.push({ i: '__trubka', n: Y.y.tr.length });
  return L;
}
/** Úplně všechno, co hráč na světě má. */
function soupis(): Mapa {
  const M: Mapa = new Map();
  pricti(M, S.store);
  pricti(M, S.inv);
  for (const s of Object.values(S.eq)) s && pricti(M, [s]);
  for (const a of S.auta || []) pricti(M, a.nak);
  if (S.steh) pricti(M, S.steh.L);
  for (const c of Object.values(S.cities)) {
    if (c.id !== S.city) pricti(M, c.sklad || []);
    pricti(M, zDvora(c));
    for (const [id, l] of Object.entries(c.stations))
      for (let i = 0; i < l; i++)
        for (const [x, n] of STATIONS.find(s => s.id === id)!.cost[i] || []) pricti(M, [{ i: x as string, n: n as number }]);
  }
  // potrubí má cenu v kusech, ať se nepočítá dvakrát
  return M;
}
const rozdil = (a: Mapa, b: Mapa) => {
  const o: string[] = [];
  for (const k of new Set([...a.keys(), ...b.keys()])) {
    const d = (b.get(k) || 0) - (a.get(k) || 0);
    if (Math.abs(d) > 1e-6) o.push(`${k} ${d > 0 ? '+' : ''}${d}`);
  }
  return o;
};
const lidi = () => S.parta.length + Object.values(S.cities).reduce((a, c) => a + c.crew.length + (c.lidi || 0), 0) + (S.steh?.lidi || 0);
/** Malá továrna: elektrárna, sloupy, stroje v řadách a mezi nimi pásy. */
function tovarna(r: () => number, radku: number) {
  const m: any[] = [],
    b: any[] = [],
    t: [number, number][] = [],
    D = ['pec', 'lis', 'dilna', 'sklad', 'valcovna'].filter(k => G.yard.def(k));
  for (let q = 0; q < radku; q++) {
    for (let i = 0; i < 4; i++) m.push({ k: D[(q + i) % D.length], x: i * 5, z: q * 6, r: 0, rec: 0 });
    for (let x = 0; x < 19; x++) b.push({ x, z: q * 6 + 4, d: 1 });
    m.push({ k: 'sloup', x: 20, z: q * 6 + 2, r: 0, rec: 0 });
  }
  void r;
  return { cs: 'Zkouška', w: 22, d: radku * 6, m, b, t };
}
/** Doma plno: sklad, stroje, výbava, lidé i auta. */
function zabydli(n: number) {
  const c = S.cities[domov()];
  S.vyz = VYZKUM.map(v => v.id);
  let k = 0;
  for (const i of Object.keys(ITEMS)) {
    if (ITEMS[i].slot || k++ % 5 !== n % 5) continue;
    add(S.store, { i, n: 3 + ((k * 7 + n) % 40) });
  }
  for (const i of ['uhli', 'kanystr', 'chleba'].filter(i => ITEMS[i])) add(S.store, { i, n: 4000 });
  for (const i of ['zbran', 'pm'].filter(i => ITEMS[i])) add(S.store, mk(i, 1));
  const s = tovarna(rng(n), 3 + (n % 3));
  // materiál na továrnu, ať se staví z vlastního
  for (const i of Object.keys(ITEMS)) if (!ITEMS[i].slot) add(S.store, { i, n: 400 });
  S.steh = { kam: S.city, od: S.city, L: [], lidi: 30 + n * 7, stan: { kamna: 3, ponk: 2, palanda: 1 }, kusy: [s] };
  const v = vyloz(G);
  c.lidiOd = 1;
  S.auta = [
    { id: 'z1', t: 'ziguli', kde: c.id, st: 80, up: [], nak: [{ i: 'uhli', n: 5 }] },
    { id: 'z2', t: 'zil', kde: c.id, st: 70, up: [], nak: [] },
    { id: 'z3', t: 'drezina', kde: c.id, st: 70, up: [], nak: [] }
  ];
  return v;
}
/** Přestěhuje domov tam a zase zpátky; nic a nikdo se nesmí ztratit. */
export async function stehovani(P: Pomoc) {
  const vsude = CITIES.map(c => c.id).filter(id => naTrati(id)),
    r = rng(77),
    vesnice = r
      .shuf(CITIES.flatMap(c => okoli(c.id).map(m => m.id)))
      .slice(0, 40)
      .filter(id => (S.cities[id] ||= nove(id)) && daSeBydlet(id)),
    cile = ['moskva', vesnice[0], r.pick(vsude), vesnice[Math.floor(vesnice.length / 2)], r.pick(vsude)].filter(Boolean);
  if (!vesnice.length) P.vada('stěhování: do žádné vesnice se nedá nastěhovat');
  else P.pozn(`malých míst, kde se dá bydlet: ${vesnice.length} ze 40`);
  S.uvod = undefined;
  for (const [n, kam] of cile.entries()) {
    await P.klid();
    const od = domov();
    if (S.city !== od) {
      P.vada(`stěhování: nejsem doma (${S.city} místo ${od})`);
      return;
    }
    // jednou po kolejích, jednou po silnici
    if (n % 2 === 0) for (const [a, b] of useky()) if (!opraveno(a, b)) trate().push(klicTrati(a, b));
    if (n % 2 === 1) S.trate = [];
    const z = zabydli(n);
    if (!z?.stroju) P.vada(`stěhování ${kam}: zkušební továrna doma nestojí`);
    S.cities[kam] ||= nove(kam);
    if (S.city !== od || kam === od) continue;
    const pred = soupis(),
      lidiPred = lidi(),
      strojuPred = G.c.yard.m.length,
      pl = planSteh(G, kam);
    if (pl.ne) {
      P.pozn(`stěhování ${od} → ${kam}: ${pl.ne}`);
      continue;
    }
    const paliv = has(S.store, pl.pal[0]);
    const v = prestehuj(G, pl);
    if (!v) {
      P.vada(`stěhování ${od} → ${kam}: nejelo se`);
      continue;
    }
    P.ano('stěhování ' + (pl.vlak ? 'vlakem' : 'kolonou'));
    if (domov() !== kam || S.city !== kam) P.vada(`stěhování ${od} → ${kam}: domov je ${domov()}, hráč v ${S.city}`);
    if (!jeOsada(S.cities[od])) P.vada(`stěhování ${od} → ${kam}: ze starého domova není osada`);
    if (S.steh) P.vada(`stěhování ${od} → ${kam}: něco zůstalo na cestě`);
    pred.set(pl.pal[0], (pred.get(pl.pal[0]) || 0) - pl.pal[1]);
    const d = rozdil(pred, soupis());
    if (d.length) P.vada(`stěhování ${od} → ${kam}: nesedí ${d.slice(0, 8).join(', ')}`);
    if (lidi() !== lidiPred) P.vada(`stěhování ${od} → ${kam}: lidí ${lidiPred} → ${lidi()}`);
    if (G.c.stations.kamna !== 3 || G.c.stations.ponk < 2) P.vada(`stěhování → ${kam}: chybí výbava ${JSON.stringify(G.c.stations)}`);
    if (!G.floor || !G.isHome()) P.vada(`stěhování → ${kam}: hráč není doma`);
    const stoji = G.c.yard.m.length;
    P.pozn(
      `${misto(od)!.cs} → ${misto(kam)!.cs}: ${pl.vlak ? 'vlak' : 'kolona'} ${pl.vozu} vozů, ${pl.km} km, ${pl.den.toFixed(1)} dne, ${pl.pal[1]}× ${pl.pal[0]} (z ${paliv}); strojů ${strojuPred} → ${stoji}, rozebraných ${v.rozebrano}; lidí ${v.lidi}, maringotek ${G.c.vag || 0}`
    );
    if (stoji < strojuPred * 0.4) P.pozn(`stěhování → ${kam}: na novém dvoře stojí jen ${stoji} z ${strojuPred} strojů`);
    await spi(2);
  }
  // hra se zavře přesně uprostřed: v novém městě ještě nic nestojí
  await P.klid();
  const od = domov(),
    kam = ['tula', 'kazan', 'riga'].find(k => k !== od)!;
  S.cities[kam] ||= nove(kam);
  for (const [a, b] of useky()) if (!opraveno(a, b)) trate().push(klicTrati(a, b));
  add(S.store, { i: 'uhli', n: 4000 });
  const pl = planSteh(G, kam),
    pred = soupis(),
    lidiPred = lidi(),
    load = G.load;
  G.load = () => {
    throw new Error('zavřeno');
  };
  try {
    prestehuj(G, pl);
  } catch {}
  G.load = load;
  if (!S.steh) P.vada(`stěhování ${od} → ${kam}: zavřená hra o ničem neví (${pl.ne})`);
  G.load();
  vyloz(G);
  pred.set(pl.pal[0], (pred.get(pl.pal[0]) || 0) - pl.pal[1]);
  const d = rozdil(pred, soupis());
  if (d.length) P.vada(`stěhování přerušené: nesedí ${d.slice(0, 8).join(', ')}`);
  if (lidi() !== lidiPred) P.vada(`stěhování přerušené: lidí ${lidiPred} → ${lidi()}`);
  if (domov() !== kam) P.vada(`stěhování přerušené: domov je ${domov()}`);
  P.ano('stěhování přerušené zavřením hry');
  // rozdělení skladu nesmí nic ztratit ani při malé kapacitě
  for (const kap of [0, 3, 40, 1e6]) {
    const L = S.store.map(s => ({ ...s })),
      [a, b] = nalozit(L, kap),
      M1: Mapa = new Map(),
      M2: Mapa = new Map();
    pricti(M1, L);
    pricti(M2, a);
    pricti(M2, b);
    if (rozdil(M1, M2).length) P.vada(`nakládání do ${kap} beden něco ztratilo`);
    if (a.reduce((q, s) => q + objem(s.i) * s.n, 0) > kap + 0.01) P.vada(`do ${kap} beden se naložilo víc`);
  }
}
/** Ze všech začátků se jde dostat na trať a po opravené trati všude, kam vede. */
export async function trateZeStartu(P: Pomoc) {
  const M = CITIES.map(c => c.id).filter(naTrati);
  S.trate = [];
  for (const [a, b] of useky()) trate().push(klicTrati(a, b));
  for (const k of KRAJE) {
    const s = kMestu(k.start),
      st = naTrati(s) ? s : M.slice().sort((a, b) => kmM(s, a) - kmM(s, b))[0],
      km = Math.round(kmM(s, st)),
      nejde = M.filter(m => m !== st && !poKolejich(st, m));
    P.ano('začátek a trať');
    if (km > 900) P.vada(`začátek ${s}: nejbližší nádraží je ${km} km daleko`);
    if (nejde.length > M.length * 0.12) P.vada(`začátek ${s}: po opravené trati se nedostane do ${nejde.length} z ${M.length} měst`);
    if (nejde.length) P.pozn(`začátek ${s} (nádraží ${st}, ${km} km): po kolejích nejde ${nejde.slice(0, 6).join(', ')}`);
  }
  for (const m of M) if (!sousedi(m).length) P.vada(`${m}: nádraží bez kolejí`);
  void R;
}

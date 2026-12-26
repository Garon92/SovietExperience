// Vlastní ulice: všechno v nabídce existuje, dá se zaplatit i odemknout, stojí po přestavění na svém a jde rozebrat bez ztráty i bez zisku.
import '../../src/game/mesto';
import { S, setS, newSave, mk, has } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { UKLID } from '../../src/data/vyroba';
import { IC } from '../../src/ui/icons.gen';
import { PROPS, propBox } from '../../src/world/props';
import { SKUPINY_U, STUPNE_U, ULICE, DLAZBY } from '../../src/data/ulice';
import { postav } from '../../src/game/svet';
import { odnes } from '../../src/world/estate';
import { dropProp } from '../../src/world/estate';
import * as M from '../../src/game/mojeulice';
let zle = 0;
const chyba = (t: string) => (zle++, console.log('CHYBA ' + t));
for (const [k, d] of Object.entries(ULICE)) {
  if (!(PROPS as any)[k]) chyba('neexistuje ' + k);
  for (const [i, n] of d.c) if (!ITEMS[i] || !(n > 0)) chyba(`${k}: divná cena ${i} ${n}`);
  if (!SKUPINY_U.some(s => s[0] === d.g)) chyba(k + ': bez skupiny');
}
for (const s of SKUPINY_U) {
  if (!(IC as any)[s[2]]) chyba('ikona ' + s[2]);
  if (!Object.values(ULICE).some(d => d.g === s[0] && !d.od)) chyba(s[1] + ': na začátku nic');
}
// každý stupeň jde dosáhnout jen z toho, co už je odemčené
STUPNE_U.forEach(([n], i) => {
  if (!i) return;
  const max = Object.entries(ULICE).reduce((a, [k, d]) => a + ((d.od || 0) < i ? (DLAZBY.has(k) ? d.b * 24 : d.b * 1.75) : 0), 0);
  if (max < n * 1.25) chyba(`stupeň ${i} chce ${n}, odemčené dá nejvýš ${max}`);
  else console.log(`stupeň ${i}: chce ${n}, jde mít ${Math.round(max)}`);
});
for (const [id, seed] of [
  ['vorkuta', 5],
  ['tula', 9],
  ['jakutsk', 3]
] as [string, number][]) {
  if (!MESTO[id]) {
    chyba('město ' + id);
    continue;
  }
  setS({ cities: {}, city: id, seed: 1, zna: [], stats: {}, moc: undefined } as any);
  const c: any = {
      ...{ id, seed, danger: 2, biome: 'tajga', kraj: MESTO[id].kraj, base: { b: -1, sec: 0, floor: 0, flat: 0 }, own: [], houses: {}, doors: {} },
      ...{ boxes: {}, dead: {}, seen: '', stations: { kamna: 1 }, puts: {}, crew: [], day: 20, trail: [], tips: [], news: [], raid: 0, met: {} }
    },
    // kde se bydlí, vybere uvod; stačí první vchod
    E0 =
      (setS(
        newSave(
          { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'jih', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } } as any,
          7,
          id,
          c
        )
      ),
      postav(c, true));
  if (c.base.b < 0) c.base = { b: E0.entries[0].b, sec: E0.entries[0].sec, floor: 0, flat: 1 };
  c.lidi = 20;
  c.houses[c.base.b + '/' + c.base.sec] = { el: 1, top: 1 };
  const E = postav(c, true),
    o = M.dvereU(c, E)!,
    G: any = {
      c,
      city: E,
      me: { x: o[0], z: o[1] },
      units: [],
      view: { rechunk() {} },
      outLamps() {},
      bezDvora: (f: any) => f(),
      count: (i: string) => has(S.store, i),
      can: (L: [string, number][]) => L.every(([i, n]) => has(S.store, i) >= n),
      pay: (L: [string, number][]) => L.forEach(([i, n]) => (S.store.find(s => s.i === i)!.n -= n)),
      dropProp: (i: number) => {
        const p = E.props[i];
        dropProp(E, i);
        return () => (p.off = false);
      }
    };
  S.store = Object.keys(ITEMS).map(i => mk(i, 2000));
  let stoji = 0;
  for (const k of Object.keys(ULICE)) {
    let ok = false;
    for (let r = 2; r < 40 && !ok; r++)
      for (let i = -r; i <= r && !ok; i++)
        for (const [a, b] of [
          [i, r],
          [r, i],
          [i, -r],
          [-r, i]
        ]) {
          const q = propBox({ k: k as any, x: 0, z: 0, ry: 0 }),
            x = Math.round(o[0] + a) + (q.w % 2) / 2,
            z = Math.round(o[1] + b) + (q.h % 2) / 2;
          if (M.smiU(G, k as any, x, z, 0) || M.zahradi(G, k as any, x, z, 0)) continue;
          const pred = JSON.stringify(ULICE[k].c.map(([i]) => has(S.store, i)));
          if (!M.polozU(G, { k: k as any, seed: 5, novy: true }, x, z, 0)) chyba(k + ': nešlo položit');
          // zvednout, rozebrat, a musí být zpátky přesně tolik, kolik stálo
          const p = E.props.at(-1)!,
            v = M.zvedniU(G, p)!;
          M.rozeberU(G, v);
          if (JSON.stringify(ULICE[k].c.map(([i]) => has(S.store, i))) !== pred) chyba(k + ': rozebráním se materiál změnil');
          M.polozU(G, { k: k as any, seed: 5, novy: true }, x, z, 0);
          ok = true;
          stoji++;
          break;
        }
    if (!ok) chyba(`${id}: ${k} se před dům nevejde`);
  }
  // co patřilo městu, to se nesmí rozebrat dráž, než kolik z toho je
  const m = E.props.find(p => !p.ul && !p.okl && M.jdeZvednout(p));
  if (m) {
    const v = M.zvedniU(G, m)!;
    if (JSON.stringify(M.zbudeU(v)) !== JSON.stringify(UKLID[m.k])) chyba(m.k + ' z města vynáší');
    M.vratU(G, v);
    if (m.off) chyba(m.k + ' se nevrátila');
  }
  const F = postav(c, true);
  odnes(F, c.gone || {});
  const zpet = F.props.filter(p => p.ul && !p.off);
  if (zpet.length !== stoji) chyba(`${id}: po načtení stojí ${zpet.length} z ${stoji}`);
  const B = postav({ ...c, ulice: [] }, true);
  for (const s of M.kamU(F)) {
    const d = [B, F].map(E => {
      const k = (E.lvl.path(o, s, { near: true, max: 60000 }) || []).at(-1) || o;
      return Math.hypot(k[0] - s[0], k[1] - s[1]);
    });
    if (d[1] > d[0] + 3) chyba(`${id}: od domu se nedá odejít k ${s}`);
  }
  console.log(`${id}: ${stoji} věcí, krása ${M.krasa(c)}, stupeň ${M.stupenU(c)}`);
}
console.log(zle ? `chyb: ${zle}` : 'ulice v pořádku');
if (zle) process.exitCode = 1;

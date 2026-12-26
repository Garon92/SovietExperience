// Jiné začátky: v každém kraji, kde jdou vybrat, stojí místo, dá se projít od začátku do konce a všechno, co se dá odvézt, existuje.
import { velikost, zapomen } from '../../src/game/mesto';
import { S, setS, newSave } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { KROKY, PRIH_Z, ZACATKY, rodZ } from '../../src/data/zacatky';
import { KRAJ } from '../../src/data/kraje';
import { misto } from '../../src/data/mista';
import { IC } from '../../src/ui/icons.gen';
import { postav } from '../../src/game/svet';
import { Floor } from '../../src/world/interior';
import { vBloku, zalozZac } from '../../src/game/zacatky';
import type { P2 } from '../../src/world/level';

const obec = (id: string, seed: number, kr: string): any => ({
  ...{ id, seed, gen: 2, danger: 1, biome: KRAJ[kr].biome, kraj: kr, base: { b: 0, sec: 0, floor: 0, flat: 0 }, own: ['b0'], houses: {}, doors: {} },
  ...{ boxes: {}, dead: {}, seen: '', stations: {}, puts: {}, crew: [], day: 1, trail: [], tips: [], news: [], raid: 0, met: {} }
});
zapomen.nove = (id: string, seed: number, _d: number, m: any) => ({ ...obec(id, seed, m.kraj), vel: velikost(m) });
let zle = 0;
const ok = (o: string, b: boolean, t = '') => {
  if (!b) zle = process.exitCode = 1;
  if (!b || t) console.log(b ? '  ok   ' : 'CHYBA  ', o, t);
};
const ikona = (i: string) => !!(IC as any)[i];
for (const z of ZACATKY) {
  ok(`${z.id}: ikona`, ikona(z.ic));
  ok(`${z.id}: je z čeho vybírat`, z.L.length > z.n);
  for (const n of z.L) {
    ok(`${z.id}/${n.id}: ikona ${n.ic}`, ikona(n.ic));
    for (const [i, k] of n.da) ok(`${z.id}/${n.id}: ${i}`, !!ITEMS[i] && k > 0);
  }
  // co se dá odvézt, má mít podobnou cenu, ať není jedna volba jasná
  const c = z.L.map(n => n.da.reduce((a, [i, k]) => a + ITEMS[i].val * k * (ITEMS[i].stack && ITEMS[i].cat === 'naboje' ? ITEMS[i].stack! : 1), 0));
  ok(`${z.id}: ceny`, true, z.L.map((n, i) => n.id + ' ' + Math.round(c[i])).join(', '));
  for (const k of KROKY[z.id]) ok(`${z.id}/${k.id}: ikona ${k.ic}`, ikona(k.ic));
}
for (const [id, p] of Object.entries(PRIH_Z)) {
  ok(`${id}: ikona`, ikona(p.ic));
  for (const o of p.o)
    for (const x of [o.ok, o.no]) {
      if (!x) continue;
      ok(`${id}: rod`, !/[{|}]/.test(rodZ(x.t, true) + rodZ(x.t, false) + rodZ(o.cs, true)), '');
      for (const [i] of x.skl || []) ok(`${id}: ${i}`, !!ITEMS[i]);
    }
}
let mist = 0;
for (const z of ZACATKY)
  for (const kr of z.kr)
    for (const seed of [3, 777]) {
      const m = KRAJ[kr].start;
      setS({ cities: {}, city: m, seed, zna: [], stats: {}, moc: undefined } as any);
      const c = obec(m, seed, kr);
      ok(`${kr}: město ${m}`, !!MESTO[m]);
      setS(
        newSave(
          { name: 'T', cls: 'hornik', zena: false, tvar: {}, rod: kr, str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } } as any,
          seed,
          m,
          c
        )
      );
      zalozZac(z.id);
      const kde = `${z.id}/${kr}/${seed}`;
      ok(`${kde}: založeno`, !!S.prolog && S.city === S.prolog.m && !!misto(S.city));
      if (!S.prolog) continue;
      mist++;
      const E = postav(S.cities[S.city]);
      ok(`${kde}: místa`, !!E.zac, E.zac ? '' : `${E.w}×${E.h} ${E.blds.length}`);
      if (!E.zac) continue;
      const st = (E.zac?.od || E.zac?.dvur || E.start)!.map(Math.floor) as P2,
        D = E.lvl.dosah(...st),
        blizko = (p: P2) => {
          for (let r = 0; r < 4; r++)
            for (let x = p[0] - r; x <= p[0] + r; x++)
              for (let y = p[1] - r; y <= p[1] + r; y++)
                if (E.lvl.in(Math.floor(x), Math.floor(y)) && D[E.lvl.i(Math.floor(x), Math.floor(y))]) return true;
          return false;
        };
      if (z.id !== 'vezeni') for (const k of KROKY[z.id]) ok(`${kde}: ${k.id}`, !!E.zac?.[k.b] && blizko(E.zac[k.b]));
      else {
        ok(`${kde}: brána`, !!E.zac?.brana && blizko(E.zac.brana));
        const b = E.blds.find(b => b.kind === 'veznice')!;
        ok(`${kde}: blok`, !!b);
        const V = [1, 0].map(f => vBloku(new Floor(b, 0, f, seed, { kraj: kr } as any)));
        for (const k of KROKY.vezeni.slice(0, 4))
          ok(
            `${kde}: ${k.id}`,
            V.some(v => !!v?.[k.b])
          );
      }
    }
console.log(zle ? 'neprošlo' : `v pořádku, ${mist} míst`);

// Ložiska na plánu města: každé, které v ulicích leží, je i na plánu, ví se, co dává, a dá se k němu dojít.
// Co karta slibuje o rypadle, to platí i na dvoře.
import { MESTO } from '../../src/data/cities';
import { KOPANI, LOZ_BARVA, LOZ_CS, type Lozisko } from '../../src/data/vyroba';
import { cestaK, dojdiKNalozisti, naloziste, rypadloTx, rypadloU } from '../../src/game/naloziste';
import { ITEMS } from '../../src/data/items';
import { hk } from '../../src/game/game';
import { konec, nova, over } from './svet';

let n = 0,
  vad = 0,
  bez = 0;
const zle = (t: string) => void (vad++ < 15 && over(false, t));
/** Dovolí dvůr k haldě postavit rypadlo? Ptá se přímo pravidel stavění; co jde uklidit, to nepřekáží. */
const stoji = (G: any, h: { x: number; z: number }): boolean => {
  const Y = G.yard,
    dum = (x: number, z: number) =>
      G.city.blds.some((b: any) => x >= b.x && z >= b.z && x < b.x + (b.dir ? b.D : b.L) && z < b.z + (b.dir ? b.L : b.D)),
    [w, d] = Y.size('rypadlo');
  for (let z = h.z - d; z <= h.z + 3; z++)
    for (let x = h.x - w; x <= h.x + 3; x++) {
      const t = Y.why(
        'rypadlo',
        x,
        z,
        0,
        () => true,
        (a: number, b: number) => !dum(a, b)
      );
      if (!t || t.includes('průchod') || t.includes('vchod')) return true;
    }
  return false;
};
const ziskej = (G: any, e: { b: number; sec: number }) => (
  (G.c.houses[hk(e.b, e.sec)] = { rules: [], known: true, klid: 90, mine: true }),
  G.yard.setZone()
);
const ids = Object.keys(MESTO),
  kus = process.env.CAST?.split('/').map(Number);
for (const [q, id] of ids.entries()) {
  if (kus && q % kus[1] !== kus[0] - 1) continue;
  const { G } = nova(id, 4242 + q),
    L = naloziste(G),
    H = G.city.heaps,
    e0 = G.city.entries.find((e: any) => e.b === G.c.base.b && e.sec === G.c.base.sec) || G.city.entries[0];
  if (L.length !== H.length) zle(`${id}: na plánu je ${L.length} ložisek z ${H.length}`);
  for (const [i, l] of L.entries()) {
    n++;
    const k = l.h.k as Lozisko,
      kde = `${id} ${k} ${l.h.x},${l.h.z}`;
    if (l.p[0] !== H[i].x + 1.5 || l.p[1] !== H[i].z + 1.5) zle(`${kde}: značka není uprostřed haldy`);
    if (!LOZ_CS[k] || !l.cs || l.cs === 'Halda') zle(`${kde}: nemá jméno`);
    if (!LOZ_BARVA[k]) zle(`${kde}: nemá barvu`);
    if (!KOPANI[k]?.[0].length || KOPANI[k][0].some(([i]) => !ITEMS[i])) zle(`${kde}: není vidět, co dává`);
    if (e0 && !cestaK(G, e0.out, l.h)) zle(`${kde}: od domova se k němu nedá dojít`);
    // o rypadle se říká totéž, co hra dovolí
    const { moje, en } = rypadloU(G, l.h);
    if (!en) bez++;
    if (moje && !stoji(G, l.h)) zle(`${kde}: karta slibuje rypadlo hned, ale dvůr sem nesahá`);
    if (en && !moje) {
      const ma = G.haldyU(en.b, en.sec).some((h: any) => h.k === k);
      if (!ma) zle(`${kde}: karta posílá ke vchodu, od kterého se sem nedosáhne`);
      if (i % 4 === q % 4) {
        // doopravdy ho získá, zkusí to a zase vrátí
        const pred = { ...G.c.houses },
          ul = G.c.ulicky;
        ziskej(G, en);
        if (!stoji(G, l.h)) zle(`${kde}: vchod z karty hráč získal a rypadlo sem stejně nejde`);
        G.c.houses = pred;
        G.c.ulicky = ul;
        (G.yard as any).setZone();
      }
    }
  }
  // kdo má všechny domy okolo, ten může ke každému ložisku, i uprostřed náměstí
  for (const e of G.city.entries) G.c.houses[hk(e.b, e.sec)] = { rules: [], known: true, klid: 90, mine: true } as any;
  (G.yard as any).setZone();
  for (const h of H) if (!stoji(G, h)) zle(`${id} ${h.k} ${h.x},${h.z}: všechny domy jsou hráče a rypadlo sem nejde`);
}
// kdo získá vchod z karty, ten sem rypadlo opravdu postaví
{
  const { G } = nova('norilsk', 777),
    l = naloziste(G).find(l => !rypadloU(G, l.h).moje && rypadloU(G, l.h).en)!;
  const en = rypadloU(G, l.h).en!;
  over(/potřebuješ vchod/.test(rypadloTx(G, l)), 'cizí dvůr: karta řekne, který vchod je potřeba');
  ziskej(G, en);
  over(rypadloU(G, l.h).moje && /můžeš postavit/.test(rypadloTx(G, l)), 'po získání vchodu jde rypadlo postavit hned');
  (G.yard as any).y.m.push({ id: 991, k: 'rypadlo', x: l.h.x + 3, z: l.h.z, r: 0, hp: 9 });
  over(
    naloziste(G).find(q => q.h === l.h)!.kope &&
      /Kope tu/.test(
        rypadloTx(
          G,
          naloziste(G).find(q => q.h === l.h)!
        )
      ),
    'u svého rypadla karta řekne, že tu kope'
  );
}
// rozbité, porouchané nebo stojící rypadlo nekope a karta to řekne. První rypadlo hráč dostane rozbité na každém začátku
{
  let zac = 0,
    lze = 0;
  for (const [i, id] of Object.keys(MESTO).entries()) {
    if (i % 7) continue;
    const { G } = nova(id, 777);
    if (!naloziste(G).some(l => l.m)) (G.yard as any).starter();
    for (const l of naloziste(G)) {
      if (!l.m) continue;
      zac++;
      if (l.m.hp <= 0 && (l.kope || !/rozbité/.test(rypadloTx(G, l)))) lze++;
      l.m.hp = 9;
      const c = naloziste(G).find(q => q.h === l.h)!;
      if (!c.kope || !/^Kope tu/.test(rypadloTx(G, c, ['Jede', 'ok']))) lze++;
      for (const s of [
        ['Nejde proud', 'no'],
        ['Čeká: plno', 'ok'],
        ['Vypnuté', 'no']
      ] as [string, 'ok' | 'no'][])
        if (/^Kope tu/.test(rypadloTx(G, c, s)) || !rypadloTx(G, c, s).includes(s[0])) lze++;
      l.m.po = 'krysy' as any;
      const r = naloziste(G).find(q => q.h === l.h)!;
      if (r.kope || /^Kope tu/.test(rypadloTx(G, r))) lze++;
    }
  }
  over(zac > 10, `rypadel ze začátku: ${zac}`);
  over(!lze, `karta netvrdí, že stojící rypadlo kope (${lze}×)`);
}
// Dojít a Běžet vede až na dosah
{
  const { G } = nova('inta', 777),
    l = naloziste(G).at(-1)!;
  let kam: any, jak: any;
  G.floor = null;
  G.act = (T: any, near: any, _f: any, beh: any) => ((kam = T), (jak = [near, beh]));
  dojdiKNalozisti(G, l.h, true);
  over(kam?.length === 9 && kam.every(([x, z]: number[]) => x >= l.h.x && x < l.h.x + 3 && z >= l.h.z && z < l.h.z + 3), 'cesta míří k haldě');
  over(jak?.[0] === true && jak?.[1] === true, 'Běžet opravdu běží');
}
over(!vad, `${n} ložisek ve městech${vad ? `, ${vad} vad` : ''}`);
over(bez < 3, `rypadlo nedosáhne jen k výjimkám: ${bez} z ${n}`);
konec();

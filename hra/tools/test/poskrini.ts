// Byt se přestaví a skříň, do které hráč něco dal, zmizí: věci v něm zůstanou, jsou na dosah a plán k nim dovede.
// Cizí věci, které ležely vedle nich, si hráč tímhle nepřivlastní.
import { S, add, mk } from '../../src/core/state';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { MISTA, type DruhMista } from '../../src/data/vzpominky';
import { Game } from '../../src/game/game';
import { dojdi, mista } from '../../src/game/misto';
import { HROMADKA, odlozeno, zapis, zbylePoSkrinich } from '../../src/game/odlozene';
import { verejneByty } from '../../src/game/vzpominky';
import { Floor } from '../../src/world/interior';
import { obytny } from '../../src/world/domy';
import { bez, konec, nova, over } from './svet';

let hromadek = 0,
  veSkrini = 0,
  staveb = 0;
const kusu = (L: any[] | undefined, i: string) => (L || []).reduce((a, s) => a + (s.i === i ? s.n : 0), 0);
for (const { start: id } of KRAJE_SVAZU) {
  const { G } = nova(id, 4242) as any,
    c = G.c;
  Object.assign(G, {
    sacks: [],
    bags: (Game.prototype as any).bags,
    drop: (Game.prototype as any).drop,
    e: G.e || {},
    world: { add: bez },
    cekaji: () => false
  });
  const domy = G.city.blds.filter((b: any) => obytny(b) && b.floors > 1 && b.id !== c.base.b).slice(0, 3);
  for (const B of domy)
    // „jinak“: byt zařídil někdo jiný, třeba navrátilec, a veřejný není
    for (const m of [...Object.keys(MISTA), 'jinak'] as DruhMista[])
      for (const n of [1, 2]) {
        const f = 1,
          s = 0,
          kdo = `${id}, dům ${B.id}, byt ${n}, ${m}`,
          patro = (misto?: string) =>
            new Floor(B, s, f, c.seed, {
              kraj: c.kraj,
              gone: { ['byt|' + [B.id, s, f, n].join('/')]: 1 },
              misto: (q: number) => (q === n ? misto : undefined)
            } as any),
          F0 = patro(m === ('jinak' as any) ? 'klub' : undefined),
          byla = F0.lvl.boxes.filter((b: any) => b.room != null && F0.rooms[b.room].flat === n);
        if (byla.length < 2) {
          F0.dispose();
          continue;
        }
        Object.assign(c, { boxes: {}, odl: undefined, odlM: undefined });
        // ve třech skříních: v první něco leželo už před ním, třetí si jen prohlédl
        const [A, D, E] = [byla[0], byla.at(-1)!, byla[1]];
        c.boxes[A.id] = [mk('sul', 3), mk('chleb', 2)];
        add(c.boxes[A.id], mk('chleb', 5));
        zapis(c, A.id, mk('chleb', 5));
        if (D !== A) {
          c.boxes[D.id] = [mk('tusonka', 4)];
          zapis(c, D.id, mk('tusonka', 4));
        }
        if (E !== D && E !== A) c.boxes[E.id] = [mk('hrebiky', 6)];
        const F = patro(m === ('jinak' as any) ? undefined : m);
        G.floor = F;
        G.lvl = F.lvl;
        verejneByty(G, F);
        const novych = zbylePoSkrinich(G, F);
        const od = F.down?.at || F.up?.at || F.exit[1];
        [G.me.x, G.me.z] = od;
        const O = odlozeno(c),
          moje = O.flatMap(q => q.L);
        over(kusu(moje, 'chleb') === 5 && (D === A || kusu(moje, 'tusonka') === 4), `${kdo}: na plánu je ${moje.map(s => s.i + s.n)}`);
        over(!kusu(moje, 'sul') && !kusu(moje, 'hrebiky'), `${kdo}: cizí věci se počítají za hráčovy`);
        const klice = [...(O[0]?.v?.values() || [])].flat();
        over(klice.length > 0, `${kdo}: plán neví, kde to je`);
        for (const k of klice) {
          const b = F.lvl.boxes.find((b: any) => b.id === k);
          over(!!b && !!c.boxes[k]?.length, `${kdo}: ${k} na patře není`);
          if (!b) continue;
          if (k.startsWith('pytel')) {
            hromadek++;
            over(
              k.split('|')[3] === HROMADKA && F.rooms[F.map[F.lvl.i(b.x, b.z)]]?.flat === n && +k.split('|')[4] === n,
              `${kdo}: hromádka leží mimo byt`
            );
            over(!!F.lvl.path(od, [b.x, b.z], { near: true, shut: 2 }), `${kdo}: k hromádce se nedá dojít`);
          } else veSkrini++;
        }
        over(
          novych === klice.filter(k => k.startsWith('pytel') && k.endsWith('|' + n)).length || novych > 1,
          `${kdo}: hromádek ${novych}, na plánu ${klice}`
        );
        // kliknutí na značku vede ke skutečné skříni nebo hromádce
        let cil = '';
        G.search = (b: any) => void (cil = b.id);
        const bod = mista(G).find((x: any) => x.id === 'odl0');
        over(!!bod, `${kdo}: značka na plánu chybí`);
        if (bod) dojdi(G, bod.id, false);
        over(klice.includes(cil), `${kdo}: značka vede k ${cil || 'ničemu'}`);
        // podruhé už se nic nepřesouvá
        const pred = JSON.stringify(c.boxes);
        verejneByty(G, F);
        over(zbylePoSkrinich(G, F) === 0 && JSON.stringify(c.boxes) === pred, `${kdo}: při druhém vstupu se věci zase stěhují`);
        staveb++;
        F.dispose();
        F0.dispose();
      }
  G.floor = null;
  G.lvl = G.city.lvl;
}
over(staveb > 200 && hromadek > 20 && veSkrini > 100, `přestaveb ${staveb}, na zemi ${hromadek}, ve skříni ${veSkrini}`);
console.log(`přestaveb ${staveb}, na zemi ${hromadek}, ve skříni ${veSkrini}`);
void S;
konec();

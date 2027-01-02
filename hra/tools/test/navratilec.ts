// Kdo se za splněný lístek vrátí do města, dostane byt, kde se dá bydlet: ne mezi stroji v hale, ne u cizích lidí, a městu kvůli němu
// neubude místo pro ostatní. Do tvého domu jde, jen když jinde nic není.
import { S, kusy } from '../../src/core/state';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { Game } from '../../src/game/game';
import { zapisDobro } from '../../src/game/oziveni';
import { bydli, mista, obyvane, patraHaly, prepocti, proNavrat } from '../../src/game/obyvatele';
import { cenaPatra, dalsiPatro, pridejPatro } from '../../src/game/tovarna';
import { SPD } from '../../src/game/units';
import { bytyPatra, obytny } from '../../src/world/domy';
import { skorapka } from '../../src/world/domy3d';
import { konec, nova, over } from './svet';

SPD.sim = true as any;
let plnych = 0,
  hal = 0,
  jenTvuj = 0;
for (const { start: m } of KRAJE_SVAZU) {
  const { G } = nova(m, 4242) as any,
    c = G.c;
  G.cekaji = () => false;
  G.lvl = G.city.lvl;
  const nast = G.city.props.find((p: any) => p.k === 'nastenka' && !p.off);
  if (!nast) continue;
  const E = G.city.entries
    .filter((e: any) => {
      const b = G.city.blds[e.b],
        h = b.top?.[e.sec] ?? b.floors;
      return obytny(b) && h >= 2 && h <= 6 && e.b !== c.base.b && !b.name;
    })
    .sort((a: any, b: any) => Math.hypot(nast.x - a.out[0], nast.z - a.out[1]) - Math.hypot(nast.x - b.out[0], nast.z - b.out[1]))[0];
  if (!E) continue;
  const d = `${E.b}/${E.sec}`;
  Object.assign(G.me, { x: E.out[0], z: E.out[1] });
  const okna = new Set(
    G.city.blds.filter(obytny).flatMap((b: any) => skorapka(b, false).wins.map((w: any) => [b.id, w.sec, w.floor, w.flat].join('/')))
  );
  G.view.okna = () => okna;
  G.occ = Game.prototype.occ;
  const cisto = () => Object.assign(c, { dobro: [], vzp: {}, adr: {}, dobB: [], tips: [] }),
    /** kam by se vrátilo čtyřicet různých lidí, každý jako první */ kam = (co: (k: string, id: string) => void) => {
      for (let i = 0; i < 40; i++) {
        cisto();
        zapisDobro(G, { id: 'n' + i, k: i % 2 ? 'sezen' : 'zabij', i: 'drevo', n: 3, od: 'Kdosi', r: [], h: 0 } as any);
        co(c.dobro[0]?.[0] || '', 'n' + i);
      }
      cisto();
    };
  // ——— plný dům: nikdo nikomu nesedí v kuchyni a místo nezmizí ———
  c.houses[d] = { mine: true, klid: 95, el: 3, top: 3 };
  S.vyz.push('haly');
  prepocti(G);
  c.lidi = mista(c);
  const kap = mista(c),
    plno = new Set(obyvane(G));
  over(plno.size > 1, `${m}: dům není plný`);
  kam((k, id) => {
    over(!!k, `${m} ${id}: nevrátil se nikam`);
    over(!plno.has(k), `${m} ${id}: nastěhoval se k někomu, ${k}`);
    prepocti(G);
    over(mista(c) === kap, `${m} ${id}: místa k bydlení ${kap} → ${mista(c)}`);
    plnych++;
  });
  // ——— prázdný dům: počítá se s ním pro lidi, co teprve přijdou ———
  c.lidi = 0;
  prepocti(G);
  kam((k, id) => {
    prepocti(G);
    over(mista(c) === kap, `${m} ${id}: prázdný dům přišel o byt, ${kap} → ${mista(c)}`);
  });
  // ——— samá hala: mezi stroji se nebydlí ———
  for (let i = 0; i < 6 && dalsiPatro(G, d) >= 0; i++) {
    S.store = cenaPatra(c.haly?.[d]).map(([a, b]: [string, number]) => kusy(a, b));
    over(pridejPatro(G, d) >= 0, `${m}: hala nejde postavit`);
  }
  const H = patraHaly(G, d);
  over(H.length > 1, `${m}: hala nemá patra`);
  kam((k, id) => {
    over(!(k.startsWith(d + '/') && H.includes(+k.split('/')[2])), `${m} ${id}: bydlí mezi stroji, ${k}`);
    hal++;
  });
  // ——— jiný dům tu není: pustíš ho k sobě, ale ne do haly a ne k někomu ———
  const B = G.city.blds[E.b],
    vse = G.city.entries;
  delete c.haly;
  prepocti(G);
  G.city.entries = [E];
  c.lidi = 3;
  kam((k, id) => {
    over(k.startsWith(d + '/') && proNavrat(G, k) === '', `${m} ${id}: jediný dům, a vrátil se do „${k}“`);
    jenTvuj++;
  });
  kam(k => over(!bydli(G, k) || c.adr?.[k], `${m}: bydlí s ním i jiní`));
  c.lidi = mista(c);
  obyvane(G);
  kam((k, id) => over(!k, `${m} ${id}: všude plno, a přesto se nastěhoval do ${k}`));
  over(bytyPatra(B, E.sec, 0).length > 0, `${m}: dům bez bytů`);
  G.city.entries = vse;
}
over(plnych > 400 && hal > 400 && jenTvuj > 300, `málo případů: ${[plnych, hal, jenTvuj]}`);
konec();

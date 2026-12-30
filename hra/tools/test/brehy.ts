// U vody a v zápisníku: v ledu je kanál, kudy se pluje, přes zábradlí mostu se na led nechodí, pod jeřábem se projde a loďky
// leží u vody. Rada, kde něco hledat, vede jen tam, kde to v tomhle kraji opravdu bývá.
import { konec, nova, over } from './svet';
import { S, cityS } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { KRAJE } from '../../src/data/kraje';
import { ITEMS } from '../../src/data/items';
import { VYSTAVISTE } from '../../src/data/moskva';
import { RECEPTY, nutne } from '../../src/data/kraft';
import { odkudJe, sanceV, TRUHLY, UMENI } from '../../src/data/odkud';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { mista } from '../../src/game/misto';
import { delat } from '../../src/game/venku';
import { znaSlabinu } from '../../src/game/combat';
import { poVode, pristav, vyplouva } from '../../src/game/doprava';
import * as TR from '../../src/game/trasy';
import { mostyU, type Estate } from '../../src/world/estate';
import { propBox } from '../../src/world/props';
import type { P2 } from '../../src/world/level';

const { G } = nova('vorkuta', 4242);
const vodaU = (E: Estate, x: number, z: number) =>
  Math.min(1e9, ...[...(E.voda || []), ...(E.melko || [])].map(q => Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - z, 0, z - q[3]))));

// ═════════ přístavy v ledu ═════════
let kanalu = 0,
  jerabu = 0,
  mostu = 0,
  zimnich = 0;
for (const den of [4, 11, 18, 25]) {
  S.t = den * 1440 + 720;
  for (const id of Object.keys(MESTO).filter(pristav)) {
    const E = postav(nove(id)),
      L = E.lvl,
      pluje = Object.keys(MESTO).some(k => k !== id && pristav(k) && poVode(id, k));
    if (pluje) over(vyplouva(id), `${id}, den ${den}: loď odtud jede, ale kanál se nepočítá`);
    if (!E.led) {
      over(!E.kanal, `${id}: v létě není do čeho kanál prorazit`);
      continue;
    }
    if (!pluje) continue;
    kanalu++;
    over(E.kanal?.length, `${id}, den ${den}: loď pluje a voda je celá pod ledem`);
    if (!E.kanal || !E.kot) continue;
    const D = L.dosah(...(E.start as P2)),
      [mx, mz] = E.kot.p.map(Math.floor);
    over(D[L.i(mx, mz)], `${id}: k molu se nedá dojít`);
    for (const s of E.kot.stani) over(!L.free(Math.floor(s.x), Math.floor(s.z)), `${id}: u mola se místo lodi stojí na vodě`);
    // po vodě se nechodí, jen po molu
    const molo = E.props.filter(p => (p.k as string) === 'molo').map(p => propBox(p));
    let volnych = 0;
    for (const [a, b, c, d] of E.kanal)
      for (let z = Math.floor(b); z < d; z++)
        for (let x = Math.floor(a); x < c; x++)
          if (L.in(x, z) && L.free(x, z) && !molo.some(m => x >= m.x && x < m.x + m.w && z >= m.z && z < m.z + m.h)) volnych++;
    over(!volnych, `${id}: po volné vodě se dá chodit (${volnych} polí)`);
  }
}
over(kanalu > 40, `vzorek kanálů je malý: ${kanalu}`);

// ═════════ mosty a jeřáby ═════════
S.t = 4 * 1440 + 720;
for (const id of Object.keys(MESTO)) {
  const E = postav(nove(id)),
    L = E.lvl;
  for (const m of mostyU(E)) {
    mostu++;
    const z = Math.round((m.z0 + m.z1) / 2);
    for (const [x, dx] of [
      [Math.round(m.x0), -1],
      [Math.round(m.x1) - 1, 1]
    ])
      for (let k = Math.round(m.z0) + 1; k < Math.round(m.z1); k++) over(!L.step(x, k, dx, 0), `${id}: zábradlím mostu se projde na ${x}, ${k}`);
    // po mostě samotném se chodí dál
    const pres = L.path([Math.round((m.x0 + m.x1) / 2), Math.round(m.z0) - 2], [Math.round((m.x0 + m.x1) / 2), Math.round(m.z1) + 1], {
      near: true,
      max: 60000
    });
    over(pres && pres.length < m.z1 - m.z0 + 14, `${id}: přes most se nepřejde rovně`);
    if (!E.led) continue;
    zimnich++;
    // na led se dojde po břehu kolem konce zábradlí
    const led = [Math.round(m.x0) - 3, z] as P2;
    if (L.free(...led)) over(L.dosah(...(E.start as P2))[L.i(...led)], `${id}: na led u mostu se nedá dojít vůbec`);
  }
  for (const p of E.props.filter(p => (p.k as string) === 'jerab')) {
    jerabu++;
    const { x, z, w, h } = propBox(p);
    for (const [a, b] of [
      [x, z],
      [x + w - 1, z],
      [x, z + h - 1],
      [x + w - 1, z + h - 1]
    ])
      over(!L.free(a, b), `${id}: noha jeřábu je průchozí`);
    let volno = true;
    for (let j = z; j < z + h; j++) volno &&= L.free(x + (w >> 1), j);
    over(volno, `${id}: pod jeřábem na ${x}, ${z} se neprojde`);
  }
}
over(mostu > 25 && zimnich > 8, `vzorek mostů je malý: ${mostu}, v zimě ${zimnich}`);
over(jerabu > 100, `vzorek jeřábů je malý: ${jerabu}`);

// ═════════ Moskva: lodě a výstaviště ═════════
for (const den of [4, 18]) {
  S.t = den * 1440 + 720;
  const E = postav(nove('moskva#3')),
    lode = E.props.filter(p => ['lodka', 'barka'].includes(p.k as string)),
    vody = lode.filter(p => vodaU(E, p.x, p.z) < 0.5);
  over(vody.length >= 8, `Kotělníky, den ${den}: ve vodě je jen ${vody.length} lodí z ${lode.length}`);
  over(lode.length - vody.length <= 5, `Kotělníky: na suchu leží ${lode.length - vody.length} lodí`);
  for (const p of lode)
    if (vodaU(E, p.x, p.z) > 0.5)
      over(!E.roads.some(r => p.x > r[0] && p.x < r[2] && p.z > r[1] && p.z < r[3]), `Kotělníky: loďka leží na silnici ${p.x}, ${p.z}`);
  // lávkami se projde, žádná loďka na nich neleží
  for (const [a, b, c, d] of E.lavky || [])
    over(!lode.some(p => p.x + 0.9 > a && p.x - 0.9 < c && p.z + 0.4 > b && p.z - 0.4 < d), `Kotělníky: loďka na lávce ${a}, ${b}`);
}
{
  const c = (S.cities[VYSTAVISTE] ||= nove(VYSTAVISTE)),
    E = postav(c),
    D = E.lvl.dosah(...(E.start as P2)),
    H = { ...G, city: E, c, vozy: null } as any,
    P = mista(H).filter(m => m.id.startsWith('pav'));
  over(E.vyst && P.length === E.vyst.pav.length && P.length === 14, `na plánku výstaviště je ${P.length} pavilonů ze 14`);
  over(new Set(P.map(p => p.cs)).size === 14, 'dva pavilony se jmenují stejně');
  for (const m of P)
    over(
      [m.p, [m.p[0] + 1, m.p[1]], [m.p[0], m.p[1] + 1], [m.p[0] - 1, m.p[1]], [m.p[0], m.p[1] - 1]].some(([x, z]) => D[E.lvl.i(x, z)]),
      `k pavilonu ${m.cs} se nedojde`
    );
  const ex = E.props.filter(p => p.expo);
  over(ex.length === 14, `vystavených kusů je ${ex.length}`);
  for (const p of ex) over(!(delat(p as any)?.dny && delat(p as any)?.da), `z vystaveného kusu ${p.k} se dá brát pořád dokola`);
}

// ═════════ zápisník: rada vede tam, kde to bývá ═════════
const HRA = G as any,
  kraj0 = cityS().kraj;
let rad = 0;
for (const { id: kraj } of KRAJE) {
  cityS().kraj = kraj;
  HRA.floor = null;
  for (const tbl of Object.keys(TRUHLY)) {
    const bylo = new Map<string, number>();
    let kusu = 0;
    for (let i = 0; i < 260; i++)
      for (const s of HRA.roll({ id: 'zk' + i, tbl, kind: 'skrin', x: 0, z: 0, w: 1, d: 1, seed: i, cs: '' }))
        (bylo.set(s.i, (bylo.get(s.i) || 0) + 1), kusu++);
    for (const i of Object.keys(ITEMS)) {
      const p = sanceV(i, tbl, kraj);
      // čeho má být ve skříni hodně, to tam za stovky prohledání jednou je
      if (p * kusu > 14) (rad++, over(bylo.has(i), `${kraj}, ${tbl}: ${i} tu prý bývá (${(p * 100).toFixed(1)} %), ale z ${kusu} kusů ani jeden`));
      if (!p && (bylo.get(i) || 0) > 6) over(false, `${kraj}, ${tbl}: ${i} tu leží, a rada o tom neví`);
    }
  }
}
cityS().kraj = kraj0;
over(rad > 3000, `vzorek rad je malý: ${rad}`);

// ═════════ schopnosti mění i to, co se píše ═════════
const umel = S.umi.slice(),
  male = (i: string) => ITEMS[i].cs.toLowerCase();
for (const ma of [false, true]) {
  S.umi = ma ? [...umel, 'chePrach', ...Object.values(UMENI).map(u => u[0])] : umel.filter(u => !u.startsWith('che'));
  for (const r of RECEPTY.filter(r => ITEMS[r.out].cat === 'naboje')) {
    const z = odkudJe(r.out).find(z => z.r === r);
    if (!z) continue;
    for (const [i] of r.need)
      over(z.cs.toLowerCase().includes(male(i)) === nutne(r).some(n => n[0] === i), `${r.out}: rada ${ma ? 's umem' : 'bez umu'} nesedí na ${i}`);
  }
  for (const [i, u] of Object.entries(UMENI))
    over(odkudJe(i).some(z => z.cs === u[1]) === ma, `${i}: vlastní příprava ${ma ? 'chybí' : 'se slibuje předem'}`);
}
S.umi = [...umel.filter(u => u !== 'lecSlabina')];
S.stats['z:vlk'] = 0;
over(!znaSlabinu('vlk'), 'slabina se ví, i když na vlka hráč nenarazil');
S.umi.push('lecSlabina');
over(znaSlabinu('vlk'), 'kdo zná těla, tomu zápisník slabinu tají');
S.umi = umel;

// ═════════ mzdy řidičů ═════════
{
  const bez = S.umi.filter(u => u !== 'rizKolona');
  S.umi = bez;
  over(TR.mzdaRidice() === TR.MZDA, 'bez Kolony nebere řidič celou mzdu');
  S.umi = [...bez, 'rizKolona'];
  over(Math.abs(TR.mzdaRidice() * 3 - TR.MZDA) < 0.01, 'tři auta v koloně nestojí mzdu jednoho řidiče');
  S.umi = umel;
}
konec();

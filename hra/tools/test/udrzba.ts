// Údržba hlídá stroje kolem: závady, krysy, vodu i písek spraví sama. Kde je potřeba člověk, tam to řekne a čeká na hráče.
import { PORUCHY } from '../../src/data/poruchy';
import { OPRAVNA, VYZKUM } from '../../src/data/vyroba';
import { S, add, has, kusy } from '../../src/core/state';
import { PORUCHY_SAMY } from '../../src/game/yard';
import { porouchej } from '../../src/game/tovarna';
import { stavStroje } from '../../src/ui/stroj';
import { konec, nova, over } from './svet';

const LIDI = new Set(['stavka', 'deti', 'medved', 'kontrola', 'mina']);
function dvur() {
  const { G } = nova('vorkuta', 171995) as any;
  S.vyz = VYZKUM.map(x => x.id);
  G.isHome = () => false;
  const Y = G.yard,
    kam = (k: string, f = (_x: number, _z: number) => true): any => {
      for (let z = 1; z < Y.E.h - 5; z++) for (let x = 1; x < Y.E.w - 5; x++) if (!Y.why(k, x, z, 0) && f(x, z)) return Y.put(k, x, z, 0);
    };
  // o proud tu nejde
  Y.satM = () => 1;
  return { G, Y, kam, ui: { G } as any };
}
const stav = (ui: any, Y: any, m: any) => {
  const r = Y.rt.get(m);
  Object.assign(r, { us: r.st, um: r.miss, uv: 0 });
  return stavStroje(ui, m);
};
over(
  PORUCHY.every(p => PORUCHY_SAMY.has(p.id) !== LIDI.has(p.id)),
  `každá porucha je buď pro údržbu, nebo pro člověka: ${PORUCHY.filter(p => PORUCHY_SAMY.has(p.id) === LIDI.has(p.id)).map(p => p.id)}`
);
over(PORUCHY_SAMY.has('krysy'), 'krysy na údržbu nezbudou');
let n = 0;
for (const p of PORUCHY)
  for (const k of p.na)
    for (const [dilu, blizko] of [
      [3, true],
      [0, true],
      [3, false]
    ] as [number, boolean][]) {
      const { G, Y, kam, ui } = dvur(),
        m = kam(k);
      // co se na tenhle dvůr nevejde (voda, halda), to se zkouší jinde
      if (!m) continue;
      const [cx, cz] = Y.mid(m),
        u = kam('opravna', (x, z) => {
          const d = Math.hypot(x + 1 - cx, z + 1 - cz);
          return blizko ? d < OPRAVNA.r - 2 : d > OPRAVNA.r + 2;
        });
      if (!u) continue;
      Y.index();
      m.po = p.id;
      S.store = dilu ? [kusy('soucastky', dilu)] : [];
      u.p = 0;
      Y.run(60);
      n++;
      const sama = PORUCHY_SAMY.has(p.id),
        co = `${p.id} na ${k}, ${dilu} dílů, ${blizko ? 'blízko' : 'daleko'}`,
        [t, b] = stav(ui, Y, u);
      over(!m.po === (sama && dilu > 0 && blizko), `${co}: ${m.po || 'spraveno'}`);
      over(has(S.store, 'soucastky') === dilu - (sama && dilu && blizko ? 1 : 0), `${co}: zbylo ${has(S.store, 'soucastky')} součástek`);
      if (!blizko) over(t === 'Hlídá stroje kolem' && b === 'ok', `${co}: o cizím stroji mluví „${t}“`);
      else if (!sama) over(/čeká na tebe/.test(t) && b === 'no', `${co}: údržba mlčí, „${t}“`);
      else if (dilu) over(t === 'Hlídá stroje kolem' && b === 'ok', `${co}: po opravě hlásí „${t}“`);
      else over(/^Chybí součástky/.test(t) && b === 'no', `${co}: bez součástek hlásí „${t}“`);
      // domluveno na zítra: hráč už tu nic nemusí
      if (blizko && !sama) {
        m.pd = 99;
        over(!/čeká na tebe/.test(stav(ui, Y, u)[0]), `${co}: odložené a pořád volá hráče`);
      }
    }
over(n > 60, `zkoušek jen ${n}`);
// krysy ve skladu stavějí pásy, které do něj vedou: po zásahu údržby zase bere
{
  const { G, Y, kam } = dvur(),
    s = kam('sklad');
  let u: any;
  const [cx, cz] = Y.mid(s);
  u = kam('opravna', (x, z) => Math.hypot(x + 1 - cx, z + 1 - cz) < OPRAVNA.r - 2);
  Y.index();
  G.yard = Y;
  over(porouchej(G, 'krysy') === s, 'krysy nepřišly do skladu');
  over(!Y.accept(s, 'uhli'), 'sklad s krysami bere z pásu');
  add(S.store, kusy('soucastky', 2));
  Y.run(60);
  over(!s.po && Y.accept(s, 'uhli'), 'sklad po zásahu údržby nebere z pásu');
  over(u.hp > 0, 'údržba stojí');
}
konec();

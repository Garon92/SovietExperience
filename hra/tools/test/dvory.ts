// Dvory: v každé čtvrti je na co koukat, nic se neopakuje, ke schránkám se dá dojít a rozmístění nezávisí na ročním období.
import { CITIES } from '../../src/data/cities';
import { casti, domuCasti, povahaCasti } from '../../src/data/mista';
import { makeMesto } from '../../src/world/mesto2';
import { DEF_DVORY } from '../../src/world/props-dvory';
import { DVORY, STOPY } from '../../src/world/dvorky';
import { hash } from '../../src/core/rng';
import { NALEZY } from '../../src/data/obdobi';
import { DIVY, MALE as MISTA } from '../../src/world/divy';
import { MALE } from '../../src/data/hlasy-male';
import { MOCNE } from '../../src/data/hlasy-moc';
import { rng } from '../../src/core/rng';

const chyby: string[] = [],
  t0 = Date.now(),
  sem = +(process.env.SEED || 1),
  pocty: Record<string, number> = {},
  naMesto: number[] = [];
let mest = 0,
  schranek = 0,
  zavrenych = 0,
  nejMs = 0;
CITIES.forEach((c, j) => {
  if (j % 3 !== sem % 3) return;
  casti(c.id).forEach((id, i) => {
    const s = (hash(id + '/d' + sem) % 1e6) + 1,
      udelej = (obd: number) =>
        makeMesto(s, { kraj: c.kraj, vel: 2, n: domuCasti(id), tags: c.tags, cast: i, povaha: povahaCasti(id), obd, ruin: 0.3 } as any);
    const t = Date.now(),
      E = udelej(0);
    nejMs = Math.max(nejMs, Date.now() - t);
    mest++;
    const otisk = (e: typeof E) => e.props.map(p => p.k + p.x + ',' + p.z).join(';');
    if (mest % 9 === 0 && otisk(E) !== otisk(udelej(2))) chyby.push(`${id}: v létě stojí věci jinde než v zimě`);
    const T = E.props.filter(p => p.k in DEF_DVORY),
      druhu = new Set(T.map(p => p.k));
    for (const k of druhu) pocty[k] = (pocty[k] || 0) + 1;
    naMesto.push(druhu.size);
    if (!druhu.size && E.blds.length > 5) chyby.push(`${id} (${s}): na dvorech nic není`);
    const D = E.lvl.dosah(E.start![0], E.start![1]);
    for (const b of E.lvl.boxes) {
      schranek++;
      let jde = false;
      for (let z = b.z - 1; z <= b.z + (b.d ?? 1) && !jde; z++)
        for (let x = b.x - 1; x <= b.x + (b.w ?? 1) && !jde; x++) if (E.lvl.in(x, z) && D[E.lvl.i(x, z)]) jde = true;
      if (!jde) zavrenych++;
    }
  });
});
// co přináší až roční období, hlídá zkouška smysl
const sezonni = new Set(Object.values(NALEZY).flatMap(L => L.map(n => n.k as string)));
// a co patří k jednomu místu nebo k hlasu z rádia, to na obyčejném dvoře nestojí
const jinde = new Set<string>([...MALE, ...MOCNE].flatMap(m => [...m.kul, ...(m.jinak?.kul || [])]));
for (const D of Object.values({ ...DIVY, ...MISTA })) for (let s = 1; s < 9; s++) D.f(q => void jinde.add(q), rng(s * 7919));
for (const k in DEF_DVORY) if (!pocty[k] && !sezonni.has(k) && !jinde.has(k)) chyby.push('nikde nestojí ' + k);
if (zavrenych / schranek > 0.01) chyby.push(`ke ${zavrenych} z ${schranek} schránek se nedá dojít`);
if (chyby.length) {
  console.log(chyby.slice(0, 30).join('\n'));
  console.error(`dvory: ${chyby.length} chyb`);
  process.exit(1);
}
naMesto.sort((a, b) => a - b);
console.log(
  `dvory v pořádku: ${mest} čtvrtí, ${Object.keys(DVORY).length} velkých a ${Object.keys(STOPY).length} malých výjevů, ve čtvrti ${naMesto[0]} až ${naMesto[naMesto.length - 1]} věcí (obvykle ${naMesto[naMesto.length >> 1]}), schránek mimo dosah ${zavrenych}/${schranek}, nejdéle ${nejMs} ms, ${((Date.now() - t0) / 1000).toFixed(0)} s`
);
if (process.env.POCTY)
  console.log(
    Object.entries(pocty)
      .sort((a, b) => b[1] - a[1])
      .map(q => q.join(' '))
      .join(', ')
  );

// Všechna města Svazu: kolik mají domů, jestli se dá dojít ke každému vchodu, co jim nesmí chybět a jak jsou silná.
import { CITIES, DOMU_MOSKVA } from '../../src/data/cities';
import { casti, domuCasti, povahaCasti } from '../../src/data/mista';
import { KRAJE_SVAZU as KRAJE } from '../../src/data/kraje';
import { makeMesto } from '../../src/world/mesto2';
import { CHYBI } from '../../src/world/stavitel';
import { silaM, poradi, slovo, skore } from '../../src/game/sila';
import { hash } from '../../src/core/rng';

const chyby: string[] = [],
  t0 = Date.now(),
  /** semínko navíc: po každé se dá projet jiný svět */ sem = +(process.env.SEED || 1);
let mest = 0,
  domu = 0;
for (const c of CITIES)
  casti(c.id).forEach((id, i) => {
    const chce = domuCasti(id),
      s = (hash(id + '/' + sem) % 1e6) + 1;
    let E;
    try {
      E = makeMesto(s, { kraj: c.kraj, vel: 2, n: chce, tags: c.tags, cast: i, povaha: povahaCasti(id), obd: s % 4, ruin: 0.3 } as any);
    } catch (e: any) {
      return void chyby.push(`${id} (${s}) spadlo: ${e.message}`);
    }
    mest++;
    domu += E.blds.length;
    if (Math.abs(E.blds.length - chce) > 1) chyby.push(`${id} (${s}) má ${E.blds.length} domů, má mít ${chce}`);
    const D = E.lvl.dosah(E.start[0], E.start[1]),
      zavr = E.entries.filter(e => !D[E.lvl.i(...e.out)]);
    if (zavr.length) chyby.push(`${id} (${s}) má ${zavr.length} vchodů, kam se nedá dojít`);
    if (!E.spots.some(q => q.t === 'trh')) chyby.push(`${id} (${s}) nemá kde obchodovat`);
  });
if (CHYBI.size) chyby.push('ve městech chybějí věci: ' + [...CHYBI].join(' '));

// poměr velikostí: Moskva největší, větší město nemá nikdy míň domů než menší
const P = [...CITIES].sort((a, b) => b.lidi - a.lidi),
  moskva = CITIES.find(c => c.id === 'moskva')!;
if (P[0].id !== 'moskva' || moskva.n !== DOMU_MOSKVA) chyby.push('Moskva není největší');
for (let i = 1; i < P.length; i++) if (P[i].n > P[i - 1].n) chyby.push(`${P[i].cs} má víc domů než větší ${P[i - 1].cs}`);

// síla míst: u začátku klid, dál přituhuje, a to z každého ze čtrnácti začátků stejně
for (const k of KRAJE) {
  const z = k.start,
    L = CITIES.filter(c => c.id !== z && c.id !== 'moskva').sort((a, b) => poradi(a.id, z) - poradi(b.id, z)),
    prum = (a: number, b: number) => L.slice(a, b).reduce((q, c) => q + silaM(c.id, z), 0) / (b - a),
    R = [prum(0, 4), prum(5, 20), prum(20, 60), prum(60, 120), prum(120, 200), prum(200, 280), prum(280, 341)];
  if (silaM(z, z) !== 1) chyby.push(`${z}: začátek nemá sílu 1`);
  if (R[0] > 2.4) chyby.push(`${z}: nejbližší čtyři města jsou moc těžká (${R[0].toFixed(1)})`);
  for (let i = 1; i < R.length; i++) if (R[i] <= R[i - 1]) chyby.push(`${z}: dál od domova není hůř (${R.map(x => x.toFixed(1)).join(' ')})`);
  const M = casti('moskva').map(q => silaM(q, z));
  if (Math.min(...M) !== 7 || Math.max(...M) !== 9) chyby.push(`${z}: Moskva má sílu ${M.join(' ')}`);
}
void slovo;
void skore;
if (chyby.length) {
  console.log(chyby.slice(0, 40).join('\n'));
  console.error(`města: ${chyby.length} chyb`);
  process.exit(1);
}
console.log(`města v pořádku: ${mest} měst a čtvrtí, ${domu} domů, ${((Date.now() - t0) / 1000).toFixed(0)} s`);

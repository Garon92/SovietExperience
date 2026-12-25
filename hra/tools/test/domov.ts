// Domov: přistavování domů ve všech velikostech měst, nová čtvrť, příchod lidí a domov proti osadám.
import { CITIES } from '../../src/data/cities';
import { KRAJE } from '../../src/data/kraje';
import { domuCasti, povahaCasti } from '../../src/data/mista';
import { makeMesto } from '../../src/world/mesto2';
import type { Estate } from '../../src/world/estate';
import { parcely, pristav, rozsir, jdeRust, stavenisteU, StavbaD } from '../../src/world/pristavba';
import { najdiMisto } from '../../src/world/pridane';
import { STAVENI } from '../../src/game/pristav';
import { hash } from '../../src/core/rng';
import { newSave, setS } from '../../src/core/state';
import { POV } from '../../src/data/postava';
import { postav } from '../../src/game/svet';
import { prvniVecer } from './prvnivecer';

const chyby: string[] = [],
  t0 = Date.now(),
  zapis = process.env.VYPIS === '1';
const mesto = (id: string, sem = 1): Estate => {
  const c = CITIES.find(c => c.id === id)!;
  return makeMesto((hash(id + '/' + sem) % 1e6) + 1, {
    kraj: c.kraj,
    vel: 2,
    n: domuCasti(id),
    tags: c.tags,
    povaha: povahaCasti(id),
    obd: 0,
    ruin: 0.3
  } as any);
};
const vchod = (E: Estate) => E.entries.find(e => e.b === E.home.b && e.sec === E.home.sec) || E.entries[0];
const zavrene = (E: Estate) => {
  const D = E.lvl.dosah(...vchod(E).out);
  return E.entries.filter(e => !D[E.lvl.i(...e.out)]).length;
};
/** Postaví, co se vejde, jeden dům po druhém, a hlídá, že se nikde nic nezavřelo. */
function stavej(E: Estate, id: string, druhy: string[], kolik: number): number {
  let n = 0;
  for (let i = 0; i < kolik; i++) {
    const d = STAVENI.find(s => s.id === druhy[i % druhy.length])!,
      t = Date.now(),
      p = parcely(E, d.k, d.n, { od: vchod(E).out, max: 4 })[0];
    if (Date.now() - t > 1500) chyby.push(`${id}: pozemky pro ${d.id} se hledaly ${Date.now() - t} ms`);
    if (!p) continue;
    const pred = E.blds.length,
      s: StavbaD = { k: d.k, x: p.x, z: p.z, d: p.d, n: d.n, p: d.p, ted: d.p, seed: hash(id + i) + 1 };
    pristav(E, [s]);
    const B = E.blds[pred];
    if (!B?.tpl.length) chyby.push(`${id}: ${d.id} se nepostavil`);
    else if (!E.entries.some(e => e.b === B.id)) chyby.push(`${id}: ${d.id} nemá vchod`);
    n++;
  }
  return n;
}
// nejmenší město, všech čtrnáct začátků a pár velkých
const L = [
    ...new Set([...KRAJE.map(k => k.start), 'kljuci', 'murgab', 'cernobyl', 'providenija', 'tura', 'moskva', 'leningrad', 'baku', 'severodvinsk'])
  ],
  R: string[] = [];
for (const id of L) {
  const E = mesto(id),
    n0 = E.blds.length,
    z0 = zavrene(E),
    volno = Object.fromEntries(STAVENI.map(d => [d.id, parcely(E, d.k, d.n, { od: vchod(E).out }).length]));
  for (const k of ['chalupa', 'drevak']) if (!volno[k]) chyby.push(`${id}: není kam postavit ${k}`);
  const a = stavej(E, id, ['chalupa', 'drevak', 'p5', 'gastronom', 'mestan', 'p9', 'skola'], 7);
  let ct = 0;
  const w0 = E.w,
    h0 = E.h,
    ent = E.entries.length;
  let b = 0;
  while (jdeRust(E) && ct < 3) {
    rozsir(E, ct++, 'Zkouška');
    if (zavrene(E) > z0) chyby.push(`${id}: nová čtvrť zavřela ${zavrene(E) - z0} vchodů`);
    b += stavej(E, id + ct, ['p9', 'vez', 'skola', 'p5', 'trznice', 'kino', 'p5', 'p9'], 8);
  }
  if (!ct) chyby.push(`${id}: nová čtvrť se nevejde (${w0}x${h0})`);
  else if (b < 5) chyby.push(`${id}: do nových čtvrtí se vešlo jen ${b} domů`);
  if (zavrene(E) > z0) chyby.push(`${id}: po stavbě se nedá dojít k ${zavrene(E)} vchodům (předtím ${z0})`);
  if (E.lvl.solid.length !== E.w * E.h) chyby.push(`${id}: mapa nesedí`);
  void ent;
  R.push(
    `${id.padEnd(14)} ${String(n0).padStart(3)} domů ${w0}x${h0}  volno ${Object.values(volno).join('/')}  uvnitř +${a}  čtvrtí ${ct} +${b}  → ${E.w}x${E.h}, ${E.blds.length} domů`
  );
}
if (zapis) console.log(R.join('\n'));
// staveniště: rozestavěný dům nemá dveře, stojí u něj cedule a nic nezavře
{
  const E = mesto('vorkuta'),
    d = STAVENI.find(s => s.id === 'p5')!,
    p = parcely(E, d.k, d.n, { od: vchod(E).out })[0],
    z = zavrene(E);
  for (const ted of p ? [0, 2, 4] : []) {
    const F = mesto('vorkuta'),
      s: StavbaD = { k: d.k, x: p.x, z: p.z, d: p.d, n: d.n, p: d.p, ted, seed: 5 },
      n = F.blds.length;
    pristav(F, [s]);
    stavenisteU(F, [s], n, (k, x, y, max) => najdiMisto(F, k, x, y, { max }));
    if (F.entries.some(e => e.b === n)) chyby.push('do rozestavěného domu se dá vejít');
    if (!F.props.some(q => (q.k as string) === 'tabule_dum')) chyby.push('u stavby není cedule');
    if (zavrene(F) > z) chyby.push('staveniště zavřelo vchod');
    if (F.blds[n].floors !== ted) chyby.push('stavba má jiný počet pater, než má mít');
  }
}
// nová hra: první město se staví dřív, než existuje uložená hra, a s ní pak musí vyjít úplně stejné
for (const k of KRAJE)
  for (const seed of [777, 1185, 24071, 58213, 730411]) {
    const c: any = { id: k.start, seed, danger: 1, biome: k.biome, gen: 2, kraj: k.id, vel: 2, base: { b: -1, sec: 0, floor: 0, flat: 1 } };
    for (const q of ['own', 'crew', 'trail', 'tips', 'news']) c[q] = [];
    for (const q of ['houses', 'doors', 'boxes', 'dead', 'stations', 'puts', 'met']) c[q] = {};
    // z prvního sestavení se bere jen to, kde hráč bydlí
    const otisk = (E: Estate) =>
      [E.home.b, E.home.sec, E.home.floor, E.home.flat, E.w, E.h, ...E.blds.map(b => `${b.kind}${b.x},${b.z}/${b.floors}`)].join(' ');
    try {
      setS(null as any);
      const E = postav(c, true);
      c.base = E.home;
      const pred = otisk(E);
      newSave(
        {
          cls: 'hornik',
          name: 'Zkouška',
          zena: false,
          tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' },
          rod: k.id,
          str: [],
          a: { ...POV.hornik.a }
        },
        seed,
        k.start,
        c
      );
      const po = otisk(postav(c));
      if (pred !== po) chyby.push(`${k.id} ${seed}: první město vyšlo s uloženou hrou jinak: ${pred.slice(0, 90)} × ${po.slice(0, 90)}`);
    } catch (e: any) {
      chyby.push(`${k.id} ${seed}: nová hra nezačne: ${e.message} ${String(e.stack).split('\n')[1]?.trim().slice(0, 90)}`);
    }
  }
// první večer se ze žádného začátku nesmí dát zaseknout
const PV = prvniVecer(+(process.env.SVETU || 60));
chyby.push(...PV.chyby);
if (zapis) console.log(`první večer: ${PV.domu} různých pater, svíčka stojí ${JSON.stringify(PV.kde)}`);
if (chyby.length) {
  console.log(chyby.slice(0, 40).join('\n'));
  console.error(`domov: ${chyby.length} chyb`);
  process.exit(1);
}
console.log(`domov v pořádku: ${L.length} měst, první večer projitý z ${PV.zacatku} začátků, ${((Date.now() - t0) / 1000).toFixed(0)} s`);

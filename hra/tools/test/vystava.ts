// Výstaviště: každý kraj má pavilon, dá se k němu dojít a rozsvítit věcí, kterou si hráč opravdu může opatřit.
import { makeMesto } from '../../src/world/mesto2';
import { PORADI, nevesel, okraj } from '../../src/world/moskva-vystava';
import { KRAJE_MODELU } from '../../src/world/props-vystava';
import { KRAJE } from '../../src/data/kraje';
import { KRAJOVA } from '../../src/data/krajove';
import { ITEMS } from '../../src/data/items';
import { VYSTAVISTE } from '../../src/data/moskva';
import { DRUH, hlasMista, jeMale, kMestu, misto, okoli, semeno } from '../../src/data/mista';

let n = 0,
  chyb = 0;
const ok = (co: boolean, proc: string) => {
  n++;
  if (!co) {
    chyb++;
    if (chyb < 40) console.log('CHYBA ' + proc);
  }
};
const vse = Object.fromEntries(PORADI.map(k => [k, 2]));
for (const [jm, vyst] of [
  ['tma', { st: {}, voda: false, vez: false }],
  ['půl', { st: Object.fromEntries(PORADI.map((k, i) => [k, i % 3])), voda: false, vez: false }],
  ['vše', { st: vse, voda: true, vez: true }]
] as const)
  for (const obd of [0, 2])
    for (const seed of [5, 77, 4021]) {
      const t0 = performance.now(),
        E = makeMesto(seed, { kraj: 'moskva', vel: 1, typ: 'vystava', obd, tags: [], ruin: 0.3, vyst }),
        kde = `${jm}/${obd}/${seed}`,
        L = E.lvl,
        D = L.dosah(E.start![0], E.start![1]),
        jde = ([x, z]: [number, number]) => !!D[L.i(Math.round(x), Math.round(z))];
      ok(!nevesel.length, `${kde}: nevešlo se ${nevesel.splice(0).join('; ')}`);
      ok(E.vyst!.pav.length === 14, `${kde}: pavilonů ${E.vyst!.pav.length}`);
      for (const p of E.vyst!.pav) {
        const st = (vyst.st as Record<string, number>)[p.k] || 0;
        ok(jde([p.x, p.z]), `${kde}: k modelu ${p.k} se nedá dojít`);
        ok(jde(p.host), `${kde}: člověk z kraje ${p.k} stojí ve zdi`);
        ok(
          [p.model, p.ram, p.dvere, ...p.lampy].every(q => q && E.props.includes(q)),
          `${kde}: ${p.k} něco chybí`
        );
        ok(!!p.model.on === (st === 2) && !!p.ram.on === st > 0, `${kde}: ${p.k} svítí jinak, než má`);
        ok(!!E.blds[p.b].sv === (st === 2), `${kde}: okna ${p.k}`);
        ok(E.blds[p.b].styl === p.k, `${kde}: ${p.k} má cizí tvář`);
      }
      ok(jde(E.vyst!.hlidac) && jde(E.vyst!.uVeze), `${kde}: k hlídači nebo k věži se nedá dojít`);
      ok(!E.entries.length, `${kde}: dveře někam vedou`);
      if (seed === 5)
        console.log(
          kde,
          `${E.w}×${E.h}, domů ${E.blds.length}, věcí ${E.props.length}, lamp ${E.lamps.length}, ${Math.round(performance.now() - t0)} ms`
        );
    }
const K = KRAJE.map(k => k.id).filter(k => k !== 'moskva');
ok(PORADI.length === 14 && K.every(k => PORADI.includes(k)), 'každý kraj má pavilon');
ok(
  K.every(k => KRAJE_MODELU.includes(k)),
  'každý kraj má model'
);
// místo patří k Moskvě, není to hlas a každé světlo má svou věc; že se ta věc v kraji opravdu sežene, hlídá zkouška kraje
semeno(5);
ok(okoli('moskva').some(m => m.id === VYSTAVISTE) && misto(VYSTAVISTE)?.id === VYSTAVISTE, 'výstaviště není mezi místy');
ok(
  jeMale(VYSTAVISTE) && kMestu(VYSTAVISTE) === 'moskva' && !hlasMista(VYSTAVISTE) && !!DRUH.vystava && !DRUH.vystava.zb,
  'výstaviště je špatně zařazené'
);
ok(!['stred', 'sever'].some(k => okoli(k === 'stred' ? 'tula' : 'vorkuta').some(m => m.id === VYSTAVISTE)), 'výstaviště je i jinde');
for (const k of PORADI) ok(!!ITEMS[KRAJOVA[k]?.vec] && KRAJOVA[k].kde.length > 3, `${k}: čím se rozsvítí`);
ok(okraj(vse) === '1'.repeat(14) && okraj({}) === '0'.repeat(14), 'světla na okraji');
console.log(`výstaviště: ${n} kontrol, chyb ${chyb}`);
process.exitCode = chyb ? 1 : 0;

// Čekání: okno Čas řekne, kdy a proč samo skončí a jestli ho hráč přežije, a přesně tak to pak dopadne.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { R } from '../../src/core/rng';
import { teloZ } from './kousky-telo';
import { konec, nova, over } from './svet';

const telo = teloZ(nova);

// náhoda by jinak rozhodla, kdo nastydne; tady jde o to, co je jisté
(R as any).ch = () => false;
{
  let konci = 0,
    smrti = 0;
  for (const [jmeno, m] of [
    ['doma u kamen', { doma: 1, kamna: 1, zas: [['uhli', 20]] }],
    ['doma bez topení', { doma: 1, kamna: 1, zas: [] }],
    ['venku', {}]
  ] as [string, any][])
    for (const [jidlo, voda, teplo] of [
      [96, 96, 86],
      [96, 15, 86],
      [16, 60, 90],
      [90, 90, 20],
      [90, 9, 90],
      [7, 90, 90]
    ])
      for (const [hp, rad, uc] of [
        [90, 0, 0],
        [20, 0, 1],
        [15, 80, 0],
        [60, 95, 0]
      ])
        for (const h of [0.5, 2, 8]) {
          const o = () => telo({ ...m, uc: uc ? [['krvaci', 1e6]] : [], S: { ...m.S, food: jidlo, water: voda, warm: teplo, hp, rad } }).G;
          let G = o();
          G.hrozi = () => null;
          const cele = G.odhad(h * 60, { rest: true, bdi: true }),
            stuj = cele[6] >= 0 && cele[6] < h * 60 - 1 ? cele[6] : -1,
            umre = stuj === 0 ? 0 : G.odhad(stuj > 0 ? stuj : h * 60, { rest: true, bdi: true })[5],
            [n, proc] = G.pockej(h),
            kde = `čekání ${jmeno}, jídlo ${jidlo}, voda ${voda}, teplo ${teplo}, zdraví ${hp}, záření ${rad}${uc ? ', krvácí' : ''}, ${h} h`;
          over(umre > 0 === (G.mode === 'konec'), `${kde}: smrt slíbená ${umre}, doopravdy ${G.mode === 'konec'}`);
          if (umre) {
            smrti++;
            continue;
          }
          over(stuj >= 0 === !!proc, `${kde}: konec slíbený ${stuj} ${cele[7]}, doopravdy ${n * 60} ${proc}`);
          if (stuj < 0 || !proc) continue;
          konci++;
          over(Math.abs(n * 60 - stuj) < 4 && proc === cele[7], `${kde}: slíbeno ${stuj} min (${cele[7]}), bylo ${(n * 60).toFixed(1)} (${proc})`);
        }
  over(konci > 30 && smrti > 20, `čekání: zkusilo se jen ${konci} konců a ${smrti} smrtí`);
}
konec();

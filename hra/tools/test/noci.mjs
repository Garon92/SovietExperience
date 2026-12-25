// Celé noci naživo ve všech krajích: node tools/build.mjs --robot && node tools/test/noci.mjs [kolik krajů] [nocí na kraj] [od kterého kraje]
//   noci.mjs moskva = domov postupně v každé ze sedmi čtvrtí hlavního města; noci.mjs vlaky = domov ve městech, kudy jezdí vlaky
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  KR = ['sever', 'stred', 'povolzi', 'ural', 'zsibir', 'vsibir', 'jakut', 'dalny', 'jih', 'ukraj', 'pobalti', 'kavkaz', 'kazach', 'asie'],
  MISTA = {
    moskva: [['moskva', 'moskva#2', 'moskva#3', 'moskva#4', 'moskva#5', 'moskva#6', 'moskva#7'], false],
    vlaky: [['tula', 'kazan', 'omsk', 'tynda', 'riga'], true]
  }[process.argv[2]],
  kolik = MISTA ? 1 : +(process.argv[2] || KR.length),
  n = +(process.argv[3] || 5),
  od = MISTA ? 1 : +(process.argv[4] || 0),
  vse = [],
  vady = [];
for (let i = od; i < Math.min(KR.length, od + kolik); i++) {
  const p = await open(
    `file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=${['hornik', 'doktorka', 'veteran', 'zlodejka'][i % 4]}&seed=${300 + i}&q=0&kraj=${KR[i]}`,
    { w: 900, h: 560, limit: 400000, jenTohle: true }
  );
  try {
    await p.until('!!(window.nociZkus&&window.se&&window.se.G&&window.se.G.me)', 90000);
    const z = JSON.parse(
      await p.eval(MISTA ? `await nociMista(${JSON.stringify(MISTA[0])}, ${MISTA[1]})` : `await nociZkus(${i * 5}, ${n}, ${i % 3})`)
    );
    vse.push(...z.noci);
    vady.push(...z.vady);
    console.log(MISTA ? process.argv[2] : KR[i], z.noci.map(x => `${x.kde}:${x.tah || '–'}`).join(' '), z.vady.length ? 'VAD ' + z.vady.length : '');
    if (z.vlaku !== undefined) console.log('vlaků přijelo', z.vlaku);
  } catch (e) {
    vady.push('SPADLO ' + KR[i] + ' ' + String(e).slice(0, 300) + ' ' + (await p.eval('JSON.stringify(window.Nn)').catch(() => '')).slice(0, 600));
  } finally {
    await p.close();
  }
}
if (process.env.PODROBNE) for (const z of vse) console.log(`${z.mesto} den ${z.den} ${z.kde} ${z.tah || '–'} | ${z.okna.join(' › ')} | ${z.jak}`);
const tahy = new Set(vse.map(z => z.tah).filter(Boolean));
console.log(
  `Nocí ${vse.length}, měst ${new Set(vse.map(z => z.mesto)).size}, s návštěvou ${vse.filter(z => z.tah).length}, různých návštěv ${tahy.size}, vad ${vady.length}`
);
for (const v of vady.slice(0, 30)) console.log('   ' + v.slice(0, 420));
process.exit(vady.length ? 1 : 0);

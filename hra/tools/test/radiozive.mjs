// Přijímač a mapa naživo: node tools/build.mjs --robot && node tools/test/radiozive.mjs [rukou|samo|stanice|mapa|vecer|stokrat|studio|karty…]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  chci = process.argv.slice(2),
  C = [
    ['rukou'],
    ['samo'],
    ['stanice'],
    ['mapa'],
    ['vecer'],
    ['stokrat'],
    ['studio'],
    ['karty', 0, 42],
    ['karty', 42, 84],
    ['karty', 84, 999]
  ].filter(c => !chci.length || chci.includes(c[0])),
  // malé, obyčejné a velké okno; jedno určité: OKNO=1024x600
  OKNA = [
    [1280, 720],
    [1512, 860],
    [1024, 600],
    [2560, 1440]
  ];
let zle = 0;
for (const [i, [co, od = 0, po = 999]] of C.entries()) {
  const [w, h] = process.env.OKNO?.split('x').map(Number) || OKNA[i % 4],
    p = await open(
      `file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=${['hornik', 'doktorka', 'veteran'][i % 3]}&seed=${900 + i}&kraj=stred&q=0`,
      { w, h, limit: 420000 }
    );
  let v = { vady: [] };
  try {
    await p.until('!!(window.radioZkus&&window.se&&window.se.G&&window.se.G.me&&!se.G.lock)', 60000);
    await p.eval('se.S.goals.uvod = 1; se.S.t = 1440 + 21 * 60; 1');
    v = JSON.parse(await p.eval(`await radioZkus('${co}',${od},${po})`));
  } catch (e) {
    v.spadlo = String(e).slice(0, 300);
  }
  const L = p.logs.filter(q => /error|exception/i.test(JSON.stringify(q))).slice(0, 5);
  await p.close();
  const { vady, ...x } = v;
  zle += vady.length + L.length + (v.spadlo ? 1 : 0);
  console.log(co, od || '', `${w}×${h}`, JSON.stringify(x));
  for (const t of vady) console.log('  ✗', t);
  for (const t of L) console.log('  ✗ konzole', JSON.stringify(t).slice(0, 260));
}
console.log(zle ? `Vad: ${zle}` : 'Přijímač a mapa prošly');
process.exitCode = zle ? 1 : 0;

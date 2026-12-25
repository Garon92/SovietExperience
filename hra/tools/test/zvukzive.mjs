// Poslech běžící hry: node tools/build.mjs --robot && node tools/test/zvukzive.mjs [část…]   (minut na úklid: MIN=10)
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  min = +(process.env.MIN || 1),
  p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&kraj=stred&q=0`, {
    w: 700,
    h: 450,
    limit: 300000 + min * 70000,
    jenTohle: true
  });
let spatne = 0;
try {
  await p.until('!!(window.zvukZkus&&window.se&&window.se.G&&window.se.G.me)', 90000);
  await p.eval(`window.zvukMin = ${min}`);
  const chci = process.argv.slice(2);
  for (const c of await p.eval('zvukCasti')) {
    if (chci.length && !chci.includes(c)) continue;
    const t = Date.now(),
      { chyby, popis } = await p.eval(`await zvukZkus('${c}')`);
    console.log(`${chyby.length ? 'CHYBA ' : 'v pořádku '} ${c}: ${popis} (${((Date.now() - t) / 1000).toFixed(0)} s)`);
    for (const x of chyby) console.log('   ' + x);
    spatne += chyby.length;
  }
  const log = [...new Set(p.logs.map(l => String(l).slice(0, 260)))].filter(l => /error|chyba|warn|hlas /i.test(l));
  for (const l of log.slice(0, 8)) console.log('   konzole: ' + l);
  spatne += log.length;
} finally {
  await p.close();
}
console.log(spatne ? `Potíží: ${spatne}` : 'Hra zní, jak má.');
process.exit(spatne ? 1 : 0);

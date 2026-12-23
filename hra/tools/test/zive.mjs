// Pustí zkoušku zbytku hry ve čtyřech oknech: node tools/build.mjs --robot && node tools/test/zive.mjs [část…]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  chci = process.argv.slice(2),
  C = chci.length ? chci.map(x => [x]) : [['problemy'], ['ulice', 'dluhy'], ['veci'], ['drobnosti', 'domovy'], ['rozhovory']],
  V = await Promise.all(
    C.map(async (casti, i) => {
      const p = await open(`file://${K}/.tmp/robot.html?auto=${['hornik', 'doktorka', 'veteran', 'zlodejka'][i % 4]}&seed=${500 + i}&q=0`, {
        w: 1280,
        h: 760,
        limit: 112000,
        jenTohle: true
      });
      try {
        await p.until('!!(window.ziveZkus&&window.se&&window.se.G&&window.se.G.me)', 40000);
        const z = JSON.parse(await p.eval(`await ziveZkus(${JSON.stringify(casti)})`));
        z.konzole = JSON.parse(await p.eval('JSON.stringify(Object.entries(window.O?.chyby||{}).map(([k,v])=>v.n+"× "+k))'));
        return z;
      } catch (e) {
        return { spadlo: casti + ': ' + String(e).slice(0, 500), stav: await p.eval('JSON.stringify(window.Zz)').catch(() => '') };
      } finally {
        await p.close();
      }
    })
  );
for (const z of V) {
  if (z.spadlo) console.log('SPADLO', z.spadlo, String(z.stav).slice(0, 1500));
  else console.log(JSON.stringify(z.udelano));
  for (const k of ['vady', 'pozn', 'konzole'])
    if (z[k]?.length) {
      console.log(`${k}: ${z[k].length}`);
      for (const x of z[k].slice(0, 30)) console.log('   ' + x.slice(0, 330));
    }
}
process.exit(0);

// Pustí zkoušku všech situací v několika oknech najednou: node tools/build.mjs --robot && node tools/test/situace.mjs [oken]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  n = +(process.argv[2] || 3),
  CLS = ['hornik', 'doktorka', 'veteran', 'zlodejka'],
  V = await Promise.all(
    Array.from({ length: n + 1 }, async (_, i) => {
      const p = await open(`file://${K}/.tmp/robot.html?auto=${CLS[i % 4]}&seed=${300 + i}&q=0`, { w: 1280, h: 760, limit: 110000, jenTohle: true });
      try {
        await p.until('!!(window.situaceZkus&&window.se&&window.se.G&&window.se.G.me)', 40000);
        const z = JSON.parse(await p.eval(`${i < n ? `await situaceZkus({cast:${i},casti:${n}})` : 'await krajeZkus()'}`));
        z.konzole = JSON.parse(await p.eval('JSON.stringify(Object.entries(window.O?.chyby||{}).map(([k,v])=>v.n+"× "+k))'));
        return z;
      } catch (e) {
        return { spadlo: String(e).slice(0, 500), stav: await p.eval('JSON.stringify(window.Zs)').catch(() => '') };
      } finally {
        await p.close();
      }
    })
  );
for (const z of V) if (z.spadlo) console.log('SPADLO', z.spadlo, String(z.stav).slice(0, 600));
const sum = k => V.reduce((a, z) => a + (z[k] || 0), 0),
  vse = k => V.flatMap(z => z[k] || []);
console.log(`situací ${sum('situaci')}, voleb ${sum('voleb')}, konců ${sum('koncu')}, z toho bojů ${sum('boju')}, bez účinku ${sum('prazdne')}`);
console.log('příhody krajů a cest:', JSON.stringify(V.at(-1).druhy || {}));
for (const [k, n] of [
  ['nejde', 'nešlo vybrat'],
  ['vady', 'vady'],
  ['dlouhe', 'delší než 90 znaků'],
  ['konzole', 'konzole']
]) {
  const L = vse(k);
  console.log(`${n}: ${L.length}`);
  for (const x of L.slice(0, 40)) console.log('   ' + x.slice(0, 260));
}
process.exit(0);

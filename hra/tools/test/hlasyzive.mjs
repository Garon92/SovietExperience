// Projde naživo všechny hlasy: node tools/build.mjs --robot && node tools/test/hlasyzive.mjs [kolikátá možnost] [najednou]; JEN=jih1,pobalti4 jen tyhle
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  [vol = 0, naraz = 2] = process.argv.slice(2).map(Number),
  C = process.env.JEN
    ? [[0, 98]]
    : [
        [0, 17],
        [17, 34],
        [34, 51],
        [51, 68],
        [68, 84],
        [84, 98],
        [0, 20, 1]
      ],
  Q = C.map((c, i) => [c, i]),
  V = [];
await Promise.all(
  Array.from({ length: naraz }, async () => {
    for (let q; (q = Q.shift());) {
      const [[od, po, male], i] = q;
      const p = await open(
        `file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=${['hornik', 'doktorka', 'veteran'][i % 3]}&seed=${700 + i}&kraj=${['stred', 'ural', 'jih'][i % 3]}&q=0`,
        { w: 1100, h: 700, limit: 170000, jenTohle: true }
      );
      try {
        await p.until('!!(window.hlasyZkus&&window.se&&window.se.G&&window.se.G.me)', 50000);
        V.push({
          cast: [od, po, male || 0].join('–'),
          ...JSON.parse(
            await p.eval(
              `window.jenTy=${JSON.stringify((process.env.JEN || '').split(',').filter(Boolean))};await hlasyZkus(${od},${po},${vol},${!!male})`
            )
          ),
          konzole: JSON.parse(await p.eval('JSON.stringify(Object.entries(window.O?.chyby||{}).map(([k,v])=>v.n+"× "+k.slice(0,300)))'))
        });
      } catch (e) {
        V.push({ cast: od + '–' + po, spadlo: String(e).slice(0, 300), stav: await p.eval('JSON.stringify(window.Zh)').catch(() => '') });
      } finally {
        await p.close();
      }
    }
  })
);
let zle = 0;
for (const v of V) {
  const { vady = [], konzole = [], ...x } = v;
  zle += vady.length + konzole.length + (v.spadlo ? 1 : 0);
  console.log(JSON.stringify(x).slice(0, 700));
  for (const t of [...vady, ...konzole]) console.log('  ✗', t.slice(0, 330));
}
console.log(zle ? `Vad: ${zle}` : 'Všechny hlasy prošly');
process.exitCode = zle ? 1 : 0;

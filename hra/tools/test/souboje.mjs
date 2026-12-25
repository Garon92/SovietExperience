// Laboratoř soubojů: node tools/build.mjs --robot && node tools/test/souboje.mjs [soubojů na okno] [oken]
import { open } from '../drive.mjs';
import path from 'node:path';
import fs from 'node:fs';
const K = path.join(import.meta.dirname, '../..'),
  her = +(process.argv[2] || 120),
  n = +(process.argv[3] || 2),
  V = (
    await Promise.all(
      Array.from({ length: n }, async (_, i) => {
        const p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=${900 + i}&q=0`, {
          w: 1000,
          h: 640,
          limit: 150000,
          jenTohle: true
        });
        try {
          await p.until('!!(window.souboje&&window.se&&window.se.G&&window.se.G.me)', 40000);
          return JSON.parse(await p.eval(`await souboje({her:${her},seed:${77 + i},ms:${process.env.MS || 80000}})`));
        } catch (e) {
          console.log('SPADLO', String(e).slice(0, 600), JSON.stringify(p.logs || []).slice(-600));
          return [];
        } finally {
          await p.close();
        }
      })
    )
  ).flat();
fs.writeFileSync(K + '/.tmp/souboje.json', JSON.stringify(V));
console.log('soubojů', V.length, 'výher', V.filter(v => v[5]).length);
for (const s of ['zvladnes', 'tesne', 'jestene']) {
  const L = V.filter(v => v[4] === s);
  console.log(
    s.padEnd(9),
    String(L.length).padStart(4),
    'vyhraje',
    L.length ? Math.round((L.filter(v => v[5]).length / L.length) * 100) + ' %' : '-',
    'zbude',
    L.length ? Math.round(L.reduce((a, v) => a + v[6], 0) / L.length) + ' %' : '-'
  );
}
const B = [-99, -3, -2, -1.3, -0.7, 0, 0.6, 1.2, 1.7, 2.5, 3.5, 99];
for (let i = 0; i < B.length - 1; i++) {
  const L = V.filter(v => v[3] >= B[i] && v[3] < B[i + 1]);
  if (L.length)
    console.log(
      `skóre ${String(B[i]).padStart(4)}–${String(B[i + 1]).padEnd(4)} ${String(L.length).padStart(4)}×  výher ${Math.round((L.filter(v => v[5]).length / L.length) * 100)} %  zbude ${Math.round(L.reduce((a, v) => a + v[6], 0) / L.length)} %`
    );
}

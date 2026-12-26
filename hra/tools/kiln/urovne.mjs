// Obrázky výbavy podle úrovně: node tools/server.mjs a vedle toho node tools/kiln/urovne.mjs [--force] [--atlas]
// Vypálí každý kus v úrovních 0, 2, 3 a 4 (jednička je v hlavním atlasu) a složí assets/urovne.webp. Peče nejvýš minutu a půl, pak se pustí znovu.
import { open } from '../drive.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
const R = path.resolve(import.meta.dirname, '../..'),
  C = R + '/.tmp/items/cells',
  Q = [0, 2, 3, 4],
  MIRA = 144,
  NA = 5, // kusů na řádek, každý má vedle sebe všechny čtyři úrovně
  t0 = Date.now(),
  vzor = fs.statSync(R + '/tools/kiln/items/jakost.ts').mtimeMs;
const b = await esbuild.build({
  stdin: { contents: "import {ITEMS,ORDER} from './src/data/items';export default ORDER.filter(i=>ITEMS[i].slot)", resolveDir: R, loader: 'ts' },
  bundle: true,
  write: false,
  format: 'esm'
});
const ids = (await import('data:text/javascript;base64,' + Buffer.from(b.outputFiles[0].contents).toString('base64'))).default,
  bunka = (i, q) => `${C}/q${q}/${i}.png`,
  chybi = ids
    .flatMap(i => Q.map(q => [i, q]))
    .filter(([i, q]) => process.argv.includes('--force') || !fs.existsSync(bunka(i, q)) || fs.statSync(bunka(i, q)).mtimeMs < vzor);
if (chybi.length && !process.argv.includes('--atlas')) {
  const p = await open(`http://localhost:${process.env.PORT || 5183}/tools/kiln/items.html`, { w: 400, h: 300, limit: 110000 });
  let n = 0;
  try {
    await p.until('window.K', 60000);
    await p.eval('await K.ready;1');
    for (const [i, q] of chybi) {
      if (Date.now() - t0 > 90000) break;
      await p.eval(`await K.fire('${i}',{spp:22,q:${q}})`);
      n++;
    }
  } finally {
    await p.close();
  }
  console.log(`vypáleno ${n} z ${chybi.length}`);
  if (n < chybi.length) process.exit(2);
}
const T = R + '/.tmp/items/urovne';
execFileSync('magick', [
  'montage',
  ...ids.flatMap(i => Q.map(q => bunka(i, q))),
  ...['-background', 'none', '-filter', 'Lanczos', '-resize', `${MIRA}x${MIRA}`, '-geometry', `${MIRA}x${MIRA}+0+0`],
  ...['-tile', `${NA * Q.length}x${Math.ceil(ids.length / NA)}`, `PNG32:${T}.png`]
]);
execFileSync('cwebp', ['-quiet', '-mt', '-q', '78', '-alpha_q', '88', '-m', '5', T + '.png', '-o', R + '/assets/urovne.webp']);
console.log(`assets/urovne.webp ${(fs.statSync(R + '/assets/urovne.webp').size / 1024).toFixed(0)} kB, ${ids.length} kusů`);

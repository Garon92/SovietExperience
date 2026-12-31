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
  NA = 5, // kusů na řádek; úrovně jsou čtyři bloky vedle sebe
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
// Každá úroveň má i vlastní světlo, ať je rozdíl vidět i v okénku velkém jako nehet: ošuntělý kus je matný a špinavý,
// lepší kusy mají čistší barvy a po hraně odlesk v barvě úrovně, ty nejlepší se i lehce rozzáří.
const T = R + '/.tmp/items/urovne',
  RADY = Math.ceil(ids.length / NA),
  SVETLO = {
    0: { barvy: ['-modulate', '92,66,100', '-brightness-contrast', '-2x-6'], hrana: '#b9a888', sila: 0.1, spina: true },
    2: { barvy: ['-modulate', '111,116,100', '-sigmoidal-contrast', '3x45%'], hrana: '#cfe8ff', sila: 0.7 },
    3: { barvy: ['-modulate', '116,126,100', '-sigmoidal-contrast', '4x42%'], hrana: '#dcb4f6', sila: 0.8, zare: ['#a050d0', 0.3] },
    4: { barvy: ['-modulate', '122,125,100', '-sigmoidal-contrast', '5x40%'], hrana: '#ffdf8a', sila: 1, zare: ['#ffa82a', 0.5] }
  },
  tvar = (barva, ...maska) => ['(', ...maska, '-background', barva, '-alpha', 'shape', ')'];
for (const q of Q) {
  const L = SVETLO[q],
    A = `PNG32:${T}-${q}a.png`,
    B = `PNG32:${T}-${q}b.png`;
  execFileSync('magick', [
    'montage',
    ...ids.map(i => bunka(i, q)),
    ...['-background', 'none', '-filter', 'Lanczos', '-resize', `${MIRA}x${MIRA}`, '-geometry', `${MIRA}x${MIRA}+0+0`],
    ...['-tile', `${NA}x${RADY}`, A]
  ]);
  execFileSync('magick', [
    A,
    ...['(', '+clone', '-alpha', 'extract', '-write', 'mpr:a', '+delete', ')', '-alpha', 'off', ...L.barvy],
    ...(L.spina
      ? [
          ...['(', '-size', `${MIRA * NA}x${MIRA * RADY}`, '-seed', '7', 'plasma:gray70-gray30', '-colorspace', 'gray', '-blur', '0x1'],
          ...['-auto-level', '-level', '-90%,55%', ')', '-compose', 'Multiply', '-composite']
        ]
      : []),
    ...tvar(
      L.hrana,
      ...['mpr:a', '(', 'mpr:a', '-roll', '+4+5', '-blur', '0x1.6', '-negate', ')', '-compose', 'Multiply', '-composite'],
      ...['-evaluate', 'Multiply', String(L.sila)]
    ),
    ...['-compose', 'Over', '-composite', 'mpr:a', '-alpha', 'off', '-compose', 'CopyOpacity', '-composite'],
    ...(L.zare ? [...tvar(L.zare[0], 'mpr:a', '-blur', '0x5', '-evaluate', 'Multiply', String(L.zare[1])), '-compose', 'DstOver', '-composite'] : []),
    B
  ]);
}
execFileSync('magick', [...Q.map(q => `${T}-${q}b.png`), '+append', `PNG32:${T}.png`]);
execFileSync('cwebp', ['-quiet', '-mt', '-q', '74', '-alpha_q', '55', '-m', '6', T + '.png', '-o', R + '/assets/urovne.webp']);
console.log(`assets/urovne.webp ${(fs.statSync(R + '/assets/urovne.webp').size / 1024).toFixed(0)} kB, ${ids.length} kusů`);

// Upeče všech 23 portrétů:  node tools/kiln/portraits.mjs   (vývojový server na :5183 musí běžet, sám ho nespouští)
//   → assets/portraits.webp (atlas 5 sloupců, dlaždice 384×480) + assets/portraits.json {w,h,cols,ids}
//   Mezivýsledek bez ztráty kvality zůstává v .tmp/portraits/atlas.png.
import { execFileSync } from 'node:child_process';
import { statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { open } from '../drive.mjs';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..'),
  PNG = '.tmp/portraits/atlas.png',
  COLS = 5,
  T = Date.now();
const IDS =
  'hornik doktorka zlodejka veteran babka deda obchodnik kluk vojak zek vedkyne pop maskovany opilec najemnik najemnice domovnik pes vlk krysa maroder lupic medved'.split(
    ' '
  ); // pořadí je smlouva s hrou, neměnit
const p = await open(`http://localhost:${process.env.PORT || 5183}/tools/kiln/portraits.html?still=1`, { w: 500, h: 500, limit: 170000 });
let info, fail;
try {
  await p.until('window.ok', 20000);
  await p.eval(`kiln.warm(${JSON.stringify(IDS)}); kiln.atlas(${IDS.length},${COLS})`);
  for (let i = 0; i < IDS.length; i++)
    process.stdout.write(IDS[i] + ' ' + (await p.eval(`await kiln.put(${JSON.stringify(IDS[i])},${i},${COLS})`)) + ' ms  ');
  info = await p.eval(`await kiln.done(${JSON.stringify(PNG)})`);
} catch (e) {
  fail = e;
} finally {
  await p.close();
}
if (fail) {
  console.error('\nPec selhala: ' + fail.message.slice(0, 1500));
  process.exit(1);
}
// Kuklu, šátek a krysu by v malém kolečku nebylo vidět: tmavé dlaždice se zvednou ze stínů.
const SVETLEJI = { maroder: 0.62, lupic: 0.76, krysa: 0.78, zlodejka: 0.86 },
  SV = '.tmp/portraits/atlas-svetly.png';
execFileSync('magick', [
  resolve(ROOT, PNG),
  ...Object.entries(SVETLEJI).flatMap(([k, g]) => {
    const i = IDS.indexOf(k);
    return [
      '-region',
      `384x480+${(i % COLS) * 384}+${Math.floor(i / COLS) * 480}`,
      '-gamma',
      String((1 / g).toFixed(2)),
      '-modulate',
      '100,108',
      '+region'
    ];
  }),
  resolve(ROOT, SV)
]);
execFileSync('cwebp', ['-quiet', '-q', '86', '-m', '6', '-sharp_yuv', resolve(ROOT, SV), '-o', resolve(ROOT, 'assets/portraits.webp')]);
writeFileSync(resolve(ROOT, 'assets/portraits.json'), JSON.stringify({ w: info.w, h: info.h, cols: COLS, ids: IDS }) + '\n');
console.log(
  `\nassets/portraits.webp ${Math.round(statSync(resolve(ROOT, 'assets/portraits.webp')).size / 1024)} kB, ${((Date.now() - T) / 1000).toFixed(0)} s`
);

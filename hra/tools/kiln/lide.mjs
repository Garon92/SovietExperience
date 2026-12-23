// Upeče tváře lidí (assets/lide.webp, 16 sloupců po 192×240):  node tools/kiln/lide.mjs [od] [do]   → díly do .tmp/lide/
//                                                              node tools/kiln/lide.mjs --atlas    → složí atlas
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { open } from '../drive.mjs';
const T = '.tmp/lide',
  N = 160;
fs.mkdirSync(T, { recursive: true });
if (process.argv[2] === '--atlas') {
  const L = Array.from({ length: N }, (_, i) => `${T}/${i}.png`);
  execFileSync('magick', ['montage', ...L, '-filter', 'Lanczos', '-resize', '192x240', '-geometry', '192x240+0+0', '-tile', '16x', T + '/atlas.png']);
  execFileSync('cwebp', ['-quiet', '-q', '80', '-m', '6', '-sharp_yuv', T + '/atlas.png', '-o', 'assets/lide.webp']);
  console.log('assets/lide.webp', Math.round(fs.statSync('assets/lide.webp').size / 1024), 'kB');
} else {
  const a = +(process.argv[2] ?? 0),
    b = +(process.argv[3] ?? N);
  for (let i = a; i < b; i += 40) {
    const p = await open('http://localhost:5183/tools/kiln/ksicht.html?still=1', { w: 400, h: 300, limit: 170000 });
    try {
      await p.until('window.ksicht', 20000);
      for (let k = i; k < Math.min(b, i + 40); k++) await p.eval(`await kiln.save(ksicht.clovek(${k}),'${T}/${k}.png')`);
      console.log('hotovo do', Math.min(b, i + 40));
    } finally {
      await p.close();
    }
  }
}

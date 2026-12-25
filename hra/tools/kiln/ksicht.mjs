// Vykreslí arch složených obličejů: node tools/kiln/ksicht.mjs <seznam.json> <výstup v .tmp> [sloupce] [zmenšení]
import fs from 'node:fs';
import { open } from '../drive.mjs';
const L = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')),
  out = process.argv[3],
  cols = +(process.argv[4] || 5),
  k = +(process.argv[5] || 0.5);
const p = await open(`http://localhost:${process.env.PORT || 5183}/tools/kiln/ksicht.html?still=1`, { w: 500, h: 500, limit: 110000 });
let fail;
try {
  await p.until('window.ksicht', 20000);
  await p.eval(L.map((o, i) => `ksicht.dej('t${i}',${JSON.stringify(o)})`).join(';'));
  console.log(await p.eval(`await kiln.sheet(${JSON.stringify(L.map((_, i) => ['t' + i, {}]))},${JSON.stringify(out)},${cols},${k})`));
} catch (e) {
  fail = e;
} finally {
  await p.close();
}
if (fail) {
  console.error(fail.message.slice(0, 1800));
  process.exit(1);
}

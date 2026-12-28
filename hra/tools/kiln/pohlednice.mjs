// Náhled pohlednic, jak je skládá hra: PORT=5203 node tools/kiln/pohlednice.mjs ven.jpg [id,id…] [semínko] [den|soumrak|noc] [sloupců]
// Každá dvojice je „tehdy“ vlevo a „teď“ vpravo; s náladou „tehdy“ jen první z nich.
import { open } from '../drive.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const [ven, ids = '', sem = 1, nal = 'soumrak', sl = 4] = process.argv.slice(2),
  jen = nal === 'tehdy',
  KAM = '.tmp/pohl';
mkdirSync(KAM, { recursive: true });
const nova = async () => {
  const p = await open(`http://localhost:${process.env.PORT || 5173}/tools/kiln/pohlednice.html`, { w: 840, h: 560, limit: 170000 });
  await p.until('!!window.par', 30000);
  return p;
};
let p = await nova();
const L = ids ? ids.split(',') : JSON.parse(await p.eval('JSON.stringify(window.VSE)')),
  F = [];
for (const [i, id] of L.entries()) {
  // po čtrnácti městech čistá stránka, ať paměť neroste
  if (i && i % 14 === 0) {
    await p.close();
    p = await nova();
  }
  await p.eval(`window.PAR = null; window.par('${id}', ${+sem}, '${jen ? 'den' : nal}').then(q => (window.PAR = q)); 1`);
  await p.until('window.PAR !== null', 20000);
  const [a, b, z] = JSON.parse(await p.eval('JSON.stringify(window.PAR)'));
  if (!a) {
    console.log(id, 'v tomhle světě nestojí');
    continue;
  }
  for (const [q, d] of jen
    ? [['a', a]]
    : [
        ['a', a],
        ['b', b]
      ]) {
    // prettier-ignore
    const f = `${KAM}/${id}${q}.webp`;
    writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
    F.push(f);
  }
  console.log(id, z);
}
const chyby = p.logs.filter(x => /error|WebGL/i.test(x)).slice(0, 5);
if (chyby.length) console.log(chyby.join('\n').slice(0, 900));
await p.close();
execFileSync('magick', ['montage', ...F, '-tile', sl + 'x', '-geometry', '+3+3', '-background', '#111', '-quality', '82', ven]);

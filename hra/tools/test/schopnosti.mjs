// Každá schopnost musí mít v kódu skutečný účinek: hledá její jméno mimo src/data. node tools/test/schopnosti.mjs
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  r = await build({
    stdin: { contents: `export * from './src/data/postava'`, resolveDir: K, loader: 'ts' },
    bundle: true,
    format: 'esm',
    platform: 'node',
    write: false,
    logLevel: 'error'
  }),
  P = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64')),
  T = [];
const walk = d => {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) {
      if (f !== 'data') walk(p);
    } else if (/\.ts$/.test(f)) T.push(fs.readFileSync(p, 'utf8'));
  }
};
walk(path.join(K, 'src'));
// slevy na receptech počítá jedno místo pro hru i popisky, a to leží u receptů
T.push(fs.readFileSync(path.join(K, 'src/data/kraft.ts'), 'utf8'));
const s = T.join('\n'),
  L = Object.values(P).find(v => Array.isArray(v) && v[0]?.dov && v[0]?.cs && v.length > 60) || Object.values(P.SCH || {}),
  chybi = L.filter(a => !Object.keys(a.m || {}).length && !s.includes(`'${a.id}'`));
console.log(`schopností ${L.length}, bez účinku ${chybi.length}: ${chybi.map(a => a.id + ' (' + a.cs + ': ' + a.t + ')').join('; ')}`);
process.exit(chybi.length ? 1 : 0);

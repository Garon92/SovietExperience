// Pustí všechny zkoušky pravidel, které nepotřebují prohlížeč, několik naráz: node tools/test/vse.mjs [kolik]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  S = JSON.parse(fs.readFileSync(path.join(K, 'package.json'), 'utf8')).scripts,
  Q = ['check', ...Object.keys(S).filter(k => k.startsWith('test:'))],
  n = +process.argv[2] || Math.max(1, Math.min(6, os.availableParallelism() - 1)),
  zle = [];
await Promise.all(
  Array.from({ length: n }, async () => {
    for (let k; (k = Q.shift());) {
      const t = Date.now(),
        p = spawn(S[k], {
          cwd: K,
          shell: true,
          env: { ...process.env, PATH: path.join(K, 'node_modules/.bin') + path.delimiter + process.env.PATH }
        });
      let v = '';
      p.stdout.on('data', d => (v += d));
      p.stderr.on('data', d => (v += d));
      const kod = await new Promise(r => p.on('close', r));
      console.log(`${kod ? '✗' : '✓'} ${k} ${((Date.now() - t) / 1000).toFixed(0)} s${kod ? '\n' + v.slice(-3000) : ''}`);
      if (kod) zle.push(k);
    }
  })
);
console.log(zle.length ? 'Neprošlo: ' + zle.join(', ') : 'Všechno prošlo');
process.exitCode = zle.length ? 1 : 0;

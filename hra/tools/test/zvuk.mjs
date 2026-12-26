// Zkouška zvuku: node tools/test/zvuk.mjs [část…]   (asi minuta; části: jmena hlasitosti napeti kraje svy hlasy okoli vlaky)
// Nic nepřehrává. Všechno se vykreslí mimo reproduktor ve skrytém Chromu a změří; jména zvuků se ověří rovnou ve zdrojácích.
import { build } from 'esbuild';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { open } from '../drive.mjs';
const K = path.join(import.meta.dirname, '../..'),
  chci = process.argv.slice(2),
  zabal = (o, globalName) =>
    build({
      bundle: true,
      write: false,
      logLevel: 'error',
      format: globalName ? 'iife' : 'esm',
      globalName,
      loader: { '.woff2': 'empty', '.webp': 'empty' },
      ...o
    }).then(r => r.outputFiles[0].text);
let spatne = 0;
const vysledek = (jm, { chyby, popis }, t0) => {
  console.log(`${chyby.length ? 'CHYBA ' : 'v pořádku '} ${jm}: ${popis} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  for (const c of chyby) console.log('   ' + c);
  spatne += chyby.length;
};
/** Každé jméno, které si hra řekne o zvuk, musí mít svůj zvuk, a ten nesmí být přebuzený ani mít díru. */
async function jmena() {
  const f = path.join(tmpdir(), `se-zvuk-${process.pid}.mjs`);
  fs.writeFileSync(
    f,
    await zabal({
      stdin: { contents: `export { FX } from './src/audio/sfx'; export { rng } from './src/core/rng';`, resolveDir: K, loader: 'ts' },
      platform: 'node'
    })
  );
  const { FX, rng } = await import(pathToFileURL(f).href),
    chyby = [],
    volana = new Map(),
    projdi = d => {
      for (const x of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, x.name);
        if (x.isDirectory()) projdi(p);
        else if (x.name.endsWith('.ts'))
          for (const m of fs.readFileSync(p, 'utf8').matchAll(/\bsfx\(\s*'([a-z_0-9]+)'/g)) volana.set(m[1], path.relative(K, p));
      }
    };
  projdi(path.join(K, 'src'));
  for (const [n, kde] of volana) if (!FX[n]) chyby.push(`zvuk ${n} neexistuje (${kde})`);
  let n = 0;
  for (const k in FX) {
    const { c } = FX[k].make(rng(k + '#0'), 0),
      m = c.reduce((q, x) => x.reduce((a, v) => (v !== v ? NaN : Math.max(a, Math.abs(v))), q), 0),
      dc = Math.abs(c[0].reduce((a, v) => a + v, 0) / c[0].length);
    n++;
    if (!(m > 1e-4)) chyby.push(`zvuk ${k} je prázdný nebo rozbitý`);
    else if (m > 0.9) chyby.push(`zvuk ${k} je přebuzený (${m.toFixed(2)})`);
    if (dc > 0.004) chyby.push(`zvuk ${k} má stejnosměrnou složku ${dc.toFixed(4)}`);
  }
  fs.rmSync(f, { force: true });
  return { chyby, popis: `${volana.size} jmen ze hry, ${n} zvuků` };
}
if (!chci.length || chci.includes('jmena')) {
  const t = Date.now();
  vysledek('jmena', await jmena(), t);
}
const CASTI = ['hlasitosti', 'napeti', 'kraje', 'svy', 'hlasy', 'okoli', 'vlaky'].filter(c => !chci.length || chci.includes(c));
if (CASTI.length) {
  const f = path.join(tmpdir(), `se-zvuk-${process.pid}.html`),
    js = await zabal({ entryPoints: [path.join(import.meta.dirname, 'zvuk.ts')] }, 'zvuk');
  fs.writeFileSync(f, `<!doctype html><meta charset="utf-8"><title>zvuk</title><script>${js.replaceAll('</script', '<\\/script')}</script>`);
  const p = await open(pathToFileURL(f).href, { w: 400, h: 300, limit: 420000 });
  try {
    await p.until('window.zvuk', 20000);
    for (const c of CASTI) {
      const t = Date.now();
      const v = await p.eval(`await zvuk.${c}(${c === 'vlaky' && !!process.env.VLNY})`);
      vysledek(c, v, t);
      // VLNY=složka uloží nahrávky vlaků (16 bitů, 24 kHz)
      for (const k in v.W || {}) fs.writeFileSync(path.join(process.env.VLNY, k.replaceAll(' ', '-') + '.raw'), Buffer.from(v.W[k], 'base64'));
    }
    const log = p.logs.filter(l => !/AudioContext was not allowed/.test(l));
    if (log.length) vysledek('konzole', { chyby: log.slice(0, 5).map(l => String(l).slice(0, 200)), popis: 'stránka hlásila potíže' }, Date.now());
  } finally {
    await p.close();
    fs.rmSync(f, { force: true });
  }
}
console.log(spatne ? `Zvuk: ${spatne} potíží.` : 'Zvuk v pořádku.');
process.exit(spatne ? 1 : 0);

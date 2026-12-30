// Spustí zkoušku napsanou v TypeScriptu: node tools/test/spust.mjs ekonomika
import { build } from 'esbuild';
import path from 'node:path';
import { tmpdir, setPriority } from 'node:os';
import { writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
// běží na pozadí: přednost má to, co člověk zrovna dělá
try {
  setPriority(12);
} catch {}
const f = process.argv[2],
  r = await build({
    entryPoints: [path.join(import.meta.dirname, f + '.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    logLevel: 'error',
    loader: { '.woff2': 'empty', '.webp': 'empty' }
  });
// přes soubor, ať chyba ukáže řádek, a ne celý zakódovaný balík
const ven = path.join(tmpdir(), `se-zkouska-${f}-${process.pid}.mjs`);
writeFileSync(ven, r.outputFiles[0].text);
// herní náhoda se zakládá na čase: pevný čas = pokaždé stejná zkouška. Jiné semínko: SEMINKO=7 node tools/test/spust.mjs trasy
const cas = 1.79e12 + (+process.env.SEMINKO || 0) * 7919;
Date.now = () => cas;
// zkoušky končí přes process.exit, a ten blok finally přeskočí: soubor (10 MB) by zůstal v dočasné složce napořád
process.on('exit', () => rmSync(ven, { force: true }));
await import(pathToFileURL(ven).href);

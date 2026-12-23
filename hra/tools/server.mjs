// Vývojový server: statické soubory z hra/, balení TypeScriptu za běhu a ukládání vygenerované grafiky.
//   GET  /pack/<cesta bez .ts>.js      → zabalí src nebo tools/kiln soubor přes esbuild
//   POST /save?path=assets/items.webp  → uloží tělo požadavku (jen do assets/ nebo do .tmp/)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  PORT = +(process.env.PORT || 5183);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.css': 'text/css',
  '.wav': 'audio/wav'
};
const inside = (p, base) => p === base || p.startsWith(base + path.sep);
http
  .createServer(async (q, s) => {
    try {
      const u = new URL(q.url, 'http://x'),
        p = decodeURIComponent(u.pathname);
      if (q.method === 'POST' && p === '/save') {
        const f = path.resolve(ROOT, u.searchParams.get('path') || '');
        if (!inside(f, path.join(ROOT, 'assets')) && !inside(f, path.join(ROOT, '.tmp'))) {
          s.writeHead(403).end('mimo');
          return;
        }
        const b = [];
        for await (const c of q) b.push(c);
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, Buffer.concat(b));
        s.writeHead(200).end('ok ' + Buffer.concat(b).length);
        return;
      }
      if (p.startsWith('/pack/')) {
        const entry = path.resolve(ROOT, p.slice(6).replace(/\.js$/, '.ts'));
        if (!inside(entry, ROOT)) {
          s.writeHead(403).end();
          return;
        }
        try {
          const r = await esbuild.build({
            entryPoints: [entry],
            bundle: true,
            write: false,
            format: 'esm',
            target: 'es2022',
            sourcemap: 'inline',
            loader: { '.glsl': 'text', '.webp': 'dataurl', '.png': 'dataurl', '.woff2': 'dataurl', '.svg': 'text' },
            logLevel: 'silent'
          });
          s.writeHead(200, { 'content-type': MIME['.js'], 'cache-control': 'no-store' }).end(r.outputFiles[0].contents);
        } catch (e) {
          const m = (e.errors || []).map(x => `${x.location?.file}:${x.location?.line} ${x.text}`).join('\n') || String(e);
          console.error(m);
          s.writeHead(200, { 'content-type': MIME['.js'] }).end(
            `document.body.insertAdjacentHTML('beforeend','<pre style="color:#f66;white-space:pre-wrap;position:fixed;inset:0;z-index:99;background:#100;padding:20px">'+${JSON.stringify(m.replace(/</g, '&lt;'))}+'</pre>');throw new Error(${JSON.stringify(m)})`
          );
        }
        return;
      }
      let f = path.join(ROOT, p === '/' ? 'index.html' : p);
      if (!inside(f, ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
        s.writeHead(404).end('404');
        return;
      }
      s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      fs.createReadStream(f).pipe(s);
    } catch (e) {
      s.writeHead(500).end(String(e));
    }
  })
  .listen(PORT, '127.0.0.1', () => console.log('http://localhost:' + PORT));

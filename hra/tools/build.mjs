// Sestaví celou hru do jednoho souboru HTML (písma, obrázky, mapa i zvuky uvnitř; nic nestahuje).
//   node tools/build.mjs  → dist/ (stránka, náhled a licence) a ../SovietExperience.html
//   node tools/build.mjs --robot  → .tmp/robot.html, hra se zkušebním robotem
//   node tools/build.mjs --zkus   → .tmp/bot.html, ostrá hra jen na vyzkoušení (VEN=jina.html ji uloží vedle)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
const R = path.resolve(import.meta.dirname, '..'),
  robot = process.argv.includes('--robot'),
  zkus = process.argv.includes('--zkus');
// stroje se vážou do kruhu: načíst se musí nejdřív stroje.ts, jinak ostrá hra spadne hned na titulu
const src = fs.readdirSync(R + '/src', { recursive: true }).filter(f => f.endsWith('.ts') && !/world\/stroje\d?\.ts$/.test(f)),
  mimo = src.filter(f => /from '[^']*\/stroje[234]'/.test(fs.readFileSync(R + '/src/' + f, 'utf8')));
if (mimo.length) throw new Error('stroje2–4 se berou přes stroje.ts, ne přímo: ' + mimo.join(', '));
const r = await esbuild.build({
  entryPoints: [R + (robot ? '/tools/test/opice.ts' : '/src/main.ts')],
  bundle: true,
  write: false,
  minify: !robot,
  format: 'esm',
  target: 'es2022',
  loader: { '.glsl': 'text', '.webp': 'dataurl', '.png': 'dataurl', '.woff2': 'dataurl', '.svg': 'text' },
  legalComments: 'none'
});
const A = {};
for (const f of ['items.webp', 'urovne.webp', 'portraits.webp', 'lide.webp', 'auta.webp', 'zacatky.webp']) {
  const p = R + '/assets/' + f;
  if (fs.existsSync(p)) A[f] = 'data:image/webp;base64,' + fs.readFileSync(p).toString('base64');
  else console.warn('chybí', f);
}
// licence cizích částí musí být u každé kopie, proto jsou i uvnitř stránky
const LIC = fs.readFileSync(R + '/LICENCE-TRETICH-STRAN.txt', 'utf8'),
  WEB = 'https://garon.cz/sovietexperience/',
  POPIS =
    'Temné RPG o přežití v zemi po válce. Prohledávej paneláky, stav továrnu na dvoře, obchoduj mezi 343 městy a rozsviť celý Svaz. Zdarma v prohlížeči.',
  // čtyři okna, v jednom se svítí
  IKONA = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#12161b"/><path d="M6 6h8v8H6zM18 6h8v8h-8zM6 18h8v8H6z" fill="#34414e"/><path d="M18 18h8v8h-8z" fill="#ffc45a"/></svg>`,
  hlava = `<meta name="description" content="${POPIS}"><link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(IKONA)}"><link rel="canonical" href="${WEB}"><meta property="og:type" content="website"><meta property="og:locale" content="cs_CZ"><meta property="og:title" content="SovietExperience"><meta property="og:description" content="Rozsviť okno. Pak dům. Pak celou zemi."><meta property="og:url" content="${WEB}"><meta property="og:image" content="${WEB}nahled.jpg"><meta name="twitter:card" content="summary_large_image">`;
const js = r.outputFiles[0].text.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--'),
  html = `<!DOCTYPE html>
<html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"><meta name="theme-color" content="#08090a"><title>SovietExperience</title>${hlava}<link rel="artifact-thumbnail" href="thumb.png"><meta name="claude:search" content="SovietExperience je temné RPG s přežitím, tahovým bojem, továrnou a obchodem na mapě Sovětského svazu po válce, inspirované hrami Day R, Vampire's Fall 2 a Factorio. Hráč prohledává paneláky, staví stroje a obranu na dvoře, obchoduje mezi 343 městy ve čtrnácti krajích a postupně rozsvěcuje okna, domy, města a celou zemi. Otevřený konec, tvorba postavy, dovednosti, frakce. Hraje se v prohlížeči, hlavně na počítači."><style>html,body{margin:0;height:100%;background:#050607;color:#e6d8ae;overflow:hidden}#nac{position:fixed;left:50%;top:50%;width:9px;height:9px;margin:-4px;border-radius:50%;background:#ff5a36;box-shadow:0 0 18px 5px #ff3a1a66;animation:nac 1.5s ease-in-out infinite alternate;z-index:50}@keyframes nac{from{opacity:.12}to{opacity:.85}}</style><!--
${LIC}--></head><body><div id="app"></div><div id="nac"></div><script>globalThis.__ASSETS__=${JSON.stringify(A)}</script><script type="module">${js}</script></body></html>`;
if (/-->|--!>|<!--/.test(LIC)) throw new Error('Licence by rozbila komentář ve stránce.');
fs.mkdirSync(R + (robot || zkus ? '/.tmp' : '/dist'), { recursive: true });
if (robot || zkus) fs.writeFileSync(R + '/.tmp/' + (process.env.VEN || (robot ? 'robot.html' : 'bot.html')), html);
else {
  fs.writeFileSync(R + '/dist/index.html', html);
  fs.writeFileSync(R + '/dist/licence.txt', LIC);
  fs.copyFileSync(R + '/assets/nahled.jpg', R + '/dist/nahled.jpg');
  fs.writeFileSync(path.resolve(R, '../SovietExperience.html'), html);
}
console.log('hotovo', (html.length / 1048576).toFixed(2) + ' MB');

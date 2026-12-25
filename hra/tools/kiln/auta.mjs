// Vyfotí vozidla do garáže a složí atlas:  node tools/kiln/auta.mjs [id id …] [--spp=24] [--big] [--atlas]
//   bez id   = přepálí všechna vozidla (jezdí i vrak) a složí assets/auta.webp: sloupec na vozidlo × 2 řady dlaždic 320 × 200
//   s id     = přepálí jen vyjmenovaná (id = jezdí i vrak, id:0 = jen jezdí, id:1 = jen vrak) a atlas složí, když jsou hotové všechny dlaždice
//   --atlas  = jen složit z hotových dlaždic;  --dlazdice = jen vypálit, neskládat;  --big uloží i velké náhledy
// Dlaždice a kontrolní arch jsou v .tmp/auta3d/, stránku balí vývojový server na portu 5183.
import { open } from '../drive.mjs';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  TMP = ROOT + '/.tmp/auta3d',
  LIMIT = 300000,
  a = process.argv.slice(2),
  opt = Object.fromEntries(
    a
      .filter(x => x.startsWith('--'))
      .map(x => x.slice(2).split('='))
      .map(([k, v]) => [k, v ?? true])
  ),
  chci = a.filter(x => !x.startsWith('--')),
  spp = +opt.spp || 24,
  t0 = Date.now();
// pořadí sloupců = pořadí v seznamu vozidel
const SEZNAM = fs.readFileSync(ROOT + '/src/data/auta.ts', 'utf8').split('export const AUTA')[1].split('\n];')[0],
  IDS = [...SEZNAM.matchAll(/^\s*(?:A\(\{ )?id: '(\w+)'/gm)].map(m => m[1]),
  dlazdice = (id, vrak) => `${TMP}/dlazdice/${id}${vrak ? '_vrak' : ''}.png`,
  prace = (chci.length ? chci : IDS).flatMap(x => {
    const [id, r] = x.split(':');
    if (!IDS.includes(id)) throw new Error('neznám vozidlo ' + id + ', mám: ' + IDS.join(' '));
    return r === undefined
      ? [
          [id, false],
          [id, true]
        ]
      : [[id, r === '1']];
  });
if (!opt.atlas) {
  const p = await open(`http://localhost:${process.env.PORT || 5183}/tools/kiln/auta.html`, { w: 400, h: 300, limit: 280000 });
  try {
    await p.until('window.K', 60000);
    for (const [id, vrak] of prace) console.log(await p.eval(`await K.fire('${id}',${vrak},{spp:${spp},big:${!!opt.big}})`));
    if (p.logs.length) console.log(p.logs.slice(0, 12).join('\n'));
  } finally {
    await p.close();
  }
}
const L = [false, true].flatMap(v => IDS.map(id => dlazdice(id, v))),
  chybi = L.filter(f => !fs.existsSync(f)),
  magick = (...x) => execFileSync('magick', x);
if (opt.dlazdice) console.log('dlaždice jsou v ' + TMP + '/dlazdice');
else if (chybi.length) console.log('atlas neskládám, chybí: ' + chybi.map(f => path.basename(f, '.png')).join(' '));
else {
  const png = TMP + '/atlas.png',
    webp = TMP + '/auta.webp';
  magick('montage', ...L, '-background', 'none', '-geometry', '320x200+0+0', '-tile', IDS.length + 'x2', 'PNG32:' + png);
  // nejvyšší kvalita, která se vejde do limitu: barva roste zhruba o 3,6 % na stupeň, průhlednost je pořád stejná
  const zkus = q => {
    const { stderr } = spawnSync('cwebp', ['-mt', '-q', String(q), '-alpha_q', '100', '-m', '6', png, '-o', webp + '.zk'], { encoding: 'utf8' });
    return { vel: fs.statSync(webp + '.zk').size, kryti: +(/transparency:\s+(\d+)/.exec(stderr)?.[1] ?? 0) };
  };
  let q = 0,
    dal = +opt.q || 77;
  for (let i = 0; i < 5 && dal > q; i++) {
    const { vel, kryti } = zkus(dal);
    if (vel <= LIMIT) (fs.renameSync(webp + '.zk', webp), (q = dal));
    if (opt.q) break;
    dal = Math.min(95, dal + Math.floor(Math.log((LIMIT - kryti) / (vel - kryti)) / 0.036));
  }
  fs.rmSync(webp + '.zk', { force: true });
  if (!q) throw new Error('atlas se nevejde do ' + LIMIT / 1000 + ' kB');
  fs.copyFileSync(webp, ROOT + '/assets/auta.webp');
  magick(
    'montage',
    ...IDS.flatMap(id => [dlazdice(id, false), dlazdice(id, true)]),
    '-background',
    '#b2966f',
    '-geometry',
    '320x200+6+6',
    '-tile',
    '4x',
    '-quality',
    '93',
    TMP + '/atlas.jpg'
  );
  console.log(`assets/auta.webp ${(fs.statSync(webp).size / 1000).toFixed(0)} kB (kvalita ${q}), ${IDS.length} × 2 dlaždic 320 × 200`);
}
console.log('hotovo za', Date.now() - t0, 'ms');
process.exit(0);

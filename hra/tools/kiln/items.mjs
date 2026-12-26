// Vypálí předměty a složí atlas:  node tools/kiln/items.mjs [id id …] [--spp=28] [--big] [--force] [--atlas]
//   bez id   = přepálí jen předměty, jejichž zdroj se změnil, a složí assets/items.webp + assets/items.json (úplně načisto asi 5 minut, beze změny pár vteřin)
//   s id     = jen zkouška vyjmenovaných předmětů a kontrolní arch .tmp/items/sheet.jpg; --big uloží i náhledy 768 px
//   --force  = všechno znovu;  --atlas = jen složit z hotových dlaždic
import { open } from '../drive.mjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = path.dirname(fileURLToPath(import.meta.url)),
  ROOT = path.resolve(DIR, '../..'),
  TMP = ROOT + '/.tmp/items',
  CELLS = TMP + '/cells',
  a = process.argv.slice(2),
  opt = Object.fromEntries(
    a
      .filter(x => x.startsWith('--'))
      .map(x => {
        const [k, v] = x.slice(2).split('=');
        return [k, v ?? true];
      })
  ),
  want = a.filter(x => !x.startsWith('--')),
  spp = +opt.spp || 28;
const t0 = Date.now(),
  rd = f => fs.readFileSync(`${DIR}/items/${f}`, 'utf8');
fs.mkdirSync(CELLS, { recursive: true });
const IDS = rd('reg.ts')
  .match(/IDS =\s*'([^']+)'/)[1]
  .split(' ');
// otisk zdroje: kus kódu předmětu + pomocné funkce jeho souboru (a souborů, ze kterých bere) + společný základ
const files = fs.readdirSync(DIR + '/items').filter(f => /^i\d\d_.*\.ts$/.test(f));
{
  // stránka s pecí importuje všechno přes jeden soubor
  const t = '// Píše tools/kiln/items.mjs, neupravovat.\n' + files.map(f => `import './${f.slice(0, -3)}';`).join('\n') + '\n',
    v = DIR + '/items/vse.ts';
  if (!fs.existsSync(v) || fs.readFileSync(v, 'utf8') !== t) fs.writeFileSync(v, t);
}
const blk = {},
  help = {},
  dep = {};
for (const f of files) {
  let s = rd(f);
  dep[f] = [f, ...[...s.matchAll(/from '\.\/(i\d\d_\w+)'/g)].map(m => m[1] + '.ts')];
  s = s.replace(/^import .*$/gm, '');
  help[f] = s.replace(/^I\.(\w+) = [\s\S]*?^};$/gm, (m, id) => {
    blk[id] = [f, m];
    return '';
  });
}
const base = ['kit.ts', 'mat.ts', 'mats.ts', 'glsl.ts', 'pt.ts', 'bvh.ts'].map(rd).join(''),
  sig = id => {
    const b = blk[id];
    return b
      ? createHash('sha1')
          .update(base + b[1] + dep[b[0]].map(f => help[f]).join('') + spp)
          .digest('hex')
      : null;
  },
  MF = TMP + '/cells.json',
  done = fs.existsSync(MF) ? JSON.parse(fs.readFileSync(MF, 'utf8')) : {},
  cell = id => `${CELLS}/${id}.png`;
const miss = IDS.filter(id => !blk[id]);
if (miss.length) console.log('bez zdroje:', miss.join(' '));
// --podepis = dlaždice platí dál, jen se změnil společný základ, který je nemění
if (opt.podepis) {
  for (const id of IDS) if (blk[id] && done[id]) done[id] = sig(id);
  fs.writeFileSync(MF, JSON.stringify(done));
  console.log('podepsáno', IDS.length);
  process.exit(0);
}
const todo = want.length ? want : opt.atlas ? [] : IDS.filter(id => blk[id] && (opt.force || done[id] !== sig(id) || !fs.existsSync(cell(id))));
// zavírání Chromu umí narazit na ještě nedopsaný dočasný profil (ENOTEMPTY); to nesmí shodit pálení
const shut = async p => {
  try {
    await p.close();
  } catch (e) {
    if (!String(e.path).includes('se-chrome-')) throw e;
    await nap(2000);
    try {
      fs.rmSync(e.path, { recursive: true, force: true, maxRetries: 8, retryDelay: 400 });
    } catch {}
  }
};
// na přetíženém stroji se Chrome někdy nerozběhne včas: uklidit nedoběhlý proces (jen vlastní potomky) a zkusit to znovu
const nap = ms => new Promise(r => setTimeout(r, ms)),
  kids = () => {
    try {
      return execFileSync('pgrep', ['-P', String(process.pid)])
        .toString()
        .trim()
        .split('\n')
        .map(Number);
    } catch {
      return [];
    }
  };
const start = async () => {
  for (let n = 1; ; n++)
    try {
      return await open(`http://localhost:${process.env.PORT || 5183}/tools/kiln/items.html`, { w: 400, h: 300, limit: 300000 });
    } catch (e) {
      for (const k of kids())
        try {
          const d = execFileSync('ps', ['-ww', '-o', 'command=', '-p', String(k)])
            .toString()
            .match(/--user-data-dir=(\S*se-chrome-\w+)/)?.[1];
          process.kill(k, 'SIGKILL');
          await nap(1500);
          if (d) fs.rmSync(d, { recursive: true, force: true, maxRetries: 8, retryDelay: 400 });
        } catch {}
      if (n > 5) throw e;
      console.log(`Chrome se nerozběhl (${e.message}), pokus ${n + 1}`);
      await nap(6000 * n);
    }
};
for (let i = 0; i < todo.length; i += 10) {
  // po deseti, ať Chrome nedrží paměť a stihne se hlídací limit
  const p = await start();
  try {
    await p.until('window.K', 60000);
    await p.eval('await K.ready;1');
    for (const id of todo.slice(i, i + 10))
      try {
        console.log(await p.eval(`await K.fire(${JSON.stringify(id)},{spp:${spp},big:${!!opt.big || !want.length}})`));
        done[id] = sig(id);
        // vedle může péct někdo jiný: sloučit, ne přepsat
        const ted = fs.existsSync(MF) ? JSON.parse(fs.readFileSync(MF, 'utf8')) : {};
        fs.writeFileSync(MF, JSON.stringify({ ...ted, [id]: sig(id) }));
      } catch (e) {
        console.log(id, 'CHYBA', String(e.message).slice(0, 900));
        process.exitCode = 1;
      }
    if (p.logs.length) console.log(p.logs.slice(0, 12).join('\n'));
  } finally {
    await shut(p);
  }
}
const kdo = opt.kdo ? '-' + opt.kdo : '';
const M = (...x) => execFileSync('magick', x),
  arch = (ids, n, m) => {
    const f = ids.map(cell).filter(x => fs.existsSync(x));
    M('montage', ...f, '-background', '#b2966f', '-geometry', '192x192+4+4', '-tile', n + 'x', TMP + `/s192${kdo}.png`);
    M(
      'montage',
      ...f,
      '-background',
      '#b2966f',
      '-filter',
      'Lanczos',
      '-resize',
      '64x64',
      '-geometry',
      '64x64+6+6',
      '-tile',
      m + 'x',
      TMP + `/s64${kdo}.png`
    );
    M(TMP + `/s192${kdo}.png`, TMP + `/s64${kdo}.png`, '-background', '#b2966f', '-append', '-quality', '94', TMP + `/sheet${kdo}.jpg`);
  };
if (want.length) arch(want, Math.min(6, want.length), 12);
else {
  const no = IDS.filter(id => !fs.existsSync(cell(id)));
  if (IDS.length < 75 || no.length) {
    console.log('atlas neskládám, chybí:', no.join(' ') || 'id');
    process.exit(1);
  }
  M(
    'montage',
    ...IDS.map(cell),
    '-background',
    'none',
    '-geometry',
    '192x192+0+0',
    '-tile',
    '9x' + Math.ceil(IDS.length / 9),
    'PNG32:' + TMP + '/atlas.png'
  );
  fs.mkdirSync(ROOT + '/assets', { recursive: true });
  execFileSync('cwebp', ['-quiet', '-mt', '-q', '80', '-alpha_q', '90', '-m', '4', TMP + '/atlas.png', '-o', TMP + '/items.webp']);
  fs.renameSync(TMP + '/items.webp', ROOT + '/assets/items.webp');
  fs.writeFileSync(ROOT + '/assets/items.json', JSON.stringify({ size: 192, cols: 9, ids: IDS }));
  arch(IDS, 9, 18);
  console.log(`assets/items.webp ${(fs.statSync(ROOT + '/assets/items.webp').size / 1024).toFixed(0)} kB, ${IDS.length} předmětů`);
}
console.log('hotovo za', Date.now() - t0, 'ms');

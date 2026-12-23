// Pustí opici do několika světů najednou a sečte, co našla.
//   node tools/build.mjs --robot && node tools/test/opice.mjs [světů] [sekund] [najednou]
import { open } from '../drive.mjs';
import fs from 'node:fs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  n = +(process.argv[2] || 4),
  sek = +(process.argv[3] || 45),
  na = +(process.argv[4] || 3),
  S0 = +(process.env.SEED || 1),
  CLS = 'hornik,veteran,zlodejka,doktorka,elektrikar,ridic,kuchar,mechanik,ucitel,hudebnik'.split(','),
  KRAJ = 'sever,asie,stred,dalny,jih,ukraj,jakut,ural,povolzi,zsibir,pobalti,kavkaz,kazach,vsibir'.split(','),
  Q = Array.from({ length: n }, (_, i) => S0 + i),
  V = [];
await Promise.all(
  Array.from({ length: na }, async () => {
    for (let s; (s = Q.shift());) {
      let p;
      try {
        p = await open(`file://${K}/.tmp/robot.html?auto=${CLS[s % 10]}&seed=${s * 131}&kraj=${KRAJ[s % 14]}&q=0`, {
          w: 1280,
          h: 760,
          limit: sek * 1000 + 100000,
          jenTohle: true
        });
        p.on(
          'Debugger.paused',
          d =>
            (p.stoji = d.callFrames
              .slice(0, 16)
              .map(f => f.functionName + ':' + (f.location.lineNumber + 1))
              .join(' < '))
        );
        await p.cmd('Debugger.enable');
        await p.until('!!(window.opice&&window.se&&window.se.G&&window.se.G.me)', 60000);
        const h = p.eval(`await opice({seed:${s},ms:${sek * 1000},stupen:${s % 4 === 0 ? 0.35 : 1}})`);
        h.catch(() => {});
        const visi = (async () => {
          await new Promise(r => setTimeout(r, sek * 1000 + 20000).unref());
          void p.cmd('Debugger.pause').catch(() => {});
          await p.wait(2500);
          throw new Error('VISÍ ' + (p.stoji || '?'));
        })();
        visi.catch(() => {});
        V.push(JSON.parse(await Promise.race([h, visi])));
      } catch (e) {
        console.log('SPADLO svět', s, String(e).slice(0, 900));
      }
      await p?.close().catch(() => {});
    }
  })
);
fs.writeFileSync(path.join(K, '.tmp/opice.json'), JSON.stringify(V));
const C = {},
  sum = k => V.reduce((a, o) => (Object.entries(o[k]).forEach(([q, x]) => (a[q] = (a[q] || 0) + x)), a), {});
for (const o of V) for (const [k, x] of Object.entries(o.chyby)) (((C[k] ||= { n: 0, s: new Set(), stopa: x.stopa }).n += x.n), C[k].s.add(o.seed));
console.log(
  'světů',
  V.length,
  'akcí',
  V.reduce((a, o) => a + o.akci, 0),
  'druhů prvků',
  V.map(o => o.prvku).join(' ')
);
console.log('okna', JSON.stringify(sum('okna')));
console.log('činy', JSON.stringify(sum('akce')));
for (const [k, x] of Object.entries(C).sort((a, b) => b[1].s.size - a[1].s.size || b[1].n - a[1].n))
  console.log(`\n${x.n}× (světy ${[...x.s].join(',')})  ${k}\n     ${x.stopa}`);
process.exit(0);

// Chůze klávesami naživo: node tools/build.mjs --robot && node tools/test/chuzezive.mjs
// Drží klávesy jako hráč a podívá se, že projde dveřmi bytu, vyjde na schody a z ulice vejde do domu.
import path from 'node:path';
import { open } from '../drive.mjs';
const R = path.join(import.meta.dirname, '../..'),
  F = process.argv[2] || path.join(R, '.tmp/robot.html'),
  p = await open('file://' + path.resolve(F) + '?auto=hornik&seed=777&q=0', { w: 1200, h: 760, limit: 110000, jenTohle: true }),
  zle = [];
const over = (ok, t) => (console.log((ok ? '✓ ' : '✗ ') + t), ok || zle.push(t));
await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
await p.eval(`window.bezOken=1; se.ui.cur && se.ui.close(true); se.S.goals.uvod=1; 1`);
await p.wait(600);
const drz = (k, dolu) =>
    p.eval(
      `for (const k of ${JSON.stringify(k)}) dispatchEvent(new KeyboardEvent('${dolu ? 'keydown' : 'keyup'}', { key: k, code: 'Key' + k.toUpperCase() })); 1`
    ),
  kde = () => p.eval(`({ x: se.G.me.x, z: se.G.me.z, f: se.G.floor ? se.G.floor.f : null, okno: se.ui.cur || '' })`);
/** Drží klávesy, dokud neplatí podmínka. */
async function jdi(k, dokud, ms = 5000) {
  await drz(k, true);
  const ok = await p.until(dokud, ms).then(
    () => true,
    () => false
  );
  await drz(k, false);
  await p.wait(250);
  return ok;
}
const D = await p.eval(
  `se.G.floor.lvl.doors.filter(d => d.kind === 'vnitrni' && d.side === 'N' && se.G.mine ? se.G.floor.flat(d.flat) && se.G.c.own.some(k => k.endsWith('/' + d.flat)) : 0).map(d => [d.x, d.z, d.open])`
);
over(D.length > 1, `doma jsou dveře: ${D.length}`);
for (const [x, z] of D.slice(0, 3))
  for (const [k, kam, dz] of [
    [['w', 'd'], 'nahoru', 0],
    [['d'], 'jen doprava', 0],
    [['w'], 'jen nahoru', 0],
    [['s', 'a'], 'zpátky dolů', -1]
  ]) {
    // jednou klávesou se ke dveřím klouže podél zdi, tak se začíná vedle nich
    const o = k.length > 1 ? 1 : k[0] === 'd' ? -1 : 1,
      z0 = z + dz,
      x0 = (await p.eval(`se.G.lvl.step(${x}, ${z0}, ${o}, 0) && !se.G.occu(${x + o}, ${z0})`)) ? x + o : x;
    await p.eval(`se.G.me.at(${x0}, ${z0}); se.ui.cur && se.ui.close(true); 1`);
    await p.wait(200);
    const ok = await jdi(k, dz ? `se.G.me.z >= ${z}` : `se.G.me.z < ${z}`);
    over(ok, `dveře ${x},${z} ${kam} z ${x0},${z0}${ok ? '' : ': stojí ' + JSON.stringify(await kde())}`);
  }
// z ulice do domu a zase ven
await p.eval(
  `(async()=>{ const en=se.G.city.entries.find(e=>e.b===se.G.c.base.b&&e.sec===se.G.c.base.sec); window.en=en; se.G.exit(); return 1; })()`
);
await p.until('!se.G.floor && !se.G.lock', 8000);
await p.wait(400);
await p.eval(`se.G.me.at(...en.out); 1`);
await p.wait(300);
const N = (await p.eval('en.side')) === 'N';
over(await jdi(N ? ['w', 'd'] : ['w', 'a'], '!!se.G.floor && !se.G.lock', 8000), 'z ulice se vejde do domu');
await p.wait(500);
if (await p.eval('!!se.G.floor && se.G.floor.f === 0 && !!se.G.floor.exit')) {
  await p.eval(`se.ui.cur && se.ui.close(true); se.G.me.at(...se.G.floor.exit[1]); 1`);
  await p.wait(300);
  over(await jdi(N ? ['s', 'a'] : ['s', 'd'], '!se.G.floor && !se.G.lock', 8000), 'z domu se vyjde na ulici');
  over(
    !(await p.until('!!se.G.floor', 1200).then(
      () => true,
      () => false
    )),
    'a zůstane se venku'
  );
}
const L = p.logs.filter(l => /error|uncaught/i.test(String(l)));
over(!L.length, 'bez chyb ' + String(L[0] || '').slice(0, 200));
console.log(zle.length ? `chůze: ${zle.length} vad` : 'chůze klávesami v pořádku');
await p.close();
process.exit(zle.length ? 1 : 0);

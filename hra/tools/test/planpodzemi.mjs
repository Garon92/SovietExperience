// Plán podzemí: kam se klikne, tam postava dojde; značka udělá totéž co v chodbě a jde přepnout na město i na Svaz.
// Pouští se: node tools/build.mjs --robot && node tools/test/planpodzemi.mjs [kam uložit obrázky]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  FOTO = process.argv[2],
  vady = [],
  t0 = Date.now(),
  cas = k => process.env.CAS && console.log(((Date.now() - t0) / 1000).toFixed(1), k),
  p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=4242&kraj=jakut&q=1`, {
    w: 1512,
    h: 860,
    limit: 100000,
    jenTohle: true
  }),
  E = s => p.eval(s),
  plati = async (co, js) => (await E(js)) || vady.push(co),
  foto = async n => FOTO && (await p.shot(path.join(FOTO, `podz${n}.jpg`), { scale: 0.7 })),
  /** Střed místa na obrazovce podle dlaždice. */
  bod = (x, z) =>
    E(`(() => { const s = document.querySelector('.pdm svg'), v = s.viewBox.baseVal, r = s.getBoundingClientRect();
      return [r.left + ((${x} + 0.5 - v.x) / v.width) * r.width, r.top + ((${z} + 0.5 - v.y) / v.height) * r.height]; })()`),
  /** Hru postrčí o tolik kroků dopředu, kolik jich cesta chce: na rychlosti počítače pak nezáleží. */
  dojdi = () => E('(() => { const G = se.G; for (let i = 0; i < 1600 && (G.me.path.length || G.me.moving); i++) G.update(0.05); return 1; })()'),
  dolu = async () => {
    await E(`(() => { const G = se.G, z = G.c.pz; G.ui.cur && G.ui.close(true); G.enterFloor(z.b, z.sec, -2, 'sachta', { x: 0, z: 0, r: 0.4 });
      for (const u of G.units) u.dispose(); G.units = []; G.mode = 'volno'; G.lock = false; return 1; })()`);
    await p.wait(500);
  };
try {
  await p.until('!!(window.se && se.G && se.G.me && !se.G.lock)', 60000);
  // náhodná příhoda ani nová úroveň by cestu přerušit neměly; tady se zkouší jen chůze
  await E(
    'window.bezOken = 1; se.S.goals.uvod = 1; delete se.S.uvod; se.S.hp = 90; se.G.ui.situace = () => Promise.resolve(); se.G.ui.level = () => {}; 1'
  );
  await plati('v Jakutsku není podzemí', '!!se.G.c.pz');
  cas('hra běží');
  await dolu();
  await E('for (const R of se.G.floor.rooms) if (!/^(skala|p_zem|p_voda)$|3$/.test(R.type)) R.seen = true; 1');
  await p.key('m');
  await p.wait(400);
  await plati('klávesa M neotevřela plán', 'se.G.ui.cur === "podzemi"');
  await foto(1);
  await plati(
    'značky nejsou kulaté',
    `[...document.querySelectorAll('.pdm>span')].every(s => { const r = s.getBoundingClientRect(); return Math.abs(r.width - r.height) < 1; })`
  );
  // nejvzdálenější známá místnost
  const cil = await E(`(() => { const G = se.G, F = G.floor, L = F.lvl; let n = null, D = 0;
    for (const R of F.rooms) if (R.seen) for (const c of R.cells) { if (!L.free(...c)) continue; const q = L.path([G.me.x, G.me.z], c, { shut: true }); if (q && q.length > D) (D = q.length, n = c); }
    return n && [...n, D]; })()`);
  if (!cil) vady.push('není kam jít');
  else {
    const [x, y] = await bod(cil[0], cil[1]);
    await p.mouse('mouseMoved', x, y);
    await p.wait(200);
    await plati('pod myší není vidět cesta', `document.querySelector('.pdm .pdc').getAttribute('points').split(' ').length > 5`);
    await foto(2);
    await p.click(x, y);
    await p.wait(120);
    await plati('po kliknutí zůstal plán otevřený', 'se.G.ui.cur === ""');
    await plati('postava se nevydala na cestu', 'se.G.me.path.length > 3');
    await foto(3);
    await dojdi();
    await plati('nedošla na místo: ' + cil, `se.G.me.x === ${cil[0]} && se.G.me.z === ${cil[1]}`);
  }
  cas('došel');
  // vedle do tmy se nejde
  await p.key('m');
  await p.wait(300);
  {
    const r = await E(`(() => { const r = document.querySelector('.pdm').getBoundingClientRect(); return [r.left + 3, r.top + 3]; })()`);
    await p.click(...r);
    await p.wait(100);
    await plati('klik do neznáma něco udělal', 'se.G.ui.cur === "podzemi" && !se.G.me.path.length');
  }
  // záložky: město, Svaz a zpátky
  for (const [m, cur] of [
    ['mesto', 'map'],
    ['podz', 'podzemi'],
    ['zeme', 'map'],
    ['podz', 'podzemi']
  ]) {
    await E(`document.querySelector('#wn [data-m="${m}"]').click(); 1`);
    await p.wait(450);
    await plati('záložka ' + m, `se.G.ui.cur === "${cur}"`);
    if (m === 'mesto') await foto(4);
  }
  cas('záložky');
  // značka agregátu: dojde se k němu a otevře se totéž okénko jako v chodbě
  await E(`document.querySelector('.pdm [data-k="stroj"]').click(); 1`);
  await dojdi();
  await plati('u agregátu se nic neotevřelo', '!!se.G.ui.cur && !!document.querySelector("#wn h3")');
  await foto(5);
  await E('se.G.ui.close(); 1');
  cas('agregát');
  // k poklopu se dojde a vyleze se na ulici
  await E('se.G.c.pz.o = [0, 1, 2]; 1');
  await p.key('m');
  await p.wait(300);
  await E(`document.querySelector('.pdm [data-k="z1"]').click(); 1`);
  await dojdi();
  await p
    .until('!se.G.floor && !se.G.lock', 15000)
    .catch(async () =>
      vady.push(
        'poklopem se nevylezlo: ' +
          (await E('JSON.stringify([se.G.ui.cur, se.G.mode, se.G.lock, se.G.me.path.length, !!se.G.goalAct, se.G.units.length])'))
      )
    );
  cas('venku');
  await foto(6);
  if (p.logs.some(l => /CHYBA|Uncaught/.test(l))) vady.push('chyba v konzoli: ' + p.logs.find(l => /CHYBA|Uncaught/.test(l)));
} catch (e) {
  vady.push('spadlo to: ' + e.message);
} finally {
  await p.close();
}
console.log(vady.length ? `${vady.length} vad\n  ` + vady.join('\n  ') : 'plán podzemí v pořádku');
process.exit(vady.length ? 1 : 0);

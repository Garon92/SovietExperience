// Pohled shora se musí přepnout tlačítkem i klávesou všude, kde je tlačítko vidět: v bytě, venku, při stavění, zařizování i v boji.
//   node tools/build.mjs --robot && node tools/test/pohled.mjs [byt|fotka|ulice|stavba|zarid|zaridulici|boj|nahled…]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  ven = 'se.G.floor && se.G.exit()',
  KDE = {
    byt: ['', '!!se.G.floor'],
    // kdo si prohlédl pohlednici, tomu hra vyfotila záběr šikmo: pohled mu to zamknout nesmí
    fotka: [`window.fotka = 0; se.T.POH.obrazTehdy(se.G, se.T.POHLEDY.find(q => se.S.cities[q.m])?.id || se.T.POHLEDY[0].id).then(u => (window.fotka = u ? 1 : -1))`, '!!se.G.floor && window.fotka === 1'],
    zarid: [`se.ui.cmd('zarid')`, 'se.ui.zar.on'],
    ulice: ['', '!se.G.floor', ven],
    stavba: [`se.ui.cmd('stavba')`, 'se.ui.st.on', ven],
    zaridulici: [`se.ui.cmd('ulice')`, 'se.ui.zar.on || se.ui.ulc.on', ven],
    boj: [
      `(() => { const G = se.G, q = [[2,0],[0,2],[-2,0],[0,-2],[3,0],[0,3]].map(a => [G.me.x + a[0], G.me.z + a[1]]).find(q => G.lvl.free(...q)), u = G.foe('krysa', 'zkr:0', q, G.units, G.lvl.y, 'bloudi'); u.vis = true; u.angry = true; G.fight(true, u); })()`,
      `se.G.mode === 'boj'`,
      ven
    ]
  },
  chci = process.argv.slice(2),
  jmena = Object.keys(KDE).filter(n => !chci.length || chci.includes(n));
let spatne = 0;
await Promise.all(
  [0, 1].map(async k => {
    const moje = jmena.filter((_, i) => i % 2 === k);
    if (!moje.length) return;
    const p = await open(`file://${K}/.tmp/robot.html?auto=hornik&seed=777&q=0`, { w: 1512, h: 860, limit: 100000, jenTohle: true });
    try {
      for (const n of moje) {
        const [js, uz, pred] = KDE[n];
        await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
        await p.eval(`se.S.goals.uvod = 1; window.bezOken = 1; se.ui.cur && se.ui.close(true); 1`);
        if (pred) {
          await p.eval(`${pred}; 1`);
          await p.until('!se.G.floor && !se.G.lock', 9000);
        }
        if (js) await p.eval(`${js}; 1`);
        await p.until(uz, 9000);
        await p.wait(500);
        const sklon = () => p.eval('se.G.e.strmost'),
          b = await p.eval(
            `(() => { const e = document.querySelector('.shr'), r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return { x, y, vidi: !!r.width && e.contains(document.elementFromPoint(x, y)) } })()`
          );
        let s0 = await sklon();
        // v boji tlačítko není, tam přepíná jen klávesa. Všude jinde vidět být musí
        const klik = b.vidi || n !== 'boj';
        for (const [cim, f] of [
          ['tlačítko', () => p.click(b.x, b.y)],
          ['klávesa E', () => p.key('e')],
          ['tlačítko zpátky', () => p.click(b.x, b.y)],
          ['klávesa E zpátky', () => p.key('e')]
        ].filter(([c]) => klik || c.startsWith('klávesa'))) {
          await f();
          await p.wait(900);
          const s = await sklon(),
            ok = (b.vidi || !klik) && Math.abs(s - s0) > 3;
          if (!ok) spatne++;
          console.log(`${ok ? 'ok   ' : 'CHYBA'} ${n}: ${cim} (${s0.toFixed(1)} → ${s.toFixed(1)})${b.vidi || !klik ? '' : ', tlačítko není vidět'}`);
          s0 = s;
        }
        await p.eval(`se.ui.zar.on && se.ui.zar.close(); se.ui.st.on && se.ui.st.close(); se.ui.ulc.on && se.ui.ulc.close(); 1`);
        await p.wait(300);
      }
      const ch = p.logs.filter(x => /Uncaught|TypeError|CHYBA/.test(x));
      if (ch.length) (spatne++, console.log('CHYBA v konzoli:', ch.slice(0, 3)));
    } catch (e) {
      spatne++;
      console.log('CHYBA', String(e).slice(0, 300));
    }
    await p.close();
  })
);
// ——— s nástrojem v ruce: pohled se pod ležící myší pohne a klik postaví přesně to, co ukazoval náhled ———
if (!chci.length || chci.includes('nahled')) {
  const p = await open(`file://${K}/.tmp/robot.html?auto=hornik&seed=777&q=0`, { w: 1512, h: 860, limit: 100000, jenTohle: true });
  try {
    await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
    await p.eval(`se.S.goals.uvod = 1; window.bezOken = 1; se.ui.cur && se.ui.close(true); bohaty(0.5); se.G.floor && se.G.exit(); 1`);
    await p.until('!se.G.floor && !se.G.lock', 9000);
    await p.eval(`se.ui.cmd('stavba'); 1`);
    await p.until('se.ui.st.on', 9000);
    await p.wait(900);
    await p.eval(`window.nah = () => { const g = se.G.yv.ghost, q = se.ui.st.cil; return { vidi: !!g?.visible, x: g?.position.x, z: g?.position.z, n: se.G.yard.y.m.length, L: se.G.yard.y.m.map(m => [m.k, m.x, m.z]) }; };
      window.podM = (x, y) => { const a = se.G.e.screenToPlane(x, y, 0), k = se.ui.st.tool, [w, d] = se.G.yard.size(k, se.ui.st.r), u = Math.round(a.x - w / 2), v = Math.round(a.z - d / 2); return [u, v, !se.ui.st.why(k, u, v)]; }; 1`);
    for (const [k, zmena, zpet] of [
      ['pec', () => p.key('e'), () => p.key('e')],
      ['sklad', (x, y) => p.wheel(x, y, -380), (x, y) => p.wheel(x, y, 380)],
      ['sklad', () => p.key('e'), () => p.key('e')]
    ]) {
      // ranní zprávy po posunutém čase
      await p.eval(`se.ui.cur && se.ui.close(true); 1`);
      await p.eval(`se.ui.st.tool === '${k}' || se.ui.st.cmd('k:${k}'); 1`);
      await p.wait(200);
      const sit = () =>
        p.eval(
          `(() => { const V = []; for (let x = 330; x <= 1180; x += 34) for (let y = 170; y <= 600; y += 34) if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') V.push([x, y, ...podM(x, y)]); return V; })()`
        );
      const a = await sit();
      await zmena(756, 400);
      await p.wait(1200);
      const b = await sit();
      await zpet(756, 400);
      await p.wait(1200);
      // místo, které po změně pohledu míří jinam a obojí je volné
      const q = a.map((v, i) => [v, b[i]]).find(([v, w]) => w && v[4] && w[4] && Math.abs(v[2] - w[2]) + Math.abs(v[3] - w[3]) > 1);
      if (!q) {
        spatne++;
        console.log(
          `CHYBA nahled ${k}: nenašlo se místo na zkoušku (${a.length} bodů, volných ${a.filter(v => v[4]).length} a ${b.filter(v => v[4]).length}), v ruce ${await p.eval('se.ui.st.tool')}: ${await p.eval(`[...new Set([[30,30],[35,29],[26,26],[20,20]].map(q => se.ui.st.why('${k}', ...q)))].join(', ')`)}`
        );
        continue;
      }
      const [x, y] = q[0];
      await p.mouse('mouseMoved', x, y);
      await p.wait(300);
      const pred = await p.eval('nah()');
      await zmena(x, y);
      await p.wait(1200);
      const ukaz = await p.eval('nah()'),
        cil = await p.eval(`podM(${x}, ${y})`);
      await p.mouse('mousePressed', x, y);
      await p.mouse('mouseReleased', x, y);
      await p.wait(500);
      const po = await p.eval('nah()'),
        novy = po.L.find(m => !ukaz.L.some(n => n.join() === m.join())),
        posun = Math.hypot(ukaz.x - pred.x, ukaz.z - pred.z);
      const ok = pred.vidi && ukaz.vidi && posun > 0.9 && novy && novy[0] === k && novy[1] === cil[0] && novy[2] === cil[1];
      if (!ok) spatne++;
      console.log(`${ok ? 'ok   ' : 'CHYBA'} nahled ${k}: náhled se posunul o ${posun.toFixed(1)}, míří na ${cil}, stojí ${novy}`);
      await zpet(x, y);
      await p.wait(900);
    }
    const ch = p.logs.filter(x => /Uncaught|TypeError|CHYBA/.test(x));
    if (ch.length) (spatne++, console.log('CHYBA v konzoli:', ch.slice(0, 3)));
  } catch (e) {
    spatne++;
    console.log('CHYBA nahled', String(e).slice(0, 300));
  }
  await p.close();
}
console.log(spatne ? `Neprošlo: ${spatne}` : 'ok');
process.exit(spatne ? 1 : 0);

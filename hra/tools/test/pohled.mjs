// Pohled shora se musí přepnout tlačítkem i klávesou všude, kde je tlačítko vidět: v bytě, venku, při stavění, zařizování i v boji.
//   node tools/build.mjs --robot && node tools/test/pohled.mjs [byt|ulice|stavba|zarid|zaridulici|boj…]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  ven = 'se.G.floor && se.G.exit()',
  KDE = {
    byt: ['', '!!se.G.floor'],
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
console.log(spatne ? `Neprošlo: ${spatne}` : 'ok');
process.exit(spatne ? 1 : 0);

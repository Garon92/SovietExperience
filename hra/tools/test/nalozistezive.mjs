// Ložiska na plánu města naživo: pod myší řeknou, co se tu kope, klik ukáže kartu a Dojít dovede až na dosah. Na telefonu stačí klepnout.
//   node tools/build.mjs --robot && node tools/test/nalozistezive.mjs [složka na obrázky]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  kam = process.argv[2];
let vad = 0;
const over = (ok, t) => (ok ? console.log('ok', t) : (vad++, console.log('VADA', t)));
const hraj = async (w, h, touch) => {
  const jm = `${w}×${h}`,
    p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&q=0`, {
      w,
      h,
      dpr: 1,
      touch,
      limit: 110000,
      jenTohle: true
    }),
    J = js => p.eval(`(() => { ${js} })()`),
    foto = async n => kam && (await p.shot(path.join(kam, `${n}-${w}.png`)));
  try {
    await p.until('!!(window.robot && window.se && se.G && se.G.me && !se.G.lock)', 60000);
    await J(
      'se.S.goals.uvod = 1; window.bezOken = 1; se.G.rizika = () => {}; se.ui.situace = async () => {}; se.G.alarm = se.G.fight = () => {}; se.S.b = 0; se.S.body = 0; se.ui.close(); if (se.G.floor) se.G.exit();'
    );
    await p.until('!se.G.floor && !se.G.lock', 15000);
    await p.wait(900);
    await J("se.ui.close(); se.ui.map('mesto');");
    await p.wait(1200);
    await foto('plan');
    const H = JSON.parse(await J('return JSON.stringify(se.G.city.heaps.map(h => [h.k, h.x, h.z, h.q || 1]))')),
      druhu = new Set(H.map(q => q[0])).size;
    // poloha značek se spočítá z bublin: plán se projede myší
    const najdi = new Map();
    if (!touch) {
      for (let y = 70; y < h - 20; y += 11)
        for (let x = 20; x < w - 20; x += 15) {
          // rychleji než skutečnou myší: stejná událost rovnou plánu
          const t =
            await J(`const c = [...document.querySelectorAll('canvas')].find(c => c.style.cursor && c.isConnected && c.style.touchAction === 'none');
            c.dispatchEvent(new PointerEvent('pointermove', { clientX: ${x}, clientY: ${y}, pointerType: 'mouse', bubbles: true }));
            const t = document.querySelector('#tip'); return t?.classList.contains('on') && /nevytěží/.test(t.textContent) ? t.textContent : '';`);
          if (t && !najdi.has(t)) najdi.set(t, [x, y]);
        }
      over(najdi.size >= Math.min(druhu, 3), `${jm}: pod myší se ozvalo ${najdi.size} různých ložisek, ve městě je ${druhu} druhů`);
      const [t, [x, y]] = [...najdi].at(-1) || ['', [0, 0]];
      over(/rypadlo/i.test(t), `${jm}: bublina mluví i o rypadle`);
      await p.mouse('mouseMoved', x, y);
      await p.wait(200);
      await foto('bublina');
      await p.click(x, y);
    } else {
      // na telefonu se klepne na nejbližší haldu u domova; hledá se kolem hráče, který je uprostřed
      let je = false;
      for (let r = 20; r < 130 && !je; r += 14)
        for (let a = 0; a < 6.28 && !je; a += Math.max(0.25, 14 / r)) {
          await p.tap(w / 2 + Math.cos(a) * r, h / 2 + 30 + Math.sin(a) * r * 0.7);
          await p.wait(25);
          je = await J("return /nevytěží/.test(document.querySelector('.crd')?.textContent || '')");
          if (!(await p.eval('!!se.ui.cur'))) break;
        }
    }
    await p.wait(300);
    const karta = await J("const c = document.querySelector('.crd'); return c ? c.textContent : '';");
    over(/Jedno kopání: \d× /.test(karta) && /Nikdy se nevytěží/.test(karta), `${jm}: karta řekne, co se tu kope (${karta.slice(0, 110)})`);
    const box = JSON.parse(
      await J("const r = document.querySelector('.crd')?.getBoundingClientRect(); return JSON.stringify(r ? [r.x, r.y, r.right, r.bottom] : [])")
    );
    over(box.length && box[0] >= 0 && box[1] >= 0 && box[2] <= w && box[3] <= h, `${jm}: karta je celá na obrazovce (${box.map(Math.round)})`);
    await foto('karta');
    const jde = await J('const b = document.querySelector(\'.crd [data-tam="1"]\'); if (!b || b.disabled) return false; b.click(); return true;');
    over(jde, `${jm}: z karty se dá běžet`);
    await p.wait(600);
    await p.until('!se.G.me.path.length', 45000).catch(() => {});
    const d = await J(
      'return Math.min(...se.G.city.heaps.map(h => Math.max(h.x - se.G.me.x, se.G.me.x - h.x - 2, h.z - se.G.me.z, se.G.me.z - h.z - 2)))'
    );
    over(d <= 1, `${jm}: doběhl až k ložisku (${d})`);
    await p.until("[...document.querySelectorAll('.mk, .zn, [data-k]')].length >= 0", 1000).catch(() => {});
    await p.wait(400);
    await foto('tam');
  } catch (e) {
    over(false, `${jm}: zkouška spadla: ` + String(e).slice(0, 300));
  }
  const chyby = p.logs.filter(l => /error|Uncaught/i.test(String(l)));
  over(!chyby.length, `${jm}: bez chyb v konzoli ` + chyby.slice(0, 2).join(' ').slice(0, 200));
  await p.close();
};
await Promise.all([hraj(1440, 900, false), hraj(390, 844, true)]);
console.log(vad ? `${vad} vad` : 'ložiska na plánu v pořádku');
process.exit(vad ? 1 : 0);

// Materiál přibývá, i když hráč jen stojí s věcí v ruce: ceny v liště i náhled se musí přebarvit samy, bez pohnutí myší, a zase zpátky, když ubyde.
//   node tools/build.mjs --robot && node tools/test/cenylisty.mjs
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..');
let spatne = 0;
const ok = (co, v, ...x) => {
  if (!v) spatne++;
  console.log(`${v ? 'ok   ' : 'CHYBA'} ${co}`, ...(v ? [] : x));
};
const p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&q=0`, {
  w: 1512,
  h: 860,
  limit: 100000,
  jenTohle: true
});
try {
  await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
  await p.eval(`se.S.goals.uvod = 1; window.bezOken = 1; se.ui.cur && se.ui.close(true);
    window.vyber = C => { for (const L of [se.S.inv, se.S.store]) for (let i = L.length - 1; i >= 0; i--) if (C.some(c => c[0] === L[i].i)) L.splice(i, 1); };
    window.dej = C => { for (const [i, n] of C) se.S.store.push({ i, n }); };
    1`);
  for (const [kde, prikaz, lista, vec, ven] of [
    ['byt', 'zarid', '.zar', '[data-s^="n:"]', false],
    ['dvůr', 'stavba', '#st', '[data-s="k:pec"]', true],
    ['ulice', 'ulice', '.uli', '[data-s^="n:"]', true]
  ]) {
    if (ven && (await p.eval('!!se.G.floor'))) {
      await p.eval('se.G.exit(); 1');
      await p.until('!se.G.floor && !se.G.lock', 9000);
    }
    await p.eval(`se.ui.cmd('${prikaz}'); 1`);
    await p.until(`!!document.querySelector('${lista} ${vec}')`, 9000);
    await p.wait(600);
    await p.eval('se.ui.cur && se.ui.close(true); 1');
    const C = await p.eval(
        `(window.B = document.querySelector('${lista} ${vec}'), [...B.querySelectorAll('span u')].map(u => [u.querySelector('[data-i]').dataset.i, parseInt(u.textContent)]))`
      ),
      stav = () =>
        p.eval(`(() => { const h = document.querySelector('${lista} .sth'); return {
          karta: !B.classList.contains('no'), ceny: [...B.querySelectorAll('span u')].map(u => +!u.classList.contains('no')).join(''),
          ruka: !/Chybí/.test(h.textContent) && !h.classList.contains('bad'), veta: h.textContent, tip: (B.dataset.tip.match(/máš \\d+/g) || []).join(), tataz: B.isConnected }; })()`),
      vse = C.map(() => 1).join(''),
      nic = C.map(() => 0).join('');
    // nemá nic: v liště i v ruce červená
    await p.eval(`vyber(${JSON.stringify(C)}); 1`);
    await p.wait(700);
    await p.eval('B.click(); 1');
    await p.wait(300);
    let a;
    for (const [x, y] of [0.5, 0.42, 0.58, 0.35, 0.65, 0.28, 0.72].flatMap(x => [0.45, 0.35, 0.55, 0.28, 0.62].map(y => [x, y]))) {
      await p.mouse('mouseMoved', Math.round(1512 * x), Math.round(860 * y));
      await p.wait(60);
      a = await stav();
      if (/Chybí/.test(a.veta)) break;
    }
    ok(`${kde}: bez materiálu je červená karta, ceny i věc v ruce`, !a.karta && a.ceny === nic && /Chybí/.test(a.veta), JSON.stringify(a));
    // dorazí první surovina a od té chvíle se myš ani nehne
    if (C.length > 1) {
      await p.eval(`dej([${JSON.stringify(C[0])}]); 1`);
      await p.wait(900);
      a = await stav();
      ok(`${kde}: zbělá jen to, co dorazilo`, !a.karta && a.ceny === '1' + nic.slice(1) && !a.ruka, JSON.stringify(a));
    }
    await p.eval(`dej(${JSON.stringify(C.slice(C.length > 1 ? 1 : 0))}); 1`);
    await p.wait(900);
    a = await stav();
    ok(`${kde}: s materiálem zbělá karta, ceny i věc v ruce`, a.karta && a.ceny === vse && a.ruka, JSON.stringify(a));
    ok(`${kde}: bublina ví, kolik toho je`, a.tip === C.map(c => 'máš ' + c[1]).join(), a.tip);
    ok(`${kde}: karta zůstala pod myší ta samá`, a.tataz);
    if (process.env.FOTO) await p.shot(`${K}/.tmp/sn/ceny-${prikaz}.png`, { scale: 1 });
    await p.eval(`vyber(${JSON.stringify(C)}); 1`);
    await p.wait(900);
    a = await stav();
    ok(`${kde}: když ho stroje spotřebují, zase zčervená`, !a.karta && a.ceny === nic && /Chybí/.test(a.veta), JSON.stringify(a));
    await p.eval(`document.querySelector('${lista} [data-s="x"]').click(); 1`);
    await p.wait(500);
    if (await p.eval(`!!document.querySelector('${lista} ${vec}')`)) await p.eval(`document.querySelector('${lista} [data-s="x"]').click(); 1`);
    await p.wait(400);
  }
  const L = p.logs.filter(l => /error|TypeError|Uncaught/i.test(String(l)));
  ok('konzole bez chyb', !L.length, String(L[0]).slice(0, 300));
} catch (e) {
  spatne++;
  console.log('CHYBA', String(e).slice(0, 400));
}
await p.close();
console.log(spatne ? `${spatne} vad` : 'ceny v lištách v pořádku');
process.exit(spatne ? 1 : 0);

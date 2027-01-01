// Hledání a dlouhé seznamy očima hráče: dílna k hledanému slovu vybere to, co z něj vznikne, v Zápisníku se dojde ke každému známému
// a z plánu města jde k domu dojít i doběhnout.
//   node tools/build.mjs --robot && node tools/test/hledej.mjs
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..');
let zle = 0;
const ok = (co, b, t = '') => (b || zle++, console.log(b ? '  ok   ' : 'CHYBA  ', co, b ? '' : JSON.stringify(t).slice(0, 400)));
const p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&q=0`, {
  w: 1512,
  h: 860,
  limit: 150000,
  jenTohle: true
});
const napis = async t => {
  await p.eval(
    `(() => { const i = document.querySelector('#wn .hl input'); i.focus(); i.value = ${JSON.stringify(t)}; i.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`
  );
  await p.wait(80);
};
try {
  await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 60000);
  await p.eval('se.S.goals.uvod = 1; window.bezOken = 1; window.bohaty(0.62); se.G.rizika = () => {}; 1');
  await p.wait(600);
  // ——— dílna: na každou surovinu, kterou jde vyrobit, a máme ji jen na to, co ji spotřebuje ———
  const L = await p.eval(`(() => {
    const R = se.T.RECEPTY, I = se.T.ITEMS, out = new Set(R.map(r => r.out));
    se.S.plany = R.map(r => r.id);
    return [...new Set(R.flatMap(r => r.need.map(n => n[0])).filter(i => out.has(i)))].map(i => [i, I[i].cs, R.filter(r => r.need.some(n => n[0] === i)).map(r => r.id)]);
  })()`);
  ok('surovin, které jde vyrobit, je dost', L.length >= 8, L.length);
  for (const [i, cs, kam] of L) {
    for (const id of kam.slice(0, 3)) {
      await p.eval(
        `(() => { const S = se.S, r = se.T.RECEPTY.find(q => q.id === ${JSON.stringify(id)}); se.ui.close(); S.inv = r.need.map(([i, n]) => se.T.kusy(i, n)); S.store = []; se.ui.dilna(); return 1; })()`
      );
      await napis(cs);
      const q = await p.eval(`(() => {
        const V = [...document.querySelectorAll('#wn .vr')], on = V.findIndex(e => e.classList.contains('on')), h = document.querySelector('#wn .vrna');
        return { n: V.length, on, jm: document.querySelector('#wn .de .nz b')?.textContent, h: h ? V.indexOf(h.nextElementSibling) : -1, L: V.map(e => e.querySelector('b').textContent), vy: document.querySelector('#wn [data-vy="1"]')?.textContent };
      })()`);
      ok(`„${cs}“ se surovinami na ${id}: vybere se výrobek`, q.jm === cs, q);
      ok(`„${cs}“: nadpis dělí výrobky a to, na co se používá`, q.h < 0 ? q.L.every(x => x.toLowerCase().includes(cs.toLowerCase())) : q.h > q.on, q);
    }
  }
  await p.eval('se.ui.close(); 1');
  // ——— známí: všech 130 se dá najít ———
  await p
    .eval(
      `(() => {
    const S = se.S; S.lide = {};
    for (let n = 0; n < 130; n++) { const c = se.T.novyClovek('z' + n, se.T.rngT(n + 1), 'sever'); c.mesto = n % 2 ? 'inta' : 'vorkuta'; c.kde = undefined; c.os = undefined; c.name = 'Znám' + String(n).padStart(3, '0') + ' Petrov'; c.pam = [['caj', 1440 * (n + 1)]]; if (n % 10 === 0) c.mrtvy = 1; S.lide['z' + n] = c; }
    se.ui.zapisnik('lide'); return 1; })()`
    )
    .catch(e => ok('známí jdou připravit', false, String(e).slice(0, 200)));
  const karet = () => p.eval(`document.querySelectorAll('#wn .zli > div').length`);
  ok('napřed šedesát', (await karet()) === 60, await karet());
  for (const ma of [120, 130]) {
    await p.eval(
      `(() => { const s = document.querySelector('#wn .st'); s.scrollTop = s.scrollHeight; const b = document.querySelector('#wn [data-dal]'); window.ys = s.scrollTop; b.click(); return 1; })()`
    );
    await p.wait(80);
    ok(`po kliknutí ${ma}`, (await karet()) === ma, await karet());
    ok('seznam neodskočí nahoru', await p.eval(`Math.abs(document.querySelector('#wn .st').scrollTop - window.ys) < 3`));
  }
  ok('na konci už není co ukazovat', !(await p.eval(`!!document.querySelector('#wn [data-dal]')`)));
  await p.eval(`se.ui.zapisnik('lide'); 1`);
  await napis('znam000');
  ok(
    'hledá se i mezi nevypsanými',
    (await karet()) === 1 && /000/.test(await p.eval(`document.querySelector('#wn .zli b').textContent`)),
    await karet()
  );
  await napis('inta');
  ok('hledá se i podle města', (await karet()) === 60 && (await p.eval(`!!document.querySelector('#wn [data-dal]')`)), await karet());
  await napis('nikdotakový');
  ok('když nikdo, tak to řekne', /Nikoho/.test(await p.eval(`document.querySelector('#wn .zli').textContent`)));
  await p.eval('se.S.lide = {}; se.ui.close(); 1');
  // ——— z plánu města: dojít i doběhnout ———
  for (const beh of [0, 1]) {
    await p.eval(`se.G.exit && se.G.floor && se.G.exit(); 1`);
    await p.until('!se.G.floor && !se.G.lock', 15000);
    await p.eval(`se.S.nrg = 90; se.S.inv = []; se.G.me.stop?.(); se.ui.map('mesto'); 1`);
    await p.wait(700);
    // kliká se do mapy jako myší, dokud se neotevře karta domu, ke kterému se dá dojít
    let b = ['', ''];
    for (let n = 0; n < 60 && !b[1]; n++) {
      await p.click(500 + (n % 10) * 55, 250 + Math.floor(n / 10) * 70);
      await p.wait(60);
      if (await p.eval(`se.ui.cur !== 'map'`)) await p.eval(`se.G.me.path = []; se.ui.map('mesto'); 1`);
      b = await p.eval(
        `(() => { const t = document.querySelector('[data-tam="${beh}"]'); return t && !t.disabled ? [t.dataset.tip || '', t.textContent.trim()] : ['', '']; })()`
      );
    }
    await p.shot(`${K}/.tmp/plan-beh${beh}.png`);
    ok(`plán města: tlačítko ${beh ? 'Běžet' : 'Dojít'}`, b[1] === (beh ? 'Běžet' : 'Dojít'), b);
    if (!b[1]) continue;
    await p.eval(`document.querySelector('[data-tam="${beh}"]').click(); 1`);
    await p.wait(500);
    const s = await p.eval(`[se.ui.cur || '', !!se.G.me.run, se.G.me.path?.length || 0]`);
    ok(`plán města: postava ${beh ? 'běží' : 'jde'}`, s[0] === '' && s[2] > 0 && s[1] === !!beh, s);
    await p.eval('se.G.me.path = []; 1');
    await p.wait(200);
  }
  const C = p.logs.filter(x => /CHYBA|Uncaught|TypeError/.test(x));
  ok('bez chyb v konzoli', !C.length, C.slice(0, 3));
} catch (e) {
  ok('doběhlo', false, String(e).slice(0, 300));
} finally {
  await p.close();
}
console.log(zle ? `hledání: ${zle} vad` : 'hledání v pořádku');
process.exit(zle ? 1 : 0);

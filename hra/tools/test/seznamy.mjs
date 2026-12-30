// Dlouhé seznamy při klikání: co je pod myší, tam po kliknutí zůstane a seznam neodskočí nahoru. Projde každé okno hry, posune všechno,
// co se posouvat dá, a klikne na věc uprostřed. Kliknutí smí věc odebrat, ale nesmí pod myš přitáhnout jinou, na kterou by šel druhý klik.
//   node tools/build.mjs --robot && node tools/test/seznamy.mjs [okno…]
import { open } from '../drive.mjs';
import path from 'node:path';
import { OKNA } from './okna-seznam.mjs';
const K = path.join(import.meta.dirname, '../..'),
  chci = process.argv.slice(2).filter(a => !a.includes('/')),
  [dil, dilu] = (process.argv.slice(2).find(a => a.includes('/')) || '1/1').split('/').map(Number),
  // okna, kde se klikem odejde jinam, nebo kde klik věc odnese do vedlejšího seznamu a řada se má srovnat
  NAVIC = {
    vchodyoprava: `(() => { for (const e of se.G.city.entries.slice(0, 16)) { const h = se.G.house(e.b, e.sec); h.mine = true; h.el = h.top = 0; } se.S.store.push({ i: 'drat', n: 400, q: 0, d: 80 }, { i: 'trubka', n: 400, q: 0, d: 80 }, { i: 'soucastky', n: 400, q: 0, d: 80 }); se.ui.base('domy'); })()`,
    nastenkaplna: `(() => { for (const j of se.G.jobs2()) j.on = false; se.ui.board(); })()`
  };
/** Kde je v řádku víc tlačítek, kliká se na to, po kterém okno zůstane. */
const NAKLIK = { vchodyoprava: '[data-op]', vchodyhodne: '[data-op]' };
/** Běží ve stránce: posune seznamy doprostřed a najde, na co se bude klikat. */
function najdi(kam) {
  const w = document.querySelector('#wn .w, #wn .pop2') || document.querySelector('#wn > *') || document.querySelector('#st'),
    r = [];
  if (!w) return r;
  const P = [...w.querySelectorAll('*'), w].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 60);
  P.forEach((e, i) => {
    e.scrollTop = Math.round((e.scrollHeight - e.clientHeight) * 0.6);
    const b = e.getBoundingClientRect(),
      // zavírací a přepínací tlačítka jsou v hlavičce, ta se neposouvá; tady jde jen o řádky seznamu
      L = [...e.querySelectorAll('button:not(:disabled), .it[data-k]')].filter(x => {
        const q = x.getBoundingClientRect();
        return (
          (!kam || x.matches(kam)) &&
          q.width > 8 &&
          q.top > b.top + 30 &&
          q.bottom < b.bottom - 6 &&
          !x.closest('.no') &&
          !x.parentElement.closest('button')
        );
      });
    L.sort(
      (x, y) => Math.abs(x.getBoundingClientRect().top - (b.top + b.height / 2)) - Math.abs(y.getBoundingClientRect().top - (b.top + b.height / 2))
    );
    if (!L[0]) return;
    const q = L[0].getBoundingClientRect();
    r.push([i, Math.round(q.left + Math.min(q.width / 2, 40)), Math.round(q.top + q.height / 2)]);
  });
  return r;
}
/** Běží ve stránce: kde jsou seznamy a co leží pod myší. */
function stav(x, y) {
  const w = document.querySelector('#wn .w, #wn .pop2') || document.querySelector('#wn > *') || document.querySelector('#st');
  if (!w) return null;
  const P = [...w.querySelectorAll('*'), w].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 60),
    e = document.elementFromPoint(x, y)?.closest('[data-i], .pra, .slip, .cd, .tdr, .o, li, button'),
    karta = e?.matches('button') ? e.closest('.obk') || e : e,
    // řádek poznáme podle jména, ne podle čísel: počty a ceny se kliknutím mění
    jm =
      e &&
      (e.dataset.i ||
        (karta.querySelector('h3, b') || karta).textContent
          .replace(/[\d\s.,×+−-]+/g, ' ')
          .trim()
          .slice(0, 40));
  return {
    cls: (w.className || w.id) + '|' + P.map(p => p.className).join(),
    y: P.map(p => Math.round(p.scrollTop)),
    max: P.map(p => p.scrollHeight - p.clientHeight),
    jm: jm || ''
  };
}
/** Kde klik věc odnese a zbylé se srazí: tady se hlídá jen posunutí. Nový dům se pod řádkem rozbalí a dvojklik hlídá sám. */
const JENKUSY = new Set(['novydum']);
let vad = 0,
  klik = 0;
const p = await open(`file://${K}/.tmp/robot.html?auto=hornik&seed=777&q=0`, { w: 1280, h: 620, limit: 420000, jenTohle: true }),
  vada = (n, t) => (vad++, console.log(`VADA ${n}: ${t}`));
try {
  await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
  await p.eval('se.S.goals.uvod = 1; window.bezOken = 1; window.bohaty(0.62); 1');
  await p.wait(900);
  const V = Object.entries({ ...OKNA, ...NAVIC }).filter(([n], i) => (chci.length ? chci.includes(n) : i % dilu === dil - 1));
  for (const [n, js] of V) {
    const otevri = async () => {
      await p.eval(`(() => { se.ui.close(); if (se.ui.st.on) se.ui.st.cmd('x'); se.G.lock = 0; ${js}; return 1 })()`);
      await p.wait(/yard|map/.test(js) ? 900 : 350);
    };
    await otevri();
    if (process.env.FOTO) await p.shot(`${K}/.tmp/sez-${n}.png`);
    const kolik = JSON.parse(await p.eval(`JSON.stringify((${najdi})(${JSON.stringify(NAKLIK[n] || '')}))`)).length;
    for (let i = 0; i < kolik; i++) {
      if (i) await otevri();
      const c = JSON.parse(await p.eval(`JSON.stringify((${najdi})(${JSON.stringify(NAKLIK[n] || '')}))`))[i];
      if (!c) continue;
      const [ktery, x, y] = c,
        cti = async () => JSON.parse(await p.eval(`JSON.stringify((${stav})(${x}, ${y}))`));
      await p.mouse('mouseMoved', x, y);
      await p.wait(40);
      const A = await cti();
      await p.click(x, y);
      await p.wait(260);
      const B = await cti();
      if (process.env.FOTO) await p.shot(`${K}/.tmp/sez-${n}-po${i}.png`);
      klik++;
      // klik otevřel něco jiného: to je v pořádku, hlídá se jen okno, které zůstalo
      if (process.env.VIC && A?.cls !== B?.cls) console.log(n, ktery, A?.cls, '⇒', B?.cls);
      if (!A || !B || A.cls !== B.cls) continue;
      const ma = Math.min(A.y[ktery], B.max[ktery]);
      if (Math.abs(B.y[ktery] - ma) > 3 && !JENKUSY.has(n)) vada(n, `seznam po kliknutí na „${A.jm}“ odskočil z ${A.y[ktery]} na ${B.y[ktery]}`);
      if (process.env.VIC) console.log(n, ktery, A.jm, '→', B.jm, A.y[ktery], B.y[ktery]);
      if (A.jm && B.jm && A.jm !== B.jm && !JENKUSY.has(n)) vada(n, `pod myší se „${A.jm}“ vyměnilo za „${B.jm}“`);
    }
  }
  for (const t of JSON.parse(await p.eval('JSON.stringify(Object.keys(window.O?.chyby || {}))'))) vada('konzole', t.slice(0, 300));
} catch (e) {
  vada('spadlo', String(e).slice(0, 300));
} finally {
  await p.close();
}
console.log(vad ? `Seznamy: ${vad} vad` : `Seznamy při klikání: ${klik} kliků, v pořádku`);
process.exit(vad ? 1 : 0);

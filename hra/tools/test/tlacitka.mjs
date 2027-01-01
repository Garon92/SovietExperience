// Klikne ve všech oknech na každé živé tlačítko a hlídá, že se něco stane. Tlačítko, které mlčí, je vada.
//   node tools/build.mjs --robot && node tools/test/tlacitka.mjs [okno…]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  chci = process.argv.slice(2),
  stavba = 'if (!se.ui.st.on) se.ui.yard();',
  OKNA = {
    batoh: `se.ui.cmd('bag')`,
    dilna: 'se.ui.dilna()',
    vybava: `se.ui.dilna('vybava')`,
    domov: 'se.ui.base()',
    lide: `se.ui.base('lide')`,
    vchody: `se.ui.base('domy')`,
    novydum: `se.ui.base('domy'); document.querySelector('#wn [data-stav]').click()`,
    hrnec: 'se.ui.hrnec()',
    postava: `se.ui.cmd('postava')`,
    uroven: 'se.S.pts = 2; se.ui.level()',
    mesto: `se.ui.map('mesto')`,
    zeme: `se.ui.map('zeme')`,
    moc: `se.ui.cmd('moc')`,
    cas: 'se.ui.rest()',
    zapisnik: `se.ui.cmd('zapisnik')`,
    kronika: `se.ui.zapisnik('kronika')`,
    veci: `se.ui.zapisnik('veci')`,
    souperi: `se.ui.zapisnik('souperi')`,
    cisla: `se.ui.zapisnik('cisla')`,
    radio: `se.ui.cmd('radio')`,
    klavesy: `se.ui.menu(); document.querySelector('#wn [data-kl]').click()`,
    trziste: 'se.ui.trh()',
    vykup: `se.ui.trh('vykup')`,
    zakazky: `se.ui.trh('zakazky')`,
    dluhy: `se.ui.trh('dluhy')`,
    autoplac: 'se.ui.auta()',
    nastenka: 'se.ui.board()',
    vchod: `se.ui.captured(Object.keys(se.G.c.houses)[0] || '0/0')`,
    stavba,
    sablony: stavba + `se.ui.st.cmd('c:sab')`,
    vyzkum: stavba + `se.ui.st.cmd('vy')`,
    prehled: stavba + `se.ui.st.cmd('pr')`,
    stroj: stavba + 'se.ui.st.machine(se.G.yard.y.m[0])'
  };
/** Běží ve stránce: seznam živých tlačítek okna a otisk toho, co je vidět i uložené. */
const POMOC = `
window.TL = () => [...document.querySelectorAll('#wn .w button, #wn .mp button, #wn .w [data-t], #wn .w [data-a], #wn .w [data-x], #st button')].filter(b => {
  if (b.disabled || b.closest('[disabled]') || !b.offsetWidth || /\\b(on|off)\\b/.test(b.className)) return false;
  // lišta stavění pod otevřeným oknem: na tu se kliknout nedá
  if (b.closest('#st') && document.querySelector('#wn .w')) return false;
  // data-x nese i pojmenovaná věc: její obrázek není tlačítko
  if (/^{/.test(b.dataset.dal || '') && !b.dataset.k) return false;
  const c = getComputedStyle(b);
  return c.visibility !== 'hidden' && c.pointerEvents !== 'none' && +c.opacity > 0.1;
});
window.OT = () => {
  const bez = e => (e ? e.innerHTML : '').replace(/ class="[^"]*hov[^"]*"/g, '');
  const s = { ...se.S, last: 0, t: 0, kde: 0 };
  return [se.ui.cur, se.ui.st.on, bez(document.querySelector('#wn')), bez(document.querySelector('#st')), JSON.stringify(s), se.G.mode, se.G.lock, !!se.G.floor, se.ui.wm ? [se.ui.wm.view.x | 0, se.ui.wm.view.y | 0, se.ui.wm.view.s.toFixed(2)] : ''].join('~');
};
window.JM = b => (b.dataset.tip || b.textContent || b.className).trim().split('|')[0].replace(/\\s+/g, ' ').slice(0, 40) + ' [' + Object.entries(b.dataset).filter(([k]) => !/^(tip|tic|hov)/.test(k)).map(([k, v]) => k + '=' + String(v).slice(0, 18)).join(' ') + ']';
window.HL = [];
if (!window.HLok) { window.HLok = 1; const t0 = se.ui.toast.bind(se.ui); se.ui.toast = (a, ...z) => { HL.push(a); return t0(a, ...z); }; }
1`;
let mrtvych = 0,
  kliku = 0;
const jmena = Object.keys(OKNA).filter(n => !chci.length || chci.includes(n)),
  hlasky = new Set();
await Promise.all(
  [0, 1, 2].map(async k => {
    const p = await open(`file://${K}/.tmp/robot.html?auto=hornik&seed=777&q=0`, { w: 1512, h: 860, limit: 110000, jenTohle: true });
    try {
      await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
      await p.eval('se.S.goals.uvod = 1; window.bezOken = 1; window.bohaty(0.62); 1');
      await p.wait(700);
      await p.eval(POMOC);
      const otevri = async js => {
        await p.eval(`(() => { se.ui.close(); if (se.ui.st.on && !${js.startsWith(stavba)}) se.ui.st.cmd('x'); ${js}; return 1 })()`);
        if (js.startsWith(stavba)) await p.until('se.ui.st.on', 8000).catch(() => 0);
        await p.wait(js.startsWith(stavba) || /map/.test(js) ? 260 : 60);
      };
      for (const n of jmena.filter((_, i) => i % 3 === k)) {
        const js = OKNA[n],
          bylo = new Set();
        await otevri(js);
        for (let i = 0; i < 70; i++) {
          // vždycky první tlačítko, na které se ještě neklikalo; stejná se rozliší jen podle popisu
          const jm = await p.eval(
            `(() => { const b = TL().find(b => !(${JSON.stringify([...bylo])}).includes(JM(b))); if (!b) return ''; window.B0 = b; return JM(b) })()`
          );
          if (!jm) break;
          bylo.add(jm);
          kliku++;
          await p.eval('HL.length = 0; window.A0 = OT(); B0.click(); 1');
          let r = '';
          for (let i = 0; i < 5 && r !== 'ok'; i++) {
            await p.wait(50);
            r = await p.eval(`OT() !== A0 ? 'ok' : HL.length ? 'hláška: ' + HL.join(' / ') : 'NIC'`);
          }
          if (r === 'NIC') {
            mrtvych++;
            console.log(`MRTVÉ ${n}: ${jm}`);
          } else if (r !== 'ok') hlasky.add(`${n}: ${jm} → ${r}`);
          await otevri(js);
        }
      }
      for (const t of JSON.parse(await p.eval('JSON.stringify([...(window.chybiIkony || [])])'))) {
        mrtvych++;
        console.log('CHYBÍ IKONA', t);
      }
    } catch (e) {
      mrtvych++;
      console.log('SPADLO', String(e).slice(0, 300));
    } finally {
      await p.close();
    }
  })
);
for (const h of hlasky) console.log('  jen ' + h);
console.log(`${kliku} kliknutí, ${mrtvych} mrtvých`);
process.exit(mrtvych ? 1 : 0);

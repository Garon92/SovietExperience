// Všechna okna hry na obrazovce telefonu: ke každému tlačítku se musí dát dojet prstem, na výšku i na šířku, a větší písmo se opravdu zvětší.
//   node tools/build.mjs --robot && node tools/test/mobilokna.mjs [okno…]
import { open } from '../drive.mjs';
import path from 'node:path';
import { OKNA, stavba } from './okna-seznam.mjs';
import { listy, neklikne, poPismenkach, presSebe } from './okna-dosah.mjs';
const K = path.join(import.meta.dirname, '../..'),
  chci = process.argv.slice(2);
/** Co se v okně roluje dolů a přitom i do strany: řádek je širší než telefon. Pásy, které se do strany posouvat mají, dolů nerolují; strom výzkumu smí oboje. */
const doStrany = `() => [...document.querySelectorAll('#wn, #wn *')].filter(e => {
  const s = getComputedStyle(e);
  return /auto|scroll/.test(s.overflowX) && /auto|scroll/.test(s.overflowY) && e.scrollWidth > e.clientWidth + 3 && e.clientHeight > 120 && !e.matches('.vs');
}).map(e => (e.className || e.id || e.tagName) + ' ' + e.clientWidth + ' < ' + e.scrollWidth)`;
/** Běží ve stránce: ovládání, ke kterému se hráč nedostane, ani když okno posune. */
function nedosazne() {
  const o = new Set(),
    H = innerHeight,
    W = innerWidth;
  for (const e of document.querySelectorAll('#wn :is(button,a[href],input,select,.dopl .it[data-k])')) {
    const b = e.getBoundingClientRect();
    if (b.width < 3 || b.height < 3 || getComputedStyle(e).visibility === 'hidden') continue;
    let x = (b.left + b.right) / 2,
      y = (b.top + b.bottom) / 2,
      jde = true;
    for (let a = e.parentElement; a && a.id !== 'wn'; a = a.parentElement) {
      const c = getComputedStyle(a),
        r = a.getBoundingClientRect();
      if (c.overflowY === 'visible' && c.overflowX === 'visible') continue;
      // posuvný předek ho umí dovézt do svého výřezu, skrývající ne
      if (y < r.top || y > r.bottom) /auto|scroll/.test(c.overflowY) ? (y = Math.min(Math.max(y, r.top + 4), r.bottom - 4)) : (jde = false);
      if (x < r.left || x > r.right) /auto|scroll/.test(c.overflowX) ? (x = Math.min(Math.max(x, r.left + 4), r.right - 4)) : (jde = false);
      if (!jde) break;
    }
    if (!jde || y > H || y < 0 || x > W || x < 0)
      o.add(`${(e.textContent || e.className || e.tagName).trim().slice(0, 26)} [${Math.round(x)}, ${Math.round(y)}]`);
  }
  // text, který okno uřízne: je tam, ale nejde dočíst ani posunout (tři tečky jsou v pořádku)
  const T = document.createTreeWalker(document.querySelector('#wn'), NodeFilter.SHOW_TEXT);
  for (let n = T.nextNode(); n; n = T.nextNode()) {
    if (!n.data.trim() || getComputedStyle(n.parentElement).visibility === 'hidden') continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    const b = r.getBoundingClientRect();
    if (b.width < 3) continue;
    for (let a = n.parentElement; a && a.id !== 'wn'; a = a.parentElement) {
      const c = getComputedStyle(a),
        q = a.getBoundingClientRect();
      if (c.overflowX === 'visible' || q.width < 3) continue;
      // mapa se táhne prstem, na ní smí popisky přes okraj
      if (c.textOverflow === 'ellipsis' || /auto|scroll/.test(c.overflowX) || a.matches('.mv')) break;
      if (b.right > q.right + 3 || b.left < q.left - 3) {
        o.add(`uříznuté „${n.data.trim().slice(0, 30)}“`);
        break;
      }
    }
  }
  // okno širší než obrazovka: křížek i pravý okraj jsou napůl pryč
  for (const e of document.querySelectorAll('#wn>.w')) {
    const b = e.getBoundingClientRect();
    if (b.width && (b.right > W + 1 || b.left < -1)) o.add(`okno ${e.className} ${Math.round(b.left)} až ${Math.round(b.right)} z ${W}`);
  }
  return [...o];
}
let vad = 0,
  oken = 0;
/** Obrazovky telefonu a velikost písma. S větším písmem se vejde o osminu míň, a na malém displeji je to znát nejvíc. */
const DISPLEJE = [
  [360, 640, 1],
  [740, 360, 1.12],
  [360, 640, 1.12],
  [390, 844, 1],
  [844, 390, 1]
];
const projdi = async ([w, h, pismo]) => {
  const p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&q=0`, {
      w,
      h,
      dpr: 1,
      touch: true,
      limit: 400000,
      jenTohle: true
    }),
    vada = (n, t) => (vad++, console.log(`VADA ${w}×${h}${pismo > 1 ? ' větší písmo' : ''} ${n}: ${t}`)),
    zmer = async f => JSON.parse(await p.eval(`JSON.stringify((${f})())`));
  try {
    await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 60000);
    await p.eval('se.S.goals.uvod = 1; window.bezOken = 1; window.bohaty(0.62); se.G.rizika = () => {}; 1');
    await p.wait(900);
    // ——— písmo: tři velikosti musí být opravdu tři ———
    if (!chci.length || chci.includes('pismo')) {
      const V = [];
      for (const v of [0.9, 1, 1.12]) {
        await p.eval(`(() => { se.ui.close(); se.ui.menu(); document.querySelector('#wn [data-u="${v}"]').click(); return 1; })()`);
        await p.wait(120);
        V.push(
          await p.eval(
            `(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('#wn .men h3')); return r.getBoundingClientRect().height; })()`
          )
        );
        const L = JSON.parse(await p.eval(`JSON.stringify((${nedosazne})())`));
        if (L.length) vada('nastavení, písmo ' + v, L.slice(0, 4).join(' · '));
      }
      if (!(V[0] < V[1] && V[1] < V[2])) vada('písmo', V.join(' / '));
    }
    await p.eval(`(() => { se.ui.close(); se.ui.menu(); document.querySelector('#wn [data-u="${pismo}"]').click(); return 1; })()`);
    await p.eval('se.ui.close(); 1');
    await p.wait(250);
    const H = await zmer(listy);
    if (H.length) vada('lišty', `mimo obrazovku: ${H.slice(0, 4).join(' · ')}`);
    for (const [n, js] of Object.entries(OKNA)) {
      if (chci.length && !chci.includes(n)) continue;
      await p
        .eval(
          `(() => { se.ui.close(); document.querySelectorAll('#wn .phr').forEach(e => e.remove()); if (se.ui.st.on && !${js.startsWith(stavba)}) se.ui.st.cmd('x'); ${js}; return 1 })()`
        )
        .catch(e => vada(n, String(e).slice(0, 120)));
      if (js.startsWith(stavba)) await p.until('se.ui.st.on', 8000).catch(() => 0);
      await p.wait(js.startsWith(stavba) || /map/.test(js) ? 700 : 260);
      oken++;
      const L = JSON.parse(await p.eval(`JSON.stringify((${nedosazne})())`));
      if (L.length) vada(n, `${L.length}× mimo dosah: ${L.slice(0, 4).join(' · ')}`);
      // okno, které se roluje dolů, nemá ujíždět ještě do strany
      // oznámení přes celou obrazovku sem nepatří, to si hráč odklepne
      await p.eval(`se.ui.bn.innerHTML = ''; se.ui.bn.className = ''; 1`);
      const W = await zmer(doStrany);
      if (W.length) vada(n, `ujíždí do strany: ${W.slice(0, 3).join(' · ')}`);
      const X = await zmer(presSebe);
      if (X.length) vada(n, `${X.length}× text přes text: ${X.slice(0, 4).join(' · ')}`);
      const S = await zmer(poPismenkach);
      if (S.length) vada(n, `${S.length}× text po písmenkách: ${S.slice(0, 4).join(' · ')}`);
      const N = await zmer(neklikne);
      if (N.length) vada(n, `${N.length}× nejde stisknout: ${N.slice(0, 4).join(' · ')}`);
    }
    if (p.logs.some(l => /Uncaught|TypeError|ReferenceError/.test(l)))
      vada('konzole', p.logs.find(l => /Uncaught|TypeError|ReferenceError/.test(l)).slice(0, 200));
  } catch (e) {
    vada('běh', String(e).slice(0, 200));
  }
  await p.close();
};
// nejvýš tři prohlížeče najednou
await Promise.all(
  [0, 1, 2].map(async () => {
    for (let d = DISPLEJE.shift(); d; d = DISPLEJE.shift()) await projdi(d);
  })
);
console.log(vad ? `${vad} vad v ${oken} oknech` : `v pořádku: ${oken} oken na telefonu, 0 vad`);
process.exit(vad ? 1 : 0);

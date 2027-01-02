// Okno hry se nedá omylem přiblížit dvěma prsty a z přiblíženého se dá odkudkoliv zpátky; hlavička karty místa se vejde do karty
import { open } from '../drive.mjs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const robot = process.env.ROBOT || path.resolve(import.meta.dirname, '../../.tmp/robot.html'),
  p = await open(pathToFileURL(robot).href + '?auto=hornik&seed=777&q=0', { w: 1440, h: 900, dpr: 1, limit: 100000, jenTohle: true });
let vad = 0;
const over = (ok, t) => {
  console.log((ok ? 'ok   ' : '✗ ') + t);
  if (!ok) vad++;
};
await p.until('!!(window.robot && window.se && se.G && se.G.me && se.S?.cities && !se.G.lock)', 60000);
await p.eval('se.S.goals.uvod=1;window.bezOken=1;se.G.rizika=()=>{};1');
const mira = () => p.eval('visualViewport.scale'),
  stisk = (x, y, scaleFactor) =>
    Promise.race([p.cmd('Input.synthesizePinchGesture', { x, y, scaleFactor, relativeSpeed: 3000, gestureSourceType: 'mouse' }), p.wait(5000)]).catch(
      () => {}
    );
const OKNA = [
  ['svět', '1'],
  ['batoh', 'se.ui.bag()'],
  ['mapa Svazu', "se.ui.map('zeme','moskva')"],
  ['plán města', "se.ui.map('mesto')"],
  ['zápisník', 'se.ui.zapisnik()'],
  ['trh', "se.ui.trh('zbozi')"]
];
for (const [cs, js] of OKNA) {
  await p.eval(`se.ui.close();${js};1`);
  await p.wait(600);
  for (const [x, y] of [
    [720, 300],
    [60, 300],
    [1180, 500]
  ])
    await stisk(x, y, 2);
  over((await mira()) < 1.01, `${cs}: dva prsty okno nepřiblíží (${await mira()}×)`);
  // kdo přiblížený přece jen je, ten se vrátí, i když má pod prsty mapu
  await p.cmd('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
  await p.wait(150);
  const z = await mira();
  await stisk(360, 200, 0.3);
  over(z > 1.9 && (await mira()) < 1.05, `${cs}: z ${z}× se dá zpátky (${await mira()}×)`);
  await p.cmd('Emulation.resetPageScaleFactor');
}
// hlavička karty: jméno a co to je. Nejdelší jména a kraje se zalomí, ven z karty nic netrčí
const ven = await p.eval(`(() => {
  se.ui.close();
  const V = [], t = document.getElementById('tip');
  for (const h of ['Moskva', 'Dněpropetrovsk', 'Petropavlovsk-Kamčatskij', 'Komsomolsk na Amuru', 'Ust-Kamenogorsk'])
    for (const s of ['milionové město · Pobaltí a Bělorusko', 'velké město · Východní Sibiř', 'osada · Sever', 'Петропавловск-Камчатский']) {
      se.ui.tip.say({ ic: '', h, s, p: '', r: [['proti tomu, co máš', 'zvládneš', 1]] }, 300, 300);
      const R = t.getBoundingClientRect();
      for (const e of t.querySelectorAll('h4 span, h4 small')) {
        const g = document.createRange();
        g.selectNodeContents(e);
        const r = g.getBoundingClientRect();
        if (r.right > R.right - 4 || r.left < R.left + 4) V.push(h + ' / ' + s + ': ' + Math.round(r.right - R.right));
      }
    }
  return V;
})()`);
over(!ven.length, `hlavička karty se vejde (${ven.slice(0, 3).join('; ')})`);
await p.close();
console.log(vad ? vad + ' vad' : 'přiblížení v pořádku');
process.exit(vad ? 1 : 0);

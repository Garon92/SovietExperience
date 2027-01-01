// Fotorežim po pohledu z očí: stejná kamera i stejné pokoje, jako když se fotí rovnou, a nic, co hráč ještě nezná.
//   node tools/build.mjs --robot && node tools/test/fotozive.mjs [složka na snímky]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  kam = process.argv[2];
let spatne = 0;
const over = (ok, co) => {
  if (!ok) spatne++;
  console.log((ok ? '✓ ' : '✗ ') + co);
};
/** Co je z pokojů vidět a odkud se kamera dívá. */
const STAV = `JSON.stringify((() => {
  const F = se.G.floor, o = se.e.oko, y = F.y;
  return { kamera: o && [...o.p, ...o.l].map(x => Math.round(x * 10) / 10), pokoje: F.rooms.map((R, i) => [R.seen ? 1 : 0, +F.mr[i].u.uDim.value.toFixed(2), +(F.mw[i].u.uCutY.value - y).toFixed(2)]), ja: se.G.me.a.root.visible, t: se.S.t };
})())`;
for (const kraj of ['sever', 'jakut', 'stred']) {
  const p = await open(`file://${K}/.tmp/robot.html?auto=hornik&seed=777&kraj=${kraj}&q=0`, { w: 1280, h: 800, limit: 60000, jenTohle: true });
  await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
  await p.eval(`window.bezOken = 1; se.ui.cur && se.ui.close(true); se.S.goals.uvod = 1; se.G.rizika = () => {}; 1`);
  await p.wait(1500);
  const foto = async jm => {
    await p.key('u');
    await p.until(`!!document.querySelector('.ftz')`, 4000);
    await p.wait(300);
    const s = JSON.parse(await p.eval(STAV));
    if (kam) await p.shot(`${kam}/foto-${kraj}-${jm}.png`, { scale: 0.5 });
    await p.key('Escape');
    await p.wait(500);
    return s;
  };
  const a = await foto('sikmo');
  await p.key('q');
  await p.until('zoci.on', 5000);
  await p.wait(700);
  const b = await foto('zoci');
  await p.wait(900);
  over(await p.eval('zoci.on'), `${kraj}: po fotce se hráč vrátí do očí`);
  over(String(a.kamera) === String(b.kamera), `${kraj}: kamera stojí stejně ${a.kamera} / ${b.kamera}`);
  over(
    a.pokoje.some(r => !r[0]),
    `${kraj}: na patře je co objevovat`
  );
  over(
    b.pokoje.every(([znam, tma, zed], i) =>
      a.pokoje[i][0] ? true : !znam && Math.abs(tma - a.pokoje[i][1]) < 0.03 && Math.abs(zed - a.pokoje[i][2]) < 0.03
    ),
    `${kraj}: neznámé pokoje zůstanou skryté`
  );
  over(b.ja, `${kraj}: postava je na fotce`);
  await p.close();
}
console.log(spatne ? `fotorežim: vad ${spatne}` : 'fotorežim v pořádku');
process.exit(spatne ? 1 : 0);

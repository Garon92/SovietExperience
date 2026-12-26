// Nová pohlednice: mezerník, který ještě sbíral věci, ji nesmí zavřít, po zavření je vidět, kam zmizela, a album ji označí.
// Pouští se: node tools/build.mjs --robot && node tools/test/pohnalez.mjs [kam uložit obrázky]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  FOTO = process.argv[2],
  vady = [],
  p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&kraj=stred&q=0`, {
    w: 1512,
    h: 860,
    limit: 80000,
    jenTohle: true
  }),
  E = s => p.eval(s),
  plati = async (co, js) => (await E(js)) || vady.push(co),
  foto = async n => FOTO && (await p.shot(path.join(FOTO, `poh${n}.jpg`), { scale: 0.6 }));
try {
  await p.until('!!(window.se && se.G && se.G.me && !se.G.lock)', 40000);
  await E('window.bezOken = 1; se.S.poh = {}; se.T.POH.dejPohlednici(); 1');
  await p.until('se.G.ui.cur === "pohled"', 25000);
  await p.key(' ');
  await p.wait(80);
  await plati('zbloudilý mezerník ji zavřel', 'se.G.ui.cur === "pohled"');
  await foto(1);
  await p.wait(700);
  await p.key(' ');
  await p.wait(100);
  await plati('mezerník ji neotočil', '!!document.querySelector(".pvq.ot")');
  await p.key(' ');
  await p.wait(100);
  await plati('druhý rychlý mezerník ji zavřel', 'se.G.ui.cur === "pohled"');
  await p.wait(900);
  await foto(2);
  await p.key(' ');
  await p.wait(260);
  await foto(3);
  await plati('nezavřela se', 'se.G.ui.cur === ""');
  await plati('neletí do zápisníku', '!!document.querySelector(".pvlet")');
  await p.wait(1000);
  await plati('letící pohlednice zůstala viset', '!document.querySelector(".pvlet")');
  await plati('zápisník nemá puntík', '!!document.querySelector("[data-a=zapisnik].nb.dot")');
  await foto(4);
  await p.key('j');
  await p.wait(400);
  await plati('v zápisníku není počet nových', '!!document.querySelector("[data-t=album] .pvno")');
  await foto(5);
  await p.eval('document.querySelector("[data-t=album]").click(); 1');
  await p.wait(600);
  await plati('album ji neoznačilo', 'document.querySelectorAll(".pvm.nova").length === 1');
  await foto(6);
  await p.key('Escape');
  await p.wait(500);
  await plati('puntík nezmizel', '!document.querySelector("[data-a=zapisnik].nb.dot")');
  // starší uložená hra: poslední pohlednice se označí jednou
  await E('se.S.stats.pohZn = 0; se.T.POH.oznacPosledni(); 1');
  await plati('ve starší hře není označená poslední', 'se.T.POH.novych() === 1');
  // zavření hned po otevření hry ji neztratí: ukáže se příště
  await E('se.T.POH.prohlednuto(); se.T.POH.dejPohlednici(); 1');
  await plati('nová se neuloží jako neukázaná', '!!se.T.POH.neukazana() && Object.keys(JSON.parse(JSON.stringify(se.S)).poh).length === 2');
} catch (e) {
  vady.push(String(e).slice(0, 300));
}
await p.close();
for (const v of vady) console.log(v);
console.log(vady.length ? `vad: ${vady.length}` : 'nová pohlednice v pořádku');
process.exit(vady.length ? 1 : 0);

// Dva světy v jednom prohlížeči: přepnutí nic nezahodí, každý má své zálohy dnů i nepřečtené zprávy a když není kam odložit, hraje se dál.
//   node tools/build.mjs --robot && node tools/test/prepnuti.mjs
import { open } from '../drive.mjs';
import path from 'node:path';
const URL = 'file://' + path.join(import.meta.dirname, '../../.tmp/robot.html');
let zle = 0;
const ok = (o, b, t = '') => (b || zle++, console.log(b ? '  ok   ' : 'CHYBA  ', o, b ? '' : JSON.stringify(t)));
const KLIC = 'sovietexperience.v4';
const p = await open(URL + '?auto=hornik&seed=5757&kraj=sever&q=0', { w: 1350, h: 790, dpr: 1, limit: 150000, jenTohle: true });
const hra = () => p.until('!!(window.se && se.G && se.G.me && se.S && se.S.cities && !se.G.lock)', 40000);
/** co je v zálohách: klíč → [semínko, čas] */
const zalohy = () =>
  p.eval(
    `await new Promise(r=>{const q=indexedDB.open('sovietexperience',1);q.onsuccess=()=>{const o=q.result.transaction('hra').objectStore('hra'),k=o.getAllKeys(),v=o.getAll();v.onsuccess=()=>r(Object.fromEntries(k.result.map((x,i)=>{try{const s=JSON.parse(v.result[i]);return [x,[s.seed,s.t,s.name,s.ceka?.noc?.length||0]]}catch{return [x,null]}}).filter(x=>x[1]?.[0])))}})`
  );
const dny = async seed =>
  Object.entries(await zalohy())
    .filter(([k]) => k.includes('den' + seed + '/'))
    .map(([, v]) => [Math.floor(v[1] / 1440) + 1, (v[1] % 1440) / 60])
    .sort((a, b) => a[0] - b[0]);
const zavri = async () => {
  for (let i = 0; i < 4; i++) {
    await p.eval('se.ui.cur&&se.ui.close(true);1');
    await p.wait(100);
  }
};
const hry = async () => {
  await zavri();
  await p.eval("se.ui.cmd('menu');1");
  await p.until('!!document.querySelector(\'[data-s="hry"]\')', 8000);
  await p.eval('document.querySelector(\'[data-s="hry"]\').click();1');
  await p.until("!!document.querySelector('.oh [data-i]')", 8000);
};
const prepni = async jmeno => {
  await hry();
  await p.eval("document.querySelector('.oh [data-i]').click();1");
  await p.until(`se.S.name===${JSON.stringify(jmeno)}&&!!se.G.me&&!se.G.lock`, 40000);
  await p.wait(400);
  await zavri();
};
const den = async (d, h) => {
  await p.eval(`se.S.t=${(d - 1) * 1440 + h * 60};se.G.save();1`);
  await p.wait(120);
};
try {
  await hra();
  // druhá hra leží stranou, jako by ji hráč odložil dřív
  await p.eval("window.bezOken=1;se.ui.cur&&se.ui.close();se.S.goals.uvod=1;se.S.name='Eva';se.G.save();1");
  const eva = await p.eval(`localStorage.getItem('${KLIC}')`);
  await p.eval("setTimeout(()=>location.search='?auto=hornik&seed=4242&kraj=sever&q=0',40);1");
  await p.wait(900);
  await hra();
  await p.eval(
    `(()=>new Promise(r=>{const q=indexedDB.open('sovietexperience',1);q.onsuccess=()=>{const t=q.result.transaction('hra','readwrite');t.objectStore('hra').put(${JSON.stringify(eva)},'v4:svet5757');t.oncomplete=()=>r(1)}}))()`
  );
  await p.eval("window.bezOken=1;se.ui.cur&&se.ui.close();se.S.goals.uvod=1;se.S.name='Petr';1");
  for (const d of [15, 16, 17, 18]) for (const h of [8, 23]) await den(d, h);
  await p.wait(400);
  let z = await dny(4242);
  ok('záloha dne je jeho ráno a večer ji nepřepíše', z.length === 4 && z.every(x => x[1] === 8) && z[0][0] === 15, z);
  // nepřečtená zpráva z noci a hodina hraní, kterou ještě nic neuložilo; ranní noviny ji do přepnutí ukázat nesmí
  await p.eval("se.G.ranoTed=()=>{};se.S.ceka={r:null,dni:0,noc:['Doma. Zkouška: byla tma.'],vz:[]};se.S.t+=25;se.S.rub=4321;1");
  const t1 = await p.eval('se.S.t');
  await prepni('Eva');
  await p.eval('delete se.G.ranoTed;1');
  let v = await zalohy();
  const petr = v['v4:svet4242'];
  ok('při přepnutí se uloží i poslední minuty', petr?.[1] >= t1 && petr[2] === 'Petr', petr);
  ok('nepřečtená zpráva zůstala u své hry', petr?.[3] === 1 && (await p.eval('se.S.ceka?.noc?.length||0')) === 0, petr);
  for (const d of [2, 3, 4]) await den(d, 12);
  await p.wait(300);
  z = await dny(4242);
  ok('druhý svět zálohy prvního nepřepsal', z.length === 4 && z[0][0] === 15, z);
  await prepni('Petr');
  ok('zpátky je všechno tam, kde to bylo', (await p.eval('se.S.t')) >= t1 && (await p.eval('se.S.rub')) === 4321, await p.eval('[se.S.t,se.S.rub]'));
  await zavri();
  await p.eval("se.ui.cmd('menu');1");
  await p.until('!!document.querySelector(\'[data-s="den"]\')', 8000);
  await p.eval('document.querySelector(\'[data-s="den"]\').click();1');
  await p.until("/VRÁTIT SE O DEN/.test(document.querySelector('.sou')?.innerText||'')", 8000);
  const nab = await p.eval("document.querySelector('.sou').innerText");
  ok(
    'dá se vrátit o tři dny',
    ['Den 15', 'Den 16', 'Den 17'].every(x => nab.includes(x)),
    nab
  );
  // není kam odložit: hra se nepřepne a hráč se dozví proč
  const plno =
    "(()=>{const P=IDBObjectStore.prototype,a=P.put,s=Storage.prototype,b=s.setItem;P.put=function(v,k){if(String(k).includes('svet'))throw new DOMException('plno','QuotaExceededError');return a.call(this,v,k)};s.setItem=function(k,v){if(String(k).includes('v4svet'))throw new DOMException('plno','QuotaExceededError');return b.call(this,k,v)};return 1})()";
  await p.eval('se.S.rub=999;1');
  await p.eval(plno);
  await hry();
  await p.eval("document.querySelector('.oh [data-i]').click();1");
  await p.until('/není kam odložit/.test(document.body.innerText)', 6000).catch(() => 0);
  ok('plné úložiště: hráč to ví', /není kam odložit/.test(await p.eval('document.body.innerText')));
  ok('a hraje se dál', (await p.eval('se.S.name')) === 'Petr' && (await p.eval(`JSON.parse(localStorage.getItem('${KLIC}')).name`)) === 'Petr');
  // totéž z titulu
  await p.eval("setTimeout(()=>location.search='',40);1");
  await p.wait(900);
  await p.until("!!document.querySelector('#ti .sw')", 30000);
  await p.eval("document.querySelector('#ti .sw').click();1");
  await p.until("!!document.querySelector('[data-g=hry]')", 30000);
  await p.eval('window.bezOken=1;1');
  await p.eval(plno);
  await p.eval("document.querySelector('[data-g=hry]').click();1");
  await p.until("!!document.querySelector('.oh [data-i]')", 8000);
  await p.eval("document.querySelector('.oh [data-i]').click();1");
  await p.wait(700);
  const vid = await p.eval(
    "(()=>{const e=[...document.querySelectorAll('body *')].filter(x=>!x.children.length&&/není kam odložit/.test(x.textContent)).pop()||[...document.querySelectorAll('body *')].filter(x=>/není kam odložit/.test(x.textContent)).pop();if(!e)return 'není';const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);e.style.pointerEvents='auto';const u=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [r.width>0,getComputedStyle(e).opacity,u===e||e.contains(u)||u?.contains(e)&&u!==document.body,(t?.id||t?.className||'')+'']})()"
  );
  ok('na titulu je ta zpráva vidět', Array.isArray(vid) && vid[0] && vid[2], vid);
  await p.shot(path.join(import.meta.dirname, '../../.tmp/prepnuti.png'));
} catch (e) {
  ok('zkouška doběhla', false, String(e).slice(0, 300));
}
const chyby = p.logs.filter(x => /CHYBA|error/i.test(x));
ok('bez chyb v konzoli', !chyby.length, chyby.slice(0, 3));
await p.close();
console.log(zle ? `✗ přepnutí her: ${zle} chyb` : 'přepnutí her v pořádku');
process.exit(zle ? 1 : 0);

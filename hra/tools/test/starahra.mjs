// Uložená hra, kterou nejde postavit, nesmí zastavit titul: neznámá věc se vyřadí a z úplně rozbité hry jde začít novou.
//   node tools/build.mjs --robot && node tools/test/starahra.mjs
import { open } from '../drive.mjs';
import path from 'node:path';
const URL = 'file://' + path.join(import.meta.dirname, '../../.tmp/robot.html'),
  KLIC = 'sovietexperience.v4';
let zle = 0;
const ok = (o, b, t = '') => (b || zle++, console.log(b ? '  ok   ' : 'CHYBA  ', o, b ? '' : JSON.stringify(t)));
const p = await open(URL + '?auto=hornik&seed=4242&kraj=sever&q=0', { w: 1350, h: 790, dpr: 1, limit: 110000, jenTohle: true });
const ulozeno = `localStorage.getItem('${KLIC}')`,
  hraje = "!!(window.se && se.G && se.G.me && se.S?.cities && !se.G.lock && !document.querySelector('#ti'))";
const titul = async () => {
  await p.eval("setTimeout(()=>location.search='',40);1");
  await p.wait(900);
  await p.until("!!document.querySelector('#ti .sw')", 20000);
  await p.eval("document.querySelector('#ti .sw').click();1");
  await p.until("!!document.querySelector('[data-g=new]')", 20000);
  await p.eval('window.bezOken=1;1');
};
try {
  await p.until(hraje, 40000);
  await p.eval('window.bezOken=1;se.ui.cur&&se.ui.close();se.S.goals.uvod=1;delete se.S.uvod;1');
  // hráč nechal hru ve vlaku, ve kterém stojí věc, stroj a kus ulice z verze, co už neexistuje
  await p.eval(`await (async()=>{
    const G=se.G,S=se.S,cekej=ms=>new Promise(r=>setTimeout(r,ms));
    S.auta=[...(S.auta||[]),{id:'vt',t:'vlak',kde:S.city,st:90,nak:[],up:[],vag:['sluzba','jidelni','delovy']}];
    const c=S.cities[S.city];
    c.ulice=[...(c.ulice||[]),['takova_vec_neni',9,9,0,1]];
    (c.puts['0/0/0/1']||=[]).push({k:'takova_vec_neni',x:2,z:2,ry:0,seed:1,room:0});
    if(c.yard)c.yard.m.push({k:'takovy_stroj_neni',x:3,z:3,r:0,hp:9});
    se.T.vagony(G.ui,S.auta.at(-1));
    document.querySelector('.vgn [data-nast]').click();
    for(let i=0;i<200&&!(G.mode==='volno'&&!G.lock&&!G.ui.cur&&S.city.endsWith('~vlak'));i++)await cekej(40);
    const v=S.auta.find(a=>a.id==='vt'),L=Object.values(v.ves.puts)[0];
    window.bylo=L.length;
    L.push({...L[0],k:'vez_kos'});
    G.save();
    return 1})()`);
  const bylo = await p.eval('window.bylo');
  ok('hra se uložila ve vlaku i s neznámou věcí', await p.eval(`${ulozeno}.includes('vez_kos')&&JSON.parse(${ulozeno}).kde.m.endsWith('~vlak')`));
  await titul();
  ok('titul naběhl', true);
  await p.eval("document.querySelector('[data-g=go]').click();1");
  await p.wait(300);
  await p.until(hraje, 25000);
  const po = await p.eval(
    "({m:se.S.city,n:Object.values(se.S.auta.find(a=>a.id==='vt').ves.puts)[0].length,z:/vez_kos|takov[ay]/.test(JSON.stringify([se.S.cities,se.S.auta]))})"
  );
  ok('hráč pokračuje ve vlaku a chybí jen to, co hra nezná', po.m.endsWith('~vlak') && po.n === bylo && !po.z, { po, bylo });
  ok('bez chyb v konzoli', !p.logs.some(x => /CHYBA|error/i.test(x)), p.logs.slice(-3));
  // hra, ze které nejde postavit ani město
  await p.eval(
    `se.G.save();se.G.save=()=>{};(()=>{const s=JSON.parse(${ulozeno});s.last=Date.now()+9e4;for(const c of Object.values(s.cities))c.base=null;localStorage.setItem('${KLIC}',JSON.stringify(s))})();1`
  );
  const rozbita = await p.eval(ulozeno);
  await titul();
  ok('titul naběhl i s rozbitou hrou', true);
  ok('a nic nepřepsal', (await p.eval(ulozeno)) === rozbita);
  await p.eval("document.querySelector('[data-g=go]').click();1");
  await p.wait(700);
  await p.until("!!document.querySelector('#ti .sw')", 20000);
  ok('Pokračovat řekne proč a vrátí titul', /nedá otevřít/.test(await p.eval('document.body.innerText')) && (await p.eval(ulozeno)) === rozbita);
  await p.eval("document.querySelector('#ti .sw').click();1");
  await p.until("!!document.querySelector('[data-g=new]')", 20000);
  await p.eval("document.querySelector('[data-g=new]').click();1");
  await p.until("!!document.querySelector('#ti [data-x=hotovo]')", 12000);
  await p.eval("document.querySelector('#ti [data-x=hotovo]').click();1");
  await p.until(hraje + '&&se.S.t<3000&&!!se.S.cities[se.S.city].base', 30000);
  ok('nová hra běží', true);
} catch (e) {
  ok('zkouška doběhla', false, [
    String(e).slice(0, 300),
    p.logs
      .filter(x => /CHYBA/.test(x))
      .slice(-3)
      .map(x => x.replace(/\(file:[^)]*\?/g, '('))
  ]);
}
await p.close();
console.log(zle ? `✗ stará hra: ${zle} chyb` : 'stará hra v pořádku');
process.exit(zle ? 1 : 0);

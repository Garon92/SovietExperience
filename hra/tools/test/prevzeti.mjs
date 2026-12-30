// Převzetí domu: kdykoliv se hra po úspěchu zavře, vchod je hráčův. Volba pravidla nepřebije jiné okno a přežije načtení.
//   node tools/build.mjs --robot && node tools/test/prevzeti.mjs
import { open } from '../drive.mjs';
import path from 'node:path';
const URL = 'file://' + path.join(import.meta.dirname, '../../.tmp/robot.html');
let zle = 0;
const ok = (o, b, t = '') => (b || zle++, console.log(b ? '  ok   ' : 'CHYBA  ', o, b ? '' : JSON.stringify(t)));
const p = await open(URL + '?auto=hornik&seed=4242&kraj=jakut&q=1', { w: 1400, h: 820, dpr: 1, limit: 100000, jenTohle: true });
const start = () => p.until('!!(window.se && se.G && se.G.me && se.S && se.S.cities && !se.G.lock)', 40000);
/** co je opravdu uložené ve chvíli, kdy se stránka zavře */
const ulozeno = `(()=>{dispatchEvent(new Event('pagehide'));const s=JSON.parse(localStorage.getItem('sovietexperience.v4')),c=s.cities[s.city];return {mine:!!c.houses[K]?.mine,dead:!!c.dead[K+'/'+TOP+'/1:d'],klice:s.inv.filter(x=>x.i==='klice').reduce((n,x)=>n+x.n,0),rub:s.rub,ceka:(c.prav||[]).map(q=>q[0])}})()`;
const zavri = async () => {
  for (let i = 0; i < 4; i++) {
    await p.eval("se.G.mode!=='boj'&&se.ui.cur&&se.ui.cur!=='captured'&&se.ui.close();1");
    await p.wait(130);
  }
};
/** postaví hráče k n-tému domovníkovi */
const kNemu = async (n, smula) => {
  await p.eval(
    `se.ui.cur&&se.ui.close();window.V=L[${n}];window.K=V.b+'/'+V.sec;const B=se.G.city.blds[V.b];window.TOP=(B.top?.[V.sec]??B.floors)-1;se.G.house(V.b,V.sec).klid=80;se.S.smula={domluva:${smula},hrozba:${smula}};se.G.enterFloor(V.b,V.sec,TOP,'nahoru');1`
  );
  await p.wait(1900);
  await zavri();
  await p.eval(
    `window.D=se.G.units.find(u=>u.foe?.id==='domovnik');(()=>{const F=se.G.floor;for(const d of F.lvl.doors)if(!d.open){d.lock=0;F.setDoor(d,true)}const q=[[1,0],[0,1],[-1,0],[0,-1],[2,0],[0,2]].map(a=>[D.x+a[0],D.z+a[1]]).find(q=>F.lvl.free(...q));se.G.me.at(...q);D.path=[];se.G.look2()})();1`
  );
  await p.wait(300);
};
const zvol = async o => {
  await p.eval(`se.ui.marks.get('u'+D.id).e.click();1`);
  await p.wait(250);
  await p.eval(`window.T0=performance.now();document.querySelector('[data-o=${o}]').click();1`);
};
try {
  await start();
  await p.until('!!window.bohaty', 9000);
  await p.eval('window.bezOken=1;se.S.goals.uvod=1;window.bohaty(0.5);se.S.t=47*1440+700;se.S.van=undefined;se.S.a.ste=10;1');
  await p.wait(700);
  await zavri();
  await p.eval(
    `window.L=se.G.city.entries.filter(e=>{const B=se.G.city.blds[e.b];return !B.name&&!se.G.house(e.b,e.sec).mine&&se.G.occ(e.b,e.sec,(B.top?.[e.sec]??B.floors)-1,1)==='domovnik'});1`
  );
  // po dobrém: hned po odpovědi je všechno uložené a batoh otevřený mezitím zůstane
  await kNemu(0, 30);
  let a = await p.eval(ulozeno);
  await zvol('domluvit');
  await p.until("(se.S.inv.find(x=>x.i==='klice')?.n||0)>" + a.klice, 5000);
  let b = await p.eval(ulozeno);
  ok('domluva: klíče i vchod najednou', b.mine && b.dead && b.klice === a.klice + 2, b);
  await p.eval("se.ui.cmd('bag');1");
  await p.wait(3600);
  ok('otevřený batoh nic nepřebije', (await p.eval('se.ui.cur')) === 'bag', await p.eval('se.ui.cur'));
  await p.eval('se.ui.close();1');
  await p.wait(1300);
  ok('po zavření přijde volba pravidla', (await p.eval('se.ui.cur')) === 'captured', await p.eval('se.ui.cur'));
  ok('a v ní je, co řekl', /„.{8,}“/.test(await p.eval("document.querySelector('#wn').textContent")));
  await p.eval("document.querySelector('[data-r]').click();1");
  b = await p.eval(ulozeno);
  ok('zvolené pravidlo už nečeká', !b.ceka.length, b.ceka);
  // po zlém
  await kNemu(1, 30);
  a = await p.eval(ulozeno);
  await zvol('pohrozit');
  await p.until("(se.S.inv.find(x=>x.i==='klice')?.n||0)>" + a.klice, 5000);
  b = await p.eval(ulozeno);
  ok('hrozba: klíče i vchod najednou', b.mine && b.dead && b.klice === a.klice + 2, b);
  // koupě: peníze i vchod se vymění v jednu chvíli, ať se hra zavře kdykoliv
  await kNemu(2, 0);
  await p.eval("se.S.umi.push('obcVchod');se.S.rub=90000;1");
  a = await p.eval(ulozeno);
  await p.eval("se.T.udelejVchod(se.G,'koupit');1");
  let napul = null;
  for (let i = 0; i < 60 && !(b = await p.eval(ulozeno)).mine; i++) {
    if (b.rub < a.rub) napul = b;
    await p.wait(50);
  }
  ok('koupě: peníze i vchod najednou', b.rub < a.rub && b.mine && !napul, [a, b, napul]);
  // zavřít a načíst: vchody zůstanou, na pravidla se hra zeptá znovu; osiřelý vchod připadne hráči
  await p.wait(900);
  const sirotek = await p.eval(
    `(()=>{const e=L[3],B=se.G.city.blds[e.b];se.G.c.dead[[e.b,e.sec,(B.top?.[e.sec]??B.floors)-1,1].join('/')+':d']=1;return e.b+'/'+e.sec})()`
  );
  const KL = await p.eval('[0,1,2].map(i=>L[i].b+"/"+L[i].sec)');
  await p.eval("dispatchEvent(new Event('pagehide'));1");
  await p.cmd('Page.navigate', { url: URL + '?q=1' });
  await p.wait(1000);
  await p.until('!!document.querySelector("#ti .sw")', 20000);
  await p.eval('window.bezOken=1;document.querySelector("#ti .sw").click();1');
  await p.until('!!document.querySelector("[data-g=go]")', 20000);
  await p.eval('window.bezOken=1;document.querySelector("[data-g=go]").click();1');
  await start();
  // ranní noviny mají přednost: hráč je zavře a teprve pak přijde otázka
  const doOtazky = `(se.ui.cur==='news'&&se.ui.close(),se.ui.cur==='captured')`;
  await p.until(doOtazky, 14000).catch(() => {});
  ok('po načtení se hra zeptá znovu', (await p.eval('se.ui.cur')) === 'captured', await p.eval('se.ui.cur'));
  const M = await p.eval(`${JSON.stringify([...KL, sirotek])}.map(k=>!!se.G.c.houses[k]?.mine)`);
  ok('všechny tři vchody zůstaly', M[0] && M[1] && M[2], M);
  ok('vchod bez domovníka připadl hráči', M[3], M);
  for (let i = 0; i < 6 && (await p.eval('(se.G.c.prav||[]).length')); i++) {
    await p.until(doOtazky, 6000).catch(() => {});
    await p.eval("document.querySelector('#wn [data-r]')?.click();1");
    await p.wait(300);
  }
  ok('na každý vchod se zeptá jednou', !(await p.eval('(se.G.c.prav||[]).length')));
} catch (e) {
  ok('spadlo', false, String(e).slice(0, 300));
}
const chyb = p.logs.filter(x => /CHYBA|error/i.test(x));
ok('bez chyb v konzoli', !chyb.length, chyb.slice(0, 3));
await p.close();
console.log(zle ? `převzetí: ${zle} chyb` : 'převzetí v pořádku');
process.exit(zle ? 1 : 0);

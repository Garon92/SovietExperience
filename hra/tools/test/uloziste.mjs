// Plné úložiště prohlížeče: titul nabídne poslední den, ne ten, který se tam ještě vešel. Štafeta přes opravdové okno.
// A tvrdý režim: kdo zemřel, toho obnovená stránka nevrátí, zálohy zůstanou a předává se jen jednou.
//   node tools/build.mjs --robot && node tools/test/uloziste.mjs
import { open } from '../drive.mjs';
import path from 'node:path';
const URL = 'file://' + path.join(import.meta.dirname, '../../.tmp/robot.html');
let zle = 0;
const ok = (o, b, t = '') => (b || zle++, console.log(b ? '  ok   ' : 'CHYBA  ', o, b ? '' : JSON.stringify(t)));
const KLIC = 'sovietexperience.v4';
const p = await open(URL + '?auto=hornik&seed=4242&kraj=sever&q=0', { w: 1350, h: 790, dpr: 1, limit: 170000, jenTohle: true });
const hra = () => p.until('!!(window.se && se.G && se.G.me && se.S && se.S.cities && !se.G.lock)', 40000);
/** co je v záloze: [semínko, den] */
const zaloha = `await new Promise(r=>{const q=indexedDB.open('sovietexperience',1);q.onsuccess=()=>{const g=q.result.transaction('hra').objectStore('hra').get('v4:ted');g.onsuccess=()=>{const s=JSON.parse(g.result||'null');r(s&&[s.seed,Math.floor(s.t/1440)+1,s.rub])}}})`;
const den = 'Math.floor(se.S.t/1440)+1';
const titul = async (go = true) => {
  await p.eval("setTimeout(()=>location.search='',40);1");
  await p.wait(900);
  await p.until("!!document.querySelector('#ti .sw')", 30000);
  await p.eval("document.querySelector('#ti .sw').click();1");
  await p.until("!!document.querySelector('[data-g=new]')", 30000);
  // robot by po načtení klikal na okna sám, i na štafetu
  const t = await p.eval("window.bezOken=1;document.querySelector('[data-g=go]')?.innerText||''");
  if (go) {
    await p.eval("document.querySelector('[data-g=go]').click();1");
    await p.wait(300);
    await p.until('!!(se.G.me && se.S?.cities && !se.G.lock && !document.querySelector("#ti"))', 30000);
  }
  return t;
};
try {
  await hra();
  await p.eval('window.bezOken=1;se.ui.cur&&se.ui.close();se.S.goals.uvod=1;se.G.save();1');
  // zaplní zbytek úložiště, jako když si ho vezmou jiné stránky ze stejné adresy
  await p.eval("(()=>{let i=0;for(let n=1<<20;n>=1;n>>=1)try{for(;;)localStorage.setItem('jine'+ ++i,'x'.repeat(n))}catch{}return 1})()");
  await p.eval("se.S.t+=4320;se.S.rub=777;for(let j=0;j<20;j++)se.S.store.push({i:'nuz',n:1,st:76+j});se.G.save();1");
  await p.wait(400);
  let z = await p.eval(zaloha);
  ok('co se nevešlo, je hned v záloze', z?.[1] === 4 && z[2] === 777, z);
  ok('v plném úložišti nezůstal starý den', !(await p.eval(`localStorage.getItem('${KLIC}')`)));
  ok('hráč to ví', /Úložiště prohlížeče je plné/.test(await p.eval('document.body.innerText')));
  let t = await titul();
  ok('titul nabízí den 4', /den 4/.test(t), t);
  ok('a opravdu ho pustí', (await p.eval(den)) === 4 && (await p.eval('se.S.rub')) === 777, await p.eval(den));
  await p.eval('se.G.save();1');
  await p.wait(400);
  z = await p.eval(zaloha);
  ok('další uložení zálohu nevrátí zpátky', z?.[1] === 4, z);
  // stará kopie, kterou se nepovedlo smazat, a v záloze pozdější zápis s nižším dnem: hráč se vrátil schválně
  await p.eval(
    `(()=>{const s=JSON.parse(JSON.stringify(se.S));s.t+=1440*5;s.last=se.S.last-6e4;for(const k of Object.keys(localStorage))if(k.startsWith('jine'))localStorage.removeItem(k);window.stop=1;addEventListener('pagehide',()=>localStorage.setItem('${KLIC}',JSON.stringify(s)));return 1})()`
  );
  t = await titul(false);
  ok('schválný návrat o pár dní platí', /den 4/.test(t), t);
  await p.eval("document.querySelector('[data-g=go]').click();1");
  await p.wait(300);
  await hra();
  await p.until('!document.querySelector("#ti")', 9000);
  // štafeta přes opravdový pas: řidič s dluhem v uložené hře, která auta ani dluhy ještě neznala
  await p.eval(
    "window.bezOken=1;se.ui.cur&&se.ui.close();delete se.S.auta;delete se.S.dluhy;se.S.mapaD={sever:1,stred:2};se.S.kram={m:se.S.city,p:[1,1,0],l:1,jm:'X',b:0,Z:[{i:'tusonka',n:17}],c:{},d:{},t:0,pov:0,D:[],dn:[0,0,0,0],den:1,ch:{},pr:{},ob:[],dl:[],zav:1};se.ui.stafeta();1"
  );
  await p.until("!!document.querySelector('#ti [data-x=hotovo]')", 8000);
  for (const q of ['[data-p=pov]', '[data-c=ridic]', '[data-p=str]', '[data-s=dluh]', '[data-x=hotovo]']) {
    await p.eval(`document.querySelector('#ti ${q}').click();1`);
    await p.wait(150);
  }
  await p.until('!!(se.S.stats.stafeta && !se.G.lock)', 20000);
  const s = await p.eval('({a:se.S.auta?.length,d:se.S.dluhy?.length,k:se.S.kram?.Z?.[0]?.n,m:Object.keys(se.S.mapaD||{}).join()})');
  ok('štafeta: jedno auto, jeden dluh', s.a === 1 && s.d === 1, s);
  ok('štafeta: krám i mapa zůstaly', s.k === 17 && s.m === 'sever,stred', s);
  // smrt v obyčejném režimu nic neukončí: uložená hra o ní neví
  await p.eval("window.bezOken=1;se.ui.cur&&se.ui.close();se.S.tvrdy=false;se.S.hp=33;se.G.save();se.G.hurt(999,true,'rany');1");
  const ulozene = `JSON.parse(localStorage.getItem('${KLIC}'))`;
  ok('obyčejná smrt se jako konec nezapíše', (await p.eval(ulozene + '.hp')) > 0);
  const konec = "se.G.mode==='konec'&&!!document.querySelector('.phr [data-o=stafeta]')";
  await titul();
  // tvrdý režim
  const zivy = `await new Promise(r=>{const q=indexedDB.open('sovietexperience',1);q.onsuccess=()=>{const g=q.result.transaction('hra').objectStore('hra').getAll();g.onsuccess=()=>r(g.result.map(j=>JSON.parse(j).hp))}})`;
  await p.eval("window.bezOken=1;se.ui.cur&&se.ui.close();se.S.tvrdy=true;se.S.hp=40;se.S.name='Serafim';se.G.save();1");
  await p.wait(300);
  const n0 = await p.eval('se.S.stats.stafeta||0'),
    m0 = await p.eval('se.S.stats.smrti||0'),
    z0 = await p.eval(zivy);
  await p.eval("se.G.hurt(999,true,'rany');1");
  ok('smrt je zapsaná hned', (await p.eval(ulozene + '.hp')) === 0);
  await p.until(konec, 12000);
  await p.wait(300);
  ok('zálohy z dřívějška zůstaly', JSON.stringify(await p.eval(zivy)) === JSON.stringify(z0) && z0.every(x => x > 0), z0);
  const vrat = async () => {
    const x = await titul(false);
    await p.eval("document.querySelector('[data-g=go]').click();1");
    await p.until("!!(se.G.me&&se.S?.cities&&!document.querySelector('#ti'))", 30000);
    await p.wait(1500);
    return x;
  };
  for (const kolikate of ['první', 'druhé']) {
    await vrat();
    const q = await p.eval(`({k:${konec},hp:se.S.hp,m:se.S.stats.smrti,n:se.S.stats.stafeta||0,j:se.S.name})`);
    ok(kolikate + ' načtení: zase jen štafeta', q.k && q.hp === 0 && q.m === m0 + 1 && q.n === n0 && q.j === 'Serafim', q);
  }
  await p.eval("document.querySelector('.phr [data-o=stafeta]').click();1");
  await p.until("!!document.querySelector('#ti [data-x=hotovo]')", 8000);
  await p.eval("document.querySelector('#ti [data-x=hotovo]').click();1");
  await p.until(`(se.S.stats.stafeta||0)===${n0 + 1} && !se.G.lock && !document.querySelector('#ti')`, 20000);
  await p.wait(200);
  await vrat();
  const d = await p.eval(`({k:${konec},r:se.G.mode,hp:se.S.hp,n:se.S.stats.stafeta,j:se.S.name})`);
  ok('po předání hraje někdo nový a předalo se jednou', !d.k && d.hp > 0 && d.n === n0 + 1 && d.j !== 'Serafim', d);
} catch (e) {
  ok('zkouška doběhla', false, String(e).slice(0, 300));
}
const chyby = p.logs.filter(x => /CHYBA|error/i.test(x));
ok('bez chyb v konzoli', !chyby.length, chyby.slice(0, 3));
await p.close();
console.log(zle ? `✗ úložiště: ${zle} chyb` : 'úložiště v pořádku');
process.exit(zle ? 1 : 0);

// Parťák stojí hned za dveřmi, kolem něj krysy a hráč venku: musí se přes něj dostat k ráně.
// node tools/build.mjs --robot && node tools/test/dvere.mjs
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..');
const p = await open(`file://${K}/.tmp/robot.html?auto=hornik&seed=77&kraj=povolzi`, { w: 1280, h: 800, limit: 55000, jenTohle: true });
const sp = ms => new Promise(r => setTimeout(r, ms));
try {
  await p.until('!!(window.se&&window.se.G&&window.se.G.me)', 50000);
  await p.eval('window.bezOken=1');
  await sp(1500);
  console.log(
    'příprava',
    await p.eval(`(()=>{const G=se.G,S=se.S;for(let j=0;j<6&&G.ui.cur;j++)G.ui.close();G.lock=false;S.hp=100;S.food=S.water=S.warm=S.nrg=90;
  const L=G.lvl,n=se.T.makeNpc('zkp',7);G.recruit(n);if(!G.druzi.length){const q=G.novyCrew(n.c);S.parta.push(q);}const D0=G.c.crew.pop();if(D0&&!S.parta.length)S.parta.push(D0);
  window.L0=[];for(const d of L.doors){const A=d.side==='N'?[d.x,d.z-1]:[d.x-1,d.z],B=[d.x,d.z];for(const [a,b] of [[A,B],[B,A]]){if(!L.free(...a)||!L.free(...b))continue;const N=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if((i||j)&&L.step(b[0],b[1],i,j,false)&&!(b[0]+i===a[0]&&b[1]+j===a[1]))N.push([b[0]+i,b[1]+j]);L0.push({a,b,N,d:[d.x,d.z,d.side]});}}
  L0.sort((x,y)=>y.N.length-x.N.length);return JSON.stringify({patro:!!G.floor,dveri:L.doors.length,nej:L0.slice(0,3),parta:S.parta.length,druzi:G.druzi.length,metody:Object.getOwnPropertyNames(Object.getPrototypeOf(Object.getPrototypeOf(G))).filter(k=>/pri|clen|crew|druh/i.test(k))})})()`)
  );
  await p.eval('(()=>{const G=se.G;if(!G.druzi.length&&G.druzinaSem)G.druzinaSem();})()');
  console.log(
    'stav',
    await p.eval(`(()=>{const G=se.G,S=se.S,q=L0[0];let u=G.druzi[0];if(!u)return 'bez parťáka '+S.parta.length;if(G.floor){const e=G.floor.doors?.find?.(e=>0);const dv=G.lvl.doorAt(q.a[0],q.a[1],q.b[0]-q.a[0],q.b[1]-q.a[1]);if(dv&&!dv.open)G.floor.setDoor(dv,true);}
  G.me.at(...q.a);u.at(...q.b);const N=q.N.filter(([x,z])=>G.lvl.free(x,z)&&!G.occu(x,z)).slice(0,5);window.KR=N.map((k,i)=>G.foe('krysa','zkr'+i+':0',k,G.units,G.lvl.y,'bloudi'));for(const k of KR){k.vis=true;k.hp=k.max=40}G.look2();G.fight(true,KR[0]);return JSON.stringify({krys:KR.length,q})})()`)
  );
  await sp(2500);
  const pol = `(()=>{const G=se.G,F=G.F,u=F?.mates[0];return JSON.stringify({boj:G.mode,muj:F?.my,ap:F?.ap,ja:[G.me.x,G.me.z],on:u&&[u.x,u.z],dosah:F?.reach.has(u?.x+','+u?.z),klik:F?.foes.map(f=>F.coKlik(f)),prekryv:G.units.concat(G.me).filter((a,i,L)=>a.st!=='mrtvy'&&L.some((b,j)=>j!==i&&b!==a&&b.st!=='mrtvy'&&b.x===a.x&&b.z===a.z)).map(a=>a.name||a.id)})})()`;
  console.log('v boji', await p.eval(pol));
  await p.shot(K + '/.tmp/dvere-1.jpg', { scale: 0.6 });
  await p.eval('(()=>{const F=se.G.F;const u=F.mates[0];window.H=F.click(u.x,u.z)})()');
  await sp(1500);
  const po = JSON.parse(await p.eval(pol));
  console.log('po prohození', JSON.stringify(po));
  await p.shot(K + '/.tmp/dvere-2.jpg', { scale: 0.6 });
  // zpátky a rovnou útok na krysu za parťákem
  await p.eval('(()=>{const F=se.G.F;const u=F.mates[0];F.ap=12;F.click(u.x,u.z)})()');
  await sp(1500);
  console.log('zpátky', await p.eval(pol));
  const pred = JSON.parse(await p.eval(pol));
  await p.eval('(()=>{const F=se.G.F;F.ap=12;/* na krajní krysy se otevřenými dveřmi dosáhne i přes parťáka, zkouší se ty za ním */const f=F.foes.find(f=>/protáhneš/.test(F.coKlik(f)))||F.foes[0];window.HP=f.hp;F.attack(f)})()');
  await sp(2600);
  const utok = JSON.parse(await p.eval(pol));
  console.log('útok přes něj', JSON.stringify(utok), await p.eval('JSON.stringify([HP,se.G.F?.foes.map(f=>Math.round(f.hp))])'));
  await p.shot(K + '/.tmp/dvere-3.jpg', { scale: 0.6 });
  console.log(
    'chyby',
    p.logs
      .filter(x => /rror|CHYBA/.test(x))
      .slice(0, 3)
      .join('|')
      .slice(0, 500)
  );
  const s = (a, b) => a + '' === b + '',
    chyby = [];
  if (!s(po.ja, pred.on) || !s(po.on, pred.ja)) chyby.push('neprohodili se');
  if (!s(utok.ja, pred.on) || !s(utok.on, pred.ja)) chyby.push('útok přes parťáka nevede');
  if ([po, pred, utok].some(q => q.prekryv.length)) chyby.push('dva na jedné dlaždici');
  if (p.logs.some(x => /CHYBA/.test(x))) chyby.push('chyba v konzoli');
  console.log(chyby.length ? 'VADA ' + chyby.join(', ') : 'dveře v pořádku');
  if (chyby.length) process.exitCode = 1;
} catch (e) {
  process.exitCode = 1;
  console.log(String(e).slice(0, 500));
} finally {
  await p.close();
}

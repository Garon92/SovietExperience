// Cesty tak, jak je zažije hráč: na skutečné mapě, s příhodami, výhledem i příjezdem. Měří, jak dlouho trvají bez rozhodování,
// a po každé zkontroluje, že hra nezůstala stát, zamčená, zhasnutá nebo s kamerou jinde.
//   node tools/test/cesty.mjs [kolik]    F=robot-c.html jiná stránka, SEED=…
import { open } from '../drive.mjs';
import path from 'node:path';
const N = +(process.argv[2] || 12),
  F = process.env.F || 'robot.html',
  url = process.env.URL_ || 'file://' + path.resolve('.tmp', F);
const p = await open(`${url}?auto=hornik&seed=${process.env.SEED || 4242}&kraj=stred&q=1`, { w: 1280, h: 800, dpr: 1, limit: 60000 + N * 70000 });
// čím a kam: [vozidlo, cíl, hodina, chce tam poprvé]
const CESTY = [
  ['pesky', 'kaluga', 9],
  ['ziguli', 'moskva', 19],
  ['spoj', 'gorkij', 21],
  ['sane', 'kirov', 13],
  ['parni', 'perm', 23],
  ['zil', 'sverdlovsk', 6],
  ['obrneny', 'omsk', 16],
  ['an2', 'jakutsk', 11],
  ['lod', 'vladivostok', 22],
  ['drezina', 'chabarovsk', 15],
  ['kolo', 'komsomolsk', 8],
  ['uaz', 'moskva', 20],
  ['motorova', 'tula', 3],
  ['kamaz', 'rostov', 12]
];
let vad = 0;
const vada = t => (vad++, console.log('  VADA ' + t));
const nahoda = await p.until('!!(window.se && se.G && se.G.me && se.cesta)', 60000).then(
  () => 0,
  () => 1
);
if (nahoda) {
  console.log('hra nenaběhla');
  await p.close();
  process.exit(1);
}
// robot na téhle stránce jinak každé okno hned zavře, i mapu, po které se jede
const klid = () => p.eval('window.bezOken=true,1');
await klid();
const stav = () =>
  p.eval(`(()=>{const {G,e}=se,S=se.S;return {city:S.city,mode:G.mode,lock:!!G.lock,cur:G.ui.cur||'',fade:+e.fade.value.toFixed(2),rez:!!e.reziser,oko:!!e.oko,scena:!!G.scena,
    film:document.querySelectorAll('.film,.cma').length,pri:document.querySelectorAll('.pri').length,hp:S.hp,dal:Math.round(Math.hypot(e.goal.x-G.me.px,e.goal.z-G.me.pz)),kino:document.body.className}})()`);
try {
  for (let i = 0; i < N; i++) {
    const [auto, kam0, h] = CESTY[i % CESTY.length];
    const r = await p.eval(`await (async()=>{const {G,T}=se,S=se.S,D=se.cesta.doprava;
      // první dny hry žádné příhody nechodí; tady se zkouší cesty uprostřed hry
      G.ui.close();S.uvod=undefined;S.t=Math.max(S.t,9*1440);S.hp=100;S.food=S.water=S.warm=S.nrg=95;S.t=(Math.floor(S.t/1440)+1)*1440+${h * 60};
      const kam=D.kmM(S.city,'${kam0}')?'${kam0}':null;if(!kam)return {ne:'není'};
      let a=null;
      if('${auto}'==='spoj')a={id:'spoj',t:'spoj',st:100,up:[],nak:[],kde:S.city};
      else if('${auto}'!=='pesky'){a={id:'zk'+${i}+Math.round(Math.random()*1e6),t:'${auto}',st:90,up:[],nak:[],kde:S.city,nad:5};(S.auta||=[]).push(a)}
      for(const [k,n] of [['kanystr',60],['ropa',300],['uhli',600],['maso',80],['tusonka',40]])S.store.push({i:k,n,q:1,d:100});
      S.rub=Math.max(S.rub,9000);
      G.ui.map('zeme',kam);await new Promise(r=>setTimeout(r,500));
      const c=D.planCesty(G,kam,a);c.ne=undefined;c.pal=null;c.oprava=undefined;
      const od=S.city;G.ui.wmJed(c);return {od,kam,km:c.km,den:+c.den.toFixed(1)}})()`);
    if (r.ne) {
      console.log(`${auto} → ${kam0}: ${r.ne}`);
      continue;
    }
    // jede se: příhody se hned rozhodnou, čas na čtení se nepočítá
    const t0 = Date.now();
    let prih = 0,
      cekal = 0,
      s;
    const T = [];
    for (;;) {
      await p.wait(120);
      s = await stav();
      // nová úroveň se ukáže sama a čeká na hráče
      if (s.cur === 'level') await p.eval('se.G.ui.close(),1');
      if (s.pri) {
        const t1 = Date.now(),
          tx =
            await p.eval(`(()=>{const w=document.querySelector('.pri');if(!w)return '';const e=w.querySelector('[data-e]');if(e){e.click();return ''}
            const V=[...w.querySelectorAll('[data-v]:not([data-off])')];(V[V.length-1]||{click(){}}).click();return w.querySelector('.sp').innerText})()`);
        if (tx) (prih++, T.push(tx));
        cekal += Date.now() - t1;
        continue;
      }
      if (s.city === r.kam && s.mode !== 'okno' && !s.lock && !s.film && s.fade < 0.05 && !s.scena) break;
      if (s.mode === 'boj') break;
      if (Date.now() - t0 > 62000) break;
    }
    const ms = Date.now() - t0 - cekal;
    console.log(`${auto} ${r.od} → ${r.kam}: ${r.km} km, ${r.den} dne, ${(ms / 1000).toFixed(1)} s, příhod ${prih}`);
    if (ms > 41000) vada(`${auto}: cesta trvala ${(ms / 1000).toFixed(0)} s: ${JSON.stringify(s)}`);
    if (new Set(T).size < T.length) vada(`${auto}: tatáž příhoda dvakrát`);
    if (prih > 4) vada(`${auto}: ${prih} příhod`);
    if (s.mode === 'boj') {
      await p.eval(`(()=>{const G=se.G;try{G.endFight?.(true)}catch{};return 1})()`);
      await p.wait(1500);
      console.log('  cestou se strhl boj, zkouška začíná znovu');
      await p.eval(`location.reload()`).catch(() => {});
      await p.wait(1500);
      await p.until('!!(window.se && se.G && se.G.me && se.cesta)', 60000);
      await klid();
      continue;
    }
    // zprávy, brána nebo mýto po příjezdu: zavřít a podívat se, jestli je hra v pořádku
    // první příjezd do velkoměsta je delší scéna, na tu se počká
    for (let q = 0; q < 14 || (q < 75 && (s = await stav()).scena); q++) {
      await p.wait(400);
      await p.eval(
        `(()=>{const w=document.querySelector('.pri');if(w){const b=w.querySelector('[data-e]')||w.querySelector('[data-v]:not([data-off])');b&&b.click();return 1}if(se.G.ui.cur)se.G.ui.close();return 0})()`
      );
    }
    // poslední zavřené okno mohlo ještě spustit krátkou chvíli, která hru zamkne; vada je, když zámek nepovolí
    for (let q = 0; q < 24 && (s = await stav()).lock; q++) await p.wait(400);
    s = await stav();
    for (const [k, v, t] of [
      ['city', r.kam, 'hráč není v cíli'],
      ['lock', false, 'hra zůstala zamčená'],
      ['rez', false, 'kamera zůstala v režii'],
      ['oko', false, 'pohled z očí neskončil'],
      ['scena', false, 'scéna neskončila'],
      ['film', 0, 'přes hru zůstal obraz'],
      ['kino', '', 'na stránce zůstala třída']
    ])
      if (s[k] !== v) vada(`${auto} → ${r.kam}: ${t} (${s[k]})`);
    if (s.fade > 0.05) vada(`${auto} → ${r.kam}: zůstala tma ${s.fade}`);
    if (s.dal > 6) vada(`${auto} → ${r.kam}: kamera je ${s.dal} m od hráče`);
  }
} finally {
  const ch = p.logs.filter(x => /CHYBA|error|warn/i.test(x));
  if (ch.length) vada('hlášky: ' + ch.slice(0, 5).join(' | ').slice(0, 900));
  await p.close();
}
console.log(vad ? `cesty: ${vad} vad` : 'cesty v pořádku');
process.exit(vad ? 1 : 0);

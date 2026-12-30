// Jiné začátky naživo: každý se odehraje v prohlížeči od prvního kroku až do města, stejnými klepnutími jako hráč.
// Pak dojde domů a projde první večer. Hlídá, že se žádný krok nedá opakovat donekonečna, že to, co hra slíbí, je opravdu
// v batohu, a že doma stojí všechno, co první večer potřebuje.
//   node tools/build.mjs --robot && node tools/test/zacatkyzive.mjs [který]
import { open } from '../drive.mjs';
import path from 'node:path';
const URL = 'file://' + path.join(import.meta.dirname, '../../.tmp/robot.html');
let zle = 0;
const ok = (o, b, t = '') => (b || zle++, console.log(b ? '  ok   ' : 'CHYBA  ', o, b ? '' : JSON.stringify(t)));
const KRAJ = { vezeni: 'sever', polar: 'sever', vlak: 'sever', orbita: 'kazach' };
/** která volba v okně příhody; -1 = poslední */
const CESTY = process.argv[2]
  ? [[process.argv[2], +(process.argv[3] || 0), process.argv[4]]]
  : [
      ['vezeni', 0],
      ['vezeni', 1],
      ['vezeni', 2],
      ['vezeni', 0, 'zamek'],
      ['polar', 0],
      ['vlak', 0],
      ['orbita', 0],
      ['vezeni', 0, 'nacti'],
      ['polar', 1, 'nacti'],
      ['vlak', 1, 'nacti'],
      ['orbita', 1, 'nacti'],
      ['polar', 0, 'prazdno'],
      ['vlak', 0, 'bezsvicky'],
      ['orbita', 0, 'zbatohu']
    ];
const stav = `(()=>{const S=se.S,z=S.prolog;return {k:z?z.k:-1,z:z?z.z:{},m:S.city,cur:se.ui.cur,mode:se.G.mode,lock:!!se.G.lock,jde:!!se.G.scena||!!se.G.me?.path?.length,drat:S.inv.reduce((a,s)=>a+(s.i==='drat'?s.n:0),0),t:Math.round(S.t),hp:Math.round(S.hp)}})()`;
async function projdi([id, volba, odKud]) {
  // „zamek": hra rozehraná u zámku; „nacti": po každém kroku se hra zavře a otevře znovu
  const jm = `${id}/${volba}${odKud ? ' ' + odKud : ''}`,
    p = await open(`${URL}?auto=hornik&seed=4242&kraj=${KRAJ[id]}&zac=${id}&q=1`, { w: 1280, h: 760, dpr: 1, limit: 500000, jenTohle: true });
  try {
    await p.until('!!(window.se && se.G && se.G.me && se.S && se.S.prolog)', 40000);
    await p.eval('window.bezOken=1;se.SPD.k=4;1');
    await p.until('!se.G.lock&&!se.G.scena', 40000);
    // hra rozehraná ve verzi, kde drát jen slíbili a v batohu nebyl
    if (odKud === 'zamek') {
      await p.eval("Object.assign(se.S.prolog,{k:1,z:{drat:1}});se.G.save();dispatchEvent(new Event('pagehide'));1");
      await p.eval('se.G.ui.hud();1');
    }
    const znovu = async () => {
      await p.eval("se.G.save?.();dispatchEvent(new Event('pagehide'));1");
      await p.wait(300);
      await p.cmd('Page.navigate', { url: URL + '?q=1' });
      await p.wait(700);
      await p.until('!!document.querySelector("#ti .sw")', 30000);
      await p.eval('window.bezOken=1;document.querySelector("#ti .sw").click();1');
      await p.until('!!document.querySelector("[data-g=go]")', 30000);
      await p.eval('window.bezOken=1;document.querySelector("[data-g=go]").click();1');
      await p.until('!!(window.se && se.G && se.G.me && se.S && se.S.cities && !se.G.lock)', 40000);
      await p.eval('se.SPD.k=4;1');
    };
    if (odKud === 'nacti') await znovu();
    let s = await p.eval(stav),
      posledni = s.k,
      stojim = 0,
      ceka = 0,
      drat = 0;
    ok(jm + ': začátek běží', s.k === (odKud === 'zamek' ? 1 : 0) && s.m.includes('~n.'), s);
    for (let i = 0; i < 900 && s.k >= 0 && s.k < 90; i++) {
      // okno příhody: zvolit a dočíst; výběr věcí: vzít první, co se vejdou
      await p.eval(`(()=>{
        const G=se.G,D=document,vid=e=>e&&!e.disabled&&e.offsetParent!==null;
        if(G.mode==='boj'){G.F?.end?.('');for(const u of [...G.units,...G.street])if(u.side==='zly')u.dispose();return 'boj'}
        const dal=D.querySelector('.pri [data-e]');if(vid(dal)){dal.click();return 'dál'}
        const O=[...D.querySelectorAll('.pri [data-v]')].filter(b=>!b.dataset.off);
        if(O.length){O[Math.min(${volba},O.length-1)].click();return 'volba'}
        const hot=D.querySelector('.zvy [data-ok]');if(hot){if(!hot.disabled){hot.click();return 'beru'}
          const v=[...D.querySelectorAll('.zvy [data-l]')].find(b=>!b.classList.contains('on'));if(v){v.click();return 'věc'}}
        if(!G.lock&&G.mode==='volno'&&!se.ui.cur&&!G.scena){
          // zvýrazněná značka: cíl, nebo schody a dveře, které k němu vedou
          const m=se.ui.marks?.get('zac')||[...(se.ui.marks?.values()||[])].find(m=>/uvz/.test(m.e.className));if(m&&!G.me.path?.length){m.e.click();return 'značka'}}
        return ''})()`);
      await p.wait(350);
      s = await p.eval(stav);
      drat = Math.max(drat, s.drat);
      if (s.k !== posledni) {
        posledni = s.k;
        stojim = ceka = 0;
        if (odKud === 'nacti' && s.k >= 0 && s.k < 90) {
          await znovu();
          const q = await p.eval(stav);
          ok(`${jm}: krok ${s.k + 1} přežil zavření hry`, q.k === s.k && q.m === s.m && q.drat === s.drat, { s, q });
        }
      } else if (s.lock || s.jde || s.mode === 'boj')
        ceka++; // chůze, scéna, souboj nebo načítání města: na vytíženém počítači to trvá i několikrát déle
      else stojim++;
      if (stojim > 70 || ceka > 420) break;
    }
    ok(jm + ': dojde se až do města', s.k >= 90 || s.k < 0, {
      ...s,
      okno: await p.eval("(document.querySelector('.pri,#wn')?.innerText||'').slice(0,300)")
    });
    ok(jm + ': hráč je ve svém městě', !s.m.includes('~n.'), s.m);
    // z ulice domů a první večer: svíčka, kamna, okno. Byt musí být zařízený, i když se do něj přišlo po schodech
    const doma = `(()=>{const S=se.S,G=se.G,k=G.c.own[0],P=(G.c.puts[k]||[]).map(p=>p.k);return {u:S.uvod?.k,sv:S.uvod?.sv||0,doma:!!G.floor&&G.isHome(),P:P.join(','),ma:['svicka','kamna','prijimac','postel'].every(q=>P.includes(q)),n:S.inv.reduce((a,s)=>a+(s.i==='svicka'?s.n:0),0),cur:se.ui.cur,lock:!!G.lock,t:S.t%1440|0,znacky:[...(se.ui.marks?.keys()||[])].join(',')}})()`,
      dal = async (hotovo, n = 90) => {
        // dokud postava jde nebo běží scéna, jen se čeká: na vytíženém počítači to trvá i několikrát déle
        for (let i = 0, c = 0; i < n && c < 420;) {
          const q = await p.eval(doma);
          if (hotovo(q)) return q;
          const jede = await p.eval(`(()=>{const G=se.G;if(G.lock||G.scena||G.me.path?.length)return 1;
            if(G.mode==='boj'){G.F?.end?.('');for(const u of [...G.units,...G.street])if(u.side==='zly')u.dispose();return}
            const D=document,e=[...D.querySelectorAll('.pri [data-e],.pri [data-v]')].find(b=>!b.dataset.off&&b.offsetParent);if(e)return e.click();
            if(se.ui.cur)return se.ui.close();if(G.mode!=='volno')return;
            const M=[...(se.ui.marks?.values()||[])],m=M.find(m=>/uvz/.test(m.e.className))||se.ui.marks?.get('domu');if(m)m.e.click()})()`);
          if (jede === 1) c++;
          else i++;
          await p.wait(350);
        }
        return p.eval(doma);
      };
    let q = await dal(q => q.doma && !q.lock);
    ok(jm + ': dojde se domů', q.doma, q);
    ok(jm + ': byt je zařízený', q.ma, q.P);
    if (odKud === 'bezsvicky' || odKud === 'prazdno') {
      // hra uložená dřív: v bytě svíčka chybí, nebo v něm není vůbec nic
      await p.eval(
        `(()=>{const c=se.G.c,k=c.own[0];if('${odKud}'==='prazdno')delete c.puts[k];else c.puts[k]=c.puts[k].filter(p=>!['svicka','kamna','prijimac'].includes(p.k));1})()`
      );
      await znovu();
      q = await dal(q => q.doma && q.ma, 20);
      ok(`${jm}: po načtení se svíčka najde`, q.ma && q.u === 'tma', q);
    }
    if (odKud === 'zbatohu' && q.u === 'tma') {
      await p.eval(
        `(()=>{const I=se.S.inv,s=I.find(s=>s.i==='svicka');if(!s)I.push({...I[0],i:'svicka',n:1,u:undefined});se.G.use(I.find(s=>s.i==='svicka'));1})()`
      );
      for (let i = 0; i < 60 && (await p.eval("se.S.uvod?.k==='tma'||!!se.G.lock")); i++) await p.wait(300);
      const po = await p.eval(doma);
      ok(jm + ': svíčka z batohu rozsvítí byt', po.u !== 'tma' && po.sv === 1, po);
    }
    q = await dal(q => !['tma', 'kamna', 'okno'].includes(q.u) && !q.lock, 110);
    ok(jm + ': svíčka, kamna a okno jdou za sebou', !['tma', 'kamna', 'okno'].includes(q.u), q);
    if (id === 'vezeni' && volba < 2) ok(jm + ': drát je v batohu', drat > 0, s);
    const v = p.logs.filter(x => /CHYBA|Uncaught|TypeError/.test(x));
    ok(jm + ': bez chyb v konzoli', !v.length, v.slice(0, 3));
  } finally {
    await p.close();
  }
}
// tři najednou, ať to netrvá věčnost
for (let i = 0; i < CESTY.length; i += 3)
  await Promise.all(CESTY.slice(i, i + 3).map(c => projdi(c).catch(e => ok(c.join('/') + ': doběhlo', false, String(e).slice(0, 300)))));
console.log(zle ? `${zle} vad` : 'začátky v pořádku');
process.exit(zle ? 1 : 0);

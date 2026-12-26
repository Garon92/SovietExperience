// Okénko s nálezy se po otevření nesmí pohnout, ani když po něm jede myš, ani když se věci teprve objevují a ubývají.
// Pouští se: node tools/build.mjs --robot && node tools/test/nalezy.mjs [šířka výška]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  VEL = process.argv[2] ? [[+process.argv[2], +process.argv[3]]] : [[1512, 860], [1280, 720], [1920, 1080]], // prettier-ignore
  IT = ['cukr', 'samopal', 'lekarnicka', 'hra', 'pistole', 'drat', 'tusonka', 'elektronka', 'puska'],
  KDE = { střed: [0, 0], vpravo: [9, -9], 'u kraje': [13, -13], dole: [7, 7], vlevo: [-9, 9] };
const vady = (
  await Promise.all(
    VEL.map(async ([w, h]) => {
      const p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&kraj=stred&q=0`, {
          w,
          h,
          limit: 85000,
          jenTohle: true
        }),
        V = [],
        tvar = () =>
          p.eval(
            `(()=>{const q=document.querySelector('.nal')?.getBoundingClientRect();return q?[q.x,q.y,q.width].map(Math.round).join():'není'})()`
          ),
        veci = async () =>
          JSON.parse(
            await p.eval(
              `JSON.stringify([...document.querySelectorAll('.nal .it')].map(i=>{const q=i.getBoundingClientRect();return [q.x+q.width-6,q.y+q.height/2]}))`
            )
          ),
        otevri = (n, [dx, dz], poprve) =>
          p.eval(`(()=>{const G=se.G;G.ui.close();void G.ui.loot({id:'zk',cs:'Kufr',x:G.me.x+${dx},z:G.me.z+${dz},w:1,d:1,tbl:'kufr'},
            ${JSON.stringify(IT)}.slice(0,${n}).map(i=>({i,n:2,q:1,d:80})),${poprve});return 1})()`);
      try {
        await p.until('!!(window.se && se.G && se.G.me && !se.G.lock)', 40000);
        await p.eval('window.bezOken = 1; 1');
        for (const n of [2, 3, 4, 5, 9])
          for (const [jm, d] of Object.entries(KDE)) {
            await otevri(n, d, false);
            await p.wait(260);
            const T = new Set([await tvar()]),
              L = await veci();
            if (L.length !== n) V.push(`${w}: ${n} věcí ${jm}: vidět je ${L.length}`);
            for (const [x, y] of L)
              for (const k of [0, 1]) {
                await p.mouse('mouseMoved', x - k, y);
                await p.wait(12);
                T.add(await tvar());
              }
            if (T.size !== 1) V.push(`${w}: ${n} věcí ${jm}: pod myší se hýbe ${[...T].slice(0, 4).join(' | ')}`);
          }
        // věci se objevují jedna po druhé
        await p.mouse('mouseMoved', 5, h - 5);
        await otevri(6, KDE.vpravo, true);
        await p.wait(200);
        const T = new Set();
        for (let i = 0; i < 24; i++) {
          T.add(await tvar());
          await p.wait(100);
        }
        // mezerník u prázdného místa okénko jen zavře, batoh neotevírá; u plného vezme všechno a dál nemačká nic
        const mezera = async (n, poprve) => {
          await otevri(n, KDE.střed, poprve);
          const C = [];
          for (let i = 0; i < 6; i++) {
            await p.wait(110);
            await p.eval(
              `dispatchEvent(new KeyboardEvent('keydown',{key:' ',code:'Space',bubbles:true}));dispatchEvent(new KeyboardEvent('keyup',{key:' ',code:'Space'}));1`
            );
            C.push(await p.eval(`se.ui.cur||'-'`));
            if (!C.at(-1).startsWith('loot')) break;
          }
          if (C.some(c => c !== 'loot' && c !== '-') || C.at(-1) !== '-')
            V.push(`${w}: mezerník u ${n} věcí${poprve ? ' poprvé' : ''} otevřel ${C.join(' → ')}`);
          await p.eval('se.G.ui.close();se.G.me.path=[];se.G.goalAct=null;1');
        };
        await mezera(0, false);
        await mezera(0, true);
        await mezera(3, false);
        await otevri(6, KDE.vpravo, false);
        await p.wait(260);
        // a pak je hráč bere ze stejného místa
        const [[x, y]] = await veci();
        for (let i = 0; i < 4; i++) {
          await p.click(x - 20, y);
          await p.wait(90);
          T.add(await tvar());
        }
        if ((await veci()).length !== 2) V.push(`${w}: čtyři klepnutí nevzala čtyři věci, zbylo ${(await veci()).length}`);
        if (T.size !== 1) V.push(`${w}: při objevování a braní se hýbe ${[...T].slice(0, 5).join(' | ')}`);
      } catch (e) {
        V.push(`${w}: ${String(e).slice(0, 300)}`);
      }
      await p.close();
      return V;
    })
  )
).flat();
for (const v of vady) console.log(v);
console.log(vady.length ? `vad: ${vady.length}` : 'nálezy drží na místě');
process.exit(vady.length ? 1 : 0);

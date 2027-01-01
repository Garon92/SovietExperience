// Co hráč vybral, to platí: v nabídce jídla a pití vybírá klávesa jen to, co je na ní napsané, nebo na co ukazuje myš, a svět za ní
// přitom nic nedělá. A čím se rozhodl jet, tím pojede, i když si z mapy mezitím odskočí.
//   node tools/build.mjs --robot && node tools/test/volbazive.mjs [složka na snímky]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  kam = process.argv[2];
let spatne = 0,
  n = 0;
const over = (ok, co) => {
  n++;
  if (!ok) spatne++;
  if (!ok || process.env.VSE) console.log((ok ? '✓ ' : '✗ ') + co);
};
const p = await open(`file://${process.env.ROBOT || K + '/.tmp/robot.html'}?auto=hornik&seed=777&kraj=sever&q=${kam ? 2 : 0}`, {
  w: 1280,
  h: 800,
  dpr: 1,
  limit: 110000,
  jenTohle: true
});
const cti = async js => JSON.parse((await p.eval(`JSON.stringify(${js})`)) ?? 'null');
await p.until('!!(window.robot && window.se && se.G && se.G.me && se.S?.cities && !se.G.lock)', 60000);
await p.eval(`window.bezOken = 1; se.ui.cur && se.ui.close(true); se.S.goals.uvod = 1; delete se.S.uvod; se.G.rizika = () => {}; se.S.t = 12 * 60;
  window.G = se.G; window.U = se.ui; window.S = se.S; G.ui.level = () => {}; G.alarm = G.fight = () => {}; 1`);
await p.wait(700);
const mys = async (x, y) => p.cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });

// ——— nabídka jídla a pití ———
const nabidka = async co => {
  await p.eval(`U.cur && U.close(true); S.store = []; S.inv = [{ i: 'chleb', n: 5 }, { i: 'tusonka', n: 5 }, { i: 'cibule', n: 5 }, { i: 'voda', n: 5 }, { i: 'okurky', n: 5 }, { i: 'caj', n: 5 }].filter(s => se.T.ITEMS[s.i]);
    S.food = S.water = 20; U.hud(); U.cmd('n:${co}'); 1`);
  await mys(5, 790);
  await p.wait(200);
};
const mam = () => cti('Object.fromEntries(S.inv.map(s => [s.i, s.n]))'),
  ubylo = (a, b) => Object.keys(a).filter(i => (b[i] || 0) < a[i]);
for (const co of ['food', 'water']) {
  await nabidka(co);
  const V = await cti(
    `[...document.querySelectorAll('.dopl .it[data-k]')].map(e => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })`
  );
  over(V.length >= 2, `nabídka ${co}: jen ${V.length} věcí`);
  const stoji = () => cti('[G.me.x, G.me.z, G.mode, U.cur]'),
    kde = await stoji();
  let pred = await mam();
  await p.key('Enter');
  await p.key(' ');
  await p.wait(150);
  over(!ubylo(pred, await mam()).length, `nabídka ${co}: Enter a mezerník bez ukázání něco snědly`);
  over((await stoji()).join() === kde.join(), `nabídka ${co}: klávesy pohnuly světem za ní`);
  // číslo vezme přesně svou věc
  const poradi = [];
  for (let i = 0; i < V.length; i++) {
    await nabidka(co);
    pred = await mam();
    await p.key(String(i + 1));
    await p.wait(150);
    poradi.push(ubylo(pred, await mam()).join());
  }
  over(new Set(poradi).size === V.length && poradi.every(x => x && !x.includes(',')), `nabídka ${co}: čísla vzala ${poradi.join(' | ')}`);
  // Enter vezme to, na co ukazuje myš: totéž, co klik
  for (let i = 0; i < V.length; i++) {
    await nabidka(co);
    pred = await mam();
    await mys(...V[i]);
    await p.wait(120);
    await p.key('Enter');
    await p.wait(150);
    over(
      ubylo(pred, await mam()).join() === poradi[i],
      `nabídka ${co}: Enter nad ${i + 1}. věcí vzal ${ubylo(pred, await mam())} místo ${poradi[i]}`
    );
  }
  if (kam) {
    await nabidka(co);
    await p.shot(`${kam}/volba-${co}.png`, { scale: 0.7 });
  }
}

// ——— čím se hráč rozhodl jet ———
await p.eval(`U.cur && U.close(true); S.inv = []; S.store = []; for (const c of ['inta', 'uchta']) se.T.objev?.(c);
  S.cesty = []; const A = (id, t, nak) => ({ id, t, st: 100, kde: S.city, up: [], nak });
  S.auta = [A('boch', 'uaz', [{ i: 'kanystr', n: 9 }]), A('zil', 'zil', [{ i: 'ropa', n: 60 }, { i: 'kanystr', n: 30 }, { i: 'ocel', n: 20 }])]; U.hud(); 1`);
const naKarte = () =>
  cti(
    `(() => { const o = document.querySelector('.cesp .cim .on'); return [o?.innerText.replace(/\\s+/g, ' ').trim() || '', [...document.querySelectorAll('.cesp .cim button')].length]; })()`
  );
const cil = 'inta';
await p.eval(`U.map('zeme', '${cil}'); 1`);
await p.wait(700);
if (kam) await p.shot(`${kam}/volba-mapa.png`, { scale: 0.7 });
const N = (await naKarte())[1];
over(N >= 3, `na kartě města jen ${N} způsoby cesty`);
for (let i = 0; i < N; i++) {
  await p.eval(`document.querySelectorAll('.cesp .cim button')[${i}].click(); 1`);
  await p.wait(200);
  const vybral = (await naKarte())[0];
  // odskočí si do okna s lidmi, mapu zavře a otevře znovu
  for (const jak of [`U.close(true); U.base('lide'); U.close(true)`, `U.close(true); U.bag(); U.close(true)`, `U.close(true)`]) {
    await p.eval(`${jak}; U.map('zeme', '${cil}'); 1`);
    await p.until(`!!document.querySelector('.cesp .cim button')`, 4000).catch(() => {});
    over((await naKarte())[0] === vybral, `vybráno „${vybral}“, po návratu na mapu je vybráno „${(await naKarte())[0]}“`);
  }
}
if (kam) await p.shot(`${kam}/volba-cesta.png`, { scale: 0.7 });

await p.close();
console.log(spatne ? `vad: ${spatne} z ${n}` : `výběr v pořádku: ${n}`);
process.exit(spatne ? 1 : 0);

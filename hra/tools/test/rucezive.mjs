// Ruce z očí: po střídání zbraní jsou u pušky pořád obě a zbraň je v obrazu na šířku i na výšku.
//   node tools/build.mjs --robot && node tools/test/rucezive.mjs [dvojice|obraz] [složka na snímky]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  chci = process.argv[2],
  kam = process.argv[3],
  ma = n => !chci || chci === n;
let spatne = 0;
const over = (ok, co) => {
  if (!ok) spatne++;
  if (!ok || process.env.VSE) console.log((ok ? '✓ ' : '✗ ') + co);
};
const p = await open(`file://${process.env.ROBOT || K + '/.tmp/robot.html'}?auto=hornik&seed=777&q=0`, {
  w: 1360,
  h: 800,
  limit: 170000,
  jenTohle: true
});
await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
await p.eval(`window.bezOken = 1; se.ui.cur && se.ui.close(true); se.S.goals.uvod = 1; se.G.rizika = () => {}; se.G.fast = 0; 1`);
await p.eval(`(() => {
  const ruce = () => { let r = null; se.e.scene.traverse(o => o.name === 'ruce' && (r = o)); return r; };
  // zbraně podle vzhledu: každý model jednou
  window.ZB = [...new Map(Object.values(se.T.ITEMS).filter(d => d.slot === 'zbran' && d.look).map(d => [d.look, d.id])).entries()];
  window.vem = id => { se.S.eq.zbran = { i: id, n: 1, q: 1, d: 90 }; se.G.dress(); se.ui.hud(); };
  window.pazi = () => { let n = 0; ruce()?.traverse(o => { if (o.isSkinnedMesh && o.visible && o.name !== 'telo') n = Math.max(n, o.geometry.index.count / 3); }); return n; };
  window.obraz = () => {
    const c = se.e.okoCam, r = ruce(), V = r.position.clone(), P = { n: 0, x0: 9, x1: -9, y0: 9, y1: -9, v: 0 };
    r.updateWorldMatrix(true, true);
    r.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || !o.visible) return;
      const a = o.geometry.attributes.position;
      for (let i = 0; i < a.count; i++) {
        V.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).project(c);
        if (V.z > 1) continue;
        P.n++; P.x0 = Math.min(P.x0, V.x); P.x1 = Math.max(P.x1, V.x); P.y0 = Math.min(P.y0, V.y); P.y1 = Math.max(P.y1, V.y);
        if (Math.abs(V.x) < 1 && Math.abs(V.y) < 1) P.v++;
      }
    });
    return P;
  };
  return 1;
})()`);
await p.key('q');
await p.until('zoci.on', 5000);
await p.eval(`zoci.yaw = 0; zoci.pit = 0; 1`);
const ZB = JSON.parse(await p.eval('JSON.stringify(ZB)'));
if (ma('dvojice')) {
  // kolik paží má kdo sám od sebe: vezme se po převlečení, kdy se postava staví celá znova
  const mer = async id => (await p.eval(`vem('${id}'); 1`), await p.wait(330), await p.eval('pazi()'));
  const N = {};
  for (const [look, id] of ZB) N[look] = await mer(id);
  const plne = Math.max(...Object.values(N)),
    obe = ZB.filter(z => N[z[0]] === plne),
    jedna = ZB.filter(z => N[z[0]] < plne);
  console.log(`obě ruce ${obe.length}, jedna ${jedna.length}`);
  over(obe.length >= 12 && jedna.length >= 6, `poměr obouručních a jednoručních ${obe.length}/${jedna.length}`);
  // ve skutečné hře mezi zbraněmi přepínají klávesy: po každé jednoruční se zkusí obouruční a zpátky
  for (const [i, j] of jedna.entries())
    for (let k = 0; k < 3; k++) {
      const o = obe[(i * 3 + k) % obe.length];
      over((await mer(j[1])) === N[j[0]], `${j[0]} po pušce`);
      over((await mer(o[1])) === plne, `${o[0]} po ${j[0]}: druhá ruka`);
    }
}
if (ma('obraz'))
  for (const [jm, w, h] of (process.env.JEN ? D => D.filter(d => process.env.JEN.includes(d[0])) : D => D)([
    ['šířka', 844, 390],
    ['výška', 390, 844],
    ['malý', 360, 640],
    ['okno', 1360, 800]
  ])) {
    await p.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, mobile: w < 900, deviceScaleFactor: 1 });
    await p.wait(500);
    for (const [look, id] of ZB) {
      await p.eval(`vem('${id}'); 1`);
      await p.wait(420);
      const o = JSON.parse(await p.eval('JSON.stringify(obraz())')),
        px = (Math.min(1, o.x1) - Math.max(-1, o.x0)) * 0.5 * w;
      if (process.env.VSE)
        console.log(
          jm,
          look,
          `x ${o.x0.toFixed(2)}…${o.x1.toFixed(2)} y ${o.y0.toFixed(2)}…${o.y1.toFixed(2)} vidět ${Math.round((o.v / o.n) * 100)} %`
        );
      // na šířku je z topůrka i hlavně vidět jen kus, na výšku musí být věc k poznání skoro celá
      over(
        o.n > 0 && o.x0 < 0.6 && o.v / o.n > (w < h ? 0.45 : 0.2),
        `${jm} ${look}: v obrazu ${Math.round(px)} px, ${Math.round((o.v / o.n) * 100)} %`
      );
      // kosa, hokejka a kuše se drží napříč na každém displeji
      over(o.x0 > -0.2 || ['kosa', 'hokejka', 'kuse'].includes(look), `${jm} ${look}: střed zůstává volný (${o.x0.toFixed(2)})`);
      if (kam) await p.shot(`${kam}/${jm.normalize('NFD').replace(/[^a-z]/gi, '')}-${look}.png`, { scale: 0.5 });
    }
  }
await p.close();
console.log(spatne ? `ruce z očí: vad ${spatne}` : 'ruce z očí v pořádku');
process.exit(spatne ? 1 : 0);

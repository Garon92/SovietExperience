// Co hráč vidí, to platí i cestou: obraz u vzdáleného dvora neodskočí, čas na šipce a na mapě je čas, který cesta opravdu zabere,
// z očí se nedá mluvit přes zeď, dva prsty přibližují na výšku i na šířku a u vlastního vchodu mapa ví, že tu hráč bydlí.
//   node tools/build.mjs --robot && node tools/test/padesatka.mjs [kamera|cesta|zed|prsty|vchod] [složka na snímky]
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
const otevri = async (o = {}, q = '') => {
  const p = await open(`file://${process.env.ROBOT || K + '/.tmp/robot.html'}?auto=hornik&seed=777&kraj=sever&q=0${q}`, {
    w: 1280,
    h: 800,
    dpr: 1,
    limit: 170000,
    jenTohle: true,
    ...o
  });
  await p.until('!!(window.robot && window.se && se.G && se.G.me && se.S?.cities && !se.G.lock)', 60000);
  await p.eval(
    `window.bezOken = 1; se.ui.cur && se.ui.close(true); se.S.goals.uvod = 1; se.G.rizika = () => {}; window.G = se.G; window.U = se.ui; 1`
  );
  return p;
};
const cti = async (p, js) => JSON.parse(await p.eval(`JSON.stringify(${js})`));
const foto = async (p, n) => kam && (await p.shot(path.join(kam, n + '.jpg')));

// ═════════ obraz u vzdáleného dvora ═════════
if (ma('kamera')) {
  const p = await otevri();
  await p.eval(`G.naUlici([40, 24], 0); 1`);
  for (const dal of [20, 75, 110]) {
    const cil = await cti(
      p,
      `(() => { const E = G.city, x = Math.min(E.w - 8, G.me.x + ${dal}), z = Math.min(E.h - 8, G.me.z + 10); U.st.ukaz({ x, z }); return [x, z]; })()`
    );
    await p.until('U.st.on && !!G.cam', 6000);
    await p.wait(700);
    const je = () => cti(p, '[G.cam.x, G.cam.z]'),
      a = await je();
    over(Math.hypot(a[0] - cil[0], a[1] - cil[1]) < 4, `${dal} polí: kamera najela vedle, ${a} místo ${cil}`);
    // tažení pravým tlačítkem o kousek
    const M = (type, x, y) =>
      p.cmd('Input.dispatchMouseEvent', { type, x, y, button: 'right', buttons: type === 'mouseReleased' ? 0 : 2, clickCount: 1 });
    await M('mousePressed', 640, 420);
    for (let i = 1; i <= 6; i++) await M('mouseMoved', 640 + i * 5, 420);
    await M('mouseReleased', 670, 420);
    await p.wait(150);
    const b = await je();
    over(Math.hypot(b[0] - a[0], b[1] - a[1]) < 8, `${dal} polí: po tažení o 30 bodů odskočil obraz z ${a} na ${b}`);
    await foto(p, 'kamera-' + dal);
    await p.cmd('Input.dispatchKeyEvent', { type: 'keyDown', key: 'd', code: 'KeyD', windowsVirtualKeyCode: 68 });
    await p.wait(200);
    await p.cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: 'd', code: 'KeyD', windowsVirtualKeyCode: 68 });
    await p.wait(80);
    const c = await je();
    over(
      Math.hypot(c[0] - b[0], c[1] - b[1]) < 14 && Math.hypot(c[0] - b[0], c[1] - b[1]) > 0.2,
      `${dal} polí: klávesa D posunula obraz z ${b} na ${c}`
    );
    await p.eval('U.st.close(); 1');
    await p.wait(200);
    over(await p.eval('!G.cam'), `${dal} polí: po stavění se kamera nevrátila k postavě`);
  }
  over(!p.logs.some(l => /error/i.test(l)), 'chyba v konzoli: ' + p.logs.filter(l => /error/i.test(l)).slice(0, 2));
  await p.close();
}
// ═════════ čas na šipce a na mapě ═════════
if (ma('cesta')) {
  const p = await otevri();
  await p.eval(
    `window.dom = G.city.entries.find(e => e.b === G.c.base.b && e.sec === G.c.base.sec).out; G.enter = () => { window.prah = se.S.t; }; 1`
  );
  for (const [x, z] of [
    [40, 8],
    [70, 30]
  ]) {
    for (const beh of [1, 0]) {
      const je = await cti(
        p,
        `(() => { window.prah = 0; G.naUlici([${x}, ${z}], 0); const od = [G.me.x, G.me.z], L = G.city.lvl.path(od, dom, { near: false });
          return { od, kroku: L.length, slib: se.T.minutChuze(G, L, ${!!beh}), sipka: se.T.minutKam(G, dom), t: se.S.t }; })()`
      );
      await p.eval(beh ? `se.T.domuPak(G, () => {}); 1` : `G.act(dom, false, () => { window.prah = se.S.t; }); 1`);
      await p.wait(600);
      const pul = await cti(p, `{ zbyva: se.T.minutKam(G, dom), t: se.S.t, run: G.me.run }`);
      await p.until('window.prah > 0', 60000);
      const trvalo = (await p.eval('window.prah')) - je.t,
        jak = `z ${je.od}, ${je.kroku} kroků ${beh ? 'během' : 'chůzí'}: `;
      over(Math.abs(trvalo - je.slib) < Math.max(1.2, trvalo * 0.2), jak + `slibuje ${je.slib.toFixed(1)} min, trvalo ${trvalo.toFixed(1)}`);
      if (beh) over(Math.abs(je.sipka - je.slib) < 0.6, jak + `šipka říká ${je.sipka.toFixed(1)}, cesta ${je.slib.toFixed(1)}`);
      over(pul.zbyva <= je.slib + 0.05, jak + `cestou čas na šipce narostl z ${je.slib.toFixed(1)} na ${pul.zbyva.toFixed(1)}`);
      if (process.env.VSE) console.log('  ', JSON.stringify({ ...je, trvalo, pul }));
    }
  }
  // kdo se přikrčí, tomu šipka hned řekne, jak dlouho to potrvá plížením, a po narovnání zase běh
  {
    const r = await cti(
      p,
      `(() => { G.naUlici([70, 30], 0); const L = G.city.lvl.path([G.me.x, G.me.z], dom, { near: false }), ven = { stoj: se.T.minutKam(G, dom) };
        G.plizi = true; ven.pliz = se.T.minutKam(G, dom); ven.slib = se.T.minutChuze(G, L); G.plizi = false; ven.zpet = se.T.minutKam(G, dom); return ven; })()`
    );
    over(
      r.pliz > r.stoj * 1.4 && Math.abs(r.pliz - r.slib) < 0.6,
      `šipka při plížení říká ${r.pliz.toFixed(1)}, cesta ${r.slib.toFixed(1)}, během ${r.stoj.toFixed(1)}`
    );
    over(Math.abs(r.zpet - r.stoj) < 0.05, `po narovnání ${r.zpet.toFixed(1)} místo ${r.stoj.toFixed(1)}`);
  }
  // šipka nesmí brzdit: cesta se hledá jen občas a jedno hledání se vejde do snímku
  const jedna = await p.eval(
    `(() => { G.naUlici([40, 8], 0); const t = performance.now(); for (let i = 0; i < 20; i++) G.city.lvl.mine(() => G.city.lvl.path([G.me.x, G.me.z], dom, { near: false })); return (performance.now() - t) / 20; })()`
  );
  over(jedna < 6, `hledání cesty trvá ${jedna.toFixed(1)} ms`);
  if (process.env.VSE) console.log('   hledání', jedna);
  const ms = await p.eval(
    `(() => { G.naUlici([40, 8], 0); const t = performance.now(); for (let i = 0; i < 300; i++) se.T.minutKam(G, dom); return (performance.now() - t) / 300; })()`
  );
  over(ms < 0.4, `šipka stojí ${ms.toFixed(2)} ms na snímek`);
  await p.close();
}
// ═════════ přes zeď se nemluví ═════════
if (ma('zed')) {
  const p = await otevri();
  await p.eval(`se.S.t = 1440 * 130 + 12 * 60; 1`);
  await p.key('q');
  await p.until('zoci.on && !zoci.vicka', 9000);
  await p.eval(`(() => {
    // přímka z očí na hlavu nebo na rameno, stejně jako ji bere hra
    window.primka = (x, z, u) => { const d = Math.hypot(u.px - x, u.pz - z) || 1, n = [(u.pz - z) / d * .24, (x - u.px) / d * .24];
      return [0, 1, -1].some(s => G.lvl.volnyPohled(x, z, u.px + n[0] * s, u.pz + n[1] * s, .05, .9)); };
    // stanoviště, odkud hra o člověku ví, a jestli je na něj opravdu vidět
    window.mista = () => { const o = [];
      // kdo by se hned rval, ten by rozhlížení přerušil
      for (const u of G.units) if (u.side === 'zly' && (u.a.look.kind !== 'najemnik' || u.angry)) u.vis = false, u.st = 'mrtvy';
      for (const u of G.units) u.path = [], u.bloudi = 0;
      for (const u of G.units) if (u.side !== 'druh' && u.st !== 'mrtvy') { const V = [], Z = [];
        for (let a = -6; a <= 6; a++) for (let c = -6; c <= 6; c++) { const x = u.x + a, z = u.z + c; if ((!a && !c) || Math.hypot(a, c) > 7 || !G.lvl.in(x, z) || !G.lvl.free(x, z)) continue;
          G.me.at(x, z); G.look2(); if (u.vis) (primka(x + .5, z + .5, u) ? V : Z).push([u.id, x, z]); }
        o.push(...V.filter((_, i) => i % Math.ceil(V.length / 2) === 0), ...Z.filter((_, i) => i % Math.ceil(Z.length / 4) === 0)); }
      return o; };
    return 1;
  })()`);
  let skrz = 0,
    vidi = 0,
    nevidi = 0,
    zbytecne = 0;
  const kde = [],
    domy = await cti(p, `G.city.entries.filter(e => /^p\\d|drevak/.test(G.city.blds[e.b].kind)).map(e => [e.b, e.sec])`),
    konci = Date.now() + 75000;
  for (const [b, sec] of domy) {
    if (Date.now() > konci || (vidi > 24 && nevidi > 40)) break;
    const P = await cti(
      p,
      `(() => { G.house(${b}, ${sec}).known = true; G.enterFloor(${b}, ${sec}, 0); U.cur && U.close(true); return mista(); })()`
    );
    for (const [id, x, z] of P) {
      await p.eval(`(() => { window.cil = G.units.find(u => u.id === ${JSON.stringify(id)}); G.me.at(${x}, ${z}); G.look2(); return 1; })()`);
      await p.wait(40);
      await p.eval(`zoci.yaw = Math.atan2(cil.px - G.me.px, cil.pz - G.me.pz); zoci.pit = -0.02; 1`);
      await p.wait(300);
      const ted = () =>
        cti(
          p,
          `(() => { const m = U.marks.get('u' + cil.id); return { mam: !!m, m: !!m && m.vi !== false, v: primka(G.me.px, G.me.pz, cil), mir: U.namireno?.zn?.k || (U.namireno?.u ? 'u' + U.namireno.u.id : '') }; })()`
        );
      let r = await ted();
      // co je vidět, to se přepočítá jen párkrát za vteřinu: pod zátěží se na to chvíli počká
      for (let i = 0; i < 4 && !r.v && r.m; i++) (await p.wait(300), (r = await ted()));
      if (!r.mam) continue;
      if (r.v) vidi++;
      else nevidi++;
      if (r.v && !r.m) zbytecne++;
      if (!r.v && (r.m || r.mir === 'u' + id)) {
        kde.push(`dům ${b}/${sec}, z ${x},${z} na ${id}`);
        if (++skrz === 1) await foto(p, 'zed');
      } else if (!r.v && nevidi === 3) await foto(p, 'zed-nic');
    }
  }
  if (process.env.VSE) console.log('   dvojic, které se vidí a které dělí zeď:', vidi, nevidi);
  over(nevidi > 8, `dvojic za zdí jen ${nevidi}`);
  over(!skrz, `přes zeď nabízí řeč ${skrz}×: ${kde.slice(0, 3).join('; ')}`);
  over(vidi > 15, `viditelných dvojic jen ${vidi}`);
  over(!zbytecne, `na koho je vidět, ten značku nemá ${zbytecne}×`);
  await p.close();
}
// ═════════ dva prsty ═════════
if (ma('prsty'))
  for (const [w, h] of [
    [390, 844],
    [844, 390],
    [820, 1180]
  ]) {
    const p = await otevri({ w, h, touch: true });
    if (!(await p.eval('zoci.on'))) await p.key('q');
    await p.until('zoci.on && !zoci.vicka', 9000);
    await p.wait(400);
    const f0 = await p.eval('se.e.okoCam.fov'),
      T = (type, r) =>
        p.cmd('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [-1, 1].map((s, id) => ({ x: w / 2 + s * r, y: h / 2, id }))
        });
    await T('touchStart', 45);
    for (let r = 50; r <= 95; r += 5) await T('touchMove', r);
    await p.wait(150);
    const f1 = await p.eval('se.e.okoCam.fov');
    await T('touchEnd');
    over(f1 < f0 * 0.75, `${w}×${h}: roztažení prstů změnilo záběr z ${f0.toFixed(1)}° na ${f1.toFixed(1)}°`);
    if (process.env.VSE) console.log('  ', w, h, f0, f1);
    await p.close();
  }
// ═════════ vlastní vchod na mapě ═════════
if (ma('vchod')) {
  const p = await otevri();
  await p.eval(`U.map('mesto'); 1`);
  await p.wait(700);
  const vid = async (b, s) => cti(p, `se.T.vchodVeta(G, ${b}, ${s})`);
  const B = await cti(p, '[G.c.base.b, G.c.base.sec]');
  over(/bydlíš/.test(await vid(...B)), 'u vlastního vchodu: ' + (await vid(...B)));
  const cizi = await cti(
    p,
    `(() => { const e = G.city.entries.find(e => e.b !== G.c.base.b && !G.c.houses[e.b + '/' + e.sec]?.known); return [e.b, e.sec]; })()`
  );
  over(/nebyl/.test(await vid(...cizi)), 'u cizího vchodu: ' + (await vid(...cizi)));
  await p.close();
}
console.log(spatne ? `${spatne} vad` : 'v pořádku');
process.exit(spatne ? 1 : 0);

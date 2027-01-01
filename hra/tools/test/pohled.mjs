// Pohled shora se musí přepnout tlačítkem i klávesou všude: v bytě, venku, při stavění, zařizování, v boji, pod zemí, ve vlaku i na malé obrazovce.
//   node tools/build.mjs --robot && node tools/test/pohled.mjs [byt|fotka|ulice|stavba|zarid|zaridulici|boj|nahled|sklep|metro|vagon|vezeni…]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  ven = 'se.G.floor && se.G.exit()',
  KDE = {
    byt: ['', '!!se.G.floor'],
    // kdo si prohlédl pohlednici, tomu hra vyfotila záběr šikmo: pohled mu to zamknout nesmí
    fotka: [
      `window.fotka = 0; se.T.POH.obrazTehdy(se.G, se.T.POHLEDY.find(q => se.S.cities[q.m])?.id || se.T.POHLEDY[0].id).then(u => (window.fotka = u ? 1 : -1))`,
      '!!se.G.floor && window.fotka === 1'
    ],
    zarid: [`se.ui.cmd('zarid')`, 'se.ui.zar.on'],
    ulice: ['', '!se.G.floor', ven],
    stavba: [`se.ui.cmd('stavba')`, 'se.ui.st.on', `bohaty(0.5); ${ven}`],
    zaridulici: [`se.ui.cmd('ulice')`, 'se.ui.zar.on || se.ui.ulc.on', ven],
    boj: [
      `(() => { const G = se.G, q = [[2,0],[0,2],[-2,0],[0,-2],[3,0],[0,3]].map(a => [G.me.x + a[0], G.me.z + a[1]]).find(q => G.lvl.free(...q)), u = G.foe('krysa', 'zkr:0', q, G.units, G.lvl.y, 'bloudi'); u.vis = true; u.angry = true; G.fight(true, u); })()`,
      `se.G.mode === 'boj'`,
      ven
    ]
  },
  /** Zvláštní místa: každé má svou hru. [adresa navíc, příprava, podmínka, velikost okna] */
  MISTA = {
    sklep: ['seed=777', `(() => { const G = se.G, b = G.c.base; G.enterFloor(b.b, b.sec, -1, 'zpet'); })()`, '!!se.G.floor && se.G.floor.f === -1'],
    podzemi: [
      'seed=4242&kraj=jakut',
      `(() => { const G = se.G, z = G.c.pz; G.enterFloor(z.b, z.sec, -2, 'sachta', { x: 0, z: 0, r: 0.4 }); for (const u of G.units) u.dispose(); G.units = []; G.mode = 'volno'; })()`,
      '!!se.G.floor && se.G.floor.f === -2'
    ],
    cizi: [
      'seed=777',
      `(() => { const G = se.G; G.floor && G.packSeen(); se.T.prestup(G, 'kyjev', se.S.t); })()`,
      `se.S.city === 'kyjev' && !se.G.floor`
    ],
    moskva: ['seed=777', `(() => { const G = se.G; G.floor && G.packSeen(); se.T.prestup(G, 'moskva', se.S.t); })()`, `se.S.city === 'moskva'`],
    metro: [
      'seed=777',
      `(() => { const G = se.G; G.floor && G.packSeen(); se.T.prestup(G, 'moskva', se.S.t); G.rizika = () => {}; const b = G.city.blds.find(b => b.stanic != null); G.lock = false; G.enterFloor(b.id, 0, -1, 'zpet', { x: b.x + 30, z: b.z + 9, r: 0.5 }); })()`,
      `se.S.city === 'moskva' && !!se.G.floor`
    ],
    vagon: [
      'seed=777&kraj=sever',
      `(() => { const G = se.G, S = se.S; (S.auta ||= []).push({ id: 'vt', t: 'vlak', kde: S.city, st: 90, nak: [{ i: 'uhli', n: 60 }], up: [], vag: ['sluzba', 'spaci'] }); se.T.vagony(G.ui, S.auta.at(-1)); document.querySelector('.vgn [data-nast]').click(); })()`,
      `/~vlak$/.test(se.S.city) && !!se.G.floor`
    ],
    vezeni: ['seed=4242&kraj=sever&zac=vezeni', '', '!!se.S.prolog'],
    polar: ['seed=4242&kraj=sever&zac=polar', '', '!!se.S.prolog'],
    vlak: ['seed=4242&kraj=sever&zac=vlak', '', '!!se.S.prolog'],
    orbita: ['seed=4242&kraj=kazach&zac=orbita', '', '!!se.S.prolog'],
    bojmaly: ['seed=777', KDE.boj[0], KDE.boj[1], [640, 400]],
    bojmobil: ['seed=777', KDE.boj[0], KDE.boj[1], [390, 800]],
    mobil: ['seed=777', '', '!!se.G.floor', [390, 800]]
  },
  chci = process.argv.slice(2),
  jmena = Object.keys(KDE).filter(n => !chci.length || chci.includes(n)),
  mista = Object.keys(MISTA).filter(n => !chci.length || chci.includes(n)),
  hra = (co, w = 1512, h = 860) => open(`file://${K}/.tmp/robot.html?auto=hornik&${co}&q=0`, { w, h, limit: 100000, jenTohle: true });
let spatne = 0;
/**
 * Obě tlačítka musí být vidět a přepínat musí pokaždé, myší i klávesou: E shora, Q vlastníma očima, druhý stisk vrátí pohled šikmo.
 * V boji, při stavění a zařizování jen šikmo a shora.
 */
async function prepni(p, n) {
  const jak = () => p.eval('[se.G.e.strmost, zoci.on ? 1 : 0]'),
    kde = co =>
      p.eval(
        `(() => { for (const e of document.querySelectorAll('${co}')) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (r.width && e.contains(document.elementFromPoint(x, y))) return { x, y }; } return null; })()`
      ),
    chuze = await p.eval('se.ui.jdouOci'),
    POHLED = ['šikmo', 'shora', 'z očí'],
    [s0] = await jak(),
    KROKY = [
      ['.shr', 1],
      ['e', 0],
      ['e', 1],
      ...(chuze
        ? [
            ['.vlo', 2],
            ['q', 0],
            ['q', 2],
            ['.vlo', 0],
            ['.shr', 1]
          ]
        : []),
      ['.shr', 0]
    ];
  for (const [cim, k] of KROKY) {
    // kdo se dívá z očí, má myš na rozhlížení: pustí ji stejně jako hráč klávesou Esc
    if (cim[0] === '.') (await p.eval('document.exitPointerLock?.(); 1'), await p.wait(60));
    // dole v metru hráče někdo osloví: okno se odloží, jinak by se čekalo na ně
    if (chuze) await p.eval('se.ui.cur && se.ui.close(true); 1');
    const b = cim[0] === '.' ? await kde(cim) : null;
    if (cim[0] !== '.') await p.key(cim);
    else if (b) await p.click(b.x, b.y);
    await p.wait(1000);
    const [s, oci] = await jak(),
      ok = (cim[0] !== '.' || b) && (k === 2 ? oci === 1 : !oci && (k === 1 ? s - s0 > 3 : Math.abs(s - s0) < 0.5));
    if (!ok) spatne++;
    console.log(
      `${ok ? 'ok   ' : 'CHYBA'} ${n}: ${cim} → ${POHLED[k]} (sklon ${s.toFixed(1)}${oci ? ', z očí' : ''})${cim[0] === '.' && !b ? ', tlačítko není vidět' : ''}`
    );
  }
}
/** Obrázek nad strojem musí být kulatý v obou pohledech a šipka u čela se musí otočit se strojem. */
async function ikony(p) {
  for (const shora of [0, 1]) {
    const r = await p.eval(`(() => {
      const G = se.G, v = G.yv, c = v.ced, e = se.e, k = document.createElement('canvas'), x = k.getContext('2d', { willReadFrequently: true });
      const m = G.yard.y.m.find(m => m.k !== 'sklad'), [mx, mz] = G.yard.mid(m);
      e.target.set(mx, 0.9, mz); e.goal.copy(e.target);
      const snimek = on => {
        const bylo = [c.p, c.i, v.sip, v.cela].map(q => q.visible), n = c.p.count;
        c.i.visible = v.sip.visible = v.cela.visible = false; c.p.visible = on; c.p.count = Math.min(n, 1);
        e.frame(0, true);
        [c.p, c.i, v.sip, v.cela].forEach((q, i) => (q.visible = bylo[i])); c.p.count = n;
        const d = e.r.domElement; k.width = d.width; k.height = d.height; x.drawImage(d, 0, 0);
        return x.getImageData(0, 0, k.width, k.height).data;
      };
      // první cedulka patří prvnímu stroji s obrázkem: vybere se podle ní, ať je celá v záběru
      const A = c.p.instanceMatrix.array; e.target.set(A[12], 0.9, A[14]); e.goal.copy(e.target);
      const a = snimek(false), b = snimek(true), W = k.width; let X0 = 1e9, X1 = -1, Y0 = 1e9, Y1 = -1;
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) { const q = i / 4, u = q % W, w = (q / W) | 0; X0 = Math.min(X0, u); X1 = Math.max(X1, u); Y0 = Math.min(Y0, w); Y1 = Math.max(Y1, w); }
      return { n: c.p.count, s: X1 - X0 + 1, v: Y1 - Y0 + 1, sipek: v.cela.count, strmost: e.strmost };
    })()`),
      ok = r.n > 0 && r.s > 12 && Math.abs(r.s / r.v - 1) < 0.08 && r.sipek > 0 && r.strmost > 3 === !!shora;
    if (!ok) spatne++;
    console.log(`${ok ? 'ok   ' : 'CHYBA'} ikony ${shora ? 'shora' : 'šikmo'}: ${r.s} × ${r.v} bodů, šipek u strojů ${r.sipek}`);
    await p.key('e');
    await p.wait(900);
  }
  const ot = await p.eval(`await (async () => {
    const G = se.G, v = G.yv, m = G.yard.y.m.find(m => m.k !== 'plot'), kde = () => { const A = v.cela.instanceMatrix.array, [x, z] = G.yard.mid(m); let n = null, D = 9; for (let i = 0; i < v.cela.count; i++) { const a = A[i * 16 + 12] - x, b = A[i * 16 + 14] - z, d = Math.hypot(a, b); if (d < D) (D = d, n = [Math.round(a), Math.round(b)]); } return n.join(); }, L = [], r0 = m.r;
    for (let i = 0; i < 4; i++) { m.r = i; await new Promise(r => setTimeout(r, 160)); L.push(kde()); }
    m.r = r0; return L;
  })()`);
  const ok = ot.join(' ') === '0,1 -1,0 0,-1 1,0';
  if (!ok) spatne++;
  console.log(`${ok ? 'ok   ' : 'CHYBA'} šipka u stroje se otáčí s ním: ${ot.join(' ')}`);
}
/** Shora se díváme z výšky: dům se při posunu pohledu naklání ven od středu obrazu, šikmo zůstává stejný. A ukazovat jde přesně i na krajích. */
async function naklon(p) {
  const mer = () =>
      p.eval(`(() => { const e = se.G.e, S = (x, y, z) => e.worldToScreen(x, y, z); let ch = 0;
      for (const x of [6, 500, 1000, 1500]) for (const y of [6, 430, 850]) for (const v of [0, 1, 3]) { const a = e.screenToPlane(x, y, v), b = S(a.x, v, a.z); ch = Math.max(ch, Math.hypot(b.x - x, b.y - y)); }
      const d = [...se.G.city.blds].sort((a, b) => Math.hypot(a.x - e.target.x, a.z - e.target.z) - Math.hypot(b.x - e.target.x, b.z - e.target.z))[0], s = S(d.x, d.floors * 3, d.z), t = S(d.x, 0, d.z);
      return { ch, x: s.x - t.x, y: s.y - t.y }; })()`),
    pan = async (x, y) => (await p.eval(`se.G.e.offset.set(${x}, ${y}); 1`), await p.wait(700), await mer());
  for (const shora of [0, 1]) {
    if (shora) (await p.key('e'), await p.wait(1500));
    const a = await pan(-420, -160),
      b = await pan(420, 160),
      hnul = Math.hypot(a.x - b.x, a.y - b.y),
      ok = a.ch < 0.5 && b.ch < 0.5 && (shora ? hnul > 40 && a.x > b.x : hnul < 1);
    if (!ok) spatne++;
    console.log(
      `${ok ? 'ok   ' : 'CHYBA'} náklon ${shora ? 'shora' : 'šikmo'}: při posunu se střecha proti zemi pohne o ${hnul.toFixed(0)} bodů, trefa na ${Math.max(a.ch, b.ch).toFixed(2)}`
    );
  }
  await pan(0, 0);
  await p.key('e');
  await p.wait(1200);
}
const konzole = (p, n) => {
  const ch = p.logs.filter(x => /Uncaught|TypeError|CHYBA/.test(x));
  if (ch.length) (spatne++, console.log(`CHYBA v konzoli (${n}):`, ch.slice(0, 3)));
};
await Promise.all([
  ...[0, 1].map(async k => {
    const moje = jmena.filter((_, i) => i % 2 === k);
    if (!moje.length) return;
    const p = await hra('seed=777');
    try {
      for (const n of moje) {
        const [js, uz, pred] = KDE[n];
        await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
        await p.eval(`se.S.goals.uvod = 1; window.bezOken = 1; se.ui.cur && se.ui.close(true); 1`);
        if (pred) {
          await p.eval(`${pred}; 1`);
          await p.until('!se.G.floor && !se.G.lock', 9000);
          await p.eval('se.ui.cur && se.ui.close(true); 1');
        }
        if (js) await p.eval(`${js}; 1`);
        await p.until(uz, 9000);
        await p.wait(500);
        // nová úroveň se ohlásí oknem i nad stavěním
        const nad = await p.eval(`(() => { const c = se.ui.cur; c && se.ui.close(true); return c || ''; })()`);
        if (nad) await p.wait(400);
        await prepni(p, n);
        if (n === 'stavba') await ikony(p);
        if (n === 'ulice') await naklon(p);
        await p.eval(`se.ui.zar.on && se.ui.zar.close(); se.ui.st.on && se.ui.st.close(); se.ui.ulc.on && se.ui.ulc.close(); 1`);
        await p.wait(300);
      }
      konzole(p, moje.join());
    } catch (e) {
      spatne++;
      console.log('CHYBA', String(e).slice(0, 300));
    }
    await p.close();
  }),
  (async () => {
    for (const n of mista) {
      const [co, js, uz, okno] = MISTA[n],
        p = await hra(co, ...(okno || []));
      try {
        await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock && !se.G.scena)', 40000);
        await p.eval(`window.bezOken = 1; ${co.includes('zac=') ? '' : 'se.S.goals.uvod = 1; delete se.S.uvod;'} se.ui.cur && se.ui.close(true); 1`);
        if (js) await p.eval(`${js}; 1`);
        await p.until(uz, 12000);
        // příjezdová scéna i setmění si kameru drží samy, přepíná se až po nich
        await p.until('!se.G.lock && !se.G.scena && !se.e.reziser && se.e.fade.value < 0.05', 30000);
        await p.eval('se.ui.cur && se.ui.close(true); 1');
        await p.wait(500);
        await prepni(p, n);
        konzole(p, n);
      } catch (e) {
        spatne++;
        console.log(
          `CHYBA ${n}`,
          String(e).slice(0, 200),
          await p.eval('JSON.stringify([se.S.city, se.G.floor?.f, se.G.mode, se.G.lock, !!se.G.scena, se.ui.cur, !!se.e.reziser])').catch(() => '')
        );
        await p.shot(path.join(K, `.tmp/pohled-${n}.jpg`), { scale: 0.6 }).catch(() => {});
      }
      await p.close();
    }
  })()
]);
// ——— s nástrojem v ruce: pohled se pod ležící myší pohne a klik postaví přesně to, co ukazoval náhled ———
if (!chci.length || chci.includes('nahled')) {
  const p = await open(`file://${K}/.tmp/robot.html?auto=hornik&seed=777&q=0`, { w: 1512, h: 860, limit: 100000, jenTohle: true });
  try {
    await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
    await p.eval(`se.S.goals.uvod = 1; window.bezOken = 1; se.ui.cur && se.ui.close(true); bohaty(0.5); se.G.floor && se.G.exit(); 1`);
    await p.until('!se.G.floor && !se.G.lock', 9000);
    await p.eval(`se.ui.cmd('stavba'); 1`);
    await p.until('se.ui.st.on', 9000);
    await p.wait(900);
    await p.eval(`window.nah = () => { const g = se.G.yv.ghost, q = se.ui.st.cil; return { vidi: !!g?.visible, x: g?.position.x, z: g?.position.z, n: se.G.yard.y.m.length, L: se.G.yard.y.m.map(m => [m.k, m.x, m.z]) }; };
      window.podM = (x, y) => { const a = se.G.e.screenToPlane(x, y, 0), k = se.ui.st.tool, [w, d] = se.G.yard.size(k, se.ui.st.r), u = Math.round(a.x - w / 2), v = Math.round(a.z - d / 2); return [u, v, !se.ui.st.why(k, u, v)]; }; 1`);
    for (const [k, zmena, zpet] of [
      ['pec', () => p.key('e'), () => p.key('e')],
      ['sklad', (x, y) => p.wheel(x, y, -380), (x, y) => p.wheel(x, y, 380)],
      ['sklad', () => p.key('e'), () => p.key('e')]
    ]) {
      // ranní zprávy po posunutém čase
      await p.eval(`se.ui.cur && se.ui.close(true); 1`);
      await p.eval(`se.ui.st.tool === '${k}' || se.ui.st.cmd('k:${k}'); 1`);
      await p.wait(200);
      const sit = () =>
        p.eval(
          `(() => { const V = []; for (let x = 330; x <= 1180; x += 34) for (let y = 170; y <= 600; y += 34) if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') V.push([x, y, ...podM(x, y)]); return V; })()`
        );
      const a = await sit();
      await zmena(756, 400);
      await p.wait(1200);
      const b = await sit();
      await zpet(756, 400);
      await p.wait(1200);
      // místo, které po změně pohledu míří jinam a obojí je volné
      const q = a.map((v, i) => [v, b[i]]).find(([v, w]) => w && v[4] && w[4] && Math.abs(v[2] - w[2]) + Math.abs(v[3] - w[3]) > 1);
      if (!q) {
        spatne++;
        console.log(
          `CHYBA nahled ${k}: nenašlo se místo na zkoušku (${a.length} bodů, volných ${a.filter(v => v[4]).length} a ${b.filter(v => v[4]).length}), v ruce ${await p.eval('se.ui.st.tool')}: ${await p.eval(`[...new Set([[30,30],[35,29],[26,26],[20,20]].map(q => se.ui.st.why('${k}', ...q)))].join(', ')`)}`
        );
        continue;
      }
      const [x, y] = q[0];
      await p.mouse('mouseMoved', x, y);
      await p.wait(300);
      const pred = await p.eval('nah()');
      await zmena(x, y);
      await p.wait(1200);
      const ukaz = await p.eval('nah()'),
        cil = await p.eval(`podM(${x}, ${y})`);
      await p.mouse('mousePressed', x, y);
      await p.mouse('mouseReleased', x, y);
      await p.wait(500);
      const po = await p.eval('nah()'),
        novy = po.L.find(m => !ukaz.L.some(n => n.join() === m.join())),
        posun = Math.hypot(ukaz.x - pred.x, ukaz.z - pred.z);
      const ok = pred.vidi && ukaz.vidi && posun > 0.9 && novy && novy[0] === k && novy[1] === cil[0] && novy[2] === cil[1];
      if (!ok) spatne++;
      console.log(`${ok ? 'ok   ' : 'CHYBA'} nahled ${k}: náhled se posunul o ${posun.toFixed(1)}, míří na ${cil}, stojí ${novy}`);
      await zpet(x, y);
      await p.wait(900);
    }
    const ch = p.logs.filter(x => /Uncaught|TypeError|CHYBA/.test(x));
    if (ch.length) (spatne++, console.log('CHYBA v konzoli:', ch.slice(0, 3)));
  } catch (e) {
    spatne++;
    console.log('CHYBA nahled', String(e).slice(0, 300));
  }
  await p.close();
}
console.log(spatne ? `Neprošlo: ${spatne}` : 'ok');
process.exit(spatne ? 1 : 0);

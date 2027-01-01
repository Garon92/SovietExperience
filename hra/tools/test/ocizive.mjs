// Pohled z očí naživo: node tools/build.mjs --robot && node tools/test/ocizive.mjs [prepinac|mireni|dvere|chuze|navraty|dotyk…]
// Přepínání, myš, míření na značky, chůze po přímce, dveře, boj, stavění, fotka i scéna: pohled se vždycky vrátí tam, kde byl.
import path from 'node:path';
import { open } from '../drive.mjs';
const R = path.join(import.meta.dirname, '../..'),
  CASTI = ['prepinac', 'mireni', 'dvere', 'chuze', 'navraty', 'dotyk'],
  chci = process.argv.slice(2).filter(a => CASTI.includes(a)),
  ma = c => !chci.length || chci.includes(c),
  F = process.argv.slice(2).find(a => a.endsWith('.html')) || path.join(R, '.tmp/robot.html'),
  p = await open('file://' + path.resolve(F) + '?auto=hornik&seed=777&q=0', { w: 1400, h: 800, limit: 150000, jenTohle: true }),
  zle = [];
/** Zavře všechno, co hra mezitím otevřela. */
const zavriOkna = async () => {
  for (let i = 0; i < 5; i++) {
    await p.eval(`se.ui.cur && se.ui.close(true); 1`);
    await p.wait(200);
  }
};
const over = async (ok, t) => {
    console.log((ok ? '✓ ' : '✗ ') + t);
    if (ok) return;
    zle.push(t);
    console.log(
      '    ' +
        (await p.eval(
          `JSON.stringify({ okno: se.ui.cur, mod: se.G.mode, zamek: se.G.lock, patro: se.G.floor?.f, x: se.G.me.x, z: se.G.me.z, vicka: zoci.vicka, zoci: zoci.on, stavba: se.ui.st.on, mys: !!document.pointerLockElement, nad: [...document.querySelectorAll('.pop2,.wn')].map(e => e.textContent.slice(0, 40)) })`
        ))
    );
  },
  /** Dočká se podmínky a řekne, jestli nastala. */ az = (v, ms = 5000) =>
    p.until(v, ms).then(
      () => true,
      () => false
    ),
  drz = (k, dolu) =>
    p.eval(
      `for (const k of ${JSON.stringify(k)}) dispatchEvent(new KeyboardEvent('${dolu ? 'keydown' : 'keyup'}', { key: k, code: k.length === 1 ? 'Key' + k.toUpperCase() : k })); 1`
    );
await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
// myš se půjčuje doopravdy, a tu prohlížeč dá jen oknu v popředí, do kterého hráč klikl
await p.eval(`window.bezOken = 1; se.ui.cur && se.ui.close(true); se.S.goals.uvod = 1; se.G.rizika = () => {}; se.S.t = 130 * 1440 + 12 * 60; 1`);
await p.cmd('Page.bringToFront');
await p.wait(300);
await p.click(300, 560);
await p.wait(900);
await p.wait(500);
const OCI = 'zoci.on && zoci.vicka === 0',
  SIKMO = '!zoci.on && !se.G.e.oko && zoci.vicka === 0',
  DRZI = '!!document.pointerLockElement';

/** Přepne na pohled z očí ze šikma. */
const naOci = async () => {
  await p.eval(`volbyHry.shora = 0; 1`);
  await p.key('q');
  return az(`${OCI} && ${DRZI}`);
};

// ——— přepínač, myš a okna ———
await p.eval(
  `{ const c = document.querySelector('canvas'); window.hni = (x, y) => c.dispatchEvent(new PointerEvent('pointermove', { movementX: x, movementY: y, pointerType: 'mouse', bubbles: true })); } 1`
);
/** Obě tlačítka pohledu jsou v liště vidět celá. */
const TLACITKA = `['shora', 'oci'].every(a => { const r = document.querySelector('#hud [data-a=' + a + ']')?.getBoundingClientRect(); return r && r.width > 15 && r.x >= 0 && r.right <= innerWidth && r.y >= 0; })`;
if (ma('prepinac')) {
  const pohled = v => `volbyHry.shora === ${v}`;
  await over(await az(TLACITKA, 2000), 'po načtení jsou v liště obě tlačítka pohledu');
  // pokaždé, ne jen někdy: myš se musí chytit hned po přepnutí, i když se přepíná rychle za sebou
  for (let i = 0; i < 4; i++) {
    await p.key('q');
    await over((await az(OCI)) && (await az(DRZI, 1500)), `Q: z očí a myš točí hlavou (${i + 1}.)`);
    await p.wait(i * 250);
    await over(await p.eval(DRZI), 'a myš zůstane, dokud se hráč dívá z očí');
    await p.key('q');
    await over((await az(SIKMO)) && (await p.eval(pohled(0))) && (await az(`!(${DRZI})`, 1000)), 'Q znovu: zpátky šikmo a myš je volná');
  }
  await p.key('e');
  await over((await az(SIKMO)) && (await p.eval(pohled(1))), 'E: shora');
  await p.key('q');
  await over((await az(OCI)) && (await az(DRZI)), 'Q shora: rovnou z očí');
  await p.key('e');
  await over((await az(SIKMO)) && (await p.eval(pohled(1))), 'E z očí: rovnou shora');
  await p.key('e');
  await over(await az(pohled(0)), 'E znovu: zpátky šikmo');
  await naOci();
  const y0 = await p.eval('zoci.yaw');
  await p.eval('hni(200, 0)');
  await over(Math.abs((await p.eval('zoci.yaw')) - y0 + 0.46) < 0.02, 'myš doprava otočí hlavu doprava');
  await p.eval('hni(0, -4000); for (let i = 0; i < 30; i++) hni(0, -100); 1');
  await over((await p.eval('zoci.pit')) < 1.4 && (await p.eval('zoci.pit')) > 1.2, 'výš než skoro kolmo se hlava nezvedne');
  await p.eval('zoci.pit = -0.1; 1');
  await p.key('i');
  await over((await az(`se.ui.cur === 'bag'`)) && !(await p.eval(DRZI)), 'batoh si myš vezme');
  await p.key('i');
  await over(await az(`!se.ui.cur && ${DRZI}`), 'po zavření batohu se zase rozhlíží');
  // stejně ji pustí i hráč klávesou Esc
  await p.wait(300);
  await p.eval('document.exitPointerLock(); 1');
  await over(await az(`document.querySelector('#zrad.on') && !(${DRZI})`, 3000), 'po Esc je myš volná a hra řekne, jak dál');
  const m0 = await p.eval('[se.G.me.x, se.G.me.z, se.G.me.path.length]');
  await p.click(700, 400);
  await over(
    (await az(DRZI)) && String(await p.eval('[se.G.me.x, se.G.me.z, se.G.me.path.length]')) === String(m0),
    'první kliknutí jen vezme myš, nikam se nejde'
  );
  await p.eval('document.exitPointerLock(); 1');
  await az(`!(${DRZI})`);
  await drz(['w'], true);
  await p.wait(150);
  await drz(['w'], false);
  await over(await az(DRZI, 1500), 'kdo po Esc vykročí, tomu se hlava zase točí');
  // prohlížeč chvíli po Esc myš nepůjčí: hlava se točí i tak, bez držení tlačítka
  await p.eval(
    `{ const P = HTMLCanvasElement.prototype; window.pujc = P.requestPointerLock; P.requestPointerLock = () => Promise.reject(new DOMException('', 'SecurityError')); document.exitPointerLock(); } 1`
  );
  await az(`!(${DRZI})`);
  await drz(['w'], true);
  await p.wait(150);
  await drz(['w'], false);
  await p.wait(200);
  const y1 = await p.eval('zoci.yaw');
  await p.eval('hni(200, 0)');
  await over(Math.abs((await p.eval('zoci.yaw')) - y1) > 0.3, 'i bez půjčené myši se hlava točí jejím pohybem');
  await p.eval('HTMLCanvasElement.prototype.requestPointerLock = pujc; 1');
  await over(await az(DRZI, 3000), 'a jakmile ji prohlížeč půjčí, hra si ji vezme');
}

// ——— míření ———
/** Podívá se na každou viditelnou značku a zeptá se, jestli ji má na mušce. */
async function mireni(kde) {
  const K = await p.eval(`[...se.ui.marks.values()].filter(r => r.vi !== false).map(r => [r.m.k, r.m.p])`);
  let ok = 0;
  const ne = [];
  for (const [k, q] of K) {
    await p.eval(
      `{ const o = se.G.e.paprsekOka(0, 0).o, dx = ${q[0]} - o.x, dz = ${q[2]} - o.z; zoci.yaw = Math.atan2(dx, dz); zoci.pit = Math.atan2(${q[1]} - o.y, Math.hypot(dx, dz)); zoci.klid = 0; } 1`
    );
    await p.wait(260);
    (await p.eval(`se.ui.namireno?.zn?.k`)) === k ? ok++ : ne.push(k);
  }
  await over(K.length > 0 && ne.length <= K.length / 5, `${kde}: na mušce ${ok} z ${K.length}${ne.length ? ', ne ' + ne.join(' ') : ''}`);
}
if (ma('mireni')) {
  await naOci();
  await p.eval(`{ const m = se.G.me; m.at(34, 12); se.G.look2(); } 1`);
  await p.wait(400);
  await mireni('doma');
  // zvuk přichází z té strany, kde to místo opravdu je
  for (const yaw of [0, 1.3, 2.9, -2]) {
    await p.eval(`zoci.yaw = ${yaw}; zoci.klid = 0; 1`);
    await p.wait(200);
    const [b, v] = await p.eval(
      `(() => { const s = Math.sin(zoci.yaw), c = Math.cos(zoci.yaw), d = se.G.e.paprsekOka(innerWidth * 0.9, innerHeight / 2).d; return [Math.abs(strana(s, c)), strana(d.x, d.z)]; })()`
    );
    await over(b < 0.01 && v > 0.2, `natočení ${yaw}: vpředu je vpředu a vpravo vpravo (${b.toFixed(2)}, ${v.toFixed(2)})`);
  }
  const B = await p.eval(`[...se.ui.marks.values()].filter(r => r.vi !== false && /^b(?!ed)/.test(r.m.k)).map(r => [r.m.k, r.m.p])[0]`);
  if (B) {
    const [, q] = B;
    // myš napřed tam, kde se klikne: přejezd by pootočil hlavou
    await p.cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 300, y: 560 });
    await p.wait(150);
    await p.eval(
      `{ const o = se.G.e.paprsekOka(0, 0).o, dx = ${q[0]} - o.x, dz = ${q[2]} - o.z; zoci.yaw = Math.atan2(dx, dz); zoci.pit = Math.atan2(${q[1]} - 0.5 - o.y, Math.hypot(dx, dz)); zoci.klid = 0; } 1`
    );
    await p.wait(300);
    await p.click(300, 560);
    await over(await az(`se.ui.cur === 'loot'`, 9000), 'kliknutím na skříň k ní dojde a otevře ji');
    await over(await az(`!(${DRZI})`, 1500), 'v otevřené skříni je myš volná');
    await p.eval(`se.ui.close(); 1`);
    await p.wait(300);
  }
  await p.eval(`se.G.exit(); 1`);
  await az('!se.G.floor && !se.G.lock && ' + OCI, 9000);
  await az('[...se.ui.marks.values()].some(r => r.vi !== false)', 4000);
  await p.wait(400);
  await mireni('venku');
}

// ——— vnitřní dveře: klik kamkoli na zavřené dveře znamená projít jimi, z obou stran ———
if (ma('dvere')) {
  // předchozí část mohla skončit na ulici
  await p.eval(`se.G.floor || se.G.enterFloor(se.G.c.base.b, se.G.c.base.sec, se.G.c.base.floor, 'domu'); 1`);
  await p.wait(400);
  const D = await p.eval(
    `(() => { const L = se.G.lvl; return L.doors.flatMap((q, i) => (q.kind === 'vnitrni' && !q.brick && !q.mriz ? [0, 1].map(s => [i, s]) : [])); })()`
  );
  await over(D.length > 3, `v bytě jsou vnitřní dveře (${D.length / 2})`);
  let n = 0;
  for (const [i, s] of D) {
    const q = `se.G.lvl.doors[${i}]`,
      projdi = async () => {
        await zavriOkna();
        const volno = await p.eval(`(() => { const G = se.G, L = G.lvl, q = ${q}, N = q.side === 'N', k = ${s} ? 1 : -1;
          q.open = false;
          const bl = N ? [q.x, q.z - (k > 0 ? 0 : 1)] : [q.x - (k > 0 ? 0 : 1), q.z], dal = N ? [bl[0], bl[1] + k] : [bl[0] + k, bl[1]];
          if (!L.free(...bl)) return false;
          G.me.at(...(L.free(...dal) && L.path(bl, dal)?.length === 1 ? dal : bl), G.me.y);
          window.stred = N ? [q.x + 0.5, q.z] : [q.x, q.z + 0.5];
          return true; })()`);
        if (!volno) return null;
        await naOci();
        // hlava se po přemístění srovná sama, míří se až potom
        await p.wait(120);
        await p.eval(`zoci.yaw = Math.atan2(stred[0] - se.G.me.px, stred[1] - se.G.me.pz); zoci.pit = -0.2; zoci.klid = 0; 1`);
        await p.wait(80);
        await p.click(700, 400);
        return az(`${q}.open && (${q}.side === 'N' ? se.G.me.z >= ${q}.z : se.G.me.x >= ${q}.x) === ${!s}`, 2500);
      };
    let r = await projdi();
    // do cesty mohlo skočit okno s příhodou
    if (r === false) r = await projdi();
    if (r === null) continue;
    n++;
    await over(r, `klik na dveře ${i} ze strany ${s} provede za práh`);
  }
  await over(n > 5, `vyzkoušených průchodů ${n}`);
}

// ——— chůze ———
if (ma('chuze')) {
  await naOci();
  await p.eval(`se.G.exit(); 1`);
  await az('!se.G.floor && !se.G.lock && ' + OCI, 9000);
  await p.eval(`{ for (const u of se.G.units) u.dispose(); se.G.units = []; } 1`);
  /** Volné místo, odkud se dá jít kus všemi směry. */
  const V = await p.eval(
    `(() => { const L = se.G.lvl, m = se.G.me; for (let r = 0; r < 40; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; let ok = true; for (let i = -7; i <= 7 && ok; i++) for (let j = -7; j <= 7 && ok; j++) ok = L.in(m.x + a + i, m.z + b + j) && L.free(m.x + a + i, m.z + b + j); if (ok) return [m.x + a, m.z + b]; } return null; })()`
  );
  await over(!!V, 'venku je volné místo ' + V);
  if (V)
    for (const [yaw, k, kam] of [
      [0, ['w'], 0],
      [0.4, ['w'], 0],
      [1.1, ['w'], 0],
      [2.5, ['w'], 0],
      [-0.9, ['w', 'd'], -Math.PI / 4],
      [0.3, ['a'], Math.PI / 2],
      [1.9, ['s'], Math.PI],
      [-2.2, ['d'], -Math.PI / 2]
    ]) {
      // po přesunu na jiné místo se oči srovnají podle postavy, tak se směr nastaví až potom
      await p.eval(`se.G.me.at(${V[0]}, ${V[1]}); 1`);
      await p.wait(150);
      await p.eval(`zoci.yaw = ${yaw}; zoci.pit = -0.1; zoci.klid = 0; 1`);
      await p.wait(100);
      await drz(k, true);
      await az(`Math.hypot(se.G.me.x - ${V[0]}, se.G.me.z - ${V[1]}) > 5.2`, 6000);
      await drz(k, false);
      await p.wait(300);
      const [x, z, y] = await p.eval(`[se.G.me.px - ${V[0]} - 0.5, se.G.me.pz - ${V[1]} - 0.5, zoci.yaw]`),
        d = Math.atan2(Math.sin(Math.atan2(x, z) - yaw - kam), Math.cos(Math.atan2(x, z) - yaw - kam));
      await over(
        Math.hypot(x, z) > 4.5 && Math.abs(d) < 0.16 && Math.abs(y - yaw) < 0.01,
        `${k.join('+')} při pohledu ${yaw}: odchylka ${d.toFixed(2)}, ušel ${Math.hypot(x, z).toFixed(1)}`
      );
    }
  // běh je znát: za stejný čas dál
  if (V) {
    const ujde = async k => {
      await p.eval(`se.G.me.at(${V[0]}, ${V[1]}); se.S.nrg = 90; 1`);
      await p.wait(150);
      await p.eval(`zoci.yaw = 0; zoci.klid = 0; 1`);
      await drz(k, true);
      await p.wait(900);
      await drz(k, false);
      return p.eval(`Math.hypot(se.G.me.px - ${V[0]} - 0.5, se.G.me.pz - ${V[1]} - 0.5)`);
    };
    const [c, b] = [await ujde(['w']), await ujde(['Shift', 'w'])];
    await over(b > c * 1.3, `Shift běží: ${b.toFixed(1)} m proti ${c.toFixed(1)} m`);
  }
  // z ulice rovně do domu a po schodech nahoru, jen klávesou W
  const E = await p.eval(
    `(() => { const e = se.G.city.entries.find(e => e.b === se.G.c.base.b && e.sec === se.G.c.base.sec); se.G.me.at(...e.out); return e.side; })()`
  );
  await p.wait(200);
  await p.eval(`zoci.yaw = ${E === 'N' ? Math.PI : -Math.PI / 2} + 0.2; zoci.klid = 0; 1`);
  await p.wait(100);
  await drz(['w'], true);
  await over(await az(`!!se.G.floor && !se.G.lock && ${OCI}`, 8000), 'dveřmi domu se projde klávesou dopředu');
  await drz(['w'], false);
  await zavriOkna();
  const U = await p.eval(
    `(() => { const F = se.G.floor, q = F.up; if (!q) return null; se.G.me.at(...q.at); const t = q.tiles.at(-1); return [t[0] - q.at[0], t[1] - q.at[1], F.f]; })()`
  );
  if (U) {
    await p.wait(200);
    await p.eval(`zoci.yaw = ${Math.atan2(U[0], U[1])} - 0.15; zoci.klid = 0; 1`);
    await p.wait(100);
    await drz(['w'], true);
    await over(await az(`se.G.floor?.f === ${U[2] + 1} && !se.G.lock && ${OCI}`, 8000), 'na schody se vejde klávesou dopředu');
    await drz(['w'], false);
    await zavriOkna();
    const d = await p.eval(
      `(() => { const L = se.G.lvl, s = Math.sin(zoci.yaw), c = Math.cos(zoci.yaw), { o } = se.G.e.paprsekOka(0, 0); let t = 0; while (t < 6 && L.volnyPohled(o.x, o.z, o.x + s * (t + 0.25), o.z + c * (t + 0.25), 0, 0)) t += 0.25; return t; })()`
    );
    await over(d >= 1.2, 'po schodech hráč nekouká do zdi: volno ' + d + ' m');
  }
  await zavriOkna();
  await p.eval(`zoci.yaw = 0; 1`);
  await drz(['ArrowRight'], true);
  await p.wait(400);
  await drz(['ArrowRight'], false);
  await over((await p.eval('zoci.yaw')) < -0.5, 'šipka do strany otočí hlavu');
}

// ——— boj, stavění, fotka, vypnutí ———
if (ma('navraty')) {
  await naOci();
  await p.eval(`se.G.exit(); 1`);
  await az('!se.G.floor && !se.G.lock && ' + OCI, 9000);
  await p.eval(`{ for (const u of se.G.units) u.dispose(); se.G.units = []; } 1`);
  // povýšení se hlásí samo, kdy chce: každý další krok začíná bez oken
  const klid = async () => {
    for (let i = 0, v = 0; i < 40 && v < 4; i++) {
      v = (await p.eval(`!se.G.lock && !se.ui.cur && ['volno', 'boj'].includes(se.G.mode)`)) ? v + 1 : 0;
      if (!v) await p.eval(`se.ui.cur && se.ui.close(true); 1`);
      await p.wait(150);
    }
  };
  await klid();
  await p.eval(`se.ui.cmd('stavba'); 1`);
  await over((await az(`se.ui.st.on && ${SIKMO}`)) && !(await p.eval(DRZI)), 'při stavění je kamera nahoře');
  await p.key('b');
  await over((await az(`!se.ui.st.on && ${OCI}`)) && (await az(DRZI)), 'po stavění zase z očí');
  await klid();
  await p.key('u');
  await over(await az(`!!document.querySelector('.ftr') && !zoci.on && se.G.me.a.root.visible`), 'fotka má vlastní kameru a hráč na ní je');
  await p.key('Escape');
  await over(await az(`!document.querySelector('.ftr') && ${OCI}`), 'po focení zase z očí');
  await klid();

  // ——— vypnutí vrátí světu všechno ———
  await p.key('q');
  await az(SIKMO);
  await over(await p.eval(`se.G.ring.visible && !document.querySelector('#ui.zoci')`), 'po vypnutí je vidět kruh pod postavou a okno je jako dřív');
  await p.wait(300);
  await over(await p.eval(`se.G.me.a.root.visible`), 'po vypnutí je vidět postava');

  await naOci();
  await p.eval(
    `{ const G = se.G, q = [[2,0],[0,2],[-2,0],[0,-2],[3,0],[0,3]].map(a => [G.me.x + a[0], G.me.z + a[1]]).find(q => G.lvl.free(...q)), u = G.foe('krysa', 'zkr:0', q, G.units, G.lvl.y, 'bloudi'); u.vis = true; u.angry = true; G.fight(true, u); } 1`
  );
  await p.wait(300);
  if (await az(`se.G.mode === 'boj'`, 6000)) {
    await over((await az(SIKMO)) && !(await p.eval(DRZI)), 'v boji se kamera zvedne a myš je volná');
    await p.key('e');
    await p.wait(700);
    await over(
      (await p.eval('volbyHry.shora')) === 2 && (await p.eval('se.G.e.shora')) === 1,
      'E v boji jen skloní kameru, pohled z očí se nezapomene'
    );
    await p.eval(`se.G.F.end('zkouška'); 1`);
    await p.wait(600);
    await p.eval(`se.ui.cur && se.ui.close(true); 1`);
    await over(await az(OCI, 8000), 'po boji se zase dívá vlastníma očima');
  } else await over(false, 'boj začal');

  // ——— po načtení je pohled vždycky šikmo ———
  await p.eval(
    `{ const v = JSON.parse(localStorage.getItem('se.volby') || '{}'); localStorage.setItem('se.volby', JSON.stringify({ ...v, shora: 2, naklon: 1 })); window.stare = 1; } 1`
  );
  await p.cmd('Page.reload');
  await p.wait(800);
  await p.until('!window.stare && !!(window.se && se.G && se.G.me && !se.G.lock)', 40000);
  await p.wait(600);
  await over((await p.eval('!volbyHry.shora && !volbyHry.naklon')) && (await az(SIKMO)), 'po načtení je pohled šikmo, ať byl předtím jakýkoliv');
}
const ch = p.logs.filter(l => /error|uncaught|GL_INVALID/i.test(String(l)));
await over(!ch.length, 'bez chyb v konzoli ' + ch.slice(0, 3).join(' | ').slice(0, 400));
await p.close();

// ——— prst na displeji: tažením hlava, klepnutím krok ———
if (ma('dotyk')) {
  const t = await open('file://' + path.resolve(F) + '?auto=hornik&seed=777&q=0', {
      w: 844,
      h: 390,
      dpr: 2,
      touch: true,
      limit: 60000,
      jenTohle: true
    }),
    prst = (type, x, y) => t.cmd('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }),
    rekni = (ok, co) => {
      console.log((ok ? '✓ ' : '✗ ') + co);
      if (!ok) zle.push(co);
    };
  await t.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
  await t.eval(
    `window.bezOken = 1; se.ui.cur && se.ui.close(true); se.S.goals.uvod = 1; se.G.rizika = () => {}; se.G.exit(); se.ui.prepniShora(true); 1`
  );
  await t.until(OCI, 8000);
  await t.wait(500);
  rekni(await t.eval(TLACITKA), 'na displeji na šířku jsou obě tlačítka pohledu celá');
  await t.cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await t.wait(600);
  rekni(await t.eval(TLACITKA), 'na výšku taky');
  await t.cmd('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
  await t.wait(600);
  const tahni = async (x, y) => {
    const y0 = await t.eval('zoci.yaw');
    await prst('touchStart', x, y);
    for (let i = 1; i <= 10; i++) (await prst('touchMove', x + i * 12, y), await t.wait(16));
    await prst('touchEnd');
    await t.wait(300);
    return (await t.eval('zoci.yaw')) - y0;
  };
  // volné místo a značka: natočí se, až na nějakou uprostřed displeje narazí
  const NA = mk =>
    `(() => { for (let y = 90; y < 300; y += 10) for (let x = 220; x < 560; x += 10) { const e = document.elementFromPoint(x, y); if (${mk ? "e?.closest('.mk')" : "e?.tagName === 'CANVAS'"}) return [x, y]; } return null; })()`;
  for (const mk of [false, true]) {
    let m = null;
    for (let i = 0; i < 16 && !(m = await t.eval(NA(mk))); i++) (await t.eval('zoci.yaw += 0.4; 1'), await t.wait(300));
    const d = m ? await tahni(...m) : 0;
    rekni(d < -0.3 && d > -1 && !(await t.eval('se.ui.cur')), `tažení ${mk ? 'po značce' : 'po displeji'} otočí hlavu (${d.toFixed(2)})`);
  }
  // klepnutí na zem tam dojde, i když prohlížeč zrovna odmítne ukazatel držet (dělá to, než se myš chytí nebo pustí)
  await t.eval(`document.querySelector('canvas').setPointerCapture = () => { throw new DOMException('', 'InvalidStateError'); }; 1`);
  await t.eval(
    `zoci.pit = -0.5; { const L = se.G.lvl, me = se.G.me; let b = [0, 0]; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; let d = 0; while (d < 8 && L.free(Math.floor(me.px + Math.sin(a) * (d + 1)), Math.floor(me.pz + Math.cos(a) * (d + 1)))) d++; if (d > b[0]) b = [d, a]; } zoci.yaw = b[1]; } 1`
  );
  await t.wait(500);
  const [x0, z0] = await t.eval('[se.G.me.x, se.G.me.z]');
  await t.tap(422, 215);
  await t.wait(1800);
  const [x1, z1] = await t.eval('[se.G.me.x, se.G.me.z]');
  rekni(Math.hypot(x1 - x0, z1 - z0) >= 1, `klepnutím se jde (${Math.hypot(x1 - x0, z1 - z0).toFixed(1)} m)`);
  const chyb = t.logs.filter(l => /error|uncaught|GL_INVALID/i.test(String(l)));
  rekni(!chyb.length, 'dotyk bez chyb v konzoli ' + chyb.slice(0, 2).join(' | ').slice(0, 300));
  await t.close();
}
console.log(zle.length ? `pohled z očí: vad ${zle.length}` : 'pohled z očí v pořádku');
process.exit(zle.length ? 1 : 0);

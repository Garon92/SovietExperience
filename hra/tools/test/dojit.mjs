// Co stojí na tlačítkách Dojít a Běžet, to cesta opravdu vezme, i s plným batohem; zápisník má na každém okně vidět hledání i věci,
// při míření granátem je vidět popisek i ulice a z mapy i z prázdného bytu se dá přestěhovat domov.
//   node tools/build.mjs --robot && node tools/test/dojit.mjs [složka na obrázky]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  kam = process.argv[2],
  p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&q=0`, {
    w: 1440,
    h: 900,
    dpr: 1,
    limit: 240000,
    jenTohle: true
  });
let vad = 0;
const over = (ok, t) => (ok ? console.log('ok', t) : (vad++, console.log('VADA', t))),
  J = js => p.eval(`(() => { ${js} })()`),
  foto = async n => kam && (await p.shot(path.join(kam, n + '.png')));
try {
  await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 60000);
  await J(
    'se.S.goals.uvod = 1; window.bezOken = 1; se.G.rizika = () => {}; se.ui.situace = async () => {}; se.G.alarm = se.G.fight = () => {}; window.hl = []; { const t = se.ui.toast.bind(se.ui); se.ui.toast = (m, ...a) => (hl.push(m), t(m, ...a)); } bohaty(0.5); delete se.S.uvod; se.S.t = 1440 * 40 + 720; se.ui.close();'
  );
  await p.wait(500);
  await J('if (se.G.floor) se.G.exit();');
  await p.until('!se.G.floor && !se.G.lock', 15000);

  // rozdat si povýšení teď, ať okno s ním nepřeruší cestu
  await J('se.S.b = 0; se.S.body = 0;');
  for (let i = 0; i < 4; i++) {
    await p.wait(900);
    await J('se.ui.close();');
  }

  // ——— chůze: slib a skutečnost ———
  const PRIPADY = [
    ['nalehko krokem', 0, 90, 0],
    ['přetížený krokem', 1.5, 90, 0],
    ['nalehko během', 0, 90, 1],
    ['s posledními silami', 1.3, 4, 0]
  ];
  for (const [cs, tiha, nrg, beh] of PRIPADY) {
    const q = JSON.parse(
      await J(`
        const G = se.G, S = se.S;
        S.inv = ${tiha} ? [se.T.kusy('ocel', 1)] : [];
        while (${tiha} && S.inv[0].n * (se.T.ITEMS.ocel.kg || 1) < G.ui.maxKg?.() * ${tiha} && S.inv[0].n < 900) S.inv[0].n++;
        if (${tiha} && S.inv[0].n < 2) S.inv[0].n = Math.round(70 * ${tiha} / (se.T.ITEMS.ocel.kg || 1));
        S.nrg = ${nrg}; S.hp = 100; S.warm = 100; S.food = 90; S.water = 90;
        const L = e => G.city.lvl.path([G.me.x, G.me.z], e.out, { near: false })?.length || 0,
          e = G.city.entries.filter(e => e.b !== G.c.base.b && L(e) > 22 && L(e) < 90).sort((a, b) => L(a) - L(b))[1];
        if (!e) return '{}';
        G.c.houses[e.b + '/' + e.sec] = { rules: [], known: true, ...G.c.houses[e.b + '/' + e.sec], klid: 90, mine: true };
        se.ui.close(); se.ui.base('domy');
        const b = document.querySelector('#wn [data-karta="' + e.b + '/' + e.sec + '"] [data-tam="${beh}"]');
        if (b) b.id = 'zktam';
        return JSON.stringify({ n: L(e), tip: b?.dataset.tip || '', ne: b?.disabled });
      `)
    );
    const slib = +(/síly=−([\d,]+)/.exec(q.tip || '') || [])[1]?.replace(',', '.'),
      dojdou = /Síly ti dojdou/.test(q.tip || '');
    over(slib > 0 && !q.ne, `${cs}: karta říká, kolik to vezme: ${slib} (${q.n} polí)`);
    if (!(slib > 0)) continue;
    await foto('tam-' + PRIPADY.findIndex(x => x[0] === cs));
    const pred = await p.eval('se.S.nrg');
    await J(`document.querySelector('#zktam').click();`);
    await p.until('se.G.me.path.length > 3', 5000).catch(() => {});
    const jde = await J('return [se.G.me.path.length, se.G.mode, !!se.G.lock, se.ui.cur, !!se.G.floor].join()');
    over(+jde.split(',')[0] > 3, `${cs}: po kliknutí se opravdu jde (${jde})`);
    await p.until('!!se.G.floor || !se.G.me.path.length', 60000).catch(() => {});
    const po = await p.eval('se.S.nrg'),
      ub = pred - po;
    const proc = await J(
      `const G = se.G, d = G.hrozi(); return [G.mode, se.ui.cur || '', G.lock ? 'zámek' : '', d ? 'hrozí ' + d.name : '', G.me.x + ',' + G.me.z, hl.slice(-3).join(' / ')].join(' · ');`
    );
    over(Math.abs(ub - slib) < Math.max(0.35, slib * 0.2), `${cs}: slíbeno −${slib}, ubylo ${ub.toFixed(2)}${dojdou ? ' a síly měly dojít' : ''}`);
    over(dojdou === po < 0.05, `${cs}: ${dojdou ? 'síly měly dojít' : 'síly měly stačit'}, zbylo ${po.toFixed(2)}`);
    await p.until('!!se.G.floor', 5000).catch(() => {});
    over(await p.eval('!!se.G.floor'), `${cs}: došel až do domu (${proc})`);
    await p.wait(300);
    await J('se.ui.close(); if (se.G.floor) se.G.exit();');
    await p.until('!se.G.floor && !se.G.lock', 15000).catch(() => {});
    await p.wait(200);
  }

  // ——— zápisník: hledání je na obrazovce a pod ním aspoň řada věcí ———
  for (const [w, h] of [
    [1440, 900],
    [1024, 600],
    [844, 390],
    [740, 360],
    [390, 844]
  ]) {
    await p.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    for (const t of ['veci', 'lide']) {
      await J(`se.ui.close(); se.ui.zapisnik('${t}');`);
      await p.wait(250);
      await J(`document.querySelector('.zapi [data-t=${t}]').click();`);
      await p.wait(150);
      const r = JSON.parse(
        await J(`const k = s => { const q = document.querySelector(s)?.getBoundingClientRect(); return q && [q.x, q.y, q.right, q.bottom]; };
          return JSON.stringify({ i: k('.zapi input'), v: k('${t === 'veci' ? '.zapi .vm' : '.zapi .st.pp'}') });`)
      );
      over(
        r.i && r.i[0] >= 0 && r.i[2] <= w && r.i[2] - r.i[0] >= 78,
        `zápisník ${t} ${w}×${h}: hledání je celé na obrazovce (${r.i?.map(Math.round)})`
      );
      over(
        r.v && Math.min(r.v[3], h) - r.v[1] >= 82,
        `zápisník ${t} ${w}×${h}: ze seznamu je vidět ${Math.round(Math.min(r.v?.[3], h) - r.v?.[1])} bodů`
      );
    }
    await foto('zapisnik-' + w);
  }
  await p.cmd('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await J('se.ui.close();');

  // ——— mapa: o městě, kde hráč nebyl, se to dozví předem; kde byl, tam se dá přestěhovat ———
  await J("se.S.cities.inta ||= se.T.nove('inta'); se.ui.map('zeme', 'tynda');");
  await p.wait(900);
  const t1 = await J(
    "return [...document.querySelectorAll('.mtm.ne')].map(e => e.textContent).join() + '|' + document.querySelectorAll('.omst span').length;"
  );
  over(/až se tam podíváš/.test(t1) && +t1.split('|')[1] >= 3, `karta neznámého města: ${t1}`);
  await J("se.ui.close(); se.ui.map('zeme', 'inta');");
  await p.wait(900);
  await J("document.querySelector('[data-nov]')?.click();");
  await p.wait(500);
  over((await p.eval('se.ui.cur')) === 'novydomov', 'z karty města se dá přejít na nový domov');
  await foto('novydomov');
  await J('se.ui.close();');

  // ——— granát: popisek nad lištou, na malém okně jde hod zrušit ———
  await J(`const G = se.G; delete G.fight; delete G.alarm; const q = [[3,0],[0,3],[-3,0],[0,-3],[4,1],[1,4]].map(a => [G.me.x + a[0], G.me.z + a[1]]).find(q => G.lvl.free(...q));
    const u = G.foe('lupic', 'zkr:0', q, G.units, G.lvl.y, 'bloudi'); u.vis = true; u.angry = true; u.hp = u.max = 400; G.look2(); G.fight(true, u);`);
  await p.until('se.G.F && se.G.F.my && !se.G.F.busy', 20000);
  for (const [w, h] of [
    [1440, 900],
    [1024, 600],
    [844, 390],
    [740, 360],
    [390, 844]
  ]) {
    await p.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await J(
      `const S = se.S; if (!S.inv.some(q => q.i === 'granat')) S.inv.push(se.T.kusy('granat', 3)); se.G.F.hazi = null; se.G.F.item(S.inv.find(q => q.i === 'granat')); se.ui.combat(true);`
    );
    await p.wait(500);
    const r = JSON.parse(
      await J(`const z = document.querySelector('.haz').getBoundingClientRect(), t = document.elementFromPoint(z.x + z.width / 2, z.y + z.height / 2),
        k = document.querySelector('.zrh')?.getBoundingClientRect(), L = [...document.querySelectorAll('.cbb>.cbx')].map(e => e.getBoundingClientRect()).filter(q => q.height);
        return JSON.stringify({ vrch: t?.className, x: z.x, r: z.right, dole: z.bottom, lista: Math.min(...L.map(q => q.y)), vys: Math.max(...L.map(q => q.bottom)) - Math.min(...L.map(q => q.y)), zrus: k?.width || 0 });`)
    );
    over(r.vrch === 'haz' && r.x >= 0 && r.r <= w && r.dole <= r.lista + 1, `granát ${w}×${h}: popisek je celý vidět nad lištou`);
    over(w > 900 && h > 560 ? true : r.zrus > 40 && r.vys < 110, `granát ${w}×${h}: lišta zabírá ${Math.round(r.vys)} bodů a hod jde zrušit`);
    await foto('granat-' + w);
    if (r.zrus > 40) {
      await J("document.querySelector('.zrh').click();");
      over(!(await p.eval('!!se.G.F.hazi')), `granát ${w}×${h}: zrušit ho opravdu zruší`);
    }
  }
} catch (e) {
  over(false, 'zkouška spadla: ' + String(e).slice(0, 300));
}
const chyby = p.logs.filter(l => /error|Uncaught/i.test(String(l)));
over(!chyby.length, 'bez chyb v konzoli ' + chyby.slice(0, 2).join(' ').slice(0, 200));
console.log(vad ? `${vad} vad` : 'dojít, zápisník, granát a stěhování v pořádku');
await p.close();
process.exit(vad ? 1 : 0);

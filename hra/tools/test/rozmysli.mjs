// Před rozhodnutím je vidět pravda a druhý klik na stejném místě udělá, co má: propuštění z party, spánek s krvácením, náboje ve staré zbrani,
// hrnec vedle svěřeného nákladu, časy v dílně a hromadná oprava.
//   node tools/build.mjs --robot && node tools/test/rozmysli.mjs [složka na obrázky]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  kam = process.argv[2],
  p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&q=0`, {
    w: 1280,
    h: 720,
    dpr: 1,
    limit: 170000,
    jenTohle: true
  });
let vad = 0;
const over = (ok, t) => (ok ? console.log('ok', t) : (vad++, console.log('VADA', t))),
  J = js => p.eval(`(() => { ${js} })()`),
  cur = () => p.eval('se.ui.cur'),
  foto = async n => kam && (await p.shot(path.join(kam, n + '.png'))),
  /** Střed prvku na obrazovce, když je opravdu vidět a nic ho nezakrývá. */
  kde = s =>
    J(
      `const b = document.querySelector(${JSON.stringify(s)}); if (!b) return null; const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y); return t && b.contains(t) ? [x, y] : null;`
    ),
  text = s => J(`return document.querySelector(${JSON.stringify(s)})?.textContent || '';`),
  klik = async s => {
    const q = await kde(s);
    if (q) await p.click(...q);
    await p.wait(150);
    return q;
  };
try {
  await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 60000);
  await p.eval('se.S.goals.uvod = 1; window.bezOken = 1; se.G.rizika = () => {}; se.S.t = 1440 * 3 + 720; 1');
  await p.wait(300);

  // ——— propuštění: karta se pod myší nesmí posunout, druhý klik na stejném místě potvrdí ———
  for (const [w, h] of [
    [1280, 560],
    [1280, 720],
    [1440, 900],
    [1920, 1080]
  ]) {
    await p.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    const id = await J(
      `se.ui.close(); const G = se.G; G.c.crew = []; se.S.parta = []; for (let i = 0; i < 6; i++) { const q = G.novyCrew(se.T.novyClovek('vorkuta/p' + i, se.T.rngT(40 + i), 'sever')); G.c.crew.push(q); } se.ui.base('parta', G.c.crew[2].id); return G.c.crew[2].id;`
    );
    await p.wait(250);
    await J(`const b = document.querySelector('#wn [data-c="pryc"]'); b?.scrollIntoView({ block: 'center' }); return 1;`);
    await p.wait(100);
    const q = await klik('#wn [data-c="pryc"]');
    over(!!q, `${w}×${h}: tlačítko Poslat pryč je vidět`);
    if (!q) continue;
    over(/Opravdu/.test(await text('#wn [data-c="pryc"]')), `${w}×${h}: ptá se, jestli opravdu`);
    const q2 = await kde('#wn [data-c="pryc"]');
    over(!!q2 && Math.hypot(q2[0] - q[0], q2[1] - q[1]) < 24, `${w}×${h}: potvrzení zůstalo pod myší (${q2})`);
    if (w === 1280) await foto('propusteni');
    await p.click(...q);
    await p.wait(200);
    over(await J(`return !se.G.c.crew.some(q => q.id === ${JSON.stringify(id)});`), `${w}×${h}: druhý klik na stejném místě propustil`);
    over(
      await J(`return !(se.S.sliby || []).length && !Object.values(se.G.c.houses || {}).some(h => h.slib);`),
      `${w}×${h}: nic jiného se neslíbilo`
    );
  }
  await p.cmd('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

  // ——— spánek s krvácením: okno to řekne, nabídne obvaz a napoprvé tím neprojde ———
  await J(
    `se.ui.close(); const S = se.S; S.t = 1440 * 3 + 22 * 60; S.inv = [se.T.kusy('obvaz', 1)]; S.hp = 30; S.food = S.water = S.warm = 90; S.nrg = 20; S.uc = [{ id: 'krvaci', do: S.t + 600 }]; se.ui.cmd ? 0 : 0; window.spalo = 0; se.G.sleep = () => void window.spalo++; return 1;`
  );
  const casOkno = () => J(`se.ui.close(); se.ui.cas ? se.ui.cas() : se.ui.rest(); return se.ui.cur;`);
  over((await casOkno()) === 'rest', 'okno Čas se otevřelo');
  await p.wait(200);
  over(/Krvácení: tohle nepřežiješ/.test(await text('#wn .casd')), 'řekne, že spánek nepřežije: ' + (await text('#wn .casd p')));
  over(!!(await kde('#wn [data-jdi="lek"]')), 'nabídne ošetření');
  await foto('spanek');
  await klik('#wn [data-jdi="spat"]');
  over((await p.eval('window.spalo')) === 0 && (await cur()) === 'rest', 'první klik neuspí');
  over(/Opravdu/.test(await text('#wn [data-jdi="spat"]')), 'ptá se, jestli opravdu');
  await klik('#wn [data-jdi="lek"]');
  over(await p.eval('!se.S.uc.some(u => u.id === "krvaci")'), 'obvaz krvácení zastavil');
  over((await cur()) === 'rest' && !/nepřežiješ/.test(await text('#wn .casd')), 'po ošetření už nehrozí: ' + (await text('#wn .casd p')));
  await foto('spanek-po');
  await klik('#wn [data-jdi="spat"]');
  over((await p.eval('window.spalo')) === 1, 'zdravý usne jedním klikem');

  // ——— čekání se zářením v těle: taky zabíjí, i když nic nebolí; řekne se to předem, nabídne lék a ptá se dvakrát ———
  await J(
    `se.ui.close(); const S = se.S; S.t = 1440 * 3 + 12 * 60; S.inv = [se.T.kusy('jod', 1)]; S.store = []; S.uc = []; S.hp = 15; S.rad = 80; S.food = S.water = S.warm = 90; S.nrg = 60; window.cekalo = 0; window.pockej0 ||= se.G.pockej; se.G.pockej = h => (window.cekalo++, [h, '']); return 1;`
  );
  await casOkno();
  await p.wait(200);
  over(/Záření v těle: .*nepřežiješ/.test(await text('#wn .casd')), 'řekne, že se zářením nepřežije: ' + (await text('#wn .casd p')));
  over(await J(`return document.querySelector('#wn [data-jdi="cekat"]').classList.contains('r');`), 'Počkat je červené');
  over(/Ošetřit/.test(await text('#wn [data-jdi="lek"]')), 'nabídne jód');
  await foto('cekani-zareni');
  await klik('#wn [data-jdi="cekat"]');
  over((await p.eval('window.cekalo')) === 0 && (await cur()) === 'rest', 'první klik nezačne čekat');
  over(/Opravdu/.test(await text('#wn [data-jdi="cekat"]')), 'ptá se, jestli opravdu čekat');
  await klik('#wn [data-jdi="lek"]');
  over(await p.eval('se.S.rad <= 70'), 'jód záření srazil');
  over(!/nepřežiješ/.test(await text('#wn .casd')), 'po jódu už nehrozí: ' + (await text('#wn .casd p')));
  // žízeň čekání zastaví dřív, než rána stihne zabít: nehrozí nic a okno řekne, kdy to skončí
  await J(`se.ui.close(); const S = se.S; S.rad = 0; S.hp = 12; S.water = 15; S.uc = [{ id: 'krvaci', do: S.t + 9e5 }]; S.inv = []; return 1;`);
  await casOkno();
  await p.wait(200);
  over(!(await J(`return document.querySelector('#wn [data-jdi="cekat"]').classList.contains('r');`)), 'krátké čekání do žízně není červené');
  await foto('cekani-zizen');
  await J(`se.ui.close(); const S = se.S; S.uc = []; S.hp = 80; return 1;`);
  await casOkno();
  await p.wait(200);
  over(/Čekat vydržíš .*žízeň/.test(await text('#wn .casd p')), 'řekne, že čekání skončí žízní: ' + (await text('#wn .casd p')));
  await foto('cekani-konec');
  await J(`se.ui.close(); se.G.pockej = window.pockej0; se.S.water = 90; return 1;`);

  // ——— večerní láhev: kolikrát se okno otevře, na tom nezáleží ———
  await J(
    `se.ui.close(); const S = se.S; S.str = [...S.str, 'pije']; S.t = 1440 * 4 + 18 * 60 + 30; S.dnes = {}; S.uc = []; S.hp = 80; S.inv = [se.T.kusy('vodka', 2)]; return 1;`
  );
  const prvni = (await casOkno(), await text('#wn .casu'));
  await casOkno();
  over((await text('#wn .casu')) === prvni, 'podruhé okno ukazuje totéž');
  over(await p.eval('!se.S.dnes.pil'), 'nezapsalo se, že dnes pil');
  await J(`se.ui.close(); se.S.str = se.S.str.filter(x => x !== 'pije'); return 1;`);

  // ——— stará zbraň s náboji ———
  await J(
    `const S = se.S; S.t = 1440 * 5 + 720; S.eq.zbran = undefined; delete S.eq.zbran; const I = Object.values(se.T.ITEMS).find(d => d.mag >= 7 && d.ammo); window.zb = I.id; S.inv = [{ i: I.id, n: 1, z: 7 }]; se.ui.bag(); return 1;`
  );
  await p.wait(250);
  await klik('#wn .btl .it[data-k]');
  over(/Vyjmout 7 nábojů/.test(await text('#wn [data-x="vyj"]')), 'batoh nabídne vyjmout náboje: ' + (await text('#wn .vyd')).slice(0, 120));
  await foto('naboje');
  await klik('#wn [data-x="vyj"]');
  over(
    await J(
      `const S = se.S, d = se.T.ITEMS[window.zb]; return S.inv.some(s => s.i === d.ammo && s.n === 7) && S.inv.find(s => s.i === d.id).z === 0;`
    ),
    'náboje jsou v batohu a zbraň je prázdná'
  );
  over(!(await kde('#wn [data-x="vyj"]')), 'z prázdné už není co vyjmout');
  // a zase zpátky: nabít jde i mimo boj
  over(/Nabít 7 nábojů/.test(await text('#wn [data-x="nab"]')), 'batoh nabídne nabít: ' + (await text('#wn .ac')));
  await foto('nabit');
  await klik('#wn [data-x="nab"]');
  over(
    await J(`const S = se.S, d = se.T.ITEMS[window.zb]; return !S.inv.some(s => s.i === d.ammo) && S.inv.find(s => s.i === d.id).z === 7;`),
    'náboje jsou zase ve zbrani'
  );
  over(!(await kde('#wn [data-x="nab"]')), 'bez nábojů v batohu už není čím nabít');

  // ——— hromadná oprava a časy v dílně ———
  await J(
    `se.ui.close(); const S = se.S, L = Object.values(se.T.ITEMS).filter(d => d.slot === 'telo' || d.slot === 'nohy').slice(0, 2); S.eq = { telo: undefined }; delete S.eq.telo; S.inv = L.map(d => ({ i: d.id, n: 1, o: 60 })); S.store = []; for (const i of ['latka', 'kuze', 'nit', 'ocel', 'sroty', 'hrebiky', 'drevo', 'plast']) if (se.T.ITEMS[i]) S.inv.push(se.T.kusy(i, 40)); se.ui.dilna('vybava', S.inv[0]); return 1;`
  );
  await p.wait(300);
  const tipy = await J(
    `return JSON.stringify([...document.querySelectorAll('#wn [data-a="oprav"],#wn [data-a="zdok"],#wn [data-hrom="oprav"]')].map(b => [b.dataset.a || b.dataset.hrom, b.dataset.tip || '']));`
  );
  for (const [a, t] of JSON.parse(tipy)) over(/trvá=\d/.test(t) && /do \d/.test(t), `${a}: popisek říká, jak dlouho a do kolika`);
  over(JSON.parse(tipy).length >= 2, 'tlačítka dílny: ' + JSON.parse(tipy).map(x => x[0]));
  await foto('dilna');

  // ——— hrnec: svěřená ryba je vidět, ale do hrnce nejde ———
  await J(
    `se.ui.close(); const S = se.S; S.store = []; S.inv = [se.T.kusy('ryba', 10), se.T.kusy('varic', 1), se.T.kusy('voda', 5)]; S.zak = [{ id: 'aryba', typ: 'odvoz', i: 'ryba', n: 10, z: S.city, kam: 'inta', cena: 900, pok: 900, do: 99, den: 1, kdo: 'Z', u: [['batoh', 10]] }]; se.ui.hrnec(); return 1;`
  );
  await p.wait(300);
  if (await J(`return !!document.querySelector('#wn .su [data-i="ryba"]');`)) {
    over(/svěřené/.test(await text('#wn .su [data-i="ryba"]')), 'ryba je označená jako svěřená');
    await foto('hrnec');
    await klik('#wn .su [data-i="ryba"]');
    over(!(await J(`return !!document.querySelector('#wn [data-o="0"].ma');`)), 'do hrnce se nevloží');
  } else over(false, 'hrnec se neotevřel: ' + (await cur()));
} catch (e) {
  vad++;
  console.log('VADA', e.message);
}
const chyby = p.logs.filter(l => /error|uncaught/i.test(l) && !/favicon|AudioContext/.test(l));
over(!chyby.length, 'konzole: ' + chyby.slice(0, 3).join(' | '));
await p.close();
console.log(vad ? `${vad} vad` : 'rozmyšlení v pořádku');
process.exit(vad ? 1 : 0);

// Vozidla z očí: kdo k nim stojí čelem, ten je otevře, ať míří na kteroukoliv část korby. Vlastní plech značku nezakrývá, cizí zeď ano.
// A kolem letadla se projde všude, kde z něj nic nestojí na zemi.
//   node tools/build.mjs --robot && node tools/test/vozyzoci.mjs [složka na snímky]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  kam = process.argv[2];
let spatne = 0;
const over = (ok, co) => {
  if (!ok) spatne++;
  if (!ok || process.env.VSE) console.log((ok ? '✓ ' : '✗ ') + co);
};
const p = await open(`file://${process.env.ROBOT || K + '/.tmp/robot.html'}?auto=hornik&seed=777&kraj=sever&q=${kam ? 2 : 0}`, {
  w: 1280,
  h: 800,
  dpr: 1,
  limit: 170000,
  jenTohle: true
});
const cti = async js => JSON.parse(await p.eval(`JSON.stringify(${js})`));
await p.until('!!(window.robot && window.se && se.G && se.G.me && se.S?.cities && !se.G.lock)', 60000);
await p.eval(`window.bezOken = 1; se.ui.cur && se.ui.close(true); se.S.goals.uvod = 1; se.G.rizika = () => {}; se.S.t = 12 * 60;
  window.G = se.G; window.U = se.ui; G.naUlici(G.city.entries[0].out, 0); 1`);
await p.key('q');
await p.until('zoci.on && !zoci.vicka', 9000);
await p.eval(`window.L = G.lvl;
  window.postav = t => { G.me.at(...G.city.entries[0].out); se.S.auta = []; G.vozySem(); window.ID = 'ak002b'; se.S.auta = [{ id: ID, t, st: 100, kde: se.S.city, up: [], nak: [] }]; G.vozySem(); window.V = G.vozy.L.get(ID); return V ? [V.x, V.z, V.cs.length, V.pl.length] : null; };
  // volná místa těsně u vozidla: odtud ho hráč má otevřít
  window.mista = () => { const d = new Map(); for (const i of V.pl) for (const e of [i - 1, i + 1, i - L.w, i + L.w]) { const x = e % L.w, z = Math.floor(e / L.w); if (L.free(x, z)) d.set(e, [x, z]); } return [...d.values()]; };
  window.divej = (x, z, y) => { const M = G.me, dx = x - M.px, dz = z - M.pz; zoci.yaw = Math.atan2(dx, dz); zoci.pit = Math.atan2(y - 1.64, Math.hypot(dx, dz)); zoci.klid = 0; };
  // na nejbližší kus vozidla, doprostřed jeho výšky
  window.naKus = () => { const M = G.me, D = q => Math.hypot((q[0] + q[2]) / 2 - M.px, (q[1] + q[3]) / 2 - M.pz), q = [...V.telo].sort((a, b) => D(a) - D(b))[0]; divej((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, (q[4] + q[5]) / 2); };
  window.stoj = (x, z) => { if (U.cur) U.close(true); G.me.at(x, z); G.me.path = []; G.look2(); }; 1`);
const snimky = new Set(['zil', 'an2', 'vlak']);
for (const t of [
  'kolo',
  'sane',
  'sobi',
  'ural',
  'ziguli',
  'uaz',
  'zil',
  'kamaz',
  'drezina',
  'motorova',
  'parni',
  'vlak',
  'obrneny',
  'kolos',
  'an2'
]) {
  const V = await cti(`postav('${t}')`);
  if (!V) {
    over(false, `${t} se nepostavil`);
    continue;
  }
  const M = await cti('mista()'),
    // čtyři strany a konce: od každého kousek
    N = [...new Set([0, 1, 2, 3, 4, 5].map(k => Math.floor(((M.length - 1) * k) / 5)))].map(i => M[i]);
  let vidi = 0,
    miri = 0;
  for (const [x, z] of N) {
    await p.eval(`stoj(${x}, ${z}); 1`);
    await p.wait(90);
    await p.eval(`naKus(); 1`);
    await p.wait(190);
    const s = await cti(`[U.marks.get('voz' + ID)?.vi, U.namireno?.zn?.k]`);
    vidi += +(s[0] === true);
    miri += +(s[1] === 'voz' + 'ak002b');
  }
  over(vidi === N.length, `${t}: značka je vidět z ${vidi} míst z ${N.length}`);
  over(miri >= N.length - 1, `${t}: na korbu jde kliknout z ${miri} míst z ${N.length}`);
  if (kam && snimky.has(t)) await p.shot(path.join(kam, `voz-${t}.jpg`));
}
// klik na korbu otevře auto, i když je značka jinde
{
  await p.eval(`postav('zil'); 1`);
  const M = await cti('mista()');
  await p.eval(`stoj(${M[0]}); 1`);
  await p.wait(120);
  await p.eval(`naKus(); 1`);
  await p.wait(250);
  await p.click(640, 400);
  await p.wait(900);
  const o = await cti(`[U.cur, document.querySelector('#wn')?.innerText?.slice(0, 40)]`);
  over(o[0] === 'gar', `klik na korbu ZiLu otevřel ${JSON.stringify(o)}`);
}
// kolem letadla: parkovací plocha zůstane jeho, ale chodí se všude, kde nic nestojí
{
  const [x, z, cele, pevne] = await cti(`postav('an2')`),
    k = await cti(
      `(() => { const v = V.cs.filter(i => !V.pl.includes(i)); return [v.length, v.every(i => !L.solid[i]), V.pl.every(i => L.solid[i]), v.every(i => L.vozy.has(i))]; })()`
    );
  over(pevne < cele * 0.55 && k[0] > 70 && k[1] && k[2] && k[3], `An-2: z ${cele} dlaždic překáží ${pevne}, ${JSON.stringify(k)}`);
  // chůze dopředu: zastaví se až o trup, ne metry před ním
  const od =
    await cti(`(() => { const T = V.cs.map(i => [i % L.w, Math.floor(i / L.w)]), x0 = Math.min(...T.map(q => q[0])), x1 = Math.max(...T.map(q => q[0])), z0 = Math.min(...T.map(q => q[1])), z1 = Math.max(...T.map(q => q[1]));
    return [[x0 - 1, Math.floor(V.z)], [x1 + 1, Math.floor(V.z)], [Math.floor(V.x), z0 - 1], [Math.floor(V.x), z1 + 1]].filter(q => L.free(...q)); })()`);
  let usel = 0;
  for (const [a, b] of od) {
    await p.eval(`if (!zoci.on) 0; stoj(${a}, ${b}); 1`);
    await p.wait(120);
    await p.eval(`divej(V.x, V.z, 1.2); 1`);
    const pred = await cti('[G.me.px, G.me.pz]');
    await p.cmd('Input.dispatchKeyEvent', { type: 'keyDown', code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 });
    await p.wait(1500);
    await p.cmd('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 });
    const po = await cti('[G.me.px, G.me.pz]');
    usel = Math.max(usel, Math.hypot(po[0] - pred[0], po[1] - pred[1]));
    if (kam) await p.shot(path.join(kam, `an2-${a}-${b}.jpg`));
  }
  over(od.length > 0 && usel > 2, `k trupu An-2 se dojde na ${usel.toFixed(1)} m od kraje parkoviště (z ${od.length} stran)`);
  // sama cesta vede pod křídlem, ne oklikou, a nikde neuvázne
  const c = await cti(
    `(() => { const v = V.cs.filter(i => !L.solid[i]).map(i => [i % L.w, Math.floor(i / L.w)]), o = G.city.entries[0].out; G.me.at(...o); return [v.length, v.filter(q => L.path(o, [q])?.length).length]; })()`
  );
  over(c[1] >= c[0] * 0.95, `pod letadlo vede cesta na ${c[1]} z ${c[0]} volných dlaždic`);
}
for (const l of p.logs.filter(l => /error|uncaught/i.test(l)).slice(0, 5)) over(false, 'konzole: ' + l.slice(0, 200));
await p.close();
console.log(spatne ? `${spatne} vad` : 'vozidla z očí v pořádku');
process.exit(spatne ? 1 : 0);

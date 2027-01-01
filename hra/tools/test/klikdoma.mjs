// Doma z očí: klik na vlastní nábytek nikdy nic nerozebere, i když je všechno vybrané. Lehne se, nebo se otevře sklad, a co se stane,
// to je vidět dřív: na značce, nebo na popisku u zaměřovače. A kolečko práce je z očí uprostřed obrazu, ne někde za zády.
//   node tools/build.mjs --robot && node tools/test/klikdoma.mjs [složka na snímky]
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
await p.eval(`window.bezOken = 1; se.ui.cur && se.ui.close(true); se.S.goals.uvod = 1; delete se.S.uvod; se.G.rizika = () => {}; se.S.t = 12 * 60;
  window.G = se.G; window.U = se.ui; const b = G.c.base; G.enterFloor(b.b, b.sec, b.floor); 1`);
await p.wait(800);
await p.key('q');
await p.until('zoci.on && !zoci.vicka', 9000);
// všechno doma je prohledané a prázdné: tak to bývalo nejhorší
await p.eval(`window.DOMA = G.lvl.boxes.filter(b => G.isStore(b)); for (const b of DOMA) G.c.boxes[b.id] = [];
  for (const r of G.floor.rooms) if (G.c.own.some(k => k.endsWith('/' + r.flat))) G.visRooms.add(r.id);
  window.divej = (x, z, y) => { const M = G.me, dx = x - M.px, dz = z - M.pz; zoci.yaw = Math.atan2(dx, dz); zoci.pit = Math.atan2(y - 1.64, Math.hypot(dx, dz)); zoci.klid = 0; };
  window.stoj = (x, z) => { if (U.cur) U.close(true); G.me.at(x, z); G.me.path = []; G.look2(); };
  window.mista = b => { const o = []; for (let x = b.x - 1; x <= b.x + b.w; x++) for (let z = b.z - 1; z <= b.z + b.d; z++)
    if (G.lvl.in(x, z) && G.lvl.free(x, z) && G.floor.room(x, z)?.id === b.room) o.push([x, z]); return o; };
  window.stav = () => { const c = U.namireno, k = c?.zn?.k || '', r = k && U.marks.get(k), P = document.querySelector('#zpop');
    const q = r && r.e.firstElementChild.getBoundingClientRect(), [mx, my] = q ? [q.left + q.width / 2, q.top + q.height / 2] : [0, 0]; return { k, na: Math.hypot(mx - 640, my - 400) < 26, b: c?.b?.id || '', l: c?.zn?.l || '', znacka: !!r && !r.e.classList.contains('pod'), popis: P.classList.contains('on') ? P.textContent : '' }; }; 1`);
const B = await cti(`DOMA.map(b => ({ id: b.id, k: b.kind, m: mista(b), c: [b.x + b.w / 2, b.z + b.d / 2], h: b.h || 0.8 }))`);
over(B.length > 4, `doma jen ${B.length} kusů nábytku`);
let zamereni = 0,
  sklad = 0,
  spat = 0;
for (const b of B) {
  for (const [x, z] of b.m.filter((_, i) => i % Math.ceil(b.m.length / 3) === 0)) {
    await p.eval(`stoj(${x}, ${z}); 1`);
    await p.wait(60);
    for (const y of [b.h * 0.9, b.h * 0.35]) {
      await p.eval(`divej(${b.c[0]}, ${b.c[1]}, ${y}); 1`);
      await p.wait(170);
      const s = await cti('stav()'),
        jak = `${b.k} z ${x},${z} ve výšce ${y.toFixed(1)}: `;
      zamereni++;
      if (s.k.startsWith('x')) over(s.znacka || s.popis, jak + 'klik by rozebíral a nikde to není napsané');
      if (s.k.startsWith('x'))
        over(
          ['sporak', 'lednice', 'pracka', 'siciak', 'televize'].includes(b.k) || (s.znacka && s.na) || s.k !== 'x' + b.id,
          jak + 'klik na vlastní nábytek ho rozebere'
        );
      if (s.k || s.b) over(s.znacka || s.popis, jak + `u zaměřovače nic není, a klik dělá ${s.l || 'sklad'}`);
      if (s.popis === 'Sklad' || s.l === 'Sklad') sklad++;
      if (s.l === 'Spát') spat++;
      if (kam && s.popis && !globalThis.foto) ((globalThis.foto = 1), await p.shot(kam + '/klikdoma-popis.png', { scale: 0.6 }));
    }
  }
}
over(zamereni > 20, `zamíření jen ${zamereni}`);
over(sklad > 5, `sklad nabídlo jen ${sklad} zamíření`);
over(spat > 0, 'postel nenabídla spaní ani jednou');
// klik na postel nic neodnese
const pred = await cti('G.c.puts[G.c.own[0]]?.length ?? 0'),
  postel = B.find(b => b.k === 'postel' && b.m.length);
if (postel) {
  await p.eval(`stoj(${postel.m[0]}); divej(${postel.c[0]}, ${postel.c[1]}, 0.4); 1`);
  await p.wait(250);
  await p.click(640, 400);
  await p.wait(2600);
  over(
    (await cti(`G.lvl.boxes.some(b => b.id === ${JSON.stringify(postel.id)})`)) && (await cti('G.c.puts[G.c.own[0]]?.length ?? 0')) === pred,
    'po kliku na postel něco zmizelo'
  );
  await p.eval('U.cur && U.close(true); 1');
}
// kolečko práce
await p.wait(300);
await p.eval(`window.rgs = []; U.busy(1500, 'Prohledávám').then(() => (window.hotovo = 1));
  (function f() { const r = document.querySelector('#rg').getBoundingClientRect(); if (r.width) rgs.push([r.left + r.width / 2, r.top + r.height / 2]); if (!window.hotovo) requestAnimationFrame(f); })(); 1`);
await p.wait(500);
if (kam) await p.shot(kam + '/klikdoma-prace.png', { scale: 0.6 });
await p.until('window.hotovo', 6000);
const R = await cti('rgs');
over(R.length > 5 && R.every(([x, y]) => Math.abs(x - 640) < 90 && Math.abs(y - 400) < 140), `kolečko práce z očí je v ${JSON.stringify(R[0])}`);
over(!p.logs.some(l => /error|CHYBA/i.test(l)), 'chyba v konzoli: ' + p.logs.filter(l => /error|CHYBA/i.test(l)).slice(0, 2));
await p.close();
console.log(spatne ? `${spatne} vad` : 'kliky doma v pořádku');
process.exit(spatne ? 1 : 0);

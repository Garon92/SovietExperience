// Staré fotky na pohlednicích: každá se vyfotí v čerstvě načtené hře a musí na ní být všechno, co je v záběru.
// Pouští se: node tools/build.mjs --robot && node tools/test/pohfotky.mjs [část/z kolika] [kam uložit obrázky]
import { open } from '../drive.mjs';
import path from 'node:path';
import fs from 'node:fs';
const K = path.join(import.meta.dirname, '../..'),
  [cast, celkem] = (process.argv[2] || '1/1').split('/').map(Number),
  KAM = process.argv[3],
  vady = [],
  p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&kraj=stred&q=1`, {
    w: 1280,
    h: 800,
    limit: 100000,
    jenTohle: true
  }),
  E = s => p.eval(s);
try {
  await p.until('!!(window.se && se.G && se.G.me && !se.G.lock && se.e.fade.value < 0.01)', 40000);
  // při každém focení se spočítá, co je ve scéně schované, protože se teprve chystá
  await E(`window.bezOken = 1; window.V = {}; (() => {
    const e = se.e, f = e.frame, vidno = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    e.frame = function (dt, cela) {
      const r = e.r.render; let kus = 0, skryto = 0;
      if (window.foti) e.r.render = function (s, c) { if (s === e.scene) s.traverse(o => { if (o.isMesh && vidno(o)) (kus++, o.layers.mask || skryto++); }); return r.call(this, s, c); };
      const t = performance.now(), n = e.r.info.programs.length;
      f.call(this, dt, cela);
      if (window.foti && dt === 0) window.V[window.foti] = { kus, skryto, ms: Math.round(performance.now() - t), prog: e.r.info.programs.length - n };
      e.r.render = r;
    };
  })(); 1`);
  const ID = JSON.parse(await E('JSON.stringify(se.T.POHLEDY.map(q => q.id))')).filter((_, i) => i % celkem === cast - 1);
  // a co patří městu kolem hráče, to mu focení musí vrátit; sníh a jiskry se schovávají samy
  await p.wait(1500);
  await E('window.STOPY = se.e.trail; window.VIDET = se.e.scene.children.filter(o => o.visible && !o.isPoints); 1');
  if (KAM) fs.mkdirSync(KAM, { recursive: true });
  // fotka uložená bez domů (verze 2.24.27 a 2.24.28) se nesmí ukázat, nakreslí se znovu
  const disk = js =>
    E(
      `window.D = null; { const o = indexedDB.open('sovietexperience'); o.onsuccess = () => { const s = o.result.transaction('hra', 'readwrite').objectStore('hra'), k = 'obr/' + se.S.seed + '/t${ID[0]}', r = ${js}; r.onsuccess = () => (window.D = r.result === undefined ? 'nic' : String(r.result)); }; } 1`
    );
  await disk(`s.put('data:image/vadna', k)`);
  await p.until('window.D !== null', 5000);
  for (const id of ID) {
    await E(
      `window.foti = ${JSON.stringify(id)}; window.O = null; se.T.POH.obrazTehdy(se.G, ${JSON.stringify(id)}).then(u => (window.O = u || 'nic')); 1`
    );
    await p.until('window.O !== null', 15000);
    const v = JSON.parse(await E(`window.foti = ''; JSON.stringify(V[${JSON.stringify(id)}] || {})`)),
      u = await E('O');
    if (!v.kus) vady.push(`${id}: nevyfotila se`);
    else if (v.skryto) vady.push(`${id}: chybí ${v.skryto} z ${v.kus} věcí`);
    if (!u.startsWith('data:image')) vady.push(`${id}: bez obrázku`);
    else if (KAM) fs.writeFileSync(path.join(KAM, id.replace(/\W+/g, '_') + '.webp'), Buffer.from(u.split(',')[1], 'base64'));
    if (process.env.UKAZ) console.log(id, JSON.stringify(v));
  }
  await disk('s.get(k)');
  await p.until('window.D !== null', 5000);
  if ((await E('D')) !== 'nic' && (await E('D')) !== 'null') vady.push('vadná fotka zůstala uložená: ' + (await E('D')));
  // po focení je hra zpátky, jak byla
  await p.wait(400);
  if (await E('VIDET.some(o => !o.visible || o.parent !== se.e.scene)')) vady.push('po focení zmizelo kus města');
  if (await E('se.e.trail !== STOPY')) vady.push('po focení zmizely stopy ve sněhu');
  if (KAM) await p.shot(path.join(KAM, `po${cast}.jpg`));
  console.log(`fotek ${ID.length}`);
} catch (x) {
  vady.push(String(x).slice(0, 300));
}
const CH = p.logs.filter(x => /CHYBA|error/i.test(x));
if (CH.length) vady.push(CH[0].slice(0, 300));
await p.close();
console.log(vady.length ? vady.join('\n') : 'fotky v pořádku');
process.exit(vady.length ? 1 : 0);

// Pustí roboty na celou hru a sečte, jak dopadli.
//   node tools/build.mjs --robot
//   node tools/test/roboti.mjs [styly] [dní] [her na styl] [sekund na hru]
//   ENV: REZERVA=60000 (na vytíženém stroji: o kolik ms smí jeden krok přetáhnout) NARAZ=3 DIF=1 SEED=100 CLS=hornik,veteran KRAJ=sever,jih VEN=.tmp/roboti.json
import { open } from '../drive.mjs';
import fs from 'node:fs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  E = process.env,
  styly = (process.argv[2] || 'opatrny,rvac,kupec,stavitel,nahodny').split(','),
  dni = +(process.argv[3] || 8),
  her = +(process.argv[4] || 1),
  sek = +(process.argv[5] || 45),
  CLS = (E.CLS || 'hornik,veteran,zlodejka,doktorka,elektrikar,ridic,kuchar,mechanik,ucitel,hudebnik').split(','),
  KRAJ = (E.KRAJ || 'sever,stred,jih,ukraj,ural,povolzi,zsibir,pobalti,kavkaz,kazach,asie,vsibir,jakut,dalny').split(','),
  S0 = +(E.SEED || 100),
  Q = [],
  V = [];
for (let i = 0; i < her; i++)
  for (const [j, st] of styly.entries())
    Q.push({ st, seed: S0 + i * 10 + j, cls: CLS[(i * styly.length + j) % CLS.length], kraj: KRAJ[(i * 3 + j) % KRAJ.length] });
const T = Date.now();
/** Když hra včas neskončí, zjistí, kde stojí. */
async function visi(p, ms, zrus) {
  await new Promise(r => {
    const t = setTimeout(r, ms);
    // když hra skončí včas, hlídač se vypne; jinak by ji později zastavil uprostřed
    zrus.f = () => clearTimeout(t);
  });
  let st = '';
  try {
    void p.cmd('Debugger.pause').catch(() => {});
    await p.wait(2500);
    st = p.stoji || '';
    if (!st)
      st = await Promise.race([
        p.eval(
          'JSON.stringify({kde:robot.Z.kde,mode:se.G.mode,cur:se.ui.cur,lock:se.G.lock,den:Math.floor(se.S.t/1440)+1,mesto:se.S.city,patro:!!se.G.floor})'
        ),
        p.wait(3000).then(() => 'neodpovídá')
      ]);
  } catch (e) {
    st = String(e);
  }
  throw new Error('VISÍ ' + st);
}
/** Počká na slib, ale nejdéle ms. */
async function doCasu(p, slib, ms) {
  const zrus = { f: () => {} };
  try {
    return await Promise.race([slib, visi(p, ms, zrus)]);
  } finally {
    zrus.f();
  }
}
async function delnik() {
  for (let q; (q = Q.shift());) {
    let p;
    try {
      p = await open(`file://${K}/.tmp/robot.html?auto=${q.cls}&seed=${q.seed}&kraj=${q.kraj}&q=0`, {
        w: 900,
        h: 560,
        limit: sek * 1000 + 100000 + (+E.REZERVA || 0),
        jenTohle: true
      });
      if (E.PRUBEH) console.log(((Date.now() - T) / 1000).toFixed(0) + ' s  začíná', q.st, q.cls, q.kraj, q.seed);
      p.on(
        'Debugger.paused',
        d =>
          (p.stoji = d.callFrames
            .slice(0, 18)
            .map(f => f.functionName + ':' + (f.location.lineNumber + 1))
            .join(' < '))
      );
      await p.cmd('Debugger.enable');
      const beh = p.until('!!(window.robot&&window.se&&window.se.G&&window.se.G.me)', 90000);
      beh.catch(() => {});
      await doCasu(p, beh, 45000);
      const hra = p.eval(`await robot.hraj({styl:'${q.st}',dni:${dni},ms:${sek * 1000},seed:${q.seed}${E.DIF ? ',dif:' + E.DIF : ''}})`);
      hra.catch(() => {});
      const o = JSON.parse(await doCasu(p, hra, sek * 1000 + (+E.REZERVA || 14000)));
      o.log = p.logs.filter(l => !/GPU stall|Slow network|willReadFrequently/.test(l)).slice(0, 12);
      V.push(o);
      if (E.PRUBEH) console.log(((Date.now() - T) / 1000).toFixed(0) + ' s  hotovo', q.st, q.seed, 'den', o.den);
    } catch (e) {
      console.log('SPADLO', JSON.stringify(q), String(e).slice(0, 400), (p?.logs || []).slice(-3).join('\n').slice(0, 800));
    }
    await p?.close().catch(() => {});
  }
}
await Promise.all(Array.from({ length: +(E.NARAZ || 3) }, delnik));
fs.writeFileSync(path.join(K, E.VEN || '.tmp/roboti.json'), JSON.stringify(V));
const pct = (a, b) => (b ? Math.round((a / b) * 100) + ' %' : '–'),
  s = (L, f) => L.reduce((a, x) => a + f(x), 0);
console.log(`her ${V.length}, ${Math.round((Date.now() - T) / 1000)} s`);
for (const o of V) {
  const B = o.Z.boje;
  console.log(
    `${o.styl.padEnd(9)} ${o.cls.padEnd(10)} ${o.kraj.padEnd(8)} den ${String(o.den).padStart(2)} (${o.s} s, asi ${o.hodin} h) úr. ${o.lvl}  boje ${o.vyher}/${o.boju} ${pct(o.vyher, o.boju)}, útěk ${B.filter(b => b[8] === 2).length}, smrti ${o.smrti}` +
      `  ztráta hp ${B.length ? Math.round((s(B, b => (b[4] - b[5]) / b[6]) / B.length) * 100) : 0} %  kol ${B.length ? (s(B, b => b[7]) / B.length).toFixed(1) : 0}`
  );
  for (const d of o.Z.dny) if (E.DNY) console.log('   ', Object.values(d).join(' | '));
  if (E.CILE)
    console.log(
      '    úkoly',
      Object.entries(o.Z.cile)
        .map(([g, d]) => g + ' ' + d)
        .join(', ')
    );
  if (E.SMRTI) console.log('    smrti', JSON.stringify(o.Z.smrti));
  if (o.Z.hlasy.length)
    console.log(
      `    hlasů ${o.Z.hlasy.length} (velkých ${o.Z.hlasy.filter(x => x[1][1] !== ':').length}), krajů ${new Set(o.Z.hlasy.map(x => x[2])).size}: ${[...new Set(o.Z.hlasy.map(x => x[2]))].join(' → ')}, zle ${o.Z.hlasy.filter(x => x[3] === 'zle').length}`
    );
  if (E.UDAL) console.log('    ', JSON.stringify(o.Z.udal));
  if (E.NOVE) console.log('    ', o.Z.novinky.map(n => n.join(':')).join(', '));
  for (const c of [...new Set(o.Z.chyby)].slice(0, 6)) console.log('    !!', c);
  for (const c of o.log.slice(0, 4)) console.log('    log', c.slice(0, 300));
}
if (E.CILE) {
  // který úkol kolik robotů splnilo a kdy (prostřední den)
  const C = {};
  for (const o of V) for (const [g, d] of Object.entries(o.Z.cile)) (C[g] ||= []).push(d);
  console.log(
    'úkoly: ' +
      Object.entries(C)
        .map(([g, L]) => [g, L.length, L.sort((a, b) => a - b)[L.length >> 1]])
        .sort((a, b) => b[1] - a[1] || a[2] - b[2])
        .map(([g, n, d]) => `${g} ${n}/${V.length} (den ${d})`)
        .join(', ')
  );
}
const B = V.flatMap(o => o.Z.boje);
if (B.length) {
  console.log(`celkem boje ${pct(B.filter(b => b[8] === 1).length, B.length)} z ${B.length}`);
  const D = {};
  for (const b of B) (D[b[2].replace(/\*/g, '').split('+').sort().join('+')] ||= []).push(b);
  if (E.KDO)
    for (const [k, L] of Object.entries(D)
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 40))
      console.log(
        `  ${k.padEnd(34)} ${String(L.length).padStart(3)}×  výhra ${pct(L.filter(b => b[8] === 1).length, L.length).padStart(5)}  hp −${Math.round((s(L, b => (b[4] - b[5]) / b[6]) / L.length) * 100)} %  kol ${(s(L, b => b[7]) / L.length).toFixed(1)}`
      );
}
process.exit(0);

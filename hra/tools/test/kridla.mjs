// Dveře z očí: vchod bere obě křídla, z ulice i zevnitř, ať se hráč dívá rovně, nebo k zemi. Správa domu visí na zdi vedle.
// Vlastní byt: zavřené dveře otevře klik kamkoliv na ně, otevřenými se míří dál na chodbu a zavře je jen křídlo nebo ikona.
//   node tools/build.mjs --robot && node tools/test/kridla.mjs [složka na snímky]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  kam = process.argv[2];
let spatne = 0,
  n = 0;
const over = (ok, co) => {
  n++;
  if (!ok) spatne++;
  if (!ok || process.env.VSE) console.log((ok ? '✓ ' : '✗ ') + co);
};
const mesta = process.env.MESTA?.split(',') || ['vorkuta', 'saratov'];
for (const mesto of mesta) {
  const p = await open(`file://${process.env.ROBOT || K + '/.tmp/robot.html'}?auto=hornik&seed=777&kraj=sever&q=${kam ? 2 : 0}`, {
    w: 1280,
    h: 800,
    dpr: 1,
    limit: 170000,
    jenTohle: true
  });
  const cti = async js => JSON.parse((await p.eval(`JSON.stringify(${js})`)) ?? 'null');
  await p.until('!!(window.robot && window.se && se.G && se.G.me && se.S?.cities && !se.G.lock)', 60000);
  await p.eval(`window.bezOken = 1; se.ui.cur && se.ui.close(true); se.S.goals.uvod = 1; delete se.S.uvod; se.G.rizika = () => {}; se.S.t = 12 * 60;
    if (${JSON.stringify(mesto)} !== se.S.city) { se.S.cities[${JSON.stringify(mesto)}] ||= se.T.nove(${JSON.stringify(mesto)}); se.T.prestup(se.G, ${JSON.stringify(mesto)}, se.S.t); }
    window.G = se.G; window.U = se.ui; G.ui.level = () => {}; G.alarm = G.fight = () => {}; 1`);
  await p.wait(1200);
  await p.eval(`U.cur && U.close(true); G.naUlici(G.city.entries[0].out, 0); 1`);
  await p.key('q');
  await p.until('zoci.on && !zoci.vicka', 9000);
  await p.eval(`window.divej = (x, z, y) => { const M = G.me, dx = x - M.px, dz = z - M.pz; zoci.yaw = Math.atan2(dx, dz); zoci.pit = Math.atan2(y - G.lvl.y - 1.64, Math.hypot(dx, dz)); zoci.klid = 0; };
    window.stoj = (x, z) => { if (U.cur) U.close(true); G.me.at(x, z); G.me.path = []; G.look2(); };
    window.co = () => { const c = U.namireno; return { k: c?.zn?.k || '', x: c?.x, z: c?.z, mimo: !!c?.mimo }; }; 1`);
  const E = await cti(
    `G.city.entries.map((e, i) => ({ i, b: e.b, sec: e.sec, t: e.tiles, side: e.side, k: 'e' + e.b + '/' + e.sec, druh: G.city.blds[e.b].kind }))`
  );
  const V = E.filter((_, i) => i % Math.max(1, Math.floor(E.length / 12)) === 0);
  let ulic = 0,
    ven = 0,
    spravy = 0;
  // z ulice: dvě pole před každým křídlem
  for (const e of V)
    for (const [x, z] of e.t) {
      const [sx, sz] = e.side === 'W' ? [x + 2, z] : [x, z + 2];
      if (!(await cti(`G.lvl.free(${sx}, ${sz}) && G.lvl.free(${x}, ${z})`))) continue;
      await p.eval(`stoj(${sx}, ${sz}); 1`);
      await p.wait(90);
      for (const y of [1.7, 1, 0.35]) {
        await p.eval(`divej(${e.side === 'W' ? x : x + 0.5}, ${e.side === 'W' ? z + 0.5 : z}, G.lvl.y + ${y}); 1`);
        await p.wait(130);
        const c = await cti('co()');
        ulic++;
        over(c.k === e.k, `${mesto}, dům ${e.b} vchod ${e.sec} (${e.druh}), křídlo ${x},${z} ve výšce ${y}: míří se na „${c.k}“`);
      }
    }
  // zevnitř ven
  for (const e of V) {
    const P =
      await cti(`(() => { G.house(${e.b}, ${e.sec}).known = true; G.enterFloor(${e.b}, ${e.sec}, 0, 'vchod'); U.cur && U.close(true); const F = G.floor;
      return F?.exit ? { ex: F.exit, naX: !!F.side, poj: F.pojistky || null, vlez: F.exit.map(([x, z]) => (F.side ? [x - 1, z] : [x, z - 1])), doma: G.isHome() } : null; })()`);
    if (!P) continue;
    await p.wait(250);
    for (const [i, [x, z]] of P.vlez.entries()) {
      if (!(await cti(`G.lvl.free(${x}, ${z}) && G.lvl.free(${P.ex[i]})`))) continue;
      await p.eval(`stoj(${x}, ${z}); 1`);
      await p.wait(90);
      const [ex, ez] = P.ex[i];
      for (const y of [1.7, 1.1, 0.5]) {
        await p.eval(`divej(${P.naX ? ex + 1 : ex + 0.5}, ${P.naX ? ez + 0.5 : ez + 1}, G.lvl.y + ${y}); 1`);
        await p.wait(130);
        const c = await cti('co()');
        ven++;
        over(c.k === 'ex', `${mesto}, dům ${e.b} vchod ${e.sec} (${e.druh}) zevnitř, křídlo ${i} ve výšce ${y}: míří se na „${c.k}“`);
      }
    }
    if (P.poj && !P.doma) {
      const m = await cti(`U.marks.get('vch')?.m.p`);
      if (m) {
        await p.eval(`divej(${m[0]}, ${m[2]}, ${m[1]}); 1`);
        await p.wait(150);
        const c = await cti('co()');
        spravy++;
        over(c.k === 'vch', `${mesto}, dům ${e.b} vchod ${e.sec}: na skříňce s pojistkami se míří na „${c.k}“`);
        if (kam && spravy < 4) await p.shot(`${kam}/kridla-${mesto}-${spravy}.png`, { scale: 0.6 });
      }
    }
  }
  over(ulic > 20 && ven > 12 && spravy > 2, `${mesto}: zamíření z ulice ${ulic}, zevnitř ${ven}, na skříňku ${spravy}`);
  // schodiště: podesta a rameno nad hlavou vedou nahoru, díra za zábradlím dolů
  const H = await cti(
    `(() => { const o = [], k = new Set(); G.city.entries.forEach(e => { const b = G.city.blds[e.b]; if (b.floors < 2 || b.vez != null || b.kind === 'metro' || k.has(b.kind)) return; k.add(b.kind); o.push({ b: e.b, sec: e.sec, druh: b.kind, top: b.top?.[e.sec] ?? b.floors }); }); return o.slice(0, 5); })()`
  );
  let schodu = 0;
  for (const h of H)
    for (const f of [...new Set([0, 1, h.top - 1])]) {
      if (!(await cti(`(G.enterFloor(${h.b}, ${h.sec}, 0, 'vchod'), !!G.floor.up)`))) break;
      await p.eval(`${f ? `G.enterFloor(${h.b}, ${h.sec}, ${f}, 'nahoru');` : ''} U.cur && U.close(true); 1`);
      await p.wait(250);
      const C = await cti(`(() => { const P = G.floor.podesta; if (!P) return null; const C = [], { up, dn, w, len } = P;
        if (up) C.push(['up', w - 0.5, up.dA * 0.6, up.P * 0.55], ['up', 0.5, up.dB * 0.5, (up.P + up.H) / 2 - 0.1]);
        if (up && up.P > 1) C.push(['up', w / 2, len - 0.9, up.P - 0.07]);
        if (dn) C.push(['dn', 0.5, dn.dB * 0.4, -0.3]);
        if (P.dira.length && up && up.P > 1) C.push(['dn', w / 2, len - 0.4, -(dn.H - dn.P)]);
        const s = P.dl(1, 0); stoj(...s);
        return C.map(([k, u, v, y]) => { const q = P.na(u, v); return { k, x: q[0], z: q[1], y: G.lvl.y + y }; }); })()`);
      if (!C) continue;
      await p.wait(120);
      for (const q of C) {
        await p.eval(`divej(${q.x}, ${q.z}, ${q.y}); 1`);
        await p.wait(130);
        const c = await cti('co()');
        schodu++;
        over(
          c.k === q.k,
          `${mesto}, ${h.druh} ${h.b}/${h.sec}, patro ${f}: na schodišti ve výšce ${q.y.toFixed(1)} se míří na „${c.k}“ místo „${q.k}“`
        );
      }
      if (kam) await p.shot(`${kam}/schody-${mesto}-${h.druh}-${f}.png`, { scale: 0.6 });
    }
  over(schodu > 15, `${mesto}: na schodiště jen ${schodu} zamíření`);
  // vlastní byt
  if (await cti('!!G.city.blds[G.c.base?.b]')) {
    const D =
      await cti(`(() => { const b = G.c.base; G.enterFloor(b.b, b.sec, b.floor); U.cur && U.close(true); const d = G.lvl.doors.find(d => d.kind === 'byt' && d.flat === b.flat), N = d.side === 'N';
      const T = G.doorTiles(d), uvnitr = T.find(t => G.lvl.in(...t) && G.floor.room(...t)?.flat === b.flat), venku = T.find(t => t !== uvnitr), k = [uvnitr[0] - venku[0], uvnitr[1] - venku[1]];
      window.DV = d; G.setDoor(d, false); return { N, x: d.x, z: d.z, stuj: uvnitr, dal: venku, k }; })()`);
    await p.wait(300);
    await p.eval(`stoj(${D.stuj}); 1`);
    await p.wait(200);
    const stred = D.N ? [D.x + 0.5, D.z] : [D.x, D.z + 0.5];
    for (const y of [1.8, 1.2, 0.5]) {
      await p.eval(`divej(${stred}, G.lvl.y + ${y}); 1`);
      await p.wait(150);
      over((await cti(`co().k === 'd' + DV.id`)) === true, `vlastní byt: zavřené dveře ve výšce ${y} klik neotevře`);
    }
    await p.click(640, 400);
    await p.until('DV.open', 4000).catch(() => {});
    over(await cti('!!DV.open'), 'vlastní byt: klik dveře neotevřel');
    await p.wait(900);
    await p.eval(`stoj(${D.stuj}); 1`);
    await p.wait(200);
    if (kam) await p.shot(`${kam}/kridla-byt.png`, { scale: 0.6 });
    // skrz zárubeň na podlahu chodby
    let skrz = 0;
    for (const dal of [0.3, 0.6, 1, 1.5, 2]) {
      await p.eval(`divej(${stred[0]} - ${D.k[0]} * ${dal}, ${stred[1]} - ${D.k[1]} * ${dal}, G.lvl.y); 1`);
      await p.wait(150);
      const c = await cti('co()');
      if (c.k === '' && !c.mimo) skrz++;
      over(!c.k.startsWith('d') || c.k === 'dn', `vlastní byt: otevřenými dveřmi na podlahu ${dal} m za prahem se míří na „${c.k}“`);
    }
    over(skrz > 2, `na podlahu chodby se trefilo jen ${skrz} zamíření`);
    await p.eval(`divej(${stred[0]} - ${D.k[0]} * 0.8, ${stred[1]} - ${D.k[1]} * 0.8, G.lvl.y); 1`);
    await p.wait(200);
    await p.click(640, 400);
    await p.wait(1500);
    over(
      await cti(`DV.open && !(G.me.x === ${D.stuj[0]} && G.me.z === ${D.stuj[1]})`),
      'vlastní byt: klik za práh dveře zabouchl, nebo nikam nevedl'
    );
  }
  over(!p.logs.some(l => /error|CHYBA/i.test(l)), 'chyba v konzoli: ' + p.logs.filter(l => /error|CHYBA/i.test(l)).slice(0, 2));
  await p.close();
}
console.log(spatne ? `${spatne} vad z ${n}` : `dveře z očí v pořádku: ${n}`);
process.exit(spatne ? 1 : 0);

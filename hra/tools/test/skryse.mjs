// Kdo hráče nevidí, ten nic neřekne: tma a kouř platí na sousedy, svědky i fronty. Trest za propustku a otevřené dveře přijde jednou a hned.
//   node tools/build.mjs --robot && node tools/test/skryse.mjs
import { open } from '../drive.mjs';
import path from 'node:path';
const URL = 'file://' + path.join(import.meta.dirname, '../../.tmp/robot.html');
let zle = 0;
const ok = (o, b, t = '') => (b || zle++, console.log(b ? '  ok   ' : 'CHYBA  ', o, b ? '' : JSON.stringify(t)));
const p = await open(URL + '?auto=hornik&seed=4242&kraj=sever&q=0', { w: 1350, h: 790, dpr: 1, limit: 100000, jenTohle: true });
/** pustí ve hře kus zkoušky a vrátí, co z něj vyšlo */
const dej = (f, ...a) => p.eval(`await (${f.toString()})(...${JSON.stringify(a)})`);
try {
  await p.until('!!(window.se && se.G && se.G.me && se.S && se.S.cities && !se.G.lock)', 40000);
  await dej(() => {
    const { G, ui, S, SPD } = se;
    window.bezOken = 1;
    S.goals.uvod = 1;
    ui.busy = async () => true;
    G.fade = f => f();
    SPD.sim = true;
    window.volno = () => {
      if (G.F) G.F.end('Utekl jsi');
      ui.cur && ui.close(true);
      G.mode = 'volno';
      G.lock = false;
      G.plizi = G.me.pliz = false;
    };
    /** patro s jedním sousedem u schodů a pravidly, která tam platí */
    window.patro = (pravidla, klid, x = {}) => {
      volno();
      S.t = 900;
      S.stats.kourdo = 0;
      const h = G.house(0, 1);
      for (const k of ['tma', 'mine']) delete h[k];
      Object.assign(h, { known: true, klid, rules: pravidla, el: 1, ...x });
      G.enterFloor(0, 1, 1, 'nahoru');
      volno();
      return { h, u: G.units.find(u => u.id === 'soused') };
    };
    window.skryj = (jak, h) => {
      if (jak === 'tma') h.tma = S.t + 600;
      if (jak === 'kouř') S.stats.kourdo = S.t + 60;
    };
    return 1;
  });
  for (const jak of ['světlo', 'tma', 'kouř']) {
    const v = await dej(async jak => {
      const { G, S } = se,
        { h, u } = patro(['pozdrav'], 90);
      for (const d of G.lvl.doors) ((d.lock = 0), G.floor.setDoor(d, true));
      // nejbližší skříňka v cizím bytě: kde přesně stojí, záleží na zařízení
      const vedle = b =>
          G.floor.rooms[b.room]?.cells.find(q => G.lvl.free(...q) && G.boxTiles(b).some(t => Math.abs(t[0] - q[0]) + Math.abs(t[1] - q[1]) === 1)),
        b = G.lvl.boxes
          .filter(b => /umyvadlo|skrin|linka|nocni/.test(b.kind) && vedle(b))
          .sort((p, q) => Math.hypot(p.x - 39, p.z - 10) - Math.hypot(q.x - 39, q.z - 10))[0],
        [x, z] = vedle(b);
      G.me.at(x, z);
      // soused stojí kousek od hráče a kouká na něj
      const c = G.floor.rooms[b.room].cells.find(q => (q[0] !== x || q[1] !== z) && G.lvl.free(...q) && G.lvl.los(q, [x, z]));
      u.at(...c, G.floor.y);
      skryj(jak, h);
      G.look2();
      const pred = h.klid;
      await G.search(b);
      // co hledání spustí, doběhne až po něm
      for (let i = 0; i < 20; i++) await Promise.resolve();
      volno();
      return { soused: !!u, ubylo: pred - h.klid };
    }, jak);
    ok(`${jak}: hledání u souseda ${jak === 'světlo' ? 'vadí' : 'nikdo nevidí'}`, v.soused && v.ubylo > 0 === (jak === 'světlo'), v);
    const w = await dej(async jak => {
      const { G } = se,
        { h, u } = patro([], 20);
      skryj(jak, h);
      G.look2();
      G.sense();
      G.tAI = 0;
      G.update(0.05);
      const boj = G.mode === 'boj' || !!u.honi;
      volno();
      return { boj, vidi: G.kamVidi(u) };
    }, jak);
    ok(`${jak}: naštvaný soused ${jak === 'světlo' ? 'jde po hráči' : 'hráče nenajde'}`, w.boj === (jak === 'světlo'), w);
    const f = await dej(async jak => {
      const { G, SPD } = se,
        { h, u } = patro(['fronta'], 82);
      skryj(jak, h);
      const pred = h.klid;
      SPD.sim = false;
      SPD.k = 1;
      G.walk(39, 16);
      for (let i = 0; i < 18; i++) G.update(0.05);
      SPD.sim = true;
      const r = { ubylo: Math.round(pred - h.klid), u: [u.x, u.z], ja: [G.me.x, G.me.z] };
      volno();
      return r;
    }, jak);
    ok(`${jak}: předběhnutí ve frontě ${jak === 'světlo' ? 'vadí' : 'nikdo nevidí'}`, f.ubylo > 0 === (jak === 'světlo'), f);
  }
  // propustka: trest platí hned, ne až po chvíli, a podruhé ten den nepřijde
  const r = await dej(() => {
    const { G, S } = se;
    S.inv = S.inv.filter(s => s.i !== 'propustka');
    G.c.met = {};
    const { h } = patro(['papir'], 65),
      hned = h.klid;
    dispatchEvent(new Event('pagehide'));
    const u = JSON.parse(localStorage.getItem('sovietexperience.v4')),
      ulozeno = u.cities[u.city].houses['0/1'].klid;
    G.enterFloor(0, 1, 1, 'nahoru');
    volno();
    return { hned, ulozeno, podruhe: h.klid };
  });
  ok('propustka: trest je v uložené hře hned a jen jednou', r.hned < 65 && r.ulozeno === r.hned && r.podruhe === r.hned, r);
  // otevřené dveře: odchod z patra je stejný jako odchod od nich, zavřené nevadí a neúčtuje se dvakrát
  for (const [jak, otevreno, plati] of [
    ['schody', true, true],
    ['ulice', true, true],
    ['schody', false, false],
    ['ulice', false, false]
  ]) {
    // prettier-ignore
    const d = await dej(
      (jak, otevreno) => {
        const { G } = se,
          { h } = patro(['dvere'], 82),
          D = G.lvl.doors.find(d => /:\d+$/.test(d.id));
        D.lock = 0;
        G.floor.setDoor(D, otevreno);
        D.open = otevreno;
        G.left = D;
        const pred = h.klid;
        if (jak === 'schody') G.enterFloor(0, 1, 2, 'nahoru');
        else G.naUlici(G.city.start, 0);
        volno();
        const po = h.klid;
        G.enterFloor(0, 1, 1, 'nahoru');
        volno();
        return { ubylo: pred - po, znovu: po - h.klid, left: !!G.left };
      },
      jak,
      otevreno
    );
    ok(`${otevreno ? 'nezavřené' : 'zavřené'} dveře, odchod: ${jak}`, d.ubylo > 0 === plati && d.znovu === 0 && !d.left, d);
  }
  // když dojdou síly, běh přejde v chůzi hned, ne až na konci cesty
  const b = await dej(() => {
    const { G, S, SPD } = se,
      m = G.me;
    volno();
    G.naUlici(G.city.start, 0);
    volno();
    G.units = [];
    S.boots = true;
    S.nrg = 3.03;
    SPD.sim = false;
    SPD.k = 1;
    m.at(22, 20);
    G.walk(34, 20, true);
    const V = [];
    for (let i = 0; i < 450 && m.path.length; i++) {
      const x = m.x;
      m.tick(0.02, G.step);
      if (x !== m.x) V.push([S.nrg < 3, m.spd, G.speed(m.run)]);
    }
    SPD.sim = true;
    return V;
  });
  ok('vyčerpaný neběží', b.length > 5 && b.filter(x => x[0]).every(x => Math.abs(x[1] - x[2]) < 0.01), b.slice(0, 4));
} catch (e) {
  ok('zkouška doběhla', false, String(e).slice(0, 400));
}
const chyby = p.logs.filter(x => /CHYBA|error/i.test(x));
ok('bez chyb v konzoli', !chyby.length, chyby.slice(0, 3));
await p.close();
console.log(zle ? `✗ skrýše: ${zle} chyb` : 'skrýše v pořádku');
process.exit(zle ? 1 : 0);

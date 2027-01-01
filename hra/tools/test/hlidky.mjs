// Nájezd na dvůr očima: kdo hlídá v okně, ten se po poplachu ukáže v rozsvíceném okně, střílí, a když je po všem, svítí se v domě jako předtím.
//   node tools/build.mjs --robot && node tools/test/hlidky.mjs [semínko…]
import { open } from '../drive.mjs';
import path from 'node:path';
const URL = 'file://' + path.join(import.meta.dirname, '../../.tmp/robot.html');
let zle = 0;
const ok = (o, b, t = '') => (b || zle++, console.log(b ? '  ok   ' : 'CHYBA  ', o, b ? '' : JSON.stringify(t)));
const jeden = async seed => {
  const p = await open(`${URL}?auto=hornik&seed=${seed}&q=0`, { w: 1200, h: 740, dpr: 1, limit: 58000, jenTohle: true }),
    dej = (f, ...a) => p.eval(`await (${f.toString()})(...${JSON.stringify(a)})`),
    stav = () =>
      dej(() => {
        const { G } = se;
        return {
          rd: !!G.rd,
          straz: G.guards.map(g => ({ okno: !!g.okno, zatim: !!g.zatim, vid: g.a.root.visible, vez: !!g.vez })),
          boj: G.bojSvit ? [...G.bojSvit] : null
        };
      });
  try {
    await p.until('!!(window.se&&se.G&&se.G.me&&!se.G.lock)', 40000);
    const mist = await dej(async () => {
      const { G, S, ui } = se,
        w = ms => new Promise(r => setTimeout(r, ms));
      window.bezOken = 1;
      S.goals.uvod = 1;
      delete S.uvod;
      ui.cur && ui.close(true);
      G.exit?.();
      for (let i = 0; i < 300 && (G.floor || G.lock); i++) await w(20);
      const c = G.c,
        h = c.base.b + '/' + c.base.sec;
      S.dom = S.city;
      S.t = 1440 * 30 + 23 * 60;
      S.jasno = S.t + 3000;
      c.lidi = 30;
      c.houses[h] = { ...(c.houses[h] || { rules: [], left: 0 }), mine: true, el: 1, klid: 80, top: 1, byt: 12 };
      c.crew = Array.from({ length: 7 }, (_, i) => ({
        ...{
          id: 'z' + i,
          name: 'Hlídka ' + i,
          por: 'l' + (1 + i),
          job: 'hlida',
          lvl: 5,
          f: i % 2 === 1,
          mood: 1,
          ver: 60,
          rysy: [],
          zn: [],
          dov: { str: 50 }
        },
        eq: { zbran: { i: 'samopal', n: 1, s: 80, q: 1 } },
        ...(i === 6 ? { stoji: 'brana' } : {})
      }));
      G.lit();
      await w(300);
      return { okna: G.oknaHlidky().length, plan: G.hlidkaTed().map(x => x.kde), sest: G.hlidkaTed().find(x => x.q.id === 'z6')?.kde };
    });
    const vOkne = mist.plan.filter(k => k === 'okno').length;
    ok(
      `${seed}: v domě je ${mist.okna} oken pro hlídku, stojí ${vOkne}`,
      mist.plan.length >= 7 && vOkne >= Math.min(3, mist.okna) && mist.sest === 'brana',
      mist
    );
    await dej(() => (se.G.live(), 1));
    const ticho = await stav();
    ok(
      `${seed}: před poplachem v okně nikdo není vidět`,
      ticho.rd && ticho.straz.filter(g => g.okno).every(g => g.zatim && !g.vid) && !ticho.boj?.length,
      ticho
    );
    await dej(() => {
      const { G } = se;
      G.rd.ticho && G.poplach(G.rd);
      for (const u of G.rd.foes) u.hp = u.max = 1e6;
    });
    await p.wait(900 + 420 * vOkne + 900);
    const boj = await stav();
    ok(`${seed}: po poplachu svítí jen okna s hlídkou`, !vOkne || boj.boj?.length === vOkne, boj);
    ok(
      `${seed}: ozbrojení jsou v oknech vidět`,
      boj.straz.filter(g => g.okno).length === vOkne && boj.straz.filter(g => g.okno).every(g => !g.zatim && g.vid),
      boj
    );
    // nepřítel přímo před domem: z okna na něj střílejí
    const rany = await dej(async () => {
      const { G } = se,
        o = G.guards.find(g => g.okno),
        u = G.rd?.foes[0];
      if (!o || !u) return -1;
      const g = G.gate();
      u.at(g[0] + 1, g[1] + 1);
      // střílí se po nejbližším, a to nemusí být ten u brány
      const F = [...G.rd.foes],
        pred = F.length * 1e6;
      let nej = 0;
      for (let i = 0; i < 160 && !nej; i++) {
        await new Promise(r => setTimeout(r, 100));
        if (!G.rd) break;
        nej = Math.max(nej, pred - F.reduce((a, x) => a + x.hp, 0));
      }
      return Math.round(nej);
    });
    ok(`${seed}: hlídka trefuje (${rany})`, rany > 0 || rany === -1, rany);
    const mist2 = await dej(() => se.G.guards.filter(g => g.okno).map(g => [Math.hypot(g.px - g.okno.x, g.pz - g.okno.z), g.y]));
    ok(
      `${seed}: nikdo z okna neodešel`,
      mist2.every(([d]) => d < 0.3),
      mist2
    );
    await dej(() => {
      const { G } = se;
      for (const u of [...(G.rd?.foes || [])]) ((u.hp = 1), G.zranU(u, 99999));
    });
    await p.until('!se.G.rd', 15000).catch(() => {});
    await p.wait(2300);
    const po = await stav();
    ok(`${seed}: po nájezdu se svítí jako předtím a hlídka je pryč`, !po.rd && !po.boj && !po.straz.length, po);
    const E = p.logs.filter(l => /rror/.test(l));
    ok(`${seed}: bez chyb v konzoli`, !E.length, E.slice(0, 2));
  } catch (e) {
    ok(`${seed}: zkouška doběhla`, false, String(e).slice(0, 400));
  }
  await p.close();
};
/** Poplach ve dne: kdo zrovna pracuje na dvoře, ten na hlídku vyběhne odtud, a nikdy tu nestojí dvakrát. Po všem se vrátí ke své práci nebo domů. */
const zeSmeny = async (seed, hodina) => {
  const jm = `${seed} v ${hodina} h`,
    p = await open(`${URL}?auto=hornik&seed=${seed}&q=0`, { w: 1200, h: 740, dpr: 1, limit: 70000, jenTohle: true }),
    dej = (f, ...a) => p.eval(`await (${f.toString()})(...${JSON.stringify(a)})`),
    // kolikrát je kdo vidět: jako člověk ze dvora i jako hlídač
    kolik = () =>
      dej(() => {
        const o = {};
        for (const u of new Set([...se.G.street, ...se.G.units, ...se.G.guards])) {
          const k = u.crew?.id || /^h?(z\d)$/.exec(u.id)?.[1];
          if (k && !u.zatim && u.a.root.parent) (o[k] ||= []).push([u.id, u.x, u.z]);
        }
        return o;
      });
  try {
    await p.until('!!(window.se&&se.G&&se.G.me&&!se.G.lock)', 40000);
    const pred = await dej(async hod => {
      const { G, S, ui } = se,
        w = ms => new Promise(r => setTimeout(r, ms));
      window.bezOken = 1;
      S.goals.uvod = 1;
      delete S.uvod;
      ui.cur && ui.close(true);
      G.exit?.();
      for (let i = 0; i < 300 && (G.floor || G.lock); i++) await w(20);
      const c = G.c,
        h = c.base.b + '/' + c.base.sec;
      S.dom = S.city;
      S.t = 1440 * 30 + 12 * 60;
      S.jasno = S.t + 3000;
      c.lidi = 30;
      c.houses[h] = { ...(c.houses[h] || { rules: [], left: 0 }), mine: true, el: 1, klid: 80, top: 1, byt: 12 };
      c.crew = Array.from({ length: 6 }, (_, i) => ({
        ...{ id: 'z' + i, name: 'Hlídka ' + i, por: 'l' + (1 + i), job: 'hlida', lvl: 5, f: i % 2 === 1 },
        ...{ mood: 1, ver: 60, rysy: [], zn: [], dov: { str: 50 }, eq: { zbran: { i: 'samopal', n: 1, s: 80, q: 1 } } }
      }));
      G.lit();
      G.spawnStreet();
      await w(500);
      const venku = G.street.filter(u => u.crew).length;
      // večer se poplach strhne dřív, než se stihnou vystřídat
      S.t = 1440 * 30 + hod * 60;
      return venku;
    }, hodina);
    ok(`${jm}: před poplachem je někdo venku (${pred})`, pred > 0, pred);
    await dej(() => (se.G.live(), se.G.rd?.ticho && se.G.poplach(se.G.rd), 1));
    await dej(() => void (se.G.rd && se.G.rd.foes.forEach(u => (u.hp = u.max = 1e6))));
    let dvakrat = [],
      nej = 0;
    for (let i = 0; i < 24; i++) {
      const K = await kolik(),
        D = Object.entries(K).filter(([, L]) => L.length > 1);
      if (D.length) dvakrat.push(D[0]);
      nej = Math.max(nej, Object.keys(K).length);
      await p.wait(250);
    }
    ok(`${jm}: při poplachu není nikdo dvakrát`, !dvakrat.length, dvakrat.slice(0, 2));
    const na = await dej(() => ({
      rd: !!se.G.rd,
      g: se.G.guards.length,
      zatim: se.G.guards.filter(g => g.zatim && !g.okno).length,
      plan: se.G.hlidkaTed().filter(x => x.kde !== 'zaloha').length
    }));
    ok(`${jm}: hlídá každý, kdo má místo`, na.rd && na.g === na.plan && !na.zatim, na);
    await dej(() => {
      const { G } = se;
      for (const u of [...(G.rd?.foes || [])]) ((u.hp = 1), G.zranU(u, 99999));
    });
    await p.until('!se.G.rd', 15000).catch(() => {});
    dvakrat = [];
    for (let i = 0; i < 16; i++) {
      const D = Object.entries(await kolik()).filter(([, L]) => L.length > 1);
      // kdo svítil v okně, ten v něm ještě chvíli dohořívá
      if (D.length && i > 7) dvakrat.push(D[0]);
      await p.wait(250);
    }
    ok(`${jm}: po nájezdu není nikdo dvakrát`, !dvakrat.length, dvakrat.slice(0, 2));
    await p.wait(hodina > 18 ? 9000 : 500);
    const po = await dej(() => ({
      rd: !!se.G.rd,
      venku: se.G.street.filter(u => u.crew || /^hz/.test(u.id)).map(u => [u.id, !!u.domu]),
      g: se.G.guards.length
    }));
    ok(
      `${jm}: ${hodina > 18 ? 'všichni došli domů' : 'vrátili se k práci'} (${po.venku.length})`,
      !po.g && (hodina > 18 ? !po.venku.length : po.venku.length > 0 && !po.venku.some(v => v[1])),
      po
    );
    const E = p.logs.filter(l => /rror/.test(l));
    ok(`${jm}: bez chyb v konzoli`, !E.length, E.slice(0, 2));
  } catch (e) {
    ok(`${jm}: zkouška doběhla`, false, String(e).slice(0, 400));
  }
  await p.close();
};
const L = process.argv.slice(2).length ? process.argv.slice(2) : ['777', '4242', '31'];
await Promise.all(L.map(jeden));
await Promise.all([zeSmeny(L[0], 12), zeSmeny(L[1] || L[0], 21)]);
console.log(zle ? `${zle} vad` : 'hlídky v oknech v pořádku');
process.exit(zle ? 1 : 0);

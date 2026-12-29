// Co se rozhodlo, to platí, i když se hra zavře: rozjetá cesta se dojede, konec stopy počká a nález se vezme jednou.
// K tomu přetažení zbraně do plného, sundání bot venku a garáž otevřená z různých míst.
//   node tools/build.mjs --robot && node tools/test/dohraj.mjs
import { open } from '../drive.mjs';
import path from 'node:path';
const URL = 'file://' + path.join(import.meta.dirname, '../../.tmp/robot.html');
let zle = 0;
const ok = (o, b, t = '') => (b || zle++, console.log(b ? '  ok   ' : 'CHYBA  ', o, b ? '' : JSON.stringify(t)));
const p = await open(URL + '?auto=hornik&seed=4242&kraj=sever&q=0', { w: 1350, h: 790, dpr: 1, limit: 200000, jenTohle: true });
const dej = (f, ...a) => p.eval(`await (${f.toString()})(...${JSON.stringify(a)})`);
const hra = () => p.until('!!(window.se && se.G && se.G.me && se.S && se.S.cities && !se.G.lock)', 40000);
/** zavře stránku a z titulu se vrátí do rozehrané hry */
const znovu = async () => {
  await p.eval("setTimeout(()=>location.search='',40);1");
  await p.wait(900);
  await p.until("!!document.querySelector('#ti .sw')", 30000);
  await p.eval("document.querySelector('#ti .sw').click();1");
  await p.until("!!document.querySelector('[data-g=go]')", 30000);
  await p.eval("window.bezOken=1;document.querySelector('[data-g=go]').click();1");
  await p.wait(300);
  await p.until('!!(se.G.me && se.S?.cities && !document.querySelector("#ti"))', 30000);
};
/** co má hráč celkem, ať to leží kdekoliv */
const stav = () =>
  dej(() => {
    const S = se.S,
      o = {};
    for (const L of [S.inv, S.store, ...(S.auta || []).map(a => a.nak), ...Object.values(S.cities).map(c => c.sklad || [])])
      for (const s of L) o[s.i] = (o[s.i] || 0) + s.n;
    return {
      mesto: S.city,
      t: Math.round(S.t),
      rub: S.rub,
      veci: JSON.stringify(Object.entries(o).sort()),
      nacestu: !!S.nacestu,
      jede: !!S.nacestu?.jede
    };
  });
const pripravCestu = () =>
  dej(() => {
    const { G, ui } = se,
      S = se.S,
      D = se.cesta.doprava;
    window.bezOken = 1;
    ui.cur && ui.close(true);
    delete S.uvod;
    S.goals.uvod = 1;
    Object.assign(S, { t: 9 * 1440 + 600, hp: 100, food: 95, water: 95, warm: 95, nrg: 95, rub: 900, parta: [], inv: [], nosit: {} });
    S.stats.oci = 9;
    S.oci = { ...S.oci, vuz: 1 };
    const a = { id: 'zk', t: 'uaz', st: 95, up: [], nak: [], kde: S.city };
    S.auta = [a];
    S.store = [
      { i: 'kanystr', n: 60 },
      { i: 'tusonka', n: 40 }
    ];
    const kam = ['inta', 'pecora', 'uchta'].find(m => m !== S.city && D.kmM(S.city, m));
    const c = D.planCesty(G, kam, a);
    // jistá zastávka a nic dalšího
    Object.assign(c, { ne: undefined, neb: 100, led: 0, por: 0, noc: false });
    G.save();
    window.CESTA = c;
    return { od: S.city, kam, den: c.den };
  });
const doPrihody = async () => {
  await p.eval('se.ui.vyjed(window.CESTA);1');
  await p.until("!!document.querySelector('.pri [data-v]')", 40000);
};
try {
  await hra();
  // ————— cesta —————
  let c = await pripravCestu();
  const pred = await stav();
  await doPrihody();
  ok('než se rozhodne, nic se nestalo', !(await stav()).jede);
  await znovu();
  let v = await stav();
  ok('zavřeno před rozhodnutím: pořád doma se vším', v.mesto === c.od && !v.nacestu && v.veci === pred.veci && v.rub === pred.rub, [v, pred]);

  c = await pripravCestu();
  await doPrihody();
  // volba bez boje, která něco stojí nebo dá; na výsledku se ještě nikam nekliká
  const volba = await dej(() => {
    const V = [...document.querySelectorAll('.pri [data-v]:not([data-off])')];
    V[V.length - 1].click();
    return V.length;
  });
  await p.wait(250);
  const po = await stav();
  ok('po rozhodnutí je cesta rozjetá', volba > 0 && po.jede && po.mesto === c.od, po);
  await znovu();
  await p.until(`se.S.city===${JSON.stringify(c.kam)}`, 20000).catch(() => 0);
  v = await stav();
  ok('zavřeno po rozhodnutí: dojelo se', v.mesto === c.kam && !v.nacestu, v);
  ok('čas odpovídá cestě', Math.abs(v.t - po.t - c.den * 1440) < 90, [v.t - po.t, c.den * 1440]);
  ok('co se cestou stalo, zůstalo', v.rub === po.rub, [v.rub, po.rub]);
  const t2 = v.veci;
  await znovu();
  v = await stav();
  ok('podruhé se nejede', v.mesto === c.kam && v.veci === t2 && !v.jede, v);

  // ————— stopy —————
  await dej(() => {
    const { G, ui, T, SPD } = se;
    window.bezOken = 1;
    SPD.sim = true;
    G.fade = f => f();
    ui.busy = async () => true;
    window.volno = () => {
      ui.cur && ui.close(true);
      G.mode = 'volno';
      G.lock = false;
    };
    window.ven = () => {
      volno();
      G.naUlici(G.city.start, 0);
      volno();
      G.units = [];
    };
    window.stopa = id => {
      ven();
      const S = se.S;
      delete S.sl;
      delete S.slk;
      S.hp = 100;
      S.t = 12 * 1440 + 720;
      for (let i = 0; i < 60; i++) if (T.slidy.zaloz(G, id)) return S.sl;
      throw Error('nejde založit stopa ' + id);
    };
    return 1;
  });
  for (const id of ['uhli', 'kolo', 'sane']) {
    const r = await dej(id => {
      const { G, ui, T } = se,
        S = se.S,
        s = stopa(id);
      S.inv = [];
      s.jde = 1;
      s.i = T.slidy.cestouI();
      G.me.at(...s.L[s.i]);
      G.look2();
      ui.place(0.4);
      const b = ui.marks.get('slidav')?.e,
        kolik = () => S.inv.reduce((a, s) => a + s.n, 0) * 1000 + S.xp;
      if (!b) return { ne: 'chybí značka' };
      const x0 = kolik();
      b.click();
      const x1 = kolik();
      b.click();
      b.click();
      return { prvni: x1 - x0, dalsi: kolik() - x1, vz: s.vz };
    }, id);
    ok(`nález u stopy ${id} jde vzít jednou`, r.prvni > 0 && r.dalsi === 0, r);
  }
  const k = await dej(async () => {
    const { G, ui, T } = se,
      S = se.S,
      okna = [],
      puv = ui.situace;
    const s = stopa('uhli');
    s.jde = 1;
    s.i = s.L.length - 1;
    G.me.at(...s.L.at(-1));
    G.look2();
    const xp = S.xp;
    // hráč mezi prací a volbou otevřel batoh
    ui.situace = async v => void okna.push(v.s.id);
    const q = T.slidy.nakonec(G);
    ui.bag();
    for (let i = 0; i < 10; i++) await Promise.resolve();
    const zapis = JSON.stringify(se.S);
    void q;
    ui.situace = puv;
    volno();
    return { zapis, zbyva: !!JSON.parse(zapis).sl || !!JSON.parse(zapis).slk, xp: JSON.parse(zapis).xp - xp };
  });
  ok('konec stopy je v uložené hře, dokud ho hráč nedohraje', k.zbyva, k.xp);
  const k2 = await dej(async zapis => {
    const { G, ui, T } = se,
      okna = [],
      puv = ui.situace;
    volno();
    ui.situace = async v => void okna.push(v.s.id);
    T.nacti(zapis);
    // načtená hra začíná doma; na konec stopy se čeká venku
    ven();
    se.SPD.sim = false;
    const xp = se.S.xp;
    for (let i = 0; i < 60 && !okna.length; i++) {
      volno();
      T.slidy.tikSlidy(G, 0.55);
      await new Promise(r => setTimeout(r, 60));
    }
    ui.situace = puv;
    se.SPD.sim = true;
    volno();
    return { okna, xp: se.S.xp - xp };
  }, k.zapis);
  ok('po načtení volba přijde a zkušenosti ne podruhé', k2.okna.length === 1 && k2.xp === 0, k2);

  // ————— batoh: do plného se zbraň nepřetáhne a v ruce zůstane —————
  for (const plno of [1, 0]) {
    const r = await dej(plno => {
      const { G, ui } = se,
        S = se.S;
      ven();
      const a = { id: 'a1', t: 'uaz', kde: S.city, st: 100, up: [], nak: [] };
      S.auta = [a];
      if (plno) a.nak = [{ i: 'ocel', n: 100000 }];
      S.inv = [];
      S.eq = { zbran: { i: 'samopal', n: 1, q: 0, z: 23 } };
      S.hold = 'zbran';
      ui.bag('a1');
      const z = document.querySelector('.btv [data-s=zbran]'),
        c = document.querySelector('.btv [data-kam=store] .vym');
      if (!z || !c) return { ne: [!!z, !!c] };
      const st = e => {
          const r = e.getBoundingClientRect();
          return { clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 };
        },
        m = (e, t, co, b) => e.dispatchEvent(new PointerEvent(co, { ...st(t), bubbles: true, button: 0, buttons: b, pointerType: 'mouse' }));
      m(z, z, 'pointerdown', 1);
      m(window, c, 'pointermove', 1);
      m(window, c, 'pointerup', 0);
      const o = { ruka: S.eq.zbran?.i, z: S.eq.zbran?.z, auto: a.nak.filter(s => s.i === 'samopal').length, batoh: S.inv.length };
      volno();
      return o;
    }, plno);
    ok(
      plno ? 'plné auto: zbraň zůstala v ruce i s náboji' : 'prázdné auto: zbraň se přeložila',
      plno ? r.ruka === 'samopal' && r.z === 23 && !r.auto && !r.batoh : !r.ruka && r.auto === 1,
      r
    );
  }
  // ————— přerušené tažení: věc zůstane, kde byla, a nic po ní nezbude viset —————
  for (const jak of ['pointercancel', 'blur', 'mimo okno', 'zavreni', 'druhy prst', 'puštění']) {
    const r = await dej(jak => {
      const { ui } = se,
        S = se.S;
      ven();
      const a = { id: 'a1', t: 'uaz', kde: S.city, st: 100, up: [], nak: [] };
      S.auta = [a];
      S.inv = [{ i: 'chleb', n: 2 }];
      S.eq = {};
      ui.bag('a1');
      const z = document.querySelector('.btv .it[data-k="inv:0"]'),
        c = document.querySelector('.btv [data-kam=store] .vym');
      if (!z || !c) return { ne: [!!z, !!c] };
      const m = (e, t, co, b, id = 1) => {
        const r = t.getBoundingClientRect();
        e.dispatchEvent(
          new PointerEvent(co, {
            ...{ clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, bubbles: true },
            ...{ button: 0, buttons: b, pointerType: 'mouse', pointerId: id }
          })
        );
      };
      m(z, z, 'pointerdown', 1);
      m(window, c, 'pointermove', 1);
      const visi = document.querySelectorAll('.vyt').length;
      if (jak === 'pointercancel') m(window, c, 'pointercancel', 0);
      else if (jak === 'blur') window.dispatchEvent(new Event('blur'));
      else if (jak === 'mimo okno') m(window, c, 'pointermove', 0);
      else if (jak === 'zavreni') ui.close();
      else if (jak === 'druhy prst') m(window, c, 'pointerup', 0, 7);
      const zbylo = document.querySelectorAll('.vyt').length,
        cile = document.querySelectorAll('.btv .cil,.btv .tah').length;
      m(window, c, 'pointerup', 0);
      const o = { visi, zbylo, cile, konec: document.querySelectorAll('.vyt').length, auto: a.nak.length, inv: S.inv.length };
      volno();
      return o;
    }, jak);
    // cizí prst tažení neukončí; skutečné puštění věc přeloží
    const jede = jak === 'puštění' || jak === 'druhy prst';
    ok(
      `tažení v batohu, ${jak}: ${jede ? 'věc se přeložila' : 'věc zůstala a nic nevisí'}`,
      r.visi === 1 && !r.konec && (jede ? r.auto === 1 && !r.inv && r.zbylo === 1 : !r.auto && r.inv === 1 && !r.zbylo && !r.cile),
      r
    );
  }
  // ————— pětiletka a přízeň platí hned, ne až po načtení —————
  const plan = await dej(() => {
    const { G } = se,
      S = se.S;
    ven();
    G.load();
    volno();
    const lide = () => [...new Set([...G.units, ...G.street])].filter(u => u.foe && u.st !== 'mrtvy'),
      sila = () => lide().map(u => +(u.k * 1000).toFixed(2)),
      B = [];
    for (let b = 0; b < G.city.blds.length && B.length < 6; b++)
      for (let s = 0; s < 2 && B.length < 6; s++) {
        try {
          const h = G.house(b, s);
          if (h && !h.mine && h.rules?.length) B.push([b, s]);
        } catch {}
      }
    const rady = () => B.map(([b, s]) => [...G.house(b, s).rules].sort().join()),
      sila0 = sila(),
      rady0 = rady();
    S.moc.hacky = ['sila', 'rady'];
    G.srovnejHacky();
    const sila1 = sila(),
      rady1 = rady();
    rady();
    S.moc.hacky = [];
    G.srovnejHacky();
    return { sila0, sila1, sila2: sila(), rady0, rady1, rady2: rady() };
  });
  ok(
    'soupeři na ulici zesílí s plánem a s ním zase zeslábnou',
    plan.sila0.length > 0 &&
      plan.sila0.every((x, i) => Math.abs(plan.sila1[i] / x - 1.2) < 0.001) &&
      plan.sila0.every((x, i) => Math.abs(plan.sila2[i] - x) < 0.1),
    [plan.sila0, plan.sila1, plan.sila2]
  );
  ok(
    'pravidlo navíc přijde i do známých domů a s plánem zmizí',
    plan.rady0.length > 2 && plan.rady1.some((x, i) => x !== plan.rady0[i]) && plan.rady2.join('|') === plan.rady0.join('|'),
    [plan.rady0, plan.rady1, plan.rady2]
  );
  // ————— boty se zouvají jen u cizích lidí —————
  const boty = await dej(() => {
    const { ui } = se,
      S = se.S;
    ven();
    const pred = S.boots;
    document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX', key: 'x', bubbles: true }));
    const venku = S.boots;
    void ui;
    return { pred, venku };
  });
  ok('klávesa X venku boty nesundá', boty.pred === boty.venku, boty);
} catch (e) {
  ok('zkouška doběhla', false, String(e).slice(0, 400));
}
const chyby = p.logs.filter(x => /CHYBA|error/i.test(x));
ok('bez chyb v konzoli', !chyby.length, chyby.slice(0, 3));
await p.close();
console.log(zle ? `✗ dohrání: ${zle} chyb` : 'dohrání v pořádku');
process.exit(zle ? 1 : 0);

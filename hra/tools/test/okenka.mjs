// Malá okénka u věcí ve skutečné hře: bedna, dveře, domovník, vchod, poklop a všechny stroje. Každé se musí vejít na obrazovku,
// nic z něj nesmí čouhat a na všechno se musí dát dojet. V plné bedně se posouvá kolečkem, i když se otevře znovu, a výkup při držení
// tlačítka hlásí, co se opravdu prodalo.
// Pouští se: node tools/build.mjs --robot && node tools/test/okenka.mjs
import { open } from '../drive.mjs';
import fs from 'node:fs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  STROJE = [
    ...fs
      .readFileSync(`${K}/src/data/vyroba.ts`, 'utf8')
      .split('export const STAVBY')[1]
      .split('export const PORADI')[0]
      .matchAll(/^ {2}(\w+): D\(/gm)
  ].map(x => x[1]),
  VEL = [
    [1512, 860],
    [1920, 1000],
    [1280, 640],
    [844, 390],
    [390, 844]
  ];
/** Běží ve hře: změří okénko, které je zrovna otevřené. */
function zmer(co) {
  const e = document.querySelector('#wn .pop2'),
    o = new Set();
  window.OKEN = (window.OKEN || 0) + 1;
  if (!e) return [co + ': neotevřelo se'];
  const r = e.getBoundingClientRect(),
    jm = x => (x.textContent || x.className || x.tagName).toString().trim().slice(0, 26);
  if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)
    o.add(`přesahuje obrazovku ${[r.left, r.top, innerWidth - r.right, innerHeight - r.bottom].map(Math.round)}`);
  for (const x of e.querySelectorAll('*')) {
    if (x.closest('svg') && x.tagName !== 'svg') continue;
    const b = x.getBoundingClientRect(),
      c = getComputedStyle(x);
    if (b.width < 3 || b.height < 3 || c.visibility === 'hidden') continue;
    let s = null;
    for (let a = x.parentElement; a && !s; a = a === e ? null : a.parentElement)
      if (/auto|scroll/.test(getComputedStyle(a).overflowY) && a.scrollHeight > a.clientHeight + 1) s = a;
    const q = (s || e).getBoundingClientRect(),
      k = q.height / ((s || e).offsetHeight || 1),
      nad = (b.top - q.top) / k + (s ? s.scrollTop : 0),
      pod = (b.bottom - q.top) / k + (s ? s.scrollTop : 0);
    if (b.left < q.left - 2 || b.right > q.right + 2) o.add('čouhá do strany: ' + jm(x));
    if (nad < -2 || pod > (s ? s.scrollHeight : e.offsetHeight) + 2) o.add('nedá se na to dojet: ' + jm(x));
  }
  return [...o].slice(0, 3).map(t => `${co}: ${t}`);
}
/** Běží ve hře: podrží pravé tlačítko na věci ve výkupu. Co hra ohlásí, to se muselo opravdu prodat, i když si hráč část nechává doma. */
function drzVykup() {
  const { G, ui, S } = se,
    vady = [],
    puvodni = [S.store, S.inv, S.rub, G.c.min],
    toast = ui.toast,
    cekej = window.setTimeout;
  for (const [ma, necha] of [
    [18, 0],
    [18, 5],
    [40, 7],
    [3, 3]
  ]) {
    ui.cur && ui.close(true);
    G.mode = 'volno';
    G.lock = false;
    S.inv = [];
    S.store = [{ i: 'srot', n: ma }];
    S.rub = 1000;
    G.c.min = necha ? { srot: necha } : {};
    const hlasi = [],
      fronta = [],
      kolik = () => S.store.reduce((a, s) => a + (s.i === 'srot' ? s.n : 0), 0),
      kdo = `výkup ${ma}, nechává ${necha}`;
    ui.trh('vykup');
    ui.toast = t => hlasi.push(t);
    // časovače držení se přehrají hned
    window.setTimeout = (f, t, ...v) => (t >= 40 && t <= 400 && typeof f === 'function' ? (fronta.push(f), -2) : cekej(f, t, ...v));
    try {
      const el = document.querySelector('.vyk .it[data-k]');
      el?.dispatchEvent(new PointerEvent('pointerdown', { button: 2, buttons: 2, bubbles: true }));
      for (let i = 0; i < 80 && fronta.length; i++) fronta.shift()();
      window.dispatchEvent(new PointerEvent('pointerup', { button: 2, bubbles: true }));
    } finally {
      window.setTimeout = cekej;
      ui.toast = toast;
    }
    const ubylo = ma - kolik(),
      rika = +(hlasi.map(t => /×(\d+)/.exec(t)?.[1] || (/: \+/.test(t) ? 1 : 0)).at(-1) || 0);
    if (rika !== ubylo) vady.push(`${kdo}: ohlášeno ${rika}, prodalo se ${ubylo}, ${hlasi}`);
    if (kolik() < necha || (ma > necha && !ubylo)) vady.push(`${kdo}: ve skladu zbylo ${kolik()}`);
    const zpet = document.querySelector('.trh [data-zpet]');
    if (ubylo && !zpet) vady.push(`${kdo}: prodej nejde vzít zpátky`);
    zpet?.click();
    if (kolik() !== ma || Math.abs(S.rub - 1000) > 0.01) vady.push(`${kdo}: po vrácení ${kolik()} kusů a ${S.rub} rublů`);
  }
  ui.close(true);
  [S.store, S.inv, S.rub, G.c.min] = puvodni;
  return vady;
}
/** Běží ve hře: klik v batohu vybere přesně ten kus a „Opravdu?“ platí jen pro zbraň, u které se hráč ptal. */
function presnyKus() {
  const { G, ui, S } = se,
    vady = [],
    puvodni = [S.store, S.inv, S.eq, G.c.stations],
    b = s => document.querySelector(s),
    tahni = s => (b(s) ? (b(s).click(), true) : (vady.push('chybí ' + s), false));
  ui.cur && ui.close(true);
  G.mode = 'volno';
  G.lock = false;
  try {
    const kusy = [
      { i: 'voda', n: 1 },
      { i: 'sekera', n: 1, o: 30 },
      { i: 'nuz', n: 1, up: ['poutko'] },
      { i: 'esus', n: 1, u: ['borsc', '72'] },
      { i: 'nuz', n: 1, jm: 'chirurg' },
      { i: 'sekera', n: 1, m: [['hit', 5]] }
    ];
    S.store = [];
    S.eq = {};
    S.inv = kusy.slice();
    ui.bag('sklad');
    const nazvy = new Set();
    for (const s of kusy) {
      const e = [...document.querySelectorAll('.btv [data-k^="inv:"]')].find(e => e.dataset.i === s.i && shoda(e, s));
      if (!e) {
        vady.push('v batohu není ' + s.i);
        continue;
      }
      e.click();
      nazvy.add(b('.vyd h3')?.textContent);
    }
    if (nazvy.size < 5) vady.push(`šest různých věcí a vybralo se jen: ${[...nazvy]}`);
    ui.close(true);
    // potvrzení se nesmí přenést z jedné zbraně na druhou, ani přes výrobu
    S.eq = { zbran: { i: 'sekera', n: 1, q: 4 } };
    S.inv = [{ i: 'brokovnice', n: 1, q: 1 }];
    G.c.stations = { ...G.c.stations, ponk: 3, zbrojnice: 3 };
    ui.dilna('vybava');
    const jmeno = () => b('.de .nz b')?.textContent,
      tl = () => b('[data-a="roz"]')?.textContent;
    tahni('[data-v="1"]');
    const prvni = jmeno();
    tahni('[data-a="roz"]');
    if (tl() !== 'Opravdu?') vady.push('rozebrání se neptá');
    tahni('[data-v="0"]');
    if (jmeno() === prvni) vady.push('druhá zbraň se nevybrala');
    if (tl() === 'Opravdu?') vady.push('potvrzení platí i pro jinou zbraň');
    tahni('[data-a="roz"]');
    if (!S.eq.zbran && !S.inv.some(s => s.i === 'sekera')) vady.push('jiná zbraň se rozebrala na první klik');
  } finally {
    ui.cur && ui.close(true);
    [S.store, S.inv, S.eq, G.c.stations] = puvodni;
  }
  return vady;
  function shoda(e, s) {
    const d = JSON.parse(e.dataset.dal || '{}');
    return (d.jm || '') === (s.jm || '') && (d.o || 0) === (s.o || 0) && !!d.up === !!s.up && !!d.u === !!s.u && !!e.dataset.mody === !!s.m;
  }
}
/** Běží ve hře: každý, koho drží pán, má nahoře vlastní znamení a klik otevře právě jeho. */
async function vykupne() {
  const { G, ui, S } = se,
    vady = [],
    puvodni = S.pani,
    spust = G.spust;
  ui.cur && ui.close(true);
  G.mode = 'volno';
  G.lock = false;
  try {
    const m = (id, cs) => ({ typ: 'stroj', id, cs, do: G.nid() + 5, m: { k: 'pec', x: 0, z: 0, ry: 0, id: +id, hp: 10 } });
    S.pani = { ...S.pani, sever: { ...S.pani?.sever, ma: [m('71', 'Pec první'), m('72', 'Pec druhá')] } };
    ui.hud();
    // lišta se překreslí s dalším snímkem
    for (let i = 0; i < 60 && !document.querySelector('[data-a="zpet"]'); i++) await new Promise(d => setTimeout(d, 25));
    const L = [...document.querySelectorAll('[data-a="zpet"]')];
    if (L.length !== 2) vady.push(`drží dva stroje, nahoře je ${L.length} znamení`);
    let co;
    G.spust = q => ((co = q.s?.id), true);
    L.forEach((e, i) => {
      co = undefined;
      // hra mezitím běží: co se v ní otevřelo, to s tímhle nesouvisí
      ui.cur && ui.close(true);
      G.mode = 'volno';
      G.lock = false;
      const z = document.querySelectorAll('[data-a="zpet"]')[i] || e;
      z.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
      z.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
      z.click();
      if (co !== 'zpet:7' + (i + 1)) vady.push(`znamení ${i + 1} otevřelo ${co}: ${[G.lock, G.mode, ui.cur, ui.zar.on, ui.st.on, !!z.isConnected]}`);
    });
  } finally {
    G.spust = spust;
    S.pani = puvodni;
    ui.cur && ui.close(true);
    ui.hud();
  }
  return vady;
}
/** Běží ve hře: otevře jedno okénko po druhém. */
async function projdi(STROJE) {
  const { G, ui, S, T } = se,
    vady = [],
    klid = () => {
      ui.cur && ui.close(true);
      G.mode = 'volno';
      G.lock = false;
    },
    zkus = (co, f) => {
      klid();
      try {
        if (f() === 'nic') return;
      } catch (e) {
        vady.push(`${co}: spadlo, ${String(e).slice(0, 90)}`);
        return;
      }
      vady.push(...zmer(co));
    },
    b = G.lvl.boxes.find(b => !G.isStore(b)) || G.lvl.boxes[0],
    veci = n =>
      Object.keys(T.ITEMS)
        .slice(0, n)
        .map((i, k) => ({ i, n: 1 + (k % 4) * 9, q: k % 3, d: 60 }));
  // bedny: prázdná, pár věcí, přesně na výšku, i plná
  for (const n of [0, 1, 5, 12, 20, 28, 36, 80]) zkus('bedna ' + n, () => void ui.loot(b, veci(n), false));
  zkus('mrtvý', () => void ui.loot({ ...b, id: 'u:zk', cs: 'Lupič' }, veci(9), false));
  // cokoliv dlouhého
  for (const n of [2, 9, 30])
    zkus(`seznam ${n}`, () => {
      ui.popAt(
        [G.me.x, 1, G.me.z],
        `<h3>Zkouška</h3><div class="op">${'<button class="o">Zkusit to potichu<small>v noci to jde líp</small></button>'.repeat(n)}</div>`,
        'zk'
      );
    });
  const F = G.floor;
  for (const d of G.lvl.doors.filter(d => d.kind === 'byt').slice(0, 4))
    zkus('dveře', () => (F.flat(d.flat) ? void ui.door(d, F.flat(d.flat)) : 'nic'));
  for (const tbl of ['trezor', 'sejf', 'hrob']) zkus('trezor ' + tbl, () => void ui.trezor({ ...b, tbl, kind: tbl }));
  zkus('zabydlet', () => void ui.settle(F.rooms.find(r => r.flat > 0).flat));
  for (const m of G.yard.y.m.slice(0, 40)) m.hp = Math.max(1, m.hp * 0.4);
  zkus('opravit dvůr', () => void ui.opravVse([G.me.x, 1, G.me.z]));
  klid();
  // stroje: každý druh, poškozený, se vším vyzkoumaným a se skladem, ve kterém je od všeho
  for (const v of T.VYZKUM) if (!S.vyz.includes(v.id)) S.vyz.push(v.id);
  for (const i of Object.keys(T.ITEMS)) if (!T.ITEMS[i].slot && !S.store.some(s => s.i === i)) S.store.push({ i, n: 4 });
  G.exit?.();
  for (let i = 0; i < 400 && (G.floor || G.lock); i++) await new Promise(r => setTimeout(r, 20));
  klid();
  ui.yard();
  for (let i = 0; i < 400 && !ui.st.on; i++) await new Promise(r => setTimeout(r, 20));
  const Y = G.yard;
  Y.y.m.length = 0;
  Y.y.b.length = 0;
  Y.index();
  let bez = [];
  for (const k of STROJE) {
    let m = null;
    for (let z = 2; z < G.city.h - 6 && !m; z += 2)
      for (let x = 2; x < G.city.w - 6 && !m; x += 2) {
        const w = Y.why(k, x, z, 0);
        if (!w) m = Y.put(k, x, z, 0);
      }
    // co chce haldu, vodu nebo stěnu, to se postaví kamkoliv: jde jen o okénko
    m ||= Y.put(k, Math.round(G.city.w / 2), Math.round(G.city.h / 2), 0);
    Y.index();
    if (!Y.rt.get(m)) {
      bez.push(k);
      Y.y.m.length = 0;
      Y.index();
      continue;
    }
    for (const hp of [1, 0.4, 0]) {
      m.hp = hp * Y.hpMax(m);
      const R = Y.recs(m).length;
      for (const rec of R > 1 ? [0, R - 1] : [0]) {
        m.rec = rec;
        zkus(`${k}${hp < 1 ? (hp ? ' poškozený' : ' rozbitý') : ''}`, () => void ui.st.machine(m));
      }
    }
    klid();
    Y.y.m.length = 0;
    Y.index();
  }
  return { vady, bez };
}
let vad = 0,
  oken = 0;
const vada = t => (vad++, console.log('VADA ' + t));
const stav = `(() => {
  const e = document.querySelector('#wn .pop2'); if (!e) return null;
  const g = e.querySelector('.gr'), k = g.getBoundingClientRect(),
    cely = x => { const q = x.getBoundingClientRect(); return q.top >= k.top - 2 && q.bottom <= k.bottom + 2; },
    L = [...e.querySelectorAll('.it')], v = L.filter(cely), p = v.at(-1)?.getBoundingClientRect(),
    tl = [...e.querySelectorAll('[data-l]')].every(x => { const q = x.getBoundingClientRect(); return q.bottom <= innerHeight + 1 && q.top >= k.bottom - 8; });
  return { rol: Math.round(g.scrollTop), konec: Math.round(g.scrollHeight - g.clientHeight), n: L.length, posledni: v.includes(L.at(-1)), tl,
    sirka: Math.round(e.getBoundingClientRect().width), x: k.left + k.width / 2, y: k.top + k.height / 2, p: p && [p.left + p.width / 2, p.top + p.height / 2], bat: se.S.inv.length };
})()`;
await Promise.all(
  [VEL.slice(0, 3), VEL.slice(3)].map(async V => {
    for (const [w, h] of V) {
      const p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&q=0`, { w, h, limit: 100000, jenTohle: true }),
        kde = `${w}×${h} `;
      try {
        await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
        await p.eval(
          `se.S.goals.uvod = 1; window.bezOken = 1; window.bohaty(0.62); se.S.inv.length = 0; se.G.ui.situace = () => Promise.resolve(); se.G.ui.level = () => {}; 1`
        );
        await p.wait(500);
        // plná bedna: otevřít, dojet kolečkem na konec, něco vzít, zavřít a otevřít znovu
        await p.eval(`(() => { const { G, ui, T } = se; ui.cur && ui.close(true); window.LL = Object.keys(T.ITEMS).slice(0, 70).map((i, k) => ({ i, n: 1 + k % 4, q: k % 3, d: 60 }));
          window.BB = G.lvl.boxes.find(b => !G.isStore(b)) || G.lvl.boxes[0]; ui.loot(BB, LL, false); return 1; })()`);
        for (const kolik of ['poprvé', 'znovu']) {
          await p.wait(200);
          let a = await p.eval(stav);
          if (!a) {
            vada(kde + 'plná bedna se neotevřela ' + kolik);
            break;
          }
          if (!a.tl) vada(`${kde}bedna ${kolik}: tlačítka nejsou vidět`);
          if (a.konec < 40) vada(`${kde}bedna ${kolik}: není co posouvat, ${JSON.stringify(a)}`);
          for (let i = 0; i < 40 && a.rol < a.konec - 1; i++) {
            await p.wheel(a.x, a.y, 300);
            await p.wait(40);
            a = await p.eval(stav);
          }
          if (!a.posledni) vada(`${kde}bedna ${kolik}: kolečkem se nedá dojet na poslední věc, ${JSON.stringify(a)}`);
          const pred = a;
          await p.click(...a.p);
          await p.wait(150);
          a = await p.eval(stav);
          if (a?.n !== pred.n - 1 || a.bat <= pred.bat) vada(`${kde}bedna ${kolik}: poslední věc nejde vzít, ${JSON.stringify([pred, a])}`);
          else if (Math.abs(a.rol - Math.min(pred.rol, a.konec)) > 2) vada(`${kde}bedna ${kolik}: po vzetí odskočila, ${pred.rol} → ${a.rol}`);
          else if (a.sirka !== pred.sirka) vada(`${kde}bedna ${kolik}: po vzetí změnila šířku`);
          await p.eval('se.ui.close(true); se.ui.loot(BB, LL, false); 1');
        }
        const o = await p.eval(`await (async () => { ${zmer}; return await (${projdi})(${JSON.stringify(STROJE)}); })()`);
        for (const t of [...new Set(o.vady)]) vada(kde + t);
        for (const f of [drzVykup, presnyKus, vykupne]) for (const t of await p.eval(`await (${f})()`)) vada(kde + t);
        if (o.bez.length > 6) vada(`${kde}bez okénka: ${o.bez}`);
        // dvě velikosti běží naráz: napřed přečíst, pak teprve přičíst
        const kolik = await p.eval('window.OKEN');
        oken += kolik;
        const ch = p.logs.filter(x => /TypeError|ReferenceError|Uncaught/.test(JSON.stringify(x)));
        if (ch.length) vada(kde + 'konzole: ' + JSON.stringify(ch[0]).slice(0, 240));
      } catch (e) {
        vada(kde + 'spadlo: ' + String(e).slice(0, 240));
      } finally {
        await p.close();
      }
    }
  })
);
console.log(`${STROJE.length} druhů strojů, ${oken} okének, ${vad ? vad + ' vad' : 'okénka v pořádku'}`);
process.exit(vad ? 1 : 0);

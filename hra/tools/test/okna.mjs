// Otevře všechna okna hry v různých velikostech obrazovky a hlídá, že se otevřou a že z nich nic nečouhá.
//   node tools/build.mjs --robot && node tools/test/okna.mjs [okno…]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  chci = process.argv.slice(2),
  stavba = 'if (!se.ui.st.on) se.ui.yard();',
  // spousta věcí na jednom místě: seznam se musí posouvat uvnitř okna
  hodne = n => `Object.keys(se.T.ITEMS).slice(0, ${n}).map((i, k) => ({ i, n: 1 + (k % 5) * 7, q: k % 4, d: 80 }))`,
  OKNA = {
    batoh: `se.ui.cmd('bag')`,
    batohplny: `se.S.inv = ${hodne(150)}; se.ui.cmd('bag')`,
    skladplny: `se.S.store = ${hodne(190)}; se.ui.bag('sklad')`,
    truhla: `(() => { const b = se.G.lvl.boxes.find(b => !se.G.isStore(b)); se.G.c.boxes[b.id] = ${hodne(110)}; se.ui.bag(undefined, { id: b.id, cs: b.cs, zem: false, b }); })()`,
    dilna: 'se.ui.dilna()',
    vybava: `se.ui.dilna('vybava')`,
    domov: 'se.ui.base()',
    lide: `se.ui.base('lide')`,
    vchody: `se.ui.base('domy')`,
    // tolik domů, že se do okna nevejdou: seznam se musí posouvat uvnitř okna
    vchodyhodne: `for (const e of se.G.city.entries.slice(0, 14)) se.G.house(e.b, e.sec).mine = true; se.ui.base('domy')`,
    vanice: `se.S.van = { od: se.S.t + 1900, do: se.S.t + 5200, kr: se.G.c.kraj, dal: 1e9, b: [] }; se.T.vanOkno(se.ui)`,
    novydum: `se.ui.base('domy'); document.querySelector('#wn [data-stav]').click()`,
    hrnec: 'se.ui.hrnec()',
    postava: `se.ui.cmd('postava')`,
    uroven: 'se.S.pts = 2; se.ui.level()',
    mesto: `se.ui.map('mesto')`,
    zeme: `se.ui.map('zeme')`,
    moc: `se.ui.cmd('moc')`,
    cas: 'se.ui.rest()',
    zapisnik: `se.ui.cmd('zapisnik')`,
    radio: `se.ui.cmd('radio')`,
    nastaveni: 'se.ui.menu()',
    klavesy: `se.ui.menu(); document.querySelector('#wn [data-kl]').click()`,
    prenes: `se.T.prenosOkno(se.ui, () => 0)`,
    prijmi: `se.T.prenosOkno(se.ui, () => 0, 'sem')`,
    karty: `if (!se.S.parta.length) for (const i of [1, 2, 3]) se.S.parta.push(se.T.novyCrewT(se.T.makeNpc('kz' + i, 30 + i * 9, i % 2 > 0, 'sever').c)); se.T.karty(se.ui)`,
    fotky: `void se.T.fotky(se.ui)`,
    trziste: 'se.ui.trh()',
    vykup: `se.ui.trh('vykup')`,
    zakazky: `se.ui.trh('zakazky')`,
    autoplac: 'se.ui.auta()',
    vrak: `se.ui.auta((se.S.auta || []).filter(a => a.vrak).sort((a, b) => (b.t === 'zil' ? 1 : 0) - (a.t === 'zil' ? 1 : 0))[0]?.id)`,
    // výměna s člověkem: čtyři věci v řadě se nesmí přeskládat, když hráč na některou najede
    vymena: `(() => { const V = ['chleb', 'cukr', 'drat', 'hra', 'pistole', 'lekarnicka', 'tusonka', 'elektronka'].map(i => ({ i, n: 2, q: 1, d: 80 })),
      u = se.G.npc({ id: 'zk', por: 'babka', name: 'Zina', f: true, trait: 'hodny', known: false, mood: 0, goods: structuredClone(V), trader: false, line: '' }, [se.G.me.x + 1, se.G.me.z], [], 0);
      se.ui.trade(u); })()`,
    vymenahodne: `(() => { const u = se.G.npc({ id: 'zk2', por: 'babka', name: 'Zina', f: true, trait: 'hodny', known: false, mood: 0, goods: ${hodne(90)}, trader: false, line: '' }, [se.G.me.x + 1, se.G.me.z], [], 0);
      se.ui.trade(u); })()`,
    nastenka: 'se.ui.board()',
    zpravy: `se.ui.news([...'abcdefgh'].map(x => x.repeat(30)), 'DEN 5')`,
    noc: `(() => { se.noc.nastavTah(se.G.c, 'zhari'); se.noc.prijeli(se.G, false); })()`,
    vchod: `se.ui.captured(Object.keys(se.G.c.houses)[0] || '0/0')`,
    pad: 'se.ui.dead()',
    stavba,
    sablony: stavba + `se.ui.st.cmd('c:sab')`,
    vyzkum: stavba + `se.ui.st.cmd('vy')`,
    prehled: stavba + `se.ui.st.cmd('pr')`,
    rizeni:
      stavba +
      `se.G.yard.y.sig = [{ p: [{ k: 'z', i: 'uhli', o: -1, n: 50, m: 200 }, { k: 'n' }, { k: 's', s: 2 }], h: 1 }]; for (const v of ['cidla', 'prednost', 'velin']) if (!se.S.vyz.includes(v)) se.S.vyz.push(v); se.ui.st.cmd('pr'); setTimeout(() => document.querySelector('[data-t="rizeni"]')?.click(), 60)`,
    stroj: stavba + 'se.ui.st.machine(se.G.yard.y.m[0])'
  };
/** Běží ve stránce: vypíše, co je mimo obrazovku nebo useknuté a nedá se k tomu dorolovat. */
function useknute() {
  const o = new Set(),
    H = innerHeight,
    W = innerWidth;
  for (const w of document.querySelectorAll('#wn .w, #st')) {
    if (!w.offsetWidth) continue;
    const r = w.getBoundingClientRect();
    if (r.bottom > H + 2 || r.top < -2 || r.right > W + 2 || r.left < -2) o.add('okno přesahuje obrazovku');
    // co se posouvá, musí celé ležet v okně, jinak se na konec seznamu nedá dojet
    for (const e of w.querySelectorAll('*')) {
      if (!/auto|scroll/.test(getComputedStyle(e).overflowY) || !e.clientHeight) continue;
      const b = e.getBoundingClientRect();
      let vnor = false;
      for (let a = e.parentElement; a && a !== w.parentElement; a = a.parentElement) vnor ||= /auto|scroll/.test(getComputedStyle(a).overflowY);
      if (!vnor && b.bottom > Math.min(H, r.bottom) + 2)
        o.add(`posuvný seznam přetéká z okna o ${Math.round(b.bottom - Math.min(H, r.bottom))}: ${e.className}`);
    }
    for (const e of w.querySelectorAll('*')) {
      if (e.children.length && !/^(BUTTON|KBD|INPUT)$/.test(e.tagName)) continue;
      const b = e.getBoundingClientRect();
      if (b.width < 3 || b.height < 3 || getComputedStyle(e).visibility === 'hidden') continue;
      let roluje = false,
        skryl = null;
      for (let a = e.parentElement; a && a !== w.parentElement; a = a.parentElement) {
        const c = getComputedStyle(a),
          p = c.overflowX + c.overflowY;
        if (/auto|scroll/.test(p)) {
          roluje = true;
          break;
        }
        const ar = a.getBoundingClientRect();
        if (/hidden|clip/.test(p) && !skryl && (b.top >= ar.bottom - 2 || b.left >= ar.right - 2)) skryl = a;
      }
      const t = String(e.textContent || e.tagName)
          .trim()
          .slice(0, 30),
        karta = e.parentElement.closest('.cd, .pp, .tm, .dk, .slip');
      // co patří na kartu, to z ní nesmí čouhat, ani když se celé okno posouvá
      if (karta && w.contains(karta) && !/absolute|fixed/.test(getComputedStyle(e).position)) {
        const k = karta.getBoundingClientRect();
        let volne = false;
        for (let a = e.parentElement; a && a !== karta.parentElement; a = a.parentElement)
          volne ||=
            /auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX + getComputedStyle(a).overflowY) ||
            /absolute|fixed/.test(getComputedStyle(a).position);
        if (!volne && (b.bottom > k.bottom + 2 || b.right > k.right + 2)) o.add('čouhá z karty: ' + t);
      }
      // text nesmí být useknutý z boku, ani v okně, které se posouvá dolů
      if (t && e.textContent.trim() && getComputedStyle(e).textOverflow !== 'ellipsis')
        for (let a = e.parentElement; a && a !== w.parentElement; a = a.parentElement) {
          const c = getComputedStyle(a);
          if (c.overflowX === 'visible') continue;
          // rozhraní se na velké obrazovce zvětšuje, šířky prvků jsou v původní míře
          const ar = a.getBoundingClientRect(),
            kraj = ar.left + (a.clientLeft + a.clientWidth) * (ar.width / a.offsetWidth);
          if (c.textOverflow !== 'ellipsis' && b.right > kraj + 1.5) o.add(`useknuté zprava o ${Math.round(b.right - kraj)}: ${t}`);
          break;
        }
      if (roluje) continue;
      if (b.bottom > H + 2 || b.right > W + 2 || b.top < -2 || b.left < -2) o.add('mimo obrazovku: ' + t);
      else if (skryl) o.add('useknuté: ' + t);
    }
  }
  return [...o].slice(0, 5);
}
/** Rozložení okna: kde co leží, bez zvětšení věci pod myší. Najetí myší ho nesmí změnit. */
function rozlozeni() {
  const W = [...document.querySelectorAll('#wn > *, .stb, .stj')].filter(e => e.getClientRects().length),
    L = W.flatMap(w => [w, ...w.querySelectorAll('button, .it, .o, [data-tt], tr, li')]).filter(e => e.offsetParent && !e.closest('.tip, svg'));
  return L.slice(0, 900).map(e => [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight].join());
}
/** Pár bodů, kam hráč najede: věci a tlačítka rovnoměrně po celém okně. */
function kamNajet() {
  const L = [...document.querySelectorAll('#wn button, #wn .it, #wn .o, #wn [data-tt], .stb button, .stj button')]
      .map(e => [e, e.getBoundingClientRect()])
      .filter(
        ([e, r]) =>
          r.width > 6 &&
          r.x > 0 &&
          r.y > 0 &&
          r.right < innerWidth &&
          r.bottom < innerHeight &&
          e.contains(document.elementFromPoint(r.x + r.width - 5, r.y + r.height / 2))
      ),
    k = Math.max(1, L.length / 14);
  return Array.from({ length: Math.min(14, L.length) }, (_, i) => L[Math.floor(i * k)]).map(([e, r]) => [
    r.x + r.width - 5,
    r.y + r.height / 2,
    (e.textContent || e.className).trim().slice(0, 24)
  ]);
}
let vad = 0,
  oken = 0;
await Promise.all(
  [
    [1512, 860],
    [1280, 640],
    [1920, 1000]
  ].map(async ([w, h]) => {
    const p = await open(`file://${K}/.tmp/robot.html?auto=hornik&seed=777&q=0`, { w, h, limit: 200000, jenTohle: true }),
      vada = (n, t) => (vad++, console.log(`VADA ${w}×${h} ${n}: ${t}`));
    try {
      await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 40000);
      await p.eval('se.S.goals.uvod = 1; window.bezOken = 1; window.bohaty(0.62); 1');
      await p.wait(900);
      for (const [n, js] of Object.entries(OKNA)) {
        if (chci.length && !chci.includes(n)) continue;
        await p.eval(`(() => { se.ui.close(); if (se.ui.st.on && !${js.startsWith(stavba)}) se.ui.st.cmd('x'); ${js}; return 1 })()`);
        // z domu se na dvůr nejdřív jde, a jak dlouho to trvá, záleží na počítači
        if (js.startsWith(stavba)) await p.until('se.ui.st.on', 8000).catch(() => 0);
        await p.wait(js.startsWith(stavba) || /map/.test(js) ? 800 : 350);
        oken++;
        if (!(await p.eval(js === stavba ? 'se.ui.st.on' : `!!se.ui.cur || se.ui.st.on || !!document.querySelector('.dd, #dead, #wn.on')`)))
          vada(n, 'neotevřelo se');
        for (const t of JSON.parse(await p.eval(`JSON.stringify((${useknute})())`))) vada(n, t);
        const roz = async () => JSON.parse(await p.eval(`JSON.stringify((${rozlozeni})())`)),
          klid = async () => {
            await p.mouse('mouseMoved', 2, h - 2);
            await p.wait(40);
            return roz();
          };
        let A = await klid();
        for (const [x, y, co] of JSON.parse(await p.eval(`JSON.stringify((${kamNajet})())`))) {
          await p.mouse('mouseMoved', x, y);
          await p.wait(30);
          const B = await roz(),
            i = B.findIndex((v, j) => v !== A[j]);
          if (i < 0 && A.length === B.length) continue;
          // čísla v okně žijí i sama od sebe: vada je to, jen když se rozložení po odjetí vrátí
          const C = await klid();
          if (C.join() === A.join()) {
            vada(n, `pod myší na „${co}“ se hýbe: ${A[i]} → ${B[i]}`);
            break;
          }
          A = C;
        }
      }
      for (const t of JSON.parse(await p.eval('JSON.stringify(Object.keys(window.O?.chyby || {}))'))) vada('konzole', t.slice(0, 300));
      for (const t of JSON.parse(await p.eval('JSON.stringify([...(window.chybiIkony || [])])'))) vada('chybí ikona', t);
    } catch (e) {
      vada('spadlo', String(e).slice(0, 300));
    } finally {
      await p.close();
    }
  })
);
console.log(`${oken} oken, ${vad} vad`);
process.exit(vad ? 1 : 0);

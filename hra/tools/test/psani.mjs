// Psaní ve skutečné hře: do každého políčka se opravdu naťukají všechna písmena, číslice i znaky. V políčku musí být všechno,
// a hra se u toho nesmí hnout: žádné okno se neotevře, baterka nezhasne, zbraň se nepřehodí. Hlídá i to, že klik, kterým psaní
// skončí, dopadne na svoje tlačítko a že je jméno uložené.
// Pouští se: node tools/build.mjs --robot && node tools/test/psani.mjs
import { open } from '../drive.mjs';
import fs from 'node:fs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  URL = `file://${K}/.tmp/${process.env.F || 'robot.html'}`;
let zle = 0;
const ok = (co, b, t = '') => (b || zle++, console.log(b ? '  ok   ' : 'CHYBA  ', co, b ? '' : JSON.stringify(t).slice(0, 400)));
const vlak = `(se.S.auta.find(a => a.id === 'psv') || (se.S.auta.push({ id: 'psv', t: 'vlak', kde: se.S.city, st: 90, nak: [], up: [], vag: ['sluzba'] }), se.S.auta.at(-1)))`,
  auto = `(se.S.auta.find(a => a.id === 'psa') || (se.S.auta.push({ id: 'psa', t: 'zil', kde: se.S.city, st: 90, nak: [], up: [] }), se.S.auta.at(-1)))`;
/** políčko: v kterém souboru je, čím se otevře, jak se najde, čím se dá psaní ukončit a kde je pak jméno uložené */
const POLE = {
  'jméno vlaku': [
    'ui/vlak.ts',
    `se.T.vagony(se.ui, ${vlak}, 'nater')`,
    '.vgn input',
    { klik: '.vgn [data-zal=vagony]', po: '!!document.querySelector(".vgn .nab")', jmeno: `${vlak}.jm` }
  ],
  'jméno auta': [
    'ui/garaz.ts',
    `${auto}; se.ui.auta('psa'); document.querySelector('#wn [data-jm]').click()`,
    '.jma input',
    { klik: '#wn [data-nak]', po: `se.ui.cur === 'naklad'`, jmeno: `${auto}.jm` }
  ],
  // jen číslice: písmena se do množství nedostanou, ale ani hru neřídí
  'stálé zásoby vozu': [
    'ui/naklad.ts',
    `${auto}.mit = { hrebiky: 5 }; se.ui.naklad('psa'); document.querySelector('#wn [data-mt]').click()`,
    '#wn [data-mi=hrebiky]',
    { klik: '#wn [data-mt]', po: '!document.querySelector("#wn .nkrs")', jmeno: `String(${auto}.mit?.hrebiky)`, cisla: ['250', '40', '77'] }
  ],
  'hledání v dílně': ['ui/dilna.ts', 'se.ui.dilna()', '#wn .hl input', {}],
  'hledání v batohu': ['ui/batoh.ts', 'se.ui.bag()', '#wn input:not([type=range])', {}],
  'hledání v zápisníku': ['ui/zapisnik.ts', `se.ui.zapisnik('veci')`, '#wn .hl input', {}],
  'hledání známých': ['ui/zapisnik.ts', `se.ui.zapisnik('lide')`, '#wn .hl input', {}],
  'hledání na mapě': ['ui/mapa.ts', `se.ui.map('zeme')`, '.hlm input', {}],
  'přenos hry': ['ui/prenos.ts', `se.T.prenosOkno(se.ui, () => 0, 'sem'); document.querySelector('#wn [data-a=t]').click()`, '#wn textarea', {}],
  'jméno šablony': [
    'ui/stavba.ts',
    `se.S.sablony = [{ cs: 'Pec', w: 2, d: 2, m: [], b: [] }, { cs: 'Druhá', w: 2, d: 2, m: [], b: [] }]; se.ui.st.cmd('c:sab'); se.ui.st.cmd('sj:0')`,
    '#st input.sjm',
    { klik: '#st .sk[data-s="s:1"]', po: 'se.ui.st.sabI === 1', jmeno: 'se.S.sablony[0].cs', stavba: 1 }
  ]
};
// políčko, které tu chybí, by nikdo nehlídal
const vsude = fs
  .readdirSync(`${K}/src`, { recursive: true })
  .filter(f => /\.ts$/.test(f) && !/icons/.test(f))
  .filter(f =>
    /<textarea (?!style)|<input(?![^>]*type="(range|checkbox|radio|file)")[ >]/.test(
      fs.readFileSync(`${K}/src/${f}`, 'utf8').replace(/\$\{[^{}]*\}/g, '')
    )
  )
  .map(f => f.split(path.sep).join('/'))
  .sort();
const znam = [...new Set([...Object.values(POLE).map(q => q[0]), 'ui/pas.ts'])].sort();
ok('zkouška zná všechna políčka ve hře', JSON.stringify(vsude) === JSON.stringify(znam), { vsude, znam });

const VSECHNO = ['Santa', 'abcdefgh', 'ijklmnop', 'qrstuvw', 'xyz 123', '456 789', '0 ?!.-', 'UNIKÁT', 'MHPLJ', 'řška'];
async function naber(p, t) {
  for (const z of t) {
    const pis = /^[a-z]$/i.test(z),
      cis = /^\d$/.test(z),
      key = {
        key: z,
        code: pis ? 'Key' + z.toUpperCase() : cis ? 'Digit' + z : z === ' ' ? 'Space' : '',
        windowsVirtualKeyCode: pis || cis ? z.toUpperCase().charCodeAt(0) : z === ' ' ? 32 : 0
      };
    await p.cmd('Input.dispatchKeyEvent', { type: 'keyDown', ...key, text: z, unmodifiedText: z });
    await p.cmd('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
  }
}
const klav = async (p, k, vk) => {
  for (const type of ['rawKeyDown', 'keyUp']) await p.cmd('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: vk });
};
const otisk = `JSON.stringify([se.ui.cur, se.G.mode, !!se.G.lock, se.ui.st.on, se.ui.st.tool, se.S.lampa, se.S.torch, se.S.ruka, se.S.boty, se.S.pliz, se.S.eq, se.G.me?.pliz, document.body.className, document.querySelectorAll('#wn > *').length])`;
/** Naťuká všechno po kouskách a pokaždé porovná. Vrátí, co nesedělo. */
async function vsechno(p, sel, zmena, cisla) {
  const V = [],
    q = s => p.eval(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); return ${s}; })()`);
  await q('(i.focus(), 1)');
  const pred = zmena ? await p.eval(otisk) : '';
  for (const t of VSECHNO) {
    if (!(await q(`i ? (i.focus(), i.value = '', 1) : 0`))) return [...V, 'políčko zmizelo před „' + t + '“'];
    await naber(p, t);
    const v = await q('i ? [i.value, document.activeElement === i] : null');
    if (!v || v[0] !== (cisla ? t.replace(/\D/g, '').slice(0, 4) : t) || !v[1]) V.push(`„${t}“ → ${JSON.stringify(v)}`);
    const po = zmena ? await p.eval(otisk) : '';
    if (po !== pred) {
      // jen to, co je jinak: celý otisk by se do výpisu nevešel a příčina by nebyla vidět
      const A = JSON.parse(pred),
        B = JSON.parse(po),
        jine = A.map((x, i) => [i, JSON.stringify(x), JSON.stringify(B[i])]).filter(q => q[1] !== q[2]);
      return [...V, `po „${t}“ se hra změnila: ${jine.map(q => `${q[0]}: ${q[1]} → ${q[2]}`).join(' | ')}`];
    }
  }
  return V;
}
const bod = (p, s) =>
  p.eval(
    `(() => { const e = document.querySelector(${JSON.stringify(s)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`
  );
async function hra(jmena) {
  const p = await open(`${URL}?auto=hornik&seed=777&q=0`, { w: 1512, h: 860, limit: 150000, jenTohle: true });
  try {
    await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 60000);
    await p.eval('se.S.goals.uvod = 1; window.bezOken = 1; window.bohaty(0.62); 1');
    await p.wait(600);
    for (const jm of jmena) {
      const [, js, sel, { klik, po, jmeno, stavba, cisla }] = POLE[jm],
        otevri = async () => {
          await p.eval('document.activeElement?.blur(); se.ui.close(); 1');
          if (stavba) {
            await p.eval('se.G.exit(); 1');
            await p.until('!se.G.floor && !se.G.lock', 15000);
            await p.eval('se.ui.st.on || se.ui.yard(); 1');
            await p.until('se.ui.st.on', 9000);
            // zprávy, které přišly mezitím, se zavřou, ať nevyskočí uprostřed psaní
            for (let i = 0; i < 4; i++) (await p.wait(300), await p.eval('se.ui.cur && se.ui.close(); 1'));
          }
          await p.eval(`(() => { ${js}; return 1; })()`);
          await p.until(`!!document.querySelector(${JSON.stringify(sel)})`, 6000);
          await p.wait(250);
        };
      try {
        await otevri();
        const V = await vsechno(p, sel, true, !!cisla);
        ok(`${jm}: všechno se napíše a nic jiného se nestane`, !V.length, V);
        if (stavba) {
          // dvůr pod políčkem vyrábí dál a lišta se překresluje: rozepsané jméno to nesmí smazat
          await otevri();
          await naber(p, 'San');
          await p.eval('se.ui.st.obnov(); 1');
          await p.wait(1100);
          await naber(p, 'ta');
          const v = await p.eval(`document.querySelector(${JSON.stringify(sel)})?.value`);
          ok(`${jm}: rozepsané přežije překreslení lišty`, v === 'Santa', v);
        }
        if (!jmeno) continue;
        // Enter jméno potvrdí, Escape vrátí to, co tam bylo před psaním, a okno zůstane
        for (const [k, vk, t] of [
          ['Enter', 13, cisla?.[0] || 'Santa'],
          ['Escape', 27, cisla?.[1] || 'Nina']
        ]) {
          await otevri();
          const ma = k === 'Enter' ? t : await p.eval(jmeno);
          const okno = await p.eval('[se.ui.cur, se.ui.st.on]+""');
          await p.eval(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.focus(); i.select(); return 1; })()`);
          await naber(p, t);
          await klav(p, k, vk);
          await p.wait(200);
          const v = await p.eval(`[${jmeno}, [se.ui.cur, se.ui.st.on]+'']`);
          ok(`${jm}: ${k} po „${t}“ nechá „${ma}“ a okno zůstane`, v[0] === ma && v[1] === okno, { v, okno });
        }
        // klik rovnou na jiné tlačítko: jméno se uloží a tlačítko se zmáčkne napoprvé
        await otevri();
        await p.eval(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.focus(); i.select(); return 1; })()`);
        const u = cisla?.[2] || 'Unikat';
        await naber(p, u);
        const b = await bod(p, klik);
        await p.click(...b);
        await p.wait(300);
        const v = await p.eval(`[${jmeno}, ${po}]`);
        ok(`${jm}: klik jinam uloží „${u}“ a dopadne napoprvé`, v[0] === u && v[1], v);
      } catch (e) {
        ok(jm + ': doběhlo', false, String(e).slice(0, 300));
      }
    }
    // mimo políčko klávesy fungují dál
    // příhoda, která by zrovna teď přišla, by otevřela svoje okno místo batohu
    await p.eval('se.G.ui.situace = () => Promise.resolve(); se.ui.close(); se.ui.st.on && se.ui.st.cmd("x"); 1');
    await p.wait(400);
    await p.eval('se.ui.cur && se.ui.close(true); 1');
    await naber(p, 'i');
    await p.wait(200);
    ok('mimo políčko klávesa pořád otevře batoh', (await p.eval('se.ui.cur')) === 'bag', await p.eval('[se.ui.cur, se.G.mode]'));
    const L = p.logs.filter(x => /CHYBA|Uncaught|TypeError/.test(x));
    ok('bez chyb v konzoli', !L.length, L.slice(0, 3));
  } finally {
    await p.close();
  }
}
/** Pas nové hry: hra ještě neběží. */
async function pas() {
  const p = await open(`${URL}?q=0`, { w: 1512, h: 860, limit: 100000, jenTohle: true });
  try {
    await p.until('!!document.querySelector("#ti .sw")', 40000);
    await p.eval('window.bezOken = 1; document.querySelector("#ti .sw").click(); 1');
    await p.until('!!document.querySelector("[data-g=new]")', 30000);
    await p.eval('document.querySelector("[data-g=new]").click(); 1');
    await p.until('!!document.querySelector("input.jm")', 30000);
    await p.wait(300);
    const V = await vsechno(p, 'input.jm', true).catch(e => [String(e).slice(0, 200)]);
    ok('jméno v pasu: všechno se napíše a nic jiného se nestane', !V.length, V);
  } catch (e) {
    ok('jméno v pasu: doběhlo', false, String(e).slice(0, 300));
  } finally {
    await p.close();
  }
}
const J = Object.keys(POLE);
await Promise.all([hra(J.slice(0, 4)), hra(J.slice(4)), pas()].map(q => q.catch(e => ok('doběhlo', false, String(e).slice(0, 300)))));
console.log(zle ? `psaní: ${zle} vad` : 'psaní v pořádku');
process.exit(zle ? 1 : 0);

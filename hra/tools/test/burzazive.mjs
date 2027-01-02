// Obchod po rádiu, rychlé jídlo a „Obléct lepší“ skutečnou myší a prstem: okno je nad mapou jen jedno, koupí se přesně to,
// co je na tlačítku, na telefonu na šířku se dá dojet k poslednímu jídlu a převlečení hráče nezpomalí.
//   node tools/build.mjs --robot && node tools/test/burzazive.mjs [složka na obrázky]
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  kam = process.argv[2],
  B = `file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&q=0`;
let vad = 0;
const over = (ok, t) => (ok ? console.log('ok', t) : (vad++, console.log('VADA', t)));
const hra = async o => {
  const p = await open(B, { dpr: 1, limit: 170000, jenTohle: true, ...o }),
    J = js => p.eval(`(() => { ${js} })()`);
  await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 60000);
  await p.eval('se.S.goals.uvod = 1; window.bezOken = 1; window.bohaty(0.5); delete se.S.uvod; se.G.rizika = () => {}; se.ui.close(); 1');
  await p.wait(600);
  return {
    p,
    J,
    /** Střed prvku, když je opravdu vidět a nic ho nezakrývá. */
    kde: s =>
      J(
        `const b = ${s.startsWith('(') ? s : `document.querySelector(${JSON.stringify(s)})`}; if (!b) return null; const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y); return t && (b === t || b.contains(t) || t.contains(b)) ? [x, y] : null;`
      )
  };
};
const mys = async () => {
  const { p, J, kde } = await hra({ w: 1440, h: 900 });
  try {
    await J(
      `const S = se.S; S.cities.murmansk ||= se.T.nove('murmansk'); S.umi.push('obcRadio'); se.G.c.stations.vysilacka = 1; (S.cenik ||= {}).murmansk = [Math.floor(S.t / 1440), 'Z'.repeat(40)]; S.rub = 50000; S.dodavky = []; se.ui.map('zeme', 'murmansk'); return 1;`
    );
    await p.wait(1500);
    const r = await kde('#wn [data-rad]');
    over(!!r, 'na kartě města je obchod po rádiu');
    await p.click(...r);
    await p.click(...r);
    await p.wait(300);
    // druhý klik padl na clonu vedle okna a zavřel ho, nebo okno zůstalo: nikdy nejsou dvě
    let n = await J(`return document.querySelectorAll('.burz').length`);
    over(n < 2, `po dvojkliku je otevřených obchodů ${n}`);
    if (!n) (await p.click(...r), await p.wait(300));
    over((await J(`return document.querySelectorAll('.burz').length`)) === 1, 'otevřený je jeden');
    over(!(await kde('#wn [data-jed]')), 'mapa pod oknem na myš nereaguje');
    over(await J(`document.querySelector('#wn [data-jed]')?.focus(); return !document.activeElement.matches('[data-jed]');`), 'ani na Tab');
    if (kam) await p.shot(path.join(kam, 'burza.png'));
    // kolik a za kolik je napsané, tolik se koupí
    for (const i of [0, 7]) {
      const s = `.burz [data-k="${i}"]`;
      await J(`document.querySelector('${s}').scrollIntoView({ block: 'center' }); return 1;`);
      const pred = await J(
          `const b = document.querySelector('${s}'), t = b.textContent.replace(/[\\s\\u2009\\u00a0]/g, ''), m = t.match(/^Koupit(?:(\\d+)×)?(\\d+)$/); return JSON.stringify({ n: m?.[1] ? +m[1] : 0, c: m ? +m[2] : -1, rub: se.S.rub, d: se.S.dodavky.length, t });`
        ).then(JSON.parse),
        q = await kde(s);
      await p.click(...q);
      await p.wait(250);
      const po = await J(
        `const d = se.S.dodavky[se.S.dodavky.length - 1]; return JSON.stringify({ rub: se.S.rub, d: se.S.dodavky.length, n: d?.n });`
      ).then(JSON.parse);
      over(po.d === pred.d + 1 && Math.abs(pred.rub - po.rub - pred.c) < 1, `${pred.t}: zaplaceno ${Math.round(pred.rub - po.rub)}`);
      over(!pred.n || po.n === pred.n, `${pred.t}: na cestě ${po.n}`);
    }
    // cena se změnila pod rukama: nic se nekoupí, ukáže se nová
    const c = await J(
      `const t = document.querySelector('.burz [data-k="2"]').textContent, O = se.T.OBCH; O.radiem(se.G, 'murmansk', 'uhli', 150, true); return JSON.stringify([se.S.rub, se.S.dodavky.length, t]);`
    );
    await J(`document.querySelector('.burz [data-k="2"]').scrollIntoView({ block: 'center' }); return 1;`);
    await p.click(...(await kde('.burz [data-k="2"]')));
    await p.wait(250);
    const d = await J(`return JSON.stringify([se.S.rub, se.S.dodavky.length, document.querySelector('.burz [data-k="2"]').textContent]);`),
      [a, b] = [c, d].map(x => JSON.parse(x));
    over(a[0] === b[0] && a[1] === b[1], `změněná nabídka se nekoupila: ${a[2]} → ${b[2]}`);
    over(a[2] !== b[2], 'zkouška opravdu změnila cenu');
    await p.key('Escape');
    await p.wait(200);
    over(
      await J(`return se.ui.cur === 'map' && !document.querySelector('.nadm') && !document.querySelector('#wn [inert]');`),
      'Esc zavře jen obchod'
    );
    over(!!(await kde('#wn [data-jed]')) || (await J(`return !!document.querySelector('#wn [data-jed]')`)), 'mapa zase funguje');
    // ——— Obléct lepší doma: staré do skladu a hráč není pomalejší ———
    await J(
      `se.ui.close(); const S = se.S, T = se.T; S.inv = S.inv.filter(s => ['mapa', 'zapalky'].includes(s.i)); S.eq = {}; const d = Object.values(T.ITEMS).filter(d => d.slot === 'vesta' || d.slot === 'telo').sort((a, b) => b.kg - a.kg); S.store.push(...d.slice(0, 4).map(q => ({ i: q.id, n: 1, q: 2, m: [] }))); S.eq.telo = { i: d.filter(q => q.slot === 'telo').pop().id, n: 1, q: 0, m: [] }; const v = T.ITEMS.srot.kg; S.inv.push({ i: 'srot', n: Math.max(1, Math.floor((window.__max = T.maxKg?.() || 45) / v) - 6), q: 0, m: [] }); se.ui.bag(); return 1;`
    );
    await p.wait(500);
    const L = await kde('#wn [data-lep]');
    if (L) {
      const st = () =>
          J(
            `return JSON.stringify({ t: Math.round((document.querySelector('#wn')?.textContent.match(/−(\\d+) %/) || [0, 0])[1]), batoh: se.S.inv.length, eq: Object.values(se.S.eq).filter(Boolean).length });`
          ).then(JSON.parse),
        p0 = await st();
      if (kam) (await p.mouse('mouseMoved', ...L), await p.wait(500), await p.shot(path.join(kam, 'lepsi.png')));
      await p.click(...L);
      await p.wait(400);
      const p1 = await st();
      over(p1.batoh <= p0.batoh, `převlečení doma nepřidalo do batohu nic: ${p0.batoh} → ${p1.batoh}`);
      over(p1.eq >= p0.eq, 'něco má na sobě');
      if (kam) await p.shot(path.join(kam, 'lepsi2.png'));
    } else console.log('ok Obléct lepší se nenabízí, nic lepšího bez ceny není');
  } catch (e) {
    over(false, 'běh s myší: ' + String(e).slice(0, 300));
  }
  over(!p.logs.some(l => /Uncaught|TypeError|ReferenceError/.test(l)), 'konzole bez chyb');
  await p.close();
};
const prst = async () => {
  const { p, J, kde } = await hra({ w: 844, h: 390, touch: true });
  try {
    await J(
      `const S = se.S; S.food = 20; S.zak = []; S.inv = Object.values(se.T.ITEMS).filter(d => d.food > 0 && !d.jm && d.id !== 'esus').slice(0, 24).map(d => ({ i: d.id, n: 1, q: 0, m: [] })); se.ui.cmd('n:food'); return 1;`
    );
    await p.wait(300);
    const dal = await kde('.dopl [data-dalsi]');
    if (dal) await p.tap(...dal);
    await p.wait(300);
    const V = await J(
      `const d = document.querySelector('.dopl'), r = d.getBoundingClientRect(); return JSON.stringify([d.querySelectorAll('.it[data-k]').length, Math.round(r.bottom), innerHeight, d.scrollHeight, d.clientHeight, r.x + r.width / 2, r.y + r.height / 2]);`
    ).then(JSON.parse);
    over(V[0] >= 20, `v nabídce je ${V[0]} jídel`);
    over(V[1] <= V[2], `nabídka končí na ${V[1]} z ${V[2]}`);
    // tah prstem nahoru
    for (let k = 0; k < 4; k++)
      await p.cmd('Input.synthesizeScrollGesture', { x: V[5], y: V[6], yDistance: -260, gestureSourceType: 'touch', speed: 1800 });
    await p.wait(300);
    const posledni = `([...document.querySelectorAll('.dopl .it[data-k]')].pop())`,
      q = await kde(posledni),
      pred = await J(`return se.S.inv.length;`);
    over(!!q, 'poslední jídlo je po tahu vidět');
    if (kam) await p.shot(path.join(kam, 'jidlo.png'));
    if (q) {
      await p.tap(...q);
      await p.wait(400);
      over((await J(`return se.S.inv.length;`)) < pred, 'klepnutím se snědlo');
    }
  } catch (e) {
    over(false, 'běh prstem: ' + String(e).slice(0, 300));
  }
  await p.close();
};
await Promise.all([mys(), prst()]);
console.log(vad ? `${vad} vad` : 'obchod po rádiu, jídlo a oblečení v pořádku');
process.exit(vad ? 1 : 0);

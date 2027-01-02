// Kdo si z okna odskočí pro informaci, vrátí se tam, kde byl, a s tím, co měl rozdělané. Křížek zavře obojí.
// A k tomu: z Domova se dá ke svým domům dojít i doběhnout, a rámeček kolem ikony svítí jen tomu, kdo vybírá Tabem.
//   node tools/build.mjs --robot && node tools/test/odskok.mjs
import { open } from '../drive.mjs';
import path from 'node:path';
const K = path.join(import.meta.dirname, '../..'),
  p = await open(`file://${K}/.tmp/${process.env.F || 'robot.html'}?auto=hornik&seed=777&q=0`, {
    w: 1440,
    h: 900,
    dpr: 1,
    limit: 170000,
    jenTohle: true
  });
let vad = 0;
const over = (ok, t) => (ok ? console.log('ok', t) : (vad++, console.log('VADA', t))),
  J = js => p.eval(`(() => { ${js} })()`),
  cur = () => p.eval('se.ui.cur'),
  esc = async () => (await p.key('Escape'), p.wait(120)),
  klik = async s => {
    const ok = await J(`const b = document.querySelector(${JSON.stringify('#wn ' + s)}); if (!b) return 0; b.click(); return 1;`);
    await p.wait(120);
    return ok;
  };
try {
  await p.until('!!(window.bohaty && window.se && se.G && se.G.me && !se.G.lock)', 60000);
  await p.eval('se.S.goals.uvod = 1; window.bezOken = 1; se.G.rizika = () => {}; se.S.t = 1440 * 3 + 720; 1');
  await p.wait(300);

  // ——— tržiště: kam, kolik a co jde vrátit, to po radě zůstane ———
  // kdyby město mělo všeho dost, rada by se neukázala: sklad vybereme
  await J(
    `const q = se.T.OBCH.svaz(); q.s.fill(0); q.j.length = 0; se.S.rub = 9000; se.ui.close(); se.S.inv = [se.T.kusy('latka', 4)]; se.ui.trh('vykup'); return 1;`
  );
  await p.wait(200);
  await klik('.vyk .it[data-k]');
  over(await J(`return !!document.querySelector('#wn [data-zpet]');`), 'po prodeji jde vrátit');
  await klik('[data-t="zbozi"]');
  await klik('[data-kam="batoh"]');
  await klik('[data-kr="0"]');
  const stav = () =>
    J(
      `const e = document.querySelector('#wn .trh'); return e && [e.querySelector('[data-kam].on')?.dataset.kam, e.querySelector('[data-kr].on')?.dataset.kr, Math.round(e.querySelector('.lst').scrollTop), !!e.querySelector('[data-zpet]')].join('|');`
    );
  await J(`document.querySelector('#wn .lst').scrollTop = 90; return 1;`);
  const pred = await stav();
  over(await klik('[data-odj]'), 'na trhu je u něčeho rada, odkud to brát');
  over((await cur()) === 'odjinud', 'rada se otevřela: ' + (await cur()));
  await esc();
  over((await cur()) === 'trh' && (await stav()) === pred, `trh po návratu: ${await stav()}, předtím ${pred}`);
  await klik('[data-odj]');
  await klik('.zpt');
  over((await cur()) === 'trh' && (await stav()) === pred, 'šipka vrací stejně jako Esc');
  await klik('[data-t="vykup"]');
  over(await J(`return !!document.querySelector('#wn [data-zpet]');`), 'prodej jde vrátit i po návratu z rady');
  await klik('[data-t="zbozi"]');
  await klik('[data-odj]');
  await klik('.ib.x');
  over((await cur()) === '' && (await p.eval('se.G.mode')) === 'volno', 'křížek zavřel obojí: ' + (await cur()));
  over(!(await p.eval(`document.querySelectorAll('.odlz').length`)), 'po zavření nezůstalo schované okno');

  await p.eval('window.bohaty(0.62); 1');
  await p.wait(700);

  // ——— dílna: z receptu na surovinu a krok po kroku zpátky ———
  const rec = await J(`const R = se.T.RECEPTY.filter(r => !r.plan && r.need.some(n => se.T.RECEPTY.some(q => q.out === n[0]))); return R[0].id;`);
  await J(`se.ui.dilna('vyrob', undefined, undefined, ${JSON.stringify(rec)}); return 1;`);
  await p.wait(150);
  const jm = () => J(`return document.querySelector('#wn .de .nz b')?.textContent || '';`),
    puv = await jm();
  let skok = 0;
  for (let i = 0; i < 5 && !skok; i++) {
    const n = await J(`const L = [...document.querySelectorAll('#wn [data-kde]')]; if (!L[${i}]) return 0; L[${i}].click(); return 1;`);
    if (!n) break;
    await p.wait(80);
    skok = await klik('[data-na]');
  }
  over(skok && (await jm()) !== puv, `skok na recept suroviny: ${puv} → ${await jm()}`);
  await esc();
  over((await cur()) === 'dilna' && (await jm()) === puv, `Esc vrátil recept ${puv}: ${await jm()}`);
  await esc();
  over((await cur()) === '', 'další Esc dílnu zavřel');

  // ——— zápisník, nastavení, domov, batoh ———
  await J(`se.ui.zapisnik('veci'); return 1;`);
  await p.wait(150);
  const nr = await J(
    `for (const k of [...document.querySelectorAll('#wn [data-v]')].map(v => v.dataset.v)) { document.querySelector('#wn [data-v="' + k + '"]')?.click(); if (document.querySelector('#wn [data-rec]')) return k; } return '';`
  );
  const vec = () => J(`return document.querySelector('#wn .vm .on')?.dataset.v || '';`);
  over(nr && (await klik('[data-rec]')) && (await cur()) === 'dilna', 'ze zápisníku do dílny: ' + nr);
  await esc();
  over((await cur()) === 'zapisnik' && (await vec()) === nr, `zpátky u věci ${nr}: ${await vec()}`);
  await esc();
  await J(`se.ui.menu(); return 1;`);
  await p.wait(100);
  await klik('[data-kl]');
  over((await cur()) === 'klavesy', 'z nastavení klávesy');
  await esc();
  over((await cur()) === 'menu', 'zpátky v nastavení: ' + (await cur()));
  await esc();
  await J(`se.ui.bag(); return 1;`);
  await p.wait(300);
  let zbran = 0;
  for (let i = 0; i < 24 && !zbran; i++) {
    const b = await J(
      `const v = document.querySelectorAll('#wn .btl .it[data-k]')[${i}]; if (!v) return 0; const r = v.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2];`
    );
    if (!b) break;
    await p.click(...b);
    await p.wait(60);
    zbran = await J(`return document.querySelector('#wn [data-x="upr"],#wn [data-x="opr"]') ? 1 : 0;`);
  }
  if (zbran) {
    const det = () => J(`return document.querySelector('#wn .btv h3')?.textContent || '';`),
      d0 = await det();
    await klik('[data-x="upr"],#wn [data-x="opr"]');
    over((await cur()) === 'dilna', 'z batohu do dílny');
    await esc();
    over((await cur()) === 'bag' && (await det()) === d0, `zpátky v batohu u téže věci (${d0})`);
    await esc();
  } else over(0, 'v batohu není co upravit');

  // ——— zápisník: po návratu z receptu je vybraná věc pořád na očích, ať byla v seznamu kdekoli ———
  await J(`se.S.znam = Object.keys(se.T.ITEMS); se.ui.zapisnik('veci'); return 1;`);
  await p.wait(250);
  const kde = () =>
    J(
      `const v = document.querySelector('#wn .zapi [data-v].on'), l = v && [...document.querySelectorAll('#wn .zapi *')].find(e => e.contains(v) && e.scrollHeight > e.clientHeight + 4 && getComputedStyle(e).overflowY !== 'visible');
      if (!v || !l) return ''; const a = v.getBoundingClientRect(), b = l.getBoundingClientRect();
      return v.dataset.v + '|' + Math.round(l.scrollTop) + '|' + (a.top >= b.top - 2 && a.bottom <= b.bottom + 2 ? 'vidět' : 'mimo');`
    );
  // věci od konce seznamu, ke kterým vede recept
  const veci = await J(
    `const r = new Set(se.T.RECEPTY.map(q => q.out)); return [...document.querySelectorAll('#wn .zapi [data-v]')].map(e => e.dataset.v).filter(i => r.has(i)).reverse().filter((_, i) => i % 9 === 0).slice(0, 5);`
  );
  let vratil = 0;
  for (const i of veci) {
    await J(`const b = document.querySelector('#wn .zapi [data-v="${i}"]'); b.scrollIntoView({ block: 'center' }); b.click(); return 1;`);
    await p.wait(120);
    const pred = await kde();
    if (!pred || !(await klik('.zapi [data-rec]'))) continue;
    over((await cur()) !== 'zapisnik', `${i}: recept otevřel dílnu (${await cur()})`);
    await klik('.zpt');
    await p.wait(120);
    vratil++;
    over(
      (await cur()) === 'zapisnik' && (await kde()) === pred && pred.endsWith('vidět'),
      `zápisník, ${i}: předtím ${pred}, po návratu ${await kde()}`
    );
  }
  over(vratil >= 3, `zápisník: vyzkoušeno návratů ${vratil}`);
  await esc();

  // ——— mapa klávesnicí: Enter a mezerník stisknou to, co je vybrané Tabem, a nic jiného ———
  for (const klavesa of ['Enter', ' ']) {
    await J(
      `const S = se.S; S.stats.mapa = 1; S.auta = [{ id: 'm1', kde: S.city, t: 'uaz', nak: [se.T.kusy('kanystr', 16)], st: 100, up: [] }]; S.inv = [se.T.kusy('tusonka', 12)]; S.food = S.water = S.nrg = 90;
      window.zMesta = S.city; se.ui.map('zeme', Object.keys(S.cities).find(c => c !== S.city) || 'inta'); return 1;`
    );
    const jde = await p.until(`!!document.querySelector('#wn [data-jed]:not([disabled])')`, 6000).then(
      () => 1,
      () => 0
    );
    over(jde, 'na kartě města jde vyjet');
    let k = 0;
    while (k++ < 60 && !(await J(`return !!document.activeElement?.matches('#wn .ib.x');`))) await p.key('Tab');
    over(k < 60, `Tabem se došlo na křížek (${k})`);
    await p.key(klavesa);
    await p.wait(300);
    const po = await J(`return [se.ui.cur, se.S.city === window.zMesta, !!se.S.nacestu, se.S.auta[0].nak.reduce((a, s) => a + s.n, 0)];`);
    over(!po[0] && po[1] && !po[2] && po[3] === 16, `${klavesa === ' ' ? 'mezerník' : klavesa} na křížku mapu zavřel a nikam se nejelo: ${po}`);
    await esc();
    await J(`se.ui.close(); return 1;`);
  }

  // ——— F1 nad oknem ho nezahodí ———
  await J(`se.ui.zapisnik('kronika'); return 1;`);
  await p.key('F1');
  await p.wait(100);
  over((await cur()) === 'klavesy', 'F1 nad zápisníkem');
  await esc();
  over((await cur()) === 'zapisnik', 'po F1 zpátky v zápisníku: ' + (await cur()));
  await esc();

  // ——— rámeček: po myši nesvítí ani s klávesou, s Tabem ano ———
  await J(`se.ui.menu(); const b = document.querySelector('#wn [data-kl]'); b.focus(); return 1;`);
  await p.mouse('mousePressed', 3, 3);
  await p.mouse('mouseReleased', 3, 3);
  await J(`se.ui.close(); se.ui.menu(); document.querySelector('#wn [data-kl]').focus({ focusVisible: true }); return 1;`);
  const ram = () => J(`return getComputedStyle(document.activeElement).outlineStyle + '|' + document.activeElement.matches(':focus-visible');`);
  over((await ram()).startsWith('none'), 'po myši bez rámečku: ' + (await ram()));
  await p.key('Tab');
  await p.wait(80);
  over(/^solid\|true/.test(await ram()), 'po Tabu s rámečkem: ' + (await ram()));
  await esc();

  // ——— Domov → Domy: dojít a doběhnout ———
  await J(
    `const G = se.G; G.alarm = () => {}; for (const u of G.units.filter(u => u.foe)) u.hp = 0; G.units = G.units.filter(u => !u.foe); return G.units.length;`
  );
  const dum =
    await J(`const G = se.G, e = G.city.entries.filter(e => e.b !== G.c.base.b && G.city.lvl.path(G.city.entries.find(q => q.b === G.c.base.b && q.sec === G.c.base.sec).out, e.out, { near: false })?.length)[0];
    G.c.houses[e.b + '/' + e.sec] = { rules: [], known: true, ...G.c.houses[e.b + '/' + e.sec], klid: 90, mine: true }; se.S.nrg = 90;
    se.ui.base('domy'); return e.b + '/' + e.sec;`);
  await p.wait(250);
  const tl = await J(
    `return [...document.querySelectorAll('#wn [data-karta]')].map(k => k.dataset.karta + ':' + k.querySelectorAll('[data-tam]').length).join(' ');`
  );
  over(tl.includes(dum + ':2'), `u cizího domu je Dojít i Běžet: ${tl}`);
  const doma = await p.eval(`se.G.c.base.b + '/' + se.G.c.base.sec`);
  over(tl.includes(doma + ':0'), 'u domu, ve kterém stojí, cesta není');
  if (process.argv[2]) await p.shot(process.argv[2] + '/domy.png');
  await klik(`[data-karta="${dum}"] [data-tam="1"]`);
  over((await cur()) === '', 'klik okno zavře');
  await p.eval('window.bezOken = 0; 1');
  const dosel = await p.until(`!!se.G.floor && se.G.floor.b.id + '/' + se.G.floor.sec === '${dum}'`, 30000).then(
    () => 1,
    () => 0
  );
  over(
    dosel,
    `doběhl do domu ${dum}: ` +
      (await p.eval(`se.G.floor ? se.G.floor.b.id + '/' + se.G.floor.sec : 'ulice ' + se.G.me.x + ',' + se.G.me.z + ' ' + se.ui.cur`))
  );
  const chyby = p.logs.filter(l => /error|CHYBA|Uncaught/i.test(l));
  over(!chyby.length, 'konzole: ' + chyby.slice(0, 3).join(' | ').slice(0, 300));
} finally {
  await p.close();
}
console.log(vad ? `odskok: ${vad} vad` : 'návraty z oken v pořádku');
process.exit(vad ? 1 : 0);

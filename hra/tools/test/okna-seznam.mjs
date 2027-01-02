// Všechna okna hry a čím se otevřou. Berou si je zkoušky, které musí projít každé z nich.
export const stavba = 'if (!se.ui.st.on) se.ui.yard();',
  // spousta věcí na jednom místě: seznam se musí posouvat uvnitř okna
  hodne = n => `Object.keys(se.T.ITEMS).slice(0, ${n}).map((i, k) => ({ i, n: 1 + (k % 5) * 7, q: k % 4, d: 80 }))`;
/** Zaběhnutý krám s plnými regály, objednávkou a dlužníky. */
const KRAM = `se.S.kram = { m: se.G.c.id, p: [se.G.city.start[0], se.G.city.start[1], 0], l: 3, jm: 'ПРОДУКТЫ', b: 0, Z: ${hodne(60)}, c: {}, d: { uhli: 20 }, t: se.S.t, pov: 74, D: [[1, 120, 9], [2, 340, 14], [3, 210, 11]], dn: [3, 120, 1, 0], den: Math.floor(se.S.t / 1440), ch: {}, pr: {}, ob: [{ i: 'caj', n: 4, c: 60, do: Math.floor(se.S.t / 1440) + 2, kdo: 'Lovec', por: '' }], dl: [{ c: 40, den: Math.floor(se.S.t / 1440) + 2, kdo: 'Tkadlena', ok: true }] };`;
/** Pět vozů před domem, první naložený. */
const VOZY = `se.S.auta = ['uaz', 'ural', 'ziguli', 'kolo', 'sane'].map((t, i) => ({ id: 'o' + (i + 1), t, kde: se.S.city, st: 100, up: [], nak: i ? [] : [{ i: 'jod', n: 2 }, { i: 'obvaz', n: 4 }, { i: 'chleb', n: 3 }] }));`;
export const OKNA = {
  batoh: `se.ui.cmd('bag')`,
  batohplny: `se.S.inv = ${hodne(150)}; se.ui.cmd('bag')`,
  skladplny: `se.S.store = ${hodne(190)}; se.ui.bag('sklad')`,
  truhla: `(() => { const b = se.G.lvl.boxes.find(b => !se.G.isStore(b)); se.G.c.boxes[b.id] = ${hodne(110)}; se.ui.bag(undefined, { id: b.id, cs: b.cs, zem: false, b }); })()`,
  dilna: 'se.ui.dilna()',
  vybava: `se.ui.dilna('vybava')`,
  // dva výtisky vedle sebe, na mobilu pod sebou; pod nimi adresa a tlačítko
  noviny: `(() => { const c = se.G.city, e = c.entries.find(e => c.blds[e.b].floors > 2 && c.blds[e.b].tpl); se.S.vyd = { m: se.G.c.id, a: 'x', r: 3, k: 1, o: e.b + '/' + e.sec + '/1/1', p: [0, 0, 0, 0, 0], dv: 'x' }; se.ui.vydani(2); })()`,
  novinyjedny: `(() => { const c = se.G.city, e = c.entries.find(e => c.blds[e.b].floors > 2 && c.blds[e.b].tpl); se.S.vyd = { m: se.G.c.id, a: 'x', r: 3, k: 4, o: e.b + '/' + e.sec + '/1/1', p: [0, 0, 0, 0, 0], dv: 'x' }; se.ui.vydani(3); })()`,
  // první snímek s kroužkem a všemi třemi tlačítky
  snimek: `se.S.sni = { d: 61, sv: ['vorkuta', 'omsk'], dom: 'vorkuta' }, (se.S.svit ||= {}).bratsk = 1, (se.S.kasym = { m: 'karaganda~n.orbita', o: 1 }), se.ui.snimek('prvni')`,
  domov: 'se.ui.base()',
  lide: `se.ui.base('lide')`,
  vchody: `se.ui.base('domy')`,
  // tolik domů, že se do okna nevejdou: seznam se musí posouvat uvnitř okna
  vchodyhodne: `for (const e of se.G.city.entries.slice(0, 14)) se.G.house(e.b, e.sec).mine = true; se.ui.base('domy')`,
  vchodypravidla: `se.G.city.entries.slice(0, 9).forEach((e, i) => Object.assign(se.G.house(e.b, e.sec), { mine: true, my: ['ucit', 'ucit', 'topit', 'zbran', undefined, 'hledat', 'nekrast', 'delit', 'ucit'][i] })); delete se.G.c.prav; se.ui.base('domy')`,
  vanice: `se.S.van = { od: se.S.t + 1900, do: se.S.t + 5200, kr: se.G.c.kraj, dal: 1e9, b: [] }; se.T.vanOkno(se.ui)`,
  novydum: `se.ui.base('domy'); document.querySelector('#wn [data-stav]').click()`,
  hrnec: 'se.ui.hrnec()',
  postava: `se.ui.cmd('postava')`,
  // co postava umí dohromady: dva sloupce čísel, která se na telefonu nesmí potkat
  coumi: `se.ui.cmd('postava'); document.querySelector('#wn [data-x="pre"]').click()`,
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
  // pět vozů, kam nakládat, a k tomu pevná cena: na zboží musí zbýt místo
  trzistevozy: `${VOZY} if (!se.S.umi.includes('obcPevna')) se.S.umi.push('obcPevna'); delete se.S.pevna; se.ui.trh()`,
  // víc vozů u domu a vybraný druh: jména vozů i obě tlačítka se musí vejít
  batohvuz: `${VOZY} se.ui.bag('o1'); document.querySelector('#wn .vyhl [data-c="leky"]').click()`,
  vykup: `se.ui.trh('vykup')`,
  zakazky: `se.ui.trh('zakazky')`,
  autoplac: 'se.ui.auta()',
  vrak: `se.ui.auta((se.S.auta || []).filter(a => a.vrak).sort((a, b) => (b.t === 'zil' ? 1 : 0) - (a.t === 'zil' ? 1 : 0))[0]?.id)`,
  // výměna s člověkem: čtyři věci v řadě se nesmí přeskládat, když hráč na některou najede
  vymena: `(() => { const V = ['chleb', 'cukr', 'drat', 'hra', 'pistole', 'lekarnicka', 'tusonka', 'elektronka'].map(i => ({ i, n: 2, q: 1, d: 80 })),
      u = se.G.npc({ id: 'zk', por: 'babka', name: 'Zina', f: true, trait: 'hodny', known: false, mood: 0, lvl: 2, thr: 0, hot: {}, goods: structuredClone(V), trader: false, line: '' }, [se.G.me.x + 1, se.G.me.z], [], 0);
      se.ui.trade(u); })()`,
  vymenahodne: `(() => { const u = se.G.npc({ id: 'zk2', por: 'babka', name: 'Zina', f: true, trait: 'hodny', known: false, mood: 0, lvl: 2, thr: 0, hot: {}, goods: ${hodne(90)}, trader: false, line: '' }, [se.G.me.x + 1, se.G.me.z], [], 0);
      se.ui.trade(u); })()`,
  nastenka: 'se.ui.board()',
  zpravy: `se.ui.news([...'abcdefgh'].map(x => x.repeat(30)), 'DEN 5')`,
  noc: `(() => { se.noc.nastavTah(se.G.c, 'zhari'); se.noc.prijeli(se.G, false); })()`,
  vchod: `se.ui.captured(Object.keys(se.G.c.houses)[0] || '0/0')`,
  pad: 'se.ui.dead()',
  // rozbalená nabídka jídla: dvacet čtyři druhů, a i na poslední se dá dosáhnout
  jidlo: `se.S.food = 20; se.S.inv = Object.values(se.T.ITEMS).filter(d => d.food > 0 && !d.jm && d.id !== 'esus').slice(0, 24).map(d => ({ i: d.id, n: 1 })); se.ui.cmd('n:food'); document.querySelector('#wn [data-dalsi]')?.click()`,
  // obchod po rádiu nad mapou a nový domov ve městě, kde už hráč byl
  burza: `(() => { const S = se.S; S.cities.murmansk ||= se.T.nove('murmansk'); S.umi.push('obcRadio'); se.G.c.stations.vysilacka = 1; (S.cenik ||= {}).murmansk ||= [Math.floor(S.t / 1440), 'Z'.repeat(40)]; S.rub = 20000; se.ui.map('zeme', 'murmansk'); let n = 0; const t = setInterval(() => { const b = document.querySelector('#wn [data-rad]'); if (b) b.click(); if (b || ++n > 40) clearInterval(t); }, 30); })()`,
  // krám: ještě nepostavený, plné regály, kniha s dluhy a štít
  kramnovy: `delete se.S.kram; se.ui.cmd('kram')`,
  kram: `${KRAM} se.ui.cmd('kram')`,
  kramkniha: `${KRAM} se.ui.cmd('kram'); document.querySelectorAll('#wn .kxo [data-t]')[1]?.click()`,
  kramstit: `${KRAM} se.ui.cmd('kram'); document.querySelectorAll('#wn .kxo [data-t]')[2]?.click()`,
  novydomov: `(() => { se.S.cities.murmansk ||= se.T.nove('murmansk'); se.ui.novyDomov('murmansk'); })()`,
  stavba,
  sablony: stavba + `se.ui.st.cmd('c:sab')`,
  vyzkum: stavba + `se.ui.st.cmd('vy')`,
  prehled: stavba + `se.ui.st.cmd('pr')`,
  rizeni:
    stavba +
    `se.G.yard.y.sig = [{ p: [{ k: 'z', i: 'uhli', o: -1, n: 50, m: 200 }, { k: 'n' }, { k: 's', s: 2 }], h: 1 }]; for (const v of ['cidla', 'prednost', 'velin']) if (!se.S.vyz.includes(v)) se.S.vyz.push(v); se.ui.st.cmd('pr'); setTimeout(() => document.querySelector('[data-t="rizeni"]')?.click(), 60)`,
  stroj: stavba + 'se.ui.st.machine(se.G.yard.y.m[0])'
};

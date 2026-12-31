// POZOR, PROZRAZUJE: co hra slíbí, to je pak doopravdy vidět a cítit. Palandy rozsvítí tolik oken, kolik jich přibude v počítadle,
// ústřední topení hřeje celý vchod, zachráněný umí své řemeslo, parťák hráče kryje i s puškou a plánek ukazuje záření tam, kde je.
// node tools/test/spust.mjs rovnou
import fs from 'node:fs';
import { boj, konec, nova, over, presun, umi } from './svet';
import { it, S, temp, tokTepla, type St } from '../../src/core/state';
import { KRAJ } from '../../src/data/kraje';
import { VSECHNY } from '../../src/data/hlasy';
import { MALE } from '../../src/data/hlasy-male';
import { PRACE } from '../../src/data/lide';
import { ITEMS } from '../../src/data/items';
import { skorapka } from '../../src/world/domy3d';
import { obytny } from '../../src/world/domy';
import { postav } from '../../src/game/svet';
import { novyClovek, prace } from '../../src/game/lide';
import { novyCrew } from '../../src/game/domov';
import { cestyK } from '../../src/game/odmeny';
import { lepsiNaDruha, VLASTNI } from '../../src/ui/porovnej';
import { Game } from '../../src/game/game';
import * as H from '../../src/game/hlasy';
import * as O from '../../src/game/obyvatele';
import * as ST from '../../src/game/stanice';
import * as U from '../../src/game/uhlasu';
import * as UM from '../../src/game/umim';
import * as P from '../../src/game/people';

const START = Object.values(KRAJ).map(k => k.start as string);
/** Okna fasády tak, jak je zná pohled na město. */
const pohled = (G: any) => {
  const M = new Map<string, string[]>();
  for (const b of G.city.blds)
    if (obytny(b))
      for (const w of skorapka(b, false).wins as any[]) {
        const k = [w.b, w.sec, w.floor, w.flat].join('/');
        if (!(M.get(k) || []).includes(w.ch)) M.set(k, [...(M.get(k) || []), w.ch]);
      }
  G.view = { ...G.view, pokoje: (k: string) => M.get(k) || [], druhe: new Map() };
};

// ═════════ palandy: kolik oken přibude v počítadle, tolik se jich rozsvítí na domě ═════════
for (const id of START) {
  const { G } = nova(id, 4242),
    c = G.c;
  pohled(G);
  const h = c.houses[c.base.b + '/' + c.base.sec];
  Object.assign(h, { el: true, top: true, voda: true });
  c.lidi = 0;
  O.prepocti(G);
  const bytu = Object.values(c.houses as Record<string, any>).reduce((a, x) => a + (x.byt || 0), 0);
  c.lidi = bytu * 3;
  const pred = O.oken(c),
    tmavych = [...O.pokojePaland(G).values()].filter(x => !x).length;
  over(O.obyvane(G).size === bytu || bytu > O.obyvane(G).size, `${id}: obydlených bytů ${O.obyvane(G).size} z ${bytu}`);
  for (let l = 1; l <= 3; l++) {
    c.stations.palanda = l;
    for (let n = 1; n <= [0, 3, 7, 12][l]; n++) {
      c.lidi = bytu * 3 + n;
      const lamp = [...O.pokojePaland(G).values()].filter(x => x === O.LAMPA).length,
        byty = O.obyvane(G).size;
      over(O.oken(c) - pred === lamp, `${id}, palanda ${l}, ${n} lidí navíc: v počítadle +${O.oken(c) - pred}, na domě +${lamp}`);
      over(O.oken(c) === c.own.length + byty + lamp, `${id}: v počítadle ${O.oken(c)}, svítí ${c.own.length} + ${byty} + ${lamp}`);
      over(O.oknaPaland(c) === lamp, `${id}: přehled říká ${O.oknaPaland(c)} oken, svítí ${lamp}`);
    }
  }
  if (bytu) {
    over(O.oken(c) > pred, `${id}: tři palandy nerozsvítily ani jedno okno`);
    over(tmavych > 0, `${id}: dokud na palandách nikdo nespí, má být druhý pokoj tmavý`);
  }
}

// ═════════ ústřední topení: celý vchod, a lepší kamna jsou znát ═════════
for (const id of START.slice(0, 8)) {
  const { G } = nova(id, 4242),
    c = G.c,
    { b, sec, floor, flat } = c.base,
    kde = (B: number, s: number, f: number, byt: number) => {
      G.floor = { b: G.city.blds[B], sec: s, f, lvl: {} };
      G.room = () => (byt ? { flat: byt } : undefined);
      G.isHome = () => B === b && s === sec && f === floor && byt === flat;
    };
  S.t = 1440 * 200 + 1200;
  S.inv = [{ i: 'uhli', n: 30 }] as any;
  c.puts = { [c.own[0]]: [{ k: 'kamna', x: 1, z: 1 }] } as any;
  const tepla: number[] = [],
    minut: number[] = [];
  for (let l = 1; l <= 3; l++) {
    c.stations = { kamna: l };
    c.topi = S.t + 200;
    kde(b, sec, floor, flat);
    tepla.push(tokTepla(18 + ST.hreje(G) * 3));
    minut.push(ST.vydrzi(G, 'uhli'));
    const jinde = floor ? floor - 1 : floor + 1;
    kde(b, sec, jinde, 1);
    over(ST.radiatory(G) >= 20 === (l === 3), `${id}: kamna ${l}, u sousedů ${ST.radiatory(G)} stupňů`);
    kde(b, sec, jinde, 0);
    over(ST.radiatory(G) > 0 === (l === 3), `${id}: kamna ${l}, na schodech ${ST.radiatory(G)} stupňů`);
    if (l === 3) {
      over(ST.radiatory(G) < 20, `${id}: na schodech je stejně teplo jako v bytě`);
      over(!ST.jdeTopit(G), `${id}: na schodech se dá vařit`);
      kde(b, sec + 1, jinde, 1);
      over(!ST.radiatory(G), `${id}: topí se i ve vedlejším vchodě`);
      kde(b, sec, jinde, 1);
      c.topi = 0;
      over(!ST.radiatory(G), `${id}: kamna nehoří, a radiátor hřeje`);
    }
  }
  over(tepla[0] < tepla[1] && tepla[1] < tepla[2], `${id}: lepší kamna hřejí stejně: ${tepla.map(x => x.toFixed(2))}`);
  over(minut[1] > minut[0] * 1.3 && minut[2] >= minut[1], `${id}: palivo vydrží ${minut.map(Math.round)}`);
}
{
  // co hřeje ve hře, je opravdu znát na těle
  const { G } = nova('vorkuta', 4242),
    c = G.c,
    { b, sec, floor } = c.base;
  c.stations = { kamna: 3 };
  c.puts = { [c.own[0]]: [{ k: 'kamna', x: 1, z: 1 }] } as any;
  S.t = 1440 * 20 + 1200;
  G.floor = { b: G.city.blds[b], sec, f: floor + 1 };
  G.room = () => ({ flat: 1 });
  const w = () => (Game.prototype as any).warmFlow.call(G);
  c.topi = 0;
  const bez = w();
  c.topi = S.t + 100;
  over(temp() < 0 && bez < 0 && w() > 0, `u sousedů bez topení ${bez.toFixed(2)}, s topením ${w().toFixed(2)}`);
  G.room = () => undefined;
  over(w() > bez, 'na schodech s topením se mrzne stejně');
}
// domácí s radiátory spálí míň uhlí
{
  const { G } = nova('vorkuta', 4242),
    c = G.c;
  S.t = 1440 * 20;
  c.lidi = 60;
  c.stations = { kamna: 2 };
  const u = O.uhliDen(c);
  c.stations = { kamna: 3 };
  over(u > 0 && Math.abs(O.uhliDen(c) - u / 1.5) < 1e-6, `lidé spálí ${u}, s radiátory ${O.uhliDen(c)}`);
}

// ═════════ zachránění umí své řemeslo ═════════
{
  nova('vorkuta', 4242);
  const nej = (d: any) => Object.entries(d).sort((a: any, b: any) => b[1] - a[1])[0][0];
  for (const [id, x] of Object.entries(U.JDE)) {
    if (!x.um) continue;
    for (let s = 0; s < 60; s++) {
      S.seed = 4242 + s;
      S.lide = {};
      const c = U.kdoJde({ id } as any)()!,
        q = novyCrew(c);
      over(
        nej(q.dov) === x.um[0] && q.dov[x.um[0]]! >= 30,
        `${id} ve světě ${S.seed}: má umět ${x.um[0]}, nejlíp umí ${nej(q.dov)} ${q.dov[x.um[0]]}`
      );
      over(prace(c) === x.um[1], `${id}: říká si ${prace(c)}, má být ${x.um[1]}`);
    }
  }
  // kdo má řemeslo ve jménu, ten se nepředstaví jako někdo jiný
  const slova = PRACE.flatMap(p => [p[0], p[1]]).concat(Object.values(U.REMESLO).map(r => r[1]));
  for (const v of VSECHNY as any[]) {
    if (!v.kdo) continue;
    const prvni = v.kdo[0].split(' ')[0].toLowerCase();
    if (slova.some(w => w.split(' ')[0] === prvni)) over(U.REMESLO[v.id], `${v.kdo[0]} nemá své řemeslo`);
  }
  for (const id of Object.keys(U.REMESLO)) over((VSECHNY as any[]).find(v => v.id === id)?.kdo, `řemeslo má ${id}, a ten tam nikdo nestojí`);
  over(P.objednany('x', 5).c!.rem === undefined, 'obyčejný člověk dostal cizí řemeslo');
}

// ═════════ plánek s dozimetrem a dávka se shodnou na každém poli ═════════
{
  const { G } = nova('vorkuta', 4242);
  G.rad = (Game.prototype as any).rad;
  let poli = 0;
  for (const id of ['vorkuta', 'cernobyl', 'pripjat', 'kyjev']) {
    if (id !== 'vorkuta') presun(G, id);
    const E = postav(S.cities[id], true),
      sp = E.splat;
    G.city = E;
    for (let z = 1; z < E.h - 1; z++)
      for (let x = 1; x < E.w - 1; x++) {
        const plan = sp.d[sp.pole(x, z) + 3] > 89,
          davka = G.rad(x, z) > 0;
        if (davka) poli++;
        if (plan !== davka) over(false, `${id} ${x},${z}: plánek ${plan}, dávka ${davka}`);
      }
    over(true, '');
  }
  over(poli > 50, `ozářených polí jen ${poli}`);
  over(/q = sp\.pole\(i, j\)/.test((fs as any).readFileSync('src/ui/ui.ts', 'utf8')), 'plánek si vzorek počítá po svém');
}

// ═════════ svářečka odřízne každé panty ═════════
{
  const { G } = nova('vorkuta', 4242);
  S.inv = [{ i: 'svarecka', n: 1 }] as St[];
  G.floor = { b: G.city.blds[G.c.base.b], sec: 0, f: 1, doors: [], units: [] };
  G.house = () => ({ rung: {} });
  G.rule = () => false;
  G.crowKind = () => 'noha';
  G.lockChance = G.doorChance = G.kickChance = () => 50;
  G.lockRozpis = G.doorRozpis = () => [];
  for (const lock of [1, 2, 3])
    over(
      UM.dvere(G, { kind: 'byt', lock, open: false, x: 1, z: 1, hp: 3 } as any).some((o: any) => o.id === 'svarecka'),
      `zámek ${lock}: svářečka se nenabízí`
    );
}

// ═════════ parta v boji ═════════
{
  const STRELNE = Object.keys(ITEMS).filter(i => ITEMS[i].slot === 'zbran' && (ITEMS[i].rng || 0) > 2 && ITEMS[i].ammo);
  let pred = 0,
    vse = 0;
  for (const zb of [...STRELNE, 'pacidlo', ''])
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0]
    ]) {
      const { G, f, postav: p, parta } = boj();
      G.me.x = G.me.px = 10;
      S.rozkaz = 'kryj';
      const u = p('vojak', 10 + dx * 4, 3 + dz * 4),
        m = parta(10 - dx * 2, 3 - dz * 2);
      m.crew = {
        ...novyCrew(novyClovek('vorkuta/k1', (await import('../../src/core/rng')).rng(3), 'sever')),
        eq: zb ? { zbran: { i: zb, n: 1 } } : {},
        rysy: []
      };
      u.hp = u.max = 5000;
      vse++;
      await f.mateTurn(m);
      const stoji = m.dist(G.me) < 1.6 && m.dist(u) <= u.dist(G.me);
      if (stoji && f.koho(u) === m) pred++;
      else
        over(
          false,
          `${zb || 'vlastní páčidlo'}: stojí na ${m.x},${m.z}, hráč na 10,3, soupeř na ${u.x},${u.z} jde po ${f.koho(u) === m ? 'něm' : 'hráči'}`
        );
    }
  over(pred === vse, `kryje ${pred} z ${vse}`);
}
for (const hoji of [false, true]) {
  // raněného jde odnést i z ulice a vždycky je to pro něj lepší
  const { G, f, postav: p, parta } = boj();
  G.me.x = G.me.px = 5;
  S.a.sil = 8;
  if (hoji) umi('lecHoji');
  p('vojak', 12);
  const m = parta(6, 3);
  m.crew = novyCrew(novyClovek('vorkuta/k2', (await import('../../src/core/rng')).rng(4), 'sever'));
  f.mateZasah(m, 9999);
  over(f.lezici(1) === m, 'ležící parťák vedle hráče není na dosah');
  Object.assign(f, { my: true, busy: false, over: false });
  over(
    f.umi().some((t: any) => t.id === 'odnes' && t.ok),
    'na ulici se raněný odnést nedá'
  );
  await f.udelej('odnes');
  const nesl = m.crew.zran - S.t;
  over(nesl === (hoji ? 360 : 1440), `odnesený se léčí ${nesl} minut, bez odnesení ${hoji ? 720 : 2880}`);
}
{
  // prázdné místo na zbraň je vlastní páčidlo: slabší kus si parťák nevezme
  nova('vorkuta', 4242);
  const q = { lvl: 3, rysy: [], dov: {} } as any,
    vezme = (s: any) => !!lepsiNaDruha('zbran', [{ n: 1, ...s }], undefined, q);
  over(!vezme({ i: 'nuz' }), 'za vlastní páčidlo si vzal nůž');
  over(!vezme({ i: 'pacidlo', q: 0 }) || it({ i: 'pacidlo', n: 1, q: 0 } as any).dmg![0] >= it(VLASTNI).dmg![0], 'vzal si horší páčidlo, než má');
  over(vezme({ i: 'samopal' }), 'nevzal si ani samopal');
  over(!!lepsiNaDruha('hlava', [{ i: 'usanka', n: 1 }], undefined, q), 'na prázdnou hlavu si nic nevzal');
}

// ═════════ hlasy: hodina, půlnoc a klepání ═════════
{
  const HOD = 'půlnoc jednu dvě tři čtyři pět šest sedm osm devět deset jedenáct'.split(' '),
    o = MALE.find(m => m.id === 'obrana')!;
  for (let h = 0; h < 24; h++) {
    const t = o.sT!(h),
      za = (h + 2) % 24;
    if (t.includes('Řekli')) over(t.includes(`Řekli ${HOD[za % 12]}`) && (za >= 20 || za < 6), `v ${h} h řekli: ${t}, přijdou ve ${za}`);
    else over(/Za dvě hodiny/.test(t) && h >= 4 && h < 18, `v ${h} h: ${t}`);
  }
  over(o.o[0].ok.h === 2, 'na příchozí se nečeká dvě hodiny');
}
{
  const { G } = nova('vorkuta', 4242);
  S.hl = undefined as any;
  const L = H.hl(),
    id = 'm:generator:77:inta:0',
    v0 = H.vel(id);
  over(!!v0, 'hlas se neposkládal');
  L.L.push({ id, m: 'inta', x: 100, od: Math.floor(S.t / 1440) + 1, do: 99, st: 1, sl: 0 } as any);
  const h = L.L.at(-1)!,
    { dayN } = await import('../../src/core/state');
  h.od = dayN();
  const pred = { v: H.vel(id)!.v, t: H.vel(id)!.t };
  over(MALE.find(m => m.id === 'generator')!.v.includes(pred.v), `první večer: ${pred.v}`);
  S.t += 1440;
  over(H.vel(id)!.v !== pred.v && H.vel(id)!.t !== pred.t && /Zhaslo/.test(H.vel(id)!.v), `druhý den: ${H.vel(id)!.v}`);
  over(H.klicHlasu('inta').includes('/tma'), 'na místě po půlnoci pořád svítí lampa');
  S.t -= 1440;
  over(H.vel(id)!.v === pred.v, 'na první večer se zapomnělo');
  void G;
}
{
  const m = MALE.find(x => x.id === 'klepani')!,
    j = { ...m, ...m.jinak } as any,
    i = m.vez.find(x => x.startsWith('@people'))!;
  over(/možná/.test(i), 'klepání slibuje člověka najisto');
  over(cestyK(m as any, i).length > 0 && cestyK(j, i).length === 0, 'kde nikdo není, tam ho hra slibuje');
  // totéž pro každý hlas, který člověka slíbí najisto
  for (const x of MALE)
    for (const w of [x, ...(x.jinak ? [{ ...x, ...x.jinak }] : [])] as any[])
      for (const s of w.vez.filter((s: string) => /^@people:(?!pověst|možná)/.test(s))) over(cestyK(w, s).length > 0, `${x.id}: ${s} se nedá získat`);
}
konec();

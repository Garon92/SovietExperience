// Co hra ukáže před kliknutím, to klik opravdu udělá: prodej, směna, váha v batohu, kroky k surovině, fotky, hlídka, krám, plyn i světlo.
import fs from 'node:fs';
import { obdobi } from '../../src/core/state';
import { sezona } from '../../src/world/sezona';
import { boj, konec, nova, osoba, over, pocet, umi } from './svet';
import { S, add, cityS, dayN, has, it, kg, kusy, maxKg, mk, mod, vahaS, type St } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import * as O from '../../src/game/obchod';
import { uneseZ } from '../../src/game/veci';
import { hodiSe } from '../../src/data/dilna';
import { RYS } from '../../src/data/lide';
import { veta } from '../../src/game/lide';
import { nejblizVenku, dlazdice, delat } from '../../src/game/venku';
import { naUliciBy } from '../../src/game/podzemi';
import { vHledacku, vyfot } from '../../src/game/drobnosti';
import { jmenoDomu, obytny, jeDum } from '../../src/world/domy';
import { tadyUdela, plynSaha, pouzijVec } from '../../src/game/pouziti';
import * as M from '../../src/game/moc';
import { FR } from '../../src/data/moc';
import { STAVBY, VEZ, zbranV } from '../../src/data/vyroba';
import { STANOVISTE, stanovisteV } from '../../src/game/hlidky';
import { stavStroje } from '../../src/ui/stroj';
import { Yard } from '../../src/game/yard';
import * as K from '../../src/game/kram';
import { E_LOCK, E_OPEN, E_SHUT } from '../../src/world/level';
import { Floor } from '../../src/world/interior';
import { Dvur } from '../../src/game/dvur';
import { Hra } from '../../src/game/base';

// ——— trh: cenovka, klik a svěřený náklad ———
{
  let zkouseno = 0;
  for (const i of Object.keys(ITEMS).filter(i => ITEMS[i].zb && !ITEMS[i].slot))
    for (const [svych, cizich] of [
      [3, 15],
      [0, 15],
      [7, 0],
      [40, 6]
    ]) {
      const { G } = nova('vorkuta', 11);
      S.inv = [];
      // zásilka leží zvlášť od vlastních kusů, i když jde o tutéž věc
      if (svych) S.inv.push(mk(i, svych));
      if (cizich) {
        S.inv.push(mk(i, cizich));
        S.zak = [{ typ: 'odvoz', i, n: cizich, z: 'inta', kam: 'inta', do: dayN() + 9, cena: 9, pok: 9, kdo: '', den: dayN() }] as any;
      }
      const ma = has(S.inv, i);
      if (ma !== svych + cizich) continue;
      zkouseno++;
      const slib = O.kProdeji('batoh', i, true);
      over(slib === svych, `${i} ${svych}+${cizich}: na cenovce ${slib}`);
      const n = O.prodatK(G, 'batoh', i, slib);
      over(n === slib && has(S.inv, i) === cizich, `${i} ${svych}+${cizich}: prodalo se ${n}, zbylo ${has(S.inv, i)}`);
      O.prodatK(G, 'batoh', i, O.kProdeji('batoh', i, true));
      over(has(S.inv, i) === cizich, `${i} ${svych}+${cizich}: druhý klik sáhl na zásilku`);
      // po kuse to jde, ale hra ví, že to je ze zásilky
      over(O.zeZasilky(i, 1) === (cizich ? 1 : 0), `${i}: po kuse ze zásilky ${O.zeZasilky(i, 1)}`);
    }
  over(zkouseno > 60, `na trhu vyzkoušeno jen ${zkouseno}`);
}
{
  nova('vorkuta', 12);
  S.inv = [mk('uhli', 18)];
  S.zak = [{ typ: 'odvoz', i: 'uhli', n: 15 }] as any;
  over(
    [1, 3, 4, 18].map(n => O.zeZasilky('uhli', n)).join() === '0,0,1,15',
    'ze zásilky při 1, 3, 4 a 18 kusech: ' + [1, 3, 4, 18].map(n => O.zeZasilky('uhli', n))
  );
}

// ——— hromadné braní počítá skutečnou váhu každého kusu ———
{
  let vic = 0,
    min = 0;
  for (const i in ITEMS) {
    const d = ITEMS[i];
    if (!d.slot) continue;
    for (const u of [undefined, ...hodiSe(d).map(u => u.id)]) {
      nova('vorkuta', 13);
      const s: any = { ...mk(i, 1), q: 2, ...(u ? { up: [u] } : {}) };
      if (Math.abs(it(s).kg - d.kg) > 0.01) it(s).kg > d.kg ? vic++ : min++;
      for (const volno of [it(s).kg - 0.02, it(s).kg + 0.02]) {
        S.inv = [];
        const vypln = maxKg() - kg() - volno;
        if (vypln < 0) continue;
        // závaží přesně na kila
        S.inv = [{ ...kusy('srot', vypln / ITEMS.srot.kg) }];
        const [[, n]] = uneseZ([s]);
        over(
          n === (volno >= vahaS(s) - 1e-6 ? 1 : 0),
          `${i}${u ? ' + ' + u : ''}: váží ${it(s).kg.toFixed(2)}, volno ${volno.toFixed(2)}, vezme se ${n}`
        );
      }
    }
  }
  over(vic > 10 && min > 10, `úprav, které váhu mění: přidá ${vic}, ubere ${min}`);
}

// ——— krám: komu se neotevře, tomu nikdo nepřijde ———
{
  const { G } = nova('vorkuta', 14);
  G.c.board = [];
  const k: any = {
    m: 'vorkuta',
    l: 1,
    b: 0,
    jm: 'X',
    pov: 60,
    Z: [],
    D: [],
    dn: [0, 0, 0, 0],
    ob: [],
    t: S.t,
    den: dayN(),
    up: [],
    sp: undefined,
    ch: {},
    s: {}
  };
  S.kram = k;
  over(/prázdné/i.test(K.procNikdo(k)), 'prázdný krám čeká zákazníky: ' + K.procNikdo(k));
  k.Z = [kusy('chleb', 5)];
  over(!K.procNikdo(k), 'krám se zbožím nikoho nečeká: ' + K.procNikdo(k));
  k.zav = 1;
  over(/zavřeno/i.test(K.procNikdo(k)), 'zavřený krám čeká zákazníky');
  delete k.zav;
  S.van = { kr: G.c.kraj, od: S.t - 100, do: S.t + 100 } as any;
  over(/vánice/i.test(K.procNikdo(k)), 've vánici krám čeká zákazníky');
}

// ——— nejblíž znamená po cestě, ne vzdušnou čarou ———
{
  let mist = 0,
    dal = 0;
  for (const [id, seed] of [
    ['kirov', 4242],
    ['vorkuta', 5],
    ['tula', 9],
    ['saratov', 31],
    ['kazan', 4242]
  ] as const) {
    const { G } = nova(id, seed),
      L = G.city.lvl;
    // z několika koutů města, ze kterých se dá někam dojít
    const D = L.dosah(...(G.city.start as [number, number]).map(Math.round)),
      B: [number, number][] = [];
    for (let k = 0; k < L.w * L.h && B.length < 9; k += Math.floor((L.w * L.h) / 60) + 7)
      if (D[k]) B.push([(k % L.w) + L.ox, Math.floor(k / L.w) + L.oz]);
    for (const [x, z] of B) {
      Object.assign(G.me, { x, z, px: x + 0.5, pz: z + 0.5 });
      over(naUliciBy(G).map(Math.floor).join() === [x, z].join(), 'měří se odjinud');
      for (const i of ['cihla', 'drevo', 'voda', 'srot', 'pisek']) {
        let cil: any = null;
        G.act = (T: any) => (cil = T);
        G.dig = (h: any) => (cil = [0, 1, 2].flatMap(j => [0, 1, 2].map(k => [h.x + k, h.z + j])));
        const n = nejblizVenku(G, i);
        if (!n) continue;
        n.jdi();
        const p = L.mine(() => L.path([x, z], cil, { near: true, shut: true }));
        mist++;
        over(!!p && Math.abs(p.length - n.kroku) <= 1, `${id} ${x},${z} ${i}: slibuje ${n.kroku} kroků, cesta má ${p?.length}`);
        // nic stejně jistého není blíž
        const jine = G.city.props
          .map((q: any, k: number) => [q, k])
          .filter(([q]: any) => !q.off && !q.broken && delat(q)?.da?.includes(i) && delat(q)!.kdy?.(G, q) !== false && !delat(q)!.ne?.(G, q))
          .filter(([q]: any) => Math.hypot(q.x - x, q.z - z) < 30)
          .slice(0, 12)
          .map(([q]: any) => L.mine(() => L.path([x, z], dlazdice(q), { near: true, shut: true }))?.length ?? 1e9);
        if (jine.length) {
          dal++;
          over(n.mozna || Math.min(...jine) >= n.kroku - 1, `${id} ${x},${z} ${i}: poslalo ${n.kroku} kroků, jinde ${Math.min(...jine)}`);
        }
      }
    }
  }
  over(mist > 60 && dal > 20, `cest zkoušeno ${mist}, porovnáno ${dal}`);
}

// ——— fotky: v hledáčku je dům, před kterým hráč stojí ———
{
  const { G, zpravy } = nova('vorkuta', 61);
  Object.assign(G, { poSmrti: () => false });
  const kdo = Object.keys(FR).find(f => FR[f].skutek.some(q => q[0] === 'fotky'))!,
    s = FR[kdo].skutek.findIndex(q => q[0] === 'fotky');
  (S.moc ||= {} as any).zad ||= {};
  M.mocS().zad[kdo] = { s, n: 2, od: 0, do: dayN() + 8, kdo: [] } as any;
  S.album = [];
  S.inv = [mk('fotak', 1), mk('film', 9)];
  const domy = G.city.blds.filter((b: any) => obytny(b) && !jeDum(b)),
    kDomu = (b: any) => {
      const [w, h] = b.dir ? [b.D, b.L] : [b.L, b.D];
      Object.assign(G.me, { px: b.x + w / 2, pz: b.z + h + 1.5, tr: Math.PI });
      return h;
    };
  let trefa = 0;
  for (const b of G.city.blds) {
    kDomu(b);
    const h = vHledacku(G);
    if (h?.klic === S.city + ':' + b.id) trefa++;
  }
  over(trefa > G.city.blds.length * 0.8, `v hledáčku je dům před nosem jen ${trefa}× z ${G.city.blds.length}`);
  // kdo se k domu otočí zády, má v hledáčku ten naproti
  let otocek = 0;
  for (const b of G.city.blds) {
    const h = kDomu(b),
      z = b.z + h,
      c = G.city.blds
        .filter((c: any) => c.x <= G.me.px && c.x + (c.dir ? c.D : c.L) >= G.me.px && c.z > z && c.z - z < 34)
        .sort((p: any, q: any) => p.z - q.z)[0];
    if (!c) continue;
    otocek++;
    Object.assign(G.me, { pz: z + (c.z - z) * 0.38, tr: 0 });
    over(vHledacku(G)?.klic !== S.city + ':' + b.id, `zády k ${jmenoDomu(b)}, a stejně je v hledáčku`);
    G.me.tr = Math.PI;
    over(vHledacku(G)?.klic !== S.city + ':' + c.id, `zády k ${jmenoDomu(c)}, a stejně je v hledáčku`);
  }
  over(otocek > 0, 'žádný dům naproti');
  over(domy.length > 2, 'málo domů');
  for (const [k, plati, pocita] of [
    [0, true, true],
    [0, false, false],
    [1, false, true],
    [2, false, false]
  ] as const) {
    kDomu(domy[k]);
    const h = vHledacku(G)!,
      r = S.rub,
      f = pocet(S.inv, 'film'),
      z = M.stavZadosti(kdo).ma,
      t = tadyUdela(G, S.inv[0]).flat().join(' ');
    over(h.jm === jmenoDomu(domy[k]), `fotí se ${h.jm}, stojí před ${jmenoDomu(domy[k])}`);
    over(!!h.c === plati && !!h.komu === pocita, `dům ${k}: hledáček slibuje ${h.c} ₽ a ${h.komu}`);
    over(/dá \d+ ₽/.test(t) === plati && /počítá/.test(t) === pocita, `dům ${k}: popisek „${t}“`);
    pouzijVec(
      G,
      S.inv.find((q: St) => q.i === 'fotak')!
    );
    over(Math.round(S.rub - r) === h.c, `dům ${k}: dostal ${S.rub - r}, slíbeno ${h.c}`);
    over(M.stavZadosti(kdo).ma - z === +pocita, `dům ${k}: žádost se pohnula o ${M.stavZadosti(kdo).ma - z}`);
    over(f - pocet(S.inv, 'film') === +(plati || pocita), `dům ${k}: film ${f} → ${pocet(S.inv, 'film')}, ${zpravy.at(-1)}`);
  }
  over(typeof vyfot === 'function', '');
}

// ——— kulečník venku se řídí ročním obdobím ———
{
  const { G } = nova('saratov', 8),
    d = delat({ k: 'kulecnik', x: 0, z: 0, ry: 0 } as any)!;
  const videl = new Set<string>();
  for (let den = 3; den < 130; den += 6) {
    let t = '';
    S.t = 1440 * den + 700;
    for (let k = 0; k < 60 && !/skončila/.test(t); k++) t = (d.f as any)(G, {})?.t || '';
    const snih = sezona(cityS().kraj!, obdobi()).snih > 0.1,
      ceka = snih ? 'závěji' : obdobi() === 3 ? 'listí' : 'trávě';
    videl.add(ceka);
    over(t.includes(ceka), `den ${den}: „${t}“, má být v ${ceka}`);
  }
  over(videl.size === 3, 'vyzkoušelo se jen: ' + [...videl]);
}

// ——— plot ani věž nečekají na materiál a na věži stojí ten, koho ukazuje Parta ———
{
  const { G } = nova('vorkuta', 15);
  const Y = G.yard;
  for (const k of ['plot', 'zed', 'vez'] as const) {
    const m: any = { id: 900, k, x: 5, z: 5, r: 0, hp: 50, in: {}, out: 0, p: 0 };
    Y.y.m = [m];
    Y.rt.set(m, { st: 'ceka', us: 'ceka', um: '', miss: '', outs: [], tr: [], use: 0, uv: 0, du: {} } as any);
    G.veze = Dvur.prototype.veze;
    G.hlidkaTed = Dvur.prototype.hlidkaTed;
    G.oknaHlidky = () => [];
    const t = stavStroje({ G } as any, m)[0];
    over(!/chybí|kotel|materiál/i.test(t), `${STAVBY[k]!.cs}: „${t}“`);
  }
  const vez = (id: number, x: any) => ({ id, k: 'vez', x: 5 + id, z: 5, r: 0, hp: 50, in: {}, out: 0, p: 0, ...x }) as any,
    slaba = vez(1, {}),
    silna = vez(2, { lv: 2, zb: 1, pr: { hl: 3 } });
  Y.y.m = [slaba, silna];
  for (const m of Y.y.m) Y.rt.set(m, { st: 'ceka', us: 'ceka', um: '', miss: '', outs: [], tr: [], use: 0, uv: 0, du: {} } as any);
  const a = osoba(G, 1, { job: 'hlida', lvl: 1 }),
    b = osoba(G, 2, { job: 'hlida', lvl: 5 });
  G.c.crew = [a, b];
  for (const h of G.hlidkaTed().filter((h: any) => h.kde === 'vez')) {
    const m = G.veze()[h.i];
    over(stavStroje({ G } as any, m)[0] === 'Hlídá ' + h.q.name.split(' ')[0], `na věži ${h.q.name}, okno říká ${stavStroje({ G } as any, m)[0]}`);
  }
  over(G.veze()[G.hlidkaTed().find((h: any) => h.q === b)!.i] === silna, 'nejlepší střelec nestojí na věži s nejdelším dostřelem');
  over(G.hlidkaTed().filter((h: any) => h.kde === 'vez').length === 2, 'na dvou věžích nejsou dva lidé');
  // dostřel na kartě = dostřel, podle kterého se míří
  for (const m of Y.y.m) over(Math.abs(stanovisteV('vez', m).dost - VEZ.dost * zbranV(m).dost) < 1e-9, `dostřel věže ${stanovisteV('vez', m).dost}`);
  const pred = stanovisteV('vez', slaba).cad[0];
  S.vyz = ['n_palba'];
  (S as any).vyzS = { n_palba: 3 };
  over(stanovisteV('brana').cad[0] === STANOVISTE.brana.cad[0], 'Palba zrychlila i bránu');
  over(stanovisteV('vez', slaba).cad[0] <= pred, 'Palba věž zpomalila');
}

// ——— povahy: ve vysvětlivce nezbude nevyplněné zájmeno ———
{
  for (const [id, r] of Object.entries(RYS)) for (const f of [false, true]) over(!/[{|}]/.test(veta(r.t, f)), `povaha ${id}: „${veta(r.t, f)}“`);
  for (const f of ['rozhovor', 'druh', 'lidi']) {
    const s = (fs as any).readFileSync(`src/ui/${f}.ts`, 'utf8');
    over(!/, (R|RYS\[\w+\])\.t\)/.test(s), `src/ui/${f}.ts: popis povahy bez veta()`);
  }
  over(!/nedostaneš/.test(RYS.mlcenlivy.t), 'mlčenlivý občas tip dá, popis tvrdí, že nikdy');
}

// ——— pes: maso ano, čokoláda ne ———
for (const [sklad, sni] of [
  [['cokolada', 'tusonka'], 'tusonka'],
  [['repa', 'maso'], 'maso'],
  [['cokolada', 'med'], ''],
  [['suchary', 'cokolada'], 'suchary']
] as const) {
  const { G } = nova('vorkuta', 77);
  G.c.crew = [];
  S.zver = ['pes'];
  const n: Record<string, number> = {};
  for (let k = 0; k < 40; k++) {
    S.store = sklad.map(i => kusy(i, 50));
    S.t += 1440;
    G.newDay();
    for (const i of sklad) n[i] = (n[i] || 0) + 50 - has(S.store, i);
  }
  for (const i of sklad) over(i === sni ? n[i] >= 6 && n[i] <= 28 : !n[i], `pes a ${sklad}: ${i} ubylo ${n[i]}`);
}

// ——— deska hraje na gramofonu v pokoji ———
{
  const { G } = nova('vorkuta', 16),
    m = {},
    F: any = { b: { id: 1 }, sec: 0, f: 1, puts: [{ k: 'gramofon', room: 0, x: 2, z: 2 }], rooms: [m, {}], room: () => m, seats: [] };
  G.floor = F;
  G.isHome = () => false;
  for (const [jak, zmena, jde] of [
    ['u gramofonu', () => {}, true],
    ['gramofon vedle v pokoji', () => (F.puts[0].room = 1), false],
    ['rozbitý gramofon', () => Object.assign(F.puts[0], { room: 0, broken: true }), false],
    ['s magneťákem', () => S.inv.push(mk('magnetofon', 1)), true]
  ] as const) {
    S.inv = [mk('deska', 1)];
    G.c.dnes = {};
    (S as any).dnes = {};
    zmena();
    const slib = tadyUdela(G, S.inv[0])[0];
    over((slib[2] === 1) === jde, `${jak}: popisek „${slib}“`);
    let hraje = false;
    G.calm = () => (hraje = true);
    try {
      pouzijVec(G, S.inv[0]);
    } catch {
      hraje = true;
    }
    over(hraje === jde, `${jak}: ${hraje ? 'hraje' : 'nehraje'}`);
  }
}

// ——— lampa hřeje, jen když hoří ———
{
  nova('vorkuta', 17);
  const bez = mod('heat');
  S.eq.svetlo = mk('petrolejka');
  for (const [zap, zbyva, h] of [
    [true, 50, 1],
    [false, 50, 0],
    [true, 0, 0]
  ] as const) {
    S.torch = zap as any;
    S.lamp = zbyva;
    over(mod('heat') - bez === h * ITEMS.petrolejka.heat!, `lampa ${zap ? 'zapnutá' : 'zhasnutá'}, paliva ${zbyva}: hřeje ${mod('heat') - bez}`);
  }
}

// ——— světlice s dovedností oslepí celou místnost, za zeď ne ———
for (const um0 of [false, true]) {
  const { G, f, postav: p } = boj();
  if (um0) umi('cheSvetlo');
  Object.assign(G.me, { x: 10, z: 3 });
  const blizko = p('gopnik', 12, 3),
    daleko = p('gopnik', 19, 3);
  f.check = () => {};
  const R = f.dosahHodu(ITEMS.svetlice),
    slib = f.dopadneNa(11, 3, daleko, R);
  await f.dopad(ITEMS.svetlice, 11, 3, G.me);
  over(!!blizko.fx.oslepen, 'světlice neoslepí toho vedle');
  over(!!daleko.fx.oslepen === slib && slib === um0, `vzdálený ${um0 ? 's dovedností' : 'bez ní'}: slib ${slib}, oslepen ${!!daleko.fx.oslepen}`);
  over(!!G.me.fx.oslepen === !um0, `hráč ${um0 ? 's dovedností' : 'bez ní'} ${G.me.fx.oslepen ? 'nevidí' : 'vidí'}`);
}

// ——— plyn neprojde zavřenými dveřmi ———
{
  const { G } = nova('saratov', 18),
    b = G.city.blds.find((q: any) => obytny(q) && !jeDum(q) && q.tpl.length)!,
    F: any = new Floor(b, 0, 1, 7, {} as any),
    L = F.lvl,
    d = L.doors.find((q: any) => q.kind === 'byt' && !q.open);
  over(!!d, 'na patře nejsou zavřené dveře');
  G.floor = F;
  Object.defineProperty(G, 'lvl', { value: L, configurable: true });
  const [ax, az] = [d.x, d.z],
    [bx, bz] = d.side === 'N' ? [d.x, d.z - 1] : [d.x - 1, d.z],
    venku = F.rooms[F.map[L.i(ax, az)]]?.flat == null || F.rooms[F.map[L.i(ax, az)]]?.flat < 0 ? [ax, az] : [bx, bz],
    uvnitr = venku[0] === ax && venku[1] === az ? [bx, bz] : [ax, az];
  Object.assign(G.me, { x: venku[0], z: venku[1] });
  for (const s of [false, true]) {
    if (s) umi('chePlyn');
    for (const [stav, e, projde] of [
      ['zamčené', E_LOCK, false],
      ['zavřené', E_SHUT, false],
      ['otevřené', E_OPEN, true]
    ] as const) {
      L.setEdge(d.x, d.z, d.side, e);
      const kam = plynSaha(G);
      over(kam(venku[0], venku[1]), 'plyn nedojde ani tam, kde se pustil');
      over(kam(uvnitr[0], uvnitr[1]) === projde, `${stav} dveře${s ? ' s dovedností' : ''}: plyn ${projde ? 'neprošel' : 'prošel'}`);
    }
  }
}
void [Hra, Yard, add];
konec();

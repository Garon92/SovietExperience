// Co karta nebo úkol řekne, to platí do posledního kusu a do poslední minuty: o třetinu víc beden, hvězdička u rány parťáka,
// co je pro něj lepší zbraň, cena rány palicí, jak dlouho práce potrvá, co chce plánovač s přehradou a kudy za úkoly v Moskvě.
import fs from 'node:fs';
import { auto, boj, konec, nova, over, presun } from './svet';
import { S, add, dayN, it, mk, type St } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { AUTA } from '../../src/data/auta';
import { ukolySmeru } from '../../src/game/smery';
import { KRIT, KRIT_DRUHA } from '../../src/data/boj';
import { druhVeci, UPRAVY } from '../../src/data/dilna';
import { VYZKUM } from '../../src/data/vyroba';
import { VYSTAVISTE } from '../../src/data/moskva';
import { KRAJE } from '../../src/data/kraje';
import { SLOT } from '../../src/data/tuning';
import { slouziDruhu, zUprav } from '../../src/game/parta';
import { akciNaRanu } from '../../src/game/vystroj';
import { spocitej, vyrobky } from '../../src/game/planovac';
import { smerCile } from '../../src/data/smery';
import { idCtvrti, mos } from '../../src/game/moskva';
import * as D from '../../src/game/doprava';
import * as K from '../../src/game/krajove';
import * as MO from '../../src/game/moc';
import * as O from '../../src/game/obchod';
import * as V from '../../src/game/vysilani';
import { lepsiNaDruha, silaDruha } from '../../src/ui/porovnej';
import { facts, zaTah, casPrace } from '../../src/ui/kit';
import { kamUkol } from '../../src/ui/kam';

// ═════════ 1. úprava „o třetinu“: naloží se opravdu čtyři tam, kde byly tři ═══
{
  nova('vorkuta', 4242);
  let n = 0;
  for (const A of AUTA)
    for (const i of Object.keys(ITEMS)) {
      if (ITEMS[i].slot || ITEMS[i].jen) continue;
      const a = auto(A.id, 'k', 'vorkuta', { st: 100 });
      S.auta = [a];
      const z = O.kapacita(a),
        o = O.objem(i);
      if (!(o > 0)) continue;
      a.up = [SLOT.korba.L[0].id] as any;
      const ma = O.kapacita(a),
        slib = Math.floor((ma === z ? z : (z * 4) / 3) / o + 1e-9);
      if (ma === z) continue;
      n++;
      over(O.vejde('k', i) >= slib, `${A.id} s delší korbou: ${i} se má vejít ${slib}×, vejde se ${O.vejde('k', i)}×`);
    }
  over(n > 300, `korba: vyzkoušelo se jen ${n} nákladů`);
}

// ═════════ 2. hvězdička u parťáka: přímá rána bolí víc, soused dostane obyčejnou ═══
for (const id of ['palice', 'nuz', 'kalas', 'brokovnice'].filter(i => ITEMS[i]?.dmg)) {
  const { f, postav, parta } = boj() as any,
    u = parta(6, 3),
    A = postav('lupic', 7, 3),
    B = postav('lupic', 7, 4);
  Object.assign(u.crew, { rysy: [], ver: 60, dov: {}, lvl: 3 });
  S.parta = [u.crew];
  f.blow = async () => {};
  f.komu = () => A;
  const H: [any, number, boolean][] = [];
  f.harm = async (w: any, k: number, cr: boolean) => void H.push([w, k, cr]);
  for (let n = 0; n < 500; n++) {
    f.used.clear();
    for (const w of [A, B]) Object.assign(w, { hp: 5000, max: 5000, foe: { ...w.foe, arm: 0, dodge: 0 }, ry: 0, fx: {}, slow: 0, uhnul: 0 });
    u.crew.eq.zbran = mk(id, 1);
    await f.mateTurn(u);
  }
  const prum = (L: [any, number, boolean][]) => L.reduce((a, q) => a + q[1], 0) / Math.max(1, L.length),
    bez = H.filter(h => h[0] === A && !h[2]),
    s = H.filter(h => h[0] === A && h[2]),
    vedle = H.filter(h => h[0] === B);
  over(s.length > 15 && bez.length > 150, `${id}: jen ${s.length} kritických a ${bez.length} obyčejných ran`);
  const k = prum(s) / prum(bez);
  over(k > KRIT * 0.88 && k < KRIT * 1.12, `${id}: kritická rána parťáka bolí ${k.toFixed(2)}×, má ${KRIT}×`);
  over(!vedle.some(h => h[2]), `${id}: soused dostal kritickou ránu`);
  const c = s.length / (s.length + bez.length);
  over(Math.abs(c - KRIT_DRUHA) < 0.05, `${id}: kritických ran ${(c * 100).toFixed(1)} %`);
}

// ═════════ 3. parťák pozná lepší zbraň i podle úprav a nikdy si ji nevymění tam a zpátky ═══
{
  nova('vorkuta', 4242);
  const Z = Object.values(ITEMS).filter(d => d.slot === 'zbran' && d.dmg);
  let lepsi = 0,
    jenHrac = 0;
  for (const lvl of [1, 4, 9])
    for (const d of Z)
      for (const u of UPRAVY) {
        const q: any = { id: 'p', name: 'Jan', lvl, dov: { str: 40, tez: 40 } },
          a = mk(d.id, 1),
          b: St = { ...a, up: [u.id] };
        if (!u.na.includes(druhVeci(d)!) || (u.jen && !u.jen.includes(d.id))) continue;
        const o = lepsiNaDruha('zbran', [b], a, q),
          zpet = lepsiNaDruha('zbran', [a], b, q);
        over(!(o && zpet), `${d.id} + ${u.id}, úroveň ${lvl}: parťák by měnil pořád dokola`);
        if (slouziDruhu(b, u.id)) {
          // kdo má z úpravy užitek, ten ji chce; úprava, která něco zhorší, se smí zamítnout, ale ne mlčky obráceně
          over(silaDruha(b, q) !== silaDruha(a, q) || !(zUprav(b, 'hit') || zUprav(b, 'crit')), `${d.id} + ${u.id}: úprava se nepočítá`);
          if (o) lepsi++;
        } else {
          jenHrac++;
          over(!o, `${d.id} + ${u.id}: parťák z toho nic nemá, a přesto by si ji vzal`);
        }
      }
  over(lepsi > 60, `jen ${lepsi} vylepšených zbraní je pro parťáka lepších`);
  over(jenHrac > 20, `jen ${jenHrac} úprav, ze kterých parťák nic nemá`);
}

// ═════════ 4. kolik akcí rána stojí: karta, batoh i boj řeknou totéž ═══
{
  const { f } = boj() as any;
  // „palicí udeříš za 5 akcí místo 6“: od síly 6 a jen zblízka
  for (const d of Object.values(ITEMS).filter(d => d.slot === 'zbran' && d.dmg && !d.hod)) {
    const [slaby, silny] = [5, 6].map(x => ((S.a.sil = x), akciNaRanu(d)));
    over(slaby - silny === (!d.ammo && (d.ap || 0) >= 6 ? 1 : 0), `${d.id}: se silou 5 stojí ${slaby} akcí, se silou 6 ${silny}`);
  }
  for (const d of Object.values(ITEMS).filter(d => d.slot === 'zbran' && d.dmg && !d.hod))
    for (const sil of [3, 5, 6, 8, 10]) {
      S.a.sil = sil;
      const s = mk(d.id, 1);
      if (d.ammo) s.z = d.mag || 1;
      S.eq.zbran = s;
      const F = facts(s),
        akci = +(F.find(x => /^\d+ akc/.test(x)) || '0').split(' ')[0],
        boj0 = f.cena(s)[0];
      over(akci === akciNaRanu(d), `${d.id}, síla ${sil}: karta ${akci} akcí, rána stojí ${akciNaRanu(d)}`);
      over(boj0 === akci, `${d.id}, síla ${sil}: karta ${akci} akcí, boj ${boj0}`);
      over(f.cost() === akci, `${d.id}, síla ${sil}: karta ${akci} akcí, v ruce ${f.cost()}`);
      over(zaTah(s) >= 1 || akci > 9, `${d.id}: ${zaTah(s)}× za tah`);
      // parťák sílu hráče nemá
      const q: any = { id: 'p', name: 'Jan', lvl: 2, dov: {} };
      over(
        +facts(s, q)
          .find(x => /^\d+ akc/.test(x))!
          .split(' ')[0] === d.ap,
        `${d.id}: karta parťáka počítá s cizí silou`
      );
    }
}

// ═════════ 5. jak dlouho to potrvá: co slíbí tlačítko, o tolik se posunou hodiny ═══
{
  const svet = () => {
      const { G } = nova('vorkuta', 777);
      G.pass = ((m: number) => void (S.t += m)) as any;
      G.poSmrti = () => false;
      S.vyz = VYZKUM.map(x => x.id);
      return G;
    },
    mer = (co: string, G: any, slib: number, f: () => unknown) => {
      const t = S.t,
        r = f();
      over(Math.abs(S.t - t - slib) < 0.01, `${co}: slíbeno ${slib} min, uběhlo ${S.t - t} (${r})`);
      void G;
    };
  for (const A of AUTA.filter(a => a.kudy !== 'koleje'))
    for (const [st, mam] of [
      [40, 3],
      [40, 60],
      [85, 60]
    ]) {
      const G = svet(),
        a = auto(A.id, 'o', 'vorkuta', { st });
      S.auta = [a];
      S.dov.mec = 90;
      add(S.store, mk('soucastky', mam));
      const ma = O.bezSverenych('soucastky');
      if (ma < 1 || !D.planOprav(a, ma).length) continue;
      mer(`oprava ${A.id} z ${st} %`, G, D.dobaOpravy(a, ma), () => D.opravAuto(G, a));
    }
  {
    const G = svet(),
      a = auto('uaz', 'u', 'vorkuta', { st: 0, vrak: 1 });
    S.auta = [a];
    for (const [i, n] of D.cenaVraku(a)) add(S.store, mk(i, n));
    mer('vrak', G, D.VRAK_MIN, () => D.opravVrak(G, a));
  }
  {
    const G = svet(),
      z = K.dilaTu(G.c)[0];
    over(!!z, 've Vorkutě nejde postavit nic');
    if (z) {
      for (const [i, n] of z.kos) add(S.store, mk(i, n));
      mer('kostra', G, K.KOSTRA_MIN, () => K.zalozDilo(G, z));
    }
  }
  nova('vorkuta', 777);
  S.t = 1440 * 20 + 600;
  over(casPrace(332) === '5 h 32 min, do 15:32', `čas práce: ${casPrace(332)}`);
  over(/zítra$/.test(casPrace(900)), `přes půlnoc: ${casPrace(900)}`);
  // kdo hodiny posune, ten to má v bublině: okno po okně, tlačítko po tlačítku
  const T: [string, string, number][] = [
    ['garaz', 'data-vrak', 1],
    ['garaz', 'data-opr', 1],
    ['garaz', 'data-stav', 1],
    ['garaz', 'data-up', 1],
    ['nadrazi', 'data-vrak', 1],
    ['nadrazi', 'data-postav', 1],
    ['nadrazi', 'data-dilo', 1],
    ['moc', 'data-opr', 0],
    ['tuning', 'data-mon', 1]
  ];
  for (const [okno, tl, musi] of T) {
    const src = fs.readFileSync(`src/ui/${okno}.ts`, 'utf8'),
      // od tlačítka po jeho zavírací značku
      kusy = src
        .split(`<button`)
        .slice(1)
        .map(k => k.split('</button>')[0])
        .filter(k => new RegExp(`\\s${tl}(?![a-z])`).test(k));
    if (!musi && !kusy.length) continue;
    over(kusy.length > 0, `${okno}: tlačítko ${tl} se nenašlo`);
    over(
      kusy.some(k => /trvaR\(|casPrace\(/.test(k)),
      `${okno} ${tl}: neřekne, jak dlouho to potrvá`
    );
  }
  over(MO.TRAFO_MIN > 0, 'trafostanice nemá čas');
}

// ═════════ 6. plánovač ví, co ví stroj: kde zalévá přehrada, tam vodu nechce ═══
{
  const { G } = nova('saratov', 4242),
    Y = G.yard;
  S.vyz = VYZKUM.map(x => x.id);
  let poli = 0;
  for (const zavlaha of [false, true]) {
    Object.assign(Y.env, { obd: 2, snih: false, T: 18, spi: false, zavlaha });
    for (const i of vyrobky(Y)) {
      const P = spocitej(Y, i, 3).L,
        p = P.find(q => q.k === 'pole');
      if (!p) continue;
      poli++;
      const R0 = Y.vstupyR('pole', { in: [['voda', 1]] } as any).length;
      over(R0 === (zavlaha ? 0 : 1), `pole při závlaze ${zavlaha}: voda ${R0}`);
      // jen z pole a z ničeho jiného: voda na seznamu je právě ta jeho
      if (P.length <= 2 && P.every(q => q.k === 'pole' || q.i === 'voda'))
        over(P.some(q => q.i === 'voda') === !zavlaha, `${i}, závlaha ${zavlaha}: voda na seznamu ${!zavlaha ? 'chybí' : 'zbyla'}`);
    }
    const q = spocitej(Y, 'obili', 5).L;
    over(q.some(x => x.i === 'voda') === !zavlaha, `obilí, závlaha ${zavlaha}: ${q.map(x => x.i).join(' ')}`);
  }
  over(poli >= 4, `plánovač vyzkoušel jen ${poli} receptů z pole`);
}

// ═════════ 7. vysílání: kronika řekne odkud a úkol se splní jen tím, co má v názvu ═══
{
  const { G } = nova('vorkuta', 4242);
  G.xp = () => {};
  const ukol = () => G.checkGoals && S.mos?.byl.ostankino;
  V.vysli(G, 'kdo' as any, 'doma');
  const den = () => (S.denik || []).map(q => q[2]).filter(t => /Svazu/.test(t));
  over(den().length === 1 && /z vlastního vysílače/.test(den()[0]), `kronika po domácím: ${den().join(' | ')}`);
  over(!ukol(), 'úkol s Ostankinem splnilo domácí vysílání');
  V.vysli(G, 'kdo' as any, 'vez');
  over(den().length === 2 && /z Ostankina/.test(den()[1]), `kronika po Ostankinu: ${den().join(' | ')}`);
  over(!!S.mos?.byl.ostankino, 'vysílání z Ostankina se nezapsalo');
  V.vysli(G, 'kdo' as any, 'vez');
  over(den().length === 2, 'kronika to píše pokaždé');
}

// ═════════ 8. Moskva: odkudkoliv na mapu, na místě ke dveřím, z cizí čtvrti na plán ═══
{
  const MOSK = Object.keys(smerCile).filter(i => smerCile[i] === 'mosk'),
    ui = (G: any, kam: string[]): any => ({
      G,
      map: (k: string, m = '') => kam.push(`${k}:${m}`),
      close() {},
      vejdi: (e: any) => kam.push('dveře:' + e.b)
    });
  // kdo začíná rovnou v Moskvě, ten už na místě je
  for (const k of KRAJE.filter(k => k.id !== 'moskva')) {
    const { G } = nova(k.start, 4242);
    for (const id of MOSK) {
      const kam: string[] = [],
        q = kamUkol(ui(G, kam), id);
      q?.f();
      over(kam[0] === 'zeme:moskva', `${k.start}, ${id}: vede ${kam[0] || 'nikam'}`);
    }
    // a u každého úkolu směru je aspoň rada
    for (const [, g] of ukolySmeru())
      if (!['zatrat', 'm_dojed'].includes(g.id)) over(!!g.h || !!kamUkol(ui(G, []), g.id), `${g.id}: bez rady i bez cesty`);
  }
  const { G } = nova('moskva', 4242);
  for (let c = 0; c < 7; c++) {
    if (c) presun(G, idCtvrti(c));
    const vec = (b: any) => G.city.blds[b] as any,
      doslo: number[] = [];
    G.floor = null as any;
    G.act = ((kam: any, _b: any, f: any) => (doslo.push(G.city.entries.findIndex((e: any) => e.out === kam)), f?.())) as any;
    const jdi = (id: string) => {
      doslo.length = 0;
      const kam: string[] = [],
        q = kamUkol(ui(G, kam), id);
      q?.f();
      const e = G.city.entries[doslo[0]];
      return { kam, b: e && vec(e.b) };
    };
    delete mos().maj[c];
    const v = jdi('m_ctvrt1');
    over(v.b?.vez === c, `čtvrť ${c}: k věži vede ${v.b ? 'jiný dům' : v.kam[0] || 'nic'}`);
    mos().maj[c] = dayN();
    over(jdi('m_ctvrt3').kam[0] === 'mesto:', `čtvrť ${c}: věž svítí a úkol nevede na plán`);
    const m = jdi('m_dolu');
    over(m.b?.stanic != null || m.kam[0] === 'mesto:', `čtvrť ${c}: do metra nevede nic`);
    over(jdi('m_vysilej').kam[0] === 'mesto:', `čtvrť ${c}: na Výstaviště nevede plán`);
    over(!kamUkol(ui(G, []), 'm_dojed'), 'v Moskvě se pořád posílá do Moskvy');
  }
  presun(G, VYSTAVISTE);
  let sel = false;
  G.act = (() => (sel = true)) as any;
  G.around1 = (() => []) as any;
  kamUkol(ui(G, []), 'm_vysilej')?.f();
  over(sel, 'na Výstavišti úkol k televizní věži nedovede');
}
konec();

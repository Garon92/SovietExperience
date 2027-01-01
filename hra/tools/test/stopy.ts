// Co hra dá, vezme nebo slíbí, to musí sedět na kus: náboje v kulometu, zboží na korbě, trubky v šabloně.
// A schopnost, výzkum i podmínka volby platí přesně tam, kde to o sobě říkají. Každý případ má i dvojče, na kterém se nic měnit nesmí.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import * as THREE from 'three';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Dvur } from '../../src/game/dvur';
import { Yard, nabij, nabito, vystrel, rozeberStroj } from '../../src/game/yard';
import { POV, SCH } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { ITEMS } from '../../src/data/items';
import { FOES } from '../../src/data/rules';
import { KULOMET, NABOJE } from '../../src/data/vyroba';
import { SIT } from '../../src/data/situace';
import { VSECHNY } from '../../src/data/hlasy';
import { MALE } from '../../src/data/hlasy-male';
import { UZEL } from '../../src/data/vyroba';
import { RECM } from '../../src/data/kraft';
import { semeno } from '../../src/data/mista';
import { R, rng } from '../../src/core/rng';
import { velikost, zapomen } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { Fight } from '../../src/game/combat';
import { Level, E_WALL } from '../../src/world/level';
import { Stavby } from '../../src/ui/stavba';
import * as tov from '../../src/game/tovarna';
import * as D from '../../src/game/dilna';
import { nove, denPraci } from '../../src/game/cestuj';
import { smi, zaplat, ucin } from '../../src/game/rezie';
import { rad, pridejHlas, prijelH, hlasTady, hl } from '../../src/game/hlasy';
import { hlidejHlas, usad } from '../../src/game/uhlasu';
import { jmenovana } from '../../src/game/nalezy';
import { novyClovek } from '../../src/game/lide';
import { novyCrew, PRACED, naCo, denDoma, hlidkuji } from '../../src/game/domov';
import { vysli, denVyprav } from '../../src/game/vyprava';
import { dokonci } from '../../src/game/vyzkum';
import { odhad } from '../../src/game/obrana';
import { odpovedi } from '../../src/game/tahy';
import { sanceV } from '../../src/game/rezie';
import { zapomenLidi } from '../../src/game/people';
import { vezmi } from '../../src/game/vyvoj';
import { SPD } from '../../src/game/units';
import { audio } from '../../src/audio/audio';
import { S, setS, newSave, zTextu, mk, kusy, has, nabiti, zKrabic } from '../../src/core/state';

let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 30 && console.log('CHYBA ' + t))),
  bez = () => {},
  J = JSON.stringify;
audio.sfx = audio.scene = bez as any;
SPD.sim = true;
zapomen.nove = (id: string, seed: number, danger: number, m: any) =>
  Game.fresh(id, seed, danger, KRAJ[m.kraj].biome, { kraj: m.kraj, vel: velikost(m), cast: +(id.split('#')[1] || 1) - 1 } as any);
function nova(id = 'saratov', seed = 123457) {
  setS(null as any);
  semeno(seed);
  zapomenLidi();
  const c = Game.fresh(id, seed, 1, KRAJ[MESTO[id].kraj].biome, { kraj: MESTO[id].kraj, vel: velikost(MESTO[id]), prvni: true } as any),
    city = postav(c, true);
  c.base = city.home!;
  c.own = [[c.base.b, c.base.sec, c.base.floor, c.base.flat].join('/')];
  const tvar = { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' };
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar, rod: 'sever', str: [], a: { ...POV.hornik.a } } as any, seed, id, c);
  S.dom = id;
  S.t = 12 * 1440 + 720;
  delete (S as any).uvod;
  Object.assign(S, { inv: [], store: [], eq: {}, parta: [], zamky: [], umi: [], uc: [], hrnec: [], rub: 5000, dluhy: [], auta: [] });
  const zpravy: string[] = [],
    okna: any[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{ c, city, yard: new Yard(c, city), units: [], street: [], druzi: [], vzkazy: [], floor: null, mode: 'volno', lock: false },
      ...{ me: { x: 1, z: 1, path: [], play: bez, head: null }, lvl: { y: 0 }, e: { shake: 0, scene: new THREE.Scene() } },
      ...{ isHome: () => true, hrozi: () => null, spust: (v: any) => okna.push(v), save: bez, act: (_: any, __: any, f: any) => (f(), true) },
      ui: { toast: (t: string) => zpravy.push(t), float: bez }
    };
  for (const k of ['xp', 'look2', 'dress', 'checkGoals', 'calm', 'rebuild', 'moodNow', 'prekresli']) V[k] = bez;
  for (const k of ['hud', 'banner', 'close', 'news']) V.ui[k] = bez;
  V.pass = (m: number) => void (S.t += m);
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  return { G, c, zpravy, okna };
}

const nahraj = () => setS(zTextu(J(S))!);
const NAB = ['naboje9', 'naboje762', 'naboje12'];
const misto = (Y: Yard, k: string, kde = 0): [number, number] => {
  for (let z = 6; z < Y.E.h - 6; z++) for (let x = 6; x < Y.E.w - 14; x++) if (!Y.why(k as any, x, z, 0) && !kde--) return [x, z];
  throw Error('není místo pro ' + k);
};
/** Dost pravidel na to, aby se dalo stavět i bez obrazu. */
function stavitel(G: any) {
  const P = Dvur.prototype as any;
  Object.assign(G, { count: P.count, can: P.can, pay: P.pay, solids: bez, xp: bez, checkGoals: bez });
  Object.assign(G, { uklidCena: () => ({ ne: '' }), yv: { showPlan: bez, showGhost: bez, spark: bez } });
  const B: any = new Stavby({ G, toast: bez, float: bez, close: bez } as any);
  return Object.assign(B, { tool: 'pas', on: true, draw: bez, sfx: bez, hint: bez, bezNahledu: bez });
}

// ——— 1. náboje v kulometu: co se do něj dalo a nevystřílelo, to se vrátí, po ráži a na kus ———
{
  const soucet = (L: any[]) => NAB.map(i => has(L, i));
  for (const [j, dej] of [
    [6, 0, 0],
    [5, 0, 0],
    [0, 10, 0],
    [0, 0, 12],
    [6, 5, 4],
    [1, 0, 0],
    [7, 3, 5],
    [0, 0, 0]
  ].entries())
    // prettier-ignore
    for (const ran of [0, 1, 6, 9, 99])
      for (const cesta of ['ruka', 'pás', 'stará hra', 'zpátky od pána']) {
        if (cesta === 'stará hra' && (dej[1] || dej[2])) continue;
        const { G } = nova(),
          Y: Yard = G.yard,
          [x, z] = misto(Y, 'kulomet'),
          m = Y.put('kulomet', x, z, 0, {} as any) as any,
          kdo = `kulomet ${dej} po ${ran} ranách, ${cesta}`;
        S.store = [];
        let dal = [...dej];
        if (cesta === 'pás') {
          dal = [0, 0, 0];
          NAB.forEach((i, q) => {
            for (let n = Math.ceil(dej[q] / NABOJE[i]); n > 0 && Y.accept(m, i); n--) {
              Y.give(m, i);
              dal[q] += NABOJE[i];
            }
          });
          over(m.am === dal[0] + dal[1] + dal[2] && m.am <= KULOMET.max, `${kdo}: nabito ${m.am}, přijelo ${dal}`);
        } else if (cesta === 'stará hra') m.am = dej[0];
        else NAB.forEach((i, q) => dej[q] && nabij(m, i, dej[q]));
        const celkem = dal.reduce((a, b) => a + b, 0),
          s = Math.min(ran, m.am || 0);
        for (let q = 0; q < s; q += 2) vystrel(m, Math.min(2, s - q));
        over((m.am || 0) === celkem - s, `${kdo}: zbývá ${m.am}`);
        const zbylo = NAB.map(i => nabito(m).find(q => q[0] === i)?.[1] || 0);
        over(zbylo.reduce((a, b) => a + b, 0) === celkem - s, `${kdo}: po rážích ${zbylo}`);
        over(zbylo.every((n, q) => n <= dal[q]), `${kdo}: ráže, která v něm nebyla: ${zbylo}`);
        S.store = [];
        nahraj();
        G.c = S.cities[S.city];
        G.yard = new Yard(G.c, G.city);
        const o = G.yard.mach(x, z);
        if (cesta === 'zpátky od pána') {
          rozeberStroj(o, G.yard.rec(o));
          over(J(soucet(S.store)) === J(zbylo), `${kdo}: rozebraný ho vrátil jako ${soucet(S.store)}, mělo být ${zbylo}`);
          continue;
        }
        const r = G.yard.take(x, z);
        over(J(soucet(S.store)) === J(zbylo), `${kdo}: ve skladu ${soucet(S.store)}, mělo být ${zbylo}`);
        for (const [q, i] of NAB.entries()) over((r.back.find((b: any) => b[0] === i)?.[1] || 0) === zbylo[q], `${kdo}: hlásí jiný počet ${i}`);
        // materiál ze stroje se nezměnil
        over(j !== 7 || S.store.length > 0, `${kdo}: ze stroje nic nezbylo`);
      }
  // jiný stroj vrací krabičky, tak jak je dostal: na pásu je jedna věc jedna krabička
  const { G } = nova(),
    Y: Yard = G.yard,
    [x, z] = misto(Y, 'pas');
  Y.lay(x, z, 0);
  Y.index();
  S.store = [];
  Y.y.b[0].its = [['naboje9', 0.5, 0]];
  const r = Y.take(x, z)!;
  over(
    has(S.store, 'naboje9') === ITEMS.naboje9.stack && r.back.some(q => q[0] === 'naboje9' && q[1] === ITEMS.naboje9.stack),
    'krabička z pásu se změnila'
  );
}

// ——— 2. zboží od hlasu: zaplacený počet přijede celý, ať ho veze kdokoliv ———
{
  const v: any = [...VSECHNY, ...MALE].find((v: any) => v.o?.some((o: any) => o.ok?.skl?.some((q: any) => NAB.includes(q[0]))));
  over(v, 'v datech už není žádná větší zásilka nábojů');
  for (const typ of ['', 'uaz', 'ural', 'kolo'])
    for (const doma of [true, false]) {
      const { G } = nova(),
        d0 = S.dom,
        o = v.o.find((o: any) => o.ok?.skl?.some((q: any) => NAB.includes(q[0])));
      S.t += 20 * 1440;
      const h = pridejHlas(1, v.id)!,
        kde = h.m;
      S.cities[S.city]!.sklad = S.store;
      S.cities[kde] ||= nove(kde);
      S.city = kde;
      G.c = S.cities[kde];
      prijelH();
      S.store = [];
      if (!doma) {
        S.dom = '' as any;
        for (const c of Object.values(S.cities)) c!.own = [];
      }
      S.auta = typ ? [{ id: 'a1', t: typ, kde: S.city, st: 92, up: [], nak: [] } as any] : [];
      S.rub = 9999;
      const domaL = () => (doma ? S.cities[d0]!.sklad || [] : []),
        vse = () =>
          o.ok.skl.map(
            ([i]: any) =>
              has(S.inv, i) + has(S.auta?.[0]?.nak || [], i) + has(domaL(), i) + (S.dodavky || []).filter(q => q.i === i).reduce((a, q) => a + q.n, 0)
          ),
        pred = vse(),
        r = ucin(G, o.ok, { hlas: v.id } as any, 'hlas');
      const cil = o.ok.skl.map((q: any, j: number) => pred[j] + q[1]);
      over(J(vse()) === J(cil), `zásilka ${typ || 'pěšky'}${doma ? '' : ' bez domova'}: ${vse()}, mělo být ${cil}`);
      over(
        o.ok.skl.every(([i, n]: any) => r.got.filter((q: any) => q.i === i).reduce((a: number, q: any) => a + q.n, 0) === n),
        `zásilka ${typ}: hláška slibuje jiný počet`
      );
      if (!doma) continue;
      nahraj();
      G.c = S.cities[S.city];
      S.t += 5 * 1440;
      denPraci(G, []);
      over(J(vse()) === J(cil), `zásilka ${typ || 'pěšky'} po dovezení: ${vse()}, mělo být ${cil}`);
    }
}

// ——— 3. šablona: platí se jen to, co přibude, a krok zpět vrátí přesně tolik ———
for (const presah of [0, 1, 2, 4, 5])
  for (const pec of [false, true]) {
    const { G } = nova(),
      Y: Yard = G.yard,
      B = stavitel(G);
    S.vyz = ['potrubi'] as any;
    S.store = [mk('srot', 200), mk('cihly', 200), mk('prkna', 200), mk('soucastky', 100), mk('drat', 100), mk('ocel', 100), mk('cu', 100)];
    let x = 0,
      z = 0;
    hledej: for (z = 8; z < Y.E.h - 6; z++)
      for (x = 8; x < Y.E.w - 14; x++) {
        let ok = true;
        for (let i = 0; i < 12 && ok; i++) for (let j = 0; j < 4 && ok; j++) ok = !Y.why('pas', x + i, z + j, 0);
        if (ok) break hledej;
      }
    const poc = Y.y.m.length;
    for (let i = 0; i < 5; i++) B.kus('potrubi', x + i, z, true);
    if (pec) B.kus('sloup', x, z + 1, true);
    over(Y.y.tr!.length === 5 && Y.y.m.length === +pec + poc, 'předloha šablony nestojí');
    const s = tov.ulozSablonu(G, x, z, x + 4, z + (pec ? 1 : 0))!;
    B.tool = 'sablona';
    B.sab = s;
    B.zpetL.length = 0;
    const st = () => [Y.y.tr!.length, Y.y.m.length, has(S.store, 'srot'), has(S.store, 'prkna'), has(S.store, 'cihly')],
      pred = st(),
      xp = x + 5 - presah;
    B.tap(xp + 2.5, z + 0.5 + (pec ? 0.5 : 0), xp + 2, z);
    const po = st(),
      kdo = `šablona s přesahem ${presah}${pec ? ' a strojem' : ''}`;
    over(po[0] - pred[0] <= 5 - presah, `${kdo}: přibylo ${po[0] - pred[0]} trubek`);
    if (!pec)
      over(
        po[0] - pred[0] === 5 - presah && pred[2] - po[2] === 2 * (po[0] - pred[0]),
        `${kdo}: ${po[0] - pred[0]} trubek za ${pred[2] - po[2]} šrotu`
      );
    if (!pec && presah === 5) over(!B.zpetL.length && !!tov.sablonaJde(G, s, xp, z).vadi, `${kdo}: tvrdí, že je co stavět`);
    if (B.zpetL.length) B.zpet();
    over(J(st()) === J(pred), `${kdo}: po kroku zpět ${st()}, bylo ${pred}`);
  }

// ——— 4. kopie obrněného stroje: celý je celý, poškozený se kopírováním nespraví ———
for (const dil of [1, 0.5]) {
  const { G } = nova(),
    Y: Yard = G.yard;
  stavitel(G);
  S.vyz = ['k_ural'] as any;
  S.store = [mk('plat', 4)];
  const [x, z] = misto(Y, 'pec'),
    m = Y.put('pec', x, z, 0, {} as any) as any;
  m.hp = Y.hpMax(m) * dil;
  tov.nastavPodle(G, m, { k: 'pec', pr: { pl: 1 } } as any);
  over(m.pr?.pl === 1 && has(S.store, 'plat') === 3, 'kopie nedostala plát');
  // plát poškození neopraví ani nepřidá: chybí pořád stejný díl
  over(Math.abs(m.hp - Y.hpMax(m) * dil) < 1e-6, `kopie s plátem má ${m.hp} z ${Y.hpMax(m)}, byla na ${dil * 100} %`);
}

// ——— 5. dílna: vyrobí se celé, nebo se nic nenačne ———
{
  const dilna = (leto: boolean, L: any[]) => {
    const { G, c } = nova('tula', 171995);
    S.t = 720 + 1440 * (leto ? 15 : 0);
    c.stations.kamna = 1;
    c.stan = { kamna: c.own[0] } as any;
    c.topi = S.t + 300;
    S.store = L;
    G.floor = { b: { id: c.base.b }, sec: c.base.sec, f: c.base.floor, puts: [], room: () => undefined };
    return G;
  };
  const stav = () => J(S.store.map(s => [s.i, s.n]).sort()) + S.t;
  for (const leto of [true, false]) {
    const G = dilna(leto, [mk('obili', 2), mk('prkna', 2), mk('sul', 1)]),
      r = RECM.chleb,
      n = D.nejvic(G, r),
      pred = stav(),
      ok = n > 0 && D.vyrobVse(G, r);
    over(
      leto ? n === 0 && stav() === pred : n === 1 && ok && has(S.store, 'chleb') === r.n,
      `chleba ${leto ? 'bez sněhu' : 'ze sněhu'}: nabízí ${n}, vyrobeno ${has(S.store, 'chleb')}`
    );
  }
  for (const [L, cil] of [
    [
      [
        ['obili', 2],
        ['voda', 1]
      ],
      1
    ],
    [
      [
        ['obili', 2],
        ['voda', 1],
        ['sul', 1]
      ],
      1
    ],
    [[['chleb', 2]], 1],
    [[['obili', 1]], 0],
    [[], 0]
  ] as [[string, number][], number][]) {
    const G = dilna(
        true,
        L.map(q => mk(...q))
      ),
      r = RECM.suchary,
      n = D.nejvic(G, r),
      kdo = 'suchary z ' + (L.map(q => q.reverse().join('× ')).join(', ') || 'ničeho');
    over(!!n === !!cil, `${kdo}: nabízí ${n}`);
    const pred = stav();
    over(D.vyrobVse(G, r) === !!cil && (cil ? has(S.store, 'suchary') === r.n : stav() === pred), `${kdo}: výroba dopadla jinak, než nabízí`);
    if (!cil)
      over(
        D.rozpis(G, r).chybi.every(q => D.nutne(r).some(i => i[0] === q[0])),
        `${kdo}: chybí prý něco, co v receptu není`
      );
  }
  // napříč celou knihou: co se nabízí, to jde i vyrobit
  let zk = 0;
  const G = dilna(false, []);
  for (const s of ['kamna', 'ponk', 'chemie', 'sici']) (S.cities[S.city]!.stations as any)[s] = 3;
  const t0 = performance.now();
  for (let j = 0; j < 40; j++)
    for (const r of Object.values(RECM) as any[]) {
      const h = rng(j * 977 + zk);
      S.store = Object.keys(ITEMS).filter(i => !ITEMS[i].slot && h.ch(0.25)).map(i => kusy(i, h.int(1, 4))); // prettier-ignore
      const n = D.nejvic(G, r, 5);
      zk++;
      if (n) {
        const bylo = has(S.store, r.out);
        over(D.vyrobVse(G, r, 1) && has(S.store, r.out) >= bylo - 9, `${r.id}: nabízí ${n}×, ale vyrobit nejde`);
      }
    }
  over(performance.now() - t0 < 6000, `rozpis receptů trvá moc dlouho: ${Math.round(performance.now() - t0)} ms na ${zk}`);
}

/** Kus stránky, na kterém se kreslí měřič signálu. Tady na něj nikdo nekouká. */
const prvek = (): any => new Proxy(() => prvek(), { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : prvek()), set: () => true });
(globalThis as any).document ??= prvek();
(globalThis as any).requestAnimationFrame ??= () => 0;
// ——— 6. přijde za hráčem, i když na něj čeká venku; a neruší ho, když má práci ———
for (const v of VSECHNY.filter((v: any) => v.trasa) as any[]) {
  const { G } = nova();
  S.t += 1440 * (v.den || 1) * 2 * (v.trasa.length - 1);
  const t = rad(v, 3),
    h: any = pridejHlas(1, v.id);
  h.st = 1;
  const id = t[1].m;
  S.t = t[1].od - 10;
  S.cities[id] ||= nove(id);
  S.city = id;
  S.dom = '' as any;
  G.c = S.cities[id];
  prijelH();
  G.city = postav(G.c);
  G.yard = new Yard(G.c, G.city);
  const [x, z] = G.city.start || G.city.entries[0].out;
  Object.assign(G, { floor: null, scena: null, cam: null, rd: null, goalAct: null, view: { mask: [] }, cekaDni: 0 });
  Object.assign(G.me, { x, z, px: x + 0.5, pz: z + 0.5, dist: () => 99 });
  Object.assign(G.ui, { cur: '', ulc: { on: false }, tma: bez, root: prvek() });
  G.npc = (n: any, p: any, L: any[]) => (
    L.push({ id: n.id || 'n', npc: n, x: p[0], z: p[1], st: 'klid', side: 'klid', path: [], dist: () => 9 }),
    L.at(-1)
  );
  G.foe = (_: string, id: string, p: any, L: any[]) => (L.push({ id, x: p[0], z: p[1], st: 'klid', side: 'zly', path: [], dist: () => 9 }), L.at(-1));
  let krat = 0;
  G.obnovVen = () => (krat++, (G.street = []), (G.city = postav(G.c)), usad(G));
  hl().dal = [1e9, 1e9, 1e9];
  const hlas = () => G.city.spots.some((s: any) => s.t === 'hlas'),
    tik = async () => (hlidejHlas(G, 1), await new Promise(r => setTimeout(r, 0)), await 0);
  over(!hlas(), `${v.id}: je tu ještě před příjezdem`);
  await tik();
  over(!krat, `${v.id}: překreslilo se, i když se nic nestalo`);
  S.t += 11;
  // rozdělaná věc má přednost
  for (const [co, zpet] of [
    [() => (G.ui.cur = 'bag'), () => (G.ui.cur = '')],
    [() => (G.mode = 'boj'), () => (G.mode = 'volno')],
    [() => (G.me.path = [[1, 1]]), () => (G.me.path = [])],
    [() => (G.goalAct = {}), () => (G.goalAct = null)],
    [() => (G.lock = true), () => (G.lock = false)],
    [() => (G.scena = {}), () => (G.scena = null)],
    [() => (G.street = [{ angry: true, side: 'zly', path: [], dist: () => 3 }]), () => (G.street = [])]
  ]) {
    co();
    await tik();
    over(!krat, `${v.id}: příjezd skočil do rozdělané věci (${co})`);
    zpet();
  }
  await tik();
  over(krat === 1 && hlas() && hlasTady()?.v.id === v.id, `${v.id}: přijel, ale na ulici nic není`);
  over(!G.lock, `${v.id}: po příjezdu zůstala hra zamčená`);
  await tik();
  over(krat === 1, `${v.id}: překresluje se pořád dokola`);
  // odjede: ulice je zase prázdná
  S.hl!.L = [];
  await tik();
  over(krat === 2 && !hlas(), `${v.id}: odjel a pořád tu stojí`);
}

// ——— 7. volba s předmětem i dovedností chce obojí a řekne, co z toho chybí ———
{
  let kolik = 0;
  for (const v of [...VSECHNY, ...MALE, ...SIT] as any[])
    for (const o of v.o || []) {
      const ma = [o.ma && 'ma', o.da && 'da', o.jid && 'jid', o.strel && 'strel', o.rub && 'rub', o.pet && 'pet'].filter(Boolean),
        umi = [o.a && 'a', o.dov && 'dov', o.um && 'um'].filter(Boolean);
      if (ma.length + umi.length < 2 || o.cls || o.str || o.rys || o.lidi || o.ma?.[0]?.[0] === '#') continue;
      kolik++;
      const vse = [...ma, ...umi];
      for (const bez of [null, ...vse, 'nic']) {
        const { G } = nova(),
          je = (k: string) => bez !== 'nic' && bez !== k,
          L: any[] = [];
        S.rub = o.rub && je('rub') ? o.rub : 0;
        S.mos = { pet: o.pet && je('pet') ? o.pet : 0 } as any;
        if (o.ma && je('ma')) L.push(kusy(o.ma[0], 1));
        for (const [i, k] of o.da || []) if (je('da')) L.push(kusy(i, k));
        if (o.jid && je('jid')) L.push(kusy('chleb', o.jid));
        if (o.strel && je('strel')) L.push(Object.assign(mk('pistole'), { z: 6 }), kusy('naboje9', 20));
        S.inv = L.map(s => (Array.isArray(s) ? s[0] : s));
        if (o.a) S.a[o.a[0] as 'sil'] = je('a') ? o.a[1] : o.a[1] - 1;
        if (o.dov) S.dov[o.dov[0] as 'mec'] = je('dov') ? o.dov[1] : o.dov[1] - 1;
        if (o.um) S.umi = je('um') ? [o.um] : [];
        const m = smi(o, G, 'cesta'),
          kdo = `${v.id} „${o.cs}“ bez: ${bez || 'ničeho'}`;
        // předmět, který je sám jídlem, se dá počítat obojím
        if (bez === 'jid' && o.da?.some(([i]: any) => ITEMS[i].cat === 'jidlo')) continue;
        over(m.vid && m.ok === !bez, `${kdo}: ${m.ok ? 'jde' : 'nejde'} (${m.proc})`);
        if (bez) over(!!m.proc && m.proc.split(' · ').length === (bez === 'nic' ? vse.length : 1), `${kdo}: řekne jen „${m.proc}“`);
        else over(!umi.length || !!m.dik, `${kdo}: neřekne, díky čemu to jde`);
      }
    }
  over(kolik >= 7, `voleb se dvěma podmínkami je jen ${kolik}`);
}

// ——— 8. kolik ran volba chce, tolik nábojů musí být ———
for (const n of [1, 2, 3])
  for (const zas of [0, 1, 2, 3, 6])
    for (const zal of [0, 1, 2, 5])
      for (const kde of ['ruka', 'druhá', 'batoh']) {
        const { G } = nova(),
          g = Object.assign(mk('pistole'), { z: zas }) as any,
          o = { cs: 'x', ic: 'gun', p: 100, strel: n, ok: { t: '' } } as any;
        S.inv = zal ? [kusy('naboje9', zal)] : [];
        if (kde === 'batoh') S.inv.push(g);
        else (S.eq as any)[kde === 'ruka' ? 'zbran' : 'zbran2'] = g;
        const m = smi(o, G, 'cesta'),
          kdo = `${n} ran, v zásobníku ${zas}, u sebe ${zal}, zbraň ${kde}`;
        over(m.ok === zas + zal >= n, `${kdo}: ${m.ok ? 'jde' : 'nejde'}`);
        if (!m.ok) {
          over(zas + zal > 0 ? /náboje/.test(m.proc!) : /nabitá/.test(m.proc!), `${kdo}: říká „${m.proc}“`);
          continue;
        }
        zaplat(o, 'cesta', G);
        over(g.z + has(S.inv, 'naboje9') === zas + zal - n, `${kdo}: ubylo ${zas + zal - g.z - has(S.inv, 'naboje9')}`);
      }

// ——— 9. boj: nic nejde skrz zeď, první výstřel je výstřel a kladivo rozbije pancíř ———
const boj = (umi: string[]) => {
  const { G } = nova();
  S.uvod = false as any;
  S.umi = [...umi];
  S.hold = 'zbran';
  G.lvl = new Level('patro', 0, 0, 20, 7);
  Object.assign(G.me, { x: 2, z: 3, px: 2, pz: 3, side: 'ja', fx: {}, face: bez, anim: async () => {} });
  Object.assign(G, { calm: bez, night: () => 0, floor: { b: { id: 0 }, sec: 0, f: 0 }, mode: 'boj' });
  for (const k of ['combat', 'odsun']) G.ui[k] = bez;
  const f: any = Object.assign(Object.create(Fight.prototype), {
    ...{ G, tiles: { count: 0 }, ef: { vKouri: () => false, zrusPlan: bez }, my: true, ap: 99, mates: [], foes: [], down: [], round: 1 },
    ...{ zuri: new Set(), used: new Set(), busy: false, over: false, radKolo: {}, reach: new Map(), part: 'telo', sipky: 0, cd: 0 },
    ...{ calc: bez, occ: () => false, blow: bez, blood: bez, done: bez, check: bez, after: bez }
  });
  G.F = f;
  const zly = (x: number, z = 3, id = 'vojak') => {
    const d = (FOES as any)[id],
      u: any = {
        ...{
          x,
          z,
          px: x,
          pz: z,
          side: 'zly',
          y: 0,
          k: 1,
          mor: 75,
          st: 'zly',
          hp: 900,
          max: 900,
          fx: {},
          id: 'e' + f.foes.length,
          foe: d,
          D: 1,
          uhnul: 0
        },
        ...{ a: { look: d.look[0] }, play: bez, face: bez, head: null, ry: -Math.PI / 2, path: [] },
        dist(v: any) {
          return Math.max(Math.abs(this.x - v.x), Math.abs(this.z - v.z));
        }
      };
    f.foes.push(u);
    return u;
  };
  return { G, f, zly, zasah: (u: any) => u.max - u.hp };
};
/** Zopakuje útok, dokud nesedne: sama šance tady není předmět zkoušky. */
const utok = async (f: any, u: any) => {
  for (let i = 0, h = u.hp; i < 60 && u.hp === h; i++) {
    f.ap = 99;
    if (S.eq.zbran?.z != null) S.eq.zbran.z = 6;
    await f.attack(u);
  }
};
for (const [co, zbran, jm, umi] of [
  ['rozmach', 'nuz', '', ['tezRozmach']],
  ['bez rozmachu', 'nuz', '', []],
  ['smrtka', 'nuz', 'smrtka', []],
  ['dlouhá noc', 'nuz', 'dlouhanoc', []]
] as [string, string, string, string[]][])
  for (const zed of [true, false]) {
    const { G, f, zly, zasah } = boj(umi),
      a = zly(2, 2),
      b = zly(3, 2);
    S.eq.zbran = { i: zbran, n: 1, q: 0, m: [], ...(jm && { jm }) } as any;
    if (zed) for (let z = 0; z < 7; z++) G.lvl.setEdge(3, z, 'W', E_WALL);
    await utok(f, a);
    over(zasah(a) > 0, `${co}: hlavní cíl nedostal`);
    over(zasah(b) > 0 === (!zed && co !== 'bez rozmachu'), `${co}${zed ? ' přes zeď' : ''}: soused dostal ${zasah(b)}`);
  }
for (const poradi of [0, 1])
  for (const zed of [0, 6, 7])
    for (const ma of [true, false]) {
      const { G, f, zly, zasah } = boj(ma ? ['strDva'] : []),
        a = zly(5),
        [b, c] = poradi ? [zly(6), zly(8)] : [zly(8), zly(6)].reverse();
      S.eq.zbran = Object.assign({ i: 'pistole', n: 1, q: 0, m: [] }, { z: 6 }) as any;
      if (zed) for (let z = 0; z < 7; z++) G.lvl.setEdge(zed, z, 'W', E_WALL);
      await utok(f, a);
      const kdo = `dva jednou ranou ${ma}, zeď u ${zed}, pořadí ${poradi}`;
      over(zasah(b) > 0 === (ma && zed !== 6), `${kdo}: bližší dostal ${zasah(b)}`);
      over(zasah(c) === 0, `${kdo}: vzdálenější dostal ${zasah(c)}`);
    }
for (const [cim, jednou] of [
  ['nuz', false],
  ['pistole', true]
] as [string, boolean][]) {
  const { G, f, zly } = boj(['strPrvni']),
    a = zly(2, 2),
    b = zly(11);
  const i = G.lvl.i(3, 3);
  G.lvl.solid[i] = G.lvl.low[i] = 1;
  S.eq.zbran = { i: cim, n: 1, q: 0, m: [], ...(jednou && { z: 6 }) } as any;
  S.eq.zbran2 = { i: 'pistole', n: 1, q: 0, m: [], z: 6 } as any;
  S.hold = 'zbran2';
  over(f.chance(b) === 100, 'první výstřel z krytu nemá jistotu');
  S.hold = 'zbran';
  await f.attack(a);
  S.hold = 'zbran2';
  // zblízka hráč v krytu není: takový výstřel první ránu nesebere, sebere ji až ten z krytu
  over(f.chance(b) === 100, `po útoku zblízka (${cim}) má první výstřel ${f.chance(b)} %`);
  if (!jednou) continue;
  f.busy = false;
  f.ap = 20;
  await f.attack(b);
  over(f.chance(b) < 100, `po výstřelu z krytu má další ${f.chance(b)} %`);
}
{
  const obrnenych = Object.values(FOES as any).filter((q: any) => q.arm > 0).length;
  over(obrnenych >= 10, `pancíř má jen ${obrnenych} soupeřů`);
  for (const ma of [true, false])
    for (const cim of ['kladivo', 'pistole']) {
      const { f, zly } = boj(ma ? ['tezStroj'] : []),
        a = zly(2, 2, 'kulometcik'),
        arm = a.foe.arm;
      over(arm > 0, 'kulometčík nemá pancíř');
      S.eq.zbran = { i: cim, n: 1, q: 0, m: [], ...(cim === 'pistole' && { z: 6 }) } as any;
      await utok(f, a);
      over(a.foe.arm === (ma && cim === 'kladivo' ? 0 : arm), `kladivo na pancíře ${ma}, ${cim}: pancíř ${a.foe.arm}`);
      over((FOES as any).kulometcik.arm === arm, 'rozbil se pancíř všem kulometčíkům na světě');
    }
  // kdo si ho vzal, dokud nic nedělalo, vybírá znovu. A jen jednou
  nova();
  S.umi = ['tezStroj', 'strDva'];
  S.volby = [];
  nahraj();
  over(!S.umi.includes('tezStroj') && S.umi.includes('strDva') && J(S.volby) === J([['tez', SCH.tezStroj.at]]), 'starší hra nedostala nový výběr');
  nahraj();
  over(S.volby.length === 1, 'výběr se po druhém načtení zdvojil');
  vezmi('tezStroj');
  nahraj();
  over(S.umi.includes('tezStroj') && !S.volby.length, 'nově vybraná schopnost se po načtení ztratila');
}

// ——— 10. věčná baterka svítí, i když se nasadí místo vybité ———
for (const svetlo of [0, 0.5, 40])
  for (const vecna of [true, false]) {
    nova();
    S.light = svetlo;
    S.eq.svetlo = vecna ? jmenovana('vecna') : (mk('baterka') as any);
    over(nabiti() === (vecna ? 100 : svetlo), `${vecna ? 'věčná' : 'obyčejná'} baterka po vybití na ${svetlo}: ${nabiti()}`);
    over(S.light === svetlo, 'nasazení baterky přepsalo nabití té obyčejné');
  }

// ——— 11. Palba posílí i věž, když na ní někdo stojí ———
{
  const strednE = R.f;
  R.f = (a: number, b: number) => (a + b) / 2;
  const mer = (vez: boolean, stupnu: number) => {
    const { G, c } = nova(),
      Y: Yard = G.yard,
      q = novyCrew(novyClovek('str', rng(14), 'povolzi'));
    Object.assign(q, { job: 'hlida', lvl: 8, rysy: [] });
    c.crew = [q];
    S.vyzN = {};
    for (let i = 0; i < stupnu; i++) dokonci(UZEL.n_palba);
    let rany = 0;
    const g: any = { face: bez, play: bez, px: 1, pz: 1, x: 1, z: 1, t: 0, tr: 0, k: 8 };
    if (vez) g.vez = Y.put('vez', ...misto(Y, 'vez'), 0, {} as any);
    Object.assign(G, {
      lvl: { y: 0, los: () => true },
      yv: { aim: new Map(), shot: bez },
      gunT: new Map(),
      boom: 1,
      turnTo: () => true,
      fire: () => rany++,
      guards: [g]
    });
    G.aimAt = (_: any, L: any[]) => [L[0], 0.1];
    G.wound = () => rany++;
    G.guns(0.05, { foes: [{ st: 'stoji', x: 3, z: 2, px: 3, pz: 2 }] });
    return { t: g.t, def: odhad({ c, sklad: S.store, dum: 12, kour: 0, bezi: () => 0 } as any, 'zvedove', 5).def };
  };
  const [v0, v10, z0, z10] = [mer(true, 0), mer(true, 10), mer(false, 0), mer(false, 10)];
  over(v10.t < v0.t * 0.6 && v10.def > v0.def, `věž po deseti stupních Palby: ${J(v0)} → ${J(v10)}`);
  over(z10.t === z0.t, `hlídka na zemi střílí s Palbou jinak: ${J(z0)} → ${J(z10)}`);
  R.f = strednE;
}

// ——— 12. hlídá jen ten, kdo hlídat může; a kdo není doma, ten se tam ani neučí ———
{
  const parta = (stav: string) => {
    const { G, c } = nova(),
      q = novyCrew(novyClovek('hlidac', rng(14), 'povolzi')) as any;
    Object.assign(q, { job: 'hlida', rysy: [], lvl: 3 });
    c.crew = [q];
    S.umi = ['velVyprava'];
    S.store = [mk('tusonka', 9)];
    if (stav === 'zraněný') q.zran = S.t + 1440 * 3;
    if (stav === 'zajatý') q.vyp = 'pan';
    if (stav === 'na výpravě') over(!vysli(G, 'pruzkum', [q]), 'výprava nevyrazila');
    return { G, c, q };
  };
  for (const stav of ['zdravý', 'zraněný', 'zajatý', 'na výpravě']) {
    const { G, c, q } = parta(stav),
      dobry = stav === 'zdravý';
    over(hlidkuji(c).length === +dobry, `${stav} hlídač se počítá na hlídku`);
    const o: any = odpovedi({ G, k: 'povolzi', t: 'tisi', p: 35, cena: 20, konec: bez, dvur: bez } as any, null as any)[0];
    c.crew = [];
    const bez0: any = odpovedi({ G, k: 'povolzi', t: 'tisi', p: 35, cena: 20, konec: bez, dvur: bez } as any, null as any)[0];
    c.crew = [q];
    over(sanceV(o).p > sanceV(bez0).p === dobry, `${stav} hlídač: šance ${sanceV(o).p} %, bez něj ${sanceV(bez0).p} %`);
    const d = PRACED.hlida as 'str',
      pred = [q.xp || 0, q.lvl, q.dov[d] || 0];
    denDoma(G, [], bez as any);
    const po = [q.xp || 0, q.lvl, q.dov[d] || 0];
    over(dobry ? po[2] > pred[2] && (po[0] > pred[0] || po[1] > pred[1]) : J(po) === J(pred), `${stav}: zkušenosti ${pred} → ${po}`);
  }
  // výprava dá dohromady stejně jako dřív: to, co se dřív počítalo doma, je teď v ní
  const { G, c, q } = parta('na výpravě');
  S.store = [];
  S.t += 1440 * 3;
  q.xp = 0;
  const L: string[] = [];
  denVyprav(G, L);
  over(q.xp > 0 || q.lvl > 3, 'z výpravy nejsou žádné zkušenosti');
  // a hlášení o ní sedí na kus se skladem
  const hlasi = L.join(' ');
  for (const s of S.store)
    over(
      hlasi.toLowerCase().includes(`${s.n}× ${ITEMS[s.i].cs.toLowerCase()}`) || S.store.length > 4,
      `výprava přinesla ${s.n}× ${s.i}, hlásí: ${hlasi.slice(0, 160)}`
    );
  void c;
  for (const i of Object.keys(ITEMS))
    if (!ITEMS[i].slot)
      over(zKrabic(i, 3) === mk(i, 3).n || mk(i, 3).n !== 3 * (ITEMS[i].stack || 1), `${i}: hlášení ukáže ${zKrabic(i, 3)}, ve skladu ${mk(i, 3).n}`);
}

// ——— 13. nový člověk dostane práci, na kterou je nejlepší ———
{
  let nic = 0;
  for (let i = 1; i <= 2000; i++) {
    const q = novyCrew(novyClovek('k' + i, rng(i), 'povolzi')) as any,
      ma = (j: string) => q.dov[(PRACED as any)[j]] || 0,
      nej = Math.max(
        ...Object.keys(PRACED)
          .filter(j => j !== 'vari')
          .map(ma)
      );
    if (!nej) nic++;
    over(ma(q.job) === nej, `${i}: ${q.job} s ${ma(q.job)}, mohl by ${nej}`);
    over(q.job !== 'vari', 'z nováčka je kuchař bez kuchyně');
  }
  over(nic < 1000, 'polovina lidí neumí nic, co je doma potřeba');
  over((PRACED as any)[naCo({ obc: 60, str: 20 } as any, 'obc' as any)] !== 'obc', 'od pultu odešel zase k pultu');
}
console.log(zle ? `✗ stopy: ${zle} chyb z ${n}` : `stopy v pořádku, ${n} situací`);
process.exit(zle ? 1 : 0);

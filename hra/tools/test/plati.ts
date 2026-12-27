// Nabídka platí i ve chvíli, kdy na ni hráč klikne: co se ukázalo, to se doopravdy předá, zaplatí a započítá. Nic víc a nic míň.
import '../../src/game/mesto';
import { Hra } from '../../src/game/base';
import { Game } from '../../src/game/game';
import { Yard } from '../../src/game/yard';
import { Stavby } from '../../src/ui/stavba';
import { POV } from '../../src/data/postava';
import { MESTO } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { KRAJ } from '../../src/data/kraje';
import { FR, FRAKCE } from '../../src/data/moc';
import { semeno } from '../../src/data/mista';
import { rng } from '../../src/core/rng';
import { velikost } from '../../src/game/mesto';
import { postav } from '../../src/game/svet';
import { novyClovek } from '../../src/game/lide';
import { denDoma, denDomova } from '../../src/game/domov';
import { splnPrani } from '../../src/game/ukoly';
import { moznosti, odpovez, type Sebrane } from '../../src/game/rozhovor';
import { objednany } from '../../src/game/people';
import { ulozSablonu } from '../../src/game/tovarna';
import { splnZadost, stavZadosti, zadost } from '../../src/game/moc';
import * as K from '../../src/game/kram';
import * as P from '../../src/game/pani';
import * as KA from '../../src/game/karty';
import { klicTrati, zMist } from '../../src/game/koleje';
import { planCesty } from '../../src/game/doprava';
import { vlakU } from '../../src/game/souprava';
import { dojel, pristi, rozjed, zabrzdi } from '../../src/game/jizda-vlaku';
import { planSteh, prestehuj } from '../../src/game/stehovani';
import { zpetOkno } from '../../src/game/tahy';
import { audio } from '../../src/audio/audio';
import { S, setS, newSave, mk, kusy, add, has, zaplat, proDrzi, zamkni, dayN, type St } from '../../src/core/state';
let zle = 0,
  n = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 25 && console.log('CHYBA ' + t))),
  bez = () => {};
audio.sfx = audio.scene = bez as any;
function nova(id = 'vorkuta', seed = 171995, kraj = MESTO[id].kraj) {
  setS(null as any);
  semeno(seed);
  const c = Game.fresh(id, seed, 1, KRAJ[kraj].biome, { kraj, vel: velikost(MESTO[id]), prvni: true } as any);
  newSave(
    {
      ...{ cls: 'hornik', name: 'Z', zena: false, tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' }, rod: 'sever', str: [] },
      a: { ...POV.hornik.a }
    } as any,
    seed,
    id,
    c
  );
  S.dom = id;
  S.t = 14 * 1440 + 720;
  Object.assign(S, { inv: [], store: [], eq: {}, parta: [], stats: {}, zamky: [] });
  const city = postav(c, true),
    zpravy: string[] = [],
    G: any = Object.create(Hra.prototype),
    V: any = {
      ...{ c, city, yard: new Yard(c, city), units: [], street: [], druzi: [], me: { x: 1, z: 1 }, lvl: { y: 0 }, floor: null },
      ...{ e: { shake: 0, scene: { add: bez, remove: bez } }, yv: { showGhost: bez, showPlan: bez }, fast: 0 },
      ...{ isHome: () => true, power: () => 1, pass: bez, dress: bez, xp: bez, save: bez, checkGoals: bez, solids: bez, look2: bez },
      ui: { toast: (t: string) => zpravy.push(t), hud: bez, banner: bez, float: bez, close: bez }
    };
  // některé z nich má hra jen ke čtení: tady se přepíšou
  for (const k in V) Object.defineProperty(G, k, { value: V[k], writable: true, configurable: true, enumerable: true });
  return { G, c, zpravy };
}
/** Tentýž kus ve čtyřech podobách: volný, zamčený, vylepšený, pojmenovaný. */
const PODOBY: [string, (s: St) => void][] = [
  ['zamčený', s => zamkni(s)],
  ['vylepšený', s => void (s.up = ['ostri'])],
  ['pojmenovaný', s => void (s.jm = 'moje')]
];
const kus = (i: string, q = 0): St => ({ i, n: 1, q, m: [], o: 10 * q });
const otisk = (L: St[]) => JSON.stringify(L);

// ——— 1. platba: všechno, nebo nic ———
{
  nova();
  for (const i of Object.keys(ITEMS).filter(i => ITEMS[i].slot))
    for (const [jak, f] of PODOBY) {
      const moje = kus(i, 3);
      f(moje);
      S.inv = [moje];
      S.store = [kusy('prkna', 5)];
      const pred = otisk([...S.inv, ...S.store]);
      over(
        !zaplat(
          [S.store, S.inv],
          [
            ['prkna', 2],
            [i, 1]
          ]
        ) && otisk([...S.inv, ...S.store]) === pred,
        `${i} ${jak}: platba prošla nebo vzala část`
      );
      over(proDrzi([S.inv], i), `${i} ${jak}: neřekne se, proč to nejde`);
      S.store.push(kus(i));
      over(zaplat([S.store, S.inv], [[i, 1]]) && S.inv[0] === moje && has(S.store, i) === 0, `${i} ${jak}: nevzal se volný kus`);
    }
  // jedna věc v ceně dvakrát
  S.inv = [];
  S.store = [kusy('prkna', 5)];
  over(
    !zaplat(
      [S.store],
      [
        ['prkna', 3],
        ['prkna', 3]
      ]
    ) && has(S.store, 'prkna') === 5,
    'dvakrát uvedená věc prošla'
  );
  const { G } = nova();
  S.store = [kusy('prkna', 5)];
  over(
    !G.can([
      ['prkna', 3],
      ['prkna', 3]
    ]) &&
      G.can([
        ['prkna', 3],
        ['prkna', 2]
      ]),
    'G.can nesčítá stejné věci'
  );
}

// ——— 2. objednávka v krámu, nástěnka, zakázky: odměna jen za předané ———
for (const [jak, f] of PODOBY) {
  const { G, c } = nova(),
    moje = kus('usanka', 3);
  f(moje);
  S.kram = {
    m: 'vorkuta',
    p: [0, 0, 0],
    l: 1,
    jm: 'X',
    b: 0,
    Z: [],
    c: {},
    d: {},
    t: S.t,
    pov: 50,
    D: [],
    dn: [0, 0, 0, 0],
    den: dayN(),
    ch: {},
    pr: {},
    ob: [],
    dl: []
  } as any;
  const k = S.kram!,
    o = { i: 'usanka', n: 2, c: 90, do: dayN() + 3, kdo: 'A', por: '' } as any;
  k.ob = [o];
  S.inv = [moje];
  // jeden na regálu, druhý jen můj: chybí jeden, nesmí zmizet ani ten z regálu
  k.Z = [kus('usanka')];
  over(
    !K.maNaObj(G, o) && !K.predejObj(G, o) && k.Z.length === 1 && S.inv[0] === moje && S.rub === 0 + S.rub && k.ob.length === 1,
    `objednávka ${jak}: částečné předání`
  );
  const r = S.rub;
  S.store = [kus('usanka', 1)];
  over(
    K.predejObj(G, o) && S.rub === r + 90 && !k.Z.length && !S.store.length && S.inv[0] === moje && !k.ob.length,
    `objednávka ${jak}: nevyřídila se volnými kusy`
  );
  const j: any = { k: 'sezen', i: 'usanka', n: 1, h: 0, r: [], rub: 40, on: true };
  c.board = [j];
  over(G.jobHave(j) === 0, `nástěnka ${jak}: počítá se`);
  G.jobDone(j);
  over(S.rub === r + 90 && c.board!.length === 1 && S.inv[0] === moje, `nástěnka ${jak}: zaplaceno bez předání`);
  zMist('usanka', 1);
  over(S.inv[0] === moje, `zMist ${jak}: vzalo moje`);
  // v kartách jde na stůl vybraný kus, ne ten můj stejně dobrý
  const druhy = { ...kus('usanka', 3) },
    npc: any = { goods: [kus('nuz')], rub: 0 };
  S.inv = [moje, druhy];
  const z: any = { id: 'vec', moje: { ...druhy }, jeho: { ...npc.goods[0] } };
  over(KA.vloz({ n: npc, c: {}, id: 'x' } as any, z) && S.inv.length === 1 && S.inv[0] === moje, `karty ${jak}: na stůl šel můj kus`);
}

// ——— 3. rozhovor: dar je přesně ten kus, přání jen za předanou věc, vrácení přesně toho, co vzal ———
const clovek = (G: any, prani?: string, pn?: string) => {
  const q = objednany('zk' + n, 973 + n) as any;
  q.vst = true;
  q.c.prani = prani;
  q.c.pn = pn;
  q.c.rysy = [];
  q.goods = [];
  return { q, u: { npc: q, play: bez, klidne: bez } as any };
};
for (const [jak, f] of PODOBY)
  for (const poradi of [0, 1]) {
    const { G } = nova(),
      moje = kus('usanka', 3),
      a = kus('usanka'),
      b = kus('usanka', 2);
    f(moje);
    S.inv = poradi ? [moje, b, a] : [a, b, moje];
    const { u, q } = clovek(G),
      L = moznosti(G, u, 'dat').filter(x => x.id.startsWith('dej:'));
    over(L.length === 2 && new Set(L.map(x => x.id)).size === 2 && L.every(x => x.pod), `dar ${jak}: nabízí ${L.map(x => x.id)}`);
    const vyb = L.find(x => x.pod!.startsWith('deficit'))!;
    odpovez(G, u, vyb.id);
    over(!S.inv.includes(b) && S.inv.includes(a) && S.inv.includes(moje), `dar ${jak}/${poradi}: dal se jiný kus, než který vybral`);
    // stará nabídka podruhé: kus už není, nic se nestane
    const vz = q.c.vz;
    odpovez(G, u, vyb.id);
    over(S.inv.includes(a) && S.inv.includes(moje) && q.c.vz === vz, `dar ${jak}: zmizelo něco jiného`);
    // toužil právě po ní: vybraný lepší kus, ne ten nejhorší
    const { u: u2, q: q2 } = clovek(G, 'vec', 'usanka');
    S.inv = poradi ? [moje, b, a] : [a, b, moje];
    const L2 = moznosti(G, u2, 'dat').filter(x => x.id.startsWith('dej:'));
    odpovez(G, u2, L2.find(x => x.pod!.startsWith('deficit'))!.id);
    over(!S.inv.includes(b) && S.inv.includes(a) && S.inv.includes(moje) && !q2.c.prani, `přání ${jak}: šel jiný kus`);
    // má jen ten svůj: nejde to a řekne se proč
    const { u: u3, q: q3 } = clovek(G, 'vec', 'usanka');
    S.inv = [moje];
    const v0 = q3.c.vz,
      pr = moznosti(G, u3).find(x => x.id === 'prani');
    over(pr?.off && pr.off !== 'nemáš u sebe', `přání ${jak}: ${pr?.off}`);
    over(splnPrani(G, q3.c) === null, `přání ${jak}: splnilo se bez věci`);
    odpovez(G, u3, 'prani');
    over(S.inv[0] === moje && q3.c.prani === 'vec' && q3.c.vz === v0, `přání ${jak}: odměna bez předání`);
  }
for (const nabil of [0, 5])
  for (const o of [55, 56])
    for (const zam of [false, true]) {
      const { G } = nova(),
        moje: St = { i: 'pistole', n: 1, q: 0, m: [], o, z: 8 };
      if (zam) zamkni(moje);
      S.inv = [moje, kusy('chleb', 2)];
      const { u, q } = clovek(G),
        jeho = [{ i: 'pistole', n: 1, q: 0, m: [], o: 55, z: 2 }, kusy('chleb', 3), kusy('naboje9', 4)] as St[];
      q.sebral = jeho.map((s): Sebrane => ({ s: add(S.inv, s), n: s.n, z: s.z || 0 }));
      const jehoZbran = q.sebral[0].s;
      jehoZbran.z += nabil;
      odpovez(G, u, 'vratit');
      const zb = (L: St[]) => L.filter(s => s.i === 'pistole');
      over(zb(S.inv).length === 1 && S.inv.includes(moje) && moje.z === 8, `vrácení: vrátila se moje pistole (o ${o}, zámek ${zam})`);
      over(zb(q.goods).length === 1 && zb(q.goods)[0].z === 2 && zb(q.goods)[0].o === 55, 'vrácení: vrací se jiná zbraň');
      over(
        has(S.inv, 'naboje9') === nabil && has(S.inv, 'chleb') === 2 && has(q.goods, 'chleb') === 3,
        `vrácení: náboje ${has(S.inv, 'naboje9')}, chleba ${has(S.inv, 'chleb')}`
      );
      // zbraň si nechal a zamkl: vrátí se jen zbytek
      const { u: u2, q: q2 } = clovek(G);
      S.inv = [];
      q2.sebral = jeho.map((s): Sebrane => ({ s: add(S.inv, s), n: s.n, z: s.z || 0 }));
      zamkni(q2.sebral[0].s);
      odpovez(G, u2, 'vratit');
      over(zb(S.inv).length === 1 && !zb(q2.goods).length && has(q2.goods, 'chleb') === 3, 'vrácení: vzalo i zamčenou');
    }

// ——— 4. výkupné jen za toho, koho pán drží; kdo odešel, ten nebojuje ———
for (const jak of ['drží', 'pryč', 'zemřel', 'vrátil se']) {
  const { G, c } = nova(),
    q = G.novyCrew(novyClovek('vorkuta/c7', rng(7), 'sever'));
  c.crew.push(q);
  P.vzalCloveka('sever', q);
  if (jak === 'pryč') c.crew = [];
  if (jak === 'zemřel') G.ztrata(q, 'boj');
  if (jak === 'vrátil se') delete q.vyp;
  let okno: any = null;
  G.spust = (x: any) => (okno = x);
  G.zpet = () => true;
  const je = jak === 'drží';
  over(!!P.kdoDrzi(q.id) === je && zpetOkno(G, 'sever', q.id) === je && !!okno === je, `výkupné, ${jak}: okno ${!!okno}`);
  S.t += 20 * 1440;
  const N: string[] = [];
  P.denVraceni(N, G, false);
  over(je ? /zpátky doma/.test(N.join()) && !q.vyp : !N.length, `výkupné, ${jak}: ráno ${N}`);
}
{
  const { G, c } = nova(),
    q = G.novyCrew(novyClovek('vorkuta/c7', rng(7), 'sever')),
    b = G.novyCrew(novyClovek('vorkuta/c8', rng(8), 'sever'));
  let pusteno = 0;
  for (const [x, doc] of [
    [q, false],
    [b, true]
  ] as const)
    G.druzi.push({ crew: x, docasny: doc, hp: 10, dispose: () => pusteno++ });
  G.units = [...G.druzi];
  S.parta = [q];
  q.rysy = [];
  Object.assign(q, { ver: 0, mood: -3 });
  denDoma(G, [], bez);
  over(
    !S.parta.length && pusteno === 1 && G.druzi.length === 1 && G.druzi[0].crew === b && G.units.length === 1,
    'kdo odešel, pořád stojí vedle hráče'
  );
  // koho drží pán nebo kdo je na výpravě, ten se doma nesbalí
  Object.assign(b, { ver: 0, mood: -3, vyp: 'pan', rysy: [] });
  c.crew = [b];
  denDoma(G, [], bez);
  over(c.crew.includes(b), 'unesený odešel z domova');
}

// ——— 5. generátor běží stejně, ať je hráč doma, nebo na cestách ———
{
  const brambor: number[] = [];
  for (const v of ['prazdno', 'sklad', 'batoh']) {
    const { G, c } = nova();
    // tady jde o opravdový proud, ne o zkušební
    delete G.power;
    S.cities.inta = { ...structuredClone(c), id: 'inta', sklad: [], crew: [] } as any;
    c.stations = { ...c.stations, truhlik: 3, generator: 1 } as any;
    c.benz = 0;
    (c as any).sklad = v === 'sklad' ? [kusy('kanystr', 1)] : [];
    S.city = 'inta';
    S.store = S.cities.inta.sklad = [];
    S.inv = [kusy('kanystr', 3)];
    G.c = S.cities.inta;
    for (let d = 0; d < 6; d++) ((S.t += 1440), denDomova(G, []));
    over(has(S.inv, 'kanystr') === 3, `generátor ${v}: vzal benzín z batohu na cestách`);
    brambor.push(has((c as any).sklad, 'brambory'));
    if (v === 'sklad') over(!has((c as any).sklad, 'kanystr'), 'generátor: kanystr ve skladu zůstal netknutý');
  }
  over(brambor[1] > brambor[0] && brambor[0] === brambor[2], 'generátor: brambory ' + brambor);
}

// ——— 6. úkoly frakcí: název říká skutečné číslo a stroje se počítají podle toho, co stojí ———
for (const F of FRAKCE)
  F.skutek.forEach(([, zaklad, veta]) => {
    for (const p of [0, 1, 2, 3, 4]) {
      const cil = zaklad >= 6 ? Math.round(zaklad * (1 + p * 0.35)) : zaklad,
        t = veta(cil);
      over(!/undefined|NaN|=>/.test(t) && (cil === 1 || t.includes(String(cil))), `${F.cs}: „${t}“ pro ${cil}`);
      over(!/\b(1|21|31|41|51) (kusů|soupeřů|strojů)/.test(t.replace(/\d+1 (kusů|soupeřů|strojů)/, '')), `${F.cs}: skloňování „${t}“`);
    }
  });
{
  const pece = (G: any) => {
      const st: any = new Stavby({ G, toast: bez, hud: bez } as any);
      Object.assign(st, { on: true, r: 0, tool: 'pec', sfx: bez, hint: bez, draw: bez, popoloz: bez });
      S.store = [mk('srot', 200), mk('cihly', 200)];
      S.moc!.zad.odbory = { s: FR.odbory.skutek.findIndex(x => x[0] === 'strojeP'), n: 4, od: 0, sn: S.stats.stroje || 0, do: dayN() + 5 };
      return st;
    },
    volnoP = (G: any) => {
      const L: [number, number][] = [];
      for (let z = 1; z < 60 && L.length < 4; z += 2)
        for (let x = 1; x < 60 && L.length < 4; x += 2)
          if (!G.yard.why('pec', x, z, 0) && !G.yard.why('pec', x + 4, z, 0) && !L.some(([a, b]) => Math.abs(a - x) < 2 && Math.abs(b - z) < 2))
            L.push([x, z]);
      return L;
    },
    ma = () => stavZadosti('odbory').ma;
  const { G } = nova('saratov', 123457);
  const st = pece(G),
    L = volnoP(G),
    dej = ([x, z]: [number, number]) => st.tap(x + 1, z + 1, x, z);
  over(L.length === 4, 'zkouška pecí: málo místa');
  zadost('odbory');
  for (let i = 0; i < 4; i++) {
    dej(L[0]);
    over(ma() === 1, `pec ${i}: postup ${ma()}`);
    st.zpet();
    over(ma() === 0, `krok zpět ${i}: postup ${ma()}`);
  }
  over(!splnZadost(G, 'odbory'), 'čtyři kroky zpět splnily úkol');
  st.vpred();
  over(ma() === 1, 'krok vpřed: postup ' + ma());
  dej(L[1]);
  // zbourat a vzít bourání zpátky: pořád tytéž dva stroje
  st.jakoKrok(() => (st.dotkni(...L[1]), G.yard.take(...L[1])));
  over(ma() === 1, 'zbouraný se počítá dál: ' + ma());
  st.zpet();
  over(ma() === 2, 'vrácený po bourání: ' + ma());
  const s = ulozSablonu(G, Math.min(L[0][0], L[1][0]), Math.min(L[0][1], L[1][1]), Math.max(L[0][0], L[1][0]) + 1, Math.max(L[0][1], L[1][1]) + 1)!;
  over(s && s.m.length === 2 && !s.m.some(m => (m as any).nv), 'šablona si nese čísla strojů');
  st.tool = 'sablona';
  st.sab = s;
  let kam: any = null;
  for (let z = 1; z < 60 && !kam; z++)
    for (let x = 1; x < 60 && !kam; x++) if (st.plan(x + s.w / 2, z + s.d / 2).ok) kam = [x + s.w / 2, z + s.d / 2, x, z];
  over(kam, 'šablona se nemá kam vejít');
  if (kam) {
    st.tap(...(kam as [number, number, number, number]));
    over(ma() === 4, '2 ručně a 2 šablonou: ' + ma());
    st.zpet();
    over(ma() === 2, 'šablona vzatá zpátky: ' + ma());
    st.vpred();
    over(ma() === 4, 'šablona znovu: ' + ma());
    over(splnZadost(G, 'odbory'), 'čtyři stroje úkol nesplnily');
    over(!splnZadost(G, 'odbory') && !stavZadosti('odbory').jde, 'splněný úkol jde odevzdat podruhé');
  }
  // rozdělaný úkol ze starší verze: co už bylo, zůstane
  S.stats.strojeP = 12;
  S.moc!.zad.odbory = { s: FR.odbory.skutek.findIndex(x => x[0] === 'strojeP'), n: 4, od: 10, do: dayN() + 5 };
  over(ma() === 2, 'starší verze: postup ' + ma());
}

// ——— 7. stěhování: nic nepřibude ani neubude a každé město má vlastní nastavení; vlak, který zastaví dřív, vrátí nespálené ———
const stehuj = () => {
  const o = nova(),
    { G, c } = o,
    b = c.base;
  delete (S as any).uvod;
  S.t = 360;
  S.inv = [kusy('uhli', 40), kusy('kanystr', 10)];
  S.trate = [klicTrati('vorkuta', 'inta')];
  // na zkušební dvůr se staví rovnou, bez zabraných vchodů kolem
  c.own = [[b.b, b.sec, b.floor, b.flat].join('/')];
  c.houses = { [[b.b, b.sec].join('/')]: { klid: 90, mine: true } } as any;
  const inta: any = (S.cities.inta = { ...structuredClone(c), id: 'inta', seed: 188, yard: undefined, sklad: [], houses: {}, own: [] } as any),
    E = postav(inta, true);
  inta.base = E.home;
  inta.own = [[E.home.b, E.home.sec, E.home.floor, E.home.flat].join('/')];
  inta.houses = { [E.home.b + '/' + E.home.sec]: { mine: true, klid: 90 } };
  (S.moc!.osady ||= {}).inta = { kdo: 'Jan', den: 1 } as any;
  Object.assign(G, { enterFloor: bez, rebuild: bez, xp: bez });
  Object.defineProperty(G, 'load', {
    value() {
      G.c = S.cities[S.city];
      G.city = postav(G.c, true);
      G.yard = new Yard(G.c, G.city);
    }
  });
  return o;
};
for (const kriz of [false, true]) {
  const { G } = stehuj(),
    Y = G.yard;
  Y.put('vydej', 13, 22, 0, { f: 'motor' });
  S.store = [kusy('motor', 6), kusy('ocel', 30)];
  for (let i = 0; i < 3; i++) Y.lay(14 + i, 22, 1, false);
  for (let i = 0; i < 3; i++) Y.lay(kriz ? 15 : 17, 21 + i, 2, kriz);
  Y.run(12);
  const naPasech = Y.y.b.reduce((a: number, b: any) => a + b.its.length, 0),
    o = G.c;
  over(naPasech > 0, 'stěhování: na pásech nic nejede');
  Y.y.m[0].nv = 7;
  o.min = { ocel: 30 };
  o.lim = { ocel: 50 };
  const Pl = planSteh(G, 'inta', { bez: ['sklad'] });
  over(!Pl.ne && prestehuj(G, Pl) && S.dom === 'inta', 'stěhování se nepovedlo: ' + Pl.ne);
  const nov = S.cities.inta as any,
    kolik = (i: string) =>
      has(S.store, i) +
      has(S.inv, i) +
      has((S.cities.vorkuta as any).sklad || [], i) +
      nov.yard.b.reduce((a: number, b: any) => a + b.its.filter((x: any) => x.i === i).length, 0);
  over(kolik('motor') === 6 && !kolik('srot'), `stěhování, kříž ${kriz}: motorů ${kolik('motor')}, šrotu ${kolik('srot')}`);
  over(
    nov.yard.m.some((m: any) => m.nv === 7),
    'přestěhovaný stroj je najednou nový'
  );
  over(o.min.ocel === 30 && nov.min?.ocel === 30, 'nastavení se nepřestěhovalo');
  nov.min.ocel = 5;
  nov.lim.ocel = 10;
  over(o.min.ocel === 30 && o.lim.ocel === 50, 'změna v novém městě přepsala staré');
}
for (const [t, pal, kolik] of [
  ['motorova', 'kanystr', 2],
  ['parni', 'uhli', 90]
] as [string, string, number][]) {
  const { G, c } = stehuj(),
    L = ['vorkuta', 'inta', 'pecora'];
  c.sklad = [];
  c.lidi = 5;
  S.inv = [kusy('chleb', 6)];
  const a: any = { id: 'a', t, kde: 'vorkuta', st: 100, up: [], ukaz: t + 'sluzba', vag: ['sluzba'], nak: [kusy(pal, kolik)] };
  S.auta = [a];
  S.trate = [klicTrati(L[0], L[1]), klicTrati(L[1], L[2])];
  S.vlak = { a: 'a' } as any;
  vlakU(a, 'vorkuta');
  // u vlaku je sklad jeho náklad: nepočítat dvakrát
  const zasoba = () => [...new Set([a.nak, S.store, S.inv])].reduce((x, L) => x + has(L, pal), 0) + (a.nad || 0),
    cela = planCesty(G, 'pecora', a);
  over(rozjed(G, cela) === 'ok', `${t}: vlak se nerozjel (${cela.ne})`);
  const j = S.vlak!.j!,
    z = pristi(j)!,
    krat = planCesty(G, z.id, a);
  zabrzdi(G);
  // zrušit to jde až do chvíle, kdy vlak zastavuje
  for (const k of [0.1, 0.5, 0.9]) {
    S.t = j.t0 + (j.t1 - j.t0) * k;
    over(pristi(j)?.id === z.id && Math.abs(pristi(j)!.za - (j.t1 - S.t)) < 1, `${t}: tlačítko na ${k} cesty chybí nebo lže`);
  }
  S.t = j.t1;
  dojel(G, a, j);
  const spaleno = kolik - zasoba();
  over(Math.abs(spaleno - krat.pal![1]) <= (t === 'parni' ? 1.5 : 0.21), `${t}: na ${j.km} km spálil ${spaleno.toFixed(1)}, má ${krat.pal![1]}`);
}
console.log(zle ? `chyb: ${zle}` : `nabídky platí (${n} situací)`);
process.exitCode = zle ? 1 : 0;

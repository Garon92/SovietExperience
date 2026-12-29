// Vzít zpátky a udělat znovu není nic navíc: ani oprava, ani zkušenost, ani zisk. A co hra ukázala nebo slíbila, to nezávisí
// na tom, které okno hráč otevřel, kdy hru zavřel a v jakém pořádku co dal na váhu.
//   node tools/test/spust.mjs dvakrat
import { druhe, kolej, konec, nacti, nova, osoba, over, pocet, presun, sestava, text, volno } from './svet';
import * as tov from '../../src/game/tovarna';
import * as M from '../../src/game/moc';
import * as K from '../../src/game/karty';
import * as P from '../../src/game/people';
import { PROUD_DOMU, VYNOS, coDa, proudDomu } from '../../src/game/vynosy';
import { radaPana, viM } from '../../src/game/moskva';
import { nastup } from '../../src/game/jizda-vlaku';
import { novyClovek, odhal, uloz as ulozCl } from '../../src/game/lide';
import { odejde } from '../../src/game/vztahy';
import { cenaOpravyStroje, Yard } from '../../src/game/yard';
import { Dvur } from '../../src/game/dvur';
import { Stavby } from '../../src/ui/stavba';
import { CTVRTI_M, PANI } from '../../src/data/moskva';
import { CITIES } from '../../src/data/cities';
import { PRESTAVBY, STAVBY, STUPNE, VYZKUM } from '../../src/data/vyroba';
import { VYH } from '../../src/data/moc';
import { ITEMS } from '../../src/data/items';
import { rng } from '../../src/core/rng';
import { S, dayN, has, kusy, mk } from '../../src/core/state';

const bez = () => {},
  /** dvůr, na kterém se staví a bere zpátky; všechno vyzkoumané a materiálu dost */
  stavba = (seed = 171995) => {
    const { G, zpravy } = nova('vorkuta', seed),
      D = Dvur.prototype as any;
    Object.assign(G, { count: D.count, can: D.can, pay: D.pay, solids: bez, checkGoals: bez, uklidCena: () => ({ ne: '' }) });
    Object.assign(G, { yv: { showPlan: bez, showGhost: bez, spark: bez, hit: new Map(), aim: new Map() } });
    S.vyz = VYZKUM.map(v => v.id) as any;
    S.store = Object.keys(ITEMS)
      .filter(i => !ITEMS[i].slot)
      .map(i => kusy(i, 400));
    const Y: Yard = G.yard;
    Object.assign(Y.env, { obd: 2, spi: false, T: 20, vitr: 1, snih: false, led: false });
    const B: any = new Stavby({ G, toast: (t: string) => zpravy.push(t), float: (_: any, t: string) => zpravy.push(t), close: bez, hud: bez } as any);
    Object.assign(B, { tool: '', on: true, draw: bez, sfx: bez, hint: bez, bezNahledu: bez });
    B.zpetL.length = 0;
    return { G, Y, B, zpravy };
  },
  sklad = (L: any[]) => {
    const o: Record<string, number> = {};
    for (const s of L) o[s.i] = (o[s.i] || 0) + s.n;
    return text(
      Object.entries(o)
        .filter(q => q[1])
        .sort()
    );
  };

// ═════════ kraj 1. co chybí v jedné síti, to druhé bez drátu nikdo nevezme ═════════
for (let s = 1; s <= 120; s++) {
  const { G } = nova('vorkuta', 171995),
    r = rng(s),
    N = Array.from({ length: r.int(1, 5) }, () => ({ have: r.int(0, 90), need: r.int(0, 90) }));
  G.yard.y.m.push({ k: 'sloup' } as any);
  Object.assign(G.yard, { nets: N, mereno: true });
  M.zmer(G);
  const ma = N.reduce((a, n) => a + Math.max(0, n.have - n.need), 0);
  over(G.c.kwp === ma, `sítě ${text(N)}: městu ${G.c.kwp}, zbývá ${ma}`);
  // rozpojená síť, která jen bere, na tom nic nemění
  G.yard.nets.push({ have: 0, need: 500 });
  M.zmer(G);
  over(G.c.kwp === ma, 'odpojený spotřebič ubral městu proud');
}
{
  // opravdový dvůr: kotel hoří a na druhém konci bez drátu čeká spotřebič
  const { G, Y } = stavba();
  sestava(Y, [['kotel', 0, 0, { in: { uhli: 9 }, p: 0.5 }]]);
  for (let i = 0; i < 20; i++) Y.step(0.25);
  M.zmer(G);
  const sam = G.c.kwp;
  over(sam > 20, `kotel dává ${sam} kW`);
  Y.nets.push({ ...Y.nets[0], have: 0, need: 40 });
  M.zmer(G);
  over(G.c.kwp === sam, `s odpojeným odběrem ${G.c.kwp} místo ${sam}`);
  // hned po přestavbě ještě nic neteče: platí poslední měření
  Y.index();
  over(!Y.mereno, 'po přepojení drátů dvůr tvrdí, že má změřeno');
  M.zmer(G);
  over(G.c.kwp === sam, `hned po přestavbě ${G.c.kwp} místo ${sam}`);
}

// ═════════ kraj 2. dům dá městu tolik, kolik je na něm napsáno, a dvoru nic neslibuje ═════════
for (const [d, kw] of Object.entries(PROUD_DOMU))
  over(coDa(d).includes(`${kw} kW`) && coDa(d).includes('město'), `${d}: „${coDa(d)}“, dává ${kw} kW`);
for (const [d, v] of Object.entries(VYNOS)) over(!/proud|kW/.test(v!.t) || PROUD_DOMU[d], `${d} slibuje proud, který nedá: ${v!.t}`);

// ═════════ kraj 3. proud odjinud nezávisí na tom, jestli se hráč před odjezdem podíval do přehledu ═════════
for (const druh of ['', ...Object.keys(PROUD_DOMU)])
  for (const jak of ['auto', 'vlak'])
    for (const dival of [false, true]) {
      const q = kolej('vorkuta'),
        { G } = q;
      const B = G.city.blds.find((b: any) => b.id !== G.c.base.b)!;
      if (druh) {
        B.kind = druh as any;
        G.c.houses[B.id + '/0'] = { klid: 90, mine: true };
      }
      G.yard.y.m.push({ k: 'sloup' } as any);
      Object.assign(G.yard, { nets: [{ have: 33, need: 3 }], mereno: true });
      if (dival) M.zmer(G);
      if (jak === 'auto') presun(G, 'inta');
      else nastup(G, q.a);
      over(
        S.cities.vorkuta.kwp === 30 + proudDomu(druh ? [druh] : []),
        `${druh || 'bez domu'}, ${jak}, díval se ${dival}: ${S.cities.vorkuta.kwp} kW`
      );
      // o dům přišel: ani na dálku už nic nedává
      if (druh && jak === 'auto') {
        presun(G, 'vorkuta');
        delete S.cities.vorkuta.houses[B.id + '/0'];
        presun(G, 'inta');
        over(S.cities.vorkuta.kwp === 30, `${druh}: po ztrátě domu ${S.cities.vorkuta.kwp} kW`);
      }
    }

// ═════════ kraj 4. vypínač slibuje přesně tolik, kolik město začne platit ═════════
{
  const { G } = nova('vorkuta', 171995);
  G.ui.G = G;
  CITIES.forEach((m, i) => {
    if (m.id === 'moskva') return;
    const c = S.cities[m.id] || druhe(m.id),
      r = rng(i + 1);
    c.cis = { lide: r.int(0, 100), jidlo: 40, teplo: 40, proud: 10, strach: r.int(0, 100) } as any;
    c.vyhl = i % 3 ? undefined : (Object.keys(VYH)[i % Object.keys(VYH).length] as any);
    const slib = M.danPo(m.id);
    (S.svit ||= {})[m.id] = 0 as any;
    delete S.svit[m.id];
    const { got } = M.rozsvit(G, m.id);
    over(got.includes(`+${slib} ₽ denně`) && M.dan(c) === slib, `${m.id}: slib ${slib}, platí ${M.dan(c)}, hlásí ${got[0]}`);
  });
}

// ═════════ stroje 1. a 2. vložené nastavení: vrátí se i prázdné a co chybělo, to se řekne ═════════
for (const pred of [undefined, 'uhli', 'srot'])
  for (const vzor of ['srot', 'uhli', 'prkna']) {
    const { G, Y, B } = stavba(),
      [x, z] = volno(Y, 'vydej')!,
      m: any = Y.put('vydej', x, z, 0, { f: pred } as any);
    S.store = [kusy(vzor, 8), kusy('uhli', 8)];
    const zas = sklad(S.store);
    B.nastav(m, () => tov.nastavPodle(G, m, { ...tov.opis(G, m), f: vzor } as any));
    over(m.f === vzor, `výdej se nenastavil na ${vzor}`);
    if (vzor !== pred) B.zpet();
    over(m.f === pred, `po kroku zpět vydává ${m.f}, předtím ${pred}`);
    for (let i = 0; i < 40; i++) Y.step(0.25);
    over(pred || (!m.out && sklad(S.store) === zas), `prázdný výdej po kroku zpět bral ze skladu: ${sklad(S.store)}`);
  }
{
  let chybelo = 0;
  for (const k of Object.keys(STAVBY)) {
    const { G, Y } = stavba();
    if (!volno(Y, k)) continue;
    const [x, z] = volno(Y, k)!,
      m: any = Y.put(k as any, x, z, 0),
      L = Y.recs(m);
    for (const [n, r] of L.entries()) {
      if (!r.z?.length) continue;
      const vz: any = { ...tov.opis(G, m), rec: n, co: undefined };
      const cil = Y.put(k as any, x, z, 0) as any;
      vz.co = (() => {
        const byl = S.store;
        S.store = Object.keys(ITEMS).map(i => kusy(i, 9));
        tov.zmenVyrobek(G, cil, n);
        const o = tov.opis(G, cil).co;
        S.store = byl;
        return o;
      })();
      for (const dost of [false, true]) {
        const t: any = Y.put(k as any, x, z, 0);
        S.store = dost ? r.z.map(([i, q]) => kusy(i, q + 2)) : [];
        S.inv = [];
        const bylo = tov.opis(G, t).co,
          ch = tov.nastavPodle(G, t, vz);
        if (bylo === vz.co) continue;
        chybelo += +!dost;
        over(
          dost ? !ch.length && tov.opis(G, t).co === vz.co : ch.length > 0 && tov.opis(G, t).co === bylo,
          `${k} ${n}, materiál ${dost}: chybí ${text(ch)}, běží ${tov.opis(G, t).co}`
        );
      }
    }
  }
  over(chybelo > 0, 'žádný stroj nic nesází: zkouška nic nehlídá');
}

// ═════════ stroje 3. vylepšit a vzít zpátky není další stroj ani cvik ═════════
const STROJ = 'pec';
{
  const zkus = (krat: number, jak: 'stupen' | 'plocha' | 'pristavba') => {
    const { G, Y, B } = stavba(),
      [x, z] = volno(Y, STROJ)!,
      m: any = Y.put(STROJ, x, z, 0),
      p = PRESTAVBY.find(p => tov.prestavby(m).includes(p))!,
      zas = sklad(S.store);
    S.stats = {};
    S.dov.mec = 8;
    S.cv = {};
    G.xpBody = 0;
    for (let i = 0; i < krat; i++) {
      if (jak === 'stupen') B.naMiste(m, () => tov.vylepsi(G, m));
      else if (jak === 'pristavba') B.naMiste(m, () => tov.prestav(G, m, p.id));
      else {
        B.zacniKrok();
        tov.povysPlochu(G, x, z, x + 1, z + 1, bez, (s, byl) => B.krok.uv.push([s.x, s.z, s.k, byl]));
        B.konecKroku();
      }
      B.zpet();
      over(!m.lv && !m.pr?.[p.id] && sklad(S.store) === zas, `${jak}: po kroku zpět stupeň ${m.lv}, materiál ${sklad(S.store) === zas}`);
    }
    return text([S.dov.mec, G.xpBody, tov.vylepsenych(), S.stats.vylepseno || 0, S.stats.prestaveb || 0]);
  };
  for (const jak of ['stupen', 'plocha', 'pristavba'] as const) {
    const jednou = zkus(1, jak);
    for (const n of [2, 3, 20]) over(zkus(n, jak) === jednou, `${jak} ${n}×: ${zkus(n, jak)}, jednou ${jednou}`);
  }
  // tři různé stroje cíl splní, jeden vylepšený na nejvyšší stupeň ne
  const { G, Y } = stavba();
  const T: any[] = [];
  for (let i = 0; i < 3; i++) T.push(Y.put(STROJ, ...volno(Y, STROJ)!, 0));
  for (let l = 1; l < STUPNE.length; l++) tov.vylepsi(G, T[0]);
  over(tov.vylepsenych() === 1, `jeden stroj na nejvyšším stupni se počítá jako ${tov.vylepsenych()}`);
  for (const t of T.slice(1)) tov.vylepsi(G, t);
  over(tov.vylepsenych() === 3, `tři vylepšené stroje se počítají jako ${tov.vylepsenych()}`);
  Y.y.m = Y.y.m.filter((m: any) => m !== T[2]);
  over(tov.vylepsenych() === 3, 'ztracený stroj ubral z cíle');
}

// ═════════ stroje 4. plát sundat a vrátit není oprava ═════════
for (const k of Object.keys(STAVBY)) {
  const { G, Y, B } = stavba(),
    misto = volno(Y, k);
  if (!misto) continue;
  const m: any = Y.put(k as any, ...misto, 0);
  if (!tov.prestavby(m).some(p => p.id === 'pl')) continue;
  for (const dil of [1, 0.93, 0.64, 0.4, 0.2, 0.03]) {
    delete m.pr;
    m.hp = Y.hpMax(m) * dil;
    B.zpetL.length = B.vpredL.length = 0;
    const cena = () => text(cenaOpravyStroje(G.c, m, [[]])),
      stav = () => (m.hp / Y.hpMax(m)).toFixed(6),
      [c0, s0] = [cena(), stav()];
    B.naMiste(m, () => tov.prestav(G, m, 'pl'));
    over(m.pr?.pl === 1 && stav() === s0 && cena() === c0, `${k} ${dil}: s plátem ${stav()} a oprava ${cena()}, předtím ${s0} ${c0}`);
    for (let i = 0; i < 3; i++) {
      B.zpet();
      over(!m.pr?.pl && stav() === s0 && cena() === c0, `${k} ${dil}: po kroku zpět ${stav()}, předtím ${s0}`);
      B.vpred();
      over(m.pr?.pl === 1 && stav() === s0 && cena() === c0, `${k} ${dil}: po kroku vpřed ${stav()}, předtím ${s0}`);
    }
  }
}

// ═════════ stroje 5. a 6. otočit jde jen tam, kam by šlo postavit, a potrubí se vrátí ═════════
{
  let otocenych = 0;
  for (const k of Object.keys(STAVBY)) {
    const { G, Y, B, zpravy } = stavba(),
      [w, d] = Y.size(k as any, 0);
    if (w === d || !STAVBY[k as 'pec']!.solid) continue;
    // místo, kde jde stát v obou směrech
    let kde: [number, number] | undefined;
    for (let z = 3; !kde && z < Y.E.h - 8; z++)
      for (let x = 3; !kde && x < Y.E.w - 8; x++) if (!Y.why(k as any, x, z, 0) && !Y.why(k as any, x, z, 1)) kde = [x, z];
    if (!kde) continue;
    const m: any = Y.put(k as any, ...kde, 0),
      nove = Y.cells({ ...m, r: 1 }).filter(([a, b]) => Y.mach(a, b) !== m);
    if (!nove.length || Y.why(k as any, m.x, m.z, 1, undefined, undefined, m)) continue;
    otocenych++;
    for (const [a, b] of nove) {
      Object.assign(G.me, { x: a, z: b });
      over(!B.otocStroj(m) && m.r === 0 && zpravy.at(-1)!.includes('Stojíš'), `${k} se otočil na hráče: ${zpravy.at(-1)}`);
      Object.assign(G.me, { x: 1, z: 1 });
      G.units = [{ st: 'klid', x: a, z: b }];
      over(!B.otocStroj(m) && m.r === 0, `${k} se otočil na souseda`);
      G.units = [];
    }
    for (const [a, b] of nove) Y.trubka(a, b);
    B.zpetL.length = 0;
    const zas = sklad(S.store),
      srotu = has(S.store, 'srot');
    over(B.otocStroj(m) && m.r === 1, `${k} se neotočil: ${zpravy.at(-1)}`);
    over(!Y.cells(m).some(([a, b]) => Y.y.tr!.includes(b * 1000 + a)), `${k}: pod strojem zůstalo potrubí`);
    over(has(S.store, 'srot') === srotu + 2 * nove.length, `${k}: za potrubí se vrátilo ${has(S.store, 'srot') - srotu}`);
    for (let i = 0; i < 2; i++) {
      B.zpet();
      over(m.r === 0 && nove.every(([a, b]) => Y.y.tr!.includes(b * 1000 + a)) && sklad(S.store) === zas, `${k}: krok zpět nevrátil potrubí`);
      B.vpred();
      over(m.r === 1 && !Y.y.tr!.length && has(S.store, 'srot') === srotu + 2 * nove.length, `${k}: krok vpřed`);
    }
    // někdo se mezitím postavil na staré místo: krok počká a neztratí se
    const stare = Y.cells({ ...m, r: 0 }).find(([a, b]) => Y.mach(a, b) !== m)!;
    G.units = [{ st: 'klid', x: stare[0], z: stare[1] }];
    B.zpet();
    over(m.r === 1 && B.zpetL.length === 1, `${k}: krok zpět se ztratil, i když někdo překážel`);
    G.units = [];
    B.zpet();
    over(m.r === 0, `${k}: krok zpět už neplatí`);
  }
  over(otocenych > 3, `otáčivých strojů se vyzkoušelo jen ${otocenych}`);
}

// ═════════ stul 1. a 2. ať se platí čímkoliv a v jakémkoliv pořádku, tam a zpátky se nevydělá ═════════
{
  const ZBOZI = ['zlato', 'hodinky', 'vodka', 'ikona', 'caj', 'ocel', 'kozich', 'chleb'].filter(i => ITEMS[i]),
    // tatáž věc pokaždé: každý jinak ošoupaný kus výstroje má svoji vlastní cenu
    VZOR = Object.fromEntries(ZBOZI.map(i => [i, { ...kusy(i, 1), q: 1 }])),
    ks = (i: string, n: number): any => ({ ...VZOR[i], n }),
    clovek = (trait: string, rysy: string[], thr: number): any => ({
      ...{ id: 'x', c: { id: 'cx', rysy, vz: 100, lvl: 3 }, trait, thr, rub: 1e6, goods: [], hot: {}, mood: 0, gave: 0, name: 'Oleg' }
    });
  nova('vorkuta', 171995);
  let vymen = 0;
  for (let s = 1; s <= 700; s++) {
    const r = rng(s),
      n = clovek(
        r.pick(['lakomy', 'poctivy', 'zoufaly', 'drsny', 'hodny']),
        r.pick([[], ['sberatel'], ['opilec'], ['pobozny']]),
        r.pick([-0.3, -0.1, 0, 0.05, 0.15, 0.3])
      ),
      ja: Record<string, number> = Object.fromEntries(ZBOZI.map(i => [i, r.int(0, 4)])),
      on: Record<string, number> = Object.fromEntries(ZBOZI.map(i => [i, r.int(0, 4)])),
      zac = { ...ja };
    let rub = 1e6;
    const obchod = (dam: P.Miska, vezmu: P.Miska) => {
      if (!dam.length && !vezmu.length) return;
      const u = P.vyuctuj(n, dam, vezmu),
        d = P.doplatek(u.plati, rub, n.rub);
      for (const [q, k] of dam) (P.doUctu(n, { ...q, n: k }, true, u.proti), (ja[q.i] -= k), (on[q.i] += k));
      for (const [q, k] of vezmu) (P.doUctu(n, { ...q, n: k }, false, u.proti), (ja[q.i] += k), (on[q.i] -= k));
      rub -= d;
      n.rub += d;
    };
    for (let i = 0; i < r.int(2, 7); i++) {
      const dam: P.Miska = [],
        vezmu: P.Miska = [];
      for (const z of ZBOZI) {
        const a = r.int(0, 3);
        // tatáž věc na obou miskách se v okně vyruší, takže se sem nedostane
        if (a === 1 && ja[z]) dam.push([ks(z, ja[z]), r.int(1, ja[z])]);
        if (a === 2 && on[z]) vezmu.push([ks(z, on[z]), r.int(1, on[z])]);
      }
      if (dam.length && vezmu.length) vymen++;
      obchod(dam, vezmu);
    }
    // a teď všechno zpátky, najednou nebo po jednom
    const najednou = r.ch(0.5),
      D: P.Miska = [],
      V: P.Miska = [];
    for (const z of ZBOZI) {
      const o = ja[z] - zac[z];
      if (o > 0) D.push([ks(z, ja[z]), o]);
      if (o < 0) V.push([ks(z, on[z]), -o]);
    }
    if (najednou) obchod(D, V);
    else (D.forEach(q => obchod([q], [])), V.forEach(q => obchod([], [q])));
    over(
      ZBOZI.every(z => ja[z] === zac[z]) && rub <= 1e6 + 0.01,
      `svět ${s}, přirážka ${n.thr}: po vrácení všeho má hráč o ${(rub - 1e6).toFixed(1)} ₽ víc`
    );
  }
  over(vymen > 300, 'zkouška skoro nic nesměňuje');
  // kdo s člověkem dnes neobchodoval, platí pořád stejně jako dřív
  for (let s = 1; s <= 200; s++) {
    const r = rng(9000 + s),
      n = clovek(r.pick(['lakomy', 'poctivy', 'hodny']), r.pick([[], ['sberatel']]), r.pick([-0.2, 0, 0.15])),
      t = P.tvrdost(n),
      D: P.Miska = [[ks('zlato', 5), r.int(1, 5)]],
      V: P.Miska = [[ks('kozich', 5), r.int(1, 5)]],
      a = P.cenaMisky(n, D, true) * t,
      b = P.cenaMisky(n, V, false),
      { plati, proti } = P.vyuctuj(n, D, V);
    over(
      Math.abs(plati - (b > a ? b - a : (b - a) / t)) < 1e-6 && proti === b > a,
      `běžná směna: ${plati}, čekalo se ${b > a ? b - a : (b - a) / t}`
    );
    // součet dalších kusů je celá cena a na pořadí nezáleží
    P.doUctu(n, ks('zlato', 2), false);
    P.doUctu(n, ks('kozich', 1), true);
    for (const [i, moje] of [
      ['zlato', true],
      ['kozich', false]
    ] as const) {
      const c = [0, 1, 2, 3, 4, 5].map(k => P.cenaMisky(n, k ? [[ks(i, 5), k]] : [], moje)),
        krok = c.slice(1).map((x, k) => x - c[k]),
        dvema = P.cenaMisky(n, [[ks(i, 2), 2], [ks(i, 3), 3]], moje); // prettier-ignore
      over(Math.abs(dvema - c[5]) < 1e-6, `${i}: ze dvou hromádek ${dvema}, z jedné ${c[5]}`);
      const vrat = moje ? 2 : 1;
      over(
        Math.abs(krok[4] - krok[vrat]) < 1e-6 && (moje ? krok[0] <= krok[4] + 1e-6 : krok[0] >= krok[4] - 1e-6),
        `${i}: kroky ${krok.map(x => x.toFixed(1))}`
      );
    }
  }
}

// ═════════ stul 3. kdo je na objednávku, má zítra totéž, ať ho hra zná z ulice, nebo z uložené hry ═════════
for (let s = 1; s <= 60; s++) {
  const zitra = (nacist: boolean) => {
    nova('vorkuta', 171995);
    P.zapomenLidi();
    let n = P.objednany('dl-s' + s, 500 + s, s % 2 ? '' : 'Timofej', s % 3 ? { vek: s % 4 } : { zena: !!(s % 2) });
    ulozCl(n.c!);
    P.ulozRance();
    const dnes = text([n.name, n.rub, n.goods]);
    if (nacist) {
      nacti();
      P.zapomenLidi();
      n = P.objednany('dl-s' + s, 500 + s, s % 2 ? '' : 'Timofej', s % 3 ? { vek: s % 4 } : { zena: !!(s % 2) });
    }
    const potom = text([n.name, n.rub, n.goods]);
    S.t += 1440;
    P.novyDen(n);
    return { dnes, potom, zitra: text([n.name, n.rub, n.goods.map((g: any) => [g.i, g.n])]) };
  };
  const a = zitra(false),
    b = zitra(true);
  over(b.potom === b.dnes, `člověk ${s}: po načtení ${b.potom}, předtím ${b.dnes}`);
  over(a.zitra === b.zitra, `člověk ${s}: zítra ${a.zitra}, po načtení ${b.zitra}`);
}

// ═════════ stul 4. co hráč o člověku zjistil, to ví, i když se rozejdou ═════════
for (const rys of ['lhar', 'dlouhoprsty', 'hrac'])
  for (const nacist of [false, true])
    for (const kdy of ['karta', 'kdysi']) {
      const { G } = nova('vorkuta', 171995),
        q = osoba(G, 7);
      ulozCl({ ...novyClovek(q.id, rng(7), 'sever'), id: q.id, zn: [], rysy: [rys] } as any);
      Object.assign(q, { rysy: [rys], zn: [] });
      S.parta = [q];
      if (nacist) nacti();
      const p: any = S.parta[0];
      // buď se to pozná teď, nebo to zná jen karta ze starší hry
      if (kdy === 'karta') odhal(p, rys);
      else p.zn = [rys];
      if (kdy === 'karta') over(S.lide[p.id].zn.includes(rys) && p.zn.includes(rys), `${rys}, načteno ${nacist}: ví to jen jedna karta`);
      odejde(p);
      over(S.lide[p.id].zn.filter(x => x === rys).length === 1, `${rys}, načteno ${nacist}, ${kdy}: po odchodu zná ${text(S.lide[p.id].zn)}`);
    }

// ═════════ stul 5. kdo vstane od stolu, přijde o totéž jako ten, kdo prohrál ═════════
for (const z of [
  { id: 'nic' },
  { id: 'rub', rub: 20 },
  { id: 'vec', moje: mk('caj', 1), jeho: mk('sul', 1) },
  { id: 'slovo' },
  { id: 'sluzba' }
] as any[]) {
  const hraj = (durak: number, vzdal: boolean) => {
    const { G } = nova('vorkuta', 171995),
      c = novyClovek('vorkuta/u7', rng(9), 'sever');
    S.inv = [kusy('caj', 2)];
    Object.assign(S, { rub: 500, nrg: 80 });
    c.taj = c.taj || ('zlodej' as any);
    c.dnes = [dayN(), [kusy('sul', 3)], 300] as any;
    ulozCl(c);
    Object.assign(G, { maTip: () => false, tip: () => '', pass: bez });
    const n: any = { c, rub: 300, goods: c.dnes![1], hot: {}, name: 'Z', f: false, mood: 0 },
      p: any = z.id === 'sluzba' ? { id: 'n', c: osoba(G, 3), jm: 'Jan' } : { id: 'n', c, n, jm: 'Jan' },
      zz = structuredClone(z);
    K.vloz(p, zz, G);
    K.dohraj(G, [p], zz, durak, vzdal);
    return text([S.rub, S.nrg, pocet(S.inv, 'caj'), pocet(S.inv, 'sul')]);
  };
  const [prohra, vstal, preruseno] = [hraj(0, false), hraj(0, true), hraj(-1, true)];
  over(prohra === vstal, `${z.id}: kdo vstal, má ${vstal}, kdo prohrál, ${prohra}`);
  over(preruseno === text([500, 80, 2, 0]), `${z.id}: přerušená hra stála ${preruseno}`);
}

// ═════════ metro 3. vrátný neposílá tam, kde už nic není ═════════
{
  nova('vorkuta', 171995);
  let pryc = 0;
  for (const [c, P0] of PANI.entries())
    for (let maska = 0; maska < 1 << CTVRTI_M[c].p.length; maska++) {
      S.mos = { den: 1, maj: {}, pan: {}, vez: {}, vys: {}, pet: 0, st: {}, tun: {}, dole: 0, dnes: {}, byl: {}, pav: {} } as any;
      CTVRTI_M[c].p.forEach((_, f) => maska & (1 << f) && (S.mos!.vez[c + '/' + f] = 1));
      const rada = radaPana(c),
        { klic, jak } = P0.lest;
      if (!klic) {
        over(!rada, `${c}: rada bez důvodu`);
        continue;
      }
      const jen = { karty: 'clovek', vahy: 'vahy', hodiny: 'hodiny' }[klic as 'karty'],
        hotovo = !!jen && !!S.mos!.vez[c + '/' + CTVRTI_M[c].p.indexOf(jen as any)];
      if (hotovo) pryc++;
      over(hotovo ? rada !== jak && rada.toLowerCase().includes(P0.chce.cs.toLowerCase()) : rada === jak, `${c}: hotovo ${hotovo}, rada „${rada}“`);
      (S.mos!.pan[c] ||= { s: 0 } as any).vi = { [klic]: 1 } as any;
      over(viM(c, klic) && !radaPana(c), `${c}: radí, co už hráč ví`);
    }
  over(pryc > 0, 'žádná cesta se nezavřela');
}
konec();

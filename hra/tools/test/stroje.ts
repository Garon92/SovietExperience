// Dvůr nic neztratí ani nerozdá: klik na to, co už běží, přesazení, šablona se sazenicí, tah z křížení, poslední místo ve skladu,
// vložené nastavení a krok zpátky. Každé pravidlo na všech strojích a výrobcích, kterých se týká, i s druhou stranou.
import { bez, konec, nova, nikdo, over, znovu } from './zaklad';
import { STAVBY, VYZKUM } from '../../src/data/vyroba';
import * as tov from '../../src/game/tovarna';
import { cenaStroje } from '../../src/game/vliv';
import { Stavby } from '../../src/ui/stavba';
import { DIR, muzeMazlit, vKrabici, type Yard } from '../../src/game/yard';
import { add, has, it, kusy, mk, S, type Belt, type Mach } from '../../src/core/state';

const vedle = (ax: number, az: number, aw: number, ad: number, x: number, z: number, w = 1, d = 1) =>
  x < ax + aw + 1 && x + w > ax - 1 && z < az + ad + 1 && z + d > az - 1;
function dvur(id = 'saratov', seed = 171995) {
  const { G, zpravy } = nova(id, seed);
  S.vyz = VYZKUM.map(x => x.id);
  Object.assign(G, { yv: new Proxy({ aim: new Map() } as any, { get: (o, k) => o[k] ?? bez }), units: [] });
  const Y: Yard = G.yard,
    B: any = new Stavby({ G, toast: (t: string) => zpravy.push(t), float: bez } as any);
  Object.assign(B, { on: true, draw: bez, sfx: bez, hint: bez, e: nikdo });
  /** volné místo, kolem kterého nic nestojí */
  const misto = (k: any, f = (_x: number, _z: number) => true, r = 0): [number, number] => {
    const [w, d] = Y.size(k, r);
    for (let x = 1; x < G.city.w - w - 1; x++)
      for (let z = 1; z < G.city.h - d - 1; z++) {
        if (Y.why(k, x, z, r) || !f(x, z)) continue;
        if (Y.y.m.some(m => vedle(m.x, m.z, ...Y.size(m.k, m.r), x, z, w, d)) || Y.y.b.some(b => vedle(b.x, b.z, 1, 1, x, z, w, d))) continue;
        return [x, z];
      }
    throw Error('Není místo pro ' + k);
  };
  return { G, Y, B, misto, zpravy };
}
/** Zásoby, ze kterých se tyhle stavby dají postavit několikrát. */
const material = (...L: any[]) => L.forEach(k => cenaStroje(k).forEach(([i, n]) => add(S.store, mk(i, n * 8))));
/** Všechno, co hráči patří: v zásobách, ve strojích i na pásech. */
function majetek(Y: Yard) {
  const o: Record<string, number> = {},
    p = (i: string, n: number) => n && (o[i] = +((o[i] || 0) + n).toFixed(6));
  for (const s of S.store) p(s.i, s.n || 1);
  for (const m of Y.y.m) {
    const r = Y.rec(m);
    // na dvoře se počítají krabičky, v zásobách kusy
    const k = (i: string, n: number) => p(i, n * vKrabici(i));
    for (const [i, n] of Object.entries(m.in)) k(i, Math.floor(n + 1e-9));
    for (const [i, n] of Object.entries(m.bed || {})) k(i, n);
    if (m.p > 0 && r?.out) for (const [i, n] of r.in) k(i, n);
    if (r?.out) k(r.out, m.out);
    for (const [i, n] of r?.z || []) k(i, n);
  }
  return JSON.stringify(Object.entries(o).sort());
}

// ═════════ klik na to, co už běží, nic nevysype; přepnutí na jiné vrátí všechno ═════════
{
  const { G, Y, misto } = dvur();
  let strojů = 0;
  for (const k of Object.keys(STAVBY) as any[]) {
    if (!STAVBY[k as 'pec']!.recs?.length || k === 'ustav') continue;
    let p: [number, number];
    try {
      p = misto(k);
    } catch {
      continue;
    }
    const m = Y.put(k, ...p);
    if (!m) continue;
    const L = Y.recs(m);
    strojů++;
    for (let a = 0; a < L.length; a++) {
      S.store = [];
      for (const [i, n] of L[a].z || []) add(S.store, mk(i, n));
      Object.assign(m, { in: {}, out: 0, p: 0, bed: {} });
      const zas = tov.zmenVyrobek(G, m, a);
      over(zas && Y.rec(m) === Y.recs(m)[a], `${k}: přepnout na ${L[a].out || L[a].in[0]?.[0]}`);
      m.in = Object.fromEntries(L[a].in.map(([i, n]) => [i, n * 1.6]));
      m.p = 0.6;
      m.out = L[a].out ? 2 : 0;
      const pred = JSON.stringify([m.in, m.p, m.out, m.rec, S.store]);
      over(tov.zmenVyrobek(G, m, a) && JSON.stringify([m.in, m.p, m.out, m.rec, S.store]) === pred, `${k}: klik na běžící výrobek nic nemění`);
      for (let b = 0; b < L.length; b++) {
        if (b === a) continue;
        const chce = tov.kDosazeni(L[a], L[b]),
          stav = JSON.stringify([m, S.store]);
        if (chce.length) {
          // o jednu sazenici míň: nepovolí to a nic se nestane
          const [i, n] = chce[0];
          S.store = S.store.filter(s => s.i !== i);
          if (n > 1) add(S.store, mk(i, n - 1));
          const malo = JSON.stringify([m, S.store]);
          over(!tov.zmenVyrobek(G, m, b) && JSON.stringify([m, S.store]) === malo, `${k}: bez sazenic se nepřesadí`);
          S.store = JSON.parse(stav)[1];
          for (const [i, n] of chce) add(S.store, mk(i, n));
        }
        const bylo = majetek(Y);
        over(tov.zmenVyrobek(G, m, b), `${k}: přesně tolik sazenic stačí`);
        // palivo se počítá na várky: co už hoří, to se nevrací
        if (L[a].out) over(majetek(Y) === bylo, `${k}: ${L[a].out} → ${L[b].out}: nic se neztratí ani nepřibude\n  ${bylo}\n  ${majetek(Y)}`);
        const q = JSON.parse(stav);
        for (const x of Object.keys(m)) if (!(x in q[0])) delete (m as any)[x];
        Object.assign(m, q[0]);
        S.store = q[1];
        Y.index();
      }
    }
    Y.take(m.x, m.z);
  }
  over(strojů > 15, `prošlo jen ${strojů} strojů`);
}
// totéž, když stroj opravdu běží: palivo v kotli ani rozdělaný kanystr se klikem neztratí
for (const [k, i] of [
  ['agregat', 'ropa'],
  ['agregat', 'kanystr'],
  ['kotel', 'uhli'],
  ['cajovna', 'caj']
]) {
  const { G, Y, misto } = dvur(),
    m = Y.put(k as any, ...misto(k))!,
    r = Y.recs(m).findIndex(r => r.in[0]?.[0] === i);
  if (r < 0) continue;
  tov.zmenVyrobek(G, m, r);
  m.in[i] = 1;
  Y.run(0.2, 1);
  const p = m.p,
    zbyva = m.in[i] || 0;
  over(p > 0, `${k} na ${i} se rozběhl`);
  tov.zmenVyrobek(G, m, r);
  over(m.p === p && (m.in[i] || 0) === zbyva, `${k}: rozdělaná dávka ${i} zůstane (${p} → ${m.p})`);
}

// ═════════ šablona se skleníkem řekne sazenice předem a bez nich přizná, co poroste ═════════
{
  const { G, Y, misto } = dvur(),
    m = Y.put('sklenik', ...misto('sklenik'))!,
    L = Y.recs(m),
    [w, d] = Y.size('sklenik');
  let seSazenici = 0;
  for (let a = 0; a < L.length; a++) {
    S.store = [mk('sazenice', 50)];
    tov.zmenVyrobek(G, m, a);
    const s = tov.vystrihni(G, m.x, m.z, m.x + w - 1, m.z + d - 1)!;
    for (const maji of [true, false]) {
      const z = L[a].z || [];
      S.store = [];
      material('sklenik');
      if (maji) for (const [i, n] of z) add(S.store, mk(i, n));
      const u = tov.ucetSablony(G, s),
        pred = new Map(u.c.map(([i]) => [i, G.count(i)])),
        [x, y] = misto('sklenik');
      over(!u.misto === (maji || !z.length), `skleník ${L[a].out}: náhrada se hlásí, jen když sazenice chybí`);
      over(!maji || z.every(([i, n]) => (u.c.find(q => q[0] === i)?.[1] || 0) >= n), `skleník ${L[a].out}: sazenice jsou v ceně`);
      over(tov.postavSablonu(G, s, x, y), 'šablona stojí');
      const n = Y.mach(x, y)!,
        out = Y.rec(n)!.out!;
      over(u.misto ? it(out).cs.toLowerCase() === u.misto : out === L[a].out, `skleník: místo „${u.misto || L[a].out}“ roste ${out}`);
      for (const [i, c] of u.c) over(pred.get(i)! - G.count(i) === c, `skleník: ${i} podle ceny ${c}, vzalo se ${pred.get(i)! - G.count(i)}`);
      if (z.length) seSazenici++;
      Y.take(x, y);
    }
  }
  over(seSazenici >= 4, 'aspoň dvě plodiny se sází');
}

// ═════════ tah z křížení: mění jen tu větev, po které vede ═════════
for (const a of [0, 1, 2, 3])
  for (const b of [(a + 1) % 4, (a + 3) % 4])
    for (const tah of [0, 1, 2, 3])
      for (const [tool, st] of [
        ['pas', 0],
        ['pas2', 1],
        ['pas3', 2]
      ] as const) {
        const { G, Y, B, misto } = dvur(),
          [x, z] = misto('pas', (x, z) => DIR.every(([p, q]) => !Y.why('pas', x + p, z + q) && !Y.belt(x + p, z + q)));
        material('pas', 'pas2', 'pas3');
        const po = (d: number, k: number) => [x + DIR[d][0] * k, z + DIR[d][1] * k] as [number, number];
        Y.lay(...po(a, -1), a);
        Y.lay(x, z, a);
        Y.lay(...po(a, 1), a);
        Y.lay(...po(b, -1), b);
        Y.lay(x, z, b, true);
        Y.lay(...po(b, 1), b);
        const vetve = () => [Y.belt(x, z)!, Y.at2.get(z * 1000 + x)!],
          vetev = (os: number) => vetve().find(q => q.d % 2 === os)!,
          stav = () => JSON.stringify([Y.y.b.map(q => [q.x, q.z, q.d, q.l || 0, !!q.x2].join()).sort(), S.store.map(s => [s.i, s.n]).sort()]),
          pred = stav(),
          druha = JSON.stringify([vetev((tah + 1) % 2).d, vetev((tah + 1) % 2).l || 0]);
        over(vetve().every(q => q?.x2) && vetve()[0].d % 2 !== vetve()[1].d % 2, 'křížení stojí');
        B.tool = tool;
        B.begin(x, z, x + 0.5, z + 0.5, true);
        B.moved = true;
        B.extend(...po(tah, 1));
        const jm = `křížení ${a}/${b}, tah ${tah}, ${tool}`;
        over(vetve()[0].d % 2 !== vetve()[1].d % 2, `${jm}: obě větve zůstanou kolmo`);
        over(vetev(tah % 2)?.d === tah && (vetev(tah % 2)?.l || 0) === st, `${jm}: tažená větev vede podle tahu`);
        over(JSON.stringify([vetev((tah + 1) % 2)?.d, vetev((tah + 1) % 2)?.l || 0]) === druha, `${jm}: druhá větev zůstala`);
        const vstup = (d: number) => Y.belt(...po(d, -1))! as Belt,
          jina = [a, b].find(d => d % 2 !== tah % 2)!;
        over(Y.nx.get(vstup(jina)), `${jm}: druhý pás je pořád napojený`);
        B.konecKroku();
        B.mode = '';
        const zpatky = stav() !== pred;
        if (zpatky) B.zpet();
        over(stav() === pred, `${jm}: krok zpátky vrátí křížení i materiál\n  ${pred}\n  ${stav()}`);
      }
// klepnutí na křížení: rychlejší pás vylepší obě větve, stejný nic
for (const [tool, st] of [
  ['pas', 0],
  ['pas2', 1],
  ['pas3', 2]
] as const) {
  const { Y, B, misto } = dvur(),
    [x, z] = misto('pas', (x, z) => DIR.every(([p, q]) => !Y.why('pas', x + p, z + q)));
  material('pas', 'pas2', 'pas3');
  Y.lay(x, z, 1);
  Y.lay(x, z, 0, true);
  Object.assign(B, { tool, at: () => ({ x: x + 0.5, z: z + 0.5 }) });
  B.pts.set(1, [0, 0]);
  B.begin(x, z, x + 0.5, z + 0.5, true);
  B.up({ pointerId: 1, pointerType: 'mouse', type: 'pointerup', button: 0, clientX: 0, clientY: 0 });
  const V = [Y.belt(x, z)!, Y.at2.get(z * 1000 + x)!];
  over(V.every(q => (q.l || 0) === st) && V[0].d === 1 && V[1].d === 0, `klepnutí na křížení (${tool}): ${V.map(q => [q.d, q.l])}`);
}

// ═════════ poslední místo ve skladu: náboje jen po celých krabičkách a kvůli nim nestojí nic jiného ═════════
const NAB = 'naboje762';
for (let n = 40; n <= 50; n++) {
  const { G, Y, misto } = dvur(),
    a = Y.put('prekladiste', ...misto('prekladiste'))!;
  S.store = [kusy(NAB, n)];
  G.c.lim = {};
  over(Y.privez(NAB, 5) && Y.privez('ocel', 4), 'překladiště má náklad');
  G.c.lim[NAB] = 10;
  Y.run(60, 1);
  const vejde = n <= 45;
  over(has(S.store, 'ocel') === 4, `ve skladu ${n} z 50 nábojů: ocel za nimi se vyloží (${has(S.store, 'ocel')})`);
  over(has(S.store, NAB) === (vejde ? n + 5 : n), `ve skladu ${n} z 50 nábojů: krabička ${vejde ? 'se vejde' : 'počká'} (${has(S.store, NAB)})`);
  over(vejde === !a.pri?.some(q => q[0] === NAB), `ve skladu ${n} z 50: co se nevešlo, zůstalo na rampě`);
  delete G.c.lim[NAB];
  Y.run(60, 1);
  over(has(S.store, NAB) === n + 5 && !a.pri?.length, `po uvolnění místa se doveze zbytek`);
}
for (let n = 36; n <= 50; n++) {
  const { G, Y, misto } = dvur();
  let skl: [number, number] = [0, 0];
  const [w, d] = Y.size('municka'),
    [u, v] = Y.size('sklad'),
    m = Y.put(
      'municka',
      ...misto('municka', (x, z) => {
        for (const q of [
          [x + w, z],
          [x - u, z],
          [x, z + d],
          [x, z - v]
        ] as [number, number][])
          if (!Y.why('sklad', ...q)) return ((skl = q), true);
        return false;
      })
    )!;
  Y.put('sklad', ...skl);
  const r = Y.recs(m).findIndex(r => r.out === NAB);
  tov.zmenVyrobek(G, m, r);
  G.c.lim = { [NAB]: 10 };
  S.store = [kusy(NAB, n)];
  m.in = Object.fromEntries(Y.rec(m)!.in.map(([i, k]) => [i, k * 3]));
  Y.run(400, 1);
  over(has(S.store, NAB) <= 50, `muniční dílna: strop 50, od ${n} je ve skladu ${has(S.store, NAB)}`);
  over(has(S.store, NAB) === n + Math.floor((50 - n) / 5) * 5, `muniční dílna: od ${n} se doplní celé krabičky (${has(S.store, NAB)})`);
  over(Y.plny(NAB) && !Y.plny('ocel'), 'plno je jen toho, čeho je plno');
}

// ═════════ vložené nastavení je krok: zpátky se vrátí tentýž stroj i to, co se do něj dalo ═════════
for (const mist of [0, 1]) {
  const { G, Y, B, misto } = dvur(),
    a = Y.put('pec', ...misto('pec'))!,
    b = Y.put('pec', ...misto('pec'))!,
    c = Y.put('pec', ...misto('pec'))!;
  a.mo = ['m_tempo'];
  a.dor = 1;
  if (Y.recs(a).length > 1) tov.zmenVyrobek(G, a, 1);
  S.store = mist ? [mk('m_tempo', 1)] : [];
  S.stats.modulu = 0;
  c.r = 0;
  // předchozí krok: otočená jiná pec. Ten se vrátit nesmí
  B.otocStroj(c);
  const stav = () => JSON.stringify([Y.y.m.map(m => [m.x, m.z, m.r, m.rec, m.mo || [], m.dor || 0].join()).sort(), has(S.store, 'm_tempo')]),
    pred = stav();
  B.vzorM = tov.opis(G, a);
  const ev = (o: any) => ({ pointerId: 1, pointerType: 'mouse', shiftKey: true, button: 0, clientX: 0, clientY: 0, ...o });
  Object.assign(B, { tool: null, at: () => ({ x: b.x + 0.5, z: b.z + 0.5 }) });
  B.down(ev({ type: 'pointerdown' }));
  B.up(ev({ type: 'pointerup' }));
  const q = Y.mach(b.x, b.z)!;
  over((q.mo || []).length === mist && q.dor === 1 && q.rec === a.rec, `nastavení se vložilo, modulů ${(q.mo || []).length}`);
  over((S.stats.modulu || 0) <= mist, 'osazený modul se počítá jednou');
  const po = stav();
  over(po !== pred, 'něco se změnilo');
  B.zpet();
  over(stav() === pred, `krok zpátky vrátí tu pec, kam se vkládalo\n  ${pred}\n  ${stav()}`);
  B.vpred();
  over(stav() === po, `krok vpřed to zopakuje\n  ${po}\n  ${stav()}`);
  B.zpet();
  B.zpet();
  over(Y.mach(c.x, c.z)!.r === 0, 'a teprve další krok zpátky otočí tu první');
}

// ═════════ otočení: vrátí se jen směr. Mazlíček, hnojivo i to, co stroj mezitím udělal, zůstane ═════════
for (const k of ['pec', 'sklenik', 'pilnice', 'tkalcovna', 'municka'].filter(k => STAVBY[k as 'pec']) as 'pec'[]) {
  const { Y, B, misto } = dvur(),
    m = Y.put(k, ...misto(k))!,
    o = Y.put(k, ...misto(k))!;
  Object.assign(m, { obl: 1, hn: 6, out: 0 });
  const r = m.r;
  over(B.otocStroj(m), `${k}: na volném místě se otočí`);
  Object.assign(m, { hn: 5, out: 3 });
  B.otocStroj(o);
  B.zpet();
  const po = Y.mach(m.x, m.z)!;
  over(po.r === (r + 1) % 4, `${k}: zpátky se vrátí poslední otočený, ne ten první`);
  B.zpet();
  const n = Y.mach(m.x, m.z)!;
  over(n.r === r && n.obl === 1 && n.hn === 5 && n.out === 3, `${k}: ${JSON.stringify([n.r, n.obl, n.hn, n.out])}`);
}
// mazlíček se nabízí právě tam, kde opravdu zrychlí práci: měří se za chodu, stejný stroj s ním a bez něj
{
  const { G, Y, misto } = dvur();
  S.umi = ['mecTrikrat'];
  Object.assign(Y.env, { obd: 2, spi: false, snih: true, led: false, T: 15 });
  let jde = 0,
    nejde = 0,
    stoji = '';
  for (const k of Object.keys(STAVBY) as any[]) {
    if (!STAVBY[k as 'pec']!.recs?.length) {
      over(!muzeMazlit(k), `${k}: nic nevyrábí, není co zrychlit`);
      continue;
    }
    let p: [number, number];
    try {
      p = misto(k);
    } catch {
      continue;
    }
    const m = Y.put(k, ...p) as Mach | null;
    if (!m) continue;
    /** kolik práce udělá za pár vteřin */
    const prace = (obl: boolean) => {
      const r = Y.rec(m)!;
      S.store = [];
      Object.assign(m, { in: Object.fromEntries(r.in.map(([i, n]) => [i, n * 40])), out: 0, p: 0, obl: obl ? 1 : undefined, hn: 0 });
      delete (m as any).bed;
      Y.index();
      const T = Math.min(0.9 * r.t, 6);
      Y.run(T / 3.2, 1);
      return m.p + (r.out ? m.out / (r.n || 1) : 0);
    };
    const bez_ = prace(false),
      s = prace(true);
    if (!bez_) {
      stoji += k + ' ';
      Y.take(m.x, m.z);
      continue;
    }
    if (muzeMazlit(k)) jde++;
    else nejde++;
    over(
      muzeMazlit(k) === s > bez_ * 2.5,
      `${k}: mazlíček ${muzeMazlit(k) ? 'se nabízí' : 'se nenabízí'}, práce ${bez_.toFixed(3)} → ${s.toFixed(3)}`
    );
    delete m.obl;
    Y.take(m.x, m.z);
  }
  over(jde > 12 && nejde >= 2, `mazlit jde ${jde}, nejde ${nejde}, nerozběhly se: ${stoji}`);
  console.log(`mazlíček: zrychlí ${jde}, nezrychlí ${nejde}, bez proudu nebo místa stály: ${stoji || 'žádné'}`);
  znovu(G);
}
konec();

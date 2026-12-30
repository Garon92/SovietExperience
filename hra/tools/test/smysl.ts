// Dává to na tom místě smysl? Sezónní nálezy, lístek na recept, sundání úprav, maskování na postavě, metro, jurty a zbraně na zdi.
import { nova, konec, over, presun } from './svet';
import { S, add, mk, kusy, volne } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { MESTO } from '../../src/data/cities';
import { okoli } from '../../src/data/mista';
import { RECEPTY } from '../../src/data/kraft';
import { hodiSe, UPR, UPRAVY } from '../../src/data/dilna';
import { STANICE_M } from '../../src/data/moskva-metro';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { nalezU } from '../../src/game/obdobi';
import * as D from '../../src/game/dilna';
import { stupne } from '../../src/game/dojem';
import { popisZbrane, zbraneNaZed } from '../../src/game/pamet';
import { jeLuzko, mistaKSezeni } from '../../src/game/cinnost';
import { hlubina, obrysyDomu } from '../../src/world/pridane';
import { propBox } from '../../src/world/props';
import { Floor } from '../../src/world/interior';
import { E_WIN } from '../../src/world/level';
import { zarizeniStanice } from '../../src/world/moskva-metro';
import { makeActor } from '../../src/render/actors';
import { nejblizsi, rozloz } from '../../src/ui/rozloz';
import { hash, rng } from '../../src/core/rng';

const { G } = nova('tula', 4242),
  mesta = Object.keys(MESTO).filter(i => !i.includes('~') && !i.startsWith('moskva'));

// ——— sezónní nálezy: bárka u vody, police u zdi, dřevník u obydlí ———
{
  const L = mesta
      .filter((_, i) => i % 23 === 5)
      .flatMap(m => [
        m,
        ...okoli(m)
          .slice(0, 2)
          .map(o => o.id)
      ]),
    mezera = (b: any, q: number[]) => Math.hypot(Math.max(q[0] - b.x - b.w, 0, b.x - q[2]), Math.max(q[1] - b.z - b.h, 0, b.z - q[3])),
    t0 = S.t;
  let nalezu = 0;
  for (const o of [0, 1, 2, 3]) {
    S.t = (o * 7 + 31) * 1440 + 720;
    for (const id of L) {
      const E = postav((S.cities[id] ||= nove(id)), false),
        dvere = (p: any) => Math.min(...E.entries.map(e => Math.hypot(e.out[0] - p.x, e.out[1] - p.z)));
      for (const p of E.props.filter(p => p.sez && !p.off)) {
        const n = nalezU(p)!,
          b = propBox(p),
          kdo = `${id}, období ${o}: ${p.k}`;
        nalezu++;
        over((p.k as string) !== 'jama_ohen', `${kdo} je kráter místo ohniště`);
        if (n.u === 'voda') over(!E.led && Math.min(...hlubina(E).map(q => mezera(b, q))) < 0.02, `${kdo} není u vody`);
        if (n.u === 'dum') over(Math.min(...obrysyDomu(E).map(q => mezera(b, q))) < 0.02 && dvere(p) <= 14, `${kdo} nestojí u zdi`);
        if (n.u === 'obydli') over(dvere(p) <= 17, `${kdo} je daleko od lidí`);
      }
    }
  }
  over(nalezu > 60, `nálezů je málo: ${nalezu}`);
  S.t = t0;
}

// ——— připnutý recept: co leží v domácí dílně, to cestou nechybí ———
{
  const doma = G.c.id;
  let zkus = 0;
  for (const r of RECEPTY.filter(r => D.nutne(r).length > 2)) {
    if (zkus > 24) break;
    const N = D.nutne(r);
    S.inv = [];
    S.store = N.slice(1).map(([i, n]) => kusy(i, n));
    S.pin = undefined;
    D.pripni(G as any, r);
    const uDila = D.stavHledaneho(G as any, r);
    if (uDila.C.length !== 1) continue;
    zkus++;
    presun(G, 'kaluga');
    const venku = D.stavHledaneho(G as any, r);
    over(
      venku.C.length === 1 && venku.C[0][0] === uDila.C[0][0] && venku.C[0][1] === uDila.C[0][1],
      `${r.id}: doma chybí ${JSON.stringify(uDila.C)}, venku ${JSON.stringify(venku.C)}`
    );
    over(D.proPin(G as any, N[1][0]) >= N[1][1], `${r.id}: venku nejsou vidět zásoby z domova`);
    over(!D.shanim(G as any, N[1][0]) && D.shanim(G as any, uDila.C[0][0]) > 0, `${r.id}: kořist je označená špatně`);
    over(D.kolik(G as any, N[1][0]) === volne(S.inv, N[1][0]), `${r.id}: z domácích zásob by se dalo vyrábět na dálku`);
    add(S.inv, kusy(uDila.C[0][0], uDila.C[0][1]));
    const vse = D.stavHledaneho(G as any, r);
    over(!vse.C.length, `${r.id}: všechno má, a přesto chybí ${JSON.stringify(vse.C)}`);
    presun(G, doma);
  }
  over(zkus > 10, `receptů na zkoušku je málo: ${zkus}`);
  S.pin = undefined;
}

// ——— sundání úpravy: co karta slíbí, to se stane ———
for (const u of UPRAVY) {
  const d = Object.values(ITEMS).find(d => d.slot && hodiSe(d).some(x => x.id === u.id));
  if (!d) continue;
  S.inv = [];
  S.store = [];
  const s = { ...mk(d.id), up: [u.id] },
    { zpet, pryc } = D.zbydeZUpravy(s, u.id),
    pocet = (i: string) => [...S.inv, ...S.store].reduce((a, x) => a + (x.i === i ? x.n : 0), 0);
  S.inv.push(s);
  D.sundej(G as any, s, u.id);
  for (const [i, n] of u.need) {
    const v = zpet.filter(z => z.i === i).reduce((a, z) => a + z.n, 0),
      x = pryc.find(q => q[0] === i)?.[1] || 0;
    over(pocet(i) === v, `${u.id}: slíbeno ${v}× ${i}, vrátilo se ${pocet(i)}`);
    over(v + x === n, `${u.id}: ${i} ${v} zpět a ${x} pryč není ${n}`);
  }
  over(!s.up?.includes(u.id), `${u.id} na věci zůstala`);
}

// ——— maskování a čelovka jsou na postavě vidět, i když nejsou první úprava ———
{
  const jas = (l: any) => {
      const A = makeActor(l);
      let a = 0,
        n = 0;
      A.root.traverse((o: any) => {
        const c = o.geometry?.attributes.color;
        if (c) for (let i = 0; i < c.count; i++) ((a += c.getX(i) + c.getY(i) + c.getZ(i)), n++);
      });
      A.dispose();
      return a / Math.max(1, n);
    },
    zaklad = { kind: 'clovek', col: {}, tall: 1, fat: 1, legs: 'boty' };
  for (const d of Object.values(ITEMS).filter(d => d.slot && hodiSe(d).some(u => u.id === 'maskovani'))) {
    const sl = d.slot!,
      vzhled = (up: string[]) => {
        const stup = stupne({ [sl]: { i: d.id, n: 1, q: 1, up } } as any);
        return {
          ...zaklad,
          body: sl === 'telo' ? d.look : 'svetr',
          head: sl === 'hlava' ? d.look : 'nic',
          pack: sl === 'zada' ? (d.id === 'krosna' ? 'krosna' : true) : false,
          stup
        };
      };
    over(jas(vzhled(['kapsy', 'maskovani'])) > jas(vzhled(['kapsy'])) * 1.04, `${d.id}: bílé maskování není na postavě vidět`);
  }
  for (const d of Object.values(ITEMS).filter(d => d.slot === 'hlava' && hodiSe(d).some(u => u.id === 'celovka')))
    over(stupne({ hlava: { i: d.id, n: 1, up: ['vata', 'celovka'] } } as any)?.cel, `${d.id}: čelovka není na postavě`);
}

// ——— metro: názvy na plánu se nekryjí se značkami a sedí se na židlích ———
{
  for (const p of [21, 27]) {
    const B = STANICE_M.map(Z => {
      const w = Z.cs.length * p * 0.48,
        x = Z.p[0] + Z.jm[0] - (Z.jm[2] === 'middle' ? w / 2 : Z.jm[2] === 'end' ? w : 0),
        y = Z.p[1] + Z.jm[1];
      return { cs: Z.cs, p: Z.p, x0: x, x1: x + w, y0: y - p * 0.72, y1: y + p * 0.2 };
    });
    for (const a of B) {
      over(a.x0 > 14 && a.x1 < 946 && a.y0 > 14 && a.y1 < 626, `${a.cs} přečuhuje z plánu`);
      for (const b of B) {
        if (a === b) continue;
        over(!(a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1), `${a.cs} a ${b.cs} se na plánu překrývají`);
        const d = Math.hypot(Math.max(a.x0 - b.p[0], 0, b.p[0] - a.x1), Math.max(a.y0 - b.p[1], 0, b.p[1] - a.y1));
        over(d > 13, `${a.cs} zakrývá značku stanice ${b.cs}`);
      }
    }
  }
  // škola, loutky a úřad: každé místo k sezení má svůj sedák
  for (const s of [1, 6, 7]) {
    const Z = zarizeniStanice(s),
      zidle = Z.v.flatMap(([k, x, z, o = 0]) => {
        const w = k === 'sedadla' || k === 'lavice_cekarna' ? 3 : 1;
        return mistaKSezeni({ k, x: x + w / 2, z: z + 0.5, ry: (o * Math.PI) / 2 });
      });
    for (const [x, z] of Z.sedi)
      over(
        zidle.some(m => Math.hypot(m[0] - x - 0.5, m[1] - z - 0.5) < 2.3),
        `${STANICE_M[s].cs}: na ${x}, ${z} není na čem sedět`
      );
  }
  // žáci koukají k tabuli
  const T = zarizeniStanice(1).v.find(v => v[0] === 'tabule')!;
  for (const [k, x, z, o = 0] of zarizeniStanice(1).v)
    if (k === 'lavice_skolni') {
      const [, , ry] = mistaKSezeni({ k, x, z, ry: (o * Math.PI) / 2 })[0];
      over(Math.sign(Math.round(Math.cos(ry))) === Math.sign(T[2] - z), `lavice na ${x}, ${z} je zády k tabuli`);
    }
}

// ——— jurty bez oken a s lůžkem, na kterém se dá spát ———
{
  let jurt = 0;
  for (const m of ['karaganda', 'balchas', 'frunze'].filter(m => (MESTO as any)[m]))
    for (const { id } of okoli(m)) {
      const c = (S.cities[id] ||= nove(id)),
        E = postav(c, false);
      for (const b of E.blds.filter(b => b.kind === 'jurta')) {
        const F = new Floor(b, 0, 0, c.seed, { gone: {}, kraj: c.kraj } as any);
        let oken = 0;
        for (const [x, z] of F.rooms.flatMap(R => R.cells))
          for (const [a, e] of [
            [0, -1],
            [-1, 0],
            [0, 1],
            [1, 0]
          ])
            if (F.lvl.edge(x, z, a, e) === E_WIN) oken++;
        over(!oken, `${id}: jurta ${b.id} má uvnitř ${oken} oken`);
        over(
          F.puts.some(p => jeLuzko(p.k)),
          `${id}: v jurtě ${b.id} není kde spát`
        );
        jurt++;
      }
    }
  over(jurt > 3, `jurt je málo: ${jurt}`);
}

// ——— dvě stejné zbraně se při věšení na zeď rozeznají ———
{
  S.inv = [];
  S.store = [
    { ...mk('samopal'), z: 30, up: ['tlumic'] },
    { ...mk('samopal'), z: 0 }
  ];
  const T = zbraneNaZed().map(s => JSON.stringify(popisZbrane(s)));
  over(T.length === 2 && T[0] !== T[1], 'stejné zbraně mají stejný popis: ' + T);
  over(
    popisZbrane(S.store[0]).some(([k, v]) => k === 'úpravy' && v.includes(UPR.tlumic.cs.toLowerCase())),
    'popis nezná úpravu'
  );
}

// ——— značky na plánku města: klik doprostřed vybere tu, na kterou se kouká ———
for (let k = 0; k < 400; k++) {
  const r = rng(hash('shluk' + k)),
    B = Array.from({ length: r.int(1, 9) }, () => [r.f(0, 260), r.f(0, 200)] as [number, number]),
    P = rozloz(B);
  // i na kraj značky, kam už sahá sousední
  P.forEach(([x, y], i) => {
    for (const dx of [-17, 0, 17]) over(nejblizsi(P, x + dx, y) === i, `shluk ${k}: klik na značku ${i} vybere ${nejblizsi(P, x + dx, y)}`);
  });
}
konec();

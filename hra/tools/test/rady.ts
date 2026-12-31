// Než hráč něco koupí, sní nebo někoho ošetří, vidí, co z toho opravdu bude: rady na mapě, léčení, jídlo, vlak a hlídky proti skutečnosti.
import { over, konec, nova, osoba, umi, pocet, auto, text } from './svet';
import { S, mk, kusy, dayN, maxHp, cityS } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { ZBOZI } from '../../src/data/zbozi';
import { MESTO } from '../../src/data/cities';
import { JIDLA } from '../../src/data/kuchyne';
import { UCINKY } from '../../src/data/ucinky';
import { VAG, TAH_NAVIC, soucetV, nejV } from '../../src/data/vagony';
import { RECEPTY } from '../../src/data/kraft';
import { SLOT, stupen } from '../../src/data/tuning';
import { rng } from '../../src/core/rng';
import * as O from '../../src/game/obchod';
import * as D from '../../src/game/doprava';
import { denDoma, kdyVstane, porceLidi } from '../../src/game/domov';
import { lezi, osetreni, osetri } from '../../src/game/parta';
import { prijdesO, ucinkyEsusu, zlePoBrecce } from '../../src/game/hrnec';
import { coDoplni, hroziZle, pomocZdravi, pouzijVec, spravi } from '../../src/game/pouziti';
import { NEMOCI, dejUc } from '../../src/game/ucinky';
import { jidloVypravy, VYPRAVY, vysli, type TypV } from '../../src/game/vyprava';
import { oken } from '../../src/game/obyvatele';
import { pripojLok, vagTah } from '../../src/game/souprava';
import { rozestav, UBRANY, VOKNECH } from '../../src/game/hlidky';
import { proTebe } from '../../src/ui/tuning';
import { prinosy } from '../../src/ui/prinosy';

// ═════════ 1. mapa: „přivez to sem“ jen tam, kde to opravdu vydělá ═════════
{
  let zisku = 0,
    ztrat = 0;
  for (const tady of ['vorkuta', 'moskva', 'jakutsk', 'odesa']) {
    nova(tady, 4242);
    S.rub = 1e6;
    for (const tam of ['saratov', 'kyjev', 'norilsk', 'taskent', 'riga', 'irkutsk'].filter(m => MESTO[m] && m !== tady)) {
      O.zapisCeny(tam);
      for (const z of ZBOZI)
        for (const sem of [true, false]) {
          const b = O.bedna(z.id, tam, sem);
          if (!b?.n) continue;
          // totéž doopravdy: koupit v jednom městě, prodat ve druhém, ve stejnou chvíli
          const [kde, kam] = sem ? [tam, tady] : [tady, tam],
            doma = S.city;
          S.inv = [];
          S.city = kde;
          const pred = S.rub,
            c = O.naCenu(O.cenaKoupe(z.i, b.n));
          S.city = kam;
          const p = O.naCenu(O.cenaProdeje(kusy(z.i, b.n), b.n));
          S.city = doma;
          S.rub = pred;
          const zisk = p - c;
          zisk > 0 ? zisku++ : ztrat++;
          // ceník si pamatuje cenu na setiny stupnice, drobná odchylka je v pořádku
          over(
            Math.abs(b.koupe - c) <= c * 0.04 + 1 && Math.abs(b.prodej - p) <= p * 0.04 + 1,
            `${tady}–${tam} ${z.id}: slibuje ${b.koupe}/${b.prodej}, je ${c}/${p}`
          );
          if (Math.abs(zisk) > c * 0.06)
            over(b.prodej > b.koupe === zisk > 0, `${tady}–${tam} ${z.id}: rada ${b.prodej - b.koupe}, skutečnost ${zisk}`);
        }
    }
  }
  over(zisku > 20 && ztrat > 20, `zkouška trhu nic nerozlišila: ${zisku}/${ztrat}`);
}

// ═════════ 2. Monopol a Znak kvality: co slibují, to se počítá na všem ═════════
{
  nova('saratov', 77);
  const c = cityS() as any,
    veci = ['uhli', 'konzerva', 'makarov', 'vatnik', 'obvaz', 'kniha'].filter(i => ITEMS[i]),
    cena = () => veci.map(i => O.cenaProdeje(mk(i, 1), 1));
  umi('obcJediny');
  const nic = cena();
  for (const i of veci) over(!O.priplatky(mk(i, 1)).length, `${i}: Monopol se hlásí i bez rozsvícených oken`);
  c.own = Array.from({ length: O.MONOPOL }, (_, k) => `0/0/${k}/0`);
  over(oken(c) >= O.MONOPOL, 'dvanáct bytů nesvítí');
  cena().forEach((v, k) => over(v > nic[k] * 1.03, `Monopol: ${veci[k]} za ${nic[k]} → ${v}`));
  for (const i of veci)
    over(
      O.priplatky(mk(i, 1)).some(p => /Monopol/.test(p[0])),
      `${i}: bublina Monopol neřekne`
    );
  // koupit a hned prodat se nesmí vyplatit ani s ním
  for (const i of veci) over(O.cenaProdeje(mk(i, 1), 1) <= O.cenaKoupe(i, 1) + 0.01, `${i}: koupit a prodat vydělá`);
  c.own = c.own.slice(0, 1);
  const pred = Object.fromEntries(RECEPTY.map(r => [r.out, O.znakKvality(r.out)]));
  over(
    Object.values(pred).every(v => v === 1),
    'Znak kvality platí bez výzkumu'
  );
  S.vyz = ['n_znak'];
  (S as any).vyzN = { n_znak: 5 };
  const lze = RECEPTY.filter(r => (!r.plan || S.plany.includes(r.id)) && (!r.dov || S.dov[r.dov[0]] >= r.dov[1]));
  if (O.znakKvality('prkna') > 1 || lze.some(r => O.znakKvality(r.out) > 1))
    for (const r of lze) over(O.znakKvality(r.out) > 1, `Znak kvality nevidí ${r.out}`);
  for (const r of RECEPTY.filter(r => r.plan && !S.plany.includes(r.id)).slice(0, 5)) {
    const p = O.znakKvality(r.out);
    S.plany.push(r.id);
    over(O.znakKvality(r.out) >= p, `${r.out}: s plánem je to horší`);
  }
}

// ═════════ 3. ležící: kdy opravdu vstane, a obvaz jen když pomůže ═════════
{
  let zbyt = 0,
    platne = 0;
  for (let n = 0; n < 160; n++) {
    const r = rng(n + 1),
      { G } = nova('vorkuta', 171995),
      c = cityS() as any,
      q = osoba(G, 1, { job: 'nic' }),
      dr = osoba(G, 2, { job: 'leci' }),
      hod = 2 + Math.floor(r() * 110);
    G.druzi = [];
    G.isHome = () => true;
    c.crew = n % 3 === 0 ? [dr, q] : [q];
    c.stations.lekar = n % 4;
    S.t = 1440 * 20 + Math.floor(r() * 1300);
    S.inv = [mk(['obvaz', 'zelenka', 'penicilin', 'lekarnicka'][n % 4], 3)];
    S.store = [kusy('chleb', 400)];
    c.sklad = S.store;
    q.zran = S.t + hod * 60;
    const t0 = S.t,
      /** odžije dny, jak jdou, a řekne, kdy vstal */ odzij = () => {
        for (let k = 0; k < 12; k++) {
          const p = dayN() * 1440;
          if (q.zran! <= p) return q.zran!;
          S.t = p;
          denDoma(G, [], () => {});
          if (!lezi(q)) return p;
        }
        return 1e12;
      },
      sim = structuredClone(c.crew),
      slib = kdyVstane(q),
      o = osetreni(G, q)!;
    over(q.zran === t0 + hod * 60 && S.t === t0, 'předpověď změnila skutečnost');
    const bez = odzij();
    // doktor se den ode dne zlepšuje, o ty minuty smí být skutečnost lepší
    over(
      slib - bez > -1.5 && slib - bez < (n % 3 ? 1.5 : 45),
      `ošetřovna ${n % 4}, ${hod} h${n % 3 ? '' : ' a doktor'}: má vstát ${slib - t0}, vstal ${bez - t0}`
    );
    // totéž s ošetřením
    // i doktor je zase takový, jaký byl: za ty dny se něco naučil
    c.crew.forEach((x: any, i: number) => Object.assign(x, structuredClone(sim[i])));
    S.t = t0;
    S.inv = [mk(['obvaz', 'zelenka', 'penicilin', 'lekarnicka'][n % 4], 3)];
    const bylo = S.inv[0].n,
      r2 = osetri(G, q);
    if (o.zbyt) {
      zbyt++;
      over(!r2 && S.inv[0].n === bylo, 'zbytečný obvaz se spotřeboval');
      continue;
    }
    platne++;
    over(o.hod > 0 && r2, `ošetření nic neslibuje: ${text(o)}`);
    const s = lezi(q) ? odzij() : t0;
    over(Math.abs(bez - s - o.hod * 60) <= 61, `slíbeno o ${o.hod} h dřív, bylo o ${Math.round((bez - s) / 60)}`);
  }
  over(zbyt > 10 && platne > 30, `zkouška léčení nerozlišuje: ${zbyt}/${platne}`);
}

// ═════════ 4. jídlo z hrnce: o co přijdeš, to se ví předem ═════════
{
  nova();
  const z = ['maso', 'koren', 'zrno', 'koreni', 'ryba', 'sladke', 'borsc', 'hostina'];
  let ztrat = 0;
  for (const borsc of [false, true]) {
    if (borsc) umi('varBorsc');
    for (const j of JIDLA)
      for (const u of z) {
        S.uc = [];
        dejUc(u, 600);
        const s = mk('esus', 1) as any;
        s.u = [j.id, 40];
        const P = prijdesO(j);
        S.inv = [s];
        ucinkyEsusu(s, S.inv);
        const zbyl = S.uc.some(x => x.id === u);
        if (!zbyl) ztrat++;
        over(P.some(p => p[0] === u) === !zbyl, `${j.id} po ${u}: hlásí ${text(P)}, účinek ${zbyl ? 'zůstal' : 'zmizel'}`);
      }
  }
  over(ztrat > 50, 'zkouška jídla nic nepřebila');
  // žízeň: napřed to, co nic nepřebije
  S.uc = [];
  dejUc('zrno', 600);
  const kvas = mk('esus', 1) as any,
    voda = mk('voda', 1);
  kvas.u = [JIDLA.find(j => j.water && !j.e.some(e => e[0] === 'zrno'))!.id, 40];
  const L = coDoplni(
    [kvas, voda],
    [],
    s => (s === kvas ? 60 : 20),
    () => 0,
    false,
    8,
    s => (s === kvas ? prijdesO(JIDLA.find(j => j.id === kvas.u[0])!).length : 0)
  ).L;
  over(L[0] === voda, 'na žízeň se nabídne napřed to, co přebije oběd');
}

// ═════════ 5. Karanténa: co se nemůže stát, před tím hra nevaruje ═════════
{
  const { G } = nova();
  const riz = Object.keys(ITEMS).filter(i => hroziZle(G, mk(i, 1)) > 0);
  over(riz.length >= 3 && zlePoBrecce() > 0, 'bez Karantény nehrozí nic');
  umi('lecNakaza');
  for (const i of riz) {
    over(!hroziZle(G, mk(i, 1)), `${i}: s Karanténou pořád varuje`);
    for (let k = 0; k < 12; k++) {
      S.uc = [];
      const s = mk(i, 1);
      S.inv = [s];
      pouzijVec(G, s);
      over(!S.uc.some(u => NEMOCI.includes(u.id)), `${i}: s Karanténou onemocněl`);
    }
  }
  over(!zlePoBrecce(), 'Břečka s Karanténou pořád hrozí');
}

// ═════════ 6. Ošetřit se: napřed, co opravdu pomůže ═════════
{
  const { G } = nova();
  const vse = Object.keys(ITEMS).filter(i => ITEMS[i].hp! > 0 || Object.values(UCINKY).some(u => u.lek?.includes(i)));
  for (const id of Object.keys(UCINKY).filter(u => UCINKY[u].lek)) {
    S.uc = [];
    S.hp = maxHp();
    dejUc(id, 900);
    S.hp = maxHp();
    S.inv = vse.map(i => mk(i, 1));
    const L = coDoplni(
        S.inv,
        [],
        s => pomocZdravi(G, s),
        () => 0,
        true
      ).L,
      leci = UCINKY[id].lek!;
    over(
      leci.every(i => L.some(s => s.i === i)),
      `${id}: nenabídne ${leci.filter(i => !L.some(s => s.i === i))}`
    );
    L.slice(0, leci.length).forEach(s => over(leci.includes(s.i), `${id}: na začátku je ${s.i}`));
    for (const s of L) over(spravi(s).includes(id) === leci.includes(s.i), `${id}: ${s.i} tvrdí něco jiného`);
    // první nabídka to opravdu spraví
    const s = L[0];
    if (ITEMS[s.i].cat === 'leky' || ITEMS[s.i].food || ITEMS[s.i].water) {
      pouzijVec(G, s);
      over(!S.uc.some(u => u.id === id), `${s.i} ${id} nespravil`);
    }
  }
}

// ═════════ 7. výpravy: povahy platí i venku ═════════
{
  const R = [[], ['stridmy'], ['kuchar'], ['stridmy', 'kuchar'], ['chytry']];
  for (const [k, rysy] of R.entries())
    for (const typ of Object.keys(VYPRAVY) as TypV[]) {
      const { G } = nova('vorkuta', 171995),
        c = cityS() as any,
        q = osoba(G, k + 3, { job: 'nic', rysy });
      umi('velVyprava');
      c.crew = [q];
      S.store = c.sklad = [kusy('chleb', 60)];
      const n = jidloVypravy(typ, [q]),
        pred = pocet(S.store, 'chleb'),
        ne = vysli(G, typ, [q]);
      if (ne) {
        over(false, `výprava nejde: ${ne}`);
        continue;
      }
      over(pred - pocet(S.store, 'chleb') === n, `${typ} ${rysy}: slíbeno ${n} jídel, ubylo ${pred - pocet(S.store, 'chleb')}`);
      over(n <= Math.ceil(porceLidi([q]) * 9), 'jídla je moc');
    }
}

// ═════════ 8. vlak: čísla za celou soupravu ═════════
{
  nova('vorkuta', 171995);
  const cislo = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');
  for (const t of ['motorova', 'parni', 'vlak', 'obrneny', 'kolos'])
    for (const vag of [['sluzba'], ['sluzba', 'spaci', 'spaci'], ['sluzba', 'nakladni', 'nakladni']].map(v => v.filter(x => VAG[x]))) {
      const a = auto(t, 'x', 'vorkuta', { vag });
      for (let n = 1; n <= 3; n++) {
        const veta = proTebe(a, SLOT.korba, n),
          pred = O.kapacita(a),
          b = { ...a, up: SLOT.korba.L.slice(0, n).map((d: any) => d.id) };
        over(stupen(b.up, 'korba') === n && veta.includes(`${cislo(pred)} → ${cislo(O.kapacita(b))}`), `${t}: náklad ${n} říká „${veta}“`);
      }
      const sv = proTebe(a, SLOT.svetla, 1);
      over(/pancíř/.test(sv) === (t === 'obrneny' || t === 'kolos'), `${t}: reflektor říká „${sv}“`);
      // druhý spací vůz: co nepřidá, to se neslibuje
      const u = prinosy('spaci', vag).find(p => /odpočinku/.test(p[2]))!;
      over((u[1] === 'už máš') === nejV([...vag, 'spaci'], 'odp') <= nejV(vag, 'odp'), `spací vůz k ${vag}: ${u[1]}`);
      over(
        soucetV([...vag, 'spaci'], 'nalada') > soucetV(vag, 'nalada') && !prinosy('spaci', vag).some(p => /nálady/.test(p[2]) && p[1] === 'už máš'),
        'nálada se sčítá a karta to neříká'
      );
      // další lokomotiva: kolik utáhne a kolik spálí
      for (const l of Object.keys(TAH_NAVIC)) {
        const s = { ...a, lok: [{ t: l, st: 90 }] } as any,
          x = auto(l, 'y', 'vorkuta', { st: 90 }),
          v = auto(t, 'z', 'vorkuta', { vag });
        S.auta = [v, x] as any;
        const [tah, pal] = [vagTah(s), D.spalNaKm(s)];
        pripojLok(v, x);
        over(vagTah(v) === tah && Math.abs(D.spalNaKm(v) - pal) < 1e-9, `${t}+${l}: slíbeno ${tah} vagonů, je ${vagTah(v)}`);
      }
    }
}

// ═════════ 9. hlídky: každý má právě jedno místo a výběr platí ═════════
{
  const { G } = nova('vorkuta', 171995),
    c = cityS() as any;
  for (let n = 0; n < 240; n++) {
    const r = rng(n + 500),
      k = 1 + Math.floor(r() * 14),
      vezi = Math.floor(r() * 4),
      okna = Math.floor(r() * 10);
    c.crew = Array.from({ length: k }, (_, i) =>
      osoba(G, 100 + i, { job: 'hlida', stoji: ([undefined, undefined, 'vez', 'brana', 'okno'] as const)[Math.floor(r() * 5)] })
    );
    const L = rozestav(c, vezi, okna),
      p = (m: string) => L.filter(h => h.kde === m);
    over(L.length === k && new Set(L.map(h => h.q)).size === k, `hlídá ${k}, rozestaveno ${L.length}`);
    over(
      p('vez').length <= vezi && p('brana').length <= UBRANY && p('okno').length <= Math.min(okna, VOKNECH),
      `moc lidí na místě: ${L.map(h => h.kde)}`
    );
    for (const m of ['vez', 'brana', 'okno']) over(new Set(p(m).map(h => h.i)).size === p(m).length, `dva stojí na stejném místě: ${m}`);
    if (p('zaloha').length)
      over(p('vez').length === vezi && p('brana').length === UBRANY && p('okno').length === Math.min(okna, VOKNECH), 'v záloze, i když je kde stát');
    // kdo má určeno kde, stojí tam, dokud je tam místo
    for (const m of ['vez', 'brana', 'okno'] as const) {
      const chce = c.crew.filter((q: any) => q.stoji === m).length,
        mist = m === 'vez' ? vezi : m === 'brana' ? UBRANY : Math.min(okna, VOKNECH);
      over(
        L.filter(h => h.kde === m && h.q.stoji === m).length === Math.min(chce, mist),
        `${m}: chce ${chce}, míst ${mist}, stojí ${L.filter(h => h.kde === m && h.q.stoji === m).length}`
      );
    }
  }
}
konec();

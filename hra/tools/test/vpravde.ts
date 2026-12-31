// Co hráč slyšel, udělal nebo dostal, to ve světě opravdu je: schovka je v jedné skříni, vlastní ryby nejsou krádež, sněhulák i bouda stojí dál,
// svatební stůl je prostřený včas, předpověď příchozích sedí a jeřáb, pluh i kostra stojí tolik, kolik hra říká.
import { auto, konec, nacti, nova, over, umi } from './svet';
import { S, add, dayN, kusy, mk, type City } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { AUTA } from '../../src/data/auta';
import { ITEMS } from '../../src/data/items';
import { MESTO } from '../../src/data/cities';
import { DILA } from '../../src/data/krajove';
import { KRAJ } from '../../src/data/kraje';
import { DRUH, misto, okoli } from '../../src/data/mista';
import { SCH } from '../../src/data/postava';
import { SLIDY } from '../../src/data/slidy';
import { Game } from '../../src/game/game';
import { SCHOVKA, TIPY, pryTam } from '../../src/game/adresa';
import * as D from '../../src/game/doprava';
import { denLidi, predpoved, uhliDen } from '../../src/game/obyvatele';
import { vynosMista, vynosOsady } from '../../src/game/osady';
import { skrysTipu, tipBezSkrine, tipVe, tipyDoma, vyberTip } from '../../src/game/schovky';
import { konecVeci, zmenKonec } from '../../src/game/slidy';
import { cepiceZRuky } from '../../src/game/rezie';
import { VENKU_D } from '../../src/game/venku';
import { mistaSvatby } from '../../src/game/vztahy';
import { bytyPatra, maVytah, obytny } from '../../src/world/domy';
import { Floor } from '../../src/world/interior';

const starty = Object.values(KRAJ).map(k => k.start);

// ═════════ 1. schovka: jedna skříň, ať hráč začne kdekoliv, a nic ji nevymaže ═════════
{
  let bytu = 0,
    nejlepsi = 0;
  for (const m of starty.slice(0, 7)) {
    const { G } = nova(m, 4242),
      B = G.city.blds.filter(obytny);
    G.drop = (_x: number, _z: number, L: any[], cs: string) => (over(cs === SCHOVKA && L.length > 0, `${m}: schovka bez skříně je prázdná`), true);
    for (const b of B.slice(0, 5))
      for (const f of [0, Math.min(3, b.floors - 1)]) {
        const F = new Floor(b, 0, f, { seed: 1 } as any);
        G.floor = F;
        for (const n of bytyPatra(b, 0, f))
          for (const co of Object.keys(TIPY)) {
            bytu++;
            const k = [b.id, 0, f, n].join('/'),
              t: any = { key: k, ic: 'crate', co },
              Q = F.lvl.boxes.filter((q: any) => q.room != null && F.rooms[q.room]?.flat === n);
            G.c.tips = [t];
            G.c.boxes = {};
            const kde = skrysTipu(G as Game, t);
            if (!kde) {
              tipBezSkrine(G as Game, k);
              over(!G.c.tips.length, `${m} ${k}: byt bez skříně, a tip zůstal viset`);
              continue;
            }
            // prohledává se odzadu: v žádné jiné skříni to není a ta pravá se nepřesune
            for (const q of [...Q].reverse())
              if (q.id !== kde.id) {
                const L: any[] = [];
                vyberTip(G as Game, q, L);
                G.c.boxes[q.id] = [];
                over(!L.length && tipVe(G as Game, kde)?.key === k, `${m} ${k} ${co}: tip padl v jiné skříni (${q.kind})`);
              }
            over(co !== 'zbrane' || !['koupelna', 'lekar'].includes(kde.tbl), `${m} ${k}: výzbroj je v ${kde.kind}`);
            if (!['koupelna', 'kuchyn', 'lednice'].includes(kde.tbl)) nejlepsi++;
            const L: any[] = [];
            vyberTip(G as Game, kde, L);
            over(L.length > 0 && !G.c.tips.length, `${m} ${k} ${co}: pravá skříň je prázdná`);
          }
      }
    G.floor = null;
    // devět tipů po sobě: žádný nesmí vymazat jiný
    G.c.tips = [];
    let dostal = 0;
    for (let i = 0; i < 9; i++) if (G.dejTip('leky')) dostal++;
    over(dostal > 6 && G.c.tips.length === dostal, `${m}: hráč dostal ${dostal} tipů, zůstalo ${G.c.tips.length}`);
    // tip s lží nic nedá a řekne to
    const t = G.c.tips[0];
    t.bad = true;
    G.c.own.push(t.key, G.c.tips[1].key);
    const D1 = tipyDoma(G as Game);
    over(D1.length > 0 && G.c.tips.length === dostal - 2, `${m}: schovka v novém bytě se ztratila`);
  }
  over(bytu > 300 && nejlepsi > bytu * 0.4, `schovek ${bytu}, z toho na dobrém místě ${nejlepsi}`);
  over(pryTam('zbrane') === 'Prý je tam výzbroj' && pryTam('leky') === 'Prý jsou tam léky', 'věta o tipu');
}

// ═════════ 2. horní patra: kam jede výtah, tam se i něco děje ═════════
{
  let nahore = 0,
    vys = 0;
  for (const m of ['leningrad', 'moskva', 'kijev', 'vorkuta', 'saratov'].filter(x => MESTO[x])) {
    const { G } = nova(m, 77);
    for (const b of G.city.blds.filter(obytny))
      for (let s = 0; s < b.tpl.length; s++) {
        const top = (b.top?.[s] ?? b.floors) - 1;
        G.vytahTu = () => false;
        over(G.kamPosila(b, s) <= 5, `pěšky do ${G.kamPosila(b, s)}. patra`);
        G.vytahTu = () => true;
        const k = G.kamPosila(b, s);
        over(k <= top && k >= top - 1, `výtahem jen do ${k}. z ${top}`);
        if (maVytah(b) && top > 5) vys++;
        if (k > 5) nahore++;
      }
  }
  over(vys > 5 && nahore >= vys, `vysokých vchodů ${vys}, s příběhy nahoře ${nahore}`);
}

// ═════════ 3. ulice: co je napsané, to se odnese, a vlastní ryby nejsou cizí ═════════
for (const m of ['samarkand', 'karaganda', 'saratov', 'vorkuta', 'jakutsk']) {
  const { G } = nova(m, 9);
  for (const k of ['studna', 'kolonka', 'kasna', 'sudy_voda', 'susak_ryb']) {
    const z = VENKU_D[k];
    if (!z) continue;
    for (const dar of [undefined, 'susak_ryb']) {
      const p: any = { k, x: 5, z: 5, ry: 0, on: true, dar },
        d = z.jinak?.(p) || z;
      if (!d.vic || !d.f) continue;
      const slib = d.vic(p).find(r => r[0] === 'odneseš')?.[1] || '',
        pov = JSON.stringify(S.pov || (S as any).povest || {}),
        v: any = d.f(G, p),
        n = (v?.dej || []).reduce((a: number, q: any) => a + q[1], 0);
      over(slib.endsWith(` ${n}×`), `${m} ${k}${dar ? ' vlastní' : ''}: slibuje „${slib}“, dá ${n}`);
      if (dar) over(JSON.stringify(S.pov || (S as any).povest || {}) === pov, `${m} ${k}: vlastní věc ubrala pověst`);
      if (dar && k === 'susak_ryb') over(!d.vic(p).some(r => r[2] === -1), 'vlastní sušák vyčítá krádež');
    }
  }
}

// ═════════ 4. sněhulák a pes: co se s nimi stalo, to je vidět i po návratu ═════════
for (const id of ['snehulak', 'psi_bouda']) {
  const s = SLIDY.find(q => q.kon.some(o => o.k === id))!,
    kn = s.kon.findIndex(o => o.k === id);
  for (const m of ['vorkuta', 'saratov', 'bratsk']) {
    const { G } = nova(m, 5),
      en = G.city.entries[2] || G.city.entries[0],
      L = Array.from({ length: 6 }, (_, i) => [Math.floor(en.out[0]) + i * 2, Math.floor(en.out[1]) + 6]);
    S.sl = { id: s.id, c: S.city, kn, L, i: 5, od: S.t - 60, do: S.t + 600 } as any;
    const najdi = () => (G.load(), G.city.props.filter((p: any) => p.k === id && p.sl));
    let P = najdi();
    over(P.length === 1, `${id} ${m}: na konci stopy stojí ${P.length}×`);
    const p0 = P[0];
    over(p0.txt === (id === 'snehulak' ? 'koule' : 'prazdna'), `${id} ${m}: na začátku vypadá jako ${p0.txt}`);
    (S.slz ||= []).push({ kl: p0.sl, k: id, c: S.city, x: p0.x, z: p0.z, ry: p0.ry, do: S.t + 5 * 1440 });
    delete S.sl;
    for (const stav of ['', id === 'snehulak' ? 'cepice' : 'doma']) {
      if (stav) zmenKonec(G, stav, p0.sl);
      for (let i = 0; i < 3; i++) {
        P = najdi();
        over(
          P.length === 1 && Math.hypot(P[0].x - p0.x, P[0].z - p0.z) < 0.6,
          `${id} ${m}: po návratu ${i} ${P.length}× a ${P[0] && [P[0].x - p0.x, P[0].z - p0.z]}`
        );
        over(P[0]?.txt === (stav || (id === 'snehulak' ? 'koule' : 'prazdna')), `${id} ${m}: po návratu vypadá jako ${P[0]?.txt}, má ${stav}`);
      }
      nacti();
      over(konecVeci(P[0])?.stav === (stav || undefined), `${id} ${m}: uložená hra stav zapomněla`);
    }
    if (id === 'psi_bouda') over(!VENKU_D.psi_bouda || konecVeci(P[0])?.stav === 'doma', 'pes doma');
    S.t += 6 * 1440;
    over(!najdi().length, `${id} ${m}: stojí tam napořád`);
  }
}
{
  nova('saratov', 5);
  over(!cepiceZRuky(), 'čepice bez čepice');
  S.eq.hlava = mk('usanka', 1);
  over(cepiceZRuky() === S.eq.hlava, 'čepice z hlavy');
  add(S.inv, mk('usanka', 1));
  over(cepiceZRuky() === S.inv[0], 'napřed ta z batohu');
}

// ═════════ 5. svatba: stůl stojí hned a nikdo nestojí v hromadě uhlí ═════════
for (const m of starty)
  for (const seed of [4242, 31]) {
    const { G } = nova(m, seed),
      c: City = G.c;
    // prostřené stoly po jiných jsou ve městě i bez svatby
    const jine = G.city.props.filter((p: any) => p.k === 'svatba').length,
      muj = () => G.city.props.filter((p: any) => p.k === 'svatba' && c.svm && Math.hypot(p.x - c.svm[0], p.z - c.svm[1]) < 1);
    c.svatba = dayN() + 4;
    delete c.svm;
    G.load();
    const stul = muj();
    over(stul.length === 1 && G.city.props.filter((p: any) => p.k === 'svatba').length === jine + 1, `${m}/${seed}: svatební stůl nestojí`);
    if (!c.svm) continue;
    const M = mistaSvatby(G.city, c.svm, 13, rng(7)),
      L = G.city.lvl,
      volno = (q: number[]) => L.free(Math.floor(q[0]), Math.floor(q[1]));
    over(M, `${m}/${seed}: není kde tančit`);
    if (!M) continue;
    over(volno(M.par) && volno(M.hrac) && M.hoste.every(volno), `${m}/${seed}: někdo stojí v překážce`);
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) over(volno([M.par[0] + a, M.par[1] + b]), `${m}/${seed}: pár nemá kde se otočit`);
    over(M.hoste.length >= 6, `${m}/${seed}: hostů jen ${M.hoste.length}`);
    over(Math.hypot(M.par[0] - c.svm[0], M.par[1] - c.svm[1]) < 11, `${m}/${seed}: tančí se daleko od stolu`);
    const V = [M.par, M.hrac.map(x => x + 0.5), ...M.hoste];
    V.forEach((a, i) => V.slice(i + 1).forEach(b => over(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.6, `${m}/${seed}: dva stojí v sobě`)));
    // po návratu na tomtéž místě
    const [x, z] = [stul[0].x, stul[0].z];
    G.load();
    const q = muj()[0];
    over(q && Math.hypot(q.x - x, q.z - z) < 0.6, `${m}/${seed}: stůl se po návratu přestěhoval`);
  }

// ═════════ 6. kdo zítra přijde: hra slíbí jen to, co po noční spotřebě opravdu platí ═════════
{
  let mozna = 0,
    dni = 0;
  for (let i = 0; i < 260; i++) {
    const r = rng(1000 + i),
      { G } = nova(r.pick(['vorkuta', 'saratov', 'bratsk', 'zitomir']), 500 + (i % 9)),
      c: City = G.c;
    for (let j = 0; j < r.int(1, 4); j++)
      c.houses[j + '/0'] = { klid: 100, rules: [], known: true, mine: true, left: 0, el: 1, top: 1, byt: 12 } as any;
    c.lidi = r.int(0, 16);
    c.stations = { kamna: r.int(0, 3), zbrojnice: 2, vysilacka: 2, palanda: 2 } as any;
    S.t = 1440 * r.pick([12, 20, 100, 200]) + 600;
    if (r.ch(0.9)) add(S.store, mk('uhli', i % 2 ? r.int(4, 14) : r.int(6, 60)));
    if (r.ch(0.4)) add(S.store, mk('drevo', r.int(6, 60)));
    if (r.ch(0.2)) add(S.store, mk('vorkut', r.int(1, 5)));
    add(S.store, kusy('tusonka', r.int(8, 60)));
    const P = predpoved(c),
      sklad = JSON.stringify(S.store);
    over(JSON.stringify(S.store) === sklad, 'předpověď sahá do skladu');
    over(P.jiste <= P.az, `předpověď ${P.jiste} až ${P.az}`);
    if (P.jiste < P.az) mozna++;
    const zmer = (pridat: [string, number][]) => {
      const zal = JSON.stringify([S.store, c.lidi, c.zle, S.t]);
      let min = 99,
        max = 0;
      for (let q = 0; q < 14; q++) {
        [S.store, c.lidi, c.zle, S.t] = JSON.parse(zal);
        for (const [k, n] of pridat) add(S.store, mk(k, n));
        S.t += 840;
        const d = denLidi(G, c, [], () => {}, false);
        if (uhliDen(c) >= 0) ((min = Math.min(min, d.prislo)), (max = Math.max(max, d.prislo)));
      }
      [S.store, c.lidi, c.zle, S.t] = JSON.parse(zal);
      dni++;
      return [min, max];
    };
    const [a, b] = zmer([]);
    over(b <= P.az && a >= P.jiste, `${c.id} #${i}: slíbeno ${P.jiste}–${P.az}, přišlo ${a}–${b}`);
    if (P.chybi.length) {
      const [x] = zmer(P.chybi);
      over(x >= P.az, `${c.id} #${i}: s „${P.chybi}“ mělo přijít ${P.az}, přišlo ${x}`);
      // víc, než je třeba, se nežádá
      const zal = JSON.stringify(S.store),
        [k, n] = P.chybi[0];
      if (n > 1) add(S.store, mk(k, n - 1));
      over(predpoved(c).jiste < P.az, `${c.id} #${i}: stačilo by míň než ${n}× ${k}`);
      S.store = JSON.parse(zal);
    }
  }
  over(dni > 200 && mozna > 3, `dní ${dni}, nejistých ${mozna}`);
}

// ═════════ 7. osada: výnos na kartě je ten, který opravdu chodí ═════════
{
  let osad = 0;
  nova('saratov', 3);
  for (const m of ['saratov', 'vorkuta', 'bratsk', 'zitomir', 'karaganda'].flatMap(x => okoli(x).slice(0, 14))) {
    const t = misto(m.id) as any;
    if (!DRUH[t?.typ]?.zb) {
      over(!vynosMista(m.id), `${m.id}: nic nevyrábí, a slibuje výnos`);
      continue;
    }
    osad++;
    const v = vynosMista(m.id);
    over(v && v[1] > 0 && ITEMS[v[0]], `${m.id}: výnos chybí`);
    over(!vynosOsady(m.id), `${m.id}: dává, i když osadou není`);
    S.moc.osady[m.id] = { den: dayN(), kdo: 'X' };
    over(JSON.stringify(vynosOsady(m.id)) === JSON.stringify(v), `${m.id}: slíbeno ${v}, chodí ${vynosOsady(m.id)}`);
  }
  over(osad > 3, `osad ve vzorku ${osad}`);
}

// ═════════ 8. jeřáb šetří čas, ne materiál ═════════
{
  const plan = (vag: string[]) => {
    const { G } = nova('vorkuta', 21);
    for (const [i, n] of [
      ['ocel', 900],
      ['prkna', 900],
      ['hrebiky', 900]
    ] as [string, number][])
      add(S.store, mk(i, n));
    const a = auto('vlak', 'V', 'vorkuta', { vag, st: 100, nak: [mk('ropa', 50)] } as any);
    return D.planCesty(G, 'moskva', a, undefined, true);
  };
  const A = plan(['spaci']),
    B = plan(['spaci', 'jerabovy']);
  over(A.oprava && B.oprava, 'cesta bez rozbitého úseku nic nezkouší');
  if (A.oprava && B.oprava) {
    over(JSON.stringify(A.oprava.co) === JSON.stringify(B.oprava.co), 'jeřáb mění materiál');
    over(B.oprava.dni < A.oprava.dni * 0.72 && !A.oprava.jerab, `jeřáb: ${A.oprava.dni} → ${B.oprava.dni} dne`);
    over(
      Math.abs(B.oprava.jerab! - (A.oprava.dni - B.oprava.dni)) < 0.01,
      `jeřáb říká, že ušetří ${B.oprava.jerab}, ušetří ${A.oprava.dni - B.oprava.dni}`
    );
  }
}

// ═════════ 9. pluh a dovednost: karta v garáži = plán cesty ═════════
{
  let snehu = 0;
  for (const um1 of [false, true])
    for (const up of [[], ['pluh']] as string[][])
      for (const t of AUTA.filter(q => q.kudy === 'silnice' && !['kolo', 'sane', 'sobi'].includes(q.id))) {
        const { G } = nova('vorkuta', 21);
        if (um1) S.umi = ['rizSnih'];
        const V = D.veSnehu(t.id, up);
        if (um1 || up.length) over(V.bahno === 1 && V.snih >= 1, `${t.id}: sníh ${V.snih}, bahno ${V.bahno}`);
        else over(V.snih === t.snih && V.bahno >= 0.35, `${t.id}: ${V.snih}`);
        for (const den of [10, 60, 90, 130]) {
          S.t = 1440 * den + 600;
          const c = D.planCesty(G, 'syktyvkar', auto(t.id, 'x' + den, 'vorkuta', { up, st: 100 } as any)),
            k = c.rych.find(q => q[0] === 'sníh' || q[0] === 'bahno');
          over(!k || !um1, `${t.id}: s dovedností zdrží ${k}`);
          if (!k) continue;
          snehu++;
          const ma = Math.round((V[k[0] === 'sníh' ? 'snih' : 'bahno'] - 1) * 100),
            je = +k[1].replace('−', '-').replace(/[^\d-]/g, '');
          over(Math.abs(ma - je) <= 1, `${t.id}: karta ${ma} %, plán ${k}`);
        }
      }
  over(snehu > 5, `cest ve sněhu ${snehu}`);
}
over(SCH.rizSnih.t.includes('bahno') && SCH.mecLevne.t.includes('kostry'), 'texty dovedností');

// ═════════ 10. kostra: dodělání stojí tolik, kolik psala karta ═════════
for (const lev of [false, true])
  for (const d of DILA) {
    const { G } = nova('saratov', 8);
    if (lev) S.umi = ['mecLevne'];
    const karta = D.cenaVraku({ t: d.t, dil: d.dil, kde: S.city } as any),
      a = auto(d.t, 'k', S.city, { vrak: 1, dil: d.dil.map(q => [...q]), st: 5 } as any);
    over(JSON.stringify(D.cenaVraku(a)) === JSON.stringify(karta), `${d.cs}: karta ${karta}, doopravdy ${D.cenaVraku(a)}`);
    over(!lev || karta.every(([i, n]) => n === Math.max(1, Math.ceil(d.dil.find(q => q[0] === i)![1] * 0.5))), `${d.cs}: s dovedností ne za polovic`);
    void G;
  }
konec();

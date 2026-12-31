// Kolik hra ukáže, tolik se stane: každá další budova přidá svůj díl, bonusů může být i moc, příjezd je v hodinu, kterou slíbila mapa,
// na trajektu se nejezdí, hladový dostane jídlo a z výpravy se vypíše všechno, co přibylo.
//   node tools/test/spust.mjs tolik
import { auto, konec, umi, nova, osoba, over, pocet, presun, text } from './svet';
import * as M from '../../src/game/moc';
import * as V from '../../src/game/vynosy';
import * as D from '../../src/game/doprava';
import * as N from '../../src/game/naklad';
import * as T from '../../src/game/trasy';
import * as K from '../../src/game/kram';
import * as P from '../../src/game/pult';
import * as VY from '../../src/game/vyprava';
import * as DO from '../../src/game/domov';
import { cestuj } from '../../src/game/cestuj';
import { splnenoMoc } from '../../src/game/hlas-moc';
import { pravidloT } from '../../src/game/bonusy';
import { rozeber } from '../../src/game/noviny';
import { tempoLidi } from '../../src/game/obyvatele';
import { jizdniRad } from '../../src/game/koleje';
import { kCemu, vynos } from '../../src/ui/lidi';
import { jak, kdyBude } from '../../src/ui/mapa';
import { MYRULES } from '../../src/data/rules';
import { DOVN } from '../../src/data/postava';
import { ITEMS, OPIJE, SYROVE } from '../../src/data/items';
import { AUT } from '../../src/data/auta';
import { MESTO } from '../../src/data/cities';
import { rng } from '../../src/core/rng';
import { S, HLAD_MIN, clockS, dayN, hladK, kusy, mod } from '../../src/core/state';

const bez = () => {};
// ═════════ 1. každá elektrárna a kotelna se počítá, vchody téže budovy jednou ═════════
for (const druh of Object.keys(V.PROUD_DOMU))
  for (const n of [1, 2, 3])
    for (const vchodu of [1, 2])
      for (const lide of [false, true]) {
        const { G } = nova('ekibastuz', 4242),
          kw = V.PROUD_DOMU[druh],
          B = G.city.blds.filter((b: any) => b.id !== G.c.base.b).slice(0, n),
          kdo = `${druh} ${n}×, vchodů ${vchodu}, lidé ${lide}`;
        for (const b of B) {
          b.kind = druh;
          for (let v = 0; v < vchodu; v++) G.c.houses[`${b.id}/${v}`] = { klid: 90, mine: true };
        }
        if (lide) G.c.houses[`${B[0].id}/0`].lide = 1;
        M.zmer(G);
        const chci = kw * (n + (lide ? 1 : 0));
        over(G.c.kwp === chci, `${kdo}: město má ${G.c.kwp} kW místo ${chci}`);
        // ani po druhém měření, ani po odjezdu se to nezmění a dvoru se nic nepřipíše
        M.zmer(G);
        over(G.c.kwp === chci && V.kwBudov(G.c) === chci, `${kdo}: podruhé ${G.c.kwp}`);
        presun(G, 'vorkuta');
        over(S.cities.ekibastuz.kwp === chci, `${kdo}: z dálky ${S.cities.ekibastuz.kwp}`);
        // o jednu přijde: ubude přesně její díl
        presun(G, 'ekibastuz');
        for (const b of B) G.city.blds[b.id].kind = druh as any;
        for (let v = 0; v < vchodu; v++) delete S.cities.ekibastuz.houses[`${B[n - 1].id}/${v}`];
        M.zmer(G);
        const po = chci - kw * (lide && n === 1 ? 2 : 1);
        over(G.c.kwp === po, `${kdo}: bez jedné ${G.c.kwp} kW místo ${po}`);
      }
{
  // slib lidem v elektrárně zdvojí i proud, a ne až po novém zabrání
  const { G } = nova('obninsk', 4242),
    b = G.city.blds.find((b: any) => b.id !== G.c.base.b);
  b.kind = 'elektrarna';
  G.c.houses[b.id + '/0'] = { klid: 90, mine: true };
  M.zmer(G);
  const pred = G.c.kwp;
  S.ukoly = [{ k: 'h_dum', hl: 'x', mesto: 'obninsk', key: b.id + '/0/1/2', cs: '' }] as any;
  splnenoMoc(G, 'dum', b.id + '/0');
  M.zmer(G);
  over(pred > 0 && G.c.kwp === pred * 2, `elektrárna se zachráněnými ${pred} → ${G.c.kwp}`);
}
// ═════════ 2. hlad jde stlačit jen kam to jde, a karta pravidla to řekne ═════════
for (let n = 0; n <= 12; n++) {
  const { G } = nova('vorkuta', 171995);
  for (const [i, b] of G.city.blds
    .filter((b: any) => b.id !== G.c.base.b)
    .slice(0, n)
    .entries()) {
    const h: any = (G.c.houses[b.id + '/0'] = { klid: 90, mine: true, my: 'delit' });
    over(hladK() >= HLAD_MIN && hladK() <= 1, `${i + 1} vchodů: hlad ${hladK()}`);
    delete h.my;
    const r = MYRULES.find(r => r.id === 'delit')!,
      t = pravidloT(h, r)[0],
      a = hladK();
    over(h.my === undefined, 'karta pravidla po sobě neuklidila');
    h.my = 'delit';
    const c = Math.round(100 * (hladK() - 1)),
      cisla = t.match(/−?\d+/g)!.map(x => +x.replace('−', '-'));
    over(cisla.at(-1) === c, `${i + 1}. vchod: karta „${t}“, opravdu ${c} %`);
    over(a === hladK() ? /víc to nejde|skoro stejně/.test(t) : /→/.test(t), `${i + 1}. vchod: „${t}“, z ${a} na ${hladK()}`);
  }
  if (n >= 7) over(mod('eat') <= -100 && hladK() === HLAD_MIN, `${n} vchodů: ${mod('eat')} dá ${hladK()}`);
}
// ═════════ 3. mapa slíbí den a hodinu a přesně tehdy se dorazí ═════════
let jizd = 0,
  nalozeno = 0;
for (const t of ['uaz', 'ziguli', 'gaz66', 'ural'].filter(t => AUT[t]))
  for (const [od, kam] of [
    ['vorkuta', 'inta'],
    ['kyjev', 'cerkasy'],
    ['moskva', 'rjazan'],
    ['baku', 'krasnovodsk']
  ].filter(q => q.every(m => MESTO[m])))
    for (const hodin of [0.2, 8, 23.6]) {
      const { G } = nova(od, 4242);
      S.t = 1440 * 17 + hodin * 60;
      const a = auto(t, 'a', od, { nak: [kusy(AUT[t].pali![0], 12), kusy('tusonka', 12)] });
      S.auta = [a];
      const c = D.planCesty(G, kam, a),
        trva = D.minutCesty(c) / 1440,
        slib = kdyBude(trva, true),
        t0 = S.t,
        r = c.ne ? c.ne : cestuj(G, c);
      if (r !== 'ok') continue;
      jizd++;
      const dny = dayN(t0 + trva * 1440) - dayN(t0),
        den = ['dnes', 'zítra', 'pozítří'][dny] || `${dayN(t0 + trva * 1440)}. den`;
      over(S.t === t0 + D.minutCesty(c), `${t} ${od}–${kam}: jelo se ${S.t - t0} min, v plánu ${D.minutCesty(c)}`);
      over(slib === `${den} ${clockS(S.t)}`, `${t} ${od}–${kam}: slíbeno „${slib}“, dorazil ${dayN()}. den ${clockS()}`);
    }
over(jizd > 12, `dojelo jen ${jizd} jízd`);
for (const [m, s] of [
  [1, '1 min'],
  [6, '6 min'],
  [59, '59 min'],
  [60, '1 h'],
  [720, '12 h'],
  [1440 * 1.4, '34 h'],
  [1440 * 3, '3 dny']
] as [number, string][])
  over(jak(m / 1440) === s, `${m} min je „${jak(m / 1440)}“ místo „${s}“`);
for (let i = 0; i < 40; i++) {
  nova('vorkuta', 171995);
  S.t += i * 37;
  for (const q of jizdniRad('vorkuta'))
    over(
      !q.za || Math.abs(parseInt(jak(q.za / 1440)) * (jak(q.za / 1440).includes('min') ? 1 : 60) - q.za) <= 30,
      `vlak za ${q.za} min: „${jak(q.za / 1440)}“`
    );
}
// ═════════ 4. náklad počítá mráz stejně jako cesta ═════════
for (const den of [3, 17])
  for (const rod of ['jakut', 'sever'])
    for (const t of ['uaz', 'ural', 'gaz66'].filter(t => AUT[t])) {
      const { G } = nova('jakutsk', 4242);
      S.t = 1440 * den + 480;
      S.rod = rod as any;
      const p = AUT[t].pali![0],
        a = auto(t, 'a', 'jakutsk');
      S.auta = [a];
      S.store = [kusy(p, 900), kusy('tusonka', 90)];
      N.dopln(a, 'pal');
      const km = N.vydrzi(a, 'pal'),
        ma = pocet(a.nak, p) + (a.nad || 0);
      nalozeno += +(ma > 0);
      over(km >= 499, `${t} ${rod} den ${den}: + 500 km dá jen ${Math.round(km)} km`);
      const spali = D.palivoNa(a, 'jakutsk', 'jakutsk', 500)!.n;
      over(ma >= spali - 0.11, `${t} ${rod} den ${den}: naloženo ${ma}, na 500 km padne ${spali}`);
    }
{
  // v jakutské zimě spálí motor o polovinu víc, rodák z Jakutska ne; kotel na uhlí taky ne
  const naSto = (den: number, rod: string, t = 'uaz') => {
    nova('jakutsk', 4242);
    S.t = 1440 * den + 480;
    S.rod = rod as any;
    return D.naKm(auto(t, 'a', 'jakutsk'));
  };
  const zima = [...Array(28).keys()].find(d => naSto(d, 'sever') > naSto(d, 'jakut'))!,
    leto = (zima + 14) % 28;
  over(Math.abs(naSto(zima, 'sever') / naSto(leto, 'sever') - 1.5) < 1e-9, `zima ${naSto(zima, 'sever')}, léto ${naSto(leto, 'sever')}`);
  over(naSto(zima, 'jakut') === naSto(leto, 'jakut'), 'rodákovi motor v mrazu žere víc');
}
over(nalozeno > 7, `naložilo se jen ${nalozeno}×`);
// ═════════ 5. přes moře motor stojí: řidič platí palivo a auto jen za to, co opravdu ujede ═════════
{
  const { G } = nova('baku', 4242);
  presun(G, 'krasnovodsk');
  presun(G, 'baku');
  const a = auto('uaz', 'a', 'baku'),
    j = T.jizda(G, a, 'baku', 'krasnovodsk'),
    c = D.planCesty(G, 'krasnovodsk', a, 'baku', false, true),
    sous = (c.km - (c.voda || 0)) / c.km;
  over(!!c.voda && Math.abs(j.sous - sous) < 1e-9 && j.sous < 0.5, `Baku–Krasnovodsk: po souši ${j.sous}, plán ${sous}`);
  const k = T.jizda(G, a, 'moskva', 'rjazan');
  over(k.sous === 1, `Moskva–Rjazaň: po souši ${k.sous}`);
}
// ═════════ 6. krám: hladový dostane jídlo, dítě nic, po čem se motá hlava ═════════
const kram = (Z: any[]) =>
  (S.kram = {
    ...{ m: S.city, p: [5, 5, 0], l: 1, jm: 'ЗАРЯ', b: 0, Z, c: {}, d: {}, t: S.t, pov: 50, D: [], dn: [0, 0, 0, 0], den: dayN() },
    ...{ ch: {}, pr: {}, ob: [], dl: [] }
  } as any);
const ctx = (G: any, d = 'babka'): any => ({ G, k: S.kram, p: { d, cat: 'jidlo', pen: 60, och: 1.2 }, n: P.clovek(d as any), id: 'h1' }),
  JIDLO = Object.keys(ITEMS).filter(i => ITEMS[i].cat === 'jidlo' && i !== 'esus');
for (const typ of ['chudak', 'hudba'])
  for (const i of JIDLO)
    for (const j of [undefined, 'voda', 'sul', 'chleb']) {
      const { G } = nova('vorkuta', 171995);
      const L = [...new Set([i, j].filter(Boolean) as string[])];
      kram(L.map(x => kusy(x, 3)));
      const c = ctx(G),
        naji = L.filter(x => ITEMS[x].food && !OPIJE.has(x) && !SYROVE.has(x)),
        jde = !!P.PRIBEHY[typ].kdy!(c);
      over(jde === naji.length > 0, `${typ}, na regálu ${L}: ${jde ? 'přišel' : 'nepřišel'}`);
      if (jde) over(naji.includes(P.PRIBEHY[typ].f(c)!.s!.i), `${typ}, na regálu ${L}: dostal by ${P.PRIBEHY[typ].f(c)!.s!.i}`);
    }
for (const i of JIDLO.filter(i => ITEMS[i].val < 40)) {
  const { G } = nova('vorkuta', 171995);
  kram([kusy(i, 3)]);
  const smi = ITEMS[i].val < 30 && !OPIJE.has(i),
    c = ctx(G);
  over(!!P.PRIBEHY.dite.kdy!(c) === smi, `dítě a ${i}: ${P.PRIBEHY.dite.kdy!(c)}`);
  const v = K.vyber(S.kram!, { d: 'dite', cat: 'jidlo', pen: 500, och: 9 } as any, rng(3));
  over((typeof v !== 'string') === smi, `dítěti se u pultu prodá ${i}: ${text(v)}`);
}
// velký odběr: tlačítko řekne, kolik odnese, a věta sedí ke zboží
for (const i of ['srot', 'chleb', 'cigarety', 'prkna', 'tusonka'])
  for (const n of [6, 40, 90])
    for (let k = 0; k < 6; k++) {
      const { G } = nova('vorkuta', 171995);
      kram([kusy(i, n)]);
      const h = P.PRIBEHY.velke.f(ctx(G))!,
        b = Math.min(n, 40);
      over(h.volby[0].cs === (b === n ? 'Prodat všechno' : `Prodat ${b} ks`), `${n}× ${i}: „${h.volby[0].cs}“`);
      over(!/Vaříme|svatbu/.test(h.rec) || ITEMS[i].cat === 'jidlo', `${i}: „${h.rec}“`);
      over(!/Opravujeme/.test(h.rec) || ITEMS[i].cat === 'material', `${i}: „${h.rec}“`);
      over(!/všechno/.test(h.rec) || b === n, `${n}× ${i}: „${h.rec}“`);
    }
// slib u pultu má lhůtu a cenu na tlačítku a ta samá platí v objednávce
for (let k = 0; k < 30; k++) {
  const { G } = nova('vorkuta', 171995 + k);
  kram([]);
  const c = ctx(G);
  c.p.cat = ['jidlo', 'leky', 'nastroj', 'material'][k % 4];
  const h = P.PRIBEHY.nemas.f(c);
  if (!h) continue;
  const v = h.volby[0],
    m = v.v!.match(/^(.+) · do (\d) dnů$/);
  v.f();
  const o = S.kram!.ob[0];
  over(!!m && o.do === dayN() + +m[2] && v.t!.includes(`o ${K.NESPLNENO}`), `slib „${v.v}“, objednávka ${text(o)}`);
}
// doplňování: co okno slíbí, to ráno přibude
for (const [jm, uprav, ne] of [
  ['volno', bez, ''],
  ['prázdný sklad', () => (S.store = []), 've skladu není z čeho'],
  ['zamčené', () => (S.zamky = ['chleb']), 've skladu je zamčené'],
  [
    'plno',
    () => (S.kram!.Z = [...'abcdefghijklmnopqrstuvwxyz'].map((_, i) => kusy(Object.keys(ITEMS).filter(x => !ITEMS[x].slot && x !== 'chleb')[i], 1))),
    'na regálu není místo'
  ],
  ['málo', () => (S.store = [kusy('chleb', 3)]), '']
] as [string, () => void, string][]) {
  nova('vorkuta', 171995);
  kram([]);
  S.kram!.d = { chleb: 9 };
  S.store = [kusy('chleb', 40)];
  uprav();
  const q = K.doplniSe(S.kram!, 'chleb'),
    pred = pocet(S.kram!.Z, 'chleb');
  K.denKram([]);
  over(
    q.ne === ne && pocet(S.kram!.Z, 'chleb') - pred === q.n && q.n > 0 === !ne,
    `${jm}: slíbeno ${text(q)}, přibylo ${pocet(S.kram!.Z, 'chleb') - pred}`
  );
}
// ═════════ 7. dovednosti: co bublina řekne, to má kde platit ═════════
for (const d of DOVN) {
  const t = kCemu(d),
    V0 = Object.values(VY.VYPRAVY).filter(v => v.dov === d);
  over(t.length > 8 && !/undefined|výpravy\./.test(t), `${d}: „${t}“`);
  over(/Výprava:/.test(t) === V0.length > 0 && V0.every(v => t.includes(v.cs.toLowerCase())), `${d}: „${t}“`);
}
// ═════════ 8. výprava vypíše všechno, co přinesla ═════════
for (let k = 0; k < 24; k++) {
  const { G } = nova('vorkuta', 171995 + k),
    L = [0, 1, 2].map(i => osoba(G, 10 + i));
  for (const q of L) q.dov = { tez: 90, str: 90, tic: 90, obc: 90 };
  G.c.crew = L;
  umi('velVyprava');
  S.store = [kusy('tusonka', 30)];
  const r = VY.vysli(G, k % 2 ? 'sber' : 'lov', L);
  if (!S.vypravy?.length) {
    over(false, 'výprava nevyšla: ' + r);
    break;
  }
  const pred = Object.fromEntries(Object.keys(ITEMS).map(i => [i, pocet(S.store, i)]));
  S.t += 1440;
  const Z: string[] = [];
  VY.denVyprav(G, Z);
  const hlas = Object.fromEntries(rozeber(Z.find(z => z.includes('vrátil'))!).L),
    pribylo = Object.fromEntries(
      Object.keys(ITEMS)
        .map(i => [i, pocet(S.store, i) - pred[i]] as [string, number])
        .filter(q => q[1])
    ),
    sr = (o: any) => text(Object.entries(o).sort());
  over(sr(hlas) === sr(pribylo), `výprava hlásí ${sr(hlas)}, přibylo ${sr(pribylo)}`);
}
// ═════════ 9. generátor zrychlí práci party přesně o tolik, kolik má napsáno ═════════
for (const [g, x] of [
  [0, 1],
  [1, 1.25],
  [2, 1.5],
  [3, 2]
])
  for (const job of ['hleda', 'leci', 'opravuje', 'prodava', 'pestuje', 'vyrabi', 'vari', 'hlida']) {
    const { G } = nova('vorkuta', 171995),
      q = osoba(G, 10, { job, dov: { zam: 40, lec: 40, mec: 40, obc: 40, var: 40, str: 40 } });
    G.c.crew = [q];
    G.c.stations.generator = g;
    G.c.stations.truhlik = 3;
    G.c.benz = 4;
    const cekam = DO.platny(q) * (job === 'hlida' ? 1 : x);
    over(Math.abs(DO.seProudem(q) - cekam) < 1e-9, `generátor ${g}, ${job}: ${DO.seProudem(q)} místo ${cekam}`);
    if (job === 'vyrabi') over(Math.abs(tempoLidi(G.c) - 0.08 * cekam) < 0.9, 'tempo dvora');
    over(!/undefined|NaN/.test(vynos(G, q, job)), `${job}: „${vynos(G, q, job)}“`);
    // bez benzínu nepomáhá nic
    G.c.benz = 0;
    over(DO.seProudem(q) === DO.platny(q), `${job}: generátor stojí a pomáhá`);
  }
{
  // hledání: průměr za mnoho dní sedí s tím, co ukazuje okno lidí
  for (const g of [0, 3]) {
    const { G } = nova('vorkuta', 171995),
      q = osoba(G, 10, { job: 'hleda', dov: { zam: 40 }, mood: 0 });
    G.c.crew = [q];
    G.c.stations.generator = g;
    const slib = +vynos(G, q, 'hleda')
      .match(/[\d,]+/)![0]
      .replace(',', '.');
    let kusu = 0;
    const dni = 1500;
    for (let i = 0; i < dni; i++) {
      G.c.benz = 4;
      Object.assign(q, { mood: 0, zran: undefined, dov: { zam: 40 }, lvl: 1, xp: 0, job: 'hleda', ver: 90 });
      G.c.crew = [q];
      S.store = [kusy('tusonka', 9)];
      DO.denDoma(G, [], (_: string, n = 1) => void (kusu += n));
    }
    over(Math.abs(kusu / dni - slib) < slib * 0.12 + 0.1, `generátor ${g}: slíbeno ${slib} věcí denně, bylo ${(kusu / dni).toFixed(2)}`);
  }
}
konec();

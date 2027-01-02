// Co hráč někomu veze, to není jeho: neprodá se v krámě, nepadne na jinou zakázku, na stavbu, do dílny, na trať ani do kamen a neprosází se.
// A seznam na připnutý recept je stejný, ať hráč stojí kdekoliv, a vykládka udělá, co předem ukáže.
import { S, add, has, kPraci, kusy, mk, zaplat, type St } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { ITEMS } from '../../src/data/items';
import { RECEPTY } from '../../src/data/kraft';
import { ZBOZI } from '../../src/data/zbozi';
import { drzi } from '../../src/game/dvory';
import * as O from '../../src/game/obchod';
import * as K from '../../src/game/kram';
import * as KO from '../../src/game/koleje';
import * as D from '../../src/game/dilna';
import * as N from '../../src/game/naklad';
import { mojeVeci } from '../../src/game/karty';
import { chybiU } from '../../src/game/vanice';
import { spech } from '../../src/game/plizeni';
import { procNeBeh } from '../../src/game/adresa';
import { auto, konec, kolej, nova, over, pocet, presun } from './svet';

const zak = (i: string, n: number, x: any = {}) =>
  ({ id: 'a' + i, typ: 'odvoz', i, n, z: 'vorkuta', kam: 'inta', cena: 900, pok: 900, do: 99, den: 1, kdo: 'Z', ...x }) as any;
const svet = (doma = true) => {
  const { G } = nova('vorkuta', 4242) as any;
  G.isHome = () => doma && S.city === 'vorkuta';
  G.ui.vzal = () => {};
  return G;
};
/** Hromada: kolik vlastních a kolik cizích leží v batohu a doma. */
const poloz = (i: string, mojeB: number, mojeD: number, ciz: number, kde: 'batoh' | '@vorkuta') => {
  S.inv = mojeB + (kde === 'batoh' ? ciz : 0) ? [kusy(i, mojeB + (kde === 'batoh' ? ciz : 0))] : [];
  S.store = mojeD + (kde === 'batoh' ? 0 : ciz) ? [kusy(i, mojeD + (kde === 'batoh' ? 0 : ciz))] : [];
  S.zak = ciz ? [zak(i, ciz, { u: [[kde, ciz]] })] : [];
};
const ZB = ZBOZI.map(z => z.id).filter(i => ITEMS[i] && !ITEMS[i].slot);
over(ZB.length >= 7, 'zboží k převozu: ' + ZB);

// ——— 1. krám, stavba, dílna, trať, hra o peníze ———
for (const i of ZB) {
  const G = svet();
  (G as any).xp = () => {};
  for (const [b, d] of [
    [0, 0],
    [3, 0],
    [0, 4],
    [2, 5]
  ])
    // prettier-ignore
    for (const ciz of [0, 1, 10])
      for (const kde of ['batoh', '@vorkuta'] as const) {
        if (!ciz && kde === 'batoh') continue;
        const moje = b + d,
          co = `${i}: svých ${b}+${d}, cizích ${ciz} (${kde})`;
        poloz(i, b, d, ciz, kde);
        over(Math.abs(drzi(S.inv, i) + drzi(S.store, i) - ciz) < 1e-6, `${co}: hlídá se ${drzi(S.inv, i) + drzi(S.store, i)}`);
        over(G.count(i) === moje, `${co}: na stavbu počítá ${G.count(i)}`);
        over(D.kolik(G, i) === moje, `${co}: do dílny počítá ${D.kolik(G, i)}`);
        over(KO.naTrat(i) === moje, `${co}: na trať počítá ${KO.naTrat(i)}`);
        // zaplatit jde přesně všechno vlastní a ani kus navíc
        over(!G.can([[i, moje + 1]]) && !zaplat([S.inv, S.store], [[i, moje + 1]]), `${co}: zaplatí i cizím`);
        over(pocet(S.inv, i) + pocet(S.store, i) === moje + ciz, `${co}: nepovedená platba něco vzala`);
        if (moje) {
          over(G.can([[i, moje]]) && (G.pay([[i, moje]]), true), `${co}: vlastním nezaplatí`);
          over(
            pocet(S.inv, i) === (kde === 'batoh' ? ciz : 0) && pocet(S.store, i) === (kde === 'batoh' ? 0 : ciz),
            `${co}: po zaplacení zbylo ${pocet(S.inv, i)}+${pocet(S.store, i)}`
          );
        }
        // krám
        poloz(i, b, d, ciz, kde);
        S.kram = { m: 'vorkuta', p: [0, 0, 0], l: 3, jm: 'K', b: 0, Z: [], c: {}, d: {}, t: 0 } as any;
        for (const L of [S.inv, S.store]) for (const s of [...L]) K.vystav(L, s, 999);
        const reg = pocet(S.kram!.Z, i);
        over(reg <= moje && (reg === moje || reg >= 1), `${co}: na regálu ${reg}`);
        over(pocet(S.inv, i) + pocet(S.store, i) + reg === moje + ciz && pocet(S.inv, i) + pocet(S.store, i) >= ciz, `${co}: z cizího zbylo ${pocet(S.inv, i) + pocet(S.store, i)}`);
        for (const n of [1, 4, 8, 12]) {
          poloz(i, b, d, ciz, kde);
          S.kram!.Z = [];
          const o: any = { i, n, c: 10, do: 99, kdo: 'Z', por: '' },
            jde = K.maNaObj(o),
            bylo = pocet(S.inv, i) + pocet(S.store, i);
          over(!jde || n <= moje, `${co}: objednávka na ${n} jde i z cizího`);
          if (!jde && n <= moje + ciz && n > moje) over(K.proObj(o) === 'zbylo jen svěřené', `${co}: objednávka na ${n} říká „${K.proObj(o)}“`);
          if (!jde) over(!K.predejObj(G, o) && pocet(S.inv, i) + pocet(S.store, i) === bylo, `${co}: odmítnutá objednávka vzala zboží`);
        }
        S.kram = undefined as any;
        // jiná zakázka na totéž: z cizího se nedá, svoje zakázka svůj náklad dostane
        poloz(i, b, d, ciz, kde);
        const jina = zak(i, 4, { id: 'jina', typ: 'dovoz', kam: 'vorkuta' });
        S.zak.push(jina);
        over(O.naZak(i, jina) <= moje, `${co}: na cizí zakázku nabízí ${O.naZak(i, jina)}`);
        if (moje < 4) {
          const bylo = pocet(S.inv, i) + pocet(S.store, i);
          over(!O.predejZak(G, jina) && pocet(S.inv, i) + pocet(S.store, i) === bylo, `${co}: předal cizí`);
          if (moje + ciz >= 4) over(/vezeš někomu jinému/.test(O.procChybi(i, 4, jina)), `${co}: neřekne proč, „${O.procChybi(i, 4, jina)}“`);
        }
        if (ciz) {
          S.zak[0].kam = 'vorkuta';
          over(O.naZak(i, S.zak[0]) >= ciz, `${co}: vlastní převoz nejde odevzdat, ${O.naZak(i, S.zak[0])}`);
        }
        // sázky
        poloz(i, b, 0, ciz, 'batoh');
        const v = mojeVeci(mk('sekera')).find(s => s.i === i);
        over((v?.n || 0) <= b, `${co}: vsadí ${v?.n}`);
      }
}
// uhlí a dřevo sousedům
for (const i of ['uhli', 'drevo'])
  for (const moje of [0, 50]) {
    svet();
    poloz(i, 0, moje, 200, '@vorkuta');
    over(kPraci(S.store, i) === moje, `${i}: na práci ${kPraci(S.store, i)}`);
    for (const k of ['topivo', 'vareni', 'deky'] as any[]) {
      let L: any[] = [];
      try {
        L = chybiU(k);
      } catch {}
      for (const [q, n] of L) if (q === i) over(n > moje, `pomoc ${k}: ${q} nechybí, a přece hlásí`);
    }
  }
// i na hlavní trať ve vlaku: svěřené z vagonů se do kolejí nezabuduje
for (const ciz of [0, 30]) {
  const { G, a } = kolej('vorkuta', ['sluzba']) as any;
  a.nak = [kusy('ocel', 10 + ciz)];
  S.store = [];
  S.inv = [];
  S.zak = ciz ? [zak('ocel', ciz, { u: [[a.id, ciz]] })] : [];
  void G;
  over(KO.naTrat('ocel') === 10, `vlak, cizích ${ciz}: na trať jde ${KO.naTrat('ocel')} oceli`);
}

// ——— 2. připnutý recept: stejný seznam doma, na ulici i ve druhém bytě ———
let pin = 0;
for (const r of RECEPTY) {
  if (r.need.length < 2 || r.need.some(([i]) => ITEMS[i].slot)) continue;
  const G = svet();
  let uvnitr = false;
  G.isHome = () => uvnitr;
  S.umi = Object.keys(S.umi || {}).length ? S.umi : [];
  G.c.stations = { ponk: 3, sici: 3, lekar: 3, zbrojnice: 3, kamna: 3 };
  const [prvni, ...ost] = r.need;
  S.store = [kusy(prvni[0], prvni[1])];
  S.pin = r.id;
  S.pinM = 'vorkuta';
  const Inta = () => {
    presun(G, 'inta');
    G.c.own = [[G.c.base?.b || 0, 0, 0, 0].join('/')];
    S.store = ost.map(([i, n]) => kusy(i, n));
  };
  const cti = (kde: string) => [kde, JSON.stringify(D.stavHledaneho(G, r).C), D.shanim(G, prvni[0])] as const;
  uvnitr = true;
  const A = [cti('doma')];
  uvnitr = false;
  A.push(cti('na ulici'));
  Inta();
  A.push(cti('venku v Intě'));
  uvnitr = true;
  // co jde vyrobit na místě, to se nenosí: jen tam se seznam smí lišit
  if (D.jdeHned(G, r)) continue;
  A.push(cti('v bytě v Intě'));
  pin++;
  for (const [kde, C, n] of A) over(C === A[0][1] && n === A[0][2], `${r.id} ${kde}: chybí ${C} (${n}), doma ${A[0][1]} (${A[0][2]})`);
  over(D.pinMesto(G) === 'Vorkuta', `${r.id}: cíl je „${D.pinMesto(G)}“`);
  for (const [i, n] of D.stavHledaneho(G, r).C)
    over(D.vzitS(G, i, n) === Math.min(n, has(S.store, i)), `${r.id}: ze zdejšího skladu ${i} nabízí ${D.vzitS(G, i, n)} z ${has(S.store, i)}`);
}
over(pin > 60, `receptů na dálku jen ${pin}`);

// ——— 3. kamna doma na dálku ———
for (const r of RECEPTY.filter(r => D.NA_OHNI.has(r.id)))
  for (const [topi, uhli, batoh, jde] of [
    [240, 0, 0, true],
    [0, 3, 0, true],
    [0, 0, 2, true],
    [0, 0, 0, false]
  ] as [number, number, number, boolean][])
    // prettier-ignore
    for (const ohenVenku of [false, true]) {
      const G = svet();
      G.isHome = () => false;
      G.fireNear = () => ohenVenku;
      G.c.stations = { ponk: 3, sici: 3, lekar: 3, zbrojnice: 3, kamna: 3 };
      G.c.topi = topi ? S.t + topi : 0;
      S.store = [...r.need.map(([i, n]) => kusy(i, n * 2)).filter(s => s.i !== 'uhli' && s.i !== 'drevo'), ...(uhli ? [kusy('uhli', uhli)] : [])];
      S.inv = batoh ? [kusy('uhli', batoh)] : [];
      if (r.need.some(([i]) => i === 'uhli' || i === 'drevo')) continue;
      S.pin = r.id;
      S.pinM = 'vorkuta';
      const { C, ne } = D.stavHledaneho(G, r),
        tady = D.jdeHned(G, r);
      // k vychladlým kamnům bez topiva chybí dřevo, stejně jako chybí mouka: shání se a svítí v kořisti
      if (!tady) over(jde ? !C.length : C.length === 1 && C[0][0] === 'drevo' && C[0][1] > 0, `${r.id}: chybí ${JSON.stringify(C)}`);
      if (!tady) over(ne === (jde ? 'vyrobíš to doma' : ''), `${r.id}, žár ${topi}, uhlí ${uhli}+${batoh}, sud venku ${ohenVenku}: „${ne}“`);
    }

// ——— 4. vykládka udělá, co předem ukáže ———
const r = rng(61);
svet();
for (let k = 0; k < 400; k++) {
  const t = r.pick(['uaz', 'zil', 'sane', 'drezina']),
    a = auto(t, 'v1', 'vorkuta');
  S.auta = [a];
  const V = ['ropa', 'kanystr', 'maso', 'tusonka', 'hrebiky', 'ocel', 'uhli'].filter(() => r() < 0.7);
  a.nak = V.map(i => kusy(i, r.int(1, 12)));
  for (const i of V) if (r() < 0.45) N.nastavMit(a, i, r.int(1, 8));
  const P = N.planVylozeni(a),
    km = N.kmPoVylozeni(a),
    bylo = Object.fromEntries(V.map(i => [i, pocet(a.nak, i)]));
  S.store = [];
  const n = N.vyloz(a);
  over(n === P.reduce((q, p) => q + p.jde, 0), `${t}: vyložilo ${n}, slíbeno ${JSON.stringify(P)}`);
  for (const i of V) {
    const p = P.find(q => q.i === i);
    over(pocet(S.store, i) === (p?.jde || 0), `${t} ${i}: do skladu ${pocet(S.store, i)}, slíbeno ${p?.jde || 0}`);
    over(pocet(a.nak, i) === (p ? p.zustane : bylo[i]), `${t} ${i}: zůstalo ${pocet(a.nak, i)}, slíbeno ${p?.zustane}`);
  }
  if (km != null) over(Math.abs(km - N.vydrzi(a, 'pal')) < 1, `${t}: dojede ${N.vydrzi(a, 'pal')}, slíbeno ${km}`);
}

// ——— 5. běh z plánu města ———
{
  const G = svet(false);
  S.nrg = 80;
  S.inv = [];
  over(procNeBeh() === '', `nalehko a v síle: „${procNeBeh()}“`);
  S.nrg = 2;
  over(/síly/.test(procNeBeh()), `bez sil: „${procNeBeh()}“`);
  S.nrg = 80;
  S.inv = [kusy('ocel', 400)] as St[];
  over(/Neseš/.test(procNeBeh()), `s nákladem: „${procNeBeh()}“`);
  G.plizi = false;
  over(spech(G), 'kdo se neplíží, tomu jde běžet');
  add(S.inv, kusy('ocel', 1));
}
konec();

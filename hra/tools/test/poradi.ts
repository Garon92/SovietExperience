// Co se vezme napřed a co až nakonec: doplnění vozu nesahá na stálé zásoby, dokud nemusí, krám slibuje jen to, co se ráno vejde,
// vrací se, co zákazník opravdu zaplatil, a před cestou se počítá se stejnýma botama i palivem jako na cestě.
import '../../src/game/mesto';
import { S, City, add, dayN, has, horko, kusy, mk, temp } from '../../src/core/state';
import type { St } from '../../src/core/state';
import { AUT } from '../../src/data/auta';
import { ITEMS } from '../../src/data/items';
import * as O from '../../src/game/obchod';
import * as N from '../../src/game/naklad';
import * as D from '../../src/game/doprava';
import * as K from '../../src/game/kram';
import * as Tov from '../../src/game/tovarna';
import { HLAVEN_VEZE, zVeze } from '../../src/game/hlidky';
import { spotreba } from '../../src/game/obrana';
import { coObleci } from '../../src/ui/porovnej';
import { klicTrati } from '../../src/game/koleje';
import { auto, kolej, konec, nova, over, pocet } from './svet';

// ——— 1. doplnění: napřed přebytek, na stálé zásoby až když to jinak nejde, a hráč to ví předem ———
for (const [t, z, v] of [
  ['uaz', 'jidlo', 'tusonka'],
  ['zil', 'jidlo', 'tusonka'],
  ['kolo', 'jidlo', 'tusonka'],
  ['uaz', 'pal', 'kanystr'],
  ['zil', 'pal', 'ropa']
] as const)
  for (const doma of [0, 4, 30])
    for (const vedle of [0, 6, 40])
      for (const necha of [0, 5, 40]) {
        nova('vorkuta', 777);
        const a = auto(t, 'a', 'vorkuta'),
          b = auto('zil', 'b', 'vorkuta', { nak: vedle ? [kusy(v, vedle)] : [] });
        S.auta = [a, b];
        S.parta = [];
        S.store = doma ? [kusy(v, doma)] : [];
        b.mit = necha ? { [v]: necha } : undefined;
        const volneB = Math.max(0, O.nadNechane(b.nak, v)),
          slib = N.zeStalych(a, z),
          ze = slib.reduce((n, q) => n + q[2], 0),
          predB = pocet(b.nak, v),
          predD = pocet(S.store, v),
          dal = N.dopln(a, z),
          zB = predB - pocet(b.nak, v),
          jm = `${t}, ${v}: doma ${doma}, ve voze ${vedle}, z toho stále ${necha}`;
        over(zB + (predD - pocet(S.store, v)) === dal, `${jm}: kusy se ztratily`);
        over(Math.max(0, zB - volneB) === ze, `${jm}: ze stálé zásoby řečeno ${ze}, vzato ${Math.max(0, zB - volneB)}`);
        over(!ze || pocet(S.store, v) === 0, `${jm}: bere stálou zásobu, i když doma ještě leží ${pocet(S.store, v)}`);
      }

// ——— 2. krám: ráno přibude přesně to, co okno večer slíbilo ———
const kram = (Z: St[], d: Record<string, number>) =>
  (S.kram = {
    ...{ m: S.city, p: [5, 5, 0], l: 1, jm: 'ЗАРЯ', b: 0, Z, c: {}, d, t: S.t, pov: 50, D: [], dn: [0, 0, 0, 0], den: dayN() },
    ...{ ch: {}, pr: {}, ob: [], dl: [] }
  } as any) as K.Kram;
const ZBOZI = Object.keys(ITEMS).filter(i => !ITEMS[i].slot && ITEMS[i].val > 0 && K.jdeProdat(kusy(i, 1)));
for (const volno of [0, 1, 2, 3, 9])
  for (const druhu of [1, 2, 3, 5])
    for (const stav of [0, 1]) {
      nova('vorkuta', 171995);
      const k = kram([], Object.fromEntries(ZBOZI.slice(0, druhu).map(i => [i, 6]))),
        max = K.mistaK(k);
      k.Z = ZBOZI.slice(20, 20 + Math.max(0, max - volno)).map(i => kusy(i, 1));
      // jeden druh už na regálu kousek má: místo navíc nebere
      if (stav && k.Z.length) k.Z[0] = kusy(ZBOZI[0], 2);
      S.store = ZBOZI.slice(0, druhu).map(i => kusy(i, 50));
      const R = K.ranoDoplni(k),
        pred = Object.fromEntries(Object.keys(k.d).map(i => [i, pocet(k.Z, i)]));
      K.denKram([]);
      for (const i in k.d)
        over(
          pocet(k.Z, i) - pred[i] === R[i].n,
          `krám, volno ${volno}, druhů ${druhu}: ${i} slíbeno ${R[i].n} (${R[i].ne}), přibylo ${pocet(k.Z, i) - pred[i]}`
        );
      over(
        Object.values(R).every(q => q.n > 0 || q.ne),
        'krám neříká, proč nepřibude nic'
      );
    }
// vratka je to, co zákazník zaplatil
{
  nova('vorkuta', 171995);
  const i = Object.keys(ITEMS).find(x => ITEMS[x].cat === 'nastroj' && ITEMS[x].val > 5)!,
    k = kram([], {}),
    ceny = [7.2, 30, 11];
  for (const c of ceny) {
    const s = mk(i, 1);
    k.Z = [s];
    over(K.prodano(k, s, 1, c), 'neprodalo se');
  }
  for (const c of ceny) {
    over(Math.abs(K.vratka(k, i) - c) < 1e-6, `vratka ${K.vratka(k, i)}, zaplaceno ${c}`);
    K.reklamovano(k, i);
  }
  over(!Object.keys(K.kReklamaci(k)).length, 'po třech reklamacích je ještě co vracet');
}

// ——— 3. kolik je naloženo a kolik se ještě vejde, si neodporuje ———
for (const t of Object.keys(AUT).filter(t => O.kapacita(auto(t)) > 0))
  for (let n = 0; n < 12; n++) {
    nova('vorkuta', 777);
    const a = auto(t, 'a', 'vorkuta');
    S.auta = [a];
    const plno = Math.floor(O.kapacita(a) / O.objem('ryba') + 1e-6);
    a.nak = plno - n > 0 ? [kusy('ryba', plno - n)] : [];
    const [je, max] = O.nalozeno(a).split(' / ');
    if (n && plno - n > 0 && O.kapacita(a) < 20)
      over(!max.startsWith(je + ' '), `${t}: ještě ${O.vejde('a', 'ryba')} ryb se vejde, ale píše ${je} z ${max}`);
  }

// ——— 4. před cestou: v ponožkách i v botách stejný plán, na loď se nebalí lyže ———
{
  const { G, a } = kolej('vorkuta') as any;
  a.nak = [kusy('uhli', 400)];
  S.inv = [kusy('chleb', 40)];
  O.zapisCeny();
  S.trate = [klicTrati('vorkuta', 'inta')];
  S.eq.nohy = mk('valenky', 1);
  const P = [true, false].map(b => {
    S.boots = b;
    const p = D.planCesty(G, 'inta', a, 'vorkuta', true);
    over(S.boots === b, 'plán cesty hráče přezul');
    return JSON.stringify(p);
  });
  over(P[0] === P[1], `bos vyjde cesta jinak: ${P}`);
  S.t = 20 * 1440 + 300;
  const Z = [true, false].map(b => ((S.boots = b), D.planCesty(G, 'inta', null, 'vorkuta', true)));
  over(Z[0].zima > 0, 'v lednu není cestou zima');
  over(JSON.stringify(Z[0]) === JSON.stringify(Z[1]), `pěšky v lednu: v botách zima ${Z[0].zima}, bos ${Z[1].zima}`);
}

// ——— 5. kolik paliva zbude: totéž, co se cestou doopravdy spálí ———
for (const [pal, vodka] of [
  [40, 0],
  [14, 30],
  [30, 11]
]) {
  const { G } = nova('vorkuta', 777) as any,
    a = auto('uaz', 'a', 'vorkuta', { nak: [kusy('kanystr', pal), ...(vodka ? [kusy('vodka', vodka)] : [])] });
  S.auta = [a];
  S.inv = [];
  if (!S.umi.includes('varPalenka')) S.umi.push('varPalenka');
  const spal = Math.min(pal + Math.floor(vodka / 5), 12 + pal / 4),
    z = D.zbudePaliva(a, { pal: ['kanystr', spal], kam: 'inta' } as any)!;
  D.spalPalivo('kanystr', spal, a);
  const zb = has(a.nak, 'kanystr') + (a.nad || 0) + has(a.nak, 'vodka') / 5;
  over(Math.abs(z.n - zb) < 0.21, `palivo ${pal}, vodka ${vodka}: slíbeno ${z.n}, zbylo ${zb}`);
}

// ——— 6. „Obléct lepší“ v horku nepřihřeje ———
{
  const S0 = (i: string) => mk(i, 1),
    ODEV = Object.keys(ITEMS).filter(i => ITEMS[i].slot && !ITEMS[i].dmg);
  for (const [m, t] of [
    ['samarkand', 185 * 1440 + 840],
    ['vorkuta', 20 * 1440 + 840]
  ] as [string, number][])
    for (let n = 0; n < 40; n++) {
      nova(m, 777);
      S.t = t;
      S.boots = true;
      S.eq = {};
      const L = ODEV.filter((_, k) => (k * 7 + n * 13) % 5 === 0).map(S0),
        pred = horko(),
        V = coObleci(S.eq, L),
        po = horko(Object.fromEntries(V.map(s => [ITEMS[s.i].slot, s])) as any);
      if (temp() > 18) over(po <= Math.max(0, pred) + 1e-6, `${m} ${temp()} °C: obleče se do vedra, ${pred.toFixed(1)} → ${po.toFixed(1)}`);
      over(V.length > 0, `${m}: z ${L.length} kusů si nevezme nic`);
    }
}

// ——— 7. hlídka na věži přes dům nestřílí, přes plot ano ———
{
  const dum = (x0: number, x1: number, pater: number) => (x: number) => (x >= x0 && x < x1 ? ({ floors: pater } as any) : undefined);
  over(
    zVeze(0.5, 0.5, 12.5, 0.5, () => undefined),
    'na volno nevystřelí'
  );
  for (const p of [1, 2, 5, 9]) over(!zVeze(0.5, 0.5, 20.5, 0.5, dum(9, 13, p)), `střílí skrz dům o ${p} patrech`);
  over(HLAVEN_VEZE > 4, 'věž je nízká');
}

// ——— 8. vodní dělo: cizí vodu nebere a o nechané zásobě řekne ———
for (const [voda, cizi, necha, n] of [
  [20, 0, 5, 4],
  [6, 0, 5, 4],
  [10, 10, 0, 4],
  [12, 8, 2, 9]
]) {
  nova('vorkuta', 777);
  const c = { m: {}, min: necha ? { voda: necha } : {}, yard: { m: [] }, pasti: [] } as any as City,
    sklad = [kusy('voda', voda)];
  S.store = sklad;
  S.zak = cizi ? ([{ id: 'v', typ: 'odvoz', i: 'voda', n: cizi, kam: 'inta', pok: 1 }] as any) : [];
  const d = { c, sklad, bezi: (k: string) => +(k === 'delo') } as any,
    moje = voda - cizi,
    r = spotreba(d, 'zlodeji' as any, n),
    vzato = voda - has(sklad, 'voda');
  over(has(sklad, 'voda') >= cizi, `dělo vystříkalo cizí vodu: zbylo ${has(sklad, 'voda')}, svěřeno ${cizi}`);
  over(vzato === Math.min(moje, n), `dělo vzalo ${vzato} z ${moje}`);
  over(r === Math.max(0, Math.min(moje, necha) - (moje - vzato)), `z nechané zásoby hlásí ${r}`);
}

// ——— 9. překladiště: filtr se přenese podle vzoru i do šablony a zpátky na „cokoli“ ———
{
  const { G } = nova('vorkuta', 777) as any;
  G.yard = { rec: () => undefined, recs: () => [], index: () => {}, sver: 0 };
  const A: any = { k: 'prekladiste', x: 3, z: 4, r: 0, jen: 'uhli' },
    B: any = { k: 'prekladiste', x: 9, z: 4, r: 0 };
  over(Tov.opis(G, A).jen === 'uhli', 'vzor filtr nezná');
  Tov.nastavPodle(G, B, Tov.opis(G, A));
  over(B.jen === 'uhli', 'filtr se nepřenesl');
  Tov.nastavPodle(G, B, Tov.opis(G, { ...A, jen: undefined }));
  over(!B.jen, 'zpátky na cokoli to nejde');
}
void add;
konec();

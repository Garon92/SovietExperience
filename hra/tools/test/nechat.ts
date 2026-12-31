// „Nechat si“: tolik kusů zůstane doma na stavění. Stroje, vozíky ani haly si je nevezmou, a když jich je míň, doplní se první.
import { auto, kolej, over, konec, nova } from './svet';
import { S, add, has, kusy } from '../../src/core/state';
import { STAVBY, VYZKUM } from '../../src/data/vyroba';
import { Yard, proStroje, setri, vKrabici } from '../../src/game/yard';
import { denDvoru, zapisTok, MIN_DEN } from '../../src/game/dvory';
import { stavStroje } from '../../src/ui/stroj';
import { naloz, nalozit, planCesty, zeZasoby } from '../../src/game/doprava';
import { zMist } from '../../src/game/koleje';

let zkusenychVrtu = 0;
const rec = (k: string, out: string) => STAVBY[k as 'pec']!.recs!.findIndex(r => r.out === out);
/** Prázdný dvůr a na něm: výdej se šrotem a uhlím přímo do pece, vedle ní sklad. */
function dvur(L: [string, number, number, any?][]) {
  const { G } = nova('vorkuta', 171995);
  S.vyz = VYZKUM.map(x => x.id);
  const Y: Yard = G.yard;
  Y.y.m.length = Y.y.b.length = 0;
  Y.index();
  const why = (x: number, z: number) => L.every(([k, a, b]) => !(Y as any).why(k, x + a, z + b, 0));
  for (let x = 2; x < G.city.w - 12; x++)
    for (let z = 2; z < G.city.h - 12; z++) {
      if (!why(x, z)) continue;
      const M = L.map(([k, a, b, o]) => Object.assign(Y.put(k as any, x + a, z + b, 0), o || {}));
      Y.index();
      return { G, Y, M };
    }
  throw Error('Není místo');
}
const pec = () => {
  const { Y } = dvur([]),
    [w] = Y.size('pec', 0);
  const r = rec('pec', 'ocel');
  return dvur([
    ['vydej', 0, 0, { f: 'srot' }],
    ['pec', 1, 0, { rec: r }],
    ['vydej', 0, 1, { f: 'uhli' }],
    ['sklad', 1 + w, 0]
  ]);
};
over(rec('pec', 'ocel') >= 0, 'pec neumí ocel');
// ——— 1. výdej: bez zásoby sní všechno, se zásobou 50 nechá 50 ———
for (const [min, zac] of [
  [0, 120],
  [50, 120],
  [50, 50],
  [50, 30],
  [100, 200]
]) {
  const { G, Y, M } = pec();
  S.store = [];
  add(S.store, kusy('srot', zac));
  add(S.store, kusy('uhli', 400));
  G.c.min = min ? { srot: min } : {};
  G.c.lim = { ocel: 900 };
  (Y as any).kap = 900;
  Y.run(3000);
  const zb = has(S.store, 'srot'),
    ma = min ? Math.min(zac, min) : 0;
  over(zb === ma, `výdej, nechat ${min}, na začátku ${zac}: zbylo ${zb}`);
  over(zac <= min || (Y.y.made.ocel || 0) > 0, `výdej, nechat ${min}: pec nic nevyrobila`);
  if (min) {
    over(setri(G.c, 'srot').includes('necháváš si ' + min), `důvod: „${setri(G.c, 'srot')}“`);
    over(proStroje(G.c, S.store, 'srot') <= 0, 'strojům ještě něco zbylo');
    const t = stavStroje({ G } as any, M[0])[0];
    over(/Šetří/.test(t), `výdej hlásí „${t}“`);
  } else over(!setri(G.c, 'srot'), 'šetří, i když si nic nenechává');
}
// ——— 2. rypadlo mezi skladem a pecí: napřed doplní zásobu, pak teprve krmí pec ———
{
  const { G, Y, M } = pec();
  void M;
  const L: string[] = [],
    q = (Y as any).rt.get(Y.y.m[0]);
  over(q, 'stroj nemá běh');
  // stačí samotné předání: výstup má souseda i sklad
  const sklad: any = { k: 'sklad', x: 0, z: 0, hp: 9, in: {} },
    soused: any = { k: 'pec', x: 0, z: 0, hp: 9, in: {} },
    y: any = Object.create(Y, { isBelt: { value: () => false }, accept: { value: () => true }, give: { value: (m: any) => L.push(m.k) } }),
    r: any = { tr: [], outs: [soused, sklad], rr: 0, od: [] };
  S.store = [];
  G.c.min = { srot: 5 };
  for (let i = 0; i < 4; i++) y.push({ k: 'rypadlo' }, 'srot', r);
  over(L.join() === 'sklad,sklad,sklad,sklad', `prázdná zásoba: ${L}`);
  add(S.store, kusy('srot', 5));
  L.length = 0;
  for (let i = 0; i < 4; i++) y.push({ k: 'rypadlo' }, 'srot', r);
  over(L.filter(x => x === 'pec').length === 2, `plná zásoba: ${L}`);
}
// ——— 3. hala ———
for (const min of [0, 40]) {
  const { G } = nova('vorkuta', 171995);
  S.vyz = VYZKUM.map(x => x.id);
  const c = G.c,
    k = Object.keys(c.houses)[0];
  c.haly = { [k]: { k: 'pec', rec: rec('pec', 'ocel'), n: 2, p: 0 } } as any;
  c.min = min ? { srot: min } : {};
  const Y: Yard = new Yard(c, G.city);
  S.store = [];
  add(S.store, kusy('srot', 100));
  add(S.store, kusy('uhli', 400));
  Y.run(3000);
  const zb = has(S.store, 'srot');
  over(min ? zb >= min && zb < min + 6 : zb < 6, `hala, nechat ${min}: zbylo ${zb}`);
  if (min) over(Y.stavHaly(k, c.haly![k]).startsWith('ceka:srot') || c.haly![k].p > 0, `hala hlásí ${Y.stavHaly(k, c.haly![k])}`);
}
// ——— 4. dvůr, u kterého hráč není, nechá totéž ———
for (const [min, zac] of [
  [0, 200],
  [50, 200],
  [50, 20]
]) {
  const { G, Y } = pec();
  S.store = [];
  add(S.store, kusy('srot', zac));
  add(S.store, kusy('uhli', 900));
  G.c.min = min ? { srot: min } : {};
  G.c.lim = { ocel: 900 };
  zapisTok(G);
  Y.naloz();
  for (let d = 0; d < 10; d++) {
    S.t += 1440;
    denDvoru(G, [], true);
  }
  const zb = has(S.store, 'srot');
  over(min ? Math.abs(zb - Math.min(min, zac)) <= 1 : zb <= 1, `na dálku, nechat ${min}, na začátku ${zac}: zbylo ${zb}`);
}
// ——— 5. vrt s potrubím: napřed naplní zásobu, teprve potom teče do trubek, i když je odběratel žíznivý ———
for (const skleniku of [0, 1, 4])
  for (const trubek of [1, 3, 5]) {
    const [w] = dvur([]).Y.size('vrt', 0),
      [sw, sh] = dvur([]).Y.size('sklenik', 0),
      [x0] = dvur([]).Y.size('sklad', 0),
      L: [string, number, number, any?][] = [
        ['sklad', 0, 0],
        ['vrt', x0, 0]
      ];
    for (let i = 0; i < trubek; i++) L.push(['potrubi', x0 + w + i, 0]);
    for (let i = 0; i < skleniku; i++) L.push(['sklenik', x0 + w + trubek + (i % 2) * sw, Math.floor(i / 2) * sh]);
    let D;
    try {
      D = dvur(L);
    } catch {
      continue;
    }
    const { G, Y } = D;
    S.store = [];
    add(S.store, kusy('voda', 1));
    for (const m of Y.y.m) m.hp = Y.hpMax(m);
    G.c.min = { voda: 20 };
    Object.defineProperty(Y, 'satM', { value: () => 1 });
    Y.run(240);
    zkusenychVrtu++;
    over((Y.y.made.voda || 0) > 20, `vrt, trubek ${trubek}, skleníků ${skleniku}: vyrobil jen ${Y.y.made.voda || 0}`);
    over(has(S.store, 'voda') >= 19, `vrt, trubek ${trubek}, skleníků ${skleniku}: doma zbylo ${has(S.store, 'voda')} vody z ${Y.y.made.voda}`);
  }
over(zkusenychVrtu >= 5, `vrtů se zkusilo jen ${zkusenychVrtu}`);
// ——— 6. kulomet u vozovny: co si hráč nechává, zůstane; vezme se volná ráže ———
for (const [min, r9, zb762, zb9] of [
  [0, 30, 0, -1],
  [25, 30, 25, -1],
  [25, 0, 25, 0]
]) {
  const { G, Y } = dvur([
    ['sklad', 0, 0],
    ['vozovna', 3, 0],
    ['kulomet', 8, 0]
  ]);
  S.store = [];
  add(S.store, kusy('naboje762', 25));
  if (r9) add(S.store, kusy('naboje9', r9));
  G.c.min = min ? { naboje762: Math.ceil(min / vKrabici('naboje762')) } : {};
  Object.defineProperty(Y, 'satM', { value: () => 1 });
  Y.run(40);
  const a = has(S.store, 'naboje762'),
    b = has(S.store, 'naboje9'),
    k = Y.y.m.find(m => m.k === 'kulomet')!;
  over(a === zb762, `kulomet, nechat ${min}: ze 762 zbylo ${a}, mělo ${zb762}`);
  over(zb9 < 0 ? b < r9 : b === zb9, `kulomet, nechat ${min}: devítek zbylo ${b} z ${r9}`);
  over(r9 || !min ? (k.am || 0) > 0 : !k.am, `kulomet, nechat ${min}: nabito ${k.am || 0}`);
}
// ——— 7. odjezd vlaku: rezerva na další cestu jen z přebytků, na nutné palivo se sáhne a hráč se to dozví ———
for (const typ of ['parni', 'vlak', 'motorova'])
  for (const min of [0, 20])
    for (const vAute of [0, 20])
      for (const tolik of [0, 6]) {
        const { G, a } = kolej('vorkuta', ['sluzba']),
          pal = typ === 'parni' ? 'uhli' : typ === 'motorova' ? 'kanystr' : 'ropa',
          co = `${typ}, nechat ${min}, v autě ${vAute}, chybí ${tolik}`;
        S.parta = [];
        a.t = typ;
        Object.assign(S, { inv: [], store: [kusy(pal, 20)], umi: [], uvnitr: 1, food: 60, water: 90, warm: 90, nrg: 90, hp: 90 });
        G.c.min = { [pal]: min };
        a.nak = [kusy(pal, 240), kusy('chleb', 20)];
        const zil = auto('zil', 'z', 'vorkuta', { nak: vAute ? [kusy(pal, vAute)] : [] });
        if (vAute) S.auta.push(zil);
        // motorová drezína spálí jen pár kanystrů: chybět jich může nejvýš tolik, kolik jich chce
        const treba = Math.ceil(planCesty(G, 'inta', a, 'vorkuta').pal![1]),
          chybi = Math.min(tolik, treba);
        a.nak[0] = kusy(pal, treba - chybi);
        if (treba === chybi) a.nak.shift();
        const c = planCesty(G, 'inta', a, 'vorkuta'),
          { L } = nalozit(a, c),
          rekl = zeZasoby(c, L).reduce((n, q) => n + q[1], 0);
        naloz(a, L);
        const doma = has(S.store, pal),
          sahl = Math.max(0, min - doma);
        over(sahl === (vAute ? 0 : min ? chybi : 0), `${co}: ze zásoby šlo ${sahl}`);
        over(rekl === sahl, `${co}: karta slíbila ${rekl}, vzalo se ${sahl}`);
        over(has(a.nak, pal) + doma + has(zil.nak, pal) === Math.ceil(c.pal![1]) - chybi + 20 + vAute, `${co}: palivo se ztratilo`);
        if (!min) over(has(a.nak, pal) > c.pal![1], `${co}: rezerva se nepřibalila`);
      }
// ——— 8. platba z ruky: napřed přebytky odkudkoliv, zásoba doma až nakonec ———
{
  const { G } = nova('vorkuta', 171995);
  S.store = [kusy('srot', 30)];
  S.inv = [kusy('srot', 10)];
  G.c.min = { srot: 25 };
  zMist('srot', 12);
  over(has(S.store, 'srot') === 25 && has(S.inv, 'srot') === 3, `platba 12: doma ${has(S.store, 'srot')}, v batohu ${has(S.inv, 'srot')}`);
  zMist('srot', 10);
  over(has(S.store, 'srot') === 18 && !has(S.inv, 'srot'), `platba 10: doma ${has(S.store, 'srot')}`);
}
void MIN_DEN;
konec();

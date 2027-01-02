// POZOR, PROZRAZUJE: co hráč v bytě začne, to v tom samém bytě pokračuje; kdo něco umí, ten to v příhodě pozná; každý kraj
// má u trati svoje a dopis z vlaku má skutečnou adresu.
import { S, add, dayN, has, kusy, mk } from '../../src/core/state';
import { SIT, SITM } from '../../src/data/situace';
import type { Fx, Vol } from '../../src/data/events';
import { NA_CESTE } from '../../src/data/cesta';
import { POVOLANI } from '../../src/data/postava';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { CITIES, MESTO } from '../../src/data/cities';
import { naCeste, smi, ucin, vyber } from '../../src/game/rezie';
import { adresaDopisu, prisla } from '../../src/game/posta';
import { SPOJ } from '../../src/game/koleje';
import { cile } from '../../src/game/adresa';
import { ohlas } from '../../src/game/vzpominky';
import { nova, over, konec } from './svet';

const fx = (o: Vol) => [o.ok, o.no].filter(Boolean) as Fx[];
// ——— povolání ———
const UMI = SIT.flatMap(s => (s.o as Vol[]).filter(o => o.umi).map(o => ({ s, o }))),
  POVS = POVOLANI.map(p => p.id);
{
  const { G } = nova('saratov', 11);
  for (const p of POVS) {
    const M = UMI.filter(x => x.o.umi![0] === p);
    over(M.length >= 2, `${p}: v příhodách jen ${M.length} vlastních řešení`);
    over(M.filter(x => !x.s.kraj && !x.s.jednou && !x.s.jen).length >= 2, `${p}: málo jich potká běžně`);
  }
  for (const { s, o } of UMI) {
    const [p, d, n] = o.umi!;
    over(POVS.includes(p) && d in S.dov && n >= 20 && n <= 40, `${s.id}: ${o.umi}`);
    over(o.p === 100 && o.ok.t.length <= 90 && o.cs.length <= 26, `${s.id}: ${o.cs}`);
    for (const [cls, um, vid, ok] of [
      [p, 0, true, true],
      [POVS.find(x => x !== p)!, n, true, true],
      [POVS.find(x => x !== p)!, Math.ceil(n / 2), true, false],
      [POVS.find(x => x !== p)!, n / 2 - 1, false, false]
    ] as [string, number, boolean, boolean][]) {
      S.cls = cls as any;
      for (const k of Object.keys(S.dov)) (S.dov as any)[k] = 0;
      S.dov[d] = um;
      // z ničeho neuvaří ani kuchař
      S.inv = o.jid ? [kusy('chleb', o.jid)] : S.inv;
      const m = smi(o, G, s.kde[0]);
      over(m.vid === vid && m.ok === ok, `${s.id} „${o.cs}“: ${cls}, ${d} ${um}: vidět ${m.vid}, jde ${m.ok}`);
      if (ok) over(!!m.dik, `${s.id}: neřekne, čemu za to vděčíš`);
      if (vid && !ok) over(m.proc!.includes(String(n)), `${s.id}: neřekne, kolik chybí: ${m.proc}`);
    }
  }
}
// ——— pokračování v tom samém bytě ———
const DAL = SIT.flatMap(s =>
    (s.o as Vol[]).flatMap(o =>
      fx(o)
        .filter(f => f.dal && SITM[f.dal[0]]?.doma)
        .map(f => ({ s, f }))
    )
  ),
  CILE = SIT.filter(s => s.doma);
over(CILE.length >= 8 && CILE.every(s => s.jen && s.jednou && DAL.some(x => x.f.dal![0] === s.id)), 'pokračování, ke kterému nic nevede');
over(
  DAL.every(x => x.s.kde.join() === 'dum'),
  'v bytě pokračuje něco, co v něm nezačalo'
);
for (const { s, f } of DAL) {
  const { G } = nova('saratov', 21);
  const [A, B] = ['0/0/1/1', '0/1/2/3'],
    [id, za] = f.dal!;
  S.navaz = [];
  S.vid = {};
  G.prihByt = A;
  const r = ucin(G, f, {} as any, 'dum' as any);
  over(r.pozn.includes('Tady to ještě neskončilo'), `${s.id}: neřekne se, že to neskončilo`);
  ucin(G, f, {} as any, 'dum' as any);
  over(S.navaz.length === 1 && S.navaz[0].u === `saratov|${A}`, `${id}: čeká ${JSON.stringify(S.navaz)}`);
  const ted = (k: string) => ((G.prihByt = k), vyber(G, 'dum')?.s.id === id);
  ohlas(G);
  over(!ted(A) && !G.c.tips.some((t: any) => t.ic === 'zpet'), `${id}: přišlo to hned`);
  S.t += za * 1440;
  const N = ohlas(G);
  over(N.filter(x => x.startsWith('Něco se změnilo')).length === 1, `${id}: ráno se neřekne, kde: ${N}`);
  over(ohlas(G).length === 0, `${id}: říká se to podruhé`);
  over(
    cile(G).some(c => c.k === A && /změnilo/.test(c.cs)),
    `${id}: na plánu není nic`
  );
  over(!ted(B), `${id}: stalo se to v jiném bytě`);
  const mesto = S.city;
  S.cities.tula ||= { ...G.c, tips: [] } as any;
  S.city = 'tula';
  over(!ted(A), `${id}: stalo se to v jiném městě`);
  S.city = mesto;
  // vejít do toho bytu stačí jednou, i když už v něm hráč jednou byl nebo je jeho
  let pustil = '';
  G.spust = (v: any) => (v.probehla?.(), (pustil = v.s.id));
  G.vByte = () => {};
  G.hrozi = () => false;
  G.mode = 'volno';
  G.floor = { b: {}, f: 1 };
  G.c.met['ev:' + A] = 1;
  G.c.own.push(A);
  G.entered(A);
  over(pustil === id, `${id}: po návratu se stalo „${pustil}“`);
  over(!S.navaz.length && !G.c.tips.some((t: any) => t.ic === 'zpet'), `${id}: značka zůstala`);
  ucin(G, f, {} as any, 'dum' as any);
  over(!S.navaz.length, `${id}: chystá se podruhé`);
  pustil = '';
  G.entered(A);
  over(!pustil, `${id}: v navštíveném bytě se děje ${pustil}`);
}
// ——— každý kraj má u trati svoje ———
const KOUPE = { cs: 'Osobním vlakem', ic: 'train' },
  svoje = (kraj: string, pre: string) =>
    NA_CESTE.filter(s => s.kraj?.join() === kraj && s.id.startsWith(pre) && s.cim?.includes('koleje')).map(s => s.id);
let krajovych = 0,
  losu = 0;
for (const k of KRAJE_SVAZU) {
  const M = CITIES.filter(c => c.kraj === k.id);
  over(svoje(k.id, 't_').length === 1 && svoje(k.id, 'k_').length === 1, `${k.id}: u trati nic svého`);
  for (const [pre, auto] of [
    ['t_', SPOJ()],
    ['k_', { id: 'vl', t: 'vlak', up: [], nak: [], k: [], stav: 100 }]
  ] as [string, any][]) {
    const { G } = nova(M[0].id, 31);
    naCeste({ ...KOUPE, kam: M[1].id, km: 300, h: 5, auto } as any, undefined, undefined, M[0].id, 0.1);
    let nasel = 0;
    for (let i = 0; i < 60; i++) {
      S.vid = {};
      const s = vyber(G, 'cesta')?.s;
      losu++;
      if (s?.kraj) krajovych++;
      if (s?.id === svoje(k.id, pre)[0]) nasel++;
      over(!s?.kraj || s.kraj.includes(k.id), `${k.id}: cestou ${s?.id}`);
      over(!s || !s.id.startsWith(pre === 't_' ? 'k_' : 't_'), `${pre}: ${s?.id}`);
    }
    over(nasel >= 3, `${k.id}, ${pre}: svoje místo ${nasel}× z 60`);
    naCeste(null);
  }
}
over(krajovych / losu > 0.12 && krajovych / losu < 0.45, `krajových příhod je ${Math.round((100 * krajovych) / losu)} %`);
// kraj se pozná podle toho, kudy se právě jede
{
  const { G } = nova('samarkand', 33);
  const auto = { id: 'vl', t: 'vlak', up: [], nak: [], k: [], stav: 100 } as any;
  const videl = (k: number) => {
    naCeste({ ...KOUPE, kam: 'murmansk', km: 4000, h: 50, auto } as any, undefined, undefined, 'samarkand', k);
    const o = new Set<string>();
    for (let i = 0; i < 80; i++) {
      S.vid = {};
      for (const x of vyber(G, 'cesta')?.s.kraj || []) o.add(x);
    }
    naCeste(null);
    return o;
  };
  const [zac, kon] = [videl(0.02), videl(0.98)];
  over(zac.has('asie') && !zac.has('sever') && kon.has('sever') && !kon.has('asie'), `začátek ${[...zac]}, konec ${[...kon]}`);
}
// ——— dopis z poštovního vozu ———
for (const [od, kam] of [
  ['samarkand', 'karaganda'],
  ['tula', 'saratov'],
  ['saratov', 'moskva']
]) {
  const { G, zpravy } = nova(od, 51);
  const f = (SITM.k_posta.o as Vol[]).map(o => o.ok).find(f => f.posta)!;
  S.inv = [];
  naCeste({ ...KOUPE, kam, km: 500, h: 8, auto: { id: 'vl', t: 'vlak', up: [], k: [], stav: 100 } } as any, undefined, undefined, od, 0.5);
  const r = ucin(G, f, {} as any, 'cesta' as any),
    d = S.inv.find(s => s.i === 'dopis')!,
    cil = adresaDopisu(d);
  naCeste(null);
  over(!!d && has(S.inv, 'dopis') === 1 && !!MESTO[cil] && cil !== 'moskva' && cil !== od, `${kam}: dopis do ${cil}`);
  if (kam !== 'moskva') over(cil === kam, `dopis patří do ${cil}, jede se do ${kam}`);
  over(
    r.pozn.some(x => x === 'Dopis do: ' + MESTO[cil].cs),
    `neřekne se kam: ${r.pozn}`
  );
  void zpravy;
}
{
  const { G } = nova('karaganda', 52);
  S.inv = [];
  add(S.inv, { i: 'dopis', n: 1, u: ['karaganda'] } as any);
  const t = prisla(G);
  over(/1 adresa/.test(t) && !has(S.inv, 'dopis') && (G.c.board || []).some((j: any) => j.i === 'dopis' && j.on), `po příjezdu: „${t}“`);
}
void dayN;
void mk;
konec();

// Krám jednoho oboru: lidé, kteří shánějí něco jiného, projdou kolem, pověst za ně neklesá a živnost uživí; smíšené zboží jede jako dřív.
import { S, mk } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { ITEMS } from '../../src/data/items';
import { LIDE_K, OBORY } from '../../src/data/kram';
import { addProp } from '../../src/world/props';
import { GB } from '../../src/render/geo';
import * as K from '../../src/game/kram';
import * as P from '../../src/game/pult';
import { novyClovek } from '../../src/game/lide';
import { nova, over, konec } from './svet';

const { G } = nova('vorkuta', 84);
S.cities.vorkuta.lidi = 70;
const zbozi = (kat: string[]) => Object.keys(ITEMS).filter(i => kat.includes(ITEMS[i].cat) && K.jdeProdat(mk(i, 1)));
const kram = (l: 1 | 2 | 3, obor: string | undefined, Z: string[]): K.Kram =>
  (S.kram = {
    ...{ m: 'vorkuta', p: [20, 20, 0], l, jm: 'ЗАРЯ', b: 0, Z: Z.map(i => mk(i, ITEMS[i].slot ? 1 : 60)), c: {}, d: {}, t: S.t, pov: 75, D: [] },
    ...{ dn: [0, 0, 0, 0], den: Math.floor(S.t / 1440) + 1, ch: {}, pr: {}, ob: [], dl: [], obor }
  } as K.Kram);
/** Čtyři týdny prodeje; regály se každý den doplní. */
const mesic = (l: 1 | 2 | 3, obor: string | undefined, kat: string[]) => {
  const mist = [8, 20, 44][l - 1],
    Z = zbozi(kat).slice(0, mist),
    k = kram(l, obor, Z),
    N = { kup: 0, nemas: 0, drahe: 0, chude: 0, kradl: 0, rub: 0, noc: 0, mimo: 0 };
  let n = 0;
  for (let d = 0; d < 28; d++) {
    k.Z = Z.map(i => mk(i, ITEMS[i].slot ? 1 : 60));
    // po malých krocích, ať se ví, v kolik kdo přišel
    for (let h = 0; h < 24; h++) {
      S.t += 60;
      S.warm = 90;
      K.behKramu();
    }
    n++;
  }
  for (const q of k.D) ((N.rub += q[0]), (N.kup += q[1]), (N.nemas += q[2]));
  return { k, N, n };
};
// kdo přijde a co chce
const r = rng(5);
for (const l of [1, 2, 3] as const)
  for (const [id, o] of Object.entries(OBORY)) {
    const k = kram(l, id, zbozi(o.kat).slice(0, 8));
    for (let i = 0; i < 400; i++) {
      const p = K.prani(k, r);
      over(o.kat.includes(p.cat), `${id}: ${p.d} chce ${p.cat}`);
      over(!!LIDE_K[p.d].co[p.cat], `${id}: ${p.d} by ${p.cat} nikdy nechtěl`);
    }
    // i koho přivede příhoda, ten se ptá na to, co se tu vede
    for (const d of Object.keys(LIDE_K) as (keyof typeof LIDE_K)[])
      over(o.kat.includes(K.prani(k, r, d).cat), `${id}: ${d} z příhody chce něco mimo obor`);
    over(K.navalOboru(k) > 0.3 && K.navalOboru(k) <= 1, `${id}: nával ${K.navalOboru(k)}`);
    const sm = kram(l, undefined, zbozi(o.kat).slice(0, 8));
    over(K.navalOboru(sm) === 1 && K.zajem(sm) === 1, 'smíšené zboží má nával oboru');
  }
// otevírací doba: v noci jen lékárna
for (const id of [undefined, ...Object.keys(OBORY)])
  for (let h = 0; h < 24; h++) over(K.prodejni(kram(2, id, ['chleb']), h) === (id === 'leky' || (h >= 8 && h < 20)), `${id} v ${h} hodin`);
// čtyři týdny: pověst se při obvyklé ceně nezhroutí a obor uživí
const T: Record<string, number> = {};
for (const l of [1, 2] as const) {
  const sm = mesic(l, undefined, ['jidlo', 'leky', 'nastroj', 'material', 'odev', 'cennost']);
  T['smíšené ' + l] = Math.round(sm.N.rub);
  for (const [id, o] of Object.entries(OBORY)) {
    const s = mesic(l, id, o.kat),
      bez = mesic(l, undefined, o.kat);
    T[`${id} ${l}`] = Math.round(s.N.rub);
    if (process.env.VYPIS)
      console.log(
        id,
        l,
        'nával',
        K.navalOboru(s.k).toFixed(2),
        'zájem',
        K.zajem(s.k).toFixed(3),
        'kup',
        s.N.kup,
        'odešlo',
        s.N.nemas,
        'rub',
        Math.round(s.N.rub),
        'pov',
        s.k.pov.toFixed(0),
        'druhů',
        s.k.Z.length,
        'den',
        K.navstevnost(s.k).n.toFixed(1),
        'ceny',
        s.k.Z.map(z => Math.round(K.cenaK(s.k, z)))
          .sort((a, b) => a - b)
          .join(' ')
      );
    over(s.k.pov > 52, `${id} ${l}: pověst po měsíci ${s.k.pov.toFixed(1)}`);
    over(s.k.pov > bez.k.pov, `${id} ${l}: se štítem ${s.k.pov.toFixed(1)}, bez něj ${bez.k.pov.toFixed(1)}`);
    over(s.N.kup > 15, `${id} ${l}: za měsíc ${s.N.kup} nákupů`);
    over(!Object.keys(s.k.ch).some(c => !o.kat.includes(c)), `${id}: v knize chybí ${Object.keys(s.k.ch)}`);
    // prázdná prodejna a jediný levný kus obor nezachrání
    const nic = kram(l, id, []);
    for (let d = 0; d < 28 * 24; d++) ((S.t += 60), K.behKramu());
    over(nic.pov < 68, `${id} ${l}: prázdný krám má pověst ${nic.pov.toFixed(1)}`);
  }
}
if (process.argv.includes('vypis') || process.env.VYPIS) console.log(T);
// přepnutí a zpátky
const k = kram(2, undefined, ['chleb']);
G.view ||= { rechunk() {} } as any;
K.naObor(G, 'leky');
over(k.obor === 'leky' && K.txt(k).endsWith('|leky'), 'štít se nepřepnul');
K.naObor(G, 'leky');
over(!k.obor, 'druhý klik nevrátil smíšené zboží');
K.naObor(G, 'neco');
over(!k.obor, 'neznámý obor');
// kdo přijde k pultu s nabídkou, ten chce jen to, co se tu podle cedule vede. Smíšené zboží bere všechno
{
  const MIMO = Object.values(OBORY).flatMap(o => o.kat),
    CHCE = ['velke', 'bohac', 'vymena', 'dite'];
  let chteli = 0;
  for (const id of [undefined, ...Object.keys(OBORY)])
    for (const l of [1, 2, 3] as const) {
      const kat = id ? OBORY[id].kat : MIMO,
        svoje = zbozi(kat).slice(0, 2),
        cizi = [...new Set([...zbozi(MIMO.filter(x => !kat.includes(x))).slice(0, 12), 'chleb', 'cokolada', 'obvaz', 'usanka'])],
        k = kram(l, id, [...svoje, ...cizi]);
      for (const s of k.Z) s.n = 12;
      k.pov = 80;
      for (let i = 0; i < 40; i++)
        for (const t of CHCE) {
          const c: any = { G, k, p: { d: 'babka', i: 'chleb' }, n: novyClovek('vorkuta/o' + i, rng(i + 1), 'sever'), id: 'o' + i },
            Q = P.PRIBEHY[t],
            h = Q.kdy!(c) ? Q.f(c) : null;
          for (const [s] of h?.volby.flatMap(v => v.da || []) || []) {
            chteli++;
            over(K.doOboru(k, s.i), `${id} ${l}: ${t} chce ${s.i}`);
          }
        }
      // kde by chtěl jen zboží mimo obor, tam vůbec nepřijde
      if (id) {
        k.Z = k.Z.filter(s => !K.doOboru(k, s.i));
        const c: any = { G, k, p: { d: 'babka', i: 'chleb' }, n: novyClovek('vorkuta/o', rng(1), 'sever'), id: 'o' };
        for (const t of CHCE) over(!P.PRIBEHY[t].kdy!(c) || !P.PRIBEHY[t].f(c), `${id} ${l}: ${t} přijde, i když tu nic z oboru není`);
      }
    }
  over(chteli > 500, `k pultu přišlo jen ${chteli} nabídek`);
}
// kontrola si odnese kus, ne náboje z něj
for (const i of Object.keys(ITEMS).filter(i => ITEMS[i].slot && ITEMS[i].mag && ITEMS[i].ammo && K.jdeProdat(mk(i, 1)))) {
  const k = kram(2, 'lov', ['chleb', 'obvaz']);
  for (const s of k.Z) s.n = 1;
  const s = mk(i, 1);
  s.z = ITEMS[i].mag;
  k.Z.push(s);
  S.store = [];
  const c: any = { G, k, p: { d: 'babka', i: 'chleb' }, n: novyClovek('vorkuta/v', rng(2), 'sever'), id: 'v' },
    v = P.PRIBEHY.kontrola.f(c)!.volby.find(v => v.cs === 'Dát vzorek')!;
  if (v.da![0][0].i !== i) continue;
  over(v.t!.includes('Náboje'), `${i}: nepíše, že náboje zůstanou`);
  const pred = [k.dn[0], k.dn[1], S.rub].join();
  v.f();
  over(S.store.find(q => q.i === ITEMS[i].ammo)?.n === ITEMS[i].mag, `${i}: kontrola odnesla i náboje`);
  over(!k.Z.includes(s) && [k.dn[0], k.dn[1], S.rub].join() === pred, `${i}: vzorek se počítá jako prodej`);
}
// kdo v noci pověsí lékárnu, tomu se první zákazník ozve ještě tu noc; přepínáním sem a tam se zákazníci nevyrobí
{
  let doRana = 0,
    vse = 0;
  for (const h of [20.5, 22, 23.9, 0.5, 2, 4])
    for (let n = 0; n < 12; n++) {
      S.t = 20 * 1440 + 19 * 60;
      S.warm = 90;
      const k = kram(2, undefined, zbozi(OBORY.leky.kat).slice(0, 8));
      S.seed = 500 + n;
      const kdy = 20 * 1440 + (h < 12 ? 24 + h : h) * 60,
        videl: number[] = [];
      while (S.t < kdy) ((S.t += 10), K.behKramu());
      const ceka = k.t;
      over(ceka > S.t, `${h}: zavřený krám nemá na co čekat`);
      K.naObor(G, 'leky');
      const prvni = k.t;
      over(prvni > S.t && prvni <= ceka, `${h}: po přepnutí čeká do ${((prvni / 60) % 24).toFixed(1)}`);
      for (let i = 0; i < 9; i++) K.naObor(G, 'leky');
      over(k.t > S.t, `${h}: přepínáním přišel zákazník hned`);
      K.behKramu(() => videl.push(S.t));
      over(!videl.length, `${h}: zákazník ve chvíli přepnutí`);
      if (k.obor !== 'leky') K.naObor(G, 'leky');
      const rano = 21 * 1440 + 8 * 60;
      while (S.t < rano) ((S.t += 2), K.behKramu(() => videl.push(S.t)));
      vse++;
      if (videl.length) doRana++;
    }
  over(doRana > vse * 0.7, `do rána přišel někdo jen v ${doRana} z ${vse} nocí`);
  // smíšené zboží pověšené v noci místo lékárny čeká zase na ráno
  S.t = 22 * 1440 + 30;
  const k = kram(2, 'leky', zbozi(OBORY.leky.kat).slice(0, 8));
  K.naObor(G, 'leky');
  let n = 0;
  while (S.t < 22 * 1440 + 479) ((S.t += 2), K.behKramu(() => n++));
  over(!k.obor && !n, `v zavřeném krámě nakupovalo ${n} lidí`);
}
// každá vývěska je vidět a smíšené zboží žádnou nemá
for (const l of [1, 2, 3]) {
  const tri = (obor: string) => {
    const g = new GB(1);
    addProp(g, `kram${l}` as any, 7, { on: true, txt: `ЗАРЯ|0|leky,|${obor}` });
    return g.build().attributes.position.count;
  };
  const nic = tri('');
  for (const id in OBORY) over(l === 3 ? tri(id) !== nic : tri(id) > nic + 30, `kram${l}: vývěska ${id} není vidět`);
}
konec();

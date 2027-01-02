// Věc je jen jedna a cesta celá: přendávání nic nezdvojí ani neztratí, rozjetá cesta se po načtení dojede se vším, co se na ní stalo,
// krám nesahá na zamčené ani odložené, trať leží i pod závějí a člověk stárne od svého prvního dne.
import { over, konec, nova, nacti, osoba, druhe, bez, auto, boj, presun } from './svet';
import { S, add, has, take, kusy, mk, dayN, maxAp, zamkni, it, mistoZbrani, type St } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { AUT } from '../../src/data/auta';
import { bezNul, srovnej, vyloz } from '../../src/game/veci';
import { vejde, naZak, predejZak, type Zak } from '../../src/game/obchod';
import { jasneLepsi } from '../../src/ui/porovnej';
import { zaTah } from '../../src/ui/kit';
import { odlozNaCestu, planCesty, rozjeta, rozjeto, vratZCesty } from '../../src/game/doprava';
import { cestuj, dojed, doCastiJak, dovitej } from '../../src/game/cestuj';
import { naCeste, smi, vyber } from '../../src/game/rezie';
import { porucha } from '../../src/game/prepad';
import { prekvapeni, rizika } from '../../src/ui/cesta';
import { prijezd, rano } from '../../src/game/pravidla';
import * as K from '../../src/game/kram';
import * as MOC from '../../src/game/moc';
import { klicTrati, opraveno, poKolejich } from '../../src/game/koleje';
import { predej } from '../../src/game/stafeta';
import { denTvare } from '../../src/game/tvar';
import { CITIES } from '../../src/data/cities';

const suma = (L: St[]) => {
  const o: Record<string, number> = {};
  for (const s of L) {
    o[s.i] = (o[s.i] || 0) + s.n;
    const a = ITEMS[s.i].ammo;
    if (a && s.z) o[a] = (o[a] || 0) + s.z;
  }
  return JSON.stringify(Object.entries(o).sort());
};
const jmena = (L: St[]) => L.filter(s => s.jm).map(s => s.jm);

// ═════════ přendávání: plno, jedno volné místo i dost místa ═════════
{
  nova('vorkuta', 188);
  for (const n of [0, -1, NaN]) {
    const L = [kusy('ocel', 5)];
    over(take(L, L[0], n) === null && L.length === 1 && L[0].n === 5, `vzít ${n} kusů`);
    add(L, { i: 'chleb', n });
    over(L.length === 1, `přidat ${n} kusů něco nechalo ležet`);
  }
  for (const plno of [0, 1, 2, 5, 400])
    for (const t of ['uaz', 'kolo', 'zil']) {
      nova('vorkuta', 188);
      const a = auto(t, 'a1');
      S.auta = [a];
      // plný kufr až na `plno` míst
      while (vejde('a1', 'ocel') > plno) add(a.nak, kusy('ocel', vejde('a1', 'ocel') - plno));
      S.inv = [
        { ...mk('samopal'), q: 3, jm: 'dlouhanoc', z: 23 } as St,
        { ...mk('pistole'), z: 5 } as St,
        kusy('ocel', 7),
        kusy('chleb', 3),
        kusy('cihly', 12)
      ];
      const pred = suma([...S.inv, ...a.nak]);
      for (let k = 0; k < 3; k++) vyloz('a1');
      const vse = [...S.inv, ...a.nak];
      over(suma(vse) === pred, `${t}, místa ${plno}: kusy nesedí ${pred} × ${suma(vse)}`);
      over(jmena(vse).length === 1, `${t}, místa ${plno}: pojmenovaná zbraň ${jmena(vse).length}×`);
      over(
        vse.every(s => s.n > 0),
        `${t}, místa ${plno}: zůstal prázdný kus`
      );
    }
  // prázdné kopie ze starších her zmizí, skutečné kusy zůstanou
  nova('vorkuta', 188);
  const a = auto('uaz', 'a1');
  S.auta = [a];
  const nula = () => ({ ...mk('samopal'), jm: 'dlouhanoc', n: 0 }) as St;
  for (const L of [S.inv, S.store, a.nak, (S.cities.vorkuta.sklad = [])]) L.push(nula(), kusy('chleb', 2), nula());
  bezNul();
  for (const L of [S.inv, S.store, a.nak, S.cities.vorkuta.sklad!]) over(L.length === 1 && L[0].n === 2, 'prázdné kopie po načtení');
}
// ═════════ co hráč nosí u sebe: jídlo, po kterém bývá zle, se do toho nepočítá ═════════
for (const nosit of [1, 2, 3])
  for (const zla of [0, 1, 2])
    for (const dobra of [0, 1, 3]) {
      nova('vorkuta', 188);
      const jidlo = (co: string, n: number): St => ({ i: 'esus', n, u: [co, '30'] }) as St;
      if (zla) (S.inv.push(jidlo('brecka', zla)), S.store.push(jidlo('brecka', 1)));
      if (dobra) S.store.push(jidlo('gulas', dobra));
      S.nosit = { esus: nosit };
      srovnej();
      const u = (L: St[], co: string) => L.reduce((q, s) => q + (s.u?.[0] === co ? s.n : 0), 0);
      over(u(S.inv, 'gulas') === Math.min(nosit, dobra), `nosit ${nosit}, břečky ${zla}, guláše ${dobra}: v batohu ${u(S.inv, 'gulas')}`);
      over(u(S.inv, 'brecka') === zla, `nosit ${nosit}: břečka se sama přestěhovala (${u(S.inv, 'brecka')} z ${zla})`);
    }
// ═════════ zbraň: kolik ran za tah slibuje karta, tolik jich bude v ruce ═════════
{
  nova('vorkuta', 188);
  const Z = Object.keys(ITEMS).filter(i => ITEMS[i].slot === 'zbran'),
    kus = (i: string, ap: number): St => ({ ...mk(i), m: ap ? [['ap', ap]] : [], q: ap ? 3 : 0 }) as St;
  for (const i of Z)
    for (const ap of [0, 1])
      for (const drzi of [null, 0, 1]) {
        S.eq = {};
        S.hold = 'zbran';
        if (drzi !== null) S.eq.zbran = kus('pistole', drzi);
        const s = kus(i, ap),
          pred = JSON.stringify(S.eq),
          karta = zaTah(s);
        over(JSON.stringify(S.eq) === pred && S.hold === 'zbran', `${i}: karta sáhla na výstroj`);
        const k = mistoZbrani();
        S.eq[k] = s;
        S.hold = k;
        over(karta === zaTah(s) && (karta > 0 || maxAp() < (it(s).ap || 1)), `${i} +${ap} místo ${drzi}: karta ${karta}, v ruce ${zaTah(s)}`);
      }
  // pojmenovanou věc hra sama za nic nevymění
  for (const i of Object.keys(ITEMS).filter(i => ITEMS[i].slot)) {
    const ma = { ...mk(i), q: 1, jm: 'vecna' } as St,
      novy = { ...mk(i), q: 4 } as St;
    over(!jasneLepsi(novy, ma) && jasneLepsi(novy, undefined), `${i}: pojmenovaný kus by se vyměnil sám`);
  }
}
// ═════════ cesta: dokud se nic nestalo, nevyjelo se; po první události se dojede, ať se hra zavřela, nebo ne ═════════
{
  const vyjezd = (cim: string | null) => {
    const { G, zpravy } = nova('vorkuta', 188);
    if (cim) S.auta = [auto(cim, 'a1')];
    S.store = [kusy('kanystr', 60), kusy('tusonka', 30), kusy('uhli', 10), kusy('ropa', 90)];
    G.c.left = undefined;
    const c = planCesty(G, 'inta', (S.auta?.[0] as any) || null);
    return { G, c, zpravy };
  };
  const stav = () =>
    JSON.stringify([
      S.city,
      Math.round(S.t),
      suma([...S.inv, ...S.store, ...(S.auta || []).flatMap(a => a.nak as St[]), ...Object.values(S.cities).flatMap(c => c.sklad || [])]),
      S.rub,
      (S.auta || []).map(a => [a.kde, Math.round(a.st)]),
      S.nacestu === undefined
    ]);
  for (const cim of [null, 'kolo', 'uaz', 'zil'])
    for (const boji of [0, 1])
      for (const zk of [0, 45]) {
        const popis = `${cim || 'pěšky'}${boji ? ' s bojem' : ''}${zk ? ' se zkratkou' : ''}`;
        const jeden = (zavrit: 'ne' | 'před' | 'po') => {
          const { G, c } = vyjezd(cim);
          over(!c.ne, `${popis}: nejde vyjet: ${c.ne}`);
          const doma = stav();
          naCeste(c as any);
          odlozNaCestu(c);
          if (zavrit === 'před') {
            naCeste(null);
            nacti();
            over(!S.nacestu?.jede, `${popis}: rozjeto, i když se nic nestalo`);
            vratZCesty();
            over(stav() === doma, `${popis}: návrat před první událostí ${doma} × ${stav()}`);
            return '';
          }
          rozjeto(c, boji ? ['lupic', 2] : undefined);
          rozjeto(c);
          // co přinesla událost
          add(S.inv, kusy('obili', 18));
          S.rub += 40;
          S.t += 60;
          if (zk) S.nacestu!.jede!.c.zk = c.zk = zk;
          naCeste(null);
          if (zavrit === 'po') {
            nacti();
            G.load();
            const r = rozjeta()!;
            over(
              !!r && r.kam === c.kam && r.den === c.den && r.zk === c.zk && (r.auto?.t || null) === cim,
              `${popis}: rozjetá cesta po načtení je jiná`
            );
            over(!cim || r.auto === S.auta![0], `${popis}: po načtení jede jiný vůz`);
            over(dojed(G), `${popis}: nedojelo se`);
          } else over(cestuj(G, c, bez) === 'ok', `${popis}: nedojelo se bez zavření`);
          over(
            boji ? S.stret?.kdo === 'lupic' && S.stret.n === 2 && S.stret.m === S.city : !S.stret,
            `${popis}, zavřít ${zavrit}: slíbený boj ${JSON.stringify(S.stret)}`
          );
          return stav();
        };
        jeden('před');
        const a = jeden('ne'),
          b = jeden('po');
        over(a === b && a.includes('"inta"') && a.includes('obili'), `${popis}: bez zavření ${a}, po načtení ${b}`);
      }
  // bylo-li už cestou o boj postaráno, vybírá se dál jen z mírných příhod
  for (let i = 0; i < 160; i++) {
    const { G, c } = vyjezd('uaz');
    S.t += i * 1440;
    naCeste(c as any);
    const v = vyber(G, 'cesta', { mirne: true });
    naCeste(null);
    over(!v || !v.s.o.some(o => o.ok.boj || o.no?.boj), `mírná příhoda ${v?.s.id} může skončit bojem`);
  }
}
// ═════════ co mapa řekne o poruše a ledu, to se cestou potkává; a na silnici pomůže jen to, co jede s hráčem ═════════
for (const [kam, neb, led, por] of [
  ['vorkuta', 40, 0, 50],
  ['vorkuta', 60, 40, 60],
  ['inta', 40, 0, 50],
  ['inta', 70, 50, 60],
  ['moskva', 70, 50, 60]
] as [string, number, number, number][]) {
  const { G } = nova('vorkuta', 188),
    a = auto('uaz', 'a1');
  S.auta = [a];
  S.store = [kusy('kanystr', 200), kusy('tusonka', 90)];
  if (kam === 'vorkuta') presun(G, 'inta');
  a.kde = S.city;
  const c = planCesty(G, kam, a);
  Object.assign(c, { neb, led, por, noc: false });
  const N = 6000,
    P: Record<string, number> = {},
    r = rizika(c);
  naCeste(c as any);
  for (let i = 0; i < N; i++)
    for (const z of prekvapeni(
      G,
      c,
      async v => void (P[v?.s.id] = (P[v?.s.id] || 0) + 1),
      () => false
    ))
      void z.f();
  naCeste(null);
  const p = (id: string) => (100 * (P[id] || 0)) / N;
  over(
    Math.abs(p('porucha') - r.por) < 3 && Math.abs(p('led') - r.led) < 3,
    `do ${kam} (${neb}/${led}/${por}): na mapě ${r.por} a ${r.led}, cestou ${p('porucha')} a ${p('led')} · ${Object.keys(P)}`
  );
}
for (const kde of ['nikde', 'doma', 'jiný vůz', 's sebou', 'batoh']) {
  const { G } = nova('vorkuta', 188),
    a = auto('uaz', 'a1', 'vorkuta', { st: 31 }),
    j = auto('ziguli', 'a2');
  S.auta = [a, j];
  S.store = [kusy('kanystr', 10), kusy('tusonka', 12)];
  const L: Record<string, St[]> = { doma: S.store, 'jiný vůz': j.nak, 's sebou': a.nak, batoh: S.inv };
  L[kde]?.push(kusy('naradi', 1), kusy('vodka', 1), kusy('soucastky', 3));
  const c = planCesty(G, 'inta', a);
  naCeste(c as any);
  odlozNaCestu(c);
  const o = porucha(G, c).s.o,
    jde = (x: any) => smi(x, G, 'cesta').ok,
    ma = kde === 's sebou' || kde === 'batoh';
  over(
    jde(o[0]) === ma && o.filter((x: any) => x.ic === 'vodka').every((x: any) => jde(x) === ma),
    `porucha, nářadí ${kde}: ${o.map((x: any) => x.cs + ' ' + jde(x))}`
  );
  naCeste(null);
}
// ═════════ půlnoc na silnici: vůz, kterým se jede, nemrzne; ten doma ano ═════════
for (const jede of ['uaz', 'zil'])
  for (const nafta of [0, 10]) {
    const { G } = nova('jakutsk', 4242);
    S.rod = 'sever';
    S.t = 1440 * 29 + 1430;
    const a = auto(jede, 'a1', 'jakutsk'),
      b = auto('uaz', 'b1', 'jakutsk');
    S.auta = [a, b];
    S.inv = nafta ? [kusy('ropa', nafta), kusy('kanystr', nafta)] : [];
    naCeste({ auto: a, cs: '', ic: '', kam: 'jakutsk~z.aldan.0', den: 2 });
    const N: string[] = [],
      pred = suma(S.inv);
    rano(G, N, bez);
    naCeste(null);
    over(a.st === 100 && b.st < 100, `${jede} na cestě o půlnoci: stav ${a.st}, doma ${b.st}`);
    over(suma(S.inv) === pred, `${jede}: vůz doma si vzal palivo z batohu na silnici`);
    a.st = b.st = 100;
    S.inv = [];
    rano(G, N, bez);
    over(a.st < 100 && b.st < 100, `${jede} doma bez paliva nezamrzl: ${a.st}, ${b.st}`);
  }
// ═════════ závora: cena po smlouvání platí i po načtení ═════════
for (const cim of [null, 'uaz'])
  for (const zavrit of [0, 1]) {
    const { G } = nova('taganrog', 4242),
      a = cim ? auto(cim, 'a1', 'taganrog') : null,
      sp: any[] = [];
    if (a) S.auta = [a];
    G.spust = (v: any) => sp.push(v);
    S.rub = 0;
    presun(G, 'rostov-na-donu');
    if (a) a.kde = S.city;
    const v = prijezd(G, a, false)!;
    over(v?.s.id === 'myto', 'u Rostova není závora: ' + v?.s.id);
    const smlouvat = v.s.o.find(o => o.cs === 'Smlouvat')!,
      cena = v.s.o[0].rub!;
    v.probehla?.();
    smlouvat.no!.fce!();
    over(sp.length === 1 && sp[0].s.id === 'myto2' && sp[0].s.o[0].rub > cena, 'po smlouvání nestoupla cena');
    const draz = sp[0].s.o[0].rub;
    if (zavrit) {
      nacti();
      G.c = S.cities[S.city];
      dovitej(G);
      over(
        sp.length === 2 && sp[1].s.id === 'myto2' && sp[1].s.o[0].rub === draz,
        `po načtení u závory ${sp[1]?.s.id} za ${sp[1]?.s.o[0].rub}, bylo ${draz}`
      );
    }
    const w = sp.at(-1);
    over(!w.s.o.some((o: any) => o.cs === 'Smlouvat'), 'podruhé se smlouvat nedá');
    w.probehla();
    over(S.cities[S.city].uv === undefined && S.cities[S.city].draz === undefined, 'vyřízená závora čeká dál');
  }
// ═════════ do čtvrti jen vozem, do kterého se vejdou všichni ═════════
for (let lidi = 0; lidi < 5; lidi++)
  for (const vozy of [['kolo'], ['uaz'], ['kolo', 'uaz'], ['kolo', 'zil', 'uaz']]) {
    const { G } = nova('leningrad', 4242);
    S.parta = Array.from({ length: lidi }, (_, i) => osoba(G, 60 + i));
    S.auta = vozy.map(t => auto(t, t, S.city));
    const j = doCastiJak(G, 'leningrad#2').find(q => q.id === 'auto')!,
      staci = vozy.some(t => AUT[t].mist > lidi);
    over(!!j && !j.ne === staci, `${lidi} s sebou, ${vozy}: ${j?.cs} „${j?.ne}“`);
    over(!staci || vozy.some(t => AUT[t].cs === j.cs && AUT[t].mist > lidi), `${lidi} s sebou: jede ${j.cs}`);
  }
// ═════════ krám a zakázky: náboje ze zásobníku patří hráči, zásoba zůstane doma ═════════
{
  const stanek = () => {
    const { G } = nova('vorkuta', 4242),
      k: any = { m: 'vorkuta', p: [0, 0, 0], l: 1, jm: 'X', b: 0, Z: [], c: {}, d: {}, t: S.t, pov: 50, D: [], dn: [0, 0, 0, 0] };
    S.kram = Object.assign(k, { den: dayN(), ch: {}, pr: {}, ob: [], dl: [] });
    return { G, k };
  };
  for (const kde of ['regál', 'sklad', 'batoh'])
    for (const z of [0, 1, 30])
      for (const zamek of [0, 1])
        for (const regal of [0, 24]) {
          const { G, k } = stanek(),
            zbran = { ...mk('samopal'), z } as St,
            L: St[] = kde === 'regál' ? k.Z : kde === 'sklad' ? S.store : S.inv;
          if (regal) k.Z.push(kusy('naboje762', regal));
          L.push(zbran);
          if (zamek) zamkni({ i: 'naboje762', n: 1 } as St);
          const o: any = { i: 'samopal', n: 1, c: 339, do: dayN() + 3, kdo: 'X', por: '' };
          k.ob.push(o);
          over(K.predejObj(G, o), `objednávka z místa ${kde} neprošla`);
          const n = (Q: St[]) => Q.reduce((q, s) => q + (s.i === 'naboje762' ? s.n : 0), 0);
          over(
            n(k.Z) === regal && n(S.store) + n(S.inv) === z,
            `${kde}, v zásobníku ${z}, na regálu ${regal}: regál ${n(k.Z)}, doma ${n(S.store) + n(S.inv)}`
          );
          over(!k.Z.some((s: St) => s.i === 'samopal') && !S.store.concat(S.inv).some(s => s.i === 'samopal'), `${kde}: zbraň zůstala`);
        }
  for (const doma of [0, 10, 20, 40])
    for (const batoh of [0, 7, 15])
      for (const necham of [0, 20]) {
        const { G, k } = stanek();
        S.store = doma ? [kusy('caj', doma)] : [];
        S.inv = batoh ? [kusy('caj', batoh)] : [];
        G.c.min = necham ? { caj: necham } : {};
        const smi = batoh + Math.max(0, doma - necham),
          z = { id: 'z', typ: 'dovoz', i: 'caj', n: 15, z: 'vorkuta', kam: 'vorkuta', do: 99, cena: 360, pok: 0, kdo: 'X', den: 1 } as Zak,
          kolik = (L: St[]) => L.reduce((a, s) => a + s.n, 0),
          t = `doma ${doma}, v batohu ${batoh}, nechat ${necham}`;
        over(naZak('caj') === smi, `${t}: odevzdat jde ${naZak('caj')}, má ${smi}`);
        const hot = predejZak(G, z);
        over(hot === smi >= 15 && kolik(S.inv) + kolik(S.store) === doma + batoh - (hot ? 15 : 0), `${t}: zakázka ${hot}`);
        over(kolik(S.store) >= Math.min(doma, necham), `${t}: zakázka sáhla na zásobu, zbylo ${kolik(S.store)}`);
        // totéž objednávka v krámě
        S.store = doma ? [kusy('caj', doma)] : [];
        S.inv = batoh ? [kusy('caj', batoh)] : [];
        const o: any = { i: 'caj', n: 15, c: 200, do: 99, kdo: 'X', por: '' };
        k.ob.push(o);
        const ob = K.predejObj(G, o);
        over(ob === smi >= 15 && kolik(S.store) >= Math.min(doma, necham), `${t}: objednávka ${ob}, doma zbylo ${kolik(S.store)}`);
      }
  // krám zůstává u svého domova: když je domov jinde, má zavřeno a zboží leží ve skladu; doma prodává
  for (const pryc of [0, 1]) {
    const { k } = stanek();
    k.Z.push(kusy('chleb', 24), kusy('caj', 24), kusy('vodka', 24));
    druhe('inta');
    if (pryc) {
      S.dom = 'inta';
      K.kramDoma();
    }
    S.t += 1440 * 4;
    const r = S.rub;
    K.behKramu();
    over(pryc ? S.rub === r : S.rub > r, `krám ${pryc ? 'po odstěhování' : 'doma'}: tržba ${S.rub - r}`);
    if (pryc) over(!S.kram && S.kramy?.vorkuta === k && !k.Z.length && has(S.store, 'chleb') >= 24, 'krám po odstěhování: zboží není ve skladu');
  }
  // co o slevě stojí na tlačítku, to se s pověstí stane; součet tržeb nezávisí na tom, po kolika kusech se prodávalo
  for (const pov of [5, 46, 80, 95, 100])
    for (const cena of [15, 30, 40, 51, 90]) {
      const { k } = stanek(),
        s = kusy('hodinky', 1);
      k.Z.push(s);
      k.pov = pov;
      const slib = K.slevaPov(k, s, 1, cena);
      K.povest(k, K.SLEVA);
      K.prodano(k, s, 1, cena);
      over(Math.abs(k.pov - pov - slib) < 1e-9, `sleva za ${cena} při pověsti ${pov}: slíbeno ${slib}, stalo se ${k.pov - pov}`);
    }
  const soucet = [1, 3, 9].map(po => {
    const { k } = stanek(),
      s = kusy('naboje9', 9);
    k.Z.push(s);
    for (let i = 0; i < 9; i += po) K.prodano(k, s, po, 2.5 * po);
    return S.stats.kramRub;
  });
  over(new Set(soucet).size === 1 && soucet[0] === 22.5, 'součet tržeb: ' + soucet);
}
// ═════════ Dálková trať: závěj koleje nespolkne a starší hra je dostane dodatečně ═════════
for (const zavej of [0, 1])
  for (const stara of [0, 1]) {
    const { G } = nova('jakutsk', 4242),
      L = poKolejich('jakutsk', 'vladivostok', false, 1.6, true)!.L,
      prvni = klicTrati(L[0], L[1]);
    S.trate = [prvni];
    if (zavej) S.zatar = [{ k: prvni, z: 'jakutsk~z.aldan.0', t: 'zavej', kr: 'jakut', od: 29, do: 42 }] as any;
    const x: any = { id: 'trat', m: 'jakutsk', f: stara ? 4 : 3, dano: {}, kam: 'vladivostok', kde: 'jakutsk' };
    S.moc.st = [x];
    S.t = 1440 * 29 + 600;
    if (stara) x.hotovo = 20;
    else x.do = dayN();
    const N: string[] = [];
    MOC.denMoci(G, N);
    const celkem = L.slice(1).filter((m, i) => opraveno(L[i], m)).length;
    over(celkem === L.length - 1, `trať, závěj ${zavej}, ${stara ? 'už hotová' : 'dostavěná dnes'}: ${celkem} z ${L.length - 1} úseků · ${N}`);
    const n = S.trate.length;
    MOC.denMoci(G, N);
    over(S.trate.length === n, 'trať se položila podruhé');
  }
// ═════════ pětiletky: nabídka se nemění pod rukama a Dálky počítají celá města ═════════
{
  nova('vorkuta', 4242);
  Object.assign(S.moc.kraje, { sever: 1, stred: 1, povolzi: 1, ukraj: 1, ural: 1 });
  const a = [...MOC.nabidka()];
  for (let i = 0; i < 6; i++) over(JSON.stringify(MOC.nabidka()) === JSON.stringify(a), 'nabídka pětiletek se sama změnila');
  over(new Set(a).size === a.length && a.length === 3, 'nabídka: ' + a);
  // navštívená jsou všechna města, jen ne všechny jejich čtvrti
  for (const c of CITIES)
    if (c.kraj !== 'moskva') (S.cities as any)[c.id] ||= { id: c.id, own: [], crew: [], sklad: [], houses: {}, base: { b: -1 } };
  // v jedné nabídce jsou tři plány: projde se tolik losování, aby na Dálky jistě došlo
  const nabizi = () => {
    let n = 0;
    for (let i = 0; i < 40; i++) {
      S.moc.nab = undefined;
      S.seed = 4242 + i;
      if (MOC.nabidka().includes('cesty')) n++;
    }
    return n;
  };
  over(!nabizi(), 'Dálky v nabídce, i když žádné neznámé město nezbývá');
  for (const c of CITIES) if (c.kraj !== 'moskva' && c.id !== 'vorkuta') delete S.cities[c.id];
  over(nabizi() > 0, 'Dálky se nenabízejí, ani když je kam jet');
}
// ═════════ stárne člověk, ne kalendář: nástupce po přesně stejných dnech, ať má vlasy jakékoliv ═════════
for (const den of [5, 51, 121, 300])
  for (const barva of [0, 1, 5, 6])
    for (const zena of [false, true]) {
      nova('vorkuta', 4242);
      S.t = 1440 * (den - 1) + 1439;
      const stary = S;
      predej(
        {
          cls: 'hornik',
          name: 'N',
          zena,
          tvar: { vousy: 'ne', cepice: 'ne', odev: 'vatnik', barva, vek: 0 },
          rod: 'sever',
          str: [],
          a: { ...S.a }
        } as any,
        stary
      );
      const G: any = { fotoZnovu: bez },
        N: string[] = [],
        od = dayN(),
        den1 = (d: number) => ((S.t = 1440 * (od + d - 1) + 5), denTvare(G, N), [S.tvar.vek || 0, S.tvar.barva ?? 1]);
      const t = `předání ${den}. den, vlasy ${barva}`;
      over(den1(1).join() === [0, barva].join(), `${t}: přes noc ${S.tvar.vek}/${S.tvar.barva}`);
      over(den1(48).join() === [0, barva].join(), `${t}: po 48 dnech ${S.tvar.vek}/${S.tvar.barva}`);
      over(den1(49)[0] === 2 && den1(118)[0] === 2 && den1(119)[0] === 3, `${t}: po letech věk ${S.tvar.vek}`);
      over(S.tvar.barva === 6, `${t}: po 119 dnech vlasy ${S.tvar.barva}`);
    }
// ═════════ výbuch: kdo padl s posledním soupeřem, ten nevyhrál ═════════
for (const hp of [1, 90])
  for (const poradi of [0, 1]) {
    const { f, postav, zapis } = boj(),
      u = postav('vlk', 3);
    S.hp = hp;
    const on = () => ((u.st = 'mrtvy'), f.foes.splice(0), f.check()),
      ja = () => (S.hp = Math.max(0, S.hp - 40));
    f.end = (t: string) => ((f.over = true), zapis.push(t));
    f.naraz(() => (poradi ? (ja(), on()) : (on(), ja())));
    over(zapis.includes('Vítězství') === hp > 40, `výbuch s ${hp} životy, pořadí ${poradi}: ${zapis}`);
  }
konec();

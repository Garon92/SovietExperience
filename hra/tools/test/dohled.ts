// Dvůr na dálku je tentýž dvůr jako doma, vozíky nic nenechají ležet, na trhu platí totéž po načtení i bez něj a kdo spí, ten nic neslyší.
import { bez, boj, druhe, konec, nacti, nova, osoba, over, pocet, presun, sestava, text, volno } from './svet';
import { Hra } from '../../src/game/base';
import { Dvur } from '../../src/game/dvur';
import { Game } from '../../src/game/game';
import { Yard, nabij } from '../../src/game/yard';
import { postav } from '../../src/game/svet';
import { dosahy } from '../../src/game/dosah';
import { prestav } from '../../src/game/tovarna';
import { dvorekZdalky, jeZdroj, kolik, kteryStroj, odhad, ubrani } from '../../src/game/obrana';
import { bezHrace } from '../../src/game/pani';
import { denneJen, denPultu, dalsiJen, jenTu, koupitJen, odeberJen, stropJen, zasobaJen } from '../../src/game/jentady';
import * as O from '../../src/game/obchod';
import * as umim from '../../src/game/umim';
import { VENKU_D } from '../../src/game/venku';
import { maNaObj, predejObj } from '../../src/game/kram';
import { samo as sam } from '../../src/game/samo';
import { pouzijVec } from '../../src/game/pouziti';
import { STAVBY, VYZKUM, REFLEKTOR } from '../../src/data/vyroba';
import { ITEMS } from '../../src/data/items';
import { Level, E_WALL } from '../../src/world/level';
import { Floor } from '../../src/world/interior';
import { S, dayN, has, kusy, mk, svoje, zamkni, jeZam } from '../../src/core/state';

const PALIVO: Record<string, string> = { kotel: 'uhli', agregat: 'ropa', teplarna: 'vorkut', turbo: 'uhli' };
/** Město s prázdným dvorem v klidném létě a druhé, kam se dá odjet. */
const dvur = () => {
  const { G } = nova('vorkuta', 171995);
  druhe('inta');
  S.vyz = VYZKUM.filter(x => !x.nek).map(x => x.id);
  S.dif = 1;
  S.t = 29 * 1440 + 22 * 60;
  G.lvl = G.city.lvl;
  G.defense = Hra.prototype.defense;
  G.dvorek = (Dvur.prototype as any).dvorek;
  Object.assign(G.yard.env, { obd: 2, spi: false, T: 20, vitr: 1, snih: false, led: false });
  G.yard.night = true;
  return G;
};
const pryc = (G: any) => {
  const c = G.c;
  G.yard.naloz();
  presun(G, 'inta');
  return dvorekZdalky(c);
};
const N: string[] = [];

(async () => {
  // ═════════ 3. až 7. odjezdem se obrana nemění: stejný proud, stejný kouř, stejná šance ═════════
  for (const k in STAVBY) over(jeZdroj(k) === (STAVBY[k as 'kotel'].kw || 0) < 0, `${k}: je to zdroj proudu, nebo ne?`);
  over(['teplarna', 'turbo', 'kotel', 'vetrnik', 'vodni', 'akumulator'].every(jeZdroj) && !jeZdroj('sirena'), 'zdroje proudu nesedí');
  for (const zdroj of ['kotel', 'agregat', 'teplarna', 'turbo'])
    for (const paliva of [0, 3, 40]) {
      const G = dvur(),
        kdo = `${zdroj}, paliva ${paliva}`;
      G.c.crew = [osoba(G, 5, { job: 'hlida', ver: 50 }), osoba(G, 6, { job: 'hlida', ver: 50 })];
      sestava(G.yard, [
        [zdroj, 0, 0, { in: paliva ? { [PALIVO[zdroj]]: paliva } : {} }],
        ['sirena', 4, 0],
        ['reflektor', 5, 0],
        ['sklad', 1, 4],
        ['sklad', 4, 4]
      ]);
      G.yard.run(1);
      const vidi = (d: any) => {
          // doma se počítá i hráč sám: tady jde jen o dvůr
          const t = odhad({ ...d, dum: 20 }, 'tisi' as any, 2);
          return [d.bezi('sirena'), d.bezi('reflektor'), d.kour > 0, t.def, ubrani(t)];
        },
        tu = vidi(G.dvorek()),
        pred = text(S),
        d = (G.yard.naloz(), presun(G, 'inta'), dvorekZdalky(S.cities.vorkuta));
      over(text(tu) === text(vidi(d)), `${kdo}: doma ${tu}, na dálku ${vidi(d)}`);
      over(tu[0] === (paliva ? 1 : 0), `${kdo}: siréna doma ${tu[0]}`);
      // zeptat se nic nestojí
      const po = text(S.cities.vorkuta);
      for (let i = 0; i < 3; i++) vidi(dvorekZdalky(S.cities.vorkuta));
      over(text(S.cities.vorkuta) === po && !!pred, `${kdo}: dotaz na obranu něco změnil`);
      const m = S.cities.vorkuta.yard!.m.find(m => m.k === zdroj)!,
        hp = m.hp;
      bezHrace(dvorekZdalky(S.cities.vorkuta), 'sever', 'vypinaci' as any, 3, false);
      over(m.hp < hp, `${kdo}: vypínači si zdroje nevšimli`);
    }
  // náklaďák nikdy neodveze, co dává proud, ať je to na dvoře jakkoli cenné
  for (const zdroj of Object.keys(STAVBY)
    .filter(jeZdroj)
    .filter(k => k !== 'vodni'))
    for (const dal of [['montaz'], ['katr', 'katr', 'katr'], ['montaz', 'katr', 'municka', 'katr']]) {
      const G = dvur(),
        Y = G.yard;
      for (let i = 0; i < 2; i++) Y.put(zdroj, ...volno(Y, zdroj)!, 0, {});
      for (const k of dal) Y.put(k, ...volno(Y, k)!, 0, {});
      const m = kteryStroj(G.c);
      over(!m || !jeZdroj(m.k), `náklaďák by odvezl ${m?.k}`);
      over(dal.length < 4 || !!m, `u ${zdroj} náklaďák nenašel nic, i když je tu ${dal}`);
      const d = pryc(G);
      for (let i = 0; i < 3; i++) bezHrace(d, 'sever', 'nakladak' as any, 3, false);
      over(S.cities.vorkuta.yard!.m.filter(q => q.k === zdroj).length === 2, `náklaďák odvezl ${zdroj}`);
    }
  // kouř: filtry, palivo i vypnutý stroj platí na dálku stejně
  for (const filtry of [true, false])
    for (const uhli of [8, 0])
      for (const vypnuto of [0, 2]) {
        const G = dvur();
        if (!filtry) S.vyz = S.vyz.filter(x => x !== 'filtry');
        const M = sestava(
          G.yard,
          Array.from({ length: 4 }, (_, j) => ['turbo', (j % 2) * 3, Math.floor(j / 2) * 3, { in: uhli ? { uhli } : {} }] as any)
        );
        for (let i = 0; i < vypnuto; i++) M[i].po = 1;
        G.yard.run(10);
        const vidi = (d: any) => [Math.round(d.kour * 10) / 10, ...['zhari', 'tisi', 'zhasinaci'].map(t => kolik(d, t as any))],
          tu = vidi(G.dvorek()),
          tam = vidi(pryc(G));
        over(text(tu) === text(tam), `kouř (filtry ${filtry}, uhlí ${uhli}, vypnuto ${vypnuto}): doma ${tu}, na dálku ${tam}`);
        over(tu[0] > 0 === uhli > 0, `kouř doma ${tu[0]} při uhlí ${uhli}`);
      }
  // hlaveň na věži a na kulometu je v odhadu znát; na věži bez lidí ne
  for (const [druh, lidi] of [
    ['vez', 1],
    ['vez', 0],
    ['kulomet', 0]
  ] as [string, number][]) {
    const G = dvur();
    G.c.crew = Array.from({ length: lidi }, (_, i) => osoba(G, 5 + i, { job: 'hlida', ver: 50 }));
    const [m] = sestava(G.yard, [
      [druh, 0, 0],
      ['sklad', 3, 3]
    ]);
    if (druh === 'kulomet') nabij(m, 'naboje9', 12);
    S.store = [kusy('hlaven', 1)];
    Object.assign(G, { can: Dvur.prototype.can, pay: Dvur.prototype.pay, yv: { spark: bez } });
    G.yard.run(1);
    const kolem = (d: any) => odhad({ ...d, dum: 20 }, 'zhari' as any, 2),
      t0 = kolem(G.dvorek());
    over(prestav(G, m, 'hl' as any), `${druh}: hlaveň nešla namontovat`);
    const t1 = kolem(G.dvorek());
    over(druh === 'vez' && !lidi ? t1.def === t0.def : t1.def > t0.def, `${druh}, lidí ${lidi}: obrana s hlavní ${t0.def} → ${t1.def}`);
    over(kolem(pryc(G)).def === t1.def, `${druh}, lidí ${lidi}: na dálku je hlaveň jinak`);
  }

  // ═════════ 22. reflektor svítí přesně tam, kam ukazuje kruh ═════════
  let svetla = 0;
  for (const n of [6, 7, 8, 9, 10, 11])
    for (const r of [0, 1]) {
      const G = dvur(),
        Y = G.yard;
      let M: any[];
      try {
        M = sestava(Y, [
          ['kulomet', 0, 0, {}, r],
          ['reflektor', n, 0],
          ['vetrnik', n, 2]
        ]);
      } catch {
        continue;
      }
      const [m, s] = M;
      Y.index();
      Y.run(1);
      const [x, z] = Y.mid(m),
        slib = !/žádný/.test(dosahy(Y, 'reflektor' as any, ...(Y.mid(s) as [number, number]), s)!.t!),
        d = Math.hypot(x - Y.mid(s)[0], z - Y.mid(s)[1]);
      over(slib === Y.dosviti(s, m) && slib === d <= REFLEKTOR.r + 1e-6, `reflektor na ${d}: slib ${slib}, dosvítí ${Y.dosviti(s, m)}`);
      over(Y.rt.get(s)?.st === 'jede', 'reflektor nejede');
      // na deset políček dostřelí jen kulomet, na který se svítí
      const cil = { side: 'zly', st: 'idle', px: x, pz: z + 10, x: m.x, z: m.z + 10 };
      G.lvl = { los: () => true, in: () => true, free: () => true };
      const mire = (Dvur.prototype as any).aimAt.call(G, m, [cil]);
      over(!!mire === slib, `reflektor na ${d} slibuje ${slib}, kulomet na 10 políček ${!!mire}`);
      svetla += +slib;
    }
  over(svetla >= 4, `světel, která dosvítí, bylo jen ${svetla}`);

  // ═════════ 17. vozíky odvezou i poslední kus ═════════
  for (const kolik of [1, 2, 3])
    for (const [k, out] of [
      ['municka', 'naboje9'],
      ['montaz', 'druzice']
    ]) {
      const G = dvur(),
        Y = G.yard;
      const [m, v] = sestava(Y, [
        [k, 0, 0],
        ['vozovna', 5, 0],
        ['vetrnik', 3, 4]
      ]);
      Y.vyber(
        m,
        Y.recs(m).findIndex((r: any) => r.out === out)
      );
      const R = Y.rec(m);
      S.store = R.in.map(([i, n]: any) => kusy(i, n * kolik));
      Y.run(R.t * kolik + 240, 1);
      const hotovo = Y.y.made[out] || 0;
      over(hotovo === kolik, `${out}: vyrobilo se ${hotovo} z ${kolik}`);
      over(m.out === 0 && has(S.store, out) >= kolik, `${out} ×${kolik}: u stroje zůstalo ${m.out}, ve skladu ${has(S.store, out)}`);
      over(!!Y.rt.get(v).vz.length, 'vozovna bez vozíků');
    }
  // dokud stroj jede, na čerstvý malý zbytek se počká a nejezdí se zbytečně
  {
    const G = dvur(),
      Y = G.yard;
    const [m, v] = sestava(Y, [
      ['municka', 0, 0],
      ['vozovna', 5, 0],
      ['vetrnik', 3, 4]
    ]);
    S.store = [kusy('ocel', 60), kusy('uhli', 60)];
    const jizdy: number[] = [];
    let vez = 0;
    for (let i = 0; i < 3000; i++) {
      Y.step(0.1);
      const ma = (Y.rt.get(v).vz || []).reduce((a: number, q: any) => a + (q.zn || 0), 0);
      if (ma && !vez) jizdy.push(ma);
      vez = ma;
    }
    const sam1 = jizdy.filter(q => q < 2).length;
    over(jizdy.length > 10 && sam1 <= 3, `vozík jezdí pro jeden kus: ${sam1} z ${jizdy.length} jízd`);
    over(m.out < 8, `u stroje leží ${m.out}`);
  }

  // ═════════ 16. co vozíky vezou domů, to načtení nepřidá přes strop ani neztratí ═════════
  for (const strop of [9, 10, 11, 20, undefined])
    for (const znovu of [false, true]) {
      const G = dvur();
      let Y: Yard = G.yard;
      const [, v] = sestava(Y, [
        ['katr', 0, 0],
        ['vozovna', 5, 0],
        ['vetrnik', 3, 4]
      ]);
      S.store = [kusy('drevo', 6), kusy('prkna', 9)];
      for (let i = 0; i < 4000 && !(Y as any).rt.get(v).vz?.some((q: any) => q.zn >= 2); i++) Y.step(0.1);
      const vsech = () => {
          const c = S.cities.vorkuta,
            y = c.yard!;
          Y.naloz();
          return (
            pocet(S.store, 'prkna') +
            (y.nv || []).reduce((a, q) => a + (q[0] === 'prkna' ? q[1] : 0), 0) +
            y.m.reduce((a, m) => a + (m.k === 'katr' ? m.out : 0), 0)
          );
        },
        prkna = vsech();
      if (strop != null) S.cities.vorkuta.lim = { prkna: strop };
      if (znovu)
        for (let i = 0; i < 3; i++) {
          Y.naloz();
          nacti();
          Object.assign(G, { c: S.cities.vorkuta, city: postav(S.cities.vorkuta, true) });
          G.yard = Y = new Yard(G.c, G.city);
          Y.index();
        }
      const kdo = `strop ${strop}, načteno ${znovu}`;
      over(pocet(S.store, 'prkna') <= Math.max(9, strop ?? 1e9), `${kdo}: ve skladu je ${pocet(S.store, 'prkna')}`);
      over(vsech() === prkna, `${kdo}: prken bylo ${prkna}, je ${vsech()}`);
      // jakmile se strop zvedne, dojede i zbytek
      delete S.cities.vorkuta.lim;
      S.store = S.store.filter(s => s.i !== 'drevo');
      Y.run(5);
      over(vsech() >= prkna, `${kdo}: po zvednutí stropu zmizela prkna`);
      Y.run(200);
      over(pocet(S.store, 'prkna') >= prkna, `${kdo}: do skladu nedojelo všechno, ${pocet(S.store, 'prkna')} z ${prkna}`);
      over(!(Y as any).uVrat.length, `${kdo}: u vrat zůstalo ležet ${text((Y as any).uVrat)}`);
    }

  // ═════════ 14. pult s krajovou věcí: nezáleží, kdy hráč koupí, ani kdy se rozsvítí ═════════
  for (const koupi of [0, 1, 5])
    for (const zmena of ['nic', 'rozsviti', 'zhasne']) {
      const { G } = nova('vorkuta', 171995);
      S.rub = 1e6;
      S.svit = zmena === 'zhasne' ? { vorkuta: dayN() } : {};
      const vse = () => zasobaJen() + pocet(S.store, jenTu());
      denPultu();
      const prvni = koupitJen(G, zasobaJen(), 'sklad' as any);
      over(prvni > 0 && zasobaJen() === 0, `první pult: koupeno ${prvni}, zbylo ${zasobaJen()}`);
      for (let i = 0; i < 3; i++) ((S.t += 1440), denPultu());
      const pred = vse();
      if (koupi) koupitJen(G, koupi, 'sklad' as any);
      over(vse() === pred, `koupě ${koupi} změnila, kolik toho je: ${pred} → ${vse()}`);
      if (zmena === 'rozsviti') S.svit = { vorkuta: dayN() };
      if (zmena === 'zhasne') S.svit = {};
      over(vse() === pred, `koupě ${koupi}, ${zmena}: hned po změně světla ${pred} → ${vse()}`);
      const za = denneJen(G.c),
        ma = zasobaJen(),
        dni = dalsiJen();
      for (let i = 0; i < dni; i++) ((S.t += 1440), denPultu());
      over(zasobaJen() > ma || ma >= stropJen(G.c), `další kus slíbený za ${dni} dní nepřišel, denně ${za}`);
    }
  // netknutý pult je pořád plný a řidič z něj bere totéž co hráč
  {
    const { G } = nova('vorkuta', 171995);
    denPultu();
    const n = zasobaJen();
    for (let i = 0; i < 12; i++) ((S.t += 1440), denPultu());
    over(zasobaJen() === n, `netknutý pult: ${n} → ${zasobaJen()}`);
    odeberJen(G.c.id, 7);
    over(zasobaJen() === n - 7 && G.c.jen!.r == null, `po řidiči zbylo ${zasobaJen()} z ${n}`);
  }

  // ═════════ 15. a 25. přetočit zboží tam a zpátky neučí a do útraty patří, co se zaplatilo ═════════
  for (const znovu of [false, true]) {
    const { G } = nova('vorkuta', 171995);
    S.dov.obc = 10;
    S.svit = { vorkuta: dayN() };
    const u0 = S.stats.koupeno || 0,
      r0 = S.rub,
      kol = [3, 1, 4, 2];
    let koupil = 0;
    for (const n of kol) koupil += O.koupit(G, 'ocel', n, 'sklad' as any);
    over(koupil === 10, `koupilo se ${koupil} ocelí`);
    over(Math.abs(r0 - S.rub - ((S.stats.koupeno || 0) - u0)) < 1e-6, `zaplaceno ${r0 - S.rub}, v zápisníku ${(S.stats.koupeno || 0) - u0}`);
    const umel = S.dov.obc;
    if (znovu) {
      nacti();
      G.c = S.cities.vorkuta;
    }
    O.prodat(
      G,
      S.store.find(s => s.i === 'ocel')!,
      10,
      'sklad' as any
    );
    over(S.dov.obc === umel, `načteno ${znovu}: přetočením ocele přibyl obchod ${umel} → ${S.dov.obc}`);
    // co se prodá navíc, to už učí, a ráno se začíná znovu
    S.store = [kusy('ocel', 30)];
    O.prodat(G, S.store[0], 20, 'sklad' as any);
    over(S.dov.obc > umel, 'poctivý prodej nic nenaučil');
    S.t += 1440;
    O.koupit(G, 'ocel', 1, 'sklad' as any);
    over(G.c.toc!.d === dayN() && Object.keys(G.c.toc!.m).length === 1, 'přetáčení si pamatuje i včerejšek');
  }
  {
    const { G } = nova('vorkuta', 171995);
    S.rub = 1e5;
    const u0 = S.stats.koupeno || 0,
      r0 = S.rub,
      n = koupitJen(G, 3, 'sklad' as any);
    over(
      n === 3 && Math.abs(r0 - S.rub - ((S.stats.koupeno || 0) - u0)) < 1e-6,
      `pult: zaplaceno ${r0 - S.rub}, v zápisníku ${(S.stats.koupeno || 0) - u0}`
    );
  }

  // ═════════ 1. vzácná nahrávka není obyčejná kazeta ═════════
  for (const poradi of [0, 1])
    for (const obycejnych of [0, 3, 4]) {
      const { G } = nova('vorkuta', 171995),
        kaz = { ...mk('kazeta', 1), u: ['ural'] },
        o: any = { i: 'kazeta', n: 4, c: 97, do: 99, kdo: 'G', por: 'l2' };
      S.kram = { m: 'vorkuta', p: [0, 0, 0], l: 1, jm: 'A', b: 0, Z: [], c: {}, d: {}, t: S.t, pov: 40, D: [], dn: [0, 0, 0, 0] } as any;
      Object.assign(S.kram as any, { den: dayN(), ch: {}, pr: {}, ob: [o], dl: [] });
      S.inv = obycejnych ? [kaz, kusy('kazeta', obycejnych)] : [kaz];
      if (poradi) S.inv.reverse();
      const kdo = `obyčejných ${obycejnych}, pořadí ${poradi}`;
      over(svoje(kaz) && !svoje(kusy('kazeta', 1)), 'nahrávka se nepozná');
      over(maNaObj(o) === obycejnych >= 4, `${kdo}: objednávka ${maNaObj(o)}`);
      const ok = predejObj(G, o);
      over(ok === obycejnych >= 4 && S.inv.some(s => s.u?.[0] === 'ural'), `${kdo}: předáno ${ok}, v batohu ${text(S.inv)}`);
    }

  // ═════════ 2. pes dostane, co není zamčené ═════════
  for (const zam of [[], ['maso'], ['tusonka'], ['maso', 'tusonka']])
    for (const ma of [['maso'], ['tusonka'], ['maso', 'tusonka']]) {
      const { G } = nova('vorkuta', 171995),
        d: any = VENKU_D.psi_bouda;
      S.inv = ma.map(i => mk(i, 1));
      for (const s of S.inv) if (zam.includes(s.i)) zamkni(s);
      const jde = ma.filter(i => !zam.includes(i)),
        ne = d.ne(G, {}),
        zamceno = S.inv.filter(jeZam).map(s => s.i);
      over(!ne === jde.length > 0, `pes: má ${ma}, zamčeno ${zam}: „${ne}“`);
      if (zamceno.length && !jde.length) over(/zamčen/.test(ne), `pes: proč ne, když je maso zamčené: „${ne}“`);
      const o = d.f(G, {});
      over(
        zamceno.every(i => pocet(S.inv, i) === 1),
        `pes snědl zamčené: ${zam}`
      );
      over(S.inv.length === ma.length - (jde.length ? 1 : 0), `pes: z ${ma} zbylo ${text(S.inv)}`);
      over((jde.length > 0 || !S.zver?.includes('pes')) && !!o.t, 'pes přišel, i když nic nedostal');
    }

  // ═════════ 18., 19. a 21. kdo spí, ten neotevře, nic si nepamatuje a mrtvého není slyšet ═════════
  for (const kdo of ['najemnik', 'dva', 'lide', 'lupici'])
    for (const [zije, spi] of [
      [2, 0],
      [2, 1],
      [2, 2],
      [1, 0],
      [1, 1],
      [0, 0]
    ]) {
      const { G } = nova('vorkuta', 171995),
        hlas: string[] = [],
        otevrel: any[] = [];
      const lvl = new Level('patro', 0, 0, 20, 7),
        d: any = { id: 'd', x: 6, z: 3, side: 'W', flat: 1, lock: 1, open: false };
      lvl.doors.push(d);
      const lide: any[] = [0, 1].map(i => ({
        id: '0/0/1/1:' + i,
        x: 8 + i,
        z: 3,
        px: 8 + i,
        pz: 3,
        side: kdo === 'lupici' ? 'zly' : 'klid',
        st: i < zije ? 'klid' : 'mrtvy',
        spi: i < spi ? S.t + 90 : 0,
        path: [],
        t: 0,
        foe: { id: kdo },
        a: { look: { kind: 'najemnik' }, h: 1 },
        goto: (p: any) => otevrel.push([i, p]),
        face: bez,
        play: bez
      }));
      Object.assign(G, {
        lvl,
        units: lide,
        floor: { b: { id: 0 }, sec: 0, f: 1, y: 0, flat: () => ({}), room: () => ({ flat: 1 }), rooms: [{ flat: 1, cells: [[9, 4]] }] },
        house: () => ({ klid: 90 }),
        occ: () => kdo,
        occu: () => false,
        rule: () => false,
        calm: bez,
        setDoor: (q: any, o: boolean) => (q.open = o)
      });
      G.ui.float = (_: any, t: string) => hlas.push(t);
      const uvod = `${kdo}, žije ${zije}, spí ${spi}`,
        sl = umim.kdoTam(G, d);
      over(!zije === (sl === 'nikdo'), `${uvod}: sluch hlásí „${sl}“`);
      over(/spí/.test(sl) === (zije > 0 && spi >= zije), `${uvod}: sluch hlásí „${sl}“`);
      if (zije === 1) over(!/dva|zloději|lidé/.test(sl), `${uvod}: sluch počítá mrtvé: „${sl}“`);
      let r = '';
      for (let i = 0; i < 12 && r !== 'otevreno'; i++) r = (await G.doorDo(d, 'zvonit')) as string;
      const vzhuru = zije > spi;
      if (!vzhuru) over(r === (zije ? 'spi' : 'nikdo') && d.lock === 1 && !d.open && !otevrel.length, `${uvod}: na zaklepání ${r}, zámek ${d.lock}`);
      else if (kdo !== 'lupici') {
        over(r === 'otevreno' && d.open, `${uvod}: neotevřel ani napodvanácté, ${r}`);
        over(
          otevrel.every(q => q[0] >= spi),
          `${uvod}: ke dveřím šel ten, kdo spí`
        );
      } else over(r === 'nekdo' && d.lock === 1, `${uvod}: na zaklepání ${r}`);
      // budík: spáč se neotočí ani po probuzení
      G.lure();
      lide.forEach((u, i) => over(!!u.lure === (i < zije && i >= spi), `${uvod}: ${i}. na budík ${u.lure}`));
      N.push(r);
    }
  over(N.includes('spi') && N.includes('otevreno') && N.includes('nikdo'), 'klepání nevyzkoušelo všechno');
  {
    // kdo usnul s budíkem v hlavě, ten ho zapomene
    const { G } = nova('vorkuta', 171995),
      u: any = { st: 'bloudi', spi: S.t + 60, lure: [3, 3], path: [[1, 1]], x: 1, z: 1 };
    G.sees = () => true;
    (Game.prototype as any).idle.call(G, u, 0.1);
    over(!u.lure && !u.path.length, 'spáč si pamatuje, kde zvonil budík');
  }

  // ═════════ 20. hudba pod městem nechá dům nahoře být ═════════
  for (const kde of ['stola', 'metro', 'sklep', 'patro'])
    for (const krat of [1, 2]) {
      const { G } = nova('vorkuta', 171995),
        klid: number[] = [],
        P: Record<string, any> = {
          stola: { b: { id: 2, podz: {} }, sec: 0, f: -2 },
          metro: { b: { id: 2, stanic: 1 }, sec: 0, f: -2 },
          sklep: { b: { id: 2 }, sec: 0, f: -1 },
          patro: { b: { id: 2 }, sec: 0, f: 3 }
        };
      G.calm = (n: number) => klid.push(n);
      S.inv = [mk('kytara', 1)];
      G.floor = P[kde];
      for (let i = 0; i < krat; i++) pouzijVec(G, S.inv[0]);
      const dole = klid.length;
      G.floor = { ...P.patro, f: 0 };
      pouzijVec(G, S.inv[0]);
      const pod = kde === 'stola' || kde === 'metro';
      over(dole === (pod ? 0 : 1), `${kde}: hudba uklidnila dům ${dole}×`);
      over(klid.length === 1, `${kde}, zahráno ${krat}×: nahoře to ${klid.length === dole ? 'neplatilo' : 'platilo podruhé'}`);
    }

  // ═════════ 8. až 13. a 23. boj ═════════
  const mriz = () => {
    const B = boj(),
      { G, f } = B;
    G.lvl = new Level('patro', 0, 0, 24, 12);
    Object.assign(f, { calc: bez, busy: false, over: false, my: true, ap: 9, done: bez, check: bez, after: bez });
    G.naDosah = () => false;
    G.klidny = () => false;
    return B;
  };
  // 8. zvednout parťáka jde, jen když má kde stát
  for (const obsadil of ['nikdo', 'souper', 'hrac', 'vsude']) {
    const { G, f, postav: P, parta } = mriz(),
      v = parta(4, 3);
    G.units.push(v, G.me);
    v.at = (x: number, z: number) => Object.assign(v, { x, z });
    Object.assign(v, { st: 'mrtvy', hp: 0 });
    f.mates = [];
    f.down = [v];
    Object.assign(G.me, { x: 3, z: 3 });
    if (obsadil === 'souper' || obsadil === 'vsude') P('rvac', 4, 3);
    if (obsadil === 'hrac') Object.assign(G.me, { x: 4, z: 3 });
    if (obsadil === 'vsude') for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b) if (4 + a !== 3 || b) P('rvac', 4 + a, 3 + b);
    const jde = !!f.lezici(2, true);
    over(jde === (obsadil !== 'vsude') && !!f.lezici(2), `oživení, místo má ${obsadil}: jde ${jde}`);
    f.zvedni(v);
    const zivi = G.units.filter((u: any) => u.st !== 'mrtvy').map((u: any) => u.x + ',' + u.z);
    over(new Set(zivi).size === zivi.length, `oživení, místo má ${obsadil}: dva na jednom políčku`);
    over(jde ? v.st === 'klid' && f.mates.includes(v) : v.st === 'mrtvy' && f.down.includes(v), `oživení, místo má ${obsadil}: ${v.st}`);
    if (obsadil === 'nikdo') over(v.x === 4 && v.z === 3, 'oživený se přesunul, i když měl volno');
  }
  // přes nepřítele se neprojde, ani když na jeho políčku stojí parťák; přes samotného parťáka ano
  {
    const { G, f, postav: P, parta } = mriz();
    P('rvac', 5, 3);
    G.units.push(parta(5, 3), parta(7, 3));
    over(f.plno(5, 3) && f.occ(5, 3), 'dva na jednom políčku: jde projít přes nepřítele');
    over(!f.plno(7, 3) && f.occ(7, 3) && !f.plno(6, 3), 'parťák překáží');
  }
  // 9. a 10. dveře: cesta stojí, co ukazuje políčko, a zůstanou otevřené
  for (const okliku of [false, true]) {
    const { G, f } = mriz(),
      d: any = { id: 'd', x: 3, z: 3, kind: 'pokoj', lock: 0, open: false, side: 'W' };
    G.lvl.doors.push(d);
    G.floor = { b: { id: 0 }, sec: 0, f: 0, lvl: G.lvl, setDoor: Floor.prototype.setDoor };
    G.floor.setDoor(d, false);
    for (let z = 0; z < 12; z++) if (z !== 3 && (!okliku || z !== 5)) G.lvl.setEdge(3, z, 'W', E_WALL);
    Object.assign(G.me, { x: 2, z: 3 });
    G.c.doors.d = 2;
    const c = f.cesta([4, 4]);
    over(!!c && text(c) === '[[3,3],[4,4]]', `cesta dveřmi, oklika ${okliku}: ${text(c)}`);
    // otevřenými se jde stejně
    G.floor.setDoor(d, true);
    over(text(f.cesta([4, 4])) === text(c), 'otevřené dveře změnily cestu');
    G.floor.setDoor(d, false);
    f.otevri(d);
    over(d.open && G.c.doors.d === 1, `dveře otevřené v boji: ${d.open}, v zápisu ${G.c.doors.d}`);
  }
  // 11. nabíjí se, jen když z toho bude rána
  for (const zbran of ['samopal', 'ppsh', 'kulomet', 'pistole', 'sks'])
    for (const v of [0, 1])
      for (const n of [0, 1, 2, 9]) {
        const { f, postav: P } = mriz(),
          D: any = ITEMS[zbran];
        S.eq = { zbran: { ...mk(zbran, 1), z: v } } as any;
        S.inv = n ? [kusy(D.ammo, n)] : [];
        P('vojak', 6);
        const staci = v + (D.mag ? n : 0) >= (D.use || 1),
          w = S.eq.zbran!;
        over(f.maNaRanu(w) === staci, `${zbran}, v zásobníku ${v}, v batohu ${n}: na ránu ${f.maNaRanu(w)}`);
        over(!!f.w() === staci || !D.ammo, `${zbran} ${v}+${n}: v ruce ${f.w()?.i}`);
        f.ap = 5;
        const k = f.coKlik(f.foes[0]);
        if (!staci) over(!/nabiješ/.test(k), `${zbran} ${v}+${n}: klik slibuje „${k}“`);
      }
  for (const n of [0, 1, 12]) {
    // sám sáhne po pistoli, která střílí, místo aby cpal poslední náboj do samopalu
    const { G, f, postav: P } = mriz();
    S.eq = { zbran: { ...mk('samopal', 1), z: 0, o: 0 }, zbran2: { ...mk('pistole', 1), z: 8, o: 0 } } as any;
    S.inv = n ? [kusy(ITEMS.samopal.ammo!, n)] : [];
    G.floor = { b: { id: 0 }, sec: 0, f: 0, lamps: [{ int: 1 }] };
    P('vojak', 6);
    f.ap = 5;
    f.sam = true;
    f.blow = bez;
    let hotovo = false;
    f.done = () => (hotovo = true);
    for (let i = 0; i < 4 && f.ap >= 1 && !hotovo; i++) {
      await sam(f);
      // krok běží na pozadí: než přijde další, musí doběhnout
      for (let k = 0; k < 400 && f.krokuje; k++) await new Promise(r => setTimeout(r, 2));
    }
    over(
      n < 3 ? S.hold === 'zbran2' && S.eq.zbran2!.z! < 8 && !S.eq.zbran!.z : S.hold === 'zbran',
      `sám s ${n} náboji: drží ${S.hold}, pistole ${S.eq.zbran2!.z}`
    );
  }
  // 12. svářečské brýle fungují stejně hráči i parťákovi
  for (const ma of [false, true])
    for (const odkud of ['svetlice', 'zare']) {
      const { f, postav: P, parta } = mriz(),
        u = P(odkud === 'zare' ? 'hlasatel' : 'paserak', 6),
        v = parta(3, 3);
      f.ef.zar = f.ef.kour = bez;
      f.fx = (q: any, k: string, n: number) => (q.fx[k] = n);
      S.eq = ma ? ({ oblicej: mk('svarbryle', 1) } as any) : {};
      v.crew.eq = ma ? { oblicej: mk('svarbryle', 1) } : {};
      f.G.me.fx = {};
      if (odkud === 'zare') await f.zazari(u);
      else await f.dopad(ITEMS.svetlice, 2, 3, u);
      over(!!f.G.me.fx.oslepen === !ma, `${odkud}, brýle ${ma}: hráč ${text(f.G.me.fx)}`);
      over(!!v.fx.oslepen === !ma, `${odkud}, brýle ${ma}: parťák ${text(v.fx)}`);
    }
  // 13. „Zouvat se!“: pancíř zmizí i proti výbuchu, a náznak rány ukazuje totéž
  for (const boty of [true, false]) {
    const { f, postav: P } = mriz(),
      u = P('sef_ural', 6);
    u.rad = 'zout';
    S.boots = true;
    f.hazi = mk('granat', 1);
    const obuty = f.ranaHodu(u)!;
    S.boots = boty;
    const r = f.ranaHodu(u)!;
    over(boty ? text(r) === text(obuty) : r[0] > obuty[0] * 1.5, `granát, boty ${boty}: ${obuty} → ${r}`);
    over(f.holyPancir(u) === (boty ? u.foe.arm + 1 : 0), `pancíř, boty ${boty}: ${f.holyPancir(u)}`);
    const jiny = P('vojak', 8);
    over(f.holyPancir(jiny) === jiny.foe.arm + 1, 'vyzutí ubralo pancíř i jiným');
  }
  // 23. varování před vlastní ranou platí přesně tam, kam výbuch dosáhne
  for (let x = 2; x < 9; x++)
    for (let z = 3; z < 9; z++)
      for (const zed of [false, true]) {
        const { G, f } = mriz();
        Object.assign(G.me, { x: 2, z: 3, st: 'klid' });
        if (zed) for (let q = 0; q < 12; q++) G.lvl.setEdge(4, q, 'W', E_WALL);
        const zasah: any[] = [];
        f.ef.vybuch = f.ef.ohen = bez;
        f.ranEm = bez;
        G.hurt = (n: number) => zasah.push(n);
        f.harm = bez;
        const R = f.dosahHodu(ITEMS.granat),
          rika = f.dopadneNa(x, z, G.me, R),
          ma = Math.hypot(x - 2, z - 3) <= R && !(zed && x >= 4);
        over(rika === ma, `výbuch na ${x},${z}, zeď ${zed}: varuje ${rika}, dosáhne ${ma}`);
      }
  konec();
})();

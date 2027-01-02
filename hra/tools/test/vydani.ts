// Zítřejší noviny: dva výtisky ve dvou domech jednoho města, okno, kterým se liší, a co se stane, když se rozsvítí.
// A k tomu: žádný výjev se ve městě neopakuje a co hráč jednou viděl, to na patře zůstane.
import { over, konec, nova } from './svet';
import { S, dayN } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { Floor } from '../../src/world/interior';
import { jeByty, jeDum, obytny } from '../../src/world/domy';
import { fk, hk } from '../../src/game/klice';
import { uvidelVyjev } from '../../src/game/vyjevy';
import { maVchod } from '../../src/game/adresa';
import { Hra } from '../../src/game/base';
import * as V from '../../src/game/vydani';
import { strana } from '../../src/ui/vydani';
import { skorapka } from '../../src/world/domy3d';

const verejne = (G: any) =>
  G.city.blds.filter((b: any) => !obytny(b) && !jeByty(b) && !jeDum(b) && b.vez == null && b.stanic == null && V.S_NOVINAMI.has(b.kind));
/** Hráč přijde do patra a projde všechny místnosti. */
const vejdi = (G: any, b: any, s: number, f: number): any => {
  const F: any = new Floor(b, s, f, G.c.seed, { kraj: G.c.kraj, ...G.svetlaPatra(b.id, s, f) } as any);
  V.zapisVyjev(G.c, F);
  G.c.houses[hk(b.id, s)] ||= { klid: 50, rules: [] };
  G.floor = F;
  G.mode = 'volno';
  for (const R of F.rooms) uvidelVyjev(G, R);
  return F;
};
// okna do ulice si drží obraz města, ve zkoušce se dopočítají z patra
const sOkny = (G: any) => {
  G.view = {
    shells: G.city.blds.filter(obytny).map((b: any) => ({
      b,
      wins: b.tpl.flatMap((_: any, sec: number) =>
        Array.from({ length: b.floors }, (_q, floor) => floor).flatMap(floor => {
          const F: any = new Floor(b, sec, floor, G.c.seed, {} as any),
            l = F.lvl,
            o: any[] = [];
          for (let x = l.ox; x < l.ox + l.w; x++) {
            const R = F.room(x, l.oz + l.h - 1);
            if (R?.flat) o.push({ b: b.id, sec, floor, flat: R.flat, x: x + 0.5, z: l.oz + l.h, n: 0, w: 1.4, h: 1.4 });
          }
          F.dispose();
          return o;
        })
      )
    }))
  };
};
// stejná okna jako ve hře: každý dům si je spočítá, až když se na ně někdo zeptá
const sUlici = (G: any) =>
  (G.view = {
    shells: G.city.blds.filter(obytny).map((b: any) => ({
      b,
      get wins() {
        return skorapka(b).wins;
      }
    }))
  });
let cele = 0,
  mest = 0,
  marne = 0;
const IDS = Object.keys(MESTO).filter((_, i) => i % 23 === 3);
for (const id of IDS) {
  const { G } = nova(id, 31) as any,
    B = verejne(G);
  mest++;
  S.t = 1440 * 6 + 600;
  delete (S as any).vyd;
  sUlici(G);
  const byly = new Map<string, string>();
  for (const [b, s] of B.flatMap((b: any) => b.tpl.map((_: any, s: number) => [b, s])).filter(([b, s]: any) => maVchod(G, hk(b.id, s))))
    for (let f = 0; f < (b.top?.[s] ?? b.floors); f++) {
      let F: any;
      try {
        F = vejdi(G, b, s, f);
      } catch {
        continue;
      }
      const i = F.vyjev?.v.i;
      if (i) {
        over(!byly.has(i), `${id}: výjev ${i} je ve městě jen jednou`);
        byly.set(i, F.lvl.id);
        // podruhé na témže patře stojí totéž
        const Z = vejdi(G, b, s, f);
        over(
          Z.vyjev?.v.i === i && Z.vyjev.room === F.vyjev.room,
          `${id}: výjev ${i} na patře zůstal (${Z.vyjev?.v.i} ${F.vyjev.room}>${Z.vyjev?.room})`
        );
        Z.dispose();
      }
      F.dispose();
    }
  if (byly.has('zpravy2')) {
    cele++;
    over(S.vyd!.m === id && S.vyd!.a === byly.get('zpravy') && S.vyd!.b === byly.get('zpravy2'), `${id}: příběh ví, kde oba výtisky jsou`);
    over(S.vyd!.a.split('/')[0] !== S.vyd!.b!.split('/')[0], `${id}: výtisky nejsou v jednom domě`);
  }
  // kde příběh začne, tam se dá dojít až do konce; jinde zůstanou nanejvýš divné noviny a počká na jiné město
  over(byly.has('zpravy2') === !!S.vyd && (!S.vyd || byly.has('zpravy')), `${id}: první výtisk ${byly.get('zpravy')}, druhý ${byly.get('zpravy2')}`);
  if (S.vyd) {
    const o = S.vyd.o!;
    over(!!o && !!S.vyd.p, `${id}: není kde rozsvítit`);
    over(G.occ(...(o.split('/').map(Number) as [number, number, number, number])) === 'nic', `${id}: byt s oknem není prázdný`);
    over(V.oknoVydani(G) === o, `${id}: okno se při čtení změnilo`);
    // dokud příběh čeká, nikdo jiný se tam nenastěhuje a dopis tam nepřijde
    const zbyde = (co: string) => {
      const L = Object.assign(G, {
        volneByty: (Hra.prototype as any).volneByty,
        kamPosila: (Hra.prototype as any).kamPosila,
        kterykoliByt: (Hra.prototype as any).kterykoliByt,
        spotFlat: () => o
      }).volneByty(new Set()) as string[];
      over(L.length > 20 && !L.includes(o), `${id}: ${co}: byt s oknem se nabízí k nastěhování (${L.length})`);
      for (const dum of [+o.split('/')[0], -1]) over((Hra.prototype as any).volnyByt.call(G, dum) !== o, `${id}: ${co}: dopis jde do bytu s oknem`);
    };
    for (const k of [0, 1, 2] as const) ((S.vyd.k = k as any), zbyde('krok ' + k));
    S.vyd.k = 0 as any;
  } else marne++;
}
console.log(`příběh v ${cele} z ${mest} měst, jinde nezačal ${marne}×`);
over(cele >= mest * 0.5, `druhý výtisk se najde ve většině měst: ${cele} z ${mest}`);
// příběh, který kdysi začal tam, kde se rozsvítit nedá, se po přečtení pustí a začne jinde
{
  const { G } = nova('tula', 31) as any;
  G.view = { shells: [] };
  S.vyd = { m: 'tula', a: '1/0/0', r: 0, k: 0 };
  over(V.oknoVydani(G) === undefined && !S.vyd, 'nedokončitelný příběh drží město dál');
}
// celý příběh, v obou pořadích čtení
for (const poradi of [
  [1, 2],
  [2, 1]
] as const) {
  const { G, zpravy } = nova('magnitogorsk', 42) as any,
    B = verejne(G);
  S.t = 1440 * 6 + 600;
  delete (S as any).vyd;
  sOkny(G);
  G.occ = (b: number, s: number, f: number, n: number) => G.occZaklad?.(b, s, f, n) ?? 'nic';
  for (const b of B) for (let f = 0; f < b.floors; f++) if (!S.vyd?.b) vejdi(G, b, 0, f).dispose();
  over(!!S.vyd?.b, 'oba výtisky jsou ve městě');
  const Y = S.vyd!;
  V.cetl(poradi[0]);
  over(Y.k === 0 && Y.r === poradi[0], 'po jednom výtisku se ještě nic neví');
  over(!V.svitiVyd(G.c, Y.o || ''), 'okno nesvítí samo');
  V.cetl(poradi[1]);
  const o = V.oknoVydani(G)!;
  over(!!o && !!Y.p, 'je kde rozsvítit');
  over(V.oknoVydani(G) === o, 'okno se nemění');
  const [b, s, f, n] = o.split('/').map(Number);
  over(G.occ(b, s, f, n) === 'nic' && !G.c.own.includes(o), 'byt je prázdný a není hráčův');
  over(!V.svickaVydani(G.c, b, s, f), 'svíčka za oknem čeká, až hráč ví které');
  V.naselOkno(G);
  V.naselOkno(G);
  over(Y.k === 1 && G.c.tips.filter((t: any) => t.key === o).length === 1, 'okno je na plánu, jednou');
  const F = vejdi(G, G.city.blds[b], s, f),
    sv = F.puts.filter((p: any) => p.k === 'svicka');
  over(sv.length === 1 && !sv[0].on && F.rooms[sv[0].room].flat === n, 'v bytě stojí zhaslá svíčka');
  over(!F.lvl.free(Y.p![0], Y.p![1]), 'svíčka stojí pevně na okně');
  const od = F.up?.at || F.down?.at;
  for (const d of F.lvl.doors) {
    F.setDoor(d, G.c.doors[d.id] === 1);
    if (d.kind === 'byt') over(d.flat !== n || d.open, 'dveře toho bytu zůstaly otevřené');
  }
  over(
    F.room(Y.p![0], Y.p![1]).cells.some(
      (c: any) => Math.hypot(c[0] - Y.p![0], c[1] - Y.p![1]) < 2 && F.lvl.free(...c) && F.lvl.mine(() => F.lvl.path(od, c, { shut: true })) != null
    ),
    'dá se k ní dojít'
  );
  F.dispose();
  Y.k = 2;
  Y.d = dayN();
  over(V.svitiVyd(G.c, o) && !V.svitiVyd(G.c, fk(b, s, f, 3 - n)), 'z ulice svítí právě to okno');
  over(V.svickaVydani(G.c, b, s, f)?.on === true, 'svíčka hoří i po návratu');
  {
    const Z = new Floor(G.city.blds[b], s, f, G.c.seed, { svicka: V.svickaVydani(G.c, b, s, f), svetlo: () => undefined } as any) as any;
    over(
      Z.puts.some((p: any) => p.k === 'svicka' && p.on) && Z.lamps.some((l: any) => Math.hypot(l.x - Y.p![3], l.z - Y.p![4]) < 1),
      'svíčka opravdu svítí'
    );
    Z.dispose();
  }
  const N: string[] = [];
  G.isHome = () => true;
  V.denVydani(G, N);
  over(!N.length && Y.k === 2, 'týž den se nic nestane');
  S.t += 1440;
  G.isHome = () => false;
  V.denVydani(G, N);
  over(!N.length, 'kdo není doma, nic neslyší');
  S.t += 1440;
  G.isHome = () => true;
  V.denVydani(G, N);
  V.denVydani(G, N);
  over(N.length === 1 && (Y.k as number) === 3, 'ráno doma něco zašustí, jednou');
  // poslední výtisk si přečte ve vlaku i v jiném městě, kde ten dům nestojí: na fotce je pořád on a okno svítí
  const B0 = G.city.blds[b],
    oken = B0.tpl.reduce((a: number, _: any, i: number) => a + 2 * (B0.top?.[i] ?? B0.floors), 0),
    tisk = (n: 1 | 2 | 3) => strana(n, o, false),
    doma = tisk(3),
    mesto = G.city;
  over(doma.split('class="vok"').length - 1 === oken, `na fotce je ${doma.split('class="vok"').length - 1} oken z ${oken}`);
  over(doma.split('#f6efd6').length === 2 && tisk(1).split('#f6efd6').length === 1, 'okno svítí jen tam, kde má');
  for (const jinde of [nova('vorkuta', 42).G.city, { blds: [] }, { blds: [{ floors: 1 }] }]) {
    S.vyd = Y;
    G.city = jinde as any;
    over(V.oknoVydani(G) === o && tisk(3) === doma, 'jinde je na fotce jiný dům');
  }
  // a kdo má rozečteno ze starší verze, ten ji dočte taky
  const v0 = Y.v;
  delete Y.v;
  over(tisk(3).split('#f6efd6').length === 2, 'bez uloženého domu fotka spadne nebo nesvítí');
  Y.v = v0;
  G.city = mesto;
  const ma = S.inv.filter(q => q.i === 'noviny').reduce((a, q) => a + q.n, 0);
  V.cetl(3);
  V.cetl(3);
  over((Y.k as number) === 4 && S.inv.filter(q => q.i === 'noviny').reduce((a, q) => a + q.n, 0) === ma + 1, 'noviny si hráč vezme jednou');
  over(V.svitiVyd(G.c, o), 'okno svítí napořád');
  void zpravy;
}
konec();

// Co hra říká před kliknutím, to se po kliknutí stane: kolik se vejde do vozu, čím se bude svítit po „Obléct lepší“
// a jak bude vypadat kus nábytku, který má hráč v ruce.
import { GB } from '../../src/render/geo';
import { AUT } from '../../src/data/auta';
import { STATIONS } from '../../src/data/rules';
import { UTULNE } from '../../src/data/nabytek';
import { ITEMS } from '../../src/data/items';
import * as C from '../../src/core/state';
import { has, kusy, mk, S } from '../../src/core/state';
import * as O from '../../src/game/obchod';
import { kolikVyloz, vyloz } from '../../src/game/veci';
import { stupenVRuce } from '../../src/game/zarid';
import { addProp, PROPS, type PropKind } from '../../src/world/props';
import { coObleci } from '../../src/ui/porovnej';
import { auto, konec, nova, over } from './svet';

// ═════════ do vozu: slíbené a naložené, sklad, batoh i vůz do vozu, a smíšený náklad, kde první druh vyčerpá místo ═════════
let pokusu = 0,
  castecne = 0;
{
  nova('vorkuta', 777);
  S.umi = [...new Set([...S.umi, 'rizLet'])];
  const DRUHY = Object.keys(AUT).filter(t => (AUT[t].bedny || 0) > 0);
  for (const t of DRUHY)
    for (const volno of [0, 0.4, 1, 2, 7])
      for (const [jak, L] of [
        ['dřevo', () => [kusy('drevo', 30)]],
        ['směs', () => [kusy('hrebiky', 40), kusy('drevo', 12), kusy('uhli', 20), kusy('kanystr', 6), mk('vatnik'), kusy('voda', 9)]]
      ] as [string, () => C.St[]][])
        for (const z of ['sklad', 'batoh', 'b'] as const) {
          const a = auto(t, 'a', S.city, {}),
            b = auto('zil', 'b', S.city, {});
          S.auta = [a, b] as never;
          const plno = Math.max(0, Math.floor((O.kapacita(a) - volno) / O.objem('uhli')));
          a.nak = plno ? [kusy('uhli', plno)] : [];
          S.store = z === 'sklad' ? L() : [];
          S.inv = z === 'batoh' ? L() : [];
          b.nak = z === 'b' ? L() : [];
          const Z = O.nakladK(z),
            n = Z.reduce((x, s) => x + s.n, 0),
            slib = kolikVyloz('a', Z, z),
            r = vyloz('a', Z, z);
          pokusu++;
          castecne += +(slib > 0 && slib < n);
          over(slib === r.dal && r.dal + r.plno === n, `${t}, volno ${volno}, ${jak} z ${z}: slíbeno ${slib}, naloženo ${r.dal} z ${n}`);
          over(O.zabira(a) <= O.kapacita(a) + 0.01 || !r.dal, `${t}: přeplněno`);
        }
  over(DRUHY.length > 12 && castecne > 60, `druhů ${DRUHY.length}, částečných naložení ${castecne} z ${pokusu}`);
}

// ═════════ světlo: prázdná lampa nic nevyřadí a benzín se do ní nalije, až když jinak potmě opravdu je ═════════
{
  nova('vorkuta', 777);
  const ZB = Object.keys(ITEMS)
      .filter(i => ITEMS[i].slot === 'zbran' && (ITEMS[i].rng || 1) > 1)
      .slice(0, 14),
    HL = Object.keys(ITEMS).filter(i => ITEMS[i].slot === 'hlava'),
    lampa = () => ({ ...mk('petrolejka'), n: 1 });
  let kombinaci = 0;
  for (const [misto, L, up] of [
    ['zbran', ZB, 'svitilna'],
    ['hlava', HL, 'celovka']
  ] as [string, string[], string][])
    for (const i of L) {
      const ob = () => {
        S.eq = { [misto]: { ...mk(i), up: [up] } } as never;
        S.inv = [];
        S.light = 80;
        S.lamp = 0;
        S.torch = true;
      };
      ob();
      if (!C.maSvetlo()) continue;
      kombinaci++;
      const jak = `${ITEMS[i].cs}: `,
        P = lampa();
      over(!coObleci(S.eq, [P]).includes(P), jak + '„Obléct lepší“ nabízí prázdnou lampu');
      S.lamp = 60;
      over(coObleci(S.eq, [P]).includes(P), jak + 'plná lampa se nenabízí');
      // i když si ji hráč připne sám
      ob();
      S.eq.svetlo = P;
      S.inv = [kusy('kanystr', 1), kusy('baterie', 1)];
      over(
        !C.jeLampa() && C.nabiti() === 80 && C.svetloZ().i === 'baterie' && !C.hori(),
        jak + `s prázdnou lampou svítí ${C.svetloZ().i} na ${C.nabiti()} %`
      );
      let r = C.svit(100);
      over(
        r.sviti && !r.novych && Math.abs(S.light - 58) < 0.01 && has(S.inv, 'kanystr') === 1,
        jak + `za 100 minut zbývá ${S.light} %, kanystrů ${has(S.inv, 'kanystr')}`
      );
      // teprve s prázdnou baterkou přijde na řadu benzín, a dolije se lampa, ne baterka
      S.light = 0;
      over(
        C.jeLampa() && C.dobijSvetlo() && (S.lamp as number) === 100 && S.light === 0 && !has(S.inv, 'kanystr'),
        jak + `kanystr dolil lampu na ${S.lamp}, baterku na ${S.light}`
      );
      over(C.hori(), jak + 'dolitá lampa nehoří');
      // lampa dohoří uprostřed cesty a svítí se dál baterkou, čas se počítá za každou zvlášť
      S.light = 50;
      S.lamp = 5.5;
      r = C.svit(200);
      over(r.sviti && !r.novych && S.lamp === 0 && Math.abs(S.light - 28) < 0.01, jak + `po 200 minutách lampa ${S.lamp}, baterka ${S.light}`);
      // bez benzínu, s náhradní baterií
      S.light = 0;
      S.inv = [kusy('baterie', 1)];
      over(C.svetloZ().i === 'baterie' && C.dobijSvetlo() && S.light === 100, jak + 'náhradní baterie zůstala ležet');
    }
  over(kombinaci > 15, `vyzkoušeno světel ${kombinaci}`);
  // samotná lampa se chová jako dřív
  S.eq = { svetlo: lampa() } as never;
  S.inv = [kusy('kanystr', 2)];
  S.lamp = 10;
  S.light = 90;
  const r = C.svit(600);
  over(
    r.sviti && r.novych === 1 && Math.abs((S.lamp as number) - (100 - (600 * 0.055 - 10))) < 0.01 && S.light === 90,
    `lampa sama: ${S.lamp}, dolito ${r.novych}×`
  );
}

// ═════════ nábytek v ruce nese svoje vylepšení, a kouřovod bez zdi vede ke stropu ═════════
{
  const { G } = nova('vorkuta', 4242),
    bodu = (k: PropKind, o: object) => {
      const g = new GB(7);
      addProp(g, k, 7919, o);
      return g.odlij().p;
    };
  let druhu = 0;
  for (const s of STATIONS) {
    const k = s.prop as PropKind;
    if (!PROPS[k] || !UTULNE) continue;
    for (const l of [1, 2, 3]) {
      G.c.stations[s.id] = l;
      const v = { k, seed: 1, stan: s.id } as never;
      over(stupenVRuce(G.c, v) === (l > 1 ? l : 0), `${PROPS[k].cs}: v ruce stupeň ${stupenVRuce(G.c, v)}, má být ${l}`);
      over(!stupenVRuce(G.c, { k, seed: 1 } as never), `${PROPS[k].cs}: obyčejný kus má vylepšení`);
    }
    druhu += +(bodu(k, { st: 3 }).length !== bodu(k, {}).length);
  }
  over(druhu >= 8, `vylepšení je vidět u ${druhu} druhů`);
  const rozsah = (o: object) => {
      const P = bodu('kamna', o);
      let y = -9,
        z = 9;
      // jen to, co je nad kamny: roura
      for (let i = 0; i < P.length; i += 3) if (P[i + 1] > 1.6) ((y = Math.max(y, P[i + 1])), (z = Math.min(z, P[i + 2])));
      return [y, z];
    },
    [yz, zz] = rozsah({}),
    [ys, zs] = rozsah({ strop: true });
  over(yz < 2.4 && zz < -0.45, `u zdi roura končí ve výšce ${yz} a ${zz}`);
  over(ys > 2.74 && ys <= 2.8 && zs > -0.3, `bez zdi roura končí ve výšce ${ys} a ${zs}`);
}
konec();

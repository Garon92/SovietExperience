// Co hra poradí, to sedí: nabitá zbraň z batohu, auto s vrakem na laně, expres se Severkou, dílna na dálku, práce bez ponku
// a kam se na trhu kupuje.
import { S, has, it, kusy, mk, type St } from '../../src/core/state';
import { AUT } from '../../src/data/auta';
import { druhVeci } from '../../src/data/dilna';
import { ITEMS } from '../../src/data/items';
import { JM } from '../../src/data/pojmenovane';
import { RECEPTY } from '../../src/data/kraft';
import { nove } from '../../src/game/cestuj';
import * as Di from '../../src/game/dilna';
import * as D from '../../src/game/doprava';
import * as X from '../../src/game/expres';
import * as K from '../../src/game/koleje';
import { kNabiti, nabijZ, nabitoV } from '../../src/game/kram';
import { vydrzi } from '../../src/game/naklad';
import * as O from '../../src/game/obchod';
import * as Z from '../../src/game/zastavky';
import { vychoziKam } from '../../src/ui/trh';
import { auto, konec, nova, over } from './svet';

// ═════════ 1. vyjmuté náboje jdou zase nabít, svěřené se nepočítají a zbraň nechaná prázdná prázdná zůstane ═════════
{
  nova('vorkuta', 4242);
  const Z1 = Object.keys(ITEMS).filter(i => ITEMS[i].slot && ITEMS[i].mag && ITEMS[i].ammo);
  over(Z1.length > 8, `zbraní se zásobníkem je jen ${Z1.length}`);
  for (const i of Z1) {
    const s = mk(i) as St,
      na = ITEMS[i].ammo!,
      mag = it(s).mag!;
    s.z = 0;
    S.inv = [s, kusy(na, 200)];
    S.store = [];
    S.zak = [];
    over(kNabiti(s, [S.inv]) === mag && !nabitoV(s), `${i}: z dvou set nábojů jde nabít ${kNabiti(s, [S.inv])} z ${mag}`);
    over(nabijZ(s, [S.inv]) === mag && s.z === mag && has(S.inv, na) === 200 - mag, `${i}: nabito ${s.z}, v batohu ${has(S.inv, na)}`);
    over(!kNabiti(s, [S.inv]), `${i}: do plného zásobníku se vejde ${kNabiti(s, [S.inv])}`);
    // málo nábojů: nabije se jen to, co je
    s.z = 0;
    S.inv = [s, kusy(na, 2)];
    over(nabijZ(s, [S.inv]) === Math.min(2, mag) && has(S.inv, na) === 2 - Math.min(2, mag), `${i}: ze dvou nábojů nabito ${s.z}`);
    // svěřené zůstanou, kde jsou; doma se vezme i ze skladu
    s.z = 0;
    S.inv = [s, kusy(na, 9)];
    S.zak = [
      { id: 'a1', typ: 'odvoz', i: na, n: 9, z: 'vorkuta', kam: 'inta', cena: 900, pok: 900, do: 99, den: 1, kdo: 'Z', u: [['batoh', 9]] }
    ] as any;
    over(!kNabiti(s, [S.inv]) && !nabijZ(s, [S.inv]) && !s.z && has(S.inv, na) === 9, `${i}: nabilo se ${s.z} svěřených nábojů`);
    S.store = [kusy(na, 1)];
    over(nabijZ(s, [S.inv, S.store]) === 1 && !has(S.store, na) && has(S.inv, na) === 9, `${i}: ze skladu nabito ${s.z}`);
  }
}

// ═════════ 2. karta auta s vrakem říká totéž co náklad a cesta ═════════
{
  const { G } = nova('vorkuta', 4242) as any;
  let n = 0;
  for (const t of Object.keys(AUT).filter(t => AUT[t].kudy === 'silnice' && AUT[t].pali))
    for (const tahne of [false, true]) {
      const a = auto(t, 'a1', 'vorkuta', { nak: [mk(AUT[t].pali![0], 10)], nad: 0 });
      S.auta = [a, auto('ziguli', 'v1', 'vorkuta', { vrak: 1, st: 10, ...(tahne ? { vlek: 'a1' } : {}) })];
      const karta = D.spotreba(t, a.up, [], D.naLane(a, a.kde) ? D.VLEK.pal : 1)[2],
        cislo = parseFloat(karta.replace(',', '.')),
        km = vydrzi(a, 'pal') / 10,
        // co auto ujede na jednotku paliva, když nemrzne
        tepla = km * D.mrazPal(a, a.kde, a.kde),
        ceka = AUT[t].pali![0] === 'kanystr' ? Math.floor(tepla + 1e-6) : 100 / tepla;
      n++;
      over(
        Math.abs(cislo - ceka) <= (AUT[t].pali![0] === 'kanystr' ? 1 : 0.51),
        `${t}, vrak ${tahne}: karta ${karta}, náklad vydrží ${ceka.toFixed(1)}`
      );
      const c = D.planCesty(G, 'inta', a);
      over(
        c.rych.some((r: any) => /lan/.test(r[0]) && r[1].includes(String(Math.round((1 - D.VLEK.v) * 100)))) === tahne || !!c.ne,
        `${t}, vrak ${tahne}: rychlost ${c.rych}`
      );
    }
  over(n > 5, `aut s vrakem zkoušeno jen ${n}`);
}

// ═════════ 3. expres: každá stanice na výběru stojí stejně jako její jízdenka, i se Severkou ═════════
for (const sever of [false, true]) {
  const { G } = nova('kirov', 4242);
  S.t = 40 * 1440 + 720;
  S.rub = 1e5;
  S.auta = [];
  S.trate = K.useky().map(u => K.klicTrati(u[0], u[1]));
  S.zast = {};
  for (const [a, b] of K.useky()) for (const z of Z.naUseku(a, b)) S.zast[z.id] = 1;
  S.vcM = 3;
  Z.pokrok();
  const nositel = JM.sever;
  over(!!nositel, 'Severka mezi jmény není');
  if (sever) S.inv.push({ ...mk(nositel.i), jm: 'sever' } as St);
  const st = Z.velka()!.L.filter(m => X.expresV(m).some(x => !x.jen));
  for (const m of st) S.cities[m] ||= nove(m);
  let n = 0;
  for (const od of st) {
    S.city = od;
    for (const v of X.expresV(od).flatMap(x => X.vystupy(od, x.kam))) {
      const c = D.planCesty(G, v.z, X.EXPRES());
      n++;
      over(
        c.jizdne === K.jizdne(D.severkou(v.km), true),
        `${od} → ${v.z}, Severka ${sever}: na výběru ${K.jizdne(D.severkou(v.km), true)}, na jízdence ${c.jizdne}`
      );
    }
  }
  over(n > 40, `expres zkoušen jen na ${n} cestách`);
  over(D.severkou(1000) === (sever ? 750 : 1000), `Severka ${sever}: z 1000 km zbylo ${D.severkou(1000)}`);
}

// ═════════ 4. připnutý recept venku říká o dílně totéž, co platí doma ═════════
{
  const { G } = nova('vorkuta', 4242) as any;
  let doma = true,
    n = 0;
  G.isHome = () => doma;
  G.c.stations = {};
  const R1 = RECEPTY.filter(r => r.st !== 'ruce' && r.lvl === 1 && !r.plan);
  for (const umi of [false, true])
    for (const r of R1) {
      S.umi = umi ? ['mecDilna'] : [];
      for (const k in S.dov) (S.dov as any)[k] = 100;
      S.inv = [];
      S.store = r.need.map(([i, k]: [string, number]) => kusy(i, k * 3));
      S.pin = r.id;
      S.pinM = 'vorkuta';
      doma = true;
      const tady = Di.uroven(G, r.st);
      doma = false;
      const venku = Di.stavHledaneho(G, r);
      n++;
      over(umi ? tady >= 1 : tady === 0, `${r.id}: doma bez stanice úroveň ${tady}, Pojízdná dílna ${umi}`);
      const stanice = Di.nepujdeDoma(G, r) !== '' && /ponk|šicí|kamna|ošetř|zbroj|varn|lab/i.test(venku.ne);
      over(umi ? !stanice : !!venku.ne || venku.C.length > 0, `${r.id}: venku „${venku.ne}“, Pojízdná dílna ${umi}`);
    }
  over(n > 60, `receptů zkoušeno jen ${n / 2}`);
}

// ═════════ 5. oprava a úprava: co nápověda jmenuje, to opravdu stačí, a nic dalšího nezamlčí ═════════
{
  const { G } = nova('vorkuta', 4242) as any;
  Object.assign(G, { isHome: () => true, floor: { b: { id: G.c.base.b }, sec: G.c.base.sec, f: G.c.base.floor } });
  S.umi = [];
  const V = Object.keys(ITEMS).filter(i => druhVeci(ITEMS[i]));
  over(V.length > 30, `upravitelných věcí je jen ${V.length}`);
  for (const i of V) {
    const s = mk(i) as St,
      rada = Di.naCem(s).toLowerCase();
    s.o = 65;
    for (const [jm, st, inv] of [
      ['šicí stroj', { sici: 1 }, []],
      ['ponk', { ponk: 1 }, []],
      ['nářadí', {}, ['naradi']]
    ] as [string, any, string[]][]) {
      G.c.stations = st;
      S.inv = [s, ...inv.map(x => mk(x))];
      over(Di.dosah(G, s) === rada.includes(jm), `${i}: ${jm} stačí ${Di.dosah(G, s)}, nápověda „${rada}“`);
    }
    G.c.stations = {};
    S.inv = [s];
    over(Di.braniOprave(G, s) === Di.NENI_KDE, `${i}: bez ničeho „${Di.braniOprave(G, s)}“`);
  }
}

// ═════════ 6. trh: kde má hráč sklad, kupuje do skladu, i když venku stojí vlak nebo náklaďák ═════════
{
  const { G } = nova('vorkuta', 4242) as any;
  for (const V of [[], ['parni'], ['uaz'], ['uaz', 'zil', 'parni']]) {
    S.auta = V.map((t, j) => auto(t, 'a' + j, 'vorkuta'));
    over(vychoziKam(G.c) === 'sklad', `doma s ${V.join(' a ') || 'ničím'}: kupuje se do ${vychoziKam(G.c)}`);
  }
  // cizí město: největší auto, bez auta batoh
  S.cities.inta ||= nove('inta');
  S.city = 'inta';
  S.store = [];
  const c = S.cities.inta;
  for (const V of [[], ['uaz'], ['uaz', 'zil']]) {
    S.auta = V.map((t, j) => auto(t, 'a' + j, 'inta'));
    const k = vychoziKam(c),
      nej = [...S.auta].sort((a: any, b: any) => O.kapacita(b) - O.kapacita(a))[0]?.id || 'batoh';
    over(k === nej, `v cizím městě s ${V.join(' a ') || 'ničím'}: kupuje se do ${k}, čeká se ${nej}`);
  }
}
konec();

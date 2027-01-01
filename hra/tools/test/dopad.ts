// Co hráč udělá, to se hned stane i kolem něj: rozsvícená věž rozsvítí ulici, náklad na zakázku nikdo doma nespotřebuje
// a konec příběhu ve sněhu platí pro tutéž věc, která na ulici stojí.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { S, add, has, kusy, mk, sviti, volne } from '../../src/core/state';
import { postav, zatemneno } from '../../src/game/svet';
import { srovnejSvetla, podleVyhlasky } from '../../src/game/svetlo';
import { sviceniMajaku } from '../../src/game/moskva-vez';
import { mos } from '../../src/game/moskva';
import { sviticiLampy } from '../../src/world/pridane';
import { SPD } from '../../src/game/units';
import * as O from '../../src/game/obchod';
import * as DV from '../../src/game/dvory';
import * as OB from '../../src/game/obyvatele';
import * as ST from '../../src/game/stanice';
import * as N from '../../src/game/naklad';
import * as DO from '../../src/game/domov';
import { proStroje, setri } from '../../src/game/yard';
import { NAVZDY, SLIDY } from '../../src/data/slidy';
import { nakonec, nech } from '../../src/game/slidy';
import { ucin } from '../../src/game/rezie';
import { VENKU_D, delat } from '../../src/game/venku';
import { Game } from '../../src/game/game';
import { ITEMS } from '../../src/data/items';
import { POHLEDY } from '../../src/data/pohlednice';
import * as PO from '../../src/game/pohlednice';
import { efekt } from '../../src/ui/pohlednice';
import { platny } from '../../src/game/domov';
import { rng } from '../../src/core/rng';
import { vlakU } from '../../src/game/souprava';
import { auto, boj, druhe, osoba, over, nova, konec, nacti, presun, sestava } from './svet';

SPD.sim = true;

// ═════════ 1. světlo: ulice hned po rozsvícení = ulice po načtení ═════════
{
  const kl = (p: any) => `${p.k}@${p.x.toFixed(1)}/${p.z.toFixed(1)}`,
    lampy = (E: any): string[] =>
      sviticiLampy(E, 0, 0)
        .filter((p: any) => !p.vl)
        .map(kl)
        .sort(),
    stejne = (G: any, kde: string) => {
      // stánky na náměstí přijdou až s lidmi: srovnávají se lampy, které tu stojí už teď
      const je = new Set(G.city.props.map(kl)),
        ted = lampy(G.city),
        znovu = lampy(postav(G.c, true)).filter(k => je.has(k));
      over(ted.join() === znovu.join(), `${kde}: hned svítí ${ted.length}, po načtení ${znovu.length}`);
      over(!!G.city.sviti === (sviti() && !zatemneno(S.city)), `${kde}: město neví, že svítí`);
      return ted.length;
    };
  let celkem = 0;
  for (let q = 1; q <= 7; q++) {
    const { G } = nova('saratov', 4242),
      id = q > 1 ? 'moskva#' + q : 'moskva';
    presun(G, id);
    G.view = { rechunk() {}, prestav() {}, chunk() {} };
    G.proudDomu = () => {};
    const pred = lampy(G.city).length;
    over(!sviti(id) && !G.city.sviti, `${id}: svítí už předem`);
    await sviceniMajaku(G, { G, c: q - 1, F: {}, d: {} } as any);
    over(mos().maj[q - 1] !== undefined && sviti(id), `${id}: maják se nerozsvítil`);
    const n = stejne(G, id);
    over(n > pred + 10, `${id}: lamp ${pred} → ${n}`);
    celkem += n;
  }
  over(celkem > 300, `v Moskvě svítí ${celkem} lamp`);
  // obyčejné město: vyhláška o zatemnění a zpátky
  for (const id of ['saratov', 'vorkuta', 'kyjev']) {
    const { G } = nova(id, 4242);
    G.view = { rechunk() {}, prestav() {}, chunk() {} };
    G.proudDomu = () => {};
    (S.svit ||= {})[id] = 1;
    srovnejSvetla(G);
    stejne(G, id + ' svítí');
    G.c.vyhl = 'tma';
    podleVyhlasky(G);
    over(!stejne(G, id + ' zatemněno'), `${id}: při zatemnění něco svítí`);
    delete G.c.vyhl;
    podleVyhlasky(G);
    over(stejne(G, id + ' odvoláno') > 10, `${id}: po odvolání se nerozsvítilo`);
  }
}

// ═════════ 2. svěřený náklad: nikdo doma na něj nesáhne, vlastní věci ano ═════════
const zak = (i: string, n: number, x: any = {}) => ({
  id: 'z' + i,
  typ: 'odvoz',
  i,
  n,
  z: 'vorkuta',
  kam: 'inta',
  do: 60,
  cena: 60,
  pok: 95,
  kdo: 'R',
  den: 1,
  ...x
});
for (const i of ['drevo', 'uhli', 'ryba', 'obili', 'naboje762', 'ropa']) {
  const { G } = nova('vorkuta', 4242),
    m = S.city;
  S.zak = [];
  S.store = [];
  add(S.store, kusy(i, 10));
  G.c.zak = [zak(i, 20)];
  over(!O.vezmiZak(G, G.c.zak[0], 'sklad'), `${i}: zakázka nejde vzít`);
  over(volne(S.store, i) === 30 && DV.drzi(S.store, i) === 20, `${i}: ve skladu ${volne(S.store, i)}, svěřeno ${DV.drzi(S.store, i)}`);
  over(proStroje(G.c, S.store, i) === 10 && DV.kPrevozu(m, i) === 10, `${i}: stroje smí ${proStroje(G.c, S.store, i)}, řidiči ${DV.kPrevozu(m, i)}`);
  // na tuhle zakázku jde svěřené i vlastní, na cizí jen vlastní
  const z = S.zak![0];
  over(O.naZak(i, z) === 30, `${i}: odevzdat jde ${O.naZak(i, z)}`);
  over(O.naZak(i) === 10, `${i}: na jinou zakázku by padlo ${O.naZak(i)}`);
  // rezerva se zásilkou nehýbe: ani jí nic neubere, ani se z ní neplní
  G.c.min = { [i]: 20 };
  const kus = i === 'naboje762' ? 5 : 1;
  over(proStroje(G.c, S.store, i) === 10 - 20 * kus, `${i}: s rezervou smí stroje ${proStroje(G.c, S.store, i)}`);
  over(O.naZak(i, z) >= 20, `${i}: s rezervou jde odevzdat ${O.naZak(i, z)}`);
  over(!!setri(G.c, i) && setri(G.c, i).includes('zakázku'), `${i}: stroj neřekne proč: ${setri(G.c, i)}`);
  G.c.min = {};
  // zásilka u sebe neblokuje vlastní věci doma
  O.presunVec('sklad', 'batoh', S.store[0], 20, true);
  over(DV.drzi(S.store, i) === 0 && proStroje(G.c, S.store, i) === 10, `${i}: s nákladem v batohu smí stroje ${proStroje(G.c, S.store, i)}`);
  over(DV.drzi(S.inv, i) === 20, `${i}: v batohu svěřeno ${DV.drzi(S.inv, i)}`);
  // a po předání je zase všechno moje
  S.zak = [];
  over(DV.drzi(S.inv, i) === 0 && proStroje(G.c, S.store, i) === 10, `${i}: po předání se pořád šetří`);
}
// dva domovy: chrání se ten sklad, kam se náklad složil
{
  const { G } = nova('vorkuta', 4242);
  presun(G, 'inta');
  const B = S.cities.inta,
    A = S.cities.vorkuta;
  A.sklad = [mk('drevo', 20)];
  B.sklad = S.store = [mk('drevo', 20)];
  S.zak = [zak('drevo', 20, { u: [['@vorkuta', 20]] })] as any;
  over(proStroje(A, A.sklad!, 'drevo') === 0, `složeno ve Vorkutě, stroje tam smí ${proStroje(A, A.sklad!, 'drevo')}`);
  over(proStroje(B, S.store, 'drevo') === 20, `v Intě je dřevo moje, stroje smí ${proStroje(B, S.store, 'drevo')}`);
}
// ať leží náklad kdekoli, všechny hromady dohromady drží přesně to, co je svěřené, a žádná ho nedrží za jinou
{
  const r = rng(77);
  for (let k = 0; k < 400; k++) {
    const { G } = k % 40 ? { G: null as any } : nova('vorkuta', 4242);
    if (G) druhe('inta');
    const n = r.int(1, 60),
      v = [auto('motorova', 'v1', r.pick(['vorkuta', 'inta']), {}), auto('kamaz', 'k1', r.pick(['vorkuta', 'inta', 'perm']), {})],
      dej = () => (r.ch(0.3) ? [] : [mk('uhli', r.int(1, 50))]);
    delete S.vlak;
    delete S.cities['vorkuta~vlak'];
    S.city = 'vorkuta';
    S.auta = v;
    S.inv = dej();
    for (const a of v) a.nak = dej();
    S.store = S.cities.vorkuta.sklad = dej();
    S.cities.inta.sklad = dej();
    // ve vlaku je sklad totéž co jeho náklad
    const jede = r.ch(0.3);
    if (jede) {
      v[0].kde = 'vorkuta';
      S.vlak = { a: 'v1' } as any;
      vlakU(v[0], 'vorkuta');
      over(S.store === v[0].nak, `rozložení ${k}: ve vlaku je sklad jeho náklad`);
    }
    // zakázka ví, kam se náklad dal, nebo to neví; něco z něj se mezitím mohlo ztratit
    const kde = r.pick(['', '@vorkuta', '@inta', 'batoh', 'v1', 'k1']);
    S.zak = [zak('uhli', n, kde ? { u: [[kde, n]] } : {})] as any;
    const H = [...DV.hromady()],
      drzi = H.map(l => DV.drzi(l, 'uhli')),
      vse = H.reduce((a, l) => a + volne(l, 'uhli'), 0),
      soucet = drzi.reduce((a, b) => a + b, 0);
    over(new Set(H).size === H.length, `rozložení ${k}: hromada je tu dvakrát`);
    over(soucet === Math.min(n, vse), `rozložení ${k}: svěřeno ${n}, po hromadách ${vse}, drží se ${drzi}`);
    // co je ve voze u hráče, to doma nechybí
    const vozy = v.reduce((a, x) => a + (x.kde === 'vorkuta' ? volne(x.nak, 'uhli') : 0), 0),
      lezi = ({ '@inta': S.cities.inta.sklad, batoh: S.inv, v1: v[0].nak, k1: v[1].nak, '@vorkuta': jede ? undefined : S.store } as any)[kde];
    // kam ho hráč dal, tam se hlídá, i kdyby jinde leželo vlastního třeba víc
    if (lezi)
      over(DV.drzi(lezi, 'uhli') === Math.min(n, volne(lezi, 'uhli')), `rozložení ${k}: složeno ${kde}, drží se tam ${DV.drzi(lezi, 'uhli')} z ${n}`);
    if (!kde && vozy >= n)
      over(
        !DV.drzi(S.cities.inta.sklad!, 'uhli') && (jede || !DV.drzi(S.store, 'uhli')),
        `rozložení ${k}: ve vozech je ${vozy} z ${n} a sklady přesto drží`
      );
    // z ruky smí jít jen to, bez čeho se zákazník obejde
    const tady = new Set(O.kamy().map(O.nakladK)),
      tuDrzi = [...tady].reduce((a, l) => a + DV.drzi(l, 'uhli'), 0);
    over(
      O.bezSverenych('uhli') === O.poRuce('uhli') - tuDrzi,
      `rozložení ${k}: prodat jde ${O.bezSverenych('uhli')}, po ruce ${O.poRuce('uhli')}, z toho svěřeno ${tuDrzi}`
    );
  }
}
// Náklad drží ten vůz, na který ho hráč vzal. Vlastní dřevo jinde ho nezastoupí, ať je kde chce, kolik chce a v jakémkoli pořadí.
for (const jinde of ['moskva', 'vorkuta'])
  for (const vlastni of [0, 15, 45, 400])
    for (const prvni of [0, 1])
      for (const kam of ['vuz', 'sklad', 'batoh']) {
        const { G } = nova('vorkuta', 4242),
          jak = `${kam}, v druhém voze (${jinde}) ${vlastni}, pořadí ${prvni}: `,
          ural = auto('ural', 'u1', 'vorkuta', {}),
          zil = auto('kamaz', 'z1', jinde, {});
        ural.nak = [];
        zil.nak = vlastni ? [kusy('drevo', vlastni)] : [];
        S.auta = prvni ? [zil, ural] : [ural, zil];
        S.store = [];
        S.inv = [];
        G.c.zak = [zak('drevo', 45, { kam: 'sverdlovsk' })];
        over(!O.vezmiZak(G, G.c.zak[0], kam === 'vuz' ? 'u1' : kam), jak + 'nejde vzít');
        if (kam === 'sklad') O.presunVec('sklad', 'u1', S.store[0], 45, true);
        if (kam === 'batoh') O.presunVec('batoh', 'u1', S.inv[0], 45, true);
        over(DV.drzi(ural.nak, 'drevo') === 45, jak + `Ural drží ${DV.drzi(ural.nak, 'drevo')}`);
        over(!N.kVylozeniN(ural) && !N.vyloz(ural) && volne(ural.nak, 'drevo') === 45, jak + `po vyložení veze ${volne(ural.nak, 'drevo')}`);
        over(O.kProdeji('u1', 'drevo', true) === 0, jak + `z Uralu se hromadně prodá ${O.kProdeji('u1', 'drevo', true)}`);
        if (jinde === 'vorkuta') over(O.kProdeji('z1', 'drevo', true) === vlastni, jak + `vlastního se prodá ${O.kProdeji('z1', 'drevo', true)}`);
        // vlastní dřevo přiložené k němu se vyloží, náklad ne
        add(ural.nak, kusy('drevo', 10));
        over(N.vyloz(ural) === 10 && volne(ural.nak, 'drevo') === 45, jak + `s vlastními deseti zbylo ${volne(ural.nak, 'drevo')}`);
        // náklad zůstal doma a hráč odjel: lidé ho nespálí a vůz ho nemá
        O.presunVec('u1', 'sklad', ural.nak[0], 45, true);
        over(DV.drzi(S.store, 'drevo') === 45 && !DV.drzi(ural.nak, 'drevo'), jak + `po složení doma drží sklad ${DV.drzi(S.store, 'drevo')}`);
        const D = S.store;
        presun(G, 'inta');
        ural.kde = 'inta';
        ural.nak = [kusy('drevo', 80)];
        over(DV.drzi(D, 'drevo') === 45 && !DV.drzi(ural.nak, 'drevo'), jak + `na cestách drží sklad doma ${DV.drzi(D, 'drevo')}`);
      }
// přendávání sem a tam: nic se neztratí, svěřené je pořád celé a hromadné vyložení na něj nesáhne
{
  const r = rng(991);
  for (let k = 0; k < 60; k++) {
    nova('vorkuta', 4242);
    const A = [auto('kamaz', 'k1', 'vorkuta', {}), auto('ural', 'u1', 'vorkuta', {})];
    A[0].nak = [kusy('uhli', r.int(1, 60))];
    A[1].nak = [];
    S.auta = A;
    S.inv = [];
    S.store = [kusy('uhli', r.int(1, 90))];
    const Z = [zak('uhli', r.int(3, 20)), zak('uhli', r.int(3, 20), { id: 'druha', typ: 'tajny' })] as any[];
    S.zak = [];
    for (const z of Z) O.vezmiZak({ ui: { hud() {} } } as any, z, r.pick(['sklad', 'k1']));
    const H = () => O.kamy().map(O.nakladK),
      vse = () => H().reduce((a, l) => a + volne(l, 'uhli'), 0),
      bylo = vse(),
      n = Z[0].n + Z[1].n;
    for (let j = 0; j < 25; j++) {
      const [z, kam] = [r.pick(O.kamy()), r.pick(O.kamy())],
        s = O.nakladK(z).find(s => s.i === 'uhli');
      if (!s) continue;
      const pred = DV.drzi(O.nakladK(z), 'uhli'),
        vl = volne(O.nakladK(z), 'uhli') - pred,
        sam = r.ch(0.5),
        m = O.presunVec(z, kam, s, r.int(1, 30), sam),
        po = DV.drzi(O.nakladK(z), 'uhli');
      // ze skladu se ručně nakládá napřed náklad, jinak odchází vlastní
      if (m)
        over(
          pred - po === (sam && z === 'sklad' ? Math.min(pred, m) : Math.max(0, m - vl)),
          `tah ${k}/${j}: ${z} → ${kam} ${m}×, svěřeného bylo ${pred}, je ${po}, vlastního ${vl}`
        );
      const drzi = H().reduce((a, l) => a + DV.drzi(l, 'uhli'), 0);
      over(vse() === bylo && drzi === n, `tah ${k}/${j}: uhlí ${vse()} z ${bylo}, drží se ${drzi} z ${n}`);
      if (drzi !== n) break;
    }
    const ve = DV.drzi(A[0].nak, 'uhli');
    N.vyloz(A[0]);
    over(DV.drzi(A[0].nak, 'uhli') === ve && volne(A[0].nak, 'uhli') >= ve, `tah ${k}: vyložení odneslo svěřené`);
  }
}
// hráč je s nákladem pryč: lidé doma jedí a topí svým a dvůr jede dál
for (const cim of ['vlak', 'kamaz', 'batoh', 'nic']) {
  const { G } = nova('vorkuta', 4242);
  S.t = 1440 * 3 + 477;
  S.store = [];
  for (const i of ['uhli', 'ryba']) add(S.store, kusy(i, 100));
  const a = auto(cim === 'vlak' ? 'motorova' : 'kamaz', 'v1', 'vorkuta', { vag: ['nakladni', 'nakladni'] });
  S.auta = [a];
  S.zak = cim === 'nic' ? [] : (['uhli', 'ryba'].map(i => zak(i, 150)) as any);
  if (cim !== 'nic') for (const i of ['uhli', 'ryba']) add(cim === 'batoh' ? S.inv : a.nak, kusy(i, 150));
  G.c.lidi = 20;
  G.c.crew = [osoba(G, 1), osoba(G, 2)];
  if (cim === 'vlak') {
    G.c.sklad = S.store;
    S.vlak = { a: 'v1' } as any;
    vlakU(a, 'vorkuta');
    over(S.store === a.nak, 've vlaku je sklad jeho náklad');
  } else {
    presun(G, 'inta');
    a.kde = 'inta';
  }
  const c = S.cities.vorkuta,
    D = c.sklad!;
  over(OB.jidloLidi(D) > 0 && OB.topivoLidi(D) > 0, `${cim}: lidé doma mají jídlo ${OB.jidloLidi(D)}, topivo ${OB.topivoLidi(D)}`);
  for (let d = 0; d < 4; d++) {
    S.t += 1440;
    DO.denDomova(G, []);
  }
  over(c.lidi === 20 && c.crew.length === 2, `${cim}: po čtyřech dnech ${c.lidi} lidí a ${c.crew.length} z party`);
  over(volne(D, 'ryba') < 100 && volne(D, 'uhli') < 100, `${cim}: doma zbylo ryb ${volne(D, 'ryba')}, uhlí ${volne(D, 'uhli')}`);
  // to, co veze, zůstane celé
  if (cim !== 'nic')
    for (const i of ['uhli', 'ryba'])
      over(volne(cim === 'batoh' ? S.inv : a.nak, i) === 150, `${cim}: ${i} dorazí jen ${volne(cim === 'batoh' ? S.inv : a.nak, i)}`);
}
// svěřené dřevo doma: dvůr bez hráče řeže to vlastní, i když pila při odjezdu stála
for (const [n, kde] of [
  [0, 'nic'],
  [300, 'sklad'],
  [300, 'vuz']
] as [number, string][])
  for (const prazdna of [false, true]) {
    const { G } = nova('saratov', 4242),
      Y = G.yard;
    S.vyz = ['pila', 'vrt', 'pole'];
    S.store = [];
    S.auta = [auto('kamaz', 'k1', 'saratov')];
    if (!prazdna) add(S.store, kusy('drevo', 6000));
    const [w, h] = Y.size('katr', 0),
      [, m] = sestava(Y, [
        ['vydej', 0, 0, { f: 'drevo' }],
        ['katr', 1, 0],
        ['sklad', 1 + w, 0],
        ['vetrnik', 1, h + 1],
        ['vetrnik', 4, h + 1]
      ] as any);
    Y.vyber(
      m,
      Math.max(
        0,
        Y.recs(m).findIndex((q: any) => q.in[0][0] === 'drevo')
      )
    );
    Y.index();
    Y.env = { vitr: 1, T: 0, led: false, snih: false, obd: 1, spi: false } as any;
    Y.run(120);
    if (prazdna) add(S.store, kusy('drevo', 6000));
    S.zak = n ? ([zak('drevo', n, { u: [['@saratov', n]], kam: 'kazan' })] as any) : [];
    if (kde === 'sklad') add(S.store, kusy('drevo', n));
    if (kde === 'vuz') add(S.auta[0].nak, kusy('drevo', n));
    presun(G, 'kazan');
    S.auta[0].kde = 'kazan';
    const D = S.cities.saratov.sklad!,
      bylo = volne(D, 'drevo');
    for (let d = 0; d < 2; d++) {
      S.t += 1440;
      DV.denDvoru(G, [], true);
    }
    over(volne(D, 'drevo') < bylo - 100, `pila ${prazdna ? 'prázdná' : 'v běhu'}, svěřeno ${n} (${kde}): za dva dny ${bylo} → ${volne(D, 'drevo')}`);
  }
// předpověď snídaně = snídaně: svěřená ryba na talíř nepatří
{
  const { G } = nova('vorkuta', 4242);
  S.store = [mk('ryba', 151)];
  S.zak = [zak('ryba', 150)] as any;
  const L = [osoba(G, 1), osoba(G, 2), osoba(G, 3)];
  over(DO.porciVeSkladu() === 1, `porcí ${DO.porciVeSkladu()}`);
  over(DO.nezbyde(G.c, L, [S.store, S.inv.filter(() => false)]) >= 1, `předpověď: nezbyde na ${DO.nezbyde(G.c, L, [S.store])}`);
}
// lidé v domě: netopí jím a nesnědí ho
for (const [i, n] of [
  ['uhli', 40],
  ['drevo', 90],
  ['ryba', 60]
] as [string, number][]) {
  const { G } = nova('vorkuta', 4242);
  G.c.lidi = 12;
  S.store = [mk(i, n)];
  const f = i === 'ryba' ? OB.jidloLidi : OB.topivoLidi;
  over(f(S.store) > 0, `${i}: bez zakázky je co brát`);
  S.zak = [zak(i, n)] as any;
  over(f(S.store) === 0, `${i}: lidé by si vzali ${f(S.store)}`);
  for (let d = 0; d < 6; d++) {
    S.t += 1440;
    OB.denLidi(G, G.c, [], () => {}, true);
  }
  over(has(S.store, i) === n, `${i}: po šesti dnech zbylo ${has(S.store, i)} z ${n}`);
  if (i === 'ryba') over(!DO.proLidi().length && !DO.porciVeSkladu(), 'parta by snídala zásilku');
  else {
    over(!ST.paliva().some(q => q[1] > 0) && ST.jenZasilka(), `${i}: kamna by ji spálila sama`);
    add(S.store, mk(i, 3));
    over(ST.paliva().find(q => q[0] === i)![1] === 3 && !ST.jenZasilka(), `${i}: vlastních je ${ST.paliva().find(q => q[0] === i)![1]}`);
  }
}
// ═════════ 3. konec příběhu ve sněhu = jedna věc na ulici: jeden obsah, jeden osud, a co má zůstat, to zůstane ═════════
{
  const stopa = (G: any, id: string, kn: number, d = 3) => {
      const en = G.city.entries[d] || G.city.entries[0],
        L = Array.from({ length: 6 }, (_, i) => [Math.floor(en.out[0]) + i * 2, Math.floor(en.out[1]) + 6]);
      S.sl = { id, c: S.city, kn, L, i: 5, od: S.t - 60, do: S.t + 600 } as any;
      G.city = postav(G.c, true);
      G.view = { rechunk() {}, prestav() {} };
      return S.sl!.id + S.sl!.od;
    },
    // zapomenuté ohně a kulisy z jiných zkoušek sem nepatří
    veci = (E: any, kl: string) => E.props.filter((p: any) => p.sl === kl && !p.off),
    bedny = (E: any, p: any) =>
      E.lvl.boxes.filter((b: any) => b.kind === p.k && Math.abs(b.x + b.w / 2 - p.x) < 1.2 && Math.abs(b.z + b.d / 2 - p.z) < 1.2);
  let konci = 0,
    trvale = 0;
  for (const m of ['vorkuta', 'saratov'])
    for (const q of SLIDY)
      for (const [kn, k] of q.kon.entries()) {
        if (!k.k) continue;
        for (const [vi, v] of k.o.entries())
          for (const vyslo of v.no ? [true, false] : [true]) {
            const { G } = nova(m, 4242),
              okna: any[] = [];
            Object.assign(G, {
              spust: (x: any) => okna.push(x),
              zapalSvicku: Game.prototype.zapalSvicku,
              dropProp: Game.prototype.dropProp,
              bezDvora: (f: any) => f(),
              poSmrti: () => false
            });
            G.view = { rechunk() {}, prestav() {}, skacej() {} };
            const kl = stopa(G, q.id, kn),
              jm = `${m} ${q.id}/${kn} „${v.cs}“ ${vyslo ? '' : 'nevyšlo'}`,
              P = veci(G.city, kl);
            konci++;
            over(P.length === 1, `${jm}: na konci stojí ${P.length} věcí`);
            if (!P[0]) continue;
            const p0 = P[0];
            over(k.k === 'hrob' || !bedny(G.city, p0).length, `${jm}: vedle příběhu jde ještě prohledat ${p0.k}`);
            over(!(VENKU_D[p0.k]?.da && delat(p0)), `${jm}: z věci jde brát mimo příběh`);
            await nakonec(G);
            over(okna.length === 1 && !S.sl && !!S.slk, `${jm}: příběh se nenabídl`);
            const o = okna[0]?.s.o[vi],
              f = vyslo ? o.ok : o.no;
            S.inv = [];
            okna[0].probehla();
            const r = ucin(G, f, {}, 'ulice'),
              puv = vyslo ? v.ok : v.no!,
              pryc = puv.konec === 'pryc';
            if (puv.give)
              over(
                r.got.some((s: any) => s.i === puv.give),
                `${jm}: slíbil ${puv.give}, dal ${r.got.map((s: any) => s.i)}`
              );
            over(veci(G.city, kl).length === +!pryc, `${jm}: po volbě stojí ${veci(G.city, kl).length}`);
            // cestou domů a zpátky, i po načtení hry
            for (let i = 0; i < 2; i++) {
              const E = postav(G.c, true),
                X = veci(E, kl);
              over(X.length === +!pryc, `${jm}: po návratu stojí ${X.length}`);
              if (X[0]) {
                over(Math.hypot(X[0].x - p0.x, X[0].z - p0.z) < 0.01, `${jm}: poposkočilo o ${X[0].x - p0.x}/${X[0].z - p0.z}`);
                over(k.k === 'hrob' || !bedny(E, X[0]).length, `${jm}: po návratu jde prohledat ${k.k}`);
                over(
                  !!X[0].on === (!!puv.svicka || p0.k === 'ohniste' ? !!X[0].on : false) && (!puv.svicka || !!X[0].on),
                  `${jm}: svíčka po návratu ${X[0].on}`
                );
              }
              nacti();
              G.c = S.cities[S.city];
            }
            S.t += 90 * 1440;
            const pozde = veci(postav(G.c, true), kl).length;
            over(pozde === +(NAVZDY.has(k.k) && !pryc), `${jm}: za tři měsíce stojí ${pozde}`);
            trvale += pozde;
          }
      }
  over(konci > 60 && trvale > 6, `konců ${konci}, napořád ${trvale}`);
  // napořád je napořád: ani třicet dalších příběhů hrob nevytlačí
  {
    const { G } = nova('saratov', 4242);
    Object.assign(G, { spust() {} });
    const kl = stopa(G, 'vlece', 1);
    await nakonec(G);
    for (let i = 0; i < 30; i++) {
      S.t += 60;
      stopa(G, 'sane', 0, 4 + (i % 9));
      await nakonec(G);
    }
    over(veci(postav(G.c, true), kl).length === 1, 'hrob vytlačily jiné příběhy');
    over(S.slz!.length < 20, `pamatuje si ${S.slz!.length} konců`);
  }
  // svíčka zapálená dřív, než hráč příběh otevřel: druhou nechce, a kdo ji zapálil v příběhu, tomu hoří hned
  {
    const { G } = nova('saratov', 4242),
      okna: any[] = [];
    Object.assign(G, { spust: (x: any) => okna.push(x), zapalSvicku: Game.prototype.zapalSvicku });
    const kl = stopa(G, 'vlece', 1);
    G.zapalSvicku(veci(G.city, kl)[0]);
    await nakonec(G);
    const v = okna[0].s.o[0];
    over(!v.da && !/Zapálit/.test(v.cs), `na hořícím hrobě chce ${v.cs} za ${JSON.stringify(v.da)}`);
  }
  // kdo příběh nechá být, ale věc viděl, tomu nezmizí; co neviděl, po tom nic nezbude
  for (const vi of [1, 0]) {
    const { G } = nova('saratov', 4242),
      kl = stopa(G, 'vlece', 1);
    if (vi) S.sl!.vi = 1;
    nech(G);
    over(veci(postav(G.c, true), kl).length === vi, `nechaný příběh, viděl ${vi}: stojí ${veci(postav(G.c, true), kl).length}`);
  }
  // lavička doma kouká na dům, kde hráč bydlí; jinde se o jeho oknech netvrdí nic
  for (const doma of [true, false]) {
    const { G } = nova('saratov', 4242),
      okna: any[] = [];
    Object.assign(G, { spust: (x: any) => okna.push(x) });
    const d = G.city.entries.findIndex((e: any) => e.b === G.c.base.b);
    if (!doma) ((G.c.own = []), (G.c.base.b = -1));
    const kl = stopa(G, 'moje', 0, d),
      p = veci(G.city, kl)[0],
      B = G.city.blds[doma ? G.c.base.b : 0],
      s = [B.x + (B.dir ? B.D : B.L) / 2 - p.x, B.z + (B.dir ? B.L : B.D) / 2 - p.z];
    await nakonec(G);
    over(/tvoje okna/.test(okna[0].s.t) === doma, `${doma ? 'doma' : 'jinde'}: ${okna[0].s.t}`);
    if (doma) over((Math.sin(p.ry) * s[0] + Math.cos(p.ry) * s[1]) / Math.hypot(s[0], s[1]) > 0.8, 'lavička kouká jinam');
  }
}

// ═════════ 4. boj: vařící voda opaří toho, koho si hráč vybral, a první rána z krytu čeká na kryt ═════════
for (const [dal, kdo] of [
  [5, 'daleko'],
  [4, 'daleko'],
  [3, 'blizko']
] as [number, string][])
  for (const vybral of [true, false]) {
    const { G, f, postav } = boj(),
      hlasky: string[] = [];
    S.cls = 'kuchar';
    G.ui.toast = (t: string) => hlasky.push(t);
    const rvac = postav('lupic', 4, 4),
      cil = postav('maroder', 2 + dal, 3),
      zasah: any[] = [];
    Object.assign(f, {
      my: true,
      ap: 9,
      cil: vybral ? cil : null,
      harm: async (u: any) => void zasah.push(u),
      fx: () => {},
      after: () => {},
      check: () => {}
    });
    G.me.x = 2;
    const v = f.naVodu();
    await f.skill();
    const jm = `voda na ${dal} polí, ${vybral ? 'vybraný' : 'bez výběru'}`;
    if (vybral && kdo === 'daleko')
      over(!zasah.length && f.ap === 9 && !f.cd && hlasky.length === 1 && !!v.ne, `${jm}: ${zasah.length} zásahů, akcí ${f.ap}, ${hlasky}`);
    else
      over(zasah[0] === (vybral ? cil : rvac) && f.ap < 9 && v.u === zasah[0], `${jm}: opařil ${zasah[0]?.foe.id}, bublina slibuje ${v.u?.foe!.id}`);
  }
for (const venku of [true, false]) {
  const { G, f, postav } = boj();
  S.umi = ['strPrvni'];
  S.inv = [kusy('naboje9', 40)];
  S.eq = { zbran: { ...mk('pistole', 1), z: 8 } } as any;
  const u = postav('maroder', 7);
  let kryt = false;
  Object.assign(f, {
    my: true,
    ap: 30,
    mycover: () => kryt,
    blow: async () => {},
    zasah: async () => {},
    after: () => {},
    check: () => {},
    opotrebuj: () => {}
  });
  G.lvl.los = () => true;
  if (venku) {
    await f.attack(u);
    over(!f.used.has('prvni'), 'výstřel mimo kryt sebral první ránu');
  }
  kryt = true;
  over(f.chance(u) === 100, `první výstřel z krytu${venku ? ' po výstřelu mimo' : ''}: ${f.chance(u)} %`);
  f.busy = false;
  f.ap = 30;
  await f.attack(u);
  over(f.used.has('prvni') && f.chance(u) < 100, `druhý výstřel z krytu: ${f.chance(u)} %`);
}

// ═════════ 5. zimomřivý: pomůže teplý kabát, ne cokoliv přes ramena ═════════
{
  const { G } = nova('vorkuta', 4242);
  S.t = 30 * 1440 + 720;
  const q: any = { id: 'v', name: 'V', dov: { mec: 60 }, ver: 60, mood: 1, lvl: 3, rysy: ['zimomrivy'], job: 'opravuje' };
  G.c.crew = [q];
  const holy = platny(q);
  for (const [i, d] of Object.entries(ITEMS)) {
    if (d.slot !== 'telo') continue;
    q.eq = { telo: mk(i, 1) };
    over(
      platny(q) > holy === DO.zahreje(q.eq.telo) && DO.zahreje(q.eq.telo) === (d.heat || 0) >= 5,
      `${i}: teplo ${d.heat}, práce ${holy} → ${platny(q)}`
    );
  }
  over(DO.zahreje(mk('kozich', 1)) && !DO.zahreje(mk('chalat', 1)) && !DO.zahreje(mk('oblek', 1)) && !DO.zahreje(), 'kožich, chalát, oblek');
}

// ═════════ 6. album říká, jak to je: kdo čeká, čeká, a kazeta bez přístroje nehraje ═════════
for (const p of POHLEDY) {
  const { G } = nova('vorkuta', 4242),
    pustil: string[] = [];
  Object.assign(G, { hrajKazetu: (k: string) => pustil.push(k), isHome: () => true });
  S.poh = { [p.id]: { t: 1 } } as any;
  S.pasky = [];
  // nikde volno: vchod nemá ani jeden opravený byt
  G.c.houses = {};
  G.c.own = [];
  const t = PO.poves(G, p.id),
    e = efekt(G, p);
  if (p.ef === 'lide') {
    const n = S.poh![p.id].l || 0;
    over(n > 0 && !e[2] && e[1].includes(String(n)) && !/Přijeli/.test(e[1]), `${p.id}: čeká ${n}, album „${e[1]}“`);
    over(PO.slysetZdi() === 0, `${p.id}: o domě píšou dřív, než přijeli`);
    delete S.poh![p.id].l;
    over(/Přijeli/.test(efekt(G, p)[1]) && PO.slysetZdi() > 0, `${p.id}: přijeli, album „${efekt(G, p)[1]}“`);
  } else if (p.ef === 'pisen') {
    over(
      !pustil.length && /kazeta/i.test(t) && /magneťák/.test(t) && /magneťák/.test(e[1]) && !e[2],
      `${p.id}: bez přístroje „${t}“, album „${e[1]}“, hrálo ${pustil}`
    );
    S.store = [mk('magnetofon', 1)];
    over(efekt(G, p)[2], `${p.id}: s přístrojem ji album nepustí`);
  } else over(e[2], `${p.id}: ${e}`);
}
konec();

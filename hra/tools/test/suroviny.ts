// Co se v kraji nedá vyrobit, to hra pozná a poradí, odkud to brát: na čem to vázne, kde toho mají dost a kolik denně dá zdejší trh.
import { konec, nova, over } from './zaklad';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { ITEMS } from '../../src/data/items';
import { MESTO } from '../../src/data/cities';
import { PORADI, STAVBY } from '../../src/data/vyroba';
import { ZBOZI, ZB } from '../../src/data/zbozi';
import { S, dayN, has } from '../../src/core/state';
import { kdyRoste, umiStavet } from '../../src/game/yard';
import { kmM } from '../../src/game/doprava';
import * as O from '../../src/game/obchod';
import { dennePribude, kdeMaji, vazne, vznikaTady, zatimNe } from '../../src/game/odjinud';
import { spocitej } from '../../src/game/planovac';
import { kdoVyrobi } from '../../src/ui/stroj';
import { radkyVyroby } from '../../src/ui/vyrabi';

const { G } = nova('jakutsk', 4242),
  kraje = (KRAJE_SVAZU as any[]).map(k => k.id || k);
/** Totéž druhou cestou: co jde udělat z ničeho, z toho další, dokud nic nepřibývá. */
function vsechno(kraj: string): Set<string> {
  const o = new Set<string>();
  for (let bylo = -1; bylo !== o.size;) {
    bylo = o.size;
    for (const k of PORADI) {
      if ((STAVBY[k]!.v?.startsWith('k_') && !umiStavet(k)) || (k === 'pole' && !kdyRoste(kraj).length)) continue;
      for (const r of STAVBY[k]!.recs || []) {
        if ((r.kr && !r.kr.includes(kraj)) || (r.v?.startsWith('k_') && !S.vyz.includes(r.v)) || !(r.h || r.in.every(([i]) => o.has(i)))) continue;
        if (r.out) o.add(r.out);
        if (r.b) o.add(r.b[0]);
      }
    }
  }
  return o;
}
const VYZ = ['vrt', 'rafinerie', 'kabelovna', 'slevarna', 'tkalcovna', 'montaz', 'elektro'];
for (const vyz of [[], VYZ, [...VYZ, 'k_zsibir', 'k_sever', 'k_asie']])
  for (const kraj of kraje) {
    S.vyz = vyz as any;
    const L = vsechno(kraj);
    for (const i in ITEMS) {
      const T = `${kraj} [${vyz.length}] ${i}`;
      over(vznikaTady(i, kraj) === L.has(i), `${T}: vzniká ${vznikaTady(i, kraj)}, má ${L.has(i)}`);
      const z = vazne(i, kraj);
      if (z) over(!L.has(z.i) && !L.has(i), `${T}: vázne prý na ${z.id}`);
      else if (ZBOZI.some(q => q.i === i)) over(L.has(i), `${T}: zboží tu nevzniká a hra neporadí`);
    }
  }
// kabel v Jakutsku: guma je z nafty a tu tam nikdo netěží. V západní Sibiři s jejím postupem ano
S.vyz = VYZ as any;
for (const [i, z] of [
  ['ropa', 'ropa'],
  ['guma', 'ropa'],
  ['kabel', 'ropa'],
  ['bakelit', 'ropa'],
  ['bavlna', 'bavlna'],
  ['latka', 'bavlna']
])
  over(vazne(i, 'jakut')?.id === z, `jakut: ${i} vázne na ${vazne(i, 'jakut')?.id}, ne na ${z}`);
over(!vazne('voda', 'jakut') && !vazne('ocel', 'jakut'), 'voda nebo ocel v Jakutsku vázne');
over(!vazne('bavlna', 'asie'), 'bavlna ve Střední Asii vázne');
S.vyz = [...VYZ, 'k_zsibir'] as any;
over(!vazne('kabel', 'zsibir') && !!vazne('kabel', 'jakut'), 'postup ze západní Sibiře: kabel tam jde, v Jakutsku ne');
over(!zatimNe('ropa', 'zsibir') && !zatimNe('ropa', 'jakut'), 'co hráč umí, to prý chce výzkum');
// bez toho postupu: v západní Sibiři to půjde po výzkumu, jinde nikdy
S.vyz = VYZ as any;
over(zatimNe('ropa', 'zsibir') && zatimNe('guma', 'zsibir') && !zatimNe('ropa', 'jakut') && !zatimNe('bavlna', 'jakut'), 'nafta před výzkumem');
for (const kraj of kraje) for (const i in ITEMS) over(!(zatimNe(i, kraj) && vznikaTady(i, kraj)), `${kraj} ${i}: zároveň vzniká i nevzniká`);

// ——— co řekne stroj ———
S.vyz = VYZ as any;
{
  const Y = G.yard;
  over(Y.c.kraj === 'jakut', 'dvůr není v Jakutsku: ' + Y.c.kraj);
  over(/nevzniká, musí se dovézt/.test(kdoVyrobi(Y, 'ropa')), 'rafinerie o naftě: ' + kdoVyrobi(Y, 'ropa'));
  over(/rafinerie, naftu ale musíš dovézt/.test(kdoVyrobi(Y, 'guma')), 'kabelovna o gumě: ' + kdoVyrobi(Y, 'guma'));
  over(!/dovézt/.test(kdoVyrobi(Y, 'ocel')), 'o oceli: ' + kdoVyrobi(Y, 'ocel'));
  // v západní Sibiři před výzkumem pošle do výzkumu, ne pryč
  Y.c.kraj = 'zsibir';
  over(/Po výzkumu to umí rafinerie/.test(kdoVyrobi(Y, 'ropa')), 'západní Sibiř o naftě: ' + kdoVyrobi(Y, 'ropa'));
  over(/naftu ale zatím musíš dovézt/.test(kdoVyrobi(Y, 'guma')), 'západní Sibiř o gumě: ' + kdoVyrobi(Y, 'guma'));
  Y.c.kraj = 'jakut';
  // plánovač: co se vozí, na to nepočítá stroje, a radí totéž co stroj
  for (const [kraj, vyz] of [
    ['jakut', VYZ],
    ['zsibir', VYZ],
    ['zsibir', [...VYZ, 'k_zsibir']],
    ['asie', VYZ]
  ] as const) {
    Y.c.kraj = kraj;
    S.vyz = vyz as any;
    for (const cil of ['kabel', 'guma', 'latka', 'vesta', 'elektronka', 'ocel'].filter(i => ITEMS[i])) {
      const P = spocitej(Y, cil, 10);
      for (const q of P.L.slice(1)) {
        const dovoz = vazne(q.i, kraj)?.i === q.i && !zatimNe(q.i, kraj);
        over(!(dovoz && q.k), `plán ${cil} ${kraj}: ${q.i} se má vozit, a počítá na ni ${q.k}`);
      }
      if (cil === 'kabel') over(P.L.some(q => q.i === 'surova') === (kraj === 'zsibir'), `plán kabelu ${kraj}: ropa z vrtu ${P.L.map(q => q.i)}`);
    }
  }
  Y.c.kraj = 'jakut';
  S.vyz = VYZ as any;
  // co stroj slíbí ve vysvětlivce, to v tomhle kraji opravdu umí, nebo řekne kde
  for (const i in ITEMS) for (const [, t] of radkyVyroby(i)) over(!/undefined|NaN/.test(t), i + ': ' + t);
}

// ——— kam pro to a kolik dá zdejší trh ———
S.t = 1440 * 20 + 600;
const E = O.svaz();
while (E.d < dayN()) E.den();
for (const doma of ['jakutsk', 'vorkuta', 'saratov', 'bratsk', 'taskent'].filter(m => MESTO[m]))
  for (const z of ZBOZI) {
    const m = kdeMaji(z, doma),
      T = `${doma} ${z.id}`;
    if (!m) continue;
    over(m.id !== doma && !!MESTO[m.id] && !m.id.includes('~'), `${T}: posílá do ${m.id}`);
    over(O.naSklade(z.i, m.id) >= z.ks * 6, `${T}: v ${m.id} toho mají jen ${O.naSklade(z.i, m.id)}`);
    over(Math.abs(m.km - kmM(doma, m.id)) < 1, `${T}: vzdálenost ${m.km}`);
    // žádné bližší s dostatkem nevynechá
    for (const c of Object.values(MESTO) as any[])
      if (!c.id.includes('~') && !c.id.includes('#') && c.id !== doma && O.ix(c.id) !== undefined && kmM(doma, c.id) < m.km - 1)
        over(O.naSklade(z.i, c.id) < z.ks * 6 || E.potrebaDne(c.id, z.id) < z.ks, `${T}: blíž je ${c.id}`);
  }
over(!!kdeMaji(ZB.ropa, 'jakutsk') && !!kdeMaji(ZB.bavlna, 'jakutsk'), 'z Jakutska neví, kam pro naftu nebo bavlnu');
// odhad dne se neprojeví v opravdové ekonomice a vyjde stejně jako ona
for (const m of ['jakutsk', 'saratov'])
  for (const id of ['ropa', 'bavlna', 'uhli']) {
    const z = ZB[id],
      pred = JSON.stringify(E.uloz()),
      odhad = dennePribude(z, m);
    over(JSON.stringify(E.uloz()) === pred, `${m} ${id}: odhad pohnul trhem`);
    over(odhad >= 0 && Number.isFinite(odhad), `${m} ${id}: odhad ${odhad}`);
    over(dennePribude(z, m) === odhad, `${m} ${id}: podruhé vyšlo jinak`);
  }
{
  const z = ZB.ropa,
    odhad = dennePribude(z, 'jakutsk'),
    k = ZBOZI.indexOf(z),
    i = O.ix('jakutsk'),
    q = i * ZBOZI.length + k;
  let koupeno = 0;
  for (let d = 0; d < 4; d++) {
    if (E.s[q] > E.u[q] * 1.2) E.zmena(i, k, E.u[q] * 1.2 - E.s[q]);
    E.den();
    koupeno += O.naSklade('ropa', 'jakutsk');
  }
  over(Math.abs(koupeno / 4 - odhad) < 1, `Jakutsk nafta: odhad ${odhad.toFixed(1)} za den, trh dal ${koupeno / 4}`);
  over(odhad < 12, 'Jakutsk má podle odhadu nafty dost: ' + odhad);
}
void has;
konec();

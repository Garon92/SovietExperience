// Co patří zákazníkovi, to hra sama nesní, nespálí ani nerozdá, a co okno slíbí o ráně, hodu nebo rozebrané výstroji, to se stane.
import '../../src/game/mesto';
import { S, add, kusy, mk } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { RECEPTY } from '../../src/data/kraft';
import { palubaKus, palubaOdhad } from '../../src/game/paluba';
import { snimSam } from '../../src/game/pouziti';
import { cimUderi, mojeRany } from '../../src/game/sila';
import * as D from '../../src/game/dilna';
import * as RZ from '../../src/game/rozhovor';
import { kdeStoji } from '../../src/game/stanice';
import { cz } from '../../src/game/obchod';
import { rng } from '../../src/core/rng';
import { novyClovek } from '../../src/game/lide';
import { boj, kolej, konec, nova, over, pocet } from './svet';

const zak = (i: string, n: number, x: any = {}) => ({ id: 'a' + i, typ: 'odvoz', i, n, kam: 'inta', pok: 900, do: 99, ...x }) as any;

// ——— 1. ve vlaku se jí a topí vlastním ———
const vlak = (L: [string, number][], Z: [string, number][]) => {
  const { G, a } = kolej('vorkuta', ['sluzba', 'jidelni']) as any;
  G.ui.vzal = () => {};
  S.inv = [];
  S.store = a.nak = L.map(([i, n]) => kusy(i, n));
  S.zak = Z.map(([i, n]) => zak(i, n));
  S.vlak = { ...(S.vlak || {}), a: a.id } as any;
  S.city = 'vorkuta~vlak';
  S.food = 20;
  S.water = 90;
  return G;
};
for (const jidlo of ['chleb', 'tusonka', 'suchary'])
  for (const moje of [0, 1, 3, 8])
    for (const ciz of [0, 2, 12]) {
      const G = vlak(
        [
          [jidlo, moje + ciz],
          ['uhli', 20]
        ],
        ciz ? [[jidlo, ciz]] : []
      );
      const odh = [S.food, S.water, S.warm, S.nrg];
      palubaOdhad(G, [['uhli', 20]])(odh);
      for (let k = 0; k < 6; k++) palubaKus(G, 1);
      const jm = `${jidlo}: moje ${moje}, svěřené ${ciz}`;
      over(pocet(S.store, jidlo) >= ciz, `${jm}: zbylo ${pocet(S.store, jidlo)}, zákazník čeká ${ciz}`);
      over(moje > 0 === S.food > 20, `${jm}: jídlo ${S.food}`);
      over(Math.abs(odh[0] - S.food) < 0.6 || moje > 3, `${jm}: odhad ${odh[0]}, doopravdy ${S.food}`);
    }
// syrové jídlo si člověk uvaří, jen když má čím topit ze svého
for (const [mojeD, cizD] of [
  [0, 20],
  [3, 20],
  [20, 0],
  [0, 0]
]) {
  const G = vlak(
      [
        ['ryba', 5],
        ['drevo', mojeD + cizD]
      ],
      cizD ? [['drevo', cizD]] : []
    ),
    ryba = S.store.find(s => s.i === 'ryba');
  G.c.stations.kamna = 1;
  const [b, sec, f] = kdeStoji(G.c, 'kamna')!.split('/').map(Number);
  Object.assign(G, { floor: { b: { id: b }, sec, f, puts: [] }, isHome: () => true });
  if (ryba) over(snimSam(G, ryba) === mojeD > 0, `syrová ryba, dřevo ${mojeD} moje a ${cizD} svěřené: sní sám ${snimSam(G, ryba)}`);
  palubaKus(G, 1);
  over(pocet(S.store, 'drevo') >= cizD, `topilo se svěřeným dřevem: zbylo ${pocet(S.store, 'drevo')} z ${cizD}`);
}

// ——— 2. dárek ze svěřeného nákladu se napřed zeptá ———
{
  const { G } = nova('vorkuta', 171995) as any;
  for (const [i, n, ciz] of [
    ['tusonka', 5, 0],
    ['tusonka', 5, 5],
    ['tusonka', 5, 4],
    ['cigarety', 3, 3],
    ['caj', 2, 2]
  ] as [string, number, number][]) {
    if (!ITEMS[i]) continue;
    S.inv = [kusy(i, n)];
    S.zak = ciz ? [zak(i, ciz)] : [];
    const u: any = { npc: { id: 'x', c: novyClovek('vorkuta/t1', rng(5), 'sever'), goods: [], rub: 50, hot: {} }, name: 'Kdosi', x: 0, z: 0 },
      M = RZ.moznosti(G, u, 'dat').filter(m => !m.off),
      m = M.find(m => m.im === i),
      ptase = ciz >= n;
    over(m, `${i}: nejde darovat`);
    if (!m) continue;
    over(m.id.startsWith('>zas:') === ptase, `${i} ${n} ks, svěřeno ${ciz}: ${m.id}`);
    if (ptase) {
      const Z = RZ.moznosti(G, u, m.id.slice(1));
      over(
        m.pod === RZ.ZE_ZAK && Z.length === 1 && Z[0].id.startsWith('dej:') && Z[0].t!.includes(cz(900)) && Z[0].pod!.includes(cz(900)),
        `${i}: dotaz ${JSON.stringify(Z).slice(0, 120)}`
      );
    }
  }
}

// ——— 3. co je napsané u hodu, to dopad udělá ———
const HODY = Object.values(ITEMS).filter(d => d.hod);
over(HODY.length > 4, 'hodů je jen ' + HODY.length);
for (const d of HODY)
  for (const [x, z] of [
    [8, 3],
    [6, 3],
    [5, 2]
  ]) {
    const { G, f, postav, parta } = boj() as any,
      A = [postav('lupic', 8, 3), postav('lupic', 9, 4), postav('lupic', 13, 1)],
      P = [parta(5, 3), parta(6, 5)];
    f.blow = async () => {};
    const H = new Set<any>();
    f.harm = async (w: any) => void H.add(w);
    f.mateZasah = (w: any) => void H.add(w);
    f.meZasah = () => void H.add(G.me);
    f.fx = (w: any) => void H.add(w);
    f.hazi = mk(d.id, 1);
    S.inv = [f.hazi];
    const [lidi, zlych] = f.kohoHod(x, z),
      sebe = f.odnesu(x, z) as string;
    await f.dopad(d, x, z, G.me);
    const jm = `${d.cs} na ${x},${z}`,
      zas = P.filter(u => H.has(u)).length;
    over(lidi.length === zas, `${jm}: napsáno, že raní ${lidi.length} vlastních, zasáhl ${zas}`);
    if (d.hod !== 'kour') over(zlych === A.filter(u => H.has(u)).length, `${jm}: napsáno ${zlych} soupeřů, zasáhl ${A.filter(u => H.has(u)).length}`);
    if (d.hod !== 'kour') over(!!sebe === H.has(G.me) || d.hod === 'kyselina', `${jm}: o mně říká „${sebe}“, zasáhl ${H.has(G.me)}`);
  }

// ——— 4. zbraň bez nábojů se nepočítá, jako by střílela ———
{
  nova('vorkuta', 171995);
  for (const d of Object.values(ITEMS).filter(d => d.dmg && d.ammo)) {
    S.inv = [];
    S.hold = 'zbran';
    S.eq.zbran = mk(d.id, 1);
    S.eq.zbran!.z = 0;
    const prazdna = cimUderi(),
      r0 = mojeRany(0, 0);
    over(d.ef?.bajonet ? prazdna?.rng === 1 || (prazdna?.rng || 1) <= 2 : prazdna === null, `${d.cs} bez nábojů: ${prazdna?.cs}`);
    add(S.inv, kusy(d.ammo!, 60));
    over(cimUderi()?.id === d.id, `${d.cs} s náboji nestřílí`);
    over(mojeRany(0, 0) >= r0, `${d.cs}: s náboji slabší než bez nich`);
  }
  delete S.eq.zbran;
  over(mojeRany(0, 0) > 0, 'holýma rukama se nedá praštit');
}

// ——— 5. které kusy výstroje dílna rozebere ———
{
  let zkuseno = 0;
  for (const r of RECEPTY.filter(r => r.need.some(([i]) => ITEMS[i]?.slot))) {
    const { G } = nova('vorkuta', 171995) as any;
    S.inv = [];
    S.store = [];
    for (const i of Object.keys(ITEMS)) if (!ITEMS[i].slot && !ITEMS[i].hod) S.store.push(kusy(i, 400));
    for (const [i, n] of r.need) if (ITEMS[i].slot) for (const q of [0, 1, 3]) for (let k = 0; k < n; k++) S.store.push({ ...mk(i, 1), q } as any);
    // stojí u stanice, umí to a má plán
    S.plany = RECEPTY.map(r => r.id);
    for (const d in S.dov) (S.dov as any)[d] = 100;
    G.c.stations[r.st] = 3;
    const [b, sec, f] = (kdeStoji(G.c, r.st) || '0/0/0').split('/').map(Number);
    Object.assign(G, { floor: { b: { id: b }, sec, f, puts: [] }, isHome: () => true, poSmrti: () => false, xp: () => {}, checkGoals: () => {} });
    const Z = D.rozpis(G, r, 1);
    over(!Z.chybi.length, `${r.id}: chybí ${JSON.stringify(Z.chybi)}`);
    if (Z.chybi.length) continue;
    const slib = D.padneKusy(G, Z),
      pred = [...S.inv, ...S.store].filter(s => ITEMS[s.i].slot);
    over(slib.length > 0, `${r.id}: neříká, co rozebere`);
    over(
      !slib.some(D.jeSkoda) || !pred.some(s => s.i === slib[0].i && !D.jeSkoda(s) && !slib.includes(s)),
      `${r.id}: bere vzácný kus, i když má horší`
    );
    over(D.vyrobVse(G, r, 1), `${r.id}: ${D.brani(G, r)}`);
    const ted = new Set([...S.inv, ...S.store]),
      padlo = pred.filter(s => !ted.has(s));
    over(padlo.length === slib.length && padlo.every(s => slib.includes(s)), `${r.id}: slíbeno ${slib.length} kusů, padlo ${padlo.length}`);
    zkuseno++;
  }
  over(zkuseno > 0, 'žádný recept nebere výstroj');
}
konec();

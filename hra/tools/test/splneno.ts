// Co popisek slíbí, to se po kliknutí stane: úpravy v dílně u každého kusu, světlo, slavnosti, přehrada, doprava i vlastní ulice.
import { auto, konec, nova, over, pocet, presun } from './svet';
import { S, add, it, maSvetlo, mk } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { UPR, hodiSe, niciSe, druhVeci, DILY } from '../../src/data/dilna';
import { cisla, prinos } from '../../src/ui/vycisli';
import { braniUprave, sundej, uprav } from '../../src/game/dilna';
import { pouzijVec } from '../../src/game/pouziti';
import { moznosti } from '../../src/game/rozhovor';
import { novyClovek } from '../../src/game/lide';
import { rng } from '../../src/core/rng';
import { trhZavren, vetaTrhu } from '../../src/game/vliv';
import * as M from '../../src/game/moc';
import { Yard } from '../../src/game/yard';
import * as D from '../../src/game/doprava';
import { NEKAZI_SE } from '../../src/data/auta';
import { MESTO } from '../../src/data/cities';
import { DRUH, okoli } from '../../src/data/mista';
import { jeMale } from '../../src/data/mista';
import { smiU, dvereU } from '../../src/game/mojeulice';
import { delat } from '../../src/game/venku';
import { ULICE } from '../../src/data/ulice';
import { PROPS } from '../../src/world/props';

// ——— dílna: popisek úpravy je skutečný rozdíl toho kusu ———
{
  const { G } = nova('vorkuta', 5);
  G.isHome = () => true;
  G.c.stations = { ponk: 9, sici: 9 };
  for (const k in S.dov) (S.dov as any)[k] = 100;
  S.umi.push('mecDilna');
  S.plany = Object.keys(UPR).map(u => 'up:' + u);
  let kusu = 0,
    nic = 0;
  for (const i in ITEMS) {
    if (!druhVeci(ITEMS[i])) continue;
    for (const u of hodiSe(ITEMS[i]))
      for (const [q, o] of [
        [0, 0],
        [0, 58],
        [1, 30],
        [2, 85],
        [4, 15]
      ]) {
        const s: any = { ...mk(i, 1), q, o };
        S.inv = [s];
        S.store = u.need.map(([x, n]) => mk(x, n));
        const slib = prinos(s, u.id),
          pred = it({ ...s });
        if (braniUprave(G, s, u.id)) continue;
        kusu++;
        over(uprav(G, s, u.id), `${i} + ${u.id}: úprava jde`);
        const po = it(s);
        for (const c of cisla(pred, po)) {
          const m = slib.match(new RegExp('(?:^|, )' + c.n.replace(/[+]/g, '\\+') + ' ([+−])(\\d+(?:,\\d+)?)')),
            v = m ? +m[2].replace(',', '.') * (m[1] === '+' ? 1 : -1) : 0;
          if (c.n === 'hluk' || (c.n === 'váha' && Math.abs(c.dl) < 0.5)) continue;
          over(Math.abs(v - c.dl) < 0.06, `${i} (${q}, ${o} %) + ${u.id}: slíbeno „${slib}“, ${c.n} se změnilo o ${c.dl}`);
        }
        over((po.ochr || 0) >= (pred.ochr || 0), `${i} (${q}, ${o} %) + ${u.id}: ochrana před zářením neklesne`);
        if (!niciSe(ITEMS[i]))
          over(!/výdrž/.test(slib) && !cisla(pred, po).some(c => c.n === 'výdrž'), `${i} + ${u.id}: výdrž u věci, která se neničí`);
        if (u.id === 'pogumovat') over(/proti záření \+/.test(slib) && (po.ochr || 0) > 0, `${i} (${q}, ${o} %) pogumovaný: „${slib}“`);
        if (/teď nic/.test(slib)) nic++;
        sundej(G, s, u.id);
      }
  }
  over(kusu > 900 && !nic, `úprav zkoušeno ${kusu}, bez užitku ${nic}`);
}
// struny jsou z drátu, ne z hřebíků
{
  const d = (DILY as any)[druhVeci(ITEMS.kytara)!];
  over(d && !(it({ i: 'kytara', n: 1 } as any) as any).mt?.includes('hrebiky'), 'kytara nemá hřebíky místo strun');
}
// ——— čelovka svítí i bez baterky v ruce ———
{
  nova('vorkuta', 6);
  over(!maSvetlo(), 'bez ničeho se nesvítí');
  S.eq.hlava = { ...mk('usanka', 1), up: ['celovka'] } as any;
  over(maSvetlo(), 'čelovka stačí');
}
// ——— svíčka drží strach celou hodinu ———
{
  const { G } = nova('vorkuta', 6);
  add(S.inv, mk('svicka', 1));
  const od = S.t;
  pouzijVec(G, S.inv[0]);
  const u = S.uc.find(u => u.id === 'plamen');
  over(u && u.do >= od + 59, 'svíčka hoří hodinu');
}
// ——— kytara je nástroj v batohu i v ruce ———
for (const kde of ['inv', 'zbran', 'zbran2', 'nic']) {
  const { G } = nova('vorkuta', 8),
    k = mk('kytara', 1);
  if (kde === 'inv') add(S.inv, k);
  else if (kde !== 'nic') (S.eq as any)[kde] = k;
  const c = novyClovek('vorkuta/c3', rng(3), 'sever') as any,
    u: any = { npc: { c, hot: {}, goods: [], id: 'c3', known: true, line: '' }, name: 'x', x: 1, z: 1 };
  over(moznosti(G, u, 'spolu').some((v: any) => v.id === 'hudba') === (kde !== 'nic'), `kytara ${kde}: nabídne se zahrát`);
}
// ——— trhovec neslibuje otevřeno, když má zavřeno ———
for (const vyhl of ['', 'vychazeni'])
  for (let h = 0; h < 24; h++) {
    const { G } = nova('vorkuta', 9);
    G.c.vyhl = vyhl;
    S.t = 1440 * 20 + h * 60;
    const v = vetaTrhu(h > 20 || h < 6, 'Zavřeno není nikdy. Co potřebuješ?');
    over(trhZavren() === /Zákaz/.test(v), `${h}:00 ${vyhl || 'bez vyhlášky'}: „${v}“`);
  }
// ——— slavnosti přivedou lidi tam, kde to karta slíbí ———
for (const kde of ['domov', 'osada', 'nikde']) {
  const { G } = nova('vorkuta', 10),
    c = S.cities.vorkuta;
  S.moc ||= {} as any;
  M.mocS();
  c.vyhl = 'slavnost';
  (S.moc as any).mesta ||= {};
  Object.assign(G.house(1, 0), { mine: true, el: 1, top: 1, byt: 2 });
  Object.assign(G.house(1, 1), { mine: true, el: 1, top: 1, byt: 2 });
  (S as any).svit = { vorkuta: 1 };
  if (kde !== 'domov') {
    presun(G, 'inta');
    S.dom = 'inta';
    G.c.base = { ...c.base };
    G.c.own = [[G.c.base.b, G.c.base.sec, G.c.base.floor, G.c.base.flat].join('/')];
  }
  if (kde === 'osada') (S.moc.osady as any).vorkuta = { den: 1, kdo: '' };
  if (kde === 'nikde') {
    c.own = [];
    c.base = { ...c.base, b: -1 };
    delete (S.moc.osady as any).vorkuta;
  }
  const slib = M.mistProSlavnost('vorkuta'),
    bylo = c.lidi || 0;
  over(kde === 'nikde' ? slib === -1 : slib > 0, `${kde}: karta slibuje ${slib} míst`);
  if (M.spravovana().includes('vorkuta')) {
    for (let d = 0; d < 6; d++) M.denMoci(G, []);
    over((c.lidi || 0) > bylo === slib > 0, `${kde}: po šesti nocích přibylo ${(c.lidi || 0) - bylo}, slíbeno míst ${slib}`);
  } else over(false, 'vorkuta se nespravuje');
}
// ——— přehrada zalévá pole: vodu nechce, nenosí se a roste ———
for (const zal of [false, true]) {
  const { G } = nova('kujbysev', 777),
    Y: Yard = G.yard;
  S.vyz = ['pole'];
  let kde: [number, number] | undefined;
  for (let x = 8; x < 110 && !kde; x++) for (let z = 8; z < 110 && !kde; z++) if (!Y.why('pole', x, z, 0)) kde = [x, z];
  if (!kde) {
    over(false, 'pole nejde postavit');
    continue;
  }
  const m: any = Y.put('pole', kde[0], kde[1], 0);
  Y.index();
  Y.env = { ...Y.env, T: 18, snih: false as any, obd: 2, spi: false, zavlaha: zal } as any;
  over(Y.accept(m, 'voda') === !zal, `přehrada ${zal}: pole vodu ${Y.accept(m, 'voda') ? 'bere' : 'nebere'}`);
  m.in = {};
  for (const [i] of Y.vstupy(m)) if (i !== 'voda') m.in[i] = 50;
  const p0 = m.p || 0;
  for (let i = 0; i < 40; i++) Y.step(0.5);
  over((m.p || 0) > p0 || m.out > 0 ? zal : !zal, `přehrada ${zal}: bez vody ${m.p > p0 || m.out > 0 ? 'roste' : 'neroste'}`);
}
// ——— z letadla se nerybaří a přistane se tam, kde je rovina ———
{
  const { G } = nova('vorkuta', 11);
  add(S.inv, mk('udice', 1));
  add(S.inv, mk('tusonka', 60));
  const a = auto('an2');
  S.auta = [a];
  a.nak = [mk('kanystr', 14)];
  let cilu = 0;
  for (const id of Object.keys(MESTO).filter((_, i) => i % 9 === 0)) {
    if (id === 'vorkuta') continue;
    const s = D.planCesty(G, id, a);
    S.inv = S.inv.filter(s => s.i !== 'udice');
    const b = D.planCesty(G, id, a);
    add(S.inv, mk('udice', 1));
    cilu++;
    over(s.jidlo === b.jidlo && !s.vyst.includes('udice'), `${id}: s udicí ${s.jidlo} jídel, bez ní ${b.jidlo}`);
  }
  over(cilu > 30, 'letů ' + cilu);
  for (const [typ, ano] of [
    ['vesnice', 1],
    ['kolchoz', 1],
    ['letiste', 1],
    ['dul', 0],
    ['pila', 0],
    ['klaster', 0]
  ] as const) {
    const id = Object.keys(MESTO)
      .filter(o => !jeMale(o))
      .flatMap(o => okoli(o))
      .find(q => DRUH[q.typ]?.id === typ)?.id;
    over(id && jeMale(id) && D.sedneTam(id) === !!ano, `${typ}: letadlo ${id && D.sedneTam(id) ? 'sedne' : 'nesedne'}`);
    if (ano || !id) continue;
    // odkud už letadlo jednou vzlétlo, tam zase sedne
    S.drahy = [id];
    over(D.sedneTam(id), `${typ}: letadlo odtud vzlétlo a zpátky nesedne`);
    delete S.drahy;
  }
}
// ——— co se nekazí, to v garáži nestraší, a v plánu má nulu ———
for (const t of ['kolo', 'sane', 'sobi', 'uaz', 'zil']) {
  const { G } = nova('vorkuta', 12);
  const a = auto(t, t, 'vorkuta', { st: 20 });
  S.auta = [a];
  add(S.store, mk('kanystr', 60));
  add(S.store, mk('maso', 90));
  add(S.inv, mk('tusonka', 30));
  const c = D.planCesty(G, 'inta', a);
  over(!!c.por === !NEKAZI_SE.has(t), `${t}: v plánu porucha ${c.por} %, v garáži ${NEKAZI_SE.has(t) ? 'žádná' : 'hrozí'}`);
  over(t === 'kolo' || !/Šlapeš/.test(D.spotreba(t)[3]), `${t}: ${D.spotreba(t)[3]}`);
}
// ——— vlastní ulice: stůl jí ze zásob, dalekohled ukazuje, u zdi nic neproroste ———
{
  const { G } = nova('vorkuta', 4242),
    stul: any = { k: 'stul_hostina', x: 5, z: 5, ry: 0, seed: 1, ul: ['stul_hostina', 5, 5, 0, 1] };
  G.c.lidi = 0;
  const d = delat(stul)!;
  over(/dvě porce/.test(d.ne?.(G, stul) || ''), 'prázdný stůl bez zásob nenakrmí');
  add(S.store, mk('tusonka', 3));
  over(!d.ne?.(G, stul), 'se zásobami jde prostřít');
  d.f(G, stul);
  over(pocet(S.store, 'tusonka') === 1, `ze zásob ubyly dvě porce, zbývá ${pocet(S.store, 'tusonka')}`);
  G.c.lidi = 3;
  over(delat(stul)!.cs === 'Přisednout ke stolu' && !delat(stul)!.ne?.(G, stul), 'se sousedy se hoduje');
  over(delat({ k: 'dalekohled_ul', x: 5, z: 5, ry: 0 } as any)?.cs === 'Rozhlédnout se', 'dalekohled na ulici jde použít');
  const o = dvereU(G.c, G.city)!,
    b = G.city.blds[G.c.base.b];
  G.me.x = G.me.z = 1;
  let vysoke = 0,
    drevo = 0;
  for (const k of Object.keys(ULICE))
    for (let i = -6; i <= 6; i++) {
      const [x, z] = b.dir ? [o[0], o[1] + i] : [o[0] + i, o[1]],
        ne = smiU(G, k as any, x + 0.5, z + 0.5, 0);
      if ((PROPS as any)[k].solid && (PROPS as any)[k].h > 2.4) (over(ne, `${k} těsně u zdi (${i})`), vysoke++);
      if ((PROPS as any)[k].solid && Math.abs(i) > 1 && Math.abs(i) < 5) (over(ne, `${k} v dříví u dveří (${i})`), drevo++);
    }
  over(vysoke > 40 && drevo > 60, `u zdi zkoušeno ${vysoke} vysokých a ${drevo} dalších`);
}
konec();

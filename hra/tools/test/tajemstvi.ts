// Co se člověk svěří, to s přijetím do party nezmizí: cizí i parťák mají stejné tajemství a jde vyřešit právě jednou.
// A společný stůl: jídlo, které hráče někdo naučil, patří tomu, kdo ho naučil.
import { S, add, dayN, has, kPraci, mk } from '../../src/core/state';
import { TAJ, TJ } from '../../src/data/lide';
import { MESTO } from '../../src/data/cities';
import { RUKOPIS, U_STOLU, PROVEDE } from '../../src/data/vzpominky';
import { JIDLA } from '../../src/data/kuchyne';
import { moznosti, odpovez } from '../../src/game/rozhovor';
import { moznostiDruh, odpovezDruh, vedeKudy } from '../../src/game/druh';
import { novyClovek, tajD, tajnaCesta, veta } from '../../src/game/lide';
import { naDva, naucJidlo, odKohoCs, porceZ, sednoutKJidlu } from '../../src/game/hrnec';
import { ukazCestu } from '../../src/game/podzemi';
import { rng } from '../../src/core/rng';
import { nova, over, konec } from './svet';

const STARTY = 'vorkuta bratsk omsk tula saratov karaganda samarkand kutaisi zitomir daugavpils nachodka jakutsk tbilisi irkutsk'
  .split(' ')
  .filter(x => MESTO[x]);
over(STARTY.length >= 10, 'starty se nenašly: ' + STARTY);
const clovek = (G: any, taj: string, seed = 5) => {
    const c = novyClovek('zk' + seed + taj, rng(seed), G.c.kraj);
    Object.assign(c, {
      taj,
      tajz: undefined,
      prani: undefined,
      pn: undefined,
      vek: 34,
      vz: 50,
      nem: undefined,
      mesto: S.city,
      rysy: ['druzny'],
      zn: []
    });
    S.lide[c.id] = c;
    return c;
  },
  hovor = (c: any) => {
    const goods: any[] = c.taj === 'zlodej' ? [mk('hodinky', 1)] : [];
    return {
      npc: { id: c.id, name: c.name, f: c.f, c, goods, hot: {}, rub: 20, mood: 1, gave: 0 },
      x: 1,
      z: 1,
      st: 'klid',
      a: { look: {} },
      play() {},
      klidne() {}
    } as any;
  },
  // s kým hráč zrovna mluví, ten stojí vedle něj
  nabor = (G: any, c: any) => ((G.units = [hovor(c)]), G.recruit({ c, id: c.id, name: c.name }, 'parta')),
  // u parťáka se neudává ani nevyhazuje: na to je „Poslat pryč“
  CIZI = new Set(['udat', 'vyhnat']),
  ids = (M: any[]) => M.filter(m => m.id.startsWith('taj:')).map(m => m.id.slice(4)),
  stav = () =>
    JSON.stringify([
      S.rub,
      S.kody,
      S.inv,
      S.dov,
      S.ukoly?.length,
      S.pov,
      S.parta.map(q => [q.ver, q.rysy]),
      S.cities[S.city].tips.length,
      S.cities[S.city].pz?.o,
      S.cities[S.city].klidDo
    ]);
let nabidek = 0,
  pouzito = 0;
STARTY.forEach((mesto, i) => {
  // jeden svět na město, jen lidé a kapsy se vracejí na začátek
  const { G } = nova(mesto, 100 + i),
    { base, ...cisty } = G.c,
    puvod = structuredClone({ c: { tips: cisty.tips, pz: cisty.pz, klidDo: 0, vynuc: cisty.vynuc }, inv: S.inv, dov: S.dov, pov: S.pov });
  void base;
  for (const t of TAJ.filter(t => t.id !== 'skryse')) {
    const volby = [...new Set([...TJ[t.id].o.map(o => o[0])])].filter(x => !CIZI.has(x) && !(x === 'mlcet' && ['gang', 'nemoc'].includes(t.id)));
    for (const poradi of ['venku', 'v partě'])
      for (const v of volby) {
        const p = structuredClone(puvod);
        Object.assign(G.c, p.c);
        Object.assign(S, { inv: p.inv, dov: p.dov, pov: p.pov, rub: 500, parta: [], kody: 0, ukoly: [], lide: {} });
        add(S.inv, mk('penicilin', 2));
        const c = clovek(G, t.id, 5 + i);
        if (poradi === 'venku') {
          c.tajz = 1;
          over(ids(moznosti(G, hovor(c))).includes(v), `${mesto} ${t.id}: venku se nenabízí ${v}`);
        }
        const q = nabor(G, c);
        if (!q) return over(false, `${mesto} ${t.id}: nepřidal se`);
        q.ver = 80;
        if (poradi !== 'venku') {
          over(!ids(moznostiDruh(G, q)).length, `${mesto} ${t.id}: ví se o tom, než se svěřil`);
          for (let d = 0; d < 4 && !c.tajz; d++) odpovezDruh(G, q, 'osobe');
          over(c.tajz === 1, `${mesto} ${t.id}: parťák se s věrností 80 nesvěřil`);
        }
        const M = moznostiDruh(G, q),
          m = M.find(x => x.id === 'taj:' + v);
        over(!!m, `${mesto} ${t.id} ${poradi}: parťák nenabízí ${v}: ${ids(M)}`);
        over(!ids(M).some(x => CIZI.has(x)), `${mesto} ${t.id}: parťáka jde udat`);
        nabidek++;
        if (!m || m.off) {
          over(['slibit', 'mapa'].includes(v), `${mesto} ${t.id}: ${v} nejde: ${m?.off}`);
          continue;
        }
        over(!/[{}<>|]|undefined/.test(m.cs + m.t), `${mesto} ${t.id}: ${m.cs} / ${m.t}`);
        const pred = stav(),
          r = odpovezDruh(G, q, m.id);
        over(!!r.t && r.t !== '…' && r.ev !== 'pryc', `${mesto} ${t.id} ${v}: ${JSON.stringify(r)}`);
        over(stav() !== pred, `${mesto} ${t.id} ${v}: nic se nestalo`);
        over(S.parta.includes(q), `${mesto} ${t.id} ${v}: parťák zmizel`);
        over(!ids(moznostiDruh(G, q)).length, `${mesto} ${t.id} ${v}: jde to podruhé`);
        if (v === 'kod') over(S.kody === 1, `${mesto}: kódů ${S.kody}`);
        if (v === 'lecit') over(has(S.inv, 'penicilin') === 1 && !c.nem, `${mesto}: léčba`);
        pouzito++;
      }
  }
});
over(nabidek > STARTY.length * 20 && pouzito > nabidek * 0.8, `nabídek ${nabidek}, použito ${pouzito}`);
// ——— co ví o jednom městě, to platí jen v něm ———
let cest = 0;
STARTY.forEach((mesto, i) => {
  const { G, zpravy } = nova(mesto, 300 + i);
  S.parta = [];
  // jen kde je druhý poklop
  if (tajnaCesta() < 0) return;
  const c = clovek(G, 'pruchod', 9 + i);
  c.tajz = 1;
  const q = nabor(G, c)!,
    slibil = tajD(c).id,
    jinam = mesto === 'omsk' ? 'tula' : 'omsk';
  over(c.tajm === S.city && slibil === 'pruchod', `${mesto}: k čemu se to váže: ${c.tajm} ${slibil}`);
  const doma = S.city;
  S.cities[jinam] ||= { ...G.c, id: jinam, pz: undefined, tips: [] } as any;
  S.city = jinam;
  const M = moznostiDruh(G, q).filter(m => m.id.startsWith('taj:'));
  over(tajD(c).id === 'pruchod', `${mesto}: v jiném městě se z průchodu stalo ${tajD(c).id}`);
  over(M.length === 2 && M.every(m => /jen tam/.test(m.off || '')), `${mesto}: v jiném městě jde ${M.map(m => m.id + ':' + m.off)}`);
  S.city = doma;
  const V = moznostiDruh(G, q).find(m => m.id === 'taj:vede'),
    o = S.cities[doma].pz!.o.length,
    ver = q.ver ?? 50;
  over(!!V && !V.off, `${mesto}: neukáže kudy: ${V?.off}`);
  over(odpovezDruh(G, q, 'taj:vede').ev === 'vede', `${mesto}: nevyrazil`);
  G.ui.float = () => 0;
  G.act = (_: any, __: any, pak: () => void) => pak();
  G.around1 = (x: number, z: number) => [[x, z]];
  G.street = [];
  vedeKudy(G, q);
  over(S.cities[doma].pz!.o.length === o + 1, `${mesto}: druhý poklop se neotevřel`);
  over((q.ver ?? 50) > ver, `${mesto}: cesta je nesblížila`);
  over(
    zpravy.some((z: string) => z.includes('Druhý poklop')),
    `${mesto}: neřekne se, který poklop`
  );
  over(!moznostiDruh(G, q).some(m => m.id.startsWith('taj:')), `${mesto}: ukáže to podruhé`);
  cest++;
});
over(cest >= 5, `cest ${cest}`);
void ukazCestu;
// ——— recept a společný stůl ———
for (const [a, b] of RUKOPIS)
  for (const t of [a, b]) for (const f of [true, false]) over(!/[{}<>|;=]/.test(veta(t, f)) && t.length <= 90, `rukopis: ${t}`);
for (const t of [...U_STOLU, ...PROVEDE]) for (const f of [true, false]) over(!/[{}<>|;=]/.test(veta(t, f)) && veta(t, f).length <= 90, t);
for (const druh of [false, true]) {
  const { G } = nova('saratov', 41);
  S.parta = [];
  S.hrnec = [];
  S.odKoho = undefined;
  const c = clovek(G, 'vina', 3),
    d = clovek(G, 'vina', 4);
  c.vz = d.vz = 10;
  const j = JIDLA.find(x => x.id === 'besbarmak') || JIDLA.find(x => !x.id.startsWith('z_'))!,
    k = JIDLA.find(x => x !== j && !x.id.startsWith('z_') && x.id !== 'sekyrka')!;
  over(naucJidlo(j.id, c) === j.cs && S.odKoho![j.id].id === c.id, 'neví se, kdo to jídlo naučil');
  naucJidlo(k.id);
  over(odKohoCs(j.id).includes(c.name) && odKohoCs(j.id).includes('Saratov') && !odKohoCs(k.id), `v sešitu stojí „${odKohoCs(j.id)}“`);
  over(!odKohoCs(j.id).includes(veta(RUKOPIS[S.odKoho![j.id].v][1], c.f)), 'druhá věta se prozradila bez večeře');
  const jak = (x: any, jidlo: any, porci: number) => {
    S.inv = S.inv.filter(s => s.i !== 'esus');
    if (porci) add(S.inv, { ...porceZ(jidlo), n: porci });
    S.food = 20;
    S.t += 1440;
    const u = hovor(x),
      q = druh ? S.parta.find(p => p.id === x.id) || nabor(G, x) : null;
    if (q) q.ver = 40;
    const M = q ? moznostiDruh(G, q, 'spolu') : moznosti(G, u, 'spolu'),
      m = M.find(z => z.id === 'vecere')!,
      ver0 = q ? q.ver! : x.vz,
      r = m.off ? null : q ? odpovezDruh(G, q, 'vecere') : odpovez(G, u, 'vecere');
    return {
      m,
      r,
      o: (q ? q.ver! : x.vz) - ver0,
      jidlo: S.food - 20,
      zbylo: has(S.inv, 'esus'),
      znovu: (q ? moznostiDruh(G, q, 'spolu') : moznosti(G, u, 'spolu')).find(z => z.id === 'vecere')!.off
    };
  };
  over(!!jak(c, j, 0).m.off && !!jak(c, j, 1).m.off, 'k jedné porci si sednou dva');
  const jine = jak(d, j, 2),
    jeji = jak(c, j, 2);
  over(!!jine.r?.ok && !!jeji.r?.ok, 'k večeři si nesedli');
  over(jeji.zbylo === 0 && jeji.jidlo > 0, `porcí zbylo ${jeji.zbylo}, hráč snědl ${jeji.jidlo}`);
  over(jeji.o > jine.o * 1.5, `vlastní jídlo potěší stejně jako cizí: ${jeji.o} a ${jine.o}`);
  over(jeji.r!.t.startsWith(veta(RUKOPIS[S.odKoho![j.id].v][1], c.f)), `u vlastního jídla řekl „${jeji.r!.t}“`);
  over(c.tajz === 1 && !d.tajz, 'u vlastního jídla se nesvěřil');
  over(odKohoCs(j.id).includes(veta(RUKOPIS[S.odKoho![j.id].v][1], c.f)), 'do sešitu se nedopsal konec');
  over(!!jeji.znovu, 'dvakrát za den');
  // dvě porce stačí, ať leží kdekoliv: v jednom kastrolu, ve dvou, v batohu a ve skladu
  for (const kde of ['batoh', 'sklad', 'batoh + sklad', 'sklad + batoh', 'dva kastroly', 'jen jedna', 'dvě různé']) {
    const A = { ...porceZ(j), n: 1 },
      B = kde === 'dvě různé' ? { ...porceZ(JIDLA.find(q => q.id !== j.id)!), n: 1 } : { ...porceZ(j), n: 1 },
      bag: any[] = [],
      sklad: any[] = [];
    if (kde === 'batoh') bag.push({ ...A, n: 2 });
    else if (kde === 'sklad') sklad.push({ ...A, n: 2 });
    else if (kde === 'dva kastroly') bag.push(A, B);
    else if (kde === 'jen jedna') sklad.push(A);
    else (kde === 'sklad + batoh' ? [sklad, bag] : [bag, sklad]).forEach((L, i) => L.push(i ? B : A));
    const jde = !['jen jedna', 'dvě různé'].includes(kde),
      M = naDva([bag, sklad], c.id),
      kusu = () => [...bag, ...sklad].reduce((a, s) => a + s.n, 0),
      n0 = kusu();
    over(!!M === jde, `${kde}: k jídlu si ${jde ? 'nesednou' : 'sednou'}`);
    const r = sednoutKJidlu(G, [bag, sklad], c);
    over(!!r === jde && n0 - kusu() === (jde ? 2 : 0), `${kde}: ubylo ${n0 - kusu()} porcí`);
    over(!M || M.jeho, `${kde}: nepozná svoje jídlo`);
  }
  // svěřené porce si nikdo nesní
  S.inv = S.inv.filter(s => s.i !== 'esus');
  add(S.inv, { ...porceZ(j), n: 2 });
  over(!!naDva([S.inv], c.id) === kPraci(S.inv, 'esus') >= 2, 'počítá jinak než zbytek hry');
}
void dayN;
konec();

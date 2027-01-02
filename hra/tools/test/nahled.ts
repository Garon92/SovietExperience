// POZOR, PROZRAZUJE: co hráč vidí předem, to se potom stane. Jídlo naložené na tři dny tři dny vydrží, vylepšení vlaku ukáže opravdový
// rozdíl, hromadný prodej nechá poslední užitečný kus, pozvaný kupec přiveze, o co si hráč řekl, a voda ví, jestli je moře, nebo řeka.
// node tools/test/spust.mjs nahled
import { auto, kolej, konec, nova, osoba, over, pocet, presun } from './svet';
import { dayN, kusy, mk, obdobi, S, val } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { MESTO } from '../../src/data/cities';
import { misto, okoli, vodaMista, type Male } from '../../src/data/mista';
import { SLOT, houkU } from '../../src/data/tuning';
import { MAX_VAGONU } from '../../src/data/vagony';
import * as N from '../../src/game/naklad';
import * as O from '../../src/game/obchod';
import * as V from '../../src/game/vysilani';
import * as P from '../../src/game/paluba';
import * as ST from '../../src/game/stojan';
import * as L from '../../src/game/people';
import { kolikV } from '../../src/game/sila-vlaku';
import { vagTah, vlakU } from '../../src/game/souprava';
import { proTebe } from '../../src/ui/tuning';
import { ZABAVA } from '../../src/game/domov';
import { cerstva, moznosti } from '../../src/game/rozhovor';
import { moznostiDruh } from '../../src/game/druh';
import { ohen, procNeCaj } from '../../src/game/hrnec';
import { delatUvnitr } from '../../src/game/venku';
import { prepniTelevizi } from '../../src/game/zarid';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { kolemVoda } from '../../src/game/pouziti';
import { vodaU } from '../../src/game/drobnosti';
import { zapis } from '../../src/game/denik';
import { Floor } from '../../src/world/interior';
import { Game } from '../../src/game/game';
import { klicTrati } from '../../src/game/koleje';

// ——— jídlo na cestu ———
const JIDLO = Object.values(ITEMS).filter(d => (d.food || 0) > 0);
for (const d of JIDLO)
  for (const lidi of [0, 2])
    for (const kamna of [true, false]) {
      const { G, a } = kolej('vorkuta', kamna ? ['sluzba', 'spaci', 'jidelni'] : ['nakladni']);
      S.parta = Array.from({ length: lidi }, (_, i) => osoba(G, 50 + i));
      a.nak = kamna ? [kusy('uhli', 60)] : [];
      a.ves = undefined;
      S.store = [kusy(d.id, 400)];
      const J = N.jidloNa(a),
        kolik = J.L.reduce((n, q) => n + q[2], 0),
        n = N.dopln(a, 'jidlo'),
        jak = `${d.id}, party ${lidi}, ${kamna ? 's kuchyní' : 'bez kamen'}`;
      over(n === kolik && pocet(a.nak, d.id) === n, `${jak}: slíbeno ${kolik}, naloženo ${n}`);
      if (!n) continue;
      over(Math.abs(N.vydrzi(a, 'jidlo') - J.dni) < 1e-6 && J.dni >= 3, `${jak}: slíbené dny ${J.dni}, na vlaku ${N.vydrzi(a, 'jidlo')}`);
      // jeden kus míň už by tři dny nebyly: nakládá se jen tolik, kolik je potřeba
      a.nak.find(s => s.i === d.id)!.n--;
      over(N.vydrzi(a, 'jidlo') < 3 + 1e-9, `${jak}: ${n} kusů je víc, než je potřeba`);
      a.nak.find(s => s.i === d.id)!.n++;
      // a teď se to opravdu odjede uvnitř: hráč jí podle hladu, parta snídá
      S.vlak = { a: a.id } as any;
      vlakU(a, 'vorkuta');
      G.c = S.cities[S.city];
      G.floor = { b: { id: 0 }, sec: 0, f: 0 };
      G.isHome = () => true;
      S.store = a.nak;
      S.food = P.JIST - 1;
      const od = S.t;
      G.tok = Game.prototype.tok;
      G.warmFlow = () => 0;
      let hlad = 0;
      while (S.t < od + 3 * 1440 && !hlad) {
        P.palubaKus(G, 10);
        if (S.food < P.JIST - 1) hlad = S.t;
        S.food = Math.max(0, S.food - (Game.prototype.tok as any).call(G)[0] * 10);
        S.t += 10;
      }
      // snídaně party se do nákladu počítá zvlášť: tady ji nikdo nesnědl, takže musí zbýt
      over(!hlad, `${jak}: naloženo ${n} na tři dny a hlad přišel po ${((hlad - od) / 1440).toFixed(1)} dne`);
    }

// ——— kola a spřáhla ———
{
  const { a } = kolej();
  for (const t of ['motorova', 'parni', 'vlak', 'obrneny', 'kolos'])
    for (let lok = 0; lok <= 3; lok++)
      for (let st = 0; st < 3; st++) {
        const L = SLOT.tah.L.map(q => q.id),
          v = { ...a, t, st: 100, up: L.slice(0, st), lok: Array.from({ length: lok }, (_, i) => ({ id: 'l' + i, t: 'vlak', st: 100 })) } as any;
        for (let n = st + 1; n <= 3; n++) {
          const ted = vagTah(v),
            pak = vagTah({ ...v, up: L.slice(0, n) }),
            T = proTebe(v, SLOT.tah, n);
          over(
            pak > ted ? T.includes(`${ted} → ${pak} `) : /víc jich za sebou jet nesmí/.test(T) && T.includes(String(ted)),
            `${t} + ${lok} lokomotiv, stupeň ${st} → ${n}: utáhne ${ted} → ${pak} a okno říká „${T}“`
          );
          over(pak <= MAX_VAGONU, `${t}: utáhne ${pak}`);
        }
      }
}

// ——— stání na trati a houkačka ———
{
  const { G, a } = kolej();
  for (const vag of [['sluzba'], ['sluzba', 'obranny'], ['sluzba', 'obranny', 'obranny', 'obranny'], ['sluzba', 'zatisi', 'kasarna']])
    for (let n = 1; n < 6; n++) {
      const v = { ...a, vag: vag.filter(x => x !== 'zatisi') } as any,
        d = ST.dovnitrStani(v, n);
      over(d >= 1 && d <= Math.min(4, n) && d === Math.max(1, Math.round(Math.min(n, 4) * kolikV(v))), `${vag}: z ${n} se dovnitř dostalo ${d}`);
    }
  over(
    ST.dovnitrStani({ ...a, vag: ['obranny', 'obranny', 'obranny'] } as any, 4) < ST.dovnitrStani({ ...a, vag: [] } as any, 4),
    'obranné vozy nic nedělají'
  );
  const up = SLOT.pistala.L.slice(0, 2).map(q => q.id);
  over(/pro radost/.test(ST.houkCs([])) && /pro radost/.test(ST.houkCs(up)), `houkačka v klidu: ${ST.houkCs(up)}`);
  S.vst = { id: 'x', od: S.t, v: S.t + 100 } as any;
  S.city = 'x';
  const jede = ST.houkCs(up);
  if (!/pro radost/.test(jede)) {
    over(jede.includes(String(houkU(up))), `houkačka: ${jede}`);
    S.vst!.p = 1;
    over(/Podruhé/.test(ST.houkCs(up)), `houkačka podruhé: ${ST.houkCs(up)}`);
  }
  void G;
}

// ——— skleník ve vlaku ———
{
  const { G, a } = kolej('vorkuta', ['sluzba', 'sklenik']);
  a.nak = [];
  const U = P.uroda(a).reduce((n, q) => n + q[1], 0);
  for (let d = 0; d < 4; d++) P.sklizenVeVlaku([], () => 0);
  over(a.zral === 1 && !a.nak.length, 'skleník beze mě: nic nečeká');
  S.vlak = { a: a.id } as any;
  vlakU(a, 'vorkuta');
  S.store = a.nak;
  const t = P.prevezmiUrodu(a);
  over(
    t && a.nak.reduce((n: number, s: any) => n + s.n, 0) === U,
    `skleník: po čtyřech dnech ${a.nak.map((s: any) => s.i + s.n)}, má být jedna přepravka po ${U}`
  );
  over(P.prepravka() !== '', 'skleník: přepravka není vidět');
  over(!P.prevezmiUrodu(a), 'skleník: podruhé dal totéž');
  S.vlak = undefined;
  a.vag = ['sluzba'];
  P.sklizenVeVlaku([], () => 0);
  over(!a.zral, 'bez skleníku nic nedozraje');
  void G;
}

// ——— hromadný prodej cenností ———
{
  const C = Object.values(ITEMS).filter(d => d.cat === 'cennost');
  const naVse = () => O.kamy().flatMap(k => O.nakladK(k).map(s => [{ s, k }, s.n] as const));
  for (const d of C)
    for (const [bat, dom] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [3, 2],
      [0, 5]
    ]) {
      nova('vorkuta');
      // co se v batohu neskládá na sebe, toho je víc hromádek po jednom
      const L = (n: number) => (d.slot ? Array.from({ length: n }, () => mk(d.id, 1)) : [kusy(d.id, n)]);
      if (bat) S.inv = L(bat);
      if (dom) S.store = L(dom);
      const pryc = { batoh: 0, sklad: 0 } as Record<string, number>;
      for (const [v, n] of O.prebytky(naVse())) pryc[v.k] += n;
      const [zb, zd] = [bat - pryc.batoh, dom - pryc.sklad],
        jak = `${d.id}: v batohu ${bat}, doma ${dom}, zbylo ${zb} a ${zd}`;
      over(zb >= 0 && zd >= 0, jak);
      if (ZABAVA.includes(d.id) && dom) over(zd === 1, jak + ', doma má zůstat jeden pro radost');
      if (['radio', 'fotak', 'magnetofon', 'razitko', 'kniha', 'mydlo'].includes(d.id)) over(zb + zd >= 1 && (!bat || zb === 1), jak);
      if (['dopis', 'talony'].includes(d.id)) over(!pryc.batoh && !pryc.sklad, jak);
      if (['zlato', 'dolary', 'dziny', 'vonavka'].includes(d.id)) over(zb + zd === 0, jak + ', je to jen zboží');
      over(zb + zd <= 2 || ['dopis', 'talony'].includes(d.id), jak + ', přebytek zůstal');
    }
  // víc hromádek téže věci: nechá se jedna, a zamčený kus se počítá za ni
  nova('vorkuta');
  S.inv = [mk('radio', 1), mk('radio', 1), mk('radio', 1)];
  const R = naVse(),
    zbylo = 3 - O.prebytky(R).reduce((n, q) => n + q[1], 0);
  over(zbylo === 1, `tři rádia zvlášť: zbylo ${zbylo}`);
  over(O.prebytky(R.slice(1)).reduce((n, q) => n + q[1], 0) === 2, 'jedno rádio je zamčené, ostatní se mají prodat');
}

// ——— pozvaní kupci ———
for (const id of ['vorkuta', 'soci', 'norilsk', 'taskent', 'kyjev'].filter(i => MESTO[i])) {
  const { G } = nova(id, 4242),
    v = V.volby('doma' as any).find(q => q.id === 'ceny')!;
  const v0 = val(mk('hodinky', 1));
  V.vysli(G, 'ceny', 'doma' as any);
  const chce = S.vys?.chce || [];
  over(chce.length === 2 && chce.every(i => v.co.includes(ITEMS[i].cs.toLowerCase())), `${id}: nabídka „${v.co}“ a kupci vezou ${chce}`);
  for (const j of [0, 1]) {
    const cisty = L.makeNpc(`s1:v${j}`, 900 + j, true),
      bylo = pocet(cisty.goods, chce[j]),
      w = mk('hodinky', 1);
    const bez = L.cenaMisky(cisty, [[w, 1]], true);
    L.pozvany(cisty, j);
    const navic = pocet(cisty.goods, chce[j]) - bylo,
      s = L.cenaMisky(cisty, [[w, 1]], true);
    over(navic === V.vezeKupec(j)![1] && navic > 1, `${id}: kupec ${j} přivezl navíc ${navic}× ${chce[j]}`);
    over(s >= bez, `${id}: pozvaný dá ${s}, nepozvaný ${bez}`);
    if (bez < v0 * 0.7) over(Math.abs(s / bez - 1 - V.VYS.drazsi) < 0.02, `${id}: pozvaný dá o ${((s / bez - 1) * 100).toFixed(1)} % víc`);
    // podruhé téhož dne se vůz znovu nenaplní
    L.pozvany(cisty, j);
    over(pocet(cisty.goods, chce[j]) - bylo === navic, `${id}: kupec ${j} se naplnil dvakrát`);
    // co od pozvaného koupím, to mu nejde prodat dráž
    const jeho: any = { ...cisty.goods.find(q => q.i === chce[j]), n: 1 };
    over(
      L.cenaMisky(cisty, [[jeho, 1]], true) < L.cenaMisky(cisty, [[jeho, 1]], false),
      `${id}: ${chce[j]} jde kupci prodat dráž, než za kolik ho prodává`
    );
  }
}

// ——— novinka se neříká tomu, komu se to stalo ———
{
  const { G } = nova('vorkuta');
  const A = osoba(G, 5),
    B = osoba(G, 6);
  S.denik = [];
  zapis('home', 'Novinka obecná');
  zapis('heart', A.name + ': splněné přání');
  over(cerstva(A.name) === 'Novinka obecná', `novinka pro toho, kdo ji zažil: ${cerstva(A.name)}`);
  over(cerstva(B.name).startsWith(A.name), `novinka pro druhého: ${cerstva(B.name)}`);
  S.denik = S.denik!.slice(1);
  over(cerstva(A.name) === '', 'nemá co říct a přesto mluví');
}

// ——— kontrola slíbí jen to, co kapsa vydá ———
{
  const { G } = nova('vorkuta');
  S.inv = [mk('odznak', 1)];
  for (let n = 0; n < 4; n++) {
    const u: any = { npc: L.makeNpc('t' + n, 77 + n), x: 1, z: 1 };
    u.npc.goods = Array.from({ length: n }, () => mk('chleb', 1));
    const m = moznosti(G, u, 'tlak').find(q => q.id === 'urad');
    over(!!m === n > 0, `kontrola u prázdné kapsy (${n})`);
    if (m) over(/dvě/.test(m.t!) === n > 1, `kontrola, v kapse ${n}: ${m.t}`);
  }
}

// ——— čaj se uvaří tam, kde se uvaří i jídlo ———
{
  const { G } = nova('vorkuta'),
    q = osoba(G, 9);
  S.parta = [q];
  S.inv = [mk('caj', 3)];
  const caj = () => moznostiDruh(G, q, 'spolu').find(m => m.id === 'caj')!;
  over(!!caj().off && !!procNeCaj(G), 'čaj venku bez ohně');
  S.inv.push(mk('varic', 1));
  over(ohen(G) === 'varic' && !caj().off, `čaj na vařiči: ${caj().off}`);
  S.inv.pop();
  G.fireNear = () => true;
  over(!caj().off, `čaj u ohně: ${caj().off}`);
}

// ——— šachový stolek doma ———
{
  const { G } = nova('vorkuta');
  const p: any = { k: 'sachy_stolek', x: 4, z: 4, ry: 0, seed: 1, room: 0 };
  G.floor = {
    b: G.city.blds[G.c.base.b],
    sec: 0,
    f: 1,
    puts: [p],
    rooms: [{ flat: 1 }],
    flats: [{ n: 1 }],
    o: {},
    lvl: { id: 'x' },
    room: () => ({ flat: 1 })
  };
  over(!delatUvnitr(G, p), 'cizí šachový stolek nabízí partii');
  G.isHome = () => true;
  over(delatUvnitr(G, p)?.cs === 'Rozehraná partie', `sám doma: ${delatUvnitr(G, p)?.cs}`);
  const q = osoba(G, 9);
  S.parta = [q];
  const d = delatUvnitr(G, p)!;
  over(d?.cs === 'Zahrát si šachy' && d.t.includes(q.name.split(' ')[0]), `doma s parťákem: ${d?.cs}, ${d?.t}`);
  over(!moznostiDruh(G, q, 'spolu').find(m => m.id === 'sachy')?.off, 'šachy v rozhovoru chybí, i když stolek stojí');
  const t = S.t;
  d.hned!(G, -1);
  over(S.t - t === 60, `partie trvala ${S.t - t} minut`);
  over(!delatUvnitr(G, p), 'dvě partie s jedním člověkem za den');
}

// ——— agregát a televize doma ———
{
  const { G } = nova('vorkuta');
  const [b, sec, f, n] = G.c.own[0].split('/').map(Number),
    patro = (o: any) => new Floor(G.city.blds[b], sec, f, 77, { own: new Set([n]), svetlo: () => 1, topi: true, ...o } as any),
    F = patro({ bezProudu: false }),
    pokus = (k: string, o: any, vec: any = {}) => {
      const p: any = { k, x: 1, z: 1, ry: 0, seed: 1, room: F.rooms.find(r => r.flat === n)!.id, on: k !== 'televize', ...vec };
      Object.assign(F.o, { bezProudu: false, agregat: undefined }, o);
      (F as any).podleOkna(p);
      return p.on;
    };
  over(pokus('generator', { agregat: true }) === true, 'agregát s benzínem stojí');
  over(pokus('generator', { agregat: false }) === false, 'agregát bez benzínu běží');
  over(pokus('televize', {}, { zap: 1 }) === true, 'zapnutá televize je tmavá');
  over(pokus('televize', { bezProudu: true }, { zap: 1 }) === false, 'televize hraje bez proudu');
  over(pokus('televize', {}, { zap: 0 }) === false, 'vypnutá televize hraje');
  G.floor = F;
  F.o.bezProudu = true;
  const R = F.rooms.find(r => r.flat === n)!.id,
    T = [3, 5].map(x => ({ k: 'televize', x, z: 1, ry: 0, seed: 1, room: R })) as any[],
    M = (G.c.puts[G.c.own[0]] = [...T]);
  prepniTelevizi(G, true, T[0]);
  over(!M.some(p => p.zap), 'televize se zapnula bez proudu');
  F.o.bezProudu = false;
  prepniTelevizi(G, true, T[0]);
  over(M[0].zap === 1 && M[1].zap === undefined, 'vypínač přepnul i druhou televizi');
  prepniTelevizi(G, false, T[0]);
  over(M[0].zap === 0, 'televize nejde vypnout');
}

// ——— voda ———
{
  const { G } = nova('vorkuta', 4242);
  let more = 0,
    sladka = 0;
  const M = Object.keys(MESTO)
    .flatMap(id => ((MESTO[id] as Male).typ ? [] : okoli(id)))
    .filter(m => ['rybarna', 'vraky', 'hraz', 'pila'].includes(m.typ));
  S.t = 720;
  while (obdobi() !== 2) S.t += 1440;
  for (const m of M.filter((_, i) => i % 2 === 0)) {
    presun(G, m.id);
    const E = (G.city = postav((S.cities[m.id] ||= nove(m.id)), true)),
      je = vodaMista(m.id);
    G.floor = null;
    for (const q of E.voda || []) {
      Object.assign(G.me, { px: (q[0] + q[2]) / 2, pz: (q[1] + q[3]) / 2 });
      const u = vodaU(G),
        z = E.led ? null : kolemVoda(G);
      if (E.led) continue;
      over(u === (E.mrtva?.length && u !== je ? u : je), `${m.id} (${m.typ}): voda ${u}, místo leží u: ${je}`);
      if (je === 'more') (more++, over(!z || !/řek/.test(z.cs), `${m.id}: z moře se pije řeka`));
      else (sladka++, over(z?.cs === 'Pít z řeky' || z?.cs === 'Sníst sníh' || !!E.mrtva?.length, `${m.id}: u řeky se nedá pít (${z?.cs})`));
    }
  }
  console.log(`${more} moří, ${sladka} řek`);
  over(more > 3 && sladka > 3, 'vod je málo, zkouška nic nezkouší');
  over(misto('soci') && vodaMista('soci') === undefined, 'město si vodu pozná z mapy samo');
}
void auto;
void dayN;
void klicTrati;
konec();

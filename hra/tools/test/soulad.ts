// Co hráč vidí, to platí: bod dá jednu věc, vrácený prodej neubere, co už umí, odnesený nábytek nedoroste, dvůr na cestách jede
// rychlostí, jakou má právě teď, a úkol vede tam, kde se dá opravdu splnit.
import { over, konec, nova, nacti, bez, kolej } from './svet';
import { S, add, dayN, has, kusy, obdobi, spend, temp } from '../../src/core/state';
import { Game } from '../../src/game/game';
import { POV, PRAHY, SCH } from '../../src/data/postava';
import { KRAJE } from '../../src/data/kraje';
import { MUSTEK, VAG_L, zacatek } from '../../src/data/vagony';
import { newSave } from '../../src/core/state';
import { prodat, vratProdej, predProdejem, slejProdej, type Auto, type Prodano } from '../../src/game/obchod';
import { denDvoru, tempoDvora, tempoLidu, zapisTok } from '../../src/game/dvory';
import { Floor, MODRA } from '../../src/world/interior';
import { PROPS } from '../../src/world/props';
import { makeMesto } from '../../src/world/mesto2';
import { bytyPatra, jeByty, jeDum } from '../../src/world/domy';
import { DIR, Yard } from '../../src/game/yard';
import { makeEstate } from '../../src/world/estate';
import { cenaStroje } from '../../src/game/vliv';
import { VLAK_X, VLAK_Z } from '../../src/world/souprava';
import { doCela, odpoj, presun, vagTah, vlakU, zastavka } from '../../src/game/souprava';
import * as P from '../../src/game/paluba';
import { dojel } from '../../src/game/jizda-vlaku';
import { zaplatUseky, cenaUseku, klicTrati } from '../../src/game/koleje';
import { poRuce } from '../../src/game/obchod';
import { zatop } from '../../src/game/stanice';
import { vzbudit } from '../../src/game/neklid';
import { kamUkol } from '../../src/ui/kam';
import { mista } from '../../src/game/misto';

const J = JSON.stringify;

// ═════════ body z pasu: zvednou vlastnost, zvyk k nim nepatří, a staré hry se srovnají ═════════
{
  const pas = (chybi: number) => {
    const a = { ...POV.hornik.a } as Record<string, number>;
    for (let i = 0, k = Object.keys(a); i < chybi;) for (const q of k) if (i < chybi && a[q] > 1) (a[q]--, i++);
    return a;
  };
  for (const n of [0, 1, 5, 21]) {
    nova('vorkuta', 188);
    const c = S.cities.vorkuta;
    newSave({ cls: 'hornik', name: 'Z', zena: false, tvar: {}, rod: 'sever', str: [], a: pas(n) } as any, 188, 'vorkuta', c);
    over((S.pasB || 0) === n && !S.pts && S.lvl === 1, `${n} nerozdaných bodů: z pasu ${S.pasB}, za úroveň ${S.pts}`);
    nacti();
    over((S.pasB || 0) === n && !S.pts, `${n} bodů po načtení: ${S.pasB}, ${S.pts}`);
  }
  // hra z dřívější verze: body z pasu ležely mezi body za úrovně
  for (const lvl of [1, 2, 7])
    for (const hot of [0, 2])
      for (const navic of [0, 1, 21])
        for (const nevybrano of [0, 1]) {
          nova('vorkuta', 188);
          S.lvl = lvl;
          S.moc = { ...(S.moc || {}), hot: Array.from({ length: hot }, (_, i) => ({ id: 'x' + i, den: 1, za: 20 })) } as any;
          const radne = lvl - 1 + hot;
          // co už hráč vybral, to se nepozná: nejvýš tolik, kolik úrovní opravdu má
          S.pts = nevybrano ? radne + navic : navic;
          delete S.pasB;
          const vse = S.pts;
          nacti();
          over(S.pts + (S.pasB || 0) === vse, `úroveň ${lvl}, ${hot} programů: z ${vse} bodů zbylo ${S.pts} a ${S.pasB}`);
          over(S.pts <= radne, `úroveň ${lvl}, ${hot} programů: za úrovně ${S.pts}, i když jich bylo ${radne}`);
        }
}
// ═════════ odložený výběr: nabídka zůstane, jak ji hráč viděl, dokud si nevybere ═════════
{
  const { G } = nova('vorkuta', 188);
  G.offer = Game.prototype.offer;
  G.ui.level = bez;
  const xp = (n: number) => Game.prototype.xp.call(G, n);
  S.lvl = 1;
  S.xp = S.pts = 0;
  S.pick = [];
  xp(400);
  const prvni = J(S.pick);
  over(S.pick!.length === 3 && S.pts >= 1, `první nabídka ${prvni}`);
  for (let i = 0; i < 6; i++) xp(900);
  over(J(S.pick) === prvni && S.pts > 2, `odložená nabídka se vyměnila: ${prvni} → ${J(S.pick)}`);
}
// ═════════ vrácený prodej: peníze i cvik zpátky, ale co už hráč umí, to umí dál ═════════
for (const start of [0, 24.9, 24.99, 49.95, 74.99, 99.99])
  for (const kolik of [1, 2, 5])
    for (const naraz of [0, 1]) {
      const { G } = nova('vorkuta', 188);
      S.dov.obc = start;
      S.inv = [];
      const L: Prodano[] = [];
      add(S.inv, kusy('ocel', 40));
      const pred = S.inv[0].n;
      for (let i = 0; i < kolik; i++) {
        const p: Prodano = { s: { ...S.inv[0], n: 4 }, c: 0, kam: 'batoh' };
        predProdejem(p);
        p.c = prodat(G, S.inv[0], 4, 'batoh', p);
        if (naraz && L[0]) slejProdej(L[0], p);
        else L.push(p);
      }
      const nej = S.dov.obc,
        prah = Math.max(0, ...PRAHY.filter(h => h <= nej));
      over(nej > start || start > 99, `prodej nic nenaučil: ${start} → ${nej}`);
      let vratilo = 0;
      for (const p of L.reverse()) if (vratProdej(G, p)) vratilo++;
      const t = `cvik ${start}, ${kolik}× ${naraz ? 'najednou' : 'po jednom'}: `;
      over(vratilo === L.length && has(S.inv, 'ocel') === pred, t + `vrátilo se ${vratilo} prodejů, ocel ${has(S.inv, 'ocel')}`);
      over(S.dov.obc >= prah && S.dov.obc <= nej, t + `po vrácení ${S.dov.obc}, práh ${prah}`);
      over(Math.abs(S.dov.obc - Math.max(prah, start)) < 0.01, t + `po vrácení ${S.dov.obc} místo ${Math.max(prah, start)}`);
    }
// ═════════ dvůr na cestách: pomůže-li něco strojům, je to znát hned druhý den, a když to skončí, zase to přestane ═════════
{
  const E = makeEstate(777, { biome: 'sever', first: true, ruin: 0.29 } as any),
    a = { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 };
  const dvur = () => {
    const c: any = { id: 'vorkuta', kraj: 'sever', seed: 777, danger: 1, biome: 'sever', base: E.home, own: [], houses: {}, doors: {}, boxes: {} };
    Object.assign(c, { dead: {}, seen: '', stations: {}, puts: {}, crew: [], day: 1, trail: [], tips: [], news: [], raid: 0, met: {} });
    newSave({ name: 'Z', cls: 'hornik', zena: false, tvar: {}, rod: 'sever', str: [], a } as any, 777, 'vorkuta', c);
    S.vyz = ['vrt'];
    S.cesty = [];
    S.t = 20 * 1440 + 720;
    const Y = new Yard(c, E),
      m = Y.put('vrt', 34, 27, 0);
    Y.vyber(
      m,
      Math.max(
        0,
        Y.recs(m).findIndex((r: any) => r.out === 'voda')
      )
    );
    Y.put('sklad', 32, 26, 0);
    Y.put('sklad', 32, 34, 0);
    Y.put('sklad', 32, 38, 0);
    Y.index();
    Y.env = { vitr: 0, T: temp(), led: false, snih: false, obd: obdobi(), spi: false } as any;
    Y.run(120);
    const G = { c, city: E, yard: Y, yspeed: Game.prototype.yspeed } as any;
    zapisTok(G);
    return { c, G };
  };
  const zajatci = (c: any, n: number, dni = 90) => (c.zaj = Array.from({ length: n }, () => dayN() + dni));
  const ZMENY: [string, (c: any) => void, (c: any) => void][] = [
    ['nic', bez, bez],
    ['cesta inženýra', () => S.cesty.push('inzenyr'), () => (S.cesty = [])],
    ['zajatci u strojů', c => zajatci(c, 5), c => zajatci(c, 0)],
    ['brigáda', c => (c.vyhl = 'brigada'), c => delete c.vyhl],
    ['prapor', c => (c.yard.serie = 6), c => (c.yard.serie = 0)]
  ];
  for (const [jak, zapni, vypni] of ZMENY) {
    const { c, G } = dvur(),
      den = () => {
        // prázdný sklad: ať den nezastaví plno
        S.store = [];
        S.t += 1440;
        denDvoru(G, [], true);
        return has(S.store, 'voda');
      },
      tempo = () => tempoDvora(c) * tempoLidu(G);
    den();
    const klid = den(),
      t0 = tempo();
    zapni(c);
    const po = [den(), den()],
      t1 = tempo();
    vypni(c);
    const zpet = [den(), den()];
    over(klid > 20, `${jak}: vrt za den dal ${klid}`);
    over(jak === 'nic' ? t1 === t0 : t1 > t0 * 1.05, `${jak}: tempo ${t0} → ${t1}`);
    for (const x of po) over(Math.abs(x / klid - t1 / t0) < 0.05, `${jak}: s pomocí ${po}, bez ní ${klid}, má to být ${(t1 / t0).toFixed(2)}×`);
    for (const x of zpet) over(Math.abs(x / klid - 1) < 0.05, `${jak}: po skončení ${zpet}, předtím ${klid}`);
  }
}

// ═════════ byt: odnesený nábytek nedoroste a vedle něj zůstane, co tam stálo ═════════
{
  let bytu = 0,
    tv = 0,
    kusu = 0;
  KRAJE.forEach((k, i) => {
    const e = makeMesto(9100 + i * 13, { kraj: k.id, vel: 2, tags: [], obd: 0, ruin: 0.3 } as any),
      B = e.blds.filter(jeByty).slice(0, 2);
    for (const b of B)
      for (const f of [0, b.floors - 1]) {
        const postav = (gone?: Record<string, 1 | 2>) => new Floor(b, 0, f, 500 + i, { kraj: k.id, svetlo: () => MODRA, gone }),
          F = postav(),
          tvs = (Q: Floor) => Q.puts.filter(p => p.k === 'televize').length,
          otisk = (Q: Floor, bezK: any) =>
            J(
              Q.nabytek()
                .filter(q => q.id !== bezK && (PROPS as any)[q.kind].solid)
                .map(q => [q.id, Q.lvl.solid[Q.lvl.i(q.x, q.z)], Q.seats.filter(s => s.m[0] === q.x && s.m[1] === q.z).length])
                .sort()
            );
        bytu++;
        for (const q of F.nabytek()) {
          const Q = postav({ [q.id]: 1 });
          kusu++;
          over(!Q.nabytek().some(x => x.id === q.id), `${k.id} ${b.id}/${f}: ${q.id} je po odnesení zpátky`);
          // co stálo na odneseném kusu nebo se k němu vztahovalo, smí zmizet; o místo a o překážku ale nikdo jiný nepřijde
          const ma = new Map<string, any>(JSON.parse(otisk(Q, q.id)).map((x: any) => [x[0], J(x)]));
          for (const x of JSON.parse(otisk(F, q.id))) {
            const y = ma.has(x[0]) && JSON.parse(ma.get(x[0]));
            // uvolnit se místo smí, zmizet ne
            over(!y || (y[1] === x[1] && y[2] >= x[2]), `${k.id} ${b.id}/${f}: bez ${q.id} se změnil ${J(x)} → ${J(y)}`);
          }
          if (q.kind !== 'televize') continue;
          tv++;
          over(tvs(Q) === tvs(F) - 1, `${k.id} ${b.id}/${f}: televizí bylo ${tvs(F)}, po odnesení ${tvs(Q)}`);
          over(
            !Q.seats.some(s => s.tv && !Q.puts.some(p => p.k === 'televize' && p.room === s.room)),
            `${k.id} ${b.id}/${f}: kouká se na televizi, která tu není`
          );
        }
      }
  });
  over(bytu > 40 && tv > 40 && kusu > 1000, `zkoušelo se málo: pater ${bytu}, televizí ${tv}, kusů ${kusu}`);
}
// ═════════ stavění doma: kolem sebe se nikdo nezazdí, ale jinak je kde stavět ═════════
{
  let slo = 0,
    zavrelo = 0;
  KRAJE.forEach((k, i) => {
    const e = makeMesto(9300 + i * 7, { kraj: k.id, vel: 2, tags: [], obd: 0, ruin: 0.3, prvni: true } as any),
      h = e.home,
      own = new Set([1, 2]),
      F = new Floor(e.blds[h.b], h.sec, h.floor, 700 + i, { kraj: k.id, own }),
      L = F.lvl;
    for (const R of F.rooms.filter(r => r.flat))
      for (const ja of R.cells) {
        const volno = ([x, z]: [number, number]) => L.in(x, z) && !L.solid[L.i(x, z)] && F.room(x, z) === R;
        // kdo stojí u dveří, ten vyjde vždycky
        if (!volno(ja) || (F as any).keep.has(L.i(...ja))) continue;
        const N = DIR.map(([a, c]) => [ja[0] + a, ja[1] + c] as [number, number]).filter(volno);
        if (N.length !== 2) continue;
        // kout, do kterého se chodí ze dvou stran: jedna už je zastavěná
        for (const [prvni, druhy] of [N, [...N].reverse()]) {
          // u dveří se stavět nedá, tam by první židle nikdy nestála
          if ((F as any).keep.has(L.i(...prvni))) continue;
          over(
            F.smi('zidle', ...prvni, 0) === F.smi('zidle', ...prvni, 0, ja),
            `první židle na ${prvni} vadí hráči na ${ja}, i když odtud ještě vyjde`
          );
          L.solid[L.i(...prvni)] = 1;
          const bezMe = F.smi('zidle', ...druhy, 0),
            r = F.smi('zidle', ...druhy, 0, ja),
            vedle = F.smi('zidle', ...druhy, 0, prvni);
          L.solid[L.i(...prvni)] = 0;
          if (bezMe) over(r === bezMe, `„${bezMe}“ × „${r}“`);
          else {
            zavrelo++;
            over(r, `židle na ${druhy} zavře hráče na ${ja} a hra ji nechá postavit`);
            over(!vedle, `jinde stojící hráč židli v prázdném koutě postavit nesmí: ${vedle}`);
          }
          slo++;
        }
      }
  });
  over(slo > 100 && zavrelo > 20, `koutů ${slo}, zavřít by se šlo ${zavrelo}×`);
}
// ═════════ první pás: dokud šrot nemá kam dojet, úkol ukazuje, kudy ho dotáhnout, a po dotažení opravdu teče ═════════
{
  let mezer = 0,
    koncu = 0;
  KRAJE.forEach((k, i) => {
    for (const s of [0, 1]) {
      const { G } = nova(k.start, 4000 + i * 17 + s),
        Y = G.yard;
      Y.starter();
      const m = Y.y.m.find((q: any) => q.k === 'rypadlo');
      if (!m || !Y.y.b.length) continue;
      const cely = Y.dira();
      Y.smery(cely).forEach((d: number, n: number) => Y.lay(cely[n][0], cely[n][1], d, false, 0));
      Y.index();
      S.goals = { ...S.goals, krabice: 1, rypadlo: 1 } as any;
      delete S.goals.pas;
      const t = `${k.start}/${s}: `;
      over(!G.chybiPas().length && G.pasCeka() && Y.pasDojede(), t + 'celý pás se tváří jako rozbitý');
      // pořadí políček od rypadla ke skladu
      const cesta: any[] = [];
      for (let b = Y.rt.get(m).outs.find((q: any) => Y.isBelt(q)); b && Y.isBelt(b); b = Y.nx.get(b)) cesta.push(b);
      if (cesta.length < 3) continue;
      const zaloha = J(Y.y.b);
      const zkus = (od: number, kolik: number, co: string) => {
        Y.y.b = JSON.parse(zaloha);
        Y.y.made = {};
        Y.index();
        for (const b of cesta.slice(od, od + kolik)) Y.y.b = Y.y.b.filter((q: any) => q.x !== b.x || q.z !== b.z);
        Y.index();
        const D = G.chybiPas();
        over(!Y.pasDojede() && !G.pasCeka(), `${t}${co} ${kolik}: hra tvrdí, že je pás celý`);
        over(D.length > 0, `${t}${co} ${kolik}: neukáže se, kde pás chybí`);
        const sm = Y.smery(D);
        D.forEach((q: any, n: number) => Y.lay(q[0], q[1], sm[n], false, 0));
        Y.index();
        over(Y.pasDojede() && !G.chybiPas().length && G.pasCeka(), `${t}${co} ${kolik}: po dotažení pás pořád nevede: ${J(D)}`);
        m.hp = Y.hpMax('rypadlo');
        S.store = [];
        Y.y.made = {};
        Y.run(180);
        over(Y.y.made['>srot'] > 0, `${t}${co} ${kolik}: po dotažení šrot do skladu nejede`);
      };
      const N = cesta.length;
      for (let n = 1; n <= Math.min(4, N - 2); n++) (zkus(N - n, n, 'konec'), koncu++);
      if (N > 4) (zkus(1, Math.min(3, N - 3), 'prostředek'), mezer++);
    }
  });
  over(koncu > 20 && mezer > 5, `konců ${koncu}, mezer ${mezer}`);
}
// ═════════ úkoly na stroj: chtějí přesně to, co stavba opravdu stojí, i se slevou ═════════
for (const sleva of [0, 1])
  for (const id of ['pec', 'kreslirna', 'ustav', 'kulomet']) {
    const { G } = nova('vorkuta', 188);
    S.vyz = [];
    if (sleva) S.umi = Object.keys(SCH);
    const cena = J(cenaStroje(id as any));
    G.yard.y.m = [];
    over(J(G.naUkol(id)) === cena, `${id}, sleva ${sleva}: úkol chce ${J(G.naUkol(id))}, stavba ${cena}`);
    S.store = cenaStroje(id as any).map(([i, n]) => kusy(i, n));
    over(!G.chybiNa(id).length && G.can(cenaStroje(id as any)), `${id}, sleva ${sleva}: je na to všechno, a prý chybí ${J(G.chybiNa(id))}`);
  }
// ═════════ úkol „Prohledej cizí byt“ vede jen tam, kde nějaký cizí byt je; trafostanice podle skutečného stavu ═════════
{
  let vedl = 0,
    jinam = 0;
  KRAJE.forEach((k, i) => {
    const { G } = nova(k.start, 5000 + i);
    G.floor = null;
    let cil: any = null;
    G.room = () => null;
    G.goto = G.jdi = bez;
    const ui: any = { G, close: bez, map: bez, vejdi: (e: any) => (cil = e), toast: bez },
      E = G.city.entries;
    for (const e of E) {
      G.me.x = e.out[0];
      G.me.z = e.out[1];
      G.me.px = e.out[0] + 0.5;
      G.me.pz = e.out[1] + 0.5;
      cil = null;
      const q = kamUkol(ui, 'vchod');
      if (q?.t !== 'Vejdeš dovnitř.') {
        jinam++;
        continue;
      }
      q.f();
      over(cil, `${k.start}: slíbí vchod a nikam nevejde`);
      if (!cil) continue;
      vedl++;
      const b = G.city.blds[cil.b],
        cizi = jeByty(b) && Array.from({ length: b.floors }, (_, f) => bytyPatra(b, cil.sec, f).length).some(n => n > 0);
      over(cizi, `${k.start}: posílá do ${b.kind}, kde se nebydlí`);
    }
    const T = G.city.spots.filter((s: any) => /^trafo\d/.test(s.t));
    G.c.trafo = 0;
    for (let n = 0; n <= T.length; n++) {
      over(
        !!kamUkol(ui, 'trafo') === n < T.length,
        `${k.start}: opraveno ${n} z ${T.length} trafostanic a úkol ${kamUkol(ui, 'trafo') ? 'někam vede' : 'nikam nevede'}`
      );
      const L = mista(G).filter(q => /^trafo\d/.test(q.id));
      over(L.filter(q => q.t === 'Bzučí.').length === n, `${k.start}: opraveno ${n}, na plánu bzučí ${L.filter(q => q.t === 'Bzučí.').length}`);
      if (T[n]) G.c.trafo |= 1 << +T[n].t.slice(5);
    }
  });
  over(vedl > 100 && jinam > 10, `dovnitř ${vedl}×, jinam ${jinam}×`);
}
// ═════════ výměna lokomotivy v čele: tah se měří na tom, co z ní opravdu bude, a každý stroj si nechá svůj stav ═════════
{
  let slo = 0,
    neslo = 0;
  for (const [t, t2] of [
    ['parni', 'vlak'],
    ['vlak', 'parni'],
    ['parni', 'parni']
  ])
    for (const st of [3, 40, 100])
      for (const st2 of [3, 40, 100])
        for (const n of [1, 3, 5, 6, 8, 11]) {
          const { a } = kolej(
            'vorkuta',
            Array.from({ length: n }, (_, i) => (i ? 'nakladni' : 'sluzba'))
          );
          Object.assign(a, { t, st, lok: [{ t: t2, st: st2 }] });
          const pred = J(a),
            kusy1 = J([[t, st], [t2, st2]].sort()), // prettier-ignore
            r = doCela(a as Auto, 0),
            jak = `${t} ${st} % za ${t2} ${st2} %, vagonů ${n}: `;
          over(kusy1 === J([[a.t, a.st], ...a.lok.map((q: any) => [q.t, q.st])].sort()), jak + `stroje si vyměnily stav: ${J([a.t, a.st, a.lok])}`);
          if (r) (neslo++, over(J(a) === pred, jak + 'odmítnutá výměna vlak změnila'));
          else (slo++, over(vagTah(a) >= n && a.t === t2 && a.st === st2, jak + `v čele utáhne ${vagTah(a)}`));
        }
  over(slo > 30 && neslo > 10, `výměn ${slo}, odmítnuto ${neslo}`);
}
// ═════════ přestavba vlaku: co leží na zemi, v zásuvkách a nastražené pasti jede s vagonem, z odpojeného se neztratí nic ═════════
{
  const VAGS = ['sluzba', 'spaci', 'nakladni', 'dilna'],
    krok = VAG_L + MUSTEK,
    X = (i: number, dx = 5) => VLAK_X + zacatek(i) + dx,
    patro = '0/0/0';
  const postav = () => {
    const { G, a } = kolej('vorkuta', [...VAGS]);
    S.vlak = { a: a.id } as any;
    vlakU(a, 'vorkuta');
    const c = a.ves;
    c.pasti = [];
    c.boxes = {};
    VAGS.forEach((_, i) => {
      c.pasti.push({ t: 'past', k: patro, x: X(i, 7), z: VLAK_Z + 2 });
      c.boxes[`pytel|${patro}|${X(i)},${VLAK_Z + 2}|Tvoje věci|1`] = [kusy('ocel', i + 1)];
      c.boxes[`${patro}:skrin${X(i, 2)},${VLAK_Z + 1}`] = [kusy('chleb', i + 1)];
      // můstek za vagonem patří k němu, za posledním žádný není
      if (i < VAGS.length - 1) c.boxes[`pytel|${patro}|${X(i, VAG_L)},${VLAK_Z + 2}|Hromádka|1`] = [kusy('drevo', i + 1)];
    });
    return { G, a, c };
  };
  const soucet = (a: any) => {
    const o: Record<string, number> = { past: a.ves.pasti.length };
    for (const L of [a.nak, ...Object.values(a.ves.boxes)] as any[]) for (const s of L) o[s.i] = (o[s.i] || 0) + s.n;
    return J([o.past, o.ocel, o.chleb, o.drevo]);
  };
  /** Všechno, co leží na přesném místě, leží uvnitř vlaku. */
  const uvnitr = (a: any, t: string) => {
    const konec = VLAK_X + zacatek(a.vag.length) - MUSTEK;
    for (const p of a.ves.pasti) over(p.x >= VLAK_X && p.x < konec, `${t}: past na ${p.x}, vlak končí na ${konec}`);
    for (const k of Object.keys(a.ves.boxes)) {
      const x = +(/(-?\d+),-?\d+(\||$)/.exec(k)?.[1] ?? VLAK_X);
      over(x >= VLAK_X && x < konec, `${t}: ${k} leží za koncem vlaku (${konec})`);
    }
  };
  for (let z = 0; z < VAGS.length; z++)
    for (let na = 0; na < VAGS.length; na++) {
      const { a, c } = postav(),
        pred = soucet(a),
        kam = presun(a, z, na),
        t = `vagon ${z} na ${na}`;
      over(soucet(a) === pred, `${t}: ${pred} → ${soucet(a)}`);
      uvnitr(a, t);
      VAGS.forEach((_, i) => {
        over(c.boxes[`pytel|${patro}|${X(kam[i])},${VLAK_Z + 2}|Tvoje věci|1`]?.[0].n === i + 1, `${t}: pytel z vagonu ${i} nejel s ním`);
        over(c.boxes[`${patro}:skrin${X(kam[i], 2)},${VLAK_Z + 1}`]?.[0].n === i + 1, `${t}: skříň z vagonu ${i} nejela s ním`);
        over(c.pasti.some((p: any) => p.x === X(kam[i], 7)), `${t}: past z vagonu ${i} nejela s ním`); // prettier-ignore
      });
    }
  for (let i = 0; i < VAGS.length; i++) {
    const { a, c } = postav(),
      pred = JSON.parse(soucet(a)),
      kam = odpoj(a, i),
      t = `odpojený vagon ${i}`,
      po = JSON.parse(soucet(a));
    // past z odpojeného vagonu je teď mezi věcmi
    over(J(po) === J(pred) || (po[0] === pred[0] && J(po.slice(1)) === J(pred.slice(1))), `${t}: ${J(pred)} → ${J(po)}`);
    over(c.pasti.length === VAGS.length - 1, `${t}: nastražených pastí zbylo ${c.pasti.length}`);
    uvnitr(a, t);
    VAGS.forEach(
      (_, q) => q !== i && over(c.boxes[`pytel|${patro}|${X(kam[q])},${VLAK_Z + 2}|Tvoje věci|1`]?.[0].n === q + 1, `${t}: pytel z vagonu ${q}`)
    );
  }
  // starší hra: věci zůstaly za koncem kratšího vlaku
  const { a, c } = postav(),
    pred = soucet(a);
  a.vag = VAGS.slice(0, 2);
  c.puts = {};
  a.vyb = 0;
  vlakU(a, 'vorkuta');
  over(soucet(a) === pred || JSON.parse(soucet(a)).slice(1).join() === JSON.parse(pred).slice(1).join(), `starší hra: ${pred} → ${soucet(a)}`);
  for (const k of Object.keys(a.ves.boxes)) if (k.startsWith('pytel') && !k.includes('?')) over(+k.split('|')[2].split(',')[0] < VLAK_X + 2 * krok + MUSTEK, `starší hra: ${k} je pořád za vlakem`); // prettier-ignore
}
// ═════════ čekání za jízdy skončí, když vlak brzdí: u příhody, nebo v cíli ═════════
for (const ud of [[], [[0.4, 'x']]] as any[])
  for (const zbyva of [30, 200, 900]) {
    const { a } = kolej();
    S.vlak = { a: a.id } as any;
    vlakU(a, 'vorkuta');
    over(zastavka() === 0, 'stojící vlak prý někde zastaví');
    S.vlak!.j = { od: 'vorkuta', kam: 'inta', t0: S.t, t1: S.t + zbyva, km: 250, pres: ['vorkuta', 'inta'], ud } as any;
    const ma = ud.length ? S.t + zbyva * 0.4 : S.t + zbyva;
    over(Math.abs(zastavka() - ma) < 0.01, `za ${zbyva} min, příhod ${ud.length}: zastaví ${zastavka()} místo ${ma}`);
    over(Math.abs(vzbudit({ yard: null } as any) - ma) < 0.01, `za ${zbyva} min: spáče nic nevzbudí`);
  }
// ═════════ kolejnice zaplacené předem: vrátí se jen to, co se na trať opravdu nespotřebovalo ═════════
for (const spotreba of [0, 1, 2, 3])
  for (const kolejnic of [4, 5, 8]) {
    const { G, a } = kolej();
    S.trate = [];
    S.vlak = { a: a.id } as any;
    a.nak = [kusy('uhli', 200), kusy('kolej', kolejnic), kusy('ocel', 3), kusy('prkna', 90), kusy('hrebiky', 90)];
    vlakU(a, 'vorkuta');
    S.store = a.nak;
    const U: [string, string][] = [['vorkuta', 'inta'], ['inta', 'pecora']], // prettier-ignore
      oceli = () => has(a.nak, 'kolej') * 5 + has(a.nak, 'ocel'),
      cena = (u: [string, string]) => cenaUseku(...u).co.find(q => q[0] === 'ocel')?.[1] || 0,
      pred = oceli();
    if (pred < cena(U[0]) + cena(U[1])) continue;
    const mat = { co: zaplatUseky(U as any), ocel: poRuce('ocel') },
      opr = U.map(u => ({ k: klicTrati(...u), co: cenaUseku(...u).co, min: 100 })),
      uziti = Math.min(spotreba, has(a.nak, 'ocel'));
    // cestou se z volné oceli něco vyrobí
    if (uziti) spend([a.nak], 'ocel', uziti);
    const puv = { od: 'vorkuta', kam: 'pecora', t0: S.t, t1: S.t + 900, km: 500, pres: ['vorkuta', 'inta', 'pecora'], ud: [], mat, opr };
    const j: any = { ...puv, kam: 'inta', pres: ['vorkuta', 'inta'], opr: opr.slice(0, 1), puv };
    S.vlak!.j = j;
    S.t = j.t1;
    dojel(G, a, j);
    const ma = pred - cena(U[0]) - uziti,
      t = `kolejnic ${kolejnic}, cestou spotřebováno ${uziti}: `;
    over(oceli() <= ma && oceli() > ma - 5, t + `oceli i v kolejnicích zbylo ${oceli()}, má jí být ${ma}`);
  }
// ═════════ odhad ve vlaku: syrové jídlo počítá jen, dokud je na čem ho uvařit ═════════
{
  let vyhaslo = 0;
  for (const drivi of [0, 1, 2, 6])
    for (const jidlo of ['brambory', 'tusonka'])
      for (const sytost of [54, 30]) {
        const { G, a } = kolej('vorkuta', ['sluzba']);
        S.vlak = { a: a.id } as any;
        a.nak = [kusy(jidlo, 20), ...(drivi ? [kusy('drevo', drivi)] : [])];
        vlakU(a, 'vorkuta');
        S.store = a.nak;
        G.c = S.cities[S.city];
        for (const k of ['tok', 'tempo', 'warmFlow', 'rad', 'poSmrti']) if ((Game.prototype as any)[k]) G[k] = (Game.prototype as any)[k];
        G.isHome = () => true;
        G.floor = { b: { id: 0 }, sec: 0, f: 0, rooms: [] };
        G.room = () => ({ flat: 1 });
        Object.assign(S, { food: sytost, water: 92, warm: 100, nrg: 62 });
        S.eq = {};
        zatop(G);
        const od = Game.prototype.odhad.call(G, 600, { rest: true }),
          topi = G.c.topi;
        // totéž doopravdy, minutu po minutě stejnými pravidly
        const t0 = S.t + 600;
        S.t = t0;
        Game.prototype.useky.call(G, 600, { rest: true }, (d: number, ub: number[]) => {
          S.food = Math.max(0, S.food - ub[0]);
          S.water = Math.max(0, S.water - ub[1]);
          P.palubaKus(G, d);
        });
        if (S.food < 40 && drivi && jidlo === 'brambory') vyhaslo++;
        over(topi !== undefined || !drivi, `${jidlo}, dřeva ${drivi}: kamna nešla zapálit`);
        over(Math.abs(S.food - od[0]) < 3, `${jidlo}, dřeva ${drivi}, sytost ${sytost}: odhad ${od[0].toFixed(1)}, doopravdy ${S.food.toFixed(1)}`);
      }
  over(vyhaslo > 0, 'v žádném pokusu nedohořelo dřív, než přišel hlad');
}
konec();

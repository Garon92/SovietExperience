// Co hra napíše, to se stane: den a hodina tmy, čas u pumpy, co příhoda přidala nebo vzala, kolik kdo dostane a co má hráč u sebe.
// A co hráč začal, to zavřená hra ani přeskočená scéna nezruší: oheň, hovor, nové období, domluva s tím, kdo ještě čeká.
import { over, konec, nova, nacti, presun, osoba, bez, pocet } from './svet';
import { S, add, jeZam, kusy, mk, pancirKusu, temp, zamkni, type Crew, type St } from '../../src/core/state';
import { R } from '../../src/core/rng';
import { Game } from '../../src/game/game';
import * as TM from '../../src/game/tma';
import * as H from '../../src/game/hlasy';
import { VSECHNY } from '../../src/data/hlasy';
import { MALE } from '../../src/data/hlasy-male';
import { SIT } from '../../src/data/situace';
import { ROAD, type Fx, type Vol } from '../../src/data/events';
import { PORUCHY } from '../../src/data/poruchy';
import { SCENY } from '../../src/data/vztahy';
import { ZACATKY } from '../../src/data/zacatky';
import { ITEMS } from '../../src/data/items';
import { JOBS } from '../../src/data/rules';
import { KRAJE } from '../../src/data/kraje';
import { mistoHlasu } from '../../src/data/mista';
import { postav } from '../../src/game/svet';
import { ohne } from '../../src/world/pridane';
import { klicVenku, rozdelal, horiDal } from '../../src/game/mojeulice';
import { delat, pouzijVenku, trvaV, vratTelefon } from '../../src/game/venku';
import { cisloObd, nalezU, tikObdobi } from '../../src/game/obdobi';
import { SPD } from '../../src/game/units';
import { povest, smi, ucin, zRukyJde } from '../../src/game/rezie';
import { chteji, signal } from '../../src/game/radio';
import { vysledek } from '../../src/ui/prihoda';
import { chtejiHtml } from '../../src/ui/chteji';
import { lepsiNaDruha } from '../../src/ui/porovnej';
import { PRACED, jinaPrace, naCo, novyCrew } from '../../src/game/domov';
import { naucene } from '../../src/game/vztahy';
import { denVyprav, vysli } from '../../src/game/vyprava';
import { lezi } from '../../src/game/parta';
import { moznosti, odpovez } from '../../src/game/rozhovor';
import { clovekTady } from '../../src/game/people';
import { okrad } from '../../src/game/umim';
import { denDoma } from '../../src/game/domov';

const J = JSON.stringify,
  DEN = 1440;

// ═════════ tma: den a hodina, které hra napíše, jsou den a hodina, kdy se to stane ═════════
/** Z „dnes ve 22.30“, „zítra ve 22.30“ a „za 3 dny ve 22.30“ čas na světě. */
const kdy = (t: string) => {
  const za = t.startsWith('dnes') ? 0 : t.startsWith('zítra') ? 1 : +(/za (\d+)/.exec(t)?.[1] ?? NaN),
    [, h, m] = / ve (\d+)\.(\d+)/.exec(t) || [];
  return (Math.floor(S.t / DEN) + za) * DEN + +h * 60 + +m;
};
for (const min of [0, 1, 300, 600, 719, 720, 721, 1000, 1349, 1350, 1439]) {
  const { G } = nova('vorkuta');
  S.dif = 1;
  S.svit = { inta: 1 };
  S.t = 20 * DEN + min;
  TM.denTmy([]);
  const h = S.tma?.hr;
  if (!over(!!h, `v ${min}. minutě dne se tma neohlásila`)) continue;
  // kdy to doopravdy přijde
  const t0 = S.t;
  let prijde = 0;
  for (S.t = t0; S.t < t0 + 9 * DEN && !prijde; S.t++) if (TM.jeCas()) prijde = S.t;
  S.t = t0;
  over(prijde > t0 || min >= 1350, `ohlášená tma přišla hned (${min})`);
  for (let t = t0; t < prijde; t += 97) {
    S.t = t;
    const o = TM.ohrozene().find(q => q.stav === 'hrozi')!,
      rek = TM.kdyTma(o.za),
      vol = TM.posily(G).find(v => /^(Zůstat|Dojet)/.test(v.cs));
    over(kdy(rek) === prijde, `den ${Math.floor(t / DEN)}, minuta ${t % DEN}: hra píše „${rek}“, přijde ale v čase ${prijde - t} minut`);
    if (vol && / ve /.test(vol.vp || '')) over(kdy(vol.vp!) === prijde, `volba píše „${vol.vp}“`);
  }
}
// opravář: „za 1 den“ je do rána, ať vyrazil kdykoliv, a delší cesta trvá, kolik je napsáno
for (const [m, k] of [
  ['inta', 'sever'],
  ['vladivostok', 'dalny']
])
  for (const min of [1, 300, 719, 720, 1000, 1439]) {
    const { G } = nova('vorkuta');
    S.dif = 1;
    S.svit = { [m]: 1 };
    S.t = 20 * DEN + min;
    TM.denTmy([]);
    delete S.tma!.hr;
    TM.zhasniMesto(m, k);
    S.tma!.m[m].zp += 9;
    const op = TM.denOpravy(m),
      v = TM.zhasleOkno(G, m).s.o.find((q: any) => q.cs.startsWith('Poslat opraváře'));
    if (!over(!!v, `${m}: opraváře nejde poslat`)) continue;
    over(v.vp?.includes(String(op)), `${m}: tlačítko slibuje „${v.vp}“, cesta trvá ${op}`);
    v.ok.fce();
    const slib = TM.ohrozene().find(q => q.m === m)!.za;
    over(slib === op, `${m} v ${min}: po odeslání píše ${slib} dní místo ${op}`);
    let dni = 0;
    while (TM.zhaslo(m) && dni < 20) {
      S.t = (Math.floor(S.t / DEN) + 1) * DEN;
      dni++;
      TM.denTmy([]);
    }
    over(dni === op, `${m}: opravář vyrazil v ${min}. minutě a svítí ${dni}. den, slíbeno ${op}`);
  }
// nejlehčí obtížnost jen bliká: nic se tam neprodává a nic nezhasne
for (let i = 0; i < 40; i++) {
  const { G } = nova('vorkuta', 188 + i);
  S.dif = 0;
  S.svit = { inta: 1 };
  S.t = 20 * DEN + 600;
  TM.denTmy([]);
  if (!S.tma?.hr) continue;
  over(!TM.posily(G).some(v => v.rub), 'na lehkou obtížnost se dá platit hlídka, která nic nezmění');
  over(TM.ohrozene()[0].p === 100, 'město, které nezhasne, má napsanou šanci ' + TM.ohrozene()[0].p);
  S.t = S.tma.hr.n * DEN + 1350;
  TM.rozhodni();
  over(TM.zhaslo('inta') === false, 'na lehkou obtížnost zhaslo');
}
// kde hráč mezitím bydlí, tam už nic nehrozí a nic se tam neprodává
{
  const { G } = nova('vorkuta');
  S.dif = 1;
  S.svit = { inta: 1 };
  S.t = 20 * DEN + 600;
  TM.denTmy([]);
  over(!!TM.hrozba() && TM.ohrozene().length === 1, 'nic nehrozí');
  for (const m of TM.sousedni('inta')) S.svit[m] = 1;
  const okraj = TM.okraj('inta');
  over(!!TM.hrozba() === !!okraj, 'varování platí jinak než pravidlo o okraji');
  over(!!TM.coSTmou(G, 'inta') === !!okraj, 'okno se otevře, i když už nic nehrozí');
  over(TM.ohrozene().length === (okraj ? 1 : 0), 'mapa hlásí ohrožení, které už není');
}

// ═════════ nálezy ročního období: co hráč vybral, neposune zbytek ═════════
{
  let mist = 0;
  for (const seed of [188, 4242, 9001, 77, 1234])
    for (const id of ['vorkuta', 'saratov', 'kyjev'])
      for (const den of [3, 10, 17, 24]) {
        const { G } = nova(id, seed);
        S.t = DEN * (den - 1) + 700;
        const nal = () => {
            const E = postav(S.cities[id], true);
            return E.props.filter(p => p.sez && !p.off).map(p => J([p.sez, p.k, p.x, p.z, !!nalezU(p)?.pryc]));
          },
          vse = nal();
        mist += vse.length;
        for (let i = 0; i < 1 << vse.length; i++) {
          const V = vse.filter((_, j) => i & (1 << j)).map(q => JSON.parse(q)[0]);
          G.c.venku = Object.fromEntries(V.map(s => ['s:' + s, S.t + 9999]));
          // co se odnese, zmizí; co se jen prohledá, stojí dál na svém místě
          over(
            J(nal()) === J(vse.filter(q => !V.includes(JSON.parse(q)[0]) || !JSON.parse(q)[4])),
            `${id}/${seed}, den ${den}: po vybrání ${V} se zbytek přestěhoval`
          );
        }
      }
  over(mist > 40, `nálezů bylo jen ${mist}`);
}

// ═════════ oheň, který hráč rozdělal, hoří i po načtení a po odjezdu dohoří ═════════
{
  let ohnu = 0;
  // vyhaslé ohniště čeká tam, kde za hlasem už nikdo není
  for (const v of VSECHNY.filter(v => ['nahravka', 'cisla', 'ticho'].includes(v.d))) {
    const { G } = nova('vorkuta'),
      kam = mistoHlasu(v.id);
    if (!kam) continue;
    presun(G, kam);
    G.load();
    // u tohohle hlasu nikdo netopí
    ohne(G.city, false);
    const E = G.city,
      p = E.props.find((q: any) => q.zhasle && !q.off);
    if (!p) continue;
    ohnu++;
    rozdelal(G.c, E, p);
    over(!p.zhasle && p.on, 'rozdělaný oheň nehoří');
    const kl = klicVenku(E, E.props.indexOf(p), p),
      znovu = () => {
        nacti();
        G.load();
        ohne(G.city, false);
        horiDal(G.c, G.city);
        return G.city.props.find((q: any, i: number) => klicVenku(G.city, i, q) === kl);
      };
    for (let i = 0; i < 2; i++) {
      const q = znovu();
      over(q && q.on && !q.zhasle, `${kam}: po ${i + 1}. načtení oheň nehoří`);
    }
    presun(G, 'vorkuta');
    presun(G, kam);
    const q = znovu();
    over(q?.zhasle && !q.on, `${kam}: oheň hoří, i když u něj dávno nikdo není`);
    if (ohnu > 5) break;
  }
  over(ohnu > 2, `vyhaslých ohňů bylo jen ${ohnu}`);
}

// ═════════ pumpa a telefon ═════════
{
  let mrzlo = 0;
  for (const den of [2, 5, 9, 16, 23])
    for (const h of [3, 12, 23]) {
      const { G } = nova('vorkuta');
      S.t = DEN * (den - 1) + h * 60;
      G.load();
      const i = G.city.props.findIndex((p: any) => p.k === 'kolonka' && !p.off);
      if (!over(i >= 0, 've Vorkutě není pumpa')) break;
      const d = delat(G.city.props[i])!,
        rek = trvaV(d);
      if (temp() < -14) mrzlo++;
      add(S.inv, mk('sekera', 1));
      G.ui.busy = async () => true;
      let trvalo = 0;
      G.pass = (n: number) => ((S.t += n), (trvalo += n));
      const pul = pouzijVenku(G, i);
      void pul;
      await pul;
      over(trvalo === rek, `${temp()} °C: pumpa píše ${rek} minut a trvá ${trvalo}`);
    }
  over(mrzlo > 1, 'pumpa ani jednou nezamrzla');
}
{
  const { G } = nova('tula');
  G.load();
  const i = G.city.props.findIndex((p: any) => p.k === 'telefon_boudy' && !p.off);
  if (over(i >= 0, 'v Tule není telefon')) {
    const kl = klicVenku(G.city, i, G.city.props[i]);
    let sit = 0;
    G.ui.busy = async () => true;
    G.ui.situace = () => void sit++;
    // odpoledne z něj hráč volal a nikdo se neozval, v noci zazvoní
    (G.c.venku ||= {})[kl] = S.t + 1400;
    G.c.met.zvoni = S.t + 400;
    // hovor přeruší zavřená hra: po načtení telefon zvoní znovu
    await pouzijVenku(G, i);
    over(!G.c.met.zvoni && G.c.met.hovor === 1, 'zvonící telefon nejde zvednout, když z něj hráč dnes už volal');
    vratTelefon(G);
    over(G.c.met.zvoni! > S.t && !G.c.met.hovor, 'přijatý hovor se načtením ztratil');
    // a zpožděný hovor ze staré stavby města ho podruhé nespustí
    for (let k = 0; k < 20; k++) await new Promise<void>(r => setTimeout(r, 0));
    over(sit === 0 && G.c.met.zvoni! > S.t, 'hovor se ozval dvakrát');
    await pouzijVenku(G, i);
    for (let k = 0; k < 20; k++) await new Promise<void>(r => setTimeout(r, 0));
    over(sit === 1 && !G.c.met.hovor && !G.c.met.zvoni, `zvednutý telefon spustil ${sit} hovorů`);
  }
}

// ═════════ lidé: odkud odešli, co je bolí a co umějí ═════════
for (const kde of ['vorkuta', 'vorkuta~vlak']) {
  const { G } = nova('vorkuta');
  const q: Crew = osoba(G, 5, { ver: 1, mood: -3 });
  S.lide[q.id] ??= { id: q.id, name: q.name, f: q.f, mesto: 'saratov', dov: {}, lvl: 2, vz: 0 } as any;
  S.parta = [q];
  if (kde !== 'vorkuta') S.cities[kde] = { ...G.c, id: kde, crew: [], houses: {}, own: [], base: { b: -1 } } as any;
  S.city = kde;
  G.isHome = () => kde !== 'vorkuta';
  G.domaci = bez;
  for (let d = 0; d < 40 && S.parta.length; d++) {
    q.ver = 0;
    q.mood = -3;
    S.t += DEN;
    S.food = 50;
    denDoma(G, [], bez);
  }
  over(!S.parta.length, `${kde}: nešťastný parťák neodešel`);
  over(S.lide[q.id]?.mesto === 'vorkuta', `${kde}: odešel do „${S.lide[q.id]?.mesto}“`);
}
{
  // starý záznam: kdo odešel z vlaku, žil v neexistujícím městě
  nova('vorkuta');
  S.lide.x = { id: 'x', name: 'X Y', f: false, mesto: 'inta~vlak', dov: {}, lvl: 1, vz: 0 } as any;
  nacti();
  over(S.lide.x.mesto === 'inta', 'člověk z vlaku je pořád v ' + S.lide.x.mesto);
}
for (const zbyva of [-10, 0, 1, 600, 2160]) {
  const { G } = nova('vorkuta');
  const q: Crew = osoba(G, 6, {});
  q.zran = S.t + zbyva;
  const lezel = lezi(q);
  naucene(q);
  const k = S.lide[q.id];
  if (!over(!!k, 'odchozí se nezapsal mezi lidi')) continue;
  const z = novyCrew(k as any);
  over(lezi(z) === lezel && (!lezel || z.zran === q.zran), `rána na ${zbyva} minut se propuštěním ${lezi(z) ? 'objevila' : 'zahojila'}`);
  S.t += 3000;
  over(!lezi(novyCrew(k as any)), 'stará rána se vrátila po dvou dnech');
}
// koho hráč nabere zraněného, ten jde k němu domů, na cestu nemůže; bez domova se belhá s ním
for (const zbyva of [0, 900])
  for (const doma of [true, false]) {
    const { G } = nova('vorkuta');
    G.lvl = G.city.lvl;
    G.occu = () => false;
    if (!doma) S.dom = undefined as any;
    const q: Crew = osoba(G, 6, {}),
      k: any = { ...S.lide[q.id], id: 'nabor', name: 'Jan Nový', f: false, dov: { str: 9 }, lvl: 2, vz: 60, mesto: 'vorkuta' };
    S.lide.nabor = k;
    if (zbyva) k.zran = S.t + zbyva;
    const n: Crew | null = G.recruit({ c: k } as any, 'parta');
    if (!over(!!n, 'nábor nevyšel')) continue;
    over(lezi(n!) === zbyva > 0, `nabraný ${zbyva ? 'zraněný je najednou zdravý' : 'zdravý leží'}`);
    if (doma)
      over(S.parta.includes(n!) === !zbyva && G.c.crew.includes(n) === zbyva > 0, `nabraný ${zbyva ? 'zraněný jde do boje' : 'zdravý zůstal doma'}`);
  }
// ═════════ nové období: přerušený přelom město jednou přestaví, hned jak je klid ═════════
{
  const { G } = nova('odesa');
  S.t = 7 * DEN + 700;
  G.load();
  let staveb = 0;
  G.obnovVen = () => (staveb++, G.load());
  G.scena = G.rd = G.cam = null;
  G.e.wind = 0;
  // stopy ve sněhu kolem nálezů tu nikoho nezajímají
  G.me.px = G.me.pz = 1e4;
  SPD.sim = false;
  for (const den of [15, 22, 29, 36]) {
    S.t = (den - 1) * DEN + 700;
    S.stats.obdobi = cisloObd() + 1;
    staveb = 0;
    G.mode = 'boj';
    tikObdobi(G, 1);
    over(!staveb, 'město se přestavělo uprostřed boje');
    G.mode = 'volno';
    for (let i = 0; i < 4; i++) tikObdobi(G, 1);
    over(staveb === 1, `den ${den}: po přerušeném přelomu se město přestavělo ${staveb}×`);
  }
  SPD.sim = true;
}
// práce doma je to, co umí nejlíp, i když se to naučil na výpravě; prodavač a kuchař zůstanou, kde je hráč postavil
for (const typ of ['sber', 'lov', 'pruzkum', 'karty'] as const)
  for (const job of Object.keys(JOBS))
    for (const o of [0, 1, 3]) {
      const { G } = nova('vorkuta');
      const q: Crew = osoba(G, 9, { job });
      const d = PRACED[job];
      q.dov = { zam: 10, str: 10, mec: 10, ...(d ? { [d]: 11 + o } : {}) } as any;
      if (!d) continue;
      q.job = naCo(q.dov) === job || job === 'prodava' || job === 'vari' ? job : naCo(q.dov);
      const pred = q.job;
      G.c.crew = [q];
      S.dom = 'vorkuta';
      S.umi = ['velVyprava'];
      S.store = [mk('chleb', 6)];
      const ne = vysli(G, typ, [q]);
      over(!ne, `výprava ${typ} nevyrazila: ${ne}`);
      if (ne) continue;
      const N: string[] = [];
      S.t += 5 * DEN;
      denVyprav(G, N);
      const nej = naCo(q.dov);
      if (pred === 'prodava' || pred === 'vari') over(q.job === pred, `${pred} po výpravě ${typ} dělá ${q.job}`);
      else over((q.dov![PRACED[q.job]] || 0) >= (q.dov![PRACED[nej]] || 0), `${pred} po výpravě ${typ}: dělá ${q.job}, líp umí ${nej} ${J(q.dov)}`);
      over((q.job !== pred) === N.some(x => x.includes('teď doma')), 'změna práce se ráno neohlásila');
      over(!jinaPrace(q), 'druhý den by zase dělal něco jiného');
    }

// ═════════ okradený je jen ten, komu hráč opravdu něco vzal: prázdná kapsa se do žádosti nepočítá ═════════
for (const jak of ['okrast', 'hrozit', 'mlcky'])
  for (const [zbozi, rub] of [
    [0, 0],
    [0, 40],
    [3, 0]
  ]) {
    let vyslo = 0;
    for (let i = 0; i < 30 && !vyslo; i++) {
      const { G } = nova('saratov', 100 + i),
        p = clovekTady(jak + i, 5),
        un: any = { id: p.id, npc: p, x: 1, z: 1, st: 'klid', side: 'npc', head: null, a: { look: { kind: 'clovek' } }, face: bez, dist: () => 1 };
      p.goods = zbozi ? [mk('caj', zbozi)] : [];
      p.rub = rub;
      S.rub = 0;
      S.lvl = 20;
      S.umi = ['ticKapsa'];
      S.dov.tic = S.dov.tez = 100;
      S.stats = {};
      G.units = [un];
      G.lvl = { mine: (f: any) => f(), path: () => [] };
      const ch = R.ch;
      (R as any).ch = () => true;
      if (jak === 'mlcky') okrad(G, un);
      else if (moznosti(G, un, 'tlak').some(x => x.id === jak && !x.off)) odpovez(G, un, jak);
      (R as any).ch = ch;
      const ma = pocet(S.inv, 'caj') + S.rub;
      if (!ma && zbozi + rub > 0) continue;
      vyslo++;
      over((S.stats.okradeno || 0) === (ma ? 1 : 0), `${jak}: vzal ${ma} a počítá se ${S.stats.okradeno || 0}`);
    }
    over(vyslo, `${jak} ${zbozi}/${rub}: ani jednou to nevyšlo`);
  }

// ═════════ výstroj parťáka: pancíř, který má, ho chrání, a „vyzbroj“ mu nikdy nedá horší ═════════
{
  const kus = (i: string, m?: [string, number][], q = 0): St => ({ ...mk(i, 1), q, m: (m || []) as any }),
    druhy = Object.keys(ITEMS).filter(i => ['hlava', 'telo', 'vesta'].includes(ITEMS[i].slot || ''));
  nova('vorkuta');
  over(pancirKusu(kus('vesta', [['arm', 3]])) === pancirKusu(kus('vesta')) + 3, 'vylepšený pancíř se nepočítá');
  let zmen = 0;
  for (const a of druhy)
    for (const b of druhy) {
      if (ITEMS[a].slot !== ITEMS[b].slot) continue;
      for (const m of [undefined, [['arm', 3]], [['heat', 6]]] as any[]) {
        const o = kus(a),
          s = kus(b, m),
          z = lepsiNaDruha(ITEMS[a].slot!, [s], o);
        if (z) zmen++;
        over(!z || pancirKusu(z) >= pancirKusu(o), `${a} (${pancirKusu(o)}) vyměnil za ${b} (${pancirKusu(s)})`);
        over(z || pancirKusu(s) <= pancirKusu(o), `${b} (${pancirKusu(s)}) nechal ležet a má ${a} (${pancirKusu(o)})`);
        // vyměnit tam a zpátky do nekonečna nejde
        over(!z || !lepsiNaDruha(ITEMS[a].slot!, [o], s), `${a} a ${b} by se střídaly pořád dokola`);
      }
    }
  over(zmen > 20, `výměn bylo jen ${zmen}`);
}

// ═════════ dva hlasy v jednom městě: domluva s jedním nezruší druhého ═════════
{
  let dvojic = 0;
  const pohybliv = VSECHNY.filter(v => v.trasa).slice(0, 8);
  for (const v of pohybliv)
    for (const poradi of [0, 1]) {
      const { G } = nova('vorkuta');
      S.t = 15 * DEN + 1000;
      const h = H.hl();
      h.dal = [1e9, 1e9, 1e9];
      h.L = [];
      const m = H.rad(v, 1)[0].m,
        druhy = Object.keys(MALE).length && `m:${(MALE as any)[0]?.id || 'mlade'}:77:${m}:0`;
      if (!H.vel(druhy as string)) continue;
      const L = poradi ? [v.id, druhy] : [druhy, v.id];
      L.forEach((id, i) => H.pridejHlas(i as 0 | 1, id as string));
      if (h.L.length !== 2) continue;
      presun(G, m);
      if (!H.hlasTady(m)) continue;
      dvojic++;
      const prvni = H.hlasTady(m)!.v.id;
      over(H.kulisa(m)?.id === prvni, 've městě stojí někdo jiný, než kdo volá');
      const kl = H.klicHlasu(m);
      H.uzavri(G, prvni, 1);
      const dalsi = H.hlasTady(m)?.v.id;
      over(dalsi && dalsi !== prvni, `${m}: po domluvě s ${prvni} tu ${L.find(x => x !== prvni)} nečeká`);
      over(H.kulisa(m)?.id === dalsi && H.klicHlasu(m) !== kl, 'město se kvůli druhému nepřestaví');
      H.uzavri(G, dalsi!, 1);
      over(!H.hlasTady(m) && H.kulisa(m)?.id === dalsi, 'kdo je domluvený, ten hned zmizel');
      H.odjelH();
      over(!H.kulisa(m), 'po odjezdu tu pořád stojí');
    }
  over(dvojic > 5, `dvojic hlasů bylo jen ${dvojic}`);
}

// ═════════ dary: co se dává z ruky, to nikdy není zamčené, a počítá se jen to, co jde dát ═════════
/** Co hráč spotřebuje sám nebo na opravu. Nová volba buď někomu něco dává (dar: 1), nebo patří sem. */
const SOBE =
  /^(Podepřít ho|Nahodit An-2|Zatlouct škvíry|Vyměnit|Zatopit|Pořádně zatopit|Zapálit|Zakrýt|Rozdělat|Opravit|Zalít|Rozmrazit|Zalepit|Nastražit|Nalíčit|Upéct dort|Slavit|Umýt křídla|Nov[éý] |Olepit|Postavit jim houpačku|Nechat ho volat|Slepit|Navázat|Odvézt ho celý|Světlicí|Zkusit nahodit|Vyrobit|Prodloužit|Rozehřát|Přidat druhou|Ušít|Zavolat přes|Vysoustružit|Vystrojit)/;
{
  const V: [string, Vol][] = [],
    sber = (x: any, kde: string, h = 0) => {
      if (!x || typeof x !== 'object' || h > 8) return;
      if (typeof x.cs === 'string' && Array.isArray(x.da) && x.ok) V.push([kde, x]);
      for (const [k, v] of Object.entries(x)) sber(v, x.id ? kde + '.' + x.id : kde + '.' + k, h + 1);
    };
  for (const [k, L] of Object.entries({ ROAD, SIT, PORUCHY, VSECHNY, MALE, SCENY, ZACATKY })) sber(L, k);
  over(V.length > 120, `voleb, co něco stojí, je jen ${V.length}`);
  const { G } = nova('vorkuta');
  for (const [kde, v] of V) {
    const dar = zRukyJde(v);
    over(dar || SOBE.test(v.cs), `${kde}: „${v.cs}“ nemá napsáno, jestli se to někomu dává`);
    over(!(dar && SOBE.test(v.cs) && !v.dar), `${kde}: „${v.cs}“ je oprava, a zámek ji nepustí`);
    // totéž doopravdy: zamčené věci
    S.inv = v.da!.flatMap(([i, n]) => kusy(i, n));
    const jde = smi(
      { ...v, um: undefined, cls: undefined, dov: undefined, a: undefined, ma: undefined, str: undefined, rys: undefined, lidi: undefined } as any,
      G
    );
    S.inv.forEach(s => jeZam(s) || zamkni(s));
    const zam = smi(
      { ...v, um: undefined, cls: undefined, dov: undefined, a: undefined, ma: undefined, str: undefined, rys: undefined, lidi: undefined } as any,
      G
    );
    if (jde.ok && dar) over(!zam.ok, `${kde}: „${v.cs}“ vezme zamčené věci`);
  }
}
{
  let karet = 0;
  for (const v of VSECHNY) {
    if (!v.chce?.length) continue;
    const { G } = nova('vorkuta');
    const h = H.pridejHlas(0, v.id);
    if (!h) continue;
    Object.assign(h, { st: 2 });
    for (const zam of [false, true]) {
      S.inv = v.chce.flatMap(([i, n]: [string, number]) => kusy(i, n));
      if (zam) S.inv.forEach(s => jeZam(s) || zamkni(s));
      const L = chteji(h),
        html = chtejiHtml(L);
      karet += L.length;
      for (const q of L) {
        const o = (v.o as Vol[]).filter(o => o.da?.some(d => d[0] === q.i)),
          dar = o.some(zRukyJde);
        over(!o.length || !zam || !dar || q.ma < q.n, `${v.id}: ${q.i} je zamčené a karta píše ${q.ma}/${q.n}`);
        over(!o.length || (zam && dar) || q.ma >= q.n, `${v.id}: ${q.i} má a karta píše ${q.ma}/${q.n}`);
        over(!(zam && dar) || q.zam === 1, `${v.id}: ${q.i} je zamčené a karta to neřekne`);
      }
      if (L.some(q => q.zam)) over(html.includes('zamčené'), `${v.id}: vysvětlivka mlčí o zámku`);
    }
  }
  over(karet > 40, `karet bylo jen ${karet}`);
}

// ═════════ lepší rádio slyší dál i stanice, ne jen hlasy ═════════
{
  const { G } = nova('saratov');
  G.isHome = () => true;
  S.t = 20 * DEN + 60;
  const h = H.hl();
  let dal = 0;
  for (const k of KRAJE) {
    h.dosah = 0;
    const a = signal(G, k.id as any);
    h.dosah = 180;
    const b = signal(G, k.id as any);
    over(b.s >= a.s, `${k.id}: s lepším rádiem je to horší`);
    if (b.s > a.s) dal++;
  }
  over(dal > 3, `lepší rádio pomohlo jen u ${dal} stanic`);
}

// ═════════ výsledek příhody: čísla na kartě jsou to, co se opravdu stalo ═════════
{
  const F: Fx[] = [],
    klic = ['hp', 'warm', 'food', 'water', 'rad', 'nrg', 'xp', 'pov'] as const,
    videl = new Set<string>(),
    sber = (x: any, h = 0) => {
      if (!x || typeof x !== 'object' || h > 8) return;
      if (typeof x.t === 'string' && klic.some(k => x[k] != null)) {
        const f = Object.fromEntries(klic.filter(k => x[k] != null).map(k => [k, x[k]])) as Fx;
        if (!videl.has(J(f))) (videl.add(J(f)), F.push(f));
      }
      for (const v of Object.values(x)) sber(v, h + 1);
    };
  for (const L of [ROAD, SIT, PORUCHY, VSECHNY, MALE]) sber(L);
  over(F.length > 150, `různých následků je jen ${F.length}`);
  const { G } = nova('vorkuta');
  G.poSmrti = () => false;
  G.povyseni = bez;
  G.xp = (n: number) => Game.prototype.xp.call(G, n);
  const stav = () => ({ hp: S.hp, warm: S.warm, food: S.food, water: S.water, rad: S.rad, nrg: S.nrg }) as Record<string, number>;
  for (const plno of [0, 4, 50, 97, 100])
    for (const [str, hlas] of [
      [[], false],
      [['plice'], false],
      [[], true]
    ] as [string[], boolean][])
      for (const f of F) {
        Object.assign(S, { warm: plno, food: plno, water: plno, rad: plno, nrg: plno, hp: Math.max(20, plno), str, lvl: 6, xp: 0, pov: {} });
        S.eq = plno === 50 ? { oblicej: mk('kukla', 1) } : {};
        if (plno === 97) for (const k of ['f:odbory', 'f:armada', 'f:koop', 'm:vorkuta', 'k:sever']) S.pov[k] = 98;
        const p = stav(),
          v = ucin(G, { t: '', ...f } as any, (hlas ? { hlas: 'x' } : {}) as any, 'mesto'),
          q = stav();
        for (const k of ['hp', 'warm', 'food', 'water', 'rad', 'nrg'] as const) {
          const d = q[k] - p[k];
          over(Math.abs(((v.f as any)[k] || 0) - d) < 0.51, `${k} z ${p[k]} o ${(f as any)[k]}: karta ${(v.f as any)[k]}, doopravdy ${d}`);
        }
        if (f.xp && S.lvl === 6) over(v.f.xp === S.xp, `zkušenosti: karta ${v.f.xp}, přibylo ${S.xp}`);
        const html = vysledek({ ...v.f, pov: v.f.pov });
        over(!/[+−]0</.test(html), 'karta ukazuje, že se nic nezměnilo: ' + html.replace(/<[^>]+>/g, ' '));
      }
  // co se nezměnilo, o tom karta mlčí
  over(!vysledek({ t: '', pov: { m: 0 } } as any), 'karta píše o pověsti, která se nehnula');
  over(vysledek({ t: '', pov: { m: 2 } } as any).includes('+2'), 'karta o pověsti mlčí');
  // pověst: co vrátí, to přibylo, a s přátelstvím roste přízeň rychleji, ať se získala kdekoliv
  for (const k of ['f:odbory', 'f:vor', 'm', 'k'])
    for (const n of [-8, 5, 40]) {
      S.pov = {};
      S.eq = {};
      S.moc.dary = [];
      const a = povest(k, n);
      over(a === n, `${k} ${n}: vrátilo ${a}`);
      S.pov = {};
      S.moc.dary = ['povest'];
      const b = povest(k, n);
      over(Math.abs(b - (k[0] === 'f' && n > 0 ? n * 1.33 : n)) < 0.06, `${k} ${n} s přátelstvím: ${b}`);
    }
}
konec();

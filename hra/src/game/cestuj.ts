// Přejezd: zaplatit cestu, přepnout město i se skladem, dopočítat dny, které mezitím uběhly doma i ve Svazu.
import { PO, dodelej, klidne, naraz, pujc, type Kousky } from '../core/pokouskach';
import { mistV, nacekani } from './sila-vlaku';
import { tma } from './nebe';
import { denLidi, denTela } from './osudy';
import { navrat } from './okoli';
import { zaplatili } from './jizda-vlaku';
import { denStavby } from './pristav';
import type { Hra } from './base';
import { S, City, dayN, stat, clamp, add, mk, it, um, has, kusy, zKrabic, kapsa } from '../core/state';
import { R } from '../core/rng';
import { CITIES, dLon } from '../data/cities';
import { prisla, vezmiPostu } from './posta';
import { misto, jeMale, kMestu, okoli, casti, jmenoCasti, Male, hlasMista } from '../data/mista';
import { KRAJ } from '../data/kraje';
import {
  Cesta,
  prijelK,
  uklidiCestou,
  zaplatCestu,
  vratZCesty,
  rozjeta,
  presunAuto,
  dopad,
  minutCesty,
  kmM,
  naLane,
  pocastiNe,
  vrakyTu,
  zaCestujici
} from './doprava';
import { hotovyUsek, jeSpoj, rekniDepo, klicTrati } from './koleje';
import { uklidilCs } from './tuning';
import { zacniStat } from './stojan';
import { AUT, poKoleji } from '../data/auta';
import { Auto, autoJm, beden, denSvazu, naplneno, zapisCeny, svaz, smena } from './obchod';
import { denTras } from './trasy';
import { denVztahu } from './vztahy';
import { denDluhu } from './vymahaci';
import { prosle } from './ucinky';
import { denDoma, denDomova } from './domov';
import { zrajeBezHrace } from './paluba';
import { sledujDruzinu } from './pamet';
import { nasedli, vUkolech } from './ukoly';
import { zapis } from './denik';
import { cvic } from './vyvoj';
import { zapomen } from './mesto';
import { jeOsada, seminko } from './svet';
import { vratCekajici } from './pani';
import { denVysilani } from './vysilani';
import { silaM } from './sila';
import { vynosDomu } from './vynosy';
import { prijezd, prozrad, zamrzne, znaMesto } from './pravidla';
import { vyber } from './rezie';
import { denMoci, zmer } from './moc';
import { denNoci, zaNoci } from './noc';
import { denVyprav } from './vyprava';
import { denTvare } from './tvar';
import { propustZaj, ranoChemika, vynosUmeni } from './umeni';
import { denHlasu, hl, odjelH, prijelH, zmlkliCestou } from './hlasy';
import { prilet } from './uhlasu';
import { zapisTok, denDvoruPo, zapisZasilky } from './dvory';
import { denKram, jsemU } from './kram';
import { denKrajove } from './krajove';
import { denStehovani, nabidka } from './stehovani';
import { srovnej } from './noviny';
export { nocNaCeste } from './nebe';
import { metrem } from './moskva-metro';
import { oddech } from './oddech';
import { jeZast, znamZ, zastM } from './zastavky';
import { doplnVuz, vyloz } from './naklad';

/** Zná hráč tohle místo? Malá místa se musí objevit, města jsou na každé mapě. */
export const zna = (id: string) => (jeZast(id) ? znamZ(zastM(id)!) : jeMale(id) ? !!S.zna?.includes(id) || !!S.cities[id] : znaMesto(kMestu(id)));
/** Přidá do mapy malé místo. Vrátí ho, když je nové. */
export function objev(id: string): Male | null {
  if (!id || zna(id)) return null;
  (S.zna ||= []).push(id);
  stat('mist');
  return misto(id) as Male;
}
/** Objeví nejbližší neznámé místo u města. */
export function objevU(mesto: string, n = 1): Male[] {
  const o: Male[] = [];
  for (const m of okoli(kMestu(mesto))) if (o.length < n && !zna(m.id) && objev(m.id)) o.push(m);
  return o;
}
/** Nejbližší malá místa k bodu na mapě: co je vidět z cesty, leží u cesty. `i` = když je všechno známé, vezme se nejbližší z nich. */
export function objevPobliz([lon, lat]: [number, number], n = 1, i = false): Male[] {
  const dal = (m: { lon: number; lat: number }) => Math.hypot(dLon(lon, m.lon) * Math.cos((lat * Math.PI) / 180), m.lat - lat),
    // malá místa leží nejdál pár desítek kilometrů od svého města: stačí projít těch pár nejbližších
    L = CITIES.slice()
      .sort((a, b) => dal(a) - dal(b))
      .slice(0, 6)
      .flatMap(c => okoli(c.id))
      .sort((a, b) => dal(a) - dal(b)),
    o = L.filter(m => !zna(m.id)).slice(0, n);
  for (const m of o) objev(m.id);
  return o.length || !i ? o : L.slice(0, 1);
}
/** Kolik malých míst v okolí města hráč ještě nezná. */
export const zbyvaMist = (mesto: string) => okoli(kMestu(mesto)).filter(m => !zna(m.id)).length;
/** Nové město podle kraje; první příjezd ho založí. */
export function nove(id: string): City {
  const c = zapomen.nove(id, seminko(id), silaM(id), misto(id)!);
  // co hráč zahlédl z cesty, to tam na něj čeká
  for (const k of S.nalezy?.[id] || []) (c.nove ||= []).push([k, -1, -1, 0]);
  if (S.nalezy) delete S.nalezy[id];
  return c;
}
/** Co hráč zahlédl z cesty, zůstane ležet na místě, které si zapsal do mapy. */
export function nechNalez(id: string, k: string) {
  const c = S.cities[id];
  if (c) (c.nove ||= []).push([k, -1, -1, 0]);
  else ((S.nalezy ||= {})[id] ||= []).push(k);
}
/** Hráč tu opravil čerpadlo: v téhle obci pije zadarmo. Kde studna nestojí, tam díky němu bude. */
export function mojeStudna(G: Hra, id: string) {
  if (S.studny?.includes(id)) return;
  (S.studny ||= []).push(id);
  if (id !== S.city) nechNalez(id, 'studna');
  else if (!G.city.props.some(p => p.k === 'studna' && !p.off)) G.pridejVec(id, 'studna');
}
/** Leží tam pořád něco, co hráč viděl jen z dálky? */
export const nalezV = (id: string, k: string): boolean =>
  !!S.nalezy?.[id]?.includes(k) ||
  !!S.cities[id]?.nove?.some(q => q[0] === k && !S.cities[id].boxes[['u', k, q[1].toFixed(1), q[2].toFixed(1)].join('@')]);
/** Přepne na jiné město: sklad zůstává, kde je. */
export const bylVeMeste = (id: string, krome?: string) => casti(id).some(k => k !== krome && !!S.cities[k]);
export function prestup(
  G: Hra,
  id: string,
  od: number,
  /** hráč nikam nejede, jen se dělá práce jinde: pošta, hlasy ani čára na mapě o tom nevědí */ potichu = false
) {
  // rozdělaný den patří městu, ze kterého se odchází
  dodelej();
  const c = G.c;
  // na vlastní krám už hráč nevidí
  jsemU(false);
  zapisTok(G);
  // i kolik proudu odtud může do města: nesmí záležet na tom, kdy se hráč naposled díval do přehledu
  zmer(G);
  if (!potichu) vezmiPostu(id);
  zapisZasilky();
  c.left = od;
  c.sklad = S.store;
  const nov = !S.cities[id],
    usek = [kMestu(S.city), kMestu(id)].sort();
  // po mapě zůstane vidět, kudy hráč putoval
  if (!potichu) {
    if (usek[0] !== usek[1] && !(S.pout ||= []).includes(usek.join('|'))) S.pout.push(usek.join('|'));
    zmlkliCestou();
    odjelH();
  }
  if (nov) S.cities[id] = nove(id);
  S.city = id;
  if (!potichu) prijelH();
  const n = S.cities[id];
  S.store = n.sklad || [];
  delete n.sklad;
  // do nového města se přijíždí, ne vrací; kdo nikam nejel, ten pořád stojí, kde stál
  if (!potichu) S.kde = undefined;
  G.prijel = true;
  G.load();
  G.prijel = false;
  vrakyTu();
  if (potichu) return nov;
  const posta = prisla(G);
  if (posta) G.vzkazy.push(posta);
  // stroj vykoupený na dálku čekal u vrat
  for (const t of vratCekajici(G)) G.vzkazy.push(t);
  return nov;
}
/** Za kolik dní jsou zprávy z poslední cesty. */
let dniCesty = 0;
/** Dny mimo domov, každý zvlášť: ceny, trasy, daně, osady i lhůty vědí, kolikátého zrovna je. Vrátí zprávy. */
export const dnyPryc = (G: Hra, d0: number, jede?: Auto | null): string[] => naraz(dnyPrycPo(G, d0, jede));
/** Totéž po kouskách. */
export function* dnyPrycPo(G: Hra, d0: number, /** čím hráč jede: to v mrazu nestojí */ jede?: Auto | null): Kousky<string[]> {
  const ted = S.t,
    n = dayN() - d0,
    V: string[] = [];
  dniCesty = Math.max(0, n);
  prosle(G.ui);
  // ani krátká cesta přes poledne nesmí spolknout, co se té noci doma stalo
  if (n <= 0) return (zaNoci(V, true), V);
  // každý den se všemi příjmy, daněmi a lhůtami, ať je cesta jakkoliv dlouhá
  const dny = function* (): Kousky {
    for (let i = 1; i <= n; i++) {
      S.t = i === n ? ted : (d0 + i - 1) * 1440 + 360;
      denSvazu(G, V, jede);
      denTras(G, V);
      yield* denDvoruPo(G, V, true);
      denKrajove(G, V);
      denStavby(V);
      // zásilky musí být ve skladu dřív, než se doma jí a topí: stejně jako když hráč půlnoc prostojí
      denPraci(G, V);
      denDomova(G, V);
      sledujDruzinu();
      // krám si bere ze skladu, až se doma najedli
      denKram(V);
      // známí žijí dál, i když je hráč na cestě
      denLidi(G, V);
      denTela();
      // domácí chemik si své věci míchá i cestou
      ranoChemika((i, k = 1) => {
        add(S.inv, mk(i, k, 10));
        V.push(`Cestou přibylo: ${it(i).cs.toLowerCase()}`);
      }, dayN());
      denVysilani(G, V);
      denMoci(G, V);
      denNoci(G, V, true);
      denVztahu(G);
      denVyprav(G, V);
      denHlasu(V);
      zamrzne(V, jede || null);
      zrajeBezHrace(jede);
    }
  };
  let t = ted;
  yield* pujc(dny(), () => {
    const p = S.t;
    S.t = t;
    return () => {
      t = S.t;
      S.t = p;
    };
  });
  S.t = ted;
  if (um('cheZareni') && n > 0) S.rad = 0;
  denTvare(G, V);
  vUkolech.den(G);
  const N = srovnej(V);
  denDluhu(G, N);
  return N;
}
/** Rozdělané práce v kraji: koleje a dodávky objednané po rádiu. */
export function denPraci(G: Hra, N: string[]) {
  denStehovani(N);
  for (const p of [...(S.prace || [])])
    if (p.do <= dayN()) {
      S.prace = S.prace!.filter(x => x !== p);
      if (p.typ === 'trat') {
        N.push(hotovyUsek(p.k), ...rekniDepo(p.k));
        G.xp(90);
      }
    }
  for (const d of [...(S.dodavky || [])])
    if (d.do <= dayN()) {
      S.dodavky = S.dodavky!.filter(x => x !== d);
      const L = d.kam === S.city ? S.store : S.cities[d.kam] ? (S.cities[d.kam].sklad ||= []) : S.store;
      if (d.i === 'rub') {
        kapsa(d.n);
        // prodáno je, až když přijdou peníze
        stat('prodano', d.n);
        N.push(`Po rádiu přišlo ${d.n} ₽`);
      } else {
        add(L, kusy(d.i, d.n));
        N.push(`Dodávka: ${it(d.i).cs} ${d.n}×`);
      }
    }
}
/** Práce party doma za dny, kdy tam hráč nebyl. */
function doma(G: Hra, dni: number, N: string[]) {
  const c = G.c,
    B = c.bez;
  delete c.bez;
  // dny, které už domov prožil, se podruhé nepočítají
  dni -= B?.dni || 0;
  if (dni < 1 && !B) return;
  const out = new Map<string, number>(Object.entries(B?.co || {})),
    L: string[] = [];
  const get = (i: string, n = 1) => {
    add(S.store, mk(i, n, 10));
    out.set(i, (out.get(i) || 0) + zKrabic(i, n));
  };
  // co dávají budovy a truhlík, to přibývá každé ráno, ať je hráč pryč jakkoliv dlouho; parta si umí poradit jen pár dní
  for (let i = 0; i < dni; i++) {
    if (c.stations.truhlik) get('brambory', [0, 1, 2, 4][c.stations.truhlik]);
    // v osadě se o ně stará správce
    if (c.crew.length && i < 12 && !jeOsada(c)) denDoma(G, L, get, true);
    vynosDomu(G, c, get, N, dayN() - i, true);
    vynosUmeni(c, get, dayN() - i);
  }
  propustZaj(c, N);
  const V = [...out].sort((a, b) => b[1] * it(b[0]).val - a[1] * it(a[0]).val).slice(0, 4);
  if (V.length) N.push('Doma přibylo: ' + V.map(([i, n]) => `${it(i).cs} ${n}×`).join(', '));
  for (const x of [...(B?.N || []), ...L.filter(x => /odeš|zmiz|domlá|umř/.test(x))].slice(0, 3)) N.push(x);
}
/** Vyjede a dorazí. Vrátí 'ok', nebo proč to nejde. Kdo má pro příjezd vlastní chvíli, dostane, co se má stát po ní. */
export const cestuj = (...a: Parameters<typeof cestujPo>): string => naraz(cestujPo(...a));
/** Totéž po kouskách. */
export function* cestujPo(G: Hra, c: Cesta, prijezd?: (nov: boolean, dal: () => void) => void): Kousky<string> {
  // na rozjeté cestě se už nerozhoduje, jestli vyjet
  const jede = S.nacestu?.jede,
    nejde = jede
      ? ''
      : c.ne || (c.pal && c.pal[2] < c.pal[1] ? 'Málo paliva' : dopad(c).hp >= S.hp ? (S.zena ? 'To bys nepřežila' : 'To bys nepřežil') : '');
  // nikam se nejede: co se na cestu odložilo, jde zpátky
  if (nejde) return (vratZCesty(), nejde);
  // kdo se doma zul, na cestu se obuje
  S.boots = true;
  const od = S.t,
    d0 = dayN(),
    pryc = S.city;
  if (G.floor) G.packSeen();
  nasedli(c.kam, c.auto, pryc);
  zaplatCestu(G, c);
  // co se cestou spravilo, po tom už vlaky jezdí samy
  for (const [a, b] of c.oprava?.U || []) {
    G.vzkazy.push(hotovyUsek(klicTrati(a, b)), ...rekniDepo(klicTrati(a, b)));
    G.xp(90);
    cvic('mec', 60, 'trat');
  }
  S.t += minutCesty(c);
  // co přes koleje leželo a vlak to cestou uklidil, o tom se hráč dozví
  if (c.pres) for (const z of uklidiCestou(c.auto, c.pres)) G.vzkazy.push(uklidilCs(z, misto(z.z)!.cs));
  const cest = zaCestujici(c),
    vrak = presunAuto(c),
    nov = prestup(G, c.kam, od),
    // hráčův vlastní vůz stojí tam, kde z něj vystoupil: letadlo ani cizí vlak za kryt neposlouží
    kryt = !!c.auto && !jeSpoj(c.auto) && !c.auto.vrak && c.auto.kde === S.city && AUT[c.auto.t].kudy !== 'vzduch';
  // kdo si to s hráčem cestou začal, ten na něj čeká tady, i kdyby se hra teď zavřela
  // vagony, které o přepadení vědí předem nebo po lupičích střílí, udělaly svoje už na trati
  if (jede?.boj)
    S.stret = {
      kdo: jede.boj[0],
      n: jede.boj[1],
      m: S.city,
      ...(kryt ? { vuz: 1 as const } : {}),
      ...(c.auto && !jeSpoj(c.auto) && poKoleji(c.auto.t) ? { vl: nacekani(c.auto, tma()) } : {})
    };
  if (vrak) G.vzkazy.push(vrak);
  // kdo čekal ve vlaku na jiný cíl, ten vystoupil: tahle cesta je nová
  if (!jeSpoj(c.auto)) delete S.zs;
  // z lodi se vystupuje na molo
  if (c.auto && AUT[c.auto.t]?.kudy === 'voda' && G.city.kot && !G.floor) G.naUlici(G.city.kot.p, Math.PI);
  if (c.auto) {
    delete c.auto.dal;
    if (poKoleji(c.auto.t)) prijelK(c.auto, c.pres);
  }
  // vlastní vlak na trati stojí stejně, ať přijel před očima, nebo přes mapu
  if (c.auto && poKoleji(c.auto.t) && !jeSpoj(c.auto)) zacniStat(c.kam);
  // kdo to tak chce, tomu se doma náklad sám vyloží
  const vyl = c.auto?.vyl && !jeSpoj(c.auto) ? vyloz(c.auto) : 0;
  if (vyl) G.vzkazy.push(`Náklad je ve skladu: ${vyl}×`);
  // a co má vlak nebo auto vozit vždycky, to se hned zase doplní
  const dopl = doplnVuz(c.auto);
  if (dopl) G.vzkazy.push(dopl);
  if (cest) G.vzkazy.push(zaplatili(cest));
  const N = yield* dorazilPo(G, c, pryc, d0, nov, true),
    dal = () => poPrijezdu(G, c, nov, N);
  prijezd ? prijezd(nov, dal) : dal();
  return 'ok';
}
/** Hra zavřená na cestě, kde se už něco stalo: dojede se. Vrátí true, když se jelo. */
export function dojed(G: Hra): boolean {
  const c = S.hp > 0 ? rozjeta() : null;
  // u cíle o tom hráč ví hned: zavřel hru na silnici a stojí ve městě
  if (c) G.vzkazy.push(`Cesta skončila: ${misto(c.kam)!.cs}`);
  return !!c && cestuj(G, c) === 'ok';
}
/**
 * Stěhování: co se v cíli dělo do odjezdu, prožili jen ti, kdo tam byli, a s tím, co tam stálo.
 * Musí se to dopočítat dřív, než se vyloží nová posádka a výbava; ty si pak odžijí jen cestu.
 */
export function dozenDoOdjezdu(G: Hra, od: number, doKdy = 'než jste přijeli') {
  const n = G.c,
    ted = S.t,
    pryc = n.left ? od - n.left : 0,
    N: string[] = [];
  if (pryc <= 60) return;
  S.t = od;
  try {
    // dvůr, který se počítá po dnech, má tohle za sebou
    const g = n.tok ? '' : G.catchUp(pryc);
    if (g) N.push(g);
    doma(G, zmeskanychRan(n), N);
  } finally {
    S.t = ted;
  }
  n.left = od;
  // aby se to nepletlo s tím, co přibude po nastěhování
  G.vzkazy.push(...N.map(x => x.replace(/^Doma přibylo/, `${misto(n.id)!.cs}, ${doKdy}`)));
}
/** Kolik rán hráč ve městě zmeškal. Podle kalendáře, ne podle hodin: i kdo odjel večer a vrátil se po půlnoci, ten jedno zmeškal. */
const zmeskanychRan = (n: City) => (n.left ? Math.max(0, dayN() - dayN(n.left)) : 0);
/** Dožene, co se tu dělo, když tu hráč nebyl. */
export const dozen = (G: Hra): string[] => naraz(dozenPo(G));
/** Dvůr dožene, co zmeškal. */
function* dozeneDvur(G: Hra, sec: number): Kousky<string> {
  return PO.smi() ? yield* G.catchUpPo(sec) : G.catchUp(sec);
}
export function* dozenPo(G: Hra): Kousky<string[]> {
  const n = G.c,
    N: string[] = [],
    pryc0 = (dlouho = n.left ? S.t - n.left : 0),
    ran = zmeskanychRan(n);
  delete n.left;
  if (pryc0 > 60) {
    // celé dny už dvůr odpracoval, dožene se jen dnešek
    const g = yield* dozeneDvur(G, n.tok ? Math.min(pryc0, S.t % 1440) : pryc0);
    if (g) N.push(g);
  }
  if (ran > 0 || n.bez) doma(G, ran, N);
  return N;
}
/** Co se do příjezdu změnilo: zprávy, ceny, sliby, nová místa na mapě. */
export const dorazil = (...a: Parameters<typeof dorazilPo>): string[] => naraz(dorazilPo(...a));
/** Totéž po kouskách. */
export function* dorazilPo(
  G: Hra,
  c: { km: number; auto: any },
  pryc: string,
  d0: number,
  nov: boolean,
  /** jen spočítat a vrátit zprávy, okna až potom */ tise = false
): Kousky<string[]> {
  const m = misto(S.city)!,
    N = yield* dnyPrycPo(G, d0, c.auto),
    n = G.c,
    kde = kMestu(S.city);
  G.chceKourit();
  // poprvé někde být posouvá i silného hráče, podruhé už skoro ne
  G.xp(Math.round((nov ? 70 * (1 + S.lvl * 0.2) : 12) + c.km / 25));
  if (nov) {
    // i do další čtvrti známého města se dá přijet zdaleka: nové město to není
    stat(jeMale(S.city) ? 'malych' : bylVeMeste(kde, S.city) ? 'casti' : 'mest');
    zapis(KRAJ[m.kraj]?.ic || 'map', `Poprvé: ${m.cs}`);
    if (KRAJ[m.kraj] && !Object.values(S.cities).some(x => x !== n && MK(x.id) === m.kraj)) {
      stat('kraju');
      N.push(`Nový kraj: ${KRAJ[m.kraj].cs}. ${KRAJ[m.kraj].pravidlo}: ${KRAJ[m.kraj].prav}`);
      G.xp(Math.round(120 * (1 + S.lvl * 0.35)));
    }
    if (!jeMale(S.city) && smena()) N.push('Rubly tu neberou, jen věc za věc');
  }
  vUkolech.mesto(G, S.city);
  N.push(...G.vzkazy.splice(0), ...(yield* dozenPo(G)));
  svaz();
  if (!jeMale(S.city)) zapisCeny();
  // cestou je vidět, co leží u silnice
  const L = [...okoli(kde), ...okoli(kMestu(pryc))].filter(x => !zna(x.id) && x.id !== S.city);
  for (const x of L) {
    // totéž místo může ležet u obou konců cesty
    if (zna(x.id)) continue;
    const z = kmM(pryc, x.id) + kmM(x.id, S.city) - kmM(pryc, S.city);
    if ((z < 45 && R.ch(0.6)) || (nov && !jeMale(S.city) && x === okoli(kde)[0])) {
      objev(x.id);
      N.push('Na mapě: ' + (x.cs.toLowerCase().includes(x.ru.toLowerCase()) ? x.cs : `${x.cs}, ${x.ru.toLowerCase()}`));
    }
  }
  if (nov && R.ch(0.3)) {
    const z = prozrad(kde, kmM);
    if (z) N.push(`Na žádné mapě není: ${misto(z)!.cs}`);
  }
  if (c.auto) cvic('riz', 20, 'prijezd');
  n.day = dayN();
  G.save();
  G.checkGoals();
  if (!tise) poPrijezdu(G, c, nov, N);
  return N;
}
/** Kolik minut nebyl hráč v místě, kam právě dorazil. */
let dlouho = 0;
/** Co se ozve, když už hráč stojí v cíli: okna doma, hlas ze tmy, brána, noviny. */
/** Co u města čeká jako první. Dokud si hráč nevybere, pamatuje si to město i po zavření hry. */
function uvitej(G: Hra, v: NonNullable<ReturnType<typeof prijezd>>, a: { id?: string } | null) {
  const n = G.c;
  n.uv = a?.id || '';
  G.spust({ ...v, probehla: () => (delete n.uv, v.probehla?.()) }, 'cesta', 1500);
}
/** Hra zavřená u brány: závora, stůl i loď tam po načtení pořád jsou. */
export function dovitej(G: Hra) {
  const n = S.cities[S.city];
  if (n?.uv === undefined) return;
  const a = (S.auta || []).find(q => q.id === n.uv && q.kde === S.city) || null,
    v = prijezd(G, a as any, false);
  if (v) uvitej(G, v, a);
  else delete n.uv;
}
function poPrijezdu(G: Hra, c: { auto: any }, nov: boolean, N: string[]) {
  const n = G.c,
    vidiDomov = dlouho > 360 && navrat(G as any);
  // u hlasu se nečtou noviny ani neplatí mýto: je tam tma a někdo mluví. Zprávy počkají na příští město
  if (hlasMista(S.city)) {
    hl().vzk = srovnej([...(hl().vzk || []), ...N]).slice(0, 24);
    if (nov) void prilet(G);
    return;
  }
  if (S.hl?.vzk?.length) N.unshift(...S.hl.vzk.splice(0));
  delete n.uv;
  const uvod = prijezd(G, c.auto || null, nov);
  const byt = uvod ? null : nabidka(G);
  if (uvod) uvitej(G, uvod, c.auto);
  else if (byt) G.spust(byt, 'mesto', 5200);
  if (N.length) {
    n.news = N;
    // po tmě napřed pohled na okna doma, zprávy až po něm; a ne hned za příhodou z cesty
    const kde = S.city,
      cti = () => {
        if (S.city !== kde || G.mode === 'konec' || G.mode === 'boj') return;
        if (G.mode !== 'volno' || G.lock || !oddech()) return void setTimeout(cti, 1500);
        G.ui.news(N, misto(kde)!.cs, { dni: dniCesty });
      };
    setTimeout(cti, vidiDomov ? 4200 : 2400);
  }
}
const MK = (id: string) => misto(id)?.kraj;
export { um, has, clamp };

// ——— čtvrti velkého města ———
export type JakCast = 'metro' | 'auto' | 'pesky';
export interface CestaCast {
  id: JakCast;
  cs: string;
  ic: string;
  min: number;
  cena: number;
  /** v Moskvě se dole platí pětníky */ pet?: number;
  ne?: string;
  t: string;
  /** který z vozů to je */ vuz?: string;
  /** co veze */ nak?: string;
}
/** Čím se dá jet přes město: všechno, co tu stojí a má kola. Napřed to, co opravdu pojede, a z toho to, na čem je náklad. */
function vozy(kam: string): { a: Auto; ne: string }[] {
  const A = ((S.auta || []) as Auto[]).filter(a => a.kde === S.city && !a.trasa && !a.vrak && !poKoleji(a.t) && !['lod', 'an2'].includes(a.t));
  return A.map(a => ({ a, ne: vejdeSe(a) ? pocastiNe(a, S.city, kam || S.city) : `Místo je pro ${mistV(a)}, je vás ${1 + S.parta.length}` })).sort(
    (p, q) => +!!p.ne - +!!q.ne || naplneno(q.a.nak) - naplneno(p.a.nak)
  );
}
const vejdeSe = (a: Auto) => mistV(a) > S.parta.length;
/** Kde se tu vychází z metra: před stanicí, na Výstavišti před vestibulem. Odtud se jezdí i zpátky. */
export function uMetra(G: Hra): [number, number] | undefined {
  const en = G.city.entries.find(e => G.city.blds[e.b]?.kind === 'metro');
  if (en) return [en.out[0], en.out[1] + 1];
  const p = G.city.props.find(p => (p.k as string) === 'metro');
  return p && [p.x, p.z + 5];
}
/** Čím se dá dostat do jiné čtvrti a co to stojí. */
export function doCastiJak(G: Hra, kam = ''): CestaCast[] {
  const o: CestaCast[] = [],
    metro = !!uMetra(G),
    moje = metro && Object.entries(G.c.houses).some(([k, h]) => h.mine && G.city.blds[+k.split('/')[0]]?.kind === 'metro'),
    cena = moje ? 0 : 15;
  if (metro && G.c.kraj === 'moskva') o.push(metrem(kam));
  else if (metro)
    o.push({
      id: 'metro',
      cs: 'Metrem',
      ic: 'metro',
      min: 12,
      cena,
      ne: S.rub < cena ? `chybí ${Math.ceil(cena - S.rub)} ₽` : '',
      t: moje ? 'Stanice je tvoje.' : 'Metraři chtějí mýto.'
    });
  for (const { a, ne } of vozy(kam))
    o.push({
      id: 'auto',
      vuz: a.id,
      nak: a.nak.length ? beden(naplneno(a.nak)) : undefined,
      cs: autoJm(a),
      ic: AUT[a.t].ic,
      min: 14,
      cena: 0,
      ne,
      t: a.nak.length ? 'Jede i s nákladem a zůstane pak s tebou tam.' : 'Zůstane pak s tebou tam.'
    });
  o.push({ id: 'pesky', cs: 'Pěšky', ic: 'boots', min: 48, cena: 0, t: 'Cestou se může něco stát.' });
  return o;
}
/** `zdola`: hráč vychází z moskevského metra v jiné čtvrti, než kde do něj sešel. */
export async function doCasti(
  G: Hra,
  id: string,
  jak: JakCast,
  /** z metra nahoru: co se zaplatí, až když se opravdu jede */ zdola?: () => void,
  /** kterým z vozů; jinak tím prvním */ vuz?: string
) {
  const J = zdola ? { min: 4, cena: 0, ne: '', pet: 0 } : doCastiJak(G, id).find(j => j.id === jak && (!vuz || j.vuz === vuz));
  if (!J || J.ne || id === S.city || G.mode !== 'volno' || G.lock) return;
  if (G.rd) return void G.ui.toast('Na dvoře se bojuje', 'sirena', -1);
  const od = S.t,
    auto = jak === 'auto' ? (S.auta as Auto[]).find(a => a.id === (J as CestaCast).vuz) : undefined;
  G.lock = true;
  await G.dim(1, 420);
  if (G.floor) G.packSeen();
  kapsa(-J.cena);
  zdola?.();
  if (jak === 'metro' && !zdola) stat('jizdMetrem');
  if (J.pet && S.mos) S.mos.pet = Math.max(0, S.mos.pet - J.pet);
  jsemU(false);
  await G.passKlidne(J.min, jak === 'pesky' ? {} : { rest: true });
  // půlnoc cestou už odbavil nový den
  const d1 = dayN();
  if (auto) {
    const vrak = naLane(auto, auto.kde);
    auto.kde = id;
    if (vrak) vrak.kde = id;
  }
  // cesta městem je obyčejný čas: dvůr i ráno za ni už proběhly, tak se doma nic nedohání
  const nov = prestup(G, id, S.t),
    n = G.c,
    N = [...(await klidne(dnyPrycPo(G, d1))), ...G.vzkazy.splice(0)],
    pryc0 = n.left ? S.t - n.left : 0,
    ran = zmeskanychRan(n);
  delete n.left;
  if (pryc0 > 60) {
    const g = await klidne(dozeneDvur(G, n.tok ? Math.min(pryc0, S.t % 1440) : pryc0));
    if (g) N.push(g);
  }
  if (ran > 0 || n.bez) doma(G, ran, N);
  if (jak === 'metro') {
    const p = uMetra(G);
    if (p) G.naUlici(p, 0);
  }
  // kdo cestou padl, toho tam donesli: poprvé tu bude, až sem dojde po svých
  const padl = G.poSmrti();
  if (nov && padl) G.c.donesen = 1;
  else if (!padl && (nov || G.c.donesen)) {
    delete G.c.donesen;
    stat('casti');
    G.xp(45);
    zapis('train', `Poprvé: ${misto(id)!.cs}`);
  }
  G.lock = false;
  void G.dim(0, 700);
  G.ui.ctvrt(jmenoCasti(id), misto(kMestu(id))!.cs);
  G.save();
  G.checkGoals();
  if (N.length) n.news = N;
  if (jak === 'pesky' && !padl && R.ch(0.4)) {
    const v = vyber(G, 'cesta');
    if (v) G.spust(v, 'cesta', 1200);
  }
}
export { casti, jmenoCasti };

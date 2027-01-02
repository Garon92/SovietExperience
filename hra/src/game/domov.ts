// Život doma: co kdo za den udělal, co snědl, kdo si s kým nesedl a kdo to vzdá.
import { duchV, konecParu, manzel, naucene, spoluVenku } from './vztahy';
import { utulno } from './zarid';
import { stupenU } from './mojeulice';
import { dolej, proud, proudRano } from './stanice';
import { kamVeci, nechaVystroj } from './druh';
import { maKout } from './pamet';
import { zabavaZdi } from './pohlednice';
import type { Hra } from './base';
import { naladaV } from './vliv';
import {
  S,
  City,
  Crew,
  Clovek,
  St,
  mk,
  zKrabic,
  add,
  take,
  spend,
  has,
  it,
  jeZam,
  clamp,
  dayN,
  maxHp,
  cityS,
  tempV,
  um,
  povol,
  maJm,
  zaplat,
  radsiNe,
  pribude,
  kapsa
} from '../core/state';
import { R } from '../core/rng';
import { RYS } from '../data/lide';
import { DOVCS, Dov } from '../data/postava';
import { JOBS } from '../data/rules';
import { odVlaku } from '../data/mista';
import { denZdravi, lezi, naLuzku, roste, srovnejDruzinu, ulehl, zbylaRana } from './parta';
import { maDomov, domov, jeDomov } from './svet';
import { cenaOpravy, denLidi, oken, Oprava } from './obyvatele';
import { naVlaku, sytiV, vlakJa } from './souprava';
import { uroda, vedleHrnce } from './paluba';
import { vejde } from './obchod';
import { jisteRano, vynosDomu } from './vynosy';
import { propustZaj, vynosUmeni } from './umeni';
import { drzi, skladV, svych } from './dvory';
import { ITEMS } from '../data/items';
import { spravStroje } from './yard';
import { jeDum } from '../world/domy';
import { maRys, odhal } from './lide';
import { zapis } from './denik';
import { denUceni, krokUcne, uciNekoho } from './uceni';
/** Komu se doma prodává: za prvních čtyřicet oken víc, dál už jeden pult víc lidí neobslouží. */
export const zakazniku = (G: { windows(): number }) => 0.6 + Math.min(40, G.windows()) * 0.06;
/** Co lidi doma jedí: jídlo ve skladu, i uvařené. Zamčené a svěřené nechají být a Břečku taky. */
export const proLidi = (z: St[] = S.store): St[] =>
  z.filter(s => (it(s).food || 0) > 4 && !jeZam(s) && !radsiNe(s) && vedleHrnce(z, s.i) >= 1 && svych(z, s.i) >= 1);
/** Totéž bez svěřeného nákladu: hromádky jen s tím, co z nich doopravdy smí na talíř. */
const naTalir = (z: St[]): St[] => {
  const cizi: Record<string, number> = {};
  return proLidi(z).flatMap(s => {
    const k = Math.min((cizi[s.i] ??= drzi(z, s.i)), s.n);
    cizi[s.i] -= k;
    return s.n > k ? [{ ...s, n: s.n - k }] : [];
  });
};
/** Kolik porcí to dohromady je. */
export const porciVeSkladu = (z: St[] = S.store): number => naTalir(z).reduce((a, s) => a + s.n, 0);
/** Kdo si ráno vezme jídlo ze skladu: lidé doma i ti, co jdou s hráčem a doma spí. Kdo je na výpravě, má svoje. */
export const jedlici = (c = cityS()): Crew[] => [...c.crew.filter(q => !q.vyp), ...(maDomov(c) ? S.parta : [])];
/** Která dovednost se k jaké práci hodí. */
export const PRACED: Record<string, Dov> = {
  hleda: 'zam',
  hlida: 'str',
  pestuje: 'var',
  leci: 'lec',
  opravuje: 'mec',
  vyrabi: 'mec',
  vari: 'var',
  prodava: 'obc'
};
/** Co doma dělá sám od sebe: to, co mu jde nejlíp. Nikdo mu práci nepřiděluje. */
export const naCo = (dov: Partial<Record<Dov, number>> = {}, krome?: Dov) => {
  // nejlepší z toho, na co doma práce je: řidič, který umí i střílet, hlídá, a nechodí hledat naslepo
  const P = Object.entries(PRACED).filter(([k, d]) => k !== 'vari' && d !== krome);
  return P.reduce((a, b) => ((dov[b[1]] || 0) > (dov[a[1]] || 0) ? b : a), ['hleda', PRACED.hleda])[0];
};
/** Co doma opravdu dělá: dokud nestojí zahrádka, není co pěstovat, a tak zatím hledá po okolí. */
export const praceTed = (q: Crew, c: City = bydli(q)): string => (q.job === 'pestuje' && !c.stations?.truhlik ? 'hleda' : q.job);
/** Naučil se něco líp než svou práci? Doma pak dělá to. Koho hráč postavil za pult nebo k hrnci, ten tam zůstane. Vrátí, jestli změnil práci. */
export function jinaPrace(q: Crew): boolean {
  const n = naCo(q.dov);
  if (!q.dov || q.uci || q.vyuc === q.job || uciNekoho(q) || q.job === 'prodava' || q.job === 'vari' || n === q.job) return false;
  if ((q.dov[PRACED[n]] || 0) <= (q.dov[PRACED[q.job]] || 0)) return false;
  q.job = n;
  return true;
}
/** Kdo na dvoře opravdu hlídá: zraněný, zajatý ani ten na výpravě to není. */
export const hlidkuji = (c: { crew: Crew[] }) => c.crew.filter(q => q.job === 'hlida' && platny(q) > 0);
/** Z člověka parťák. Paměť, povaha i přání jdou s ním. */
export function novyCrew(c: Clovek, lvl = c.lvl): Crew {
  const q: Crew = {
    id: c.id,
    name: c.name,
    por: c.por,
    f: c.f,
    job: naCo(c.dov),
    lvl,
    xp: c.xp,
    mood: 1,
    ver: clamp(46 + c.vz * 0.35 + (maRys(c, 'verny') ? 15 : 0), 15, 95),
    rysy: c.rysy,
    zn: c.zn,
    prani: c.prani === 'prace' ? undefined : c.prani,
    pn: c.pn,
    taj: c.taj,
    tajz: c.tajz,
    dov: { ...c.dov },
    kraj: c.kraj,
    fr: c.fr,
    vek: c.vek,
    // kdo se dnes s hráčem najedl, ten nemá hlad ani po tom, co se přidal
    ...(c.jed ? { jed: c.jed } : {}),
    ...((c.zran || 0) > S.t ? { zran: c.zran } : {})
  };
  // rána se nezahojí tím, že se s hráčem rozloučil a zase se přidal
  if (!q.zran) q.hp = zbylaRana(q);
  return q;
}
/** Kde bydlí a pracuje. */
const bydli = (q: Crew): City => (cityS().crew?.includes(q) ? cityS() : Object.values(S.cities).find(c => c.crew?.includes(q)) || cityS());
/** Teplý kabát, ne jen něco přes ramena: v chalátu ani v gumovém obleku se zimomřivý nezahřeje. */
export const zahreje = (s?: St) => !!s && (ITEMS[s.i].heat || 0) >= 5;
/** Jak moc je v dané práci platný: 1 = obyčejný člověk. */
export function platny(q: Crew, job = q.job): number {
  if (q.vyp) return 0;
  const d = PRACED[job],
    v = q.dov ? (d ? q.dov[d] || 0 : 20) : q.lvl * 14;
  let k = 0.55 + v / 55 + q.lvl * 0.08;
  if (maRys(q, 'pracovity')) k *= 1.33;
  if (maRys(q, 'liny')) k *= 0.67;
  if (job === 'hlida' && maRys(q, 'nespavec')) k *= 2;
  // jaká je tam, kde pracuje, ne tam, kde je zrovna hráč
  const c = bydli(q);
  if (maRys(q, 'zimomrivy') && tempV(c) < -10 && !zahreje(q.eq?.telo)) k *= 0.8;
  if (maRys(q, 'pedant') && Object.values(c.houses).some(h => h.mine && h.klid > 70)) k *= 1.6;
  const L = S.cities[domov()]?.crew;
  if (L?.includes(q)) k *= duchV(q, L);
  return k * (q.mood < -1 ? 0.6 : q.mood > 1.5 ? 1.12 : 1) * (lezi(q) ? 0 : 1);
}
/** Co z něj doma opravdu je i s proudem z generátoru. Obranu násobí proud až vcelku a krám na něm nestojí, tam se nepočítá podruhé. */
const pomaha = (job: string, c: City): number => (job === 'hlida' || (job === 'prodava' && S.kram?.m === c.id) ? 1 : proud(c));
export const seProudem = (q: Crew, job = q.job, c: City = bydli(q)): number => platny(q, job) * pomaha(job, c);
/** Kolikrát rychleji se učí svoje dovednosti, doma i venku. */
export const uciSe = (q: Crew) => (maRys(q, 'chytry') || povol('ucitel') ? 2 : 1);
/** O kolik se za jeden den práce zlepší ten, kdo už umí `b`: čím víc umí, tím pomaleji. */
export const denRemesla = (b: number, tempo: number) => 0.7 * tempo * (1 - b / 110);
/** O kolik minut léčení ráno zkrátí doktor, který je platný na `k`. */
const LECI = 1440 * 0.5;
/**
 * Kolik kuchařské práce bude ráno k ruce. Do půlnoci, na ošetřovně nebo u doktora někdo vstane dřív, než se vaří:
 * počítá to stejně jako samotné ráno, jen nanečisto.
 */
export function variRano(c: City): number {
  return nanecisto(c, () => {
    pulnocDoma(c, dayN() * 1440);
    return c.crew.filter(q => q.job === 'vari').reduce((a, q) => a + seProudem(q), 0);
  });
}
/** Zkusí něco s ležením lidí a pak je vrátí, jak byli. */
function nanecisto<V>(c: City, f: () => V): V {
  const bylo = c.crew.map(q => q.zran);
  try {
    return f();
  } finally {
    c.crew.forEach((q, i) => (q.zran = bylo[i]));
  }
}
/** Půlnoc doma pro ležící: napřed ošetřovna, pak doktoři. */
function pulnocDoma(c: City, pulnoc: number) {
  const lezet = (q: Crew) => (q.zran || 0) > pulnoc,
    vstan = (q: Crew, o: number) => {
      if (q.zran && !lezet({ ...q, zran: q.zran - o })) q.zran = undefined;
      else if (q.zran) q.zran -= o;
    };
  for (const q of c.crew) vstan(q, q.vyp ? 0 : naLuzku(c));
  const D = c.crew.filter(q => q.job === 'leci').map(q => [q, seProudem(q)] as const);
  for (const [q, k] of D) if (k) for (const x of c.crew) if (x !== q && !x.vyp && lezet(x)) vstan(x, LECI * k);
}
/** Kdy opravdu vstane i s ošetřovnou a doktorem, kteří pomáhají o půlnoci. `zran` = kdyby se mu léčení zkrátilo. */
export function kdyVstane(q: Crew, zran = q.zran || 0): number {
  const c = Object.values(S.cities).find(c => c.crew?.includes(q));
  if (!c || q.vyp || zran <= S.t) return zran;
  return nanecisto(c, () => {
    q.zran = zran;
    for (let p = dayN() * 1440, i = 0; i < 60; i++, p += 1440) {
      const z = q.zran!;
      if (z <= p) return z;
      pulnocDoma(c, p);
      if (!q.zran) return p;
    }
    return q.zran!;
  });
}
export const smir = (a: Crew, b: Crew) => !!(a.rysy || []).some(x => RYS[x]?.ne?.some(y => b.rysy?.includes(y)));
const HLEDA: [string, number][] = [
  ['prkna', 8],
  ['hrebiky', 6],
  ['drat', 8],
  ['latka', 6],
  ['soucastky', 9],
  ['drevo', 10],
  ['voda', 14],
  ['cihly', 6],
  ['chleb', 7],
  ['zarovka', 3],
  ['cigarety', 4],
  ['okurky', 4],
  ['papir', 4],
  ['sklo', 4],
  ['guma', 3],
  ['cu', 2],
  ['izolepa', 3],
  ['trubka', 2]
];
const zHledani = () => {
  let k = R() * HLEDA.reduce((a, x) => a + x[1], 0);
  for (const x of HLEDA) if ((k -= x[1]) <= 0) return x[0];
  return 'drevo';
};
/** Kolik porcí denně padne na psa. */
const PES_PORCE = 0.4;
/** Co pes sní nejradši, a co mu nikdo nedá, i kdyby nic jiného nebylo. */
const MASO_PSA = new Set(['maso', 'salo', 'ryba', 'tusonka', 'sproty']),
  PAMLSKY = new Set(['cokolada', 'sguscenka', 'cukr', 'med', 'kaviar', 'hrozny', 'cibule', 'kompot', 'jablka', 'seminka', 'okurky']);
/** Pes jí jednou denně: s hráčem, když má ve městě byt, jinak u lidí doma. Tady je napsané, že už dnes jedl jinde. */
let pesJinde = false;
/** Kolik porcí za den tihle lidi snědí spolu: střídmý půlku, kuchař jim třetinu ušetří. Doma i na výpravě stejně. */
export const porceLidi = (L: Crew[]): number =>
  L.reduce((a, q) => a + (maRys(q, 'stridmy') ? 0.5 : 1), 0) * (L.some(q => maRys(q, 'kuchar')) ? 0.68 : 1);
/** Kolik porcí ráno padne: kuchař ušetří třetinu, střídmý jí za půl a pes si vezme svoje. Z jídelního vozu (`syti`) vydrží každá porce déle. */
const porceRano = (naj: Crew[], vari: number, doma: boolean, syti = 1): number =>
  Math.round(
    ((porceLidi(naj) * (vari ? Math.max(0.5, 1 - vari * 0.22) : 1)) / syti + (doma && !pesJinde && S.zver?.includes('pes') ? PES_PORCE : 0)) * 1e6
  ) / 1e6;
/** Kolik porcí ráno padne doma, i se psem a s tím, co ušetří kuchař. */
export function snidaniDen(c: City): number {
  // parta jí tam, kde je hráč, a pes s ním, když má v tom městě byt: domů jim ráno nikdo nic nebere
  const tady = c.id === S.city,
    uz = pesJinde;
  pesJinde ||= !tady && maDomov(cityS());
  try {
    return porceRano(tady ? jedlici(c) : c.crew.filter(q => !q.vyp), variRano(c), maDomov(c));
  } finally {
    pesJinde = uz;
  }
}
/** Kolik brambor dá za noc truhlík v bytě. */
export const zTruhliku = (c: City, proud: number) => Math.round(([0, 1, 2, 4][c.stations.truhlik || 0] || 0) * proud);
/** Totéž dopředu: sklidí se dřív, než se ráno jí. Platí doma a v domově, od kterého je hráč pryč; jinde se sklízí, až se vrátí. */
export function dozrajeDoRana(G: Hra, c: City): number {
  const tady = c === G.c;
  if (!tady && c.id !== domov()) return 0;
  const L: [string, number][] = [['brambory', zTruhliku(c, proudRano(c, tady ? [S.store, S.inv] : [c.sklad || []]))], ...jisteRano(G, c, dayN() + 1)];
  // přisype se to k hromádce, která už tam leží: zamčené nikdo nejí, ani když je to čerstvé
  return L.reduce((a, [i, n]) => a + (n > 0 && proLidi([{ i, n }]).length ? zKrabic(i, n) : 0), 0);
}
/** Na kolik lidí ráno nezbyde, když se do té doby nic nezmění. Počítá stejně jako samotné ráno, jen půl porce nezaokrouhlí. `vlak` = snídá se za jízdy: pomůže jídelní vůz a co do rána dozraje ve skleníku. */
export function nezbyde(c: City, naj: Crew[], zas: St[][], vlak = false, /** co ještě před snídaní dozraje v bytě */ dozraje = 0): number {
  const doma = maDomov(c),
    vari = variRano(c),
    sklenik = vlak ? uroda(vlakJa()).reduce((a, [i, n]) => a + (proLidi([mk(i, n)]).length ? Math.min(n, vejde('sklad', i)) : 0), 0) : 0,
    jidla = zas.flatMap(naTalir).reduce((a, s) => a + s.n, sklenik + dozraje);
  return Math.min(naj.length, Math.max(0, porceRano(naj, vari, doma, vlak ? sytiV() : 1) - jidla));
}
/** Jak může snídaně dopadnout: na kolik lidí nezbyde a kolik porcí bude teplých i bez kuchaře. Půlka porce navíc dá dvě možnosti. */
export function snidane(c: City, naj: Crew[], zas: St[][], vlak = false, dozraje = 0): { hlad: number; tepla: number }[] {
  const n = nezbyde(c, naj, zas, vlak, dozraje),
    vari = variRano(c),
    P = porceRano(naj, vari, maDomov(c), vlak ? sytiV() : 1),
    // jí se od nejlevnějšího, stejně jako ráno
    L = [...zas.flatMap(naTalir), ...(dozraje > 0 ? [mk('brambory', dozraje)] : [])].sort((a, b) => it(a).val - it(b).val);
  return [...new Set([Math.floor(P), Math.ceil(P)])].map((porci, i) => {
    let z = porci,
      tepla = 0;
    for (const s of L) {
      const k = Math.min(z, s.n);
      if (s.i === 'esus') tepla += k;
      z -= k;
    }
    return { hlad: i ? Math.ceil(n) : Math.floor(n), tepla };
  });
}
/** O kolik se ráno pohne věrnost. Komu ten druhý leze na nervy, tomu klesá. `mood` = s jakou náladou vstal. */
export function vernostRano(q: Crew, naj: Crew[], hlad: boolean, zab: number, vodka = 0, mood = q.mood, syty = false): number {
  let v = (hlad ? (syty ? 0 : -7) : 1.2 + zab * 0.12) + vodka - 0.9 * naj.filter(x => x !== q && smir(q, x)).length - (mood < -1 ? 2 : 0);
  if (maRys(q, 'verny')) v = Math.max(v, hlad ? (syty ? 0 : -3) : 0.6);
  return v * ((q.ver ?? 50) > 80 && v > 0 ? 0.4 : 1);
}
/** Přijde na něj ten den chuť? Každý čtvrtý. */
export const pijeTen = (q: Crew, den: number) => maRys(q, 'opilec') && den % 4 === 0;
/** Jak se ráno probudí: nálada a věrnost po snídani. Počítá tudy samotné ráno i to, co hráč o něm vidí předem. */
export function probuzeni(
  q: Crew,
  r: { naj: Crew[]; c: City; doma: boolean; zab: number; den: number },
  o: { hlad: boolean; tepla: boolean; lahev: boolean }
): { mood: number; ver: number; v: number } {
  const ma = (k: string) => r.naj.some(x => maRys(x, k));
  let m = q.mood,
    vodka = 0;
  // komu dal hráč večer najíst, ten jednu snídani přečká: nic mu to neudělá, ale ani ho to nepotěší
  const syty = o.hlad && q.jed === r.den - 1;
  if (o.hlad && !syty && !maJm('carsky')) m -= naladaV() * (maRys(q, 'cynik') ? 0.35 : 1);
  else if (!syty)
    m = Math.min(
      3,
      m +
        0.15 +
        // teplá snídaně potěší jen toho, kdo ji dostal
        (o.tepla && !o.hlad ? 0.15 : 0) +
        (ma('hudebnik') ? 0.1 : 0) +
        (r.doma ? stupenU(r.c) * 0.03 : 0) +
        (r.doma ? utulno(r.c) * 0.04 + (maKout(r.c, q) ? 0.08 : 0) : 0) +
        (ma('vtipalek') ? 0.08 : 0) -
        (ma('cernovidec') ? 0.06 : 0) +
        (S.zver?.length ? 0.05 : 0) +
        r.zab * 0.03
    );
  if (pijeTen(q, r.den)) o.lahev ? ((vodka = 4), (m += 0.4)) : ((vodka = -3), (m -= 0.4 * naladaV()));
  const v = vernostRano(q, r.naj, o.hlad, r.zab, vodka, m, syty);
  return { mood: clamp(m * 0.97, -3, 3), ver: clamp((q.ver ?? 50) + v, 0, 100), v };
}
/** Má toho dost? Kdo je na cestě nebo ho drží pán, ten se sbalit nemůže. Línému se balit nechce, odejde jen po hladu. */
export const chceJit = (q: Crew, ver: number, mood: number, hlad: boolean) =>
  !q.vyp && ver <= 4 && (mood <= -2.4 || ver <= 0) && !(maRys(q, 'liny') && !hlad);
/** Jeden den. get = přidá věc do skladu a ohlásí ji. bezTebe = hráč byl ten den jinde. */
export function denDoma(G: Hra, N: string[], get: (i: string, n?: number) => void, bezTebe = false) {
  const c = G.c,
    P = proud(c),
    j = (q: Crew) => q.name.split(' ')[0],
    lidi = c.crew.slice(),
    // kdo jde s hráčem, spí a jí s ním: doma ze skladu, ve vlaku i z toho, co veze, jinde z batohu
    doma = maDomov(c),
    vlak = !bezTebe && !doma && naVlaku(),
    zas = doma ? [S.store] : vlak ? [S.store, S.inv] : [S.inv];
  for (const q of denZdravi(G, c)) N.push(`${j(q)} je zase na nohou`);
  // doktor napřed: koho postaví na nohy, ten dneska ještě pracuje, ať je v seznamu před ním, nebo za ním
  const smena = new Map(lidi.filter(q => q.job === 'leci').map(q => [q, seProudem(q)]));
  for (const [q, k] of [...smena])
    for (const x of lidi)
      // kdo jede s výpravou nebo ho drží pán, na toho doktor nedosáhne
      if (k && lezi(x) && x !== q && !x.vyp) {
        x.zran! -= LECI * k;
        // komu pomohl na nohy, tomu ležení skončilo hned: co se mu stane potom, je nová rána
        if (!lezi(x)) ((x.zran = x.hp = undefined), N.push(`${j(x)} je zase na nohou`));
      }
  for (const q of lidi) if (!smena.has(q)) smena.set(q, seProudem(q, praceTed(q, c)));
  // vaří ten, kdo dnes na směnu nastoupil, i když ho doktor postavil na nohy teprve ráno
  const vari = lidi.filter(q => q.job === 'vari').reduce((a, q) => a + smena.get(q)!, 0);
  for (const q of lidi) {
    const k = smena.get(q)!,
      prace = praceTed(q, c),
      /** kolik z toho je on sám: proud pomáhá rukám, ne hlavě */ sam = k / pomaha(prace, c),
      ch = uciSe(q);
    // učí se ten, kdo pracuje. Zajatý a zraněný ne, a kdo je na výpravě, má zkušenosti z ní
    if (!k) continue;
    roste(G, [q], Math.round(9 + 4 * sam));
    const d = PRACED[prace];
    if (d && q.dov) q.dov[d] = Math.min(100, (q.dov[d] || 0) + denRemesla(q.dov[d] || 0, ch) * krokUcne(q, c));
    if (prace === 'hleda') {
      const n = Math.round(R.f(0.6, 1.7) * (1 + sam) * P);
      for (let i = 0; i < n; i++) get(zHledani());
      if (R.ch(0.035 * k)) {
        const v = R.pick(['civka', 'elektronka', 'klice', 'obvaz', 'med', 'naboje9', 'filtr', 'aku', 'cip']);
        get(v);
        N.push(`${j(q)} ${q.f ? 'našla' : 'našel'} něco cenného: ${it(v).cs}`);
      }
      if (R.ch(0.03 * c.danger) && !maRys(q, 'hrdina')) {
        ulehl(G, q, R.int(1, 3) * 1440);
        q.mood -= naladaV();
        N.push(j(q) + (q.f ? ' přišla domlácená' : ' přišel domlácený'));
      }
    } else if (q.job === 'leci') {
      if (!bezTebe) S.hp = clamp(S.hp + 14 * k, 0, maxHp());
    } else if (q.job === 'opravuje') {
      const n = Math.ceil(2 * k),
        stroju = G.spraviSam(n),
        L = (bezTebe ? S.store : Object.values(S.eq).concat(S.inv, S.store)).filter((s): s is St => !!s && (s.o || 0) > 0);
      if (stroju) N.push(`${j(q)}: opraven${stroju === 1 ? 'ý stroj' : stroju < 5 ? 'é stroje ' + stroju + '×' : 'ých strojů ' + stroju}`);
      for (const s of L.sort((a, b) => b.o! - a.o!).slice(0, n - stroju)) s.o = Math.max(0, s.o! - 14 * sam);
      get(R.pick(['soucastky', 'drat', 'izolepa', 'hrebiky']));
    } else if (q.job === 'pestuje') {
      const g = c.stations.truhlik || 0;
      if (g) get(R.pick(['brambory', 'cibule', 'repa', 'cesnek']), Math.max(1, Math.round(g * k)));
    } else if (q.job === 'prodava' && S.kram?.m !== c.id) {
      const r = Math.round(R.f(4, 9) * k * zakazniku(G));
      kapsa(r);
      c.kasa = (c.kasa || 0) + r;
      N.push(`${j(q)}: tržba +${r} ₽`);
    }
  }
  denUceni(c, N);
  // jídlo: kuchař ušetří třetinu, střídmý jí za půl
  const naj = bezTebe ? lidi.filter(q => !q.vyp) : doma ? jedlici(c) : [...S.parta],
    sneh: string[] = [];
  // psova porce se losuje zvlášť: ta jediná smí být jen z masa a zbytků
  let pes = doma && !pesJinde && !!S.zver?.includes('pes') && R.ch(PES_PORCE),
    porci = porceRano(naj, vari, false, vlak ? sytiV() : 1);
  porci = Math.floor(porci) + (R.ch(porci % 1) ? 1 : 0) + +pes;
  let hlad = 0,
    tepla = 0;
  while (porci-- > 0) {
    // jedna z porcí je psova: tomu patří maso a zbytky, ne čokoláda
    const psovi = pes && !(pes = false),
      [L, f] =
        zas
          .flatMap(L => proLidi(L).map(s => [L, s] as const))
          .filter(q => !psovi || !PAMLSKY.has(q[1].i))
          .sort((a, b) => (psovi ? +!MASO_PSA.has(a[1].i) - +!MASO_PSA.has(b[1].i) : 0) || it(a[1]).val - it(b[1]).val)[0] || [];
    if (psovi && !f) continue;
    if (!L || !f || !take(L, f)) hlad++;
    else {
      if (f.i === 'esus') tepla++;
      if (!doma) sneh.push(it(f).cs.toLowerCase());
    }
  }
  const rano = { naj, c, doma, zab: zabava(), den: dayN() },
    nemocni = Math.min(naj.length, hlad),
    /** na koho ráno opravdu nezbylo */ hladni = new Set<Crew>();
  R.shuf(naj.slice()).forEach((q, i) => {
    const { mood, ver } = probuzeni(q, rano, {
      hlad: i < nemocni,
      tepla: !!vari || i - nemocni < tepla,
      // zamčenou láhev nechá být, stejně jako zamčené jídlo
      lahev: pijeTen(q, rano.den) && zaplat(zas, [['vodka', 1]])
    });
    q.mood = mood;
    q.ver = ver;
    if (i < nemocni) {
      hladni.add(q);
      q.hl = rano.den;
    }
    if (maRys(q, 'dlouhoprsty') && q.ver < 55 && R.ch(0.16)) {
      const L = zas.flat().filter(s => !s.jm && (it(s).cat === 'cennost' || it(s).val > 8));
      if (L.length) {
        const s = R.pick(L);
        for (const l of zas) take(l, s, 1);
        N.push(`${doma ? 'Ze skladu' : vlak ? 'Z vlaku' : 'Z batohu'} zmizelo: ` + it(s).cs);
        q.zn?.includes('dlouhoprsty') || (R.ch(S.a.roz * 0.08) && odhal(q, 'dlouhoprsty'));
      }
    }
  });
  if (sneh.length) N.push(`Parta snídala ${vlak ? 've vlaku' : 'z tvého batohu'}: ` + sneh.join(', '));
  if (hlad) N.push((doma ? 'Chybí jídlo: ' : 'Parta nemá co jíst: ') + hlad + '×');
  // kdo má dost, odejde; zrádce přitom něco vezme
  const tady = bezTebe ? lidi : lidi.concat(S.parta),
    maDost = (q: Crew) => chceJit(q, q.ver ?? 50, q.mood, hladni.has(q)),
    zustal = new Set<Crew>(),
    /** komu už dnes odešel ten druhý */ zpary = new Set<Crew>();
  for (const q of tady) {
    const m = manzel(q);
    if (!maDost(q) || zustal.has(q)) continue;
    // manželé odejdou spolu, nebo vůbec: jeden druhému to rozmluví
    if (m && !(tady.includes(m) && maDost(m))) {
      zustal.add(q);
      q.ver = Math.max(q.ver ?? 50, 12);
      N.push(`${j(q)} ${q.f ? 'chtěla' : 'chtěl'} odejít. Bez ${m.f ? 'manželky' : 'manžela'} ale ne`);
      continue;
    }
    // manželé o sobě vědí i venku, ať odešli sami od sebe, nebo je hráč propustil
    if (m) (spoluVenku(q, m), spoluVenku(m, q));
    else if (!zpary.has(q)) konecParu(q.id);
    if (m) zpary.add(m);
    naucene(q);
    const nechal = nechaVystroj(q, kamVeci(G, q));
    c.crew = c.crew.filter(x => x !== q);
    S.parta = S.parta.filter(x => x !== q);
    N.push(j(q) + (q.f ? ' odešla' : ' odešel') + ' v noci' + (nechal ? `. Zbylo po ${q.f ? 'ní' : 'něm'}: ${nechal}` : ''));
    zapis('exit', q.name + (q.f ? ' odešla' : ' odešel'));
    const k = S.lide[q.id];
    if (k) ((k.vz = clamp(k.vz - 40, -100, 100)), (k.mesto = odVlaku(S.city)));
    if ((maRys(q, 'vypocitavy') || maRys(q, 'dlouhoprsty') || maRys(q, 'lhar')) && S.store.length) {
      let vzal = false;
      for (let i = 0; i < 3; i++) {
        // svěřený náklad nechá ležet: za ten by platil hráč
        const s = R.pick(S.store.filter(s => !it(s).slot && !s.jm && svych(S.store, s.i) >= 1));
        if (s) vzal = !!take(S.store, s, Math.min(Math.ceil(s.n / 3), svych(S.store, s.i))) || vzal;
      }
      if (vzal) N.push('A vzal' + (q.f ? 'a' : '') + ' si odstupné');
    }
  }
  if (!bezTebe) (srovnejDruzinu(G), G.domaci());
  if (S.zver?.includes('kocka') && R.ch(0.2)) N.push('Kočka přinesla krysu');
  return N;
}
/** Čím se doma dá zabavit: každý druh se počítá jednou, víc než pět už nikdo nevnímá. */
export const ZABAVA = ['sachy', 'hra', 'mic', 'misa', 'harmonika', 'kytara', 'magnetofon', 'deska', 'televizor', 'samovar', 'ikona'];
export const zabava = () => Math.min(5, ZABAVA.filter(i => S.store.some(s => s.i === i)).length) + (jeDomov(cityS()) ? zabavaZdi() : 0);
/** Kdo z lidí doma předem pozná nájezd. */
export const predtucha = () => [...cityS().crew, ...S.parta].some(q => !q.vyp && maRys(q, 'cernovidec')) || !!S.zver?.includes('pes');
export const jobsCs = (id: string) => JOBS[id]?.[0] || id;
/**
 * Den domova, u kterého hráč není: truhlíky, zabrané budovy a parta doma. Počítá se hned ten den, ať je z čeho jíst;
 * co přibylo a co se stalo, se hráč dozví, až se vrátí.
 */
function denBezTebe(G: Hra, c: ReturnType<typeof cityS>, /** hráč dnes nocuje ve svém bytě v jiném městě */ uSebe: boolean) {
  // starší hra, ve které se ještě nezapsalo, co hráč drží: dopočítá se jako dřív, až při návratu
  if (Object.values(c.houses).some(h => h.mine && !h.druh)) return;
  const B = (c.bez ||= { dni: 0, co: {}, N: [] }),
    tu = S.cities[S.city],
    mesto = S.city,
    puv = tu?.sklad,
    N: string[] = [],
    get = (i: string, n = 1) => {
      pribude(S.store, i, n, 10);
      B.co[i] = (B.co[i] || 0) + zKrabic(i, n);
    };
  B.dni++;
  // pravidla domova čtou město a sklad, ve kterém hráč zrovna je: na chvilku je to tohle
  let venku = S.store;
  if (tu) tu.sklad = venku;
  S.store = skladV(c.id)!;
  S.city = c.id;
  pesJinde = uSebe;
  try {
    const H = Object.create(G, {
        c: { value: c },
        spraviSam: { value: (n: number) => spravStroje(c, S.store, n) },
        windows: { value: () => oken(c) }
      }) as Hra,
      bezel = H.power() > 1;
    // generátor pálí, i když se nikdo nedívá; do batohu na cestách ale nesahá
    if (!dolej(c, [S.store]) && bezel) B.N.push('Generátor stojí. Došel benzín');
    const b = zTruhliku(c, H.power());
    if (b) get('brambory', b);
    vynosDomu(H, c, get, [], dayN(), true);
    vynosUmeni(c, get, dayN());
    propustZaj(c, B.N);
    if (c.crew.length) denDoma(H, N, get, true);
  } finally {
    pesJinde = false;
    // na cestě domů už je hráčovo město tohle a sklad je jeho
    if (tu === c) venku = S.store;
    else c.sklad = S.store;
    S.city = mesto;
    S.store = venku;
    if (tu) puv ? (tu.sklad = puv) : delete tu.sklad;
  }
  B.N.push(...N.filter(x => /odeš|odejít|zmiz|domlá|umř|vyučen/.test(x)));
}
/** Den domova: lidé, kteří tu bydlí. `get` přidá věc do skladu a ohlásí ji; na cestách se jen tiše uloží doma. */
export function denDomova(G: Hra, N: string[], get?: (i: string, n?: number) => void) {
  const c = S.cities[domov()];
  if (!c) return;
  const tady = c.id === S.city && !!get,
    L: string[] = [];
  // napřed práce a sklizeň, teprve potom se jí: stejně jako když je hráč doma
  if (!tady) denBezTebe(G, c, !!get && c.id !== S.city && maDomov(cityS()));
  const D = denLidi(G, c, tady ? N : L, tady ? get! : (i, n) => pribude(skladV(c.id)!, i, n), tady);
  if (tady) {
    if (D.prislo || D.odeslo) G.lit();
    return;
  }
  // z dálky se hráč dozví jen to, co stojí za řeč
  if (D.prislo) N.push(`Doma přibylo lidí: ${D.prislo}`);
  if (D.odeslo) N.push(`Doma ubylo lidí: ${D.odeslo}, ${D.proc}`);
  for (const k of D.hrozi || []) N.push(k === 'jidlo' ? 'Doma dochází jídlo' : 'Doma dochází uhlí');
}
/** Kolik bude stát další oprava: napřed vlastní vchod, potom ten, který hráč zabral. */
export function cenaDalsi(G: Hra, co: Oprava): [string, number][] {
  const c = S.cities[domov()];
  if (!c) return [];
  const B = c === G.c ? G.city.blds[c.base.b] : undefined;
  return cenaOpravy(c, co, B ? (B.top?.[c.base.sec] ?? B.floors) : 5, B ? jeDum(B) : false);
}
export { DOVCS, um, has, mk, add };

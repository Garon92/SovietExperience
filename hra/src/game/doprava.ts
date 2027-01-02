// Doprava: čím, jak dlouho a za co se dostaneš jinam. Cesta, palivo, zima, nebezpečí, opravy aut a tratí.
import { naVlaku, nejdeProdat, vlakJa } from './souprava';
import { nejV, VAG } from '../data/vagony';
import { dnyVeVlaku } from './paluba';
import { hojeni, zdravy } from './parta';
import { jeVlak, odVlaku } from '../data/mista';
import { vykupVagonu } from '../data/vagony';
import {
  hladK,
  pan,
  S,
  take,
  mod,
  vBotach,
  um,
  it,
  dayN,
  stat,
  cityS,
  kg,
  tihne,
  zRuky,
  clamp,
  obdobi,
  maxHp,
  val,
  maJm,
  prizen,
  hacek,
  tuzsi,
  mrazV,
  sviti,
  add,
  mk,
  jeZam,
  radsiNe,
  kusy,
  spend,
  volne,
  svoje,
  type St,
  vahaKs,
  maxKg,
  skafV,
  zizenCesty,
  kapsa,
  kdyS
} from '../core/state';
import { palivoV, cestaV, mrazMotoru, nemocV, trhZavren } from './vliv';
import { mrazM } from '../data/podnebi';
import { KRAJ } from '../data/kraje';
import { dejUc, ztrataUc } from './ucinky';
import { R, rng, hash } from '../core/rng';
import { NEJKRATSI, slozPrubeh, type Prubeh } from '../core/prubeh';
import { MESTO, CITIES, dLon } from '../data/cities';
import { misto, jeMale, kMestu, DRUH, Male } from '../data/mista';
import { domov } from './svet';
import { AUT, AUTA, AutoD, NEJEDE, NEKAZI_SE, VYL, VylD, naSkluz, poKoleji } from '../data/auta';
import { poruchU, rychlU, stupen, usporaU } from '../data/tuning';
import { nocNaCeste } from './nebe';
import { slibeni } from './ukoly';
import { jePancir, kolejeV, mistV, nocVlaku, palivoVl, rychlV, strojuNavic, teploV, teploVoze } from './sila-vlaku';
import { cenaUprav, jeStroj, projede } from './tuning';
import { uklidZatar } from './zastavky';
import {
  Auto,
  autaTu,
  kapacita,
  lehkeLetadlo,
  naplneno,
  cenaKoupe,
  poRuce,
  naCenu,
  naSklade,
  vejde,
  svaz,
  prirazka,
  maloPenez,
  plat,
  pripis,
  autoJm,
  skladMesta,
  prelozeno,
  volnoNa,
  vCisterne,
  tece,
  zabira,
  vlastni,
  nadNechane,
  zeZasilky,
  tuSverene,
  bezSverenych
} from './obchod';
import { bezCizich, preloz, sverene, vlastnich, zapisZasilky } from './dvory';
import { IX, M as MZ } from './svaz';
import { nejedeSe } from './vanice';
import { ZBI, objem } from '../data/zbozi';
import { cvic, opakovani, pokus, uc as zvys } from './vyvoj';
import { sniSe, strav, variVlak } from './naklad';
import {
  naTrati,
  poKolejich,
  rozbiteNa,
  opraveno,
  cenaUseku,
  naTrat,
  zaplatUseky,
  cimZaplatit,
  naPraci,
  PoKoleji,
  zMist,
  sectiRozpis,
  Pomoc,
  SPOJ,
  jeSpoj,
  stojici,
  odjezdZa,
  JIZDA,
  jizdne,
  jezdiVlaky,
  veVoze,
  depo,
  depoD,
  klicTrati,
  usek,
  podilU,
  naCesteZ,
  zKterych
} from './koleje';
import { zapis } from './denik';
import type { Hra } from './base';
import { cestujici, jeZast, naUseku, opravenaZ, stavi, zatarZ } from './zastavky';
import { EXPRES, expresem, jeExpres } from './expres';
import { zastM } from '../data/zastavky';
import type { ZatarS } from '../core/state';
import { odpracuj, stranou } from './prace';

// ——— vzdálenosti ———
const RAD = Math.PI / 180;
/** Kolik toho řidič spálí proti ostatním: dovednost, výbava, lehká noha. */
export const naftaV = () => Math.max(0.25, 1 + mod('nafta') / 100) * (um('rizNafta') ? 0.5 : 1);
/** Po silnici mezi dvěma místy, i malými. */
export function kmM(a: string, b: string): number {
  const A = misto(a),
    B = misto(b);
  if (!A || !B || a === b) return 0;
  const q = Math.sin(((B.lat - A.lat) * RAD) / 2) ** 2 + Math.cos(A.lat * RAD) * Math.cos(B.lat * RAD) * Math.sin(((B.lon - A.lon) * RAD) / 2) ** 2;
  return Math.max(4, Math.round(2 * 6371 * Math.asin(Math.min(1, Math.sqrt(q))) * 1.25));
}
/** Kde má An-2 na čem dosednout: letiště, louka u vesnice, pole, step nebo rovný kus silnice. */
const ROVINA = new Set(['letiste', 'vesnice', 'kolchoz', 'jurty', 'bavlna', 'solivar', 'raketa', 'benzinka', 'konvoj', 'vraky']);
/** Sedne tam letadlo? Mezi stromy, skály a domy jen s uměním Mimo cesty. */
export const sedneTam = (id: string) => !jeMale(id) || um('rizTeren') || ROVINA.has(DRUH[(misto(id) as Male)?.typ]?.id);
/** Kdo umí jezdit mimo cesty, má to po souši blíž. Totéž číslo platí pro odhad, jízdu i cíle. */
export const mimoCesty = (km: number) => (um('rizTeren') ? Math.round(km * 0.8) : km);
/** Středem Kaspiku: kudy po silnici ani pěšky nevede nic. Zeměpisná délka a šířka od severního břehu na jih. */
const KASPIK: [number, number][] = [
    [49.9, 46.75],
    [50.6, 44.6],
    [50.75, 42.2],
    [51.4, 40.3],
    [51.7, 36.4]
  ],
  /** kde jezdí přívoz: přes Kaspik, na Sachalin, na Kurily a na Novou zemi */ PRIVOZY: [string, string][] = [
    ['baku', 'krasnovodsk'],
    ['sovetskaja-gavan', 'juzno-sachalinsk'],
    ['nikolajevsk-na-amuru', 'ocha'],
    ['juzno-sachalinsk', 'juzno-kurilsk'],
    ['archangelsk', 'belusja-guba'],
    ['amderma', 'belusja-guba']
  ],
  /** kudy se Kaspik objede po severním břehu */ BREH = ['astrachan', 'gurjev'],
  /** města, ke kterým z pevniny po silnici nic nevede */ OSTROV: Record<string, string> = {
    'juzno-sachalinsk': 'sachalin',
    'alexandrovsk-sachalinskij': 'sachalin',
    ocha: 'sachalin',
    'juzno-kurilsk': 'kurily',
    'belusja-guba': 'novazeme'
  },
  /** přívoz za den ujede tolik kilometrů a na rampě se chvíli čeká */ PAROM = 420,
  RAMPA = 0.08;
/** Jak se té plavbě říká v rozpisu cesty. */
const kamPluje = ({ a, b }: { a: string; b: string }) =>
  ({ sachalin: 'na Sachalin', kurily: 'na Kurily', novazeme: 'na Novou zemi' })[OSTROV[b]] || (OSTROV[a] ? 'na pevninu' : 'Baku – Krasnovodsk');
/** Jezdí mezi těmi dvěma přístavy přívoz? */
const privozMezi = (a: string, b: string) => PRIVOZY.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
const krizi = (a: string, b: string) => {
  const A = misto(a)!,
    B = misto(b)!,
    s = (p: [number, number], q: [number, number], r: [number, number]) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])),
    P: [number, number] = [A.lon, A.lat],
    Q: [number, number] = [A.lon + dLon(A.lon, B.lon), B.lat];
  return KASPIK.some((x, i) => i > 0 && s(P, Q, KASPIK[i - 1]) !== s(P, Q, x) && s(KASPIK[i - 1], x, P) !== s(KASPIK[i - 1], x, Q));
};
/** Dostane se tam po zemi? Místa kolem města patří ke stejnému břehu jako ono. */
const suchou = (a: string, b: string) => a === b || (OSTROV[kMestu(a)] === OSTROV[kMestu(b)] && !krizi(a, b));
/** Kus cesty mezi dvěma místy: kolik kilometrů a jestli na palubě. */
type Kus = { a: string; b: string; km: number; voda: boolean };
type PoSousi = { km: number; voda: number; L?: string[]; /** z čeho se cesta skládá, po pořadí */ U?: Kus[] };
/** Nejkratší spojení každého přístavu s každým: po zemi, kde to jde, a jinak přívozem. Přístavy se nehýbou, stačí to jednou. */
let spojPr: { Q: string[]; D: number[][]; K: Kus[][][] } | null = null;
function pristavy() {
  if (spojPr) return spojPr;
  const Q = [...new Set([...PRIVOZY.flat(), ...BREH])],
    K: Kus[][][] = Q.map(a =>
      Q.map(b =>
        a === b
          ? []
          : suchou(a, b)
            ? [{ a, b, km: kmM(a, b), voda: false }]
            : // po vodě je to rovnou
              privozMezi(a, b)
              ? [{ a, b, km: Math.round(kmM(a, b) / 1.12), voda: true }]
              : []
      )
    ),
    D = K.map((R, i) => R.map((L, j) => (i === j ? 0 : L.length ? L[0].km : Infinity)));
  Q.forEach((_, k) =>
    Q.forEach((_, i) =>
      Q.forEach((_, j) => {
        if (D[i][k] + D[k][j] < D[i][j]) ((D[i][j] = D[i][k] + D[k][j]), (K[i][j] = [...K[i][k], ...K[k][j]]));
      })
    )
  );
  return (spojPr = { Q, D, K });
}
/** Cesta po souši: přes Kaspik se jede přívozem, nebo kolem severního břehu, podle toho, co je blíž, na ostrovy jen přívozem.
 *  km = po zemi, voda = na palubě, L = přes která místa. */
export function poSouse(a: string, b: string): PoSousi {
  if (!misto(a) || !misto(b) || suchou(a, b)) return { km: kmM(a, b), voda: 0 };
  const { Q, D, K } = pristavy(),
    od = Q.map(p => (suchou(a, p) ? kmM(a, p) : Infinity)),
    ke = Q.map(p => (suchou(p, b) ? kmM(p, b) : Infinity));
  let min = Infinity,
    I = 0,
    J = 0;
  Q.forEach((_, i) =>
    Q.forEach((_, j) => {
      const d = od[i] + D[i][j] + ke[j];
      if (d < min) [min, I, J] = [d, i, j];
    })
  );
  const U = [{ a, b: Q[I], km: od[I], voda: false }, ...K[I][J], { a: Q[J], b, km: ke[J], voda: false }].filter(q => q.a !== q.b),
    soucet = (v: boolean) => U.reduce((n, q) => n + (q.voda === v ? q.km : 0), 0);
  return { km: soucet(false), voda: soucet(true), L: [a, ...U.map(q => q.b)], U };
}
/** Kolik to je po cestě, kterou ukáže mapa: po zemi, a když to jinak nejde, tak i přívozem. Všude, kde se říká „odsud“, platí tohle. */
export function kmCesty(a: string, b: string): number {
  const s = poSouse(a, b);
  return mimoCesty(s.km) + s.voda;
}
// ——— po čem se zrovna jede ———
/** Co je na cestě kolem hráče. */
export type Povrch = 'zem' | 'more' | 'reka' | 'jezero';
/** Přístavy ve vnitrozemí a ústí, kterým se od nich vyplouvá na moře. Bez ústí se z řeky nikam jinam nedostane. */
const RICNI: Record<string, string> = Object.fromEntries(
  Object.entries({
    'kalinin jaroslavl rybinsk gorkij ceboksary kazan toljatti kujbysev saratov volgograd': 'astrachan',
    'cernobyl pinsk': 'cherson',
    kotlas: 'archangelsk',
    tobolsk: 'salechard',
    kolpasevo: 'salechard',
    'jenisejsk igarka dudinka': 'dikson',
    'ust-kut kirensk lensk jakutsk': 'tiksi',
    'blagovescensk chabarovsk': 'nikolajevsk-na-amuru',
    'termez cardzou': ''
  }).flatMap(([L, u]) => L.split(' ').map(x => [x, u]))
);
/** Ústí, kam se dá doplout po proudu: z vnitrozemí k nim vede jen řeka. Neva a kanály patří k Volze. */
const USTI = new Set([...Object.values(RICNI).filter(Boolean), 'leningrad', 'rostov-na-donu']);
const JEZERNI = new Set(['aralsk', 'mujnak']);
/** Jeden úsek plavby: kolik kilometrů je na čem. */
function plavba(a: string, b: string): [Povrch, number][] {
  const km = kmM(a, b),
    A = RICNI[a],
    B = RICNI[b];
  if (JEZERNI.has(a) && JEZERNI.has(b)) return [['jezero', km]];
  if (A === undefined && B === undefined) return [['more', km]];
  if ((A !== undefined || USTI.has(a)) && (B !== undefined || USTI.has(b))) return [['reka', km]];
  // z vnitrozemí na moře: po řece k ústí a od něj po slané vodě
  const u = (A ?? B)!,
    [r, m] = [kmM(A !== undefined ? a : b, u), kmM(u, A !== undefined ? b : a)],
    L: [Povrch, number][] = [
      ['reka', (km * r) / (r + m || 1)],
      ['more', (km * m) / (r + m || 1)]
    ];
  return A !== undefined ? L : L.reverse();
}
/** Z čeho se cesta skládá: od kterého podílu (0 až 1) je kolem hráče co. Podle toho je výhled, příhody i to, jestli ho má kdo zastavit. */
export function usekyCesty(c: Pick<Cesta, 'kam' | 'km' | 'voda' | 'pres' | 'auto'>, od: string): [number, Povrch][] {
  const kudy = c.auto ? AUT[c.auto.t].kudy : 'pesky';
  if (kudy === 'voda') {
    const P = c.pres && c.pres.length > 1 ? c.pres : [od, c.kam],
      L = P.slice(1).flatMap((x, i) => plavba(P[i], x)),
      vse = L.reduce((a, q) => a + q[1], 0) || 1;
    let s = 0;
    const o: [number, Povrch][] = [];
    for (const [co, km] of L) {
      // co je kratší než půl procenta cesty, to za okénkem nikdo nepozná
      if (km / vse < 0.005) continue;
      if (o.at(-1)?.[1] !== co) o.push([s / vse, co]);
      s += km;
    }
    return o;
  }
  if (!c.voda || kudy === 'vzduch' || kudy === 'koleje') return [[0, 'zem']];
  const s = poSouse(od, c.kam),
    // zkratky mimo cesty zkrátí jen to, co je po souši
    zkrat = (c.km - c.voda) / Math.max(1, s.km),
    o: [number, Povrch][] = [];
  let ujeto = 0;
  for (const q of s.U || []) {
    const d = (q.voda ? q.km : q.km * zkrat) / c.km,
      co: Povrch = q.voda ? 'more' : 'zem';
    if (d >= 0.005 && o.at(-1)?.[1] !== co) o.push([o.length ? ujeto : 0, co]);
    ujeto += d;
  }
  return o.length ? o : [[0, 'zem']];
}
/** Co je kolem ve chvíli, kdy je za hráčem podíl `k` cesty. */
export const povrchV = (U: [number, Povrch][], k: number): Povrch => U.reduce((a, q) => (q[0] <= k ? q[1] : a), U[0]?.[1] || ('zem' as Povrch));
/** Kde na mapě je ten, kdo má za sebou podíl `k` cesty: zeměpisná délka a šířka. */
export function poloha(c: Pick<Cesta, 'kam' | 'pres'>, od: string, k: number): [number, number] {
  const P = (c.pres && c.pres.length > 1 ? c.pres : [od, c.kam]).map(x => misto(x)!).filter(Boolean),
    D = P.slice(1).map((q, i) => Math.hypot(dLon(P[i].lon, q.lon) * Math.cos((q.lat * Math.PI) / 180), q.lat - P[i].lat));
  let zb = clamp(k, 0, 1) * D.reduce((a, x) => a + x, 0);
  for (let i = 0; i < D.length; i++) {
    if (zb <= D[i] || i === D.length - 1) {
      const t = clamp(zb / (D[i] || 1), 0, 1);
      return [P[i].lon + dLon(P[i].lon, P[i + 1].lon) * t, P[i].lat + (P[i + 1].lat - P[i].lat) * t];
    }
    zb -= D[i];
  }
  return [P[0].lon, P[0].lat];
}
/** Vzduchem je to rovnou, bez zatáček. */
export const vzduchem = (km: number) => Math.round(km / 1.25);
/** Po cestě se počasí mění: vezme se horší konec. */
const krajM = (id: string) => KRAJ[misto(id)?.kraj || 'stred'] || KRAJ.stred;

// ——— koleje ———
export {
  naTrati,
  useky,
  usek,
  trate,
  klicTrati,
  naPraci,
  rozbiteNa,
  opraveno,
  poKolejich,
  cenaUseku,
  opravUsek,
  vlakyTed,
  jizdniRad,
  SPOJ,
  veVoze,
  jeSpoj
} from './koleje';
/** Vezme věci odkudkoliv z místa: sklad, batoh, auta. */
export const zPoRuky = (i: string, n: number) => zMist(i, n);

// ——— voda: přístavy a kudy spolu souvisí ———
const VODA: Record<string, string> = {
  leningrad: 'BV',
  kronstadt: 'B',
  vyborg: 'B',
  kaliningrad: 'B',
  klajpeda: 'B',
  riga: 'B',
  liepaja: 'B',
  ventspils: 'B',
  tallinn: 'B',
  paldiski: 'B',
  parnu: 'B',
  kem: 'S',
  kandalaksa: 'S',
  murmansk: 'S',
  severomorsk: 'S',
  archangelsk: 'S',
  severodvinsk: 'S',
  kotlas: 'S',
  'narjan-mar': 'S',
  amderma: 'S',
  'belusja-guba': 'S',
  dikson: 'SJ',
  tiksi: 'SL',
  cerskij: 'S',
  pevek: 'ST',
  providenija: 'ST',
  kalinin: 'V',
  jaroslavl: 'V',
  rybinsk: 'V',
  gorkij: 'V',
  ceboksary: 'V',
  kazan: 'V',
  toljatti: 'V',
  kujbysev: 'V',
  saratov: 'V',
  volgograd: 'V',
  astrachan: 'V',
  machackala: 'V',
  baku: 'V',
  lenkoran: 'V',
  gurjev: 'V',
  sevcenko: 'V',
  krasnovodsk: 'V',
  'rostov-na-donu': 'VC',
  taganrog: 'C',
  novorossijsk: 'C',
  soci: 'C',
  mariupol: 'C',
  odesa: 'C',
  izmail: 'C',
  nikolajev: 'C',
  cherson: 'C',
  sevastopol: 'C',
  jalta: 'C',
  kerc: 'C',
  batumi: 'C',
  poti: 'C',
  suchumi: 'C',
  cernobyl: 'C',
  pinsk: 'C',
  tobolsk: 'O',
  salechard: 'OS',
  kolpasevo: 'O',
  jenisejsk: 'J',
  igarka: 'J',
  dudinka: 'J',
  'ust-kut': 'L',
  kirensk: 'L',
  lensk: 'L',
  jakutsk: 'L',
  blagovescensk: 'A',
  chabarovsk: 'A',
  'nikolajevsk-na-amuru': 'AT',
  'sovetskaja-gavan': 'T',
  vladivostok: 'T',
  nachodka: 'T',
  'alexandrovsk-sachalinskij': 'T',
  'juzno-kurilsk': 'T',
  ochotsk: 'T',
  magadan: 'T',
  'petropavlovsk-kamcatskij': 'T',
  'ust-kamcatsk': 'T',
  palana: 'T',
  tiliciki: 'T',
  anadyr: 'T',
  egvekinot: 'T',
  aralsk: 'R',
  mujnak: 'R',
  termez: 'D',
  cardzou: 'D'
};
export const pristav = (id: string) => VODA[id] || '';
/** Co v tomhle období zamrzne. */
const led = (t = S.t) => ['SOJLAVR', 'SL', '', ''][obdobi(t)];
/** Vyplouvají odtud teď lodě? Kde ano, tam je i v zimě v ledu proražený kanál. */
export const vyplouva = (id: string, t = S?.t ?? 0) => [...pristav(id)].some(q => !led(t).includes(q));
/** Cesta po vodě: přes nejvýš dvě překladiště. */
export function poVode(a: string, b: string, sLedem = true, t = S.t): { km: number; L: string[] } | null {
  const A = pristav(a),
    B = pristav(b),
    Z = sLedem ? led(t) : '',
    spol = (x: string, y: string) => [...x].some(q => y.includes(q) && !Z.includes(q));
  if (!A || !B) return null;
  if (spol(A, B)) return { km: Math.round(kmM(a, b) * 1.12), L: [a, b] };
  let n: { km: number; L: string[] } | null = null;
  // překládá se jen cestou, ne tam, odkud loď jede nebo kam má namířeno
  const P = Object.keys(VODA).filter(p => VODA[p].length > 1 && p !== a && p !== b);
  for (const p of P) {
    if (!spol(A, VODA[p])) continue;
    if (spol(VODA[p], B)) {
      const km = kmM(a, p) + kmM(p, b);
      if (!n || km < n.km) n = { km, L: [a, p, b] };
    }
    for (const q of P) {
      if (q === p || !spol(VODA[p], VODA[q]) || !spol(VODA[q], B)) continue;
      const km = kmM(a, p) + kmM(p, q) + kmM(q, b);
      if (!n || km < n.km) n = { km, L: [a, p, q, b] };
    }
  }
  return n && { km: Math.round(n.km * 1.12), L: n.L };
}
/** Který den se po téhle vodě zase popluje; 0 = pluje se i dnes. */
export function rozmrzne(a: string, b: string): number {
  for (let d = 0; d < 29; d++) if (poVode(a, b, true, S.t + d * 1440)) return d ? dayN() + d : 0;
  return 0;
}

// ——— jaká je to cesta ———
/** O kolik je v kraji cesta nebezpečnější a horší. */
const KRJ: Record<string, [number, number]> = {
  stred: [1, 1],
  sever: [0.8, 0.95],
  povolzi: [0.9, 1],
  ural: [1, 0.95],
  zsibir: [0.9, 0.85],
  vsibir: [0.75, 0.85],
  jakut: [0.5, 0.8],
  dalny: [1.25, 0.8],
  jih: [1.75, 1.05],
  ukraj: [1.15, 1.05],
  pobalti: [1.1, 1],
  kavkaz: [1.6, 0.75],
  kazach: [0.8, 1],
  asie: [1.25, 0.9],
  moskva: [1.3, 0.95]
};
export interface Cesta {
  kam: string;
  auto: Auto | null;
  cs: string;
  ic: string;
  km: number;
  den: number;
  /** palivo: věc, kolik je třeba, kolik je po ruce; benzín na desetiny kanystru */ pal: [string, number, number] | null;
  jidlo: number;
  mam: number;
  /** porce, které má hráč zamčené: na cestu se neberou */ zamc?: number;
  /** porce na zakázku: patří zákazníkovi */ cizich?: number;
  /** porce, po kterých bývá zle: nepočítají se */ brec?: number;
  /** porce, které si ve vlaku nikdo nevezme bez ptaní */ navic?: number;
  /** kolik lidí cestou jí */ lidi: number;
  mraz: number;
  /** kolik stupňů chybí do tepla */ zima: number;
  /** kolik je cestou ve vagonech; null = jede se bez nich */ vuz?: number | null;
  /** procento, že hráče po cestě někdo zastaví */ neb: number;
  /** procento, že se auto rozbije */ por: number;
  /** procento, že pod autem praskne led */ led: number;
  /** z čeho se skládá rychlost a nebezpečí */ rych: [string, string][];
  zneb: [string, string][];
  /** přes která města */ pres?: string[];
  /** kolik kilometrů z cesty se jede na přívozu */ voda?: number;
  /** výstroj, se kterou se počítá, ať je v batohu, doma, nebo v autě */ vyst: string[];
  /** co by se cestou hodilo, ale do batohu se to už nevejde */ necha: string[];
  ne?: string;
  /** úsek kolejí, který chybí jako první */ chybi?: [string, string];
  /** po kolejích: kolik kilometrů je ještě rozbitých */ roz?: number;
  /** cestující ve vlastním vlaku: kolik jich je a kolik zaplatí */ cest?: { n: number; rub: number; mist: number };
  /** co se cestou opraví: úseky, materiál dohromady, kolik dní to přidá a kdo pomůže */ oprava?: OpravaC;
  /** jízdenka na osobní vlak */ jizdne?: number;
  /** vrak, který jede na laně */ vlek?: Auto;
  /** zastávka, u které leží zátaras nebo závěj: tam se dá dojet a uklidit to */ zed?: string;
  /** kolik rukou stroji chybí: jede se i bez nich, jen pomaleji */ ruce?: number;
  /** úseky, na kterých pracuje četa a vlak si na ni počká: kolik dní */ ceta?: { k: string; dni: number }[];
  /** palivo nestačí: kolik ho je třeba a o kolik dní se cesta protáhne */ sucho?: { n: number; dni: number };
  /** po kolejích: po kolika minutách je vlak na kterém podílu cesty */ prub?: Prubeh;
  /** přepadnout ho může někdo jen v noci */ noc?: 1;
  /** kolik minut se cestou ušetřilo zkratkou */ zk?: number;
  /** kolik minut se napřed čeká na nástupišti, než vlak odjede */ ceka?: number;
}
/** Vlak dojel k zátarasu: pamatuje si, ze které strany, ať ho dalším kliknutím neprojede. */
export function prijelK(a: Auto, pres?: string[]) {
  const kam = pres?.at(-1),
    q = kam ? zatarZ(kam) : undefined;
  delete a.zs;
  if (q && pres!.length > 1) a.zs = { z: q.z + q.od, s: stranaZ(pres!.at(-2)!, q) };
  // osobní vlak hráči nepatří: kde z něj vystoupil, to si pamatuje hra sama
  if (jeSpoj(a)) S.zs = a.zs;
}
const stranaZ = (m: string, q: { k: string; z: string }) => (podilU(m, q.k) < zastM(q.z)!.p! ? 0 : 1);
/** Míří cesta odsud přes zátaras, u kterého vlak stojí? Vrátí objížďku z té strany, odkud přijel, když nějaká je. */
function zaZatar(a: Auto, od: string, L: string[]): { t: PoKoleji | null; z: ZatarS } | null {
  const q = zatarZ(od);
  if (!q || !L[1] || a.zs?.z !== q.z + q.od || stranaZ(L[1], q) === a.zs.s) return null;
  if (projede(a, q)) return null;
  const konec = q.k.split('|')[a.zs.s],
    kus = usek(od, konec),
    t = kus ? poKolejich(konec, L.at(-1)!) : null;
  return { t: t && kus ? { km: Math.round(t.km + kus[2]), roz: t.roz, L: [od, ...t.L] } : null, z: q };
}
/** Závěje a zátarasy, které vlak na téhle cestě uklidí. I ten, u kterého zrovna stojí, když jede přes něj. */
export function uklidiCestou(a: Auto | null | undefined, pres: string[]): ZatarS[] {
  if (!a || !S.zatar?.length || jeSpoj(a)) return [];
  const tady = pres[1] ? zatarZ(pres[0]) : undefined,
    pres0 = tady && a.zs?.z === tady.z + tady.od && stranaZ(pres[1], tady) !== a.zs.s ? [tady] : [];
  return [...pres0, ...naCesteZ(pres, true).filter(z => z !== pres0[0])].filter(z => projede(a, z));
}
/** Co v cíli zaplatí cestující: ti, co ve vlaku jedou už od dřívějška, jinak ti, co teď nastoupí. Karta i jízda se ptají tady. */
export function zaCestujici(c: Cesta): [number, number, number?] | undefined {
  const d = c.auto?.dal,
    q = d?.kam === c.kam && d.cest;
  // třetí číslo rozhoduje, kdo to je: platí od nástupu až do cíle, i když vlak cestou zastaví
  if (!q) return c.cest?.rub ? [c.cest.n, c.cest.rub, hash(c.kam + Math.round(S.t))] : undefined;
  // kdo ve vlaku zůstal, ale jeho vůz už ne, ten vystoupil
  const n = Math.min(q[0], c.cest?.mist ?? 0);
  return n > 0 ? [n, Math.round((q[1] * n) / q[0]), q[2]] : undefined;
}
export interface OpravaC {
  U: [string, string][];
  co: [string, number][];
  dni: number;
  /** kolik dní zabere který z úseků `U` */ dniU: number[];
  pom: Pomoc[];
  /** stačí materiál na všechno, co je na cestě rozbité */ vse: boolean;
  /** kolik dní na tom ušetří jeřáb ve vlaku */ jerab?: number;
}
/** Kolik z rychlosti zbude stroji ve sněhu a v bahně tomuhle hráči: pluh a dovednost se nesčítají. */
export function veSnehu(t: string, up: string[] = []): { snih: number; bahno: number } {
  const A = AUT[t],
    pluh = up.includes('pluh');
  if (A.kudy === 'koleje') return { snih: pluh ? 1 : A.snih, bahno: 1 };
  const nic = pluh || um('rizSnih');
  return { snih: nic ? Math.max(1, A.snih) : A.snih, bahno: nic ? 1 : Math.max(0.35, A.bahno) };
}
/** Jak rychle si kdo spravuje trať: ručně, motorem, nebo s celým vlakem kolejnic. */
const OPRAVUJE: Record<string, number> = { motorova: 0.7, parni: 0.6, vlak: 0.5, obrneny: 0.35, kolos: 0.35 };
/** Kolik z rychlosti zbude, když stroji chybí jeden, dva, tři lidi. Vyjet se dá vždycky, i sám. */
export const RUCE = [1, 0.85, 0.7, 0.6];
/** O kolik dní smí být objížďka kolem zátarasu delší, než se řekne, ať ho hráč jede uklidit. */
const OBJEZD = 2;
/** Strojvůdce zvládne i největší stroj bez pomocníků. */
export const samVlak = () => um('rizVlak');
/** Kolik lidí stroji chybí. Počítá se hráč a parta, která stojí na nohou; strojvůdce to zvládne sám. */
export const chybiRuce = (t: string, vag?: string[]) =>
  samVlak() ? 0 : clamp((AUT[t].lidi || 1) - 1 - S.parta.filter(zdravy).length - nejV(vag, 'ruce'), 0, 3);
/** Kolik z rychlosti zbude stroji, který sotva drží pohromadě. */
const SOTVA = 0.3;
/** Kolik kilometrů ujede vlak nebo drezína za den po opravené trati: výbava, další stroje, posádka i stav. Ve všech oknech je to stejné číslo. */
export const denKm = (a: Auto): number =>
  Math.round(AUT[a.t].km * rychlU(a.up) * rychlV(a) * RUCE[chybiRuce(a.t, a.vag)] * (a.st < NEJEDE ? SOTVA : 1));
/** Proč je to míň, než co ten stroj umí; prázdné = jede naplno. */
export const procPomalu = (a: Auto): string =>
  a.st < NEJEDE ? 'Stroj je skoro na odpis, tak se vleče.' : chybiRuce(a.t, a.vag) ? 'Je vás na něj málo, tak jede pomaleji.' : '';
/** Rozbitá trať úsek po úseku: spravené naplno, kde dělá četa, tam se na ni počká, když je to rychlejší, jinak krokem. */
function poRozbite(L: string[], km: number, v: number, rozb: number, o?: OpravaC) {
  /** kolik dní trvá který úsek i s prací a čekáním na něm */ const useky: number[] = [];
  const U = L.slice(1).map((m, i): [string, string, number] => [L[i], m, usek(L[i], m)[2]]),
    f = km / (U.reduce((a, q) => a + q[2], 0) || 1),
    spr = new Map((o?.U || []).map((q, i) => [klicTrati(...q), o!.dniU[i]])),
    ceta: { k: string; dni: number }[] = [];
  let dni = 0,
    zbyde = 0;
  const jede = (d: number) => ((dni += d), useky.push(d));
  for (const [a, b, d] of U) {
    const k = klicTrati(a, b),
      jizda = (d * f) / v;
    if (opraveno(a, b) || spr.has(k)) {
      jede(jizda + (spr.get(k) || 0));
      spr.delete(k);
      continue;
    }
    const p = naPraci(a, b),
      krokem = rozb ? jizda / rozb : Infinity,
      // četa je hotová o půlnoci
      ceka = p ? Math.max(0, p.do - 1 - S.t / 1440 - dni) : Infinity;
    if (ceka + jizda < krokem) {
      jede(ceka + jizda);
      ceta.push({ k, dni: ceka });
    } else {
      jede(krokem);
      zbyde += d * f;
    }
  }
  return { dni, zbyde, ceta, useky };
}
/** Kolik rozbitých úseků po cestě jde spravit z toho, co je po ruce. */
function opravaCestou(roz: [string, string][], rychle: number): OpravaC | undefined {
  const z: Record<string, number> = {},
    o: OpravaC = { U: [], co: [], dni: 0, dniU: [], pom: [], vse: true };
  for (const [a, b] of roz) {
    // kde už pracuje četa, tam se jen projede: opravu má zaplacenou a dodělá ji sama
    if (naPraci(a, b)) continue;
    const c = cenaUseku(a, b);
    if (c.co.some(([i, n]) => (z[i] ??= naTrat(i)) < n)) {
      o.vse = false;
      break;
    }
    for (const [i, n] of c.co) {
      z[i] -= n;
      const q = o.co.find(x => x[0] === i);
      if (q) q[1] += n;
      else o.co.push([i, n]);
    }
    o.U.push([a, b]);
    o.dniU.push(c.sam * rychle);
    o.dni += c.sam * rychle;
    for (const p of c.pom) if (!o.pom.some(x => x.cs === p.cs)) o.pom.push(p);
  }
  return o.U.length ? o : undefined;
}
/** Kilometry mezi dvěma místy na cestě: po kolejích, a kde je hra nezná, vzdušnou čarou. */
const kmU = (a: string, b: string) => usek(a, b)?.[2] || kmM(a, b);
/** První osobní vlak na cestě: jakou část ujede, i když se vystoupí v půli, a za kolik minut podle tabule odjíždí. */
function prvniSpoj(L: string[]): { podil: number; za: number; stoji: boolean } | null {
  if (L.length < 2) return null;
  const k = klicTrati(L[0], L[1]),
    // kam ten vlak míří: ke konci úseku, ke kterému se první kus cesty blíží. Zastávka může ležet hned za městem
    z = k.split('|')[podilU(L[1], k) > podilU(L[0], k) ? 1 : 0],
    za = odjezdZa(k, z);
  return za === null ? null : { podil: podilyCesty(L)[1], za, stoji: stojici() === z };
}
/** Na kterém podílu kilometrů cesty leží která z jejích zastavení: první 0, poslední 1. */
export function podilyCesty(L: string[]): number[] {
  const D = L.slice(1).map((m, i) => kmU(L[i], m)),
    vse = D.reduce((a, b) => a + b, 0) || 1;
  let s = 0;
  return [0, ...D.map(d => (s += d) / vse)];
}
/** Zastávky na cestě od první: podíl kilometrů, kde leží, a kolik kilometrů jejich úseku se jede. */
export function zastNaCeste(L: string[]) {
  const o: { z: ReturnType<typeof naUseku>[number]; km: number; k: number }[] = [],
    K = podilyCesty(L);
  for (let i = 1; i < L.length; i++) {
    const [a, b] = klicTrati(L[i - 1], L[i]).split('|'),
      km = kmU(L[i - 1], L[i]),
      u = podilU(L[i - 1], a + '|' + b),
      v = podilU(L[i], a + '|' + b);
    for (const z of naUseku(a, b))
      if (z.p >= Math.min(u, v) && z.p <= Math.max(u, v))
        o.push({ z, km, k: K[i - 1] + ((K[i] - K[i - 1]) * Math.abs(z.p - u)) / Math.max(1e-9, Math.abs(v - u)) });
  }
  return o.sort((x, y) => x.k - y.k);
}
/** Kolik krokem přes zbořený most, ve dnech. */
const MOST = 0.06;
/** Kolikrát víc spálí motor v jakutské zimě: stačí, že tam cesta začíná nebo končí. Kotle na uhlí a zvířat se to netýká. */
export const mrazPal = (a: Auto, ...mesta: string[]): number =>
  mrazMotoru() &&
  ['ropa', 'kanystr'].includes(AUT[a.t].pali?.[0] || '') &&
  mesta.some(m => krajM(m)?.id === 'jakut') &&
  obdobi() === 0 &&
  S.rod !== 'jakut'
    ? 1.5
    : 1;
/** Kolik paliva spálí na kilometr odtud, kde stojí: i s vrakem na laně a s mrazem. Stejně to počítá náklad, plán cesty i to, co zbude v cíli. */
export const naKm = (a: Auto, od = a.kde, kam = od): number => spalNaKm(a) * zaVlek(a, od) * mrazPal(a, od, kam);
/** Kolik kilometrů z cesty zbude hráči, který má Severku. */
export const severkou = (km: number) => (maJm('sever') ? Math.round(km * 0.75) : km);
/** Kolik kilometrů ujede za den odtud, kde stojí, když ho nic zvláštního nezdrží. */
export const kmZaDen = (a: Auto) => AUT[a.t].km * (naSkluz(a.t) && stavCest(a.kde, a.kde) === 'led' ? 1.3 : 1) * cestaV();
/** Kolik paliva spálí na cestě po `L`, na jednotku přesně, a jakou její část krmí opravené vodárny. */
export function palivoNa(a: Auto, od: string, kam: string, km: number, L?: string[] | null): { i: string; n: number; voda: number } | null {
  const d = AUT[a.t],
    i = d.pali?.[0];
  if (!i) return null;
  const voda =
      d.kudy === 'koleje' && L && km
        ? Math.min(1, zastNaCeste(L).reduce((s, q) => s + (q.z.typ === 'z_voda' && opravenaZ(q.z.id) ? q.km : 0), 0) / km)
        : 0,
    n = km * naKm(a, od, kam) * (1 - voda * 0.5);
  // co z kanystru nedohoří, zůstane v nádrži na příště
  return { i, n: i === 'kanystr' ? Math.max(0.1, Math.ceil(n * 10) / 10) : Math.max(1, Math.ceil(n)), voda };
}
const ks = (n: number) => (n > 0 ? '+' : '−') + Math.abs(Math.round(n * 100)) + ' %';
/** Sníh, bláto nebo suchá cesta: průměr obou konců. */
export function stavCest(a: string, b: string, o = obdobi()): 'snih' | 'bahno' | 'sucho' | 'led' {
  const K = [krajM(a), krajM(b)],
    t = (mrazM(a)[o] + mrazM(b)[o]) / 2;
  // v zimě se jezdí po zamrzlých řekách: Volha, Ob, Lena
  if (t < -2) return K.some(k => ['povolzi', 'zsibir', 'jakut'].includes(k.id)) && o === 0 ? 'led' : 'snih';
  if (o === 1 && t < 13) return 'bahno';
  if (o === 3 && t < 6) return 'bahno';
  return 'sucho';
}
export const STAVC: Record<string, [string, string, string]> = {
  snih: ['Sníh', 'snow', 'Auta jedou pomaleji, sáně a lyže rychleji.'],
  bahno: ['Bahno', 'vlna', 'Jaro a podzim rozmočí cesty.'],
  sucho: ['Sucho', 'sun', 'Nejlepší cesty v roce.'],
  led: ['Zamrzlá řeka', 'led', 'Po ledě se jezdí jako po dálnici.']
};
/** opravit = cestou spravovat rozbité úseky, když je z čeho; vozidlo to musí umět. */
/** bezTebe = jede jen řidič: co má hráč v batohu a kdo jde s ním, na té cestě není. */
export const planCesty = (G: Hra, kam: string, auto: Auto | null, od = S.city, opravit = true, bezTebe = false): Cesta =>
  vBotach(() => planObuty(G, kam, auto, od, opravit, bezTebe));
function planObuty(G: Hra, kam: string, auto: Auto | null, od: string, opravit: boolean, bezTebe: boolean): Cesta {
  // co se přibalí až při odjezdu, to se pěšky nese stejně jako to, co už v batohu je: plán se počítá s hotovým batohem
  const plan = (bez: string[]) => {
    let c = planS(G, kam, auto, od, opravit, bezTebe, [], bez);
    for (let k = 0, V: string[] = []; !auto && k < 3 && c.vyst.some(i => !V.includes(i) && !volne(S.inv, i)); k++)
      c = planS(G, kam, auto, od, opravit, bezTebe, (V = c.vyst), bez);
    return c;
  };
  const c = plan([]),
    L = c.vyst.filter(i => !volne(S.inv, i));
  // bere se všechno, co pomůže: nic se neprohodí, dokud se to vejde a nezdrží to
  if (auto || !L.length || (!c.necha.length && tihne(false, tihaVyst(L)) === tihne(false))) return c;
  // batoh všechno neunese: nesmí rozhodnout pořadí, ale s čím hráč dojde nejlíp. Co má v batohu sám, to mu zůstane
  const resi = [...c.vyst, ...c.necha],
    zima = OHREV.some(([i]) => resi.includes(i)),
    K = PRIBALI.filter(i => poRuce(i) && !volne(S.inv, i) && (resi.includes(i) || (zima && OHREV.some(q => q[0] === i)))),
    // sirky a kompas se vejdou vždycky, rozhoduje se mezi tím, co něco váží
    T = K.filter(i => vahaKs(i) > DROBNOST),
    D = K.filter(i => !T.includes(i));
  let o = c,
    u = utrapy(c);
  for (let m = 0; m < 1 << T.length; m++) {
    const V = T.filter((_, j) => m & (1 << j));
    if (!unese(V)) continue;
    for (const i of D) if (unese([...V, i])) V.push(i);
    const q = planS(
        G,
        kam,
        auto,
        od,
        opravit,
        bezTebe,
        V,
        K.filter(i => !V.includes(i))
      ),
      x = utrapy(q);
    // co z výběru není k ničemu, to se nenese: taková volba je mezi ostatními taky, a bez té tíhy navíc
    if (x < u - 1e-6 && T.every(i => V.includes(i) === q.vyst.includes(i))) [o, u] = [q, x];
  }
  // co zůstalo doma jen proto, že by to zdrželo, to se do batohu vejde: o tom se nemluví
  const V = o.vyst.filter(i => !volne(S.inv, i));
  o.necha = o.necha.filter(i => !unese([...V, i]));
  return o;
}
/** Výstroj, která se na cestu pěšky přibaluje sama. */
const PRIBALI = ['spacak', 'varic', 'zapalky', 'lyze', 'kompas', 'udice'];
/** Co váží nejvýš tolik, na tom nezáleží. */
const DROBNOST = 0.35;
const tihaVyst = (V: string[]) => V.reduce((a, i) => a + vahaKs(i), 0);
/** Unese to hráč navíc k tomu, co už má v batohu? Stejný strop, jako když si to tam dá sám. */
const unese = (V: string[]) => kg() + tihaVyst(V) <= maxKg() * 1.25 + 1e-9;
/** Jak zlá ta cesta bude: napřed jestli ji hráč přežije, pak kolik zdraví, dní, mrazu a jídla bude stát. */
const utrapy = (c: Cesta): number => {
  const { hp } = dopad(c);
  return (hp >= S.hp ? 1e4 : 0) + hp + c.den * 3 + c.zima * 0.15 + c.jidlo * 0.3;
};
/** `nese` = co se ještě přibalí do batohu, `bez` = co se přibalit nemá. */
function planS(G: Hra, kam: string, auto: Auto | null, od: string, opravit: boolean, bezTebe: boolean, nese: string[], bez: string[]): Cesta {
  od = odVlaku(od);
  const A = misto(od)!,
    B = misto(kam)!,
    d: AutoD | null = auto ? AUT[auto.t] : null,
    st = stavCest(od, kam),
    rych: [string, string][] = [],
    zneb: [string, string][] = [],
    K = [krajM(od), krajM(kam)],
    o = obdobi(),
    vlek = naLane(auto, od),
    lidi = 1 + S.parta.length;
  let km = kmM(od, kam),
    ne: string | undefined,
    ruce = 0,
    rozb = 0,
    zedZ: string | undefined,
    pres: string[] | undefined,
    chybi: [string, string] | undefined,
    roz = 0,
    oprava: OpravaC | undefined;
  // kdo to v závějích umí, ten autem projede
  const van = !(d?.kudy === 'silnice' && um('rizSnih')) && nejedeSe(od, kam);
  if (van) ne = van;
  const krat = (k: number, cs: string) => {
    if (Math.abs(k - 1) < 0.02) return 1;
    rych.push([cs, ks(k - 1)]);
    return k;
  };
  // výstroj platí, i když leží doma nebo v autě: při odjezdu se přibalí. Bere se jen to, co k něčemu bude
  const vyst: string[] = [],
    necha: string[] = [],
    /** co se přibalí do batohu, musí batoh unést stejně, jako když to tam dá hráč sám */ tiha = (i: string) =>
      volne(S.inv, i) || (auto && volne(auto.nak, i)) || doVozu(auto, i) ? 0 : vahaKs(i),
    beru = (i: string) => {
      if (!poRuce(i)) return false;
      if (vyst.includes(i)) return true;
      const t = tiha(i);
      if (t && bez.includes(i)) return (necha.includes(i) || necha.push(i), false);
      if (t && kg() + vyst.reduce((x, q) => x + tiha(q), 0) + t > maxKg() * 1.25 + 1e-9) return (necha.includes(i) || necha.push(i), false);
      vyst.push(i);
      return true;
    },
    // nejhorší konec, noc a vítr, proti tomu oblečení a auto
    mrazNa = (dlouho: boolean) => {
      const m0 = Math.min(mrazM(od)[o], mrazM(kam)[o]) - (dlouho ? 7 : 3) - (o === 0 && hacek('mraz') ? 8 : 0) - tuzsi();
      return Math.round(m0 < 16 ? 16 - (16 - m0) * mrazV() : m0);
    },
    ohrej = (mraz: number) => {
      // komu mráz neublíží, tomu neublíží ani na cestě, a teplé věci navíc nebere
      if (maJm('srdceledu')) return 1e3;
      let t = d ? d.teplo + teploV(auto) : 0;
      if (!d) for (const [i, k] of OHREV) if (16 - mraz - mod('heat') - t > 0 && beru(i)) t += k;
      return t;
    };
  ohrej(mrazNa(km / 110 > 0.6));
  let v = d ? d.km : 110;
  rych.push([d ? 'běžně' : 'kus pěšky, kus stopem', v + ' km za den']);
  /** kolik z cesty se jede na přívozu a odkud kam plují */ let naVode = 0;
  const plavby: Kus[] = [];
  if (!d || d.kudy === 'silnice') {
    const s = poSouse(od, kam);
    ((km = s.km), (naVode = s.voda), (pres = s.L));
    plavby.push(...(s.U || []).filter(q => q.voda));
    if (um('rizTeren')) {
      km = mimoCesty(km);
      rych.push(['Mimo cesty', '−20 % km']);
    }
    if (!d) {
      // na přívozu se nejde: co slouží jen nohám, zůstane, kde je
      const ly = km > 0 && (st === 'snih' || st === 'led') && beru('lyze');
      v *= ly ? krat(1.45, 'lyže') : st === 'snih' ? krat(um('rizSnih') ? 1 : 0.8, 'sníh') : st === 'bahno' ? krat(0.85, 'bahno') : 1;
      if (km > 0 && beru('kompas')) v *= krat(1.12, 'kompas');
      if (S.eq.nohy?.i === 'holinky' && st === 'bahno') v *= krat(1.15, 'holínky');
      v *= krat(
        tihne(
          false,
          [...new Set([...vyst, ...nese])].reduce((a, i) => a + (volne(S.inv, i) ? 0 : vahaKs(i)), 0)
        ),
        'těžký batoh'
      );
    } else {
      if (st === 'snih' || st === 'bahno') v *= krat(veSnehu(d.id, auto!.up)[st], st === 'snih' ? 'sníh' : 'bahno');
      if (st === 'led') v *= krat(1.3, 'po ledě');
      if (naSkluz(d.id) && st !== 'snih' && st !== 'led') ne = BEZ_SNEHU;
      // bažiny zamrzají jen v zimě
      if (K.some(k => k.id === 'zsibir') && o !== 0 && !um('rizTeren')) v *= krat(S.rod === 'zsibir' ? 0.8 : 0.42, 'bažiny');
      if (auto!.st < 40) v *= krat(0.8, 'sotva jede');
      if (vlek) v *= krat(VLEK.v, 'vrak na laně');
    }
    const r = (KRJ[K[0].id][1] + KRJ[K[1].id][1]) / 2;
    v *= krat(r, 'kraj');
  } else if (d.kudy === 'koleje') {
    // po opravené trati jede cokoliv, po rozbité jen to, co se dá přes díru přenést, nebo si koleje veze
    // těžký stroj s hráčem taky: spraví si ji, a když není z čeho, přendává koleje zezadu dopředu
    const sam = !jeSpoj(auto) && !bezTebe,
      jakO = (OPRAVUJE[d.id] ?? 1) * kolejeV(auto);
    rozb = d.rozbita ?? (sam && d.krokem) ?? 0;
    let t = rozb ? poKolejich(od, kam, false, 1 / rozb) : poKolejich(od, kam),
      /** cesta, na které leží zátaras a kvůli které se má jet uklidit */ zahrad: PoKoleji | null = null;
    if (t?.roz !== 0 && opravit && !d.rozbita && rozb) {
      // na co je materiál, tudy je to blíž než objížďkou
      const q = poKolejich(od, kam, false, 1 + (d.km * jakO) / 200),
        za = (x: PoKoleji) => poRozbite(x.L, x.km, d!.km, rozb, opravaCestou(rozbiteNa(x.L), jakO)).dni;
      if (q && t && za(q) < za(t)) t = q;
    }
    // zátaras na cestě: kousek se objede, ale přes půl Svazu kvůli němu nikdo nepojede. Radši se k němu dojede a uklidí se
    if (t && rozb && S.zatar?.length) {
      const primo = poKolejich(od, kam, false, 1 / rozb, true),
        dni = (x: PoKoleji) => poRozbite(x.L, x.km, d!.km, rozb, opravit ? opravaCestou(rozbiteNa(x.L), jakO) : undefined).dni;
      if (primo && naCesteZ(primo.L).length && dni(t) > dni(primo) + OBJEZD) ((t = null), (zahrad = primo));
    }
    // fréza projede závějí, dělo rozstřílí zátaras
    if (!t && auto && S.zatar?.some(z => projede(auto, z))) {
      const jde = (x: PoKoleji | null) => (x && naCesteZ(x.L).every(z => projede(auto, z)) ? x : null),
        q = jde(poKolejich(od, kam, true, 1.6, true)) || (rozb ? jde(poKolejich(od, kam, false, 1 / rozb, true)) : null);
      if (q) {
        t = q;
        const N = naCesteZ(q.L);
        if (N.some(z => z.t === 'zavej')) rych.push(['fréza', 'projede závějí']);
        if (N.some(z => z.t === 'pan')) rych.push(['dělo', 'rozstřílí zátaras']);
      }
    }
    // u zátarasu se dá zastavit a vrátit se, ale dál se odtud jede, až bude pryč
    const zed = auto && t ? zaZatar(auto, od, t.L) : null;
    if (zed) t = zed.t;
    const c = t ? null : poKolejich(od, kam, false);
    if (zed && !t) ne = zed.z.t === 'zavej' ? 'Před vlakem je závěj. Vystup a odházej ji' : 'Před vlakem je zátaras. Vystup a rozeber ho';
    else if (t) {
      ((km = t.km), (pres = t.L), (roz = t.roz));
      if (jeExpres(auto) ? !expresem(od, kam) : jeSpoj(auto) && (!stavi(od) || !stavi(kam)))
        ne = jeExpres(auto) ? 'Expres tu nestaví' : 'Osobní vlak tu nestaví';
      if (roz) {
        const R0 = rozbiteNa(t.L);
        // napřed úsek, se kterým se dá ještě něco dělat
        chybi = R0.find(q => !naPraci(...q)) || R0[0];
        if (opravit) oprava = opravaCestou(R0, jakO);
        if (oprava && kolejeV(auto) < 1) oprava.jerab = oprava.dni / kolejeV(auto) - oprava.dni;
      }
    } else if (!naTrati(od)) ne = 'Tady nejsou koleje';
    else if (zahrad || (!c && poKolejich(od, kam, false, 1.6, true))) {
      const q = zahrad || poKolejich(od, kam, false, 1.6, true)!,
        z = naCesteZ(q.L)[0];
      ne = `Trať je ${z?.t === 'zavej' ? 'zapadlá' : 'přehrazená'}: ${z ? misto(z.z)?.cs : ''}`;
      zedZ = z?.z;
      ((km = q.km), (pres = q.L));
    } else if (!naTrati(kam) || !c) ne = 'Koleje tam nevedou';
    else if (jeSpoj(auto)) ne = 'Osobní vlak tam nejezdí';
    else {
      ne = 'Trať je rozbitá';
      ((km = c.km), (pres = c.L), (chybi = rozbiteNa(c.L)[0]));
    }
    // komu chybí ruce nebo zdraví stroje, ten jede pomaleji. Stát kvůli tomu nikde nezůstane
    if (sam && (ruce = chybiRuce(d.id, auto?.vag)))
      v *= krat(RUCE[ruce], ruce > 1 ? 'malá posádka' : d.id === 'parni' ? 'bez topiče' : 'bez pomocníka');
    if (sam && auto!.st < NEJEDE) v *= krat(SOTVA, 'stroj sotva jede');
    if (st === 'snih') v *= krat(veSnehu(d.id, auto!.up).snih, 'sníh');
    if (stupen(auto!.up, 'stroj')) v *= krat(rychlU(auto!.up), 'lepší stroj');
    if (strojuNavic(auto)) v *= krat(rychlV(auto), 'víc lokomotiv');
  } else if (d.kudy === 'voda') {
    const w = poVode(od, kam);
    if (w) ((km = w.km), (pres = w.L));
    else
      ne = !pristav(od)
        ? 'Odsud se nedá vyplout'
        : !pristav(kam)
          ? 'Tam loď nedopluje'
          : poVode(od, kam, false)
            ? privozMezi(od, kam)
              ? 'Zamrzlo to, projede jen přívoz za ledoborcem'
              : 'Zamrzlo to'
            : 'Tudy voda nevede';
  } else {
    km = vzduchem(km);
    if (!sedneTam(kam)) ne = 'Není kde přistát, chce to Mimo cesty';
  }
  if (cestaV() !== 1) v *= krat(cestaV(), 'pětiletka');
  // Severka je v hráčově batohu: řidič jede bez ní
  if (!bezTebe && maJm('sever')) {
    km = severkou(km);
    rych.push(['Severka', '−25 % km']);
  }
  if (d && !bezTebe && !jeSpoj(auto) && mistV(auto) < lidi) ne ||= `Místo je pro ${mistV(auto)}, je vás ${lidi}`;
  if (auto) ne ||= vozNe(auto, d!.kudy === 'koleje' && !bezTebe);
  const listek = jeSpoj(auto) && !ne ? jizdne(km, jeExpres(auto)) : undefined;
  if (listek && listek > S.rub) ne = 'Nemáš na jízdenku';
  // rozbitou tratí pomalu, opravenou hned naplno; oprava něco zabere
  // z opraveného úseku se počítá jen to, co se z něj vážně jede: od zastávky uprostřed je to jen kus
  const T = roz && pres && !ne ? poRozbite(pres, km, v, rozb, oprava) : null,
    // délka cesty je na celé kilometry, úseky ne: zlomek kilometru navíc není rozbitá trať
    zbyde = T && T.zbyde >= 1 ? T.zbyde : 0,
    ceka = T ? T.ceta.reduce((a, q) => a + q.dni, 0) : 0;
  let den = T ? T.dni : km / v;
  if (rych.length > 1) rych.push(['celkem', Math.round(v) + ' km za den']);
  if (naVode) {
    const dni = naVode / PAROM + RAMPA * plavby.length;
    den += dni;
    // z přístavu do přístavu se po zemi nejede vůbec
    if (!km) rych.length = 0;
    rych.push([
      plavby.length > 1 ? `přívozem ${plavby.length}×` : obdobi() === 0 ? 'přívoz za ledoborcem' : 'přívoz ' + kamPluje(plavby[0]),
      `${naVode} km, +${Math.round(dni * 24)} h`
    ]);
  }
  // na první vlak se čeká podle tabule na nádraží a pak už se jede; na dalších přestupech se počítá obvyklé čekání
  const ex = jeExpres(auto) && od === S.city ? expresem(od, kam) : null;
  if (ex) {
    den = (ex.za + ex.jede) / 1440;
    // jede podle jízdního řádu: sníh ani pětiletka s ním nehnou, tak se tu o nich nemluví
    rych.length = 0;
    rych.push(
      ['odjezd ' + kdyS(S.t + ex.za), ex.za < 60 ? `za ${Math.round(ex.za)} min` : `za ${Math.round(ex.za / 60)} h`],
      ['jízda', ex.jede < 90 ? `${Math.round(ex.jede)} min` : `${Math.round(ex.jede / 60)} h`],
      ['příjezd', kdyS(S.t + ex.za + ex.jede)]
    );
  }
  const prvni = jeSpoj(auto) && !ex && od === S.city && pres ? prvniSpoj(pres) : null;
  if (prvni) {
    den += prvni.za / 1440 - (km / v) * prvni.podil * (1 - 1 / JIZDA);
    rych.push(
      prvni.stoji
        ? ['vlak už stojí', 'nečeká se']
        : ['odjezd ' + kdyS(S.t + prvni.za), prvni.za < 60 ? `za ${Math.round(prvni.za)} min` : `za ${Math.round(prvni.za / 60)} h`]
    );
  }
  if (zbyde) rych.push([d!.rozbita ? `rozbitá trať, ${Math.round(zbyde)} km` : `koleje se přendávají, ${Math.round(zbyde)} km`, ks(rozb - 1)]);
  if (ceka > 0.04)
    rych.push(['počká se na četu', `+${ceka < 1 ? Math.round(ceka * 24) + ' h' : String(Math.round(ceka * 10) / 10).replace('.', ',') + ' dne'}`]);
  if (oprava) rych.push(['oprava kolejí', '+' + String(Math.round(oprava.dni * 10) / 10).replace('.', ',') + ' dne']);
  // co na trati stojí: vodárny ušetří palivo, zbořené mosty zdrží, strážní domky hlídají
  const Z = d?.kudy === 'koleje' && pres ? zastNaCeste(pres) : [],
    hlid = km && Math.min(1, Z.reduce((a, q) => a + (q.z.typ === 'z_domek' && opravenaZ(q.z.id) ? q.km : 0), 0) / km),
    // přes most, u kterého se vyjíždí, už se jelo při příjezdu: podruhé nezdrží
    mosty = Z.filter(q => q.z.typ === 'z_most' && !opravenaZ(q.z.id) && q.k > 1e-6),
    krokem = mosty.length;
  if (krokem) {
    den += krokem * MOST;
    rych.push([krokem > 1 ? `krokem přes ${krokem} mosty` : 'krokem přes zbořený most', `+${Math.round(krokem * 1.4)} h`]);
  }
  // palivo
  let sucho: Cesta['sucho'];
  let pal: Cesta['pal'] = null;
  if (d?.pali && (km || !naVode)) {
    const { i, n, voda } = palivoNa(auto!, od, kam, km, pres)!;
    if (mrazPal(auto!, od, kam) > 1) rych.push(['jakutský mráz', '+50 % paliva']);
    if (voda > 0.02) rych.push(['vodárny na trati', `−${Math.round(voda * 50)} % paliva`]);
    pal = [i, n, palivo(i, auto)];
    // vlak bez paliva nezůstane stát: na chybějící kus se topí, co se u trati nasbírá, a to se vleče
    if (d.kudy === 'koleje' && !bezTebe && pal[2] < pal[1]) {
      sucho = { n: pal[1], dni: (km / v) * (1 - pal[2] / pal[1]) * 2.5 };
      den += sucho.dni;
      pal[1] = pal[2];
      rych.push([
        'chybí palivo, sbírá se cestou',
        `+${sucho.dni < 1 ? Math.round(sucho.dni * 24) + ' h' : String(Math.round(sucho.dni * 10) / 10).replace('.', ',') + ' dne'}`
      ]);
    }
  }
  // průběh musí znát skutečné konce: kde se stojí u mostu a odkud se sbírá dřevo
  const prub =
    d?.kudy === 'koleje' && pres && !ne
      ? slozPrubeh(
          podilyCesty(pres),
          T?.useky || podilyCesty(pres).map((k, i, A) => (i ? ((k - A[i - 1]) * km) / v : 0)).slice(1), // prettier-ignore
          mosty.map(q => [q.k, MOST]),
          sucho && [pal![1] / sucho.n, sucho.dni]
        )
      : undefined;
  den = Math.max(NEJKRATSI / 1440, den);
  // jídlo pro všechny
  const tajga = S.rod === 'vsibir' && d?.kudy !== 'vzduch' && K.some(k => k.id === 'vsibir') ? 0.4 : 1,
    // kuchař v jídelním voze nakrmí ze stejných zásob víc lidí
    syti = 1 + nejV(auto?.vag, 'syti') / 100,
    jidla = (k: number) => Math.ceil((den * 2 * strav() * hladK() * (um('varCesta') ? 0.5 : 1) * k * tajga) / syti - 0.35),
    // z okna osobního vlaku se ryby nechytají a z letadla už vůbec
    jidlo = !jeSpoj(auto) && d?.kudy !== 'vzduch' && jidla(0.8) < jidla(1) && beru('udice') ? jidla(0.8) : jidla(1),
    hromady = [S.inv, S.store, skladMesta() || [], auto && auto.nak !== S.store ? auto.nak : []],
    porce = hromady.flat().filter(s => it(s).food),
    // svěřené jídlo patří zákazníkovi: cestou ho nikdo nesní
    sver = (f: (s: St) => boolean) => hromady.reduce((n, l) => n + kusu(l.filter(f)) - kusu(bezCizich(l).filter(f)), 0),
    // co si hráč zamkl, na to cesta nesáhne; co sežere spřežení, to už nikdo nesní
    // uvnitř vlaku se jí jen to, co si hráč vezme sám od sebe
    vari = !!auto && variPoRozjezdu(auto, pal),
    jim = naVlaku() && auto ? (s: St) => sniSe(auto, s, vari) : naJidlo,
    cizich = sver(s => !!it(s).food),
    mam = Math.max(0, kusu(porce.filter(jim)) - sver(jim) - krmeni(pal, porce, auto)),
    zamc = kusu(porce.filter(jeZam)) - sver(jeZam),
    brec = kusu(porce.filter(s => !jeZam(s) && radsiNe(s)));
  const mraz = mrazNa(den > 0.6),
    // ve vlaku se služebním vozem se sedí uvnitř: rozhoduje, kolik je ve vagonech, ne kolik je venku
    vuz = auto?.vag?.length && !jeSpoj(auto) && !maJm('srdceledu') ? Math.round(teploVoze(auto, mraz, true)) : null,
    zima = Math.max(0, Math.round(16 - mod('heat') - (vuz ?? mraz + ohrej(mraz))));
  // nebezpečí
  const cena = bezTebe ? 0 : naOcich(auto) + cenaVyst(vyst, auto),
    nk = (KRJ[K[0].id][0] + KRJ[K[1].id][0]) / 2,
    sv = (sviti(kMestu(od)) ? 0.5 : 0) + (sviti(kMestu(kam)) ? 0.5 : 0);
  /** po opravené trati a v pancíři nikdo nepřepadá: počítají se jen kilometry, kde se dá vlak zastavit */
  const klid = d?.kudy === 'koleje' && (!roz || jePancir(d.id)),
    kmN = d?.kudy === 'koleje' ? roz : km;
  let h = (kmN / 1000) * 0.55 * nk + 0.03;
  // rozpis se sčítá: každý řádek říká, o kolik procent se šance pohnula
  const sance = () => Math.round(clamp((1 - Math.exp(-h)) * 100, 0, 90));
  zneb.push([d?.kudy === 'koleje' ? `za ${roz} km rozbité trati` : `za ${km} km cesty`, sance() + ' %']);
  const nas = (k: number, cs: string) => {
    if (Math.abs(k - 1) < 0.02) return;
    const pred = sance();
    h *= k;
    const r = sance() - pred;
    if (r) zneb.push([cs, `${r > 0 ? '+' : '−'}${Math.abs(r)} %`]);
  };
  nas(1 + Math.min(0.7, Math.log10(1 + cena / 250) * 0.32), 'cena nákladu');
  nas(1 - sv * 0.45, 'svítící města');
  nas(1 - 0.2 * ((pan(K[0].id) ? 1 : 0) + (pan(K[1].id) ? 1 : 0)), 'kraj bez pána');
  if (!bezTebe) nas(Math.pow(0.86, S.parta.length), 'parta s tebou');
  if (stupen(auto?.up, 'kulomet'))
    nas([1, 0.6, 0.5, 0.4][stupen(auto!.up, 'kulomet')], stupen(auto!.up, 'kulomet') > 1 ? 'věž na střeše' : 'kulomet na střeše');
  if (d?.kudy === 'vzduch') nas(0.12, 've vzduchu');
  if (d?.kudy === 'voda') nas(0.6, 'na vodě');
  if (d?.kudy === 'koleje') nas(0.7, 'na kolejích');
  nas([0.7, 1, 1.35][S.dif ?? 1], 'obtížnost');
  // auta kooperativy a jejích přátel nikdo nepřepadne
  const kryt = !!auto && prizen('koop') >= 4;
  // obytné vagony lákají i na opravené trati, ale jen v noci: kdo ji celou projede za světla, toho nikdo nečeká
  const laka = klid && !!auto?.vag?.length && !jePancir(d!.id),
    potme = laka && nocNaCeste(den) >= 0,
    vagony = potme ? Math.round(clamp((5 + (km / 45) * nk * (1 - hlid * 0.6)) * nocVlaku(auto), 3, 34)) : 0;
  if (vagony) zneb.splice(0, 9, ['v noci na vagony', vagony + ' %'], ['opravená trať', 've dne nikdo']);
  else if (laka) zneb.splice(0, 9, ['opravená trať', 'nikdo tu nepřepadá'], ['celá cesta za světla', 'vagony nikdo nečeká']);
  else if (klid) zneb.splice(0, 9, roz ? ['pancíř', 'nikdo si netroufne'] : ['opravená trať', 'nikdo tu nepřepadá']);
  else if (kryt) zneb.push(['Kooperativa', 'nikdo si netroufne']);
  // na palubě přívozu nikdo nepřepadává: rozpis to řekne stejně jako karta
  const sousi = Math.max(1, Math.round((sance() * km) / (km + naVode || 1))),
    neb = kryt || (naVode && !km) ? 0 : klid ? vagony : sousi;
  if (naVode && !km) zneb.splice(0, 9, ['celou cestu na přívozu', 'nikdo tu nepřepadá']);
  else if (naVode && !kryt && sousi < sance()) zneb.push([`${naVode} km na přívozu`, `−${sance() - sousi} %`]);
  const por =
    auto && !NEKAZI_SE.has(d!.id)
      ? Math.round(
          clamp(
            (km / 1000) *
              (d!.kudy === 'koleje' ? 0.5 : 1) *
              (auto.st < 35 ? 90 : auto.st < 60 ? 32 : 9) *
              (K.some(k => k.id === 'vsibir') ? 1.6 : 1) *
              poruchU(auto.up) *
              (1 - S.dov.riz / 220),
            0,
            85
          )
        )
      : 0;
  // tenký led: těžké auto se propadne, rodák od Volhy ví kudy
  const led =
    st === 'led' && d?.kudy === 'silnice' && S.rod !== 'povolzi'
      ? ({ uaz: 2, ziguli: 2, ural: 1, zil: 5, kamaz: 8 } as Record<string, number>)[d.id] || 0
      : 0;
  void A;
  return {
    kam,
    auto,
    cs: d ? autoJm(auto!) : naVode && !km ? 'Přívoz' : vyst.includes('lyze') ? 'Na lyžích' : 'Pěšky a stopem',
    ic: d ? d.ic : naVode && !km ? 'lod' : vyst.includes('lyze') ? 'lyze' : 'walk',
    km: km + naVode,
    den,
    pal,
    jidlo,
    mam,
    zamc,
    cizich,
    brec,
    lidi,
    mraz,
    zima,
    vuz,
    neb,
    noc: vagony ? 1 : undefined,
    por,
    led,
    rych,
    zneb,
    pres,
    voda: naVode || undefined,
    vyst,
    necha,
    ne,
    chybi,
    roz: roz || undefined,
    oprava,
    jizdne: listek,
    zed: zedZ,
    ruce: ruce || undefined,
    ceta: T?.ceta.length ? T.ceta : undefined,
    sucho,
    prub,
    ceka: ex ? ex.za : prvni && !prvni.stoji ? prvni.za : undefined,
    cest:
      d?.kudy === 'koleje' && auto?.vag?.length && !zbyde && !ne
        ? cestujici(auto.vag, od, kam, km, lidi + slibeni(kam, auto, od), auto.up)
        : undefined,
    vlek
  };
}
const BEZ_SNEHU = 'Bez sněhu nejedou, počkej na zimu';
export { NEJEDE };
/** Proč vůz sám nikam nejede, ať je to přes ulici nebo přes půl Svazu. */
const vozNe = (a: Auto, doplazi = false): string | undefined =>
  a.st < NEJEDE && !doplazi ? 'Auto nejede, oprav ho' : prelozeno(a) ? lehkeLetadlo(a) || 'Přeloženo' : undefined;
/** Totéž do jiné čtvrti téhož města: i tam sáně potřebují sníh. */
export function pocastiNe(a: Auto, od: string, kam: string): string {
  const st = naSkluz(a.t) ? stavCest(od, kam) : '';
  return st && st !== 'snih' && st !== 'led' ? BEZ_SNEHU : vozNe(a) || '';
}
/** Vrak, který v tomhle městě visí na laně za autem. */
export const naLane = (auto: Auto | null, kde: string): Auto | undefined =>
  auto ? ((S.auta || []) as Auto[]).find(a => a.vrak && a.vlek === auto.id && a.kde === kde) : undefined;
/** Co stojí vrak na laně: kolikrát víc paliva a jaký díl rychlosti zbude. */
export const VLEK = { pal: 1.3, v: 0.75 };
/** Kolikrát víc auto spálí, když táhne vrak. */
export const zaVlek = (a: Auto, kde = a.kde): number => (naLane(a, kde) ? VLEK.pal : 1);
const d1 = (x: number) => Math.round(x * 10) / 10;
/** Kolik kusů téhle věci se bez dovolení nespálí: patří zákazníkovi. */
const cizi = (i: string) => (S.topSv ? 0 : tuSverene(i));
/** Kolik jí smí shořet cestou. Zamčené maso psi nedostanou, to je pořád jídlo. */
export const doPece = (i: string) => Math.max(0, (it(i).food ? zRuky([...new Set(zKterych())], i) : poRuce(i)) - cizi(i));
/** Kolik paliva je po ruce. K benzínu patří zbytek v nádrži a pálenka, když ji umíš. Svěřený náklad se do toho nepočítá, dokud to hráč nedovolí. */
export const palivo = (i: string, a?: Auto | null) =>
  i === 'kanystr'
    ? d1(doPece(i) + (a?.nad || 0) + (um('varPalenka') ? doPece('vodka') / 5 : 0))
    : doPece(i) + (i === 'uhli' ? Math.floor(doPece('drevo') / POLEN) : 0);
/** Čím vším se cesta zaplatí a kolik z toho patří zákazníkovi. */
export const smesPaliva = (c: Cesta): { i: string; n: number; cizi: number }[] =>
  c.pal ? cimTopi(c.pal[0], c.pal[1], doPece, c.auto?.nad || 0).co.map(([i, n]) => ({ i, n, cizi: zeZasilky(i, n) })) : [];
/** Co by šlo do pece ze svěřeného nákladu, kdyby to hráč dovolil. Prázdné, když by to nepomohlo. */
export function zNakladu(c: Cesta): [string, number][] {
  const treba = c.sucho?.n ?? c.pal?.[1] ?? 0;
  if (!c.pal || !c.auto) return [];
  const bylo = S.topSv;
  S.topSv = 1;
  try {
    return cimTopi(c.pal[0], treba, doPece, c.auto.nad || 0)
      .co.map(([i, n]) => [i, zeZasilky(i, n)] as [string, number])
      .filter(q => q[1] > 0);
  } finally {
    if (!bylo) delete S.topSv;
  }
}
/** Kolik polen nahradí jedno uhlí: v kotli hoří i dřevo, jen ho je potřeba víc. */
export const POLEN = 3;
/** Kolik lahví pálenky dá tolik kanystrů. Počítá se v desetinách, jinak by drobek za čárkou stál celou lahev navíc. */
export const lahvi = (n: number) => Math.ceil(d1(n * 5));
/** Čím vším se `n` paliva zaplatí, když je po ruce `ma`: napřed to pravé, náhražka na zbytek. `nad` = co zůstane v nádrži. */
export function cimTopi(i: string, n: number, ma: (i: string) => number, nad = 0): { co: [string, number][]; nad: number } {
  const co: [string, number][] = [],
    dej = (x: string, k: number) => void (k > 0 && co.push([x, k]));
  if (i !== 'kanystr') {
    const m = Math.min(n, ma(i));
    dej(i, m);
    if (i === 'uhli') dej('drevo', Math.min(n - m, Math.floor(ma('drevo') / POLEN)) * POLEN);
    return { co, nad };
  }
  n = d1(n - nad);
  if (n <= 0) return { co, nad: -n };
  const k = Math.min(Math.ceil(n), ma(i));
  dej(i, k);
  if (n > k && um('varPalenka')) dej('vodka', Math.min(lahvi(n - k), ma('vodka')));
  return { co, nad: Math.max(0, d1(k - n)) };
}
/** Spálí palivo z toho, co je po ruce. Vrátí, co se doopravdy vzalo a jak na tom byla nádrž předtím a potom. */
export function spalPalivo(i: string, n: number, a?: Auto | null): { co: [string, number][]; nad: [number, number] } {
  const nad = a?.nad || 0,
    q = cimTopi(i, n, doPece, nad);
  for (const [x, k] of q.co) for (const z of naCestuZ(a, x, k)) spend([z.l], x, z.n);
  // dovolení platí jen na tuhle jednu cestu
  delete S.topSv;
  if (a && i === 'kanystr') a.nad = q.nad;
  return { co: q.co, nad: [nad, q.nad] };
}
/** Odkud se něco na cestu vzalo: hromada, kolik, kolik z toho si tam hráč nechával, a vůz, který přitom zůstane stát. */
export interface Zdroj {
  l: St[];
  n: number;
  zasoba: number;
  vuz?: Auto;
}
/**
 * Odkud se `n` kusů na cestu vezme: z domova, z batohu a z vozu, kterým se jede. Na vozy, které tu zůstanou stát, a na to, co si
 * hráč nechává, se sáhne, až když to nestačí, a na svěřený náklad jen s jeho dovolením.
 */
export function naCestuZ(a: Auto | null | undefined, i: string, n: number, L: St[][] = zKterych()): Zdroj[] {
  const stoji = new Map(
      autaTu()
        .filter(x => x !== a)
        .map(x => [x.nak, x])
    ),
    Z = [...new Set(L)].map(l => ({ l, n: 0, zasoba: 0, vuz: stoji.get(l) }) as Zdroj),
    // co je ve voze, kterým se jede, to má na cestu: i jeho stálá zásoba
    volne1 = (l: St[]) => (l === a?.nak ? vlastni(l, i) : nadNechane(l, i));
  let zb = n;
  const ber = (jinde: boolean, kolik: (l: St[]) => number, zasoba = false) => {
    for (const z of Z)
      if (!!z.vuz === jinde) {
        const m = Math.min(zb, kolik(z.l) - z.n);
        if (m <= 0) continue;
        z.n += m;
        zb -= m;
        if (zasoba) z.zasoba += m;
      }
  };
  for (const jinde of [false, true]) ber(jinde, volne1);
  for (const jinde of [false, true]) ber(jinde, l => vlastni(l, i), true);
  for (const jinde of [false, true]) ber(jinde, l => volne(l, i));
  return Z.filter(z => z.n > 1e-9);
}
/** Co leží ve městě a do vlaku se to musí napřed přeložit. */
const naNadrazi = (a: Auto) =>
  [
    S.store,
    skladMesta(),
    ...autaTu()
      .filter(x => x !== a)
      .map(x => x.nak)
  ].filter(l => l && l !== a.nak);
/**
 * Kolik kolejnic a kolik oceli přeložit, aby se cestou zaplatilo přesně to, co by se zaplatilo z nádraží. Když se to nevejde,
 * vezme se jiná dvojice, která na opravu taky stačí a místa zabere míň.
 */
function ocelDoVlaku(co: [string, number][], uvnitr: (i: string) => number, venku: (i: string) => number, misto: number): [string, number][] {
  const n = co.find(q => q[0] === 'ocel')?.[1] || 0,
    svych = co.find(q => q[0] === 'kolej')?.[1] || 0,
    // kolejnice, které rozpis chce samy za sebe, se do oceli nepočítají
    kol = Math.max(0, uvnitr('kolej') - svych),
    zb = n - uvnitr('ocel') - kol * 5;
  if (zb <= 0) return [];
  const mist = (L: [string, number][]) => L.reduce((x, [i, k]) => x + k * objem(i), 0),
    volnych = Math.max(0, venku('kolej') - Math.max(0, svych - uvnitr('kolej'))),
    P = cimZaplatit([['ocel', n]], i => (i === 'kolej' ? kol + volnych : uvnitr(i) + venku(i))),
    platba = (i: string) => P.find(q => q[0] === i)?.[1] || 0,
    L: [string, number][][] = [
      [
        ['kolej', Math.max(0, platba('kolej') - kol)],
        ['ocel', Math.max(0, platba('ocel') - uvnitr('ocel'))]
      ]
    ];
  if (mist(L[0]) <= misto + 1e-6) return L[0];
  for (let k = 0; k <= Math.min(volnych, Math.ceil(zb / 5)); k++) {
    const o = Math.max(0, zb - k * 5);
    if (o <= venku('ocel'))
      L.push([
        ['kolej', k],
        ['ocel', o]
      ]);
  }
  return L.sort((a, b) => mist(a) - mist(b))[0];
}
/** Na kolik kilometrů má v cíli zbýt paliva, když je doma z čeho brát. */
export const REZERVA = 500;
/** Kolik paliva zůstane ve vlaku, až dojede do cíle, a na kolik kilometrů to je. `L` = co se ještě přeloží při odjezdu. */
export function zbudePaliva(a: Auto, c: Cesta, L: [string, number][] = []): { n: number; km: number } | null {
  if (!c.pal) return null;
  const i = c.pal[0],
    ma = (x: string) => Math.max(0, volne(S.inv, x) + volne(a.nak, x) + L.reduce((n, q) => n + (q[0] === x ? q[1] : 0), 0) - cizi(x)),
    // co se spálí, spočítá totéž, co pak pálí cestou: s celými lahvemi, polenem i zbytkem v nádrži
    P = cimTopi(i, c.pal[1], ma, a.nad || 0),
    zb = (x: string) => ma(x) - P.co.reduce((n, q) => n + (q[0] === x ? q[1] : 0), 0),
    n = Math.max(
      0,
      zb(i) + (i === 'kanystr' ? P.nad + (um('varPalenka') ? zb('vodka') / 5 : 0) : 0) + (i === 'uhli' ? Math.floor(zb('drevo') / POLEN) : 0)
    );
  return { n, km: n / Math.max(1e-6, spalNaKm(a) * zaVlek(a) * mrazPal(a, c.kam)) };
}
/** Co se musí před odjezdem přeložit do vlaku, protože to leží jen na nádraží. `ne` = proč to nejde. */
export function nalozit(a: Auto, c: Cesta): { L: [string, number][]; ne: string } {
  const L: [string, number][] = [],
    uvnitr = (i: string) => volne(S.inv, i) + volne(a.nak, i),
    /** co z toho smí do kotle: svěřený náklad jede s sebou, ale nehoří */ kPaleni = (i: string) => Math.max(0, uvnitr(i) - cizi(i)),
    venku = (i: string) => poRuce(i) - uvnitr(i);
  let misto = kapacita(a) - zabira(a),
    nadrz = vCisterne(a).volno,
    ne = '';
  const dej = (i: string, n: number) => {
    n = Math.min(Math.ceil(n), venku(i));
    if (n <= 0) return 0;
    // co teče, to jde napřed do cisteren, a mezi bedny teprve zbytek
    const cist = tece(i) ? Math.min(nadrz, n * objem(i)) : 0,
      bedny = n * objem(i) - cist;
    if (bedny > 1e-6 && bedny > misto + 1e-6) ne = `Do vlaku se nevejde ${it(i).cs.toLowerCase()} ${n}×. Něco vylož`;
    nadrz -= cist;
    misto -= bedny;
    L.push([i, n]);
    return n;
  };
  if (c.pal) {
    const i = c.pal[0],
      treba = c.pal[1] - (a.nad || 0) - kPaleni(i),
      zb = treba - dej(i, treba);
    // na co benzín nestačí, to plán počítá s pálenkou: i ta musí s sebou
    if (i === 'kanystr' && um('varPalenka')) dej('vodka', lahvi(zb) - kPaleni('vodka'));
    if (i === 'uhli' && zb > 0) dej('drevo', zb * POLEN - kPaleni('drevo'));
  }
  const co = c.oprava?.co || [];
  for (const [i, n] of co) if (i !== 'ocel') dej(i, n - uvnitr(i));
  for (const [i, n] of ocelDoVlaku(co, uvnitr, venku, misto)) dej(i, n);
  // jídlo od nejlevnějšího, kolik se vejde. Bez něj se jet dá, jen o hladu
  const vari = variPoRozjezdu(a, c.pal, L);
  let chybi = c.jidlo - porciVeVlaku(a, L, c);
  const sni = naNadrazi(a).flatMap(l => bezCizich(l).filter(s => sniSe(a, s, vari)));
  for (const i of [...new Set(sni.map(s => s.i))].sort((x, y) => it(x).val - it(y).val)) {
    if (chybi <= 0) break;
    chybi -= dej(i, Math.min(chybi, kusu(sni.filter(s => s.i === i)), Math.floor(Math.max(0, misto) / objem(i) + 1e-6)));
  }
  // dojet s prázdným tendrem by znamenalo uvíznout: když je z čeho a kam, jede i rezerva. Půlka zásoby zůstane doma na topení
  // a na to, co si hráč nechává, se kvůli rezervě nesahá nikdy
  if (c.pal && !ne) {
    const i = c.pal[0],
      ma = L.find(q => q[0] === i),
      zbude = kPaleni(i) + (a.nad || 0) + (ma?.[1] || 0) - c.pal[1],
      n = Math.min(
        Math.ceil(REZERVA * spalNaKm(a) * zaVlek(a) * mrazPal(a, c.kam) - zbude),
        Math.floor((venku(i) - (ma?.[1] || 0)) / 2),
        Math.floor(naNadrazi(a).reduce((q, l) => q + nadNechane(l, i), 0) - (ma?.[1] || 0)),
        Math.floor((Math.max(0, misto) + (tece(i) ? nadrz : 0)) / objem(i) + 1e-6)
      );
    if (n > 0) ma ? (ma[1] += n) : L.push([i, n]);
  }
  return { L, ne };
}
/** Přeloží to: ze skladu, z batohu a z ostatních aut do vlaku. */
export function naloz(a: Auto, L: [string, number][]) {
  for (const [i, n] of L) {
    let zb = n;
    const z = (l: St[], max: number) => {
      // po hromádkách, ať si vařené jídlo nechá svůj recept a sytost
      for (const s of [...l]) {
        const m = Math.min(max, zb);
        if (m <= 0) return;
        // z ešusů jen ty, ze kterých se cestou opravdu bude jíst
        if (s.i !== i || svoje(s) || (i === 'esus' && !sniSe(a, s))) continue;
        const x = preloz(l, a.nak, s, m);
        if (!x) continue;
        zb -= x.n;
        max -= x.n;
      }
    };
    // napřed z přebytků, na nechanou zásobu až nakonec; co se z hromady vzít nedalo, doberou ostatní
    for (const q of naCestuZ(a, i, n, naNadrazi(a))) z(q.l, q.n);
    for (const l of naNadrazi(a)) z(l, zb);
  }
}
/** Čím se cesta zaplatí a odkud se to vezme. `L` = co si vlak před odjezdem naloží. */
export function zdrojePaliva(c: Cesta, L?: [string, number][]): (Zdroj & { i: string })[] {
  const a = c.auto,
    // vlak s vagony si napřed nakládá, auto pálí rovnou, co je po ruce
    H = L && a ? naNadrazi(a) : undefined,
    co: [string, number][] = L || (c.pal ? cimTopi(c.pal[0], c.sucho ? 0 : c.pal[1], doPece, a?.nad || 0).co : []);
  return co.flatMap(([i, n]) => naCestuZ(a, i, n, H).map(z => ({ ...z, i })));
}
/** Co si hráč doma nebo ve stojícím voze nechává, a tahle cesta si to přesto vezme, protože jinak by nedojel. */
export const zeZasoby = (c: Cesta, L?: [string, number][]): [string, number][] =>
  sectiRozpis([zdrojePaliva(c, L).map(z => [z.i, z.zasoba] as [string, number])])
    .map(([i, n]) => [i, Math.ceil(n)] as [string, number])
    .filter(q => q[1] > 0);
/** Kolik paliva spálí na kilometr celá souprava, když je teplo a nic netáhne na laně. */
export const spalNaKm = (a: Auto) => ((AUT[a.t].pali?.[1] || 0) / 100) * palivoV() * naftaV() * usporaU(a.up) * palivoVl(a);
/** Kolik ujede na kanystr nebo kolik spálí na sto kilometrů, slovy. */
export const spotreba = (t: string, up: string[] = [], vag: string[] = [], krat = 1): [string, string, string, string] => {
  const p = AUT[t].pali;
  if (!p) return ['fuel', 'palivo', 'žádné', t === 'sobi' ? 'Sobi si potravu vyhrabou pod sněhem.' : 'Šlapeš, jak ti síly stačí.'];
  const n = spalNaKm({ t, up, vag } as unknown as Auto) * 100 * krat;
  return p[0] === 'kanystr'
    ? // dolů: kdo si vezme tolik kanystrů, kolik mu z toho vyjde, ten opravdu dojede
      ['fuel', 'na kanystr', Math.floor(100 / n) + ' km', 'Jezdí na benzín. Co nedohoří, zůstane v nádrži.']
    : [
        { uhli: 'uhli', maso: 'meat' }[p[0]] || 'fuel',
        'na 100 km',
        `${n < 10 && n % 1 ? n.toFixed(1).replace('.', ',') : Math.round(n)} ${{ ropa: 'nafty', uhli: 'uhlí', maso: 'maso' }[p[0]]}`,
        { ropa: 'Jezdí na naftu.', uhli: 'Topí se uhlím.', maso: 'Psi chtějí maso.' }[p[0]] || ''
      ];
};
/** Palivo, které na cestu chybí, jde koupit rovnou z mapy, když je ve městě trh. */
export function dokupit(G: Hra, c: Cesta): { i: string; n: number; /** tolik si pult opravdu vezme */ cena: number } | null {
  const treba = c.sucho?.n ?? c.pal?.[1] ?? 0;
  if (!c.pal || !c.auto || c.pal[2] >= treba || !it({ i: c.pal[0], n: 1 }).zb) return null;
  // co má hráč zamčené, to by i nově koupené zůstalo zamčené
  if (trhZavren() || !G.city.spots.some(s => s.t === 'trh') || (it(c.pal[0]).food && jeZam({ i: c.pal[0], n: 1 }))) return null;
  const i = c.pal[0],
    n = Math.ceil(d1(treba - c.pal[2]));
  return naSklade(i) >= n && vejde(c.auto.id, i) >= n ? { i, n, cena: naCenu(cenaKoupe(i, n)) } : null;
}
/** Cena nákladu, který je vidět: dvojité dno půlku schová. */
/** Skrýš v autě: půlka ceny nákladu není vidět. */
export const skryto = (a: Auto | null | undefined) => (a?.up.includes('skrys') ? 0.5 : 1);
export const naOcich = (a: Auto | null | undefined) => {
  const k = skryto(a);
  return [...(a?.nak || [])].reduce((x, s) => x + val(s) * k, 0) + S.inv.reduce((x, s) => x + val(s), 0);
};
/**
 * Sobí sáně z dřívějška stály jako psí tam, kde je hráč dostal, a nikdo mu neřekl kde. Teď čekají doma.
 * Jednou a jen ty darované: jejich místo je v deníku. Každé jiné spřežení zůstane, jaké je a kde je.
 */
export function srovnejSane() {
  const H = S.hl;
  if (H?.sane || !H?.dary?.some((d: { id: string }) => d.id === 'jakut0') || !S.cities[domov()]) return;
  const A = (S.auta || []) as Auto[],
    a = A.some(q => q.t === 'sobi')
      ? undefined
      : A.find(q => q.t === 'sane' && jeMale(q.kde) && S.denik?.some(z => z[2] === `${AUT.sane.cs} je tvoje. ${misto(q.kde)!.cs}`));
  H.sane = 1;
  if (!a) return;
  a.t = 'sobi';
  a.kde = domov();
}
/** Čím se dá jet: nohy, všechno, co tu stojí, a osobní vlak, když tam po hotové trati jezdí. */
export const cim = (kam?: string): (Auto | null)[] =>
  // z vlaku se jede vlakem, ve kterém hráč je
  naVlaku() ? [vlakJa()!] : cimZMesta(kam);
const cimZMesta = (kam?: string): (Auto | null)[] => [
  null,
  ...(jezdiVlaky(S.city) && stavi(S.city) && (!kam || poKolejich(S.city, kam)) ? [SPOJ()] : []),
  ...(kam && expresem(S.city, kam) ? [EXPRES()] : []),
  ...autaTu().filter(a => !a.trasa)
];
/** Co se na cestě jí bez ptaní: nic zamčeného a nic, po čem bývá zle. Stejně v náhledu i při odjezdu. */
const naJidlo = (s: St) => !!it(s).food && !jeZam(s) && !radsiNe(s);
const kusu = (L: St[]) => L.reduce((a, s) => a + s.n, 0);
/** Kolik porcí z `porce` padne na krmení tažných zvířat. Ptá se přesně těch hromad, ze kterých se krmení při odjezdu vezme. */
function krmeni(pal: Cesta['pal'], porce: St[], a: Auto | null): number {
  if (!pal || !it(pal[0]).food) return 0;
  return naCestuZ(a, pal[0], Math.min(pal[1], pal[2])).reduce(
    (o, z) => o + Math.min(z.n, kusu(z.l.filter(s => s.i === pal[0] && naJidlo(s) && porce.includes(s)))),
    0
  );
}
/** Kolik minut cesta trvá. Zkratka ji zkrátí, čas ale nikdy nevrátí. */
export const minutCesty = (c: Cesta) => Math.max(10, Math.round(c.den * 1440) - Math.round(c.zk || 0));
/** Vlastní vlak s kotlem nebo naftovým motorem, ve kterém se dá ohřát. */
const uKotle = (a: Auto | null) => !!a && !jeSpoj(a) && poKoleji(a.t) && AUT[a.t].teplo >= 20;
/** Co s tělem udělá cesta: jídlo, zima, únava, neošetřené rány. Vrátí, kolik by ubylo zdraví a co z toho vezme kolik. */
/** Kolikrát rychleji se rány hojí s ošetřovnou ve vlaku. */
export const lekV = (a?: Auto | null) => 1 + 0.8 * Math.max(0, ...(a?.vag || []).map(v => VAG[v]?.st?.lekar || 0));
export function dopad(c: Cesta): { hp: number; hlad: number; mraz: number; rany: number; food: number; warm: number; nrg: number } {
  const chyb = c.jidlo ? clamp(1 - c.mam / c.jidlo, 0, 1) : 0,
    hlad = Math.round(Math.max(0, chyb * c.den * 26 - 14)),
    // kdo má co jíst, tomu se cestou i něco zahojí, stejně jako doma
    rany = Math.round(ztrataUc(minutCesty(c), chyb ? 0 : 1.9 * lekV(c.auto))),
    m0 = c.zima > 0 ? Math.round(Math.max(0, Math.min(c.den, 6) * c.zima * 0.85 - 12)) : 0,
    // u kotle vlastního vlaku mráz unaví, ale nezabije: zmrznout se dá jen tam, kde se netopí
    mraz = uKotle(c.auto) ? Math.min(m0, 20, Math.max(0, Math.ceil(S.hp - hlad - rany - 5))) : m0;
  return {
    hp: hlad + mraz + rany,
    hlad,
    mraz,
    rany,
    food: Math.round(clamp(72 - chyb * 62 * Math.min(1, c.den), 5, 80)),
    warm: Math.round(clamp(72 - c.zima * 3.2 * Math.min(1, c.den * 1.6), 4, 80)),
    // krátká cesta jen unaví, na dlouhé se cestou přespí; nikdy to není na smrt
    nrg:
      c.den < 0.4
        ? Math.min(S.nrg, Math.max(5, Math.round(S.nrg - c.den * (c.auto ? 25 : 70))))
        : Math.round(clamp(c.auto ? 74 - c.den * 5 + 6 * nejV(c.auto.vag, 'odp') : 62 - c.den * 6, 18, 90))
  };
}
/** Proč se na cestu nedá vyjet, i kdyby bylo čím: zranění, hlad nebo mráz by ji nedaly přežít. Prázdné = dojede. Ptá se mapa, jízdenka i dveře vlaku. */
export function nedojede(c: Cesta): string {
  const d = dopad(c);
  return d.hp < S.hp ? '' : `Tohle bys nepřežil${S.zena ? 'a' : ''}${d.rany ? ', nejdřív se ošetři' : ''}`;
}
/** O kolik stupňů pěšky zahřeje, co má hráč s sebou na noc. */
const OHREV = [
  ['spacak', 9],
  ['varic', 6],
  ['zapalky', 5]
] as const;
/** Výstroj, se kterou cesta počítá a která leží doma nebo v autě, které tu zůstane. */
export const pribalit = (c: Cesta) => c.vyst.filter(i => !volne(S.inv, i) && !(c.auto && volne(c.auto.nak, i)));
/** Který kus se přibalí a odkud. */
const kusVyst = (i: string): [St[], St] | undefined => {
  const z = zKterych().find(l => l !== S.inv && volne(l, i) > 0),
    s = z?.find(q => q.i === i && !svoje(q));
  return s && [z!, s];
};
/** Vejde se to do vozu? Platí i pro vůz, který si hráč teprve prohlíží v garáži. */
const doVozu = (a: Auto | null, i: string) => !!a && !jeSpoj(a) && volnoNa(a, i) >= objem(i) - 1e-6;
/** Při odjezdu jde s sebou: do vozu, kterým se jede, a když tam není místo nebo se jde pěšky, do batohu. */
export function pribal(c: Cesta) {
  /** co se odkud kam přendalo: kdo nedojede, tomu se to vrátí */ const o: [St[], St[], St][] = [];
  for (const i of pribalit(c)) {
    const q = kusVyst(i),
      x = q && take(q[0], q[1], 1);
    if (!x) continue;
    const L = doVozu(c.auto, i) ? c.auto!.nak : S.inv;
    o.push([q[0], L, { ...x }]);
    add(L, x);
  }
  return o;
}
/** O kolik bude po přibalení na očích víc. */
const cenaVyst = (V: string[], a: Auto | null) =>
  V.filter(i => !volne(S.inv, i) && !(a && volne(a.nak, i))).reduce((x, i) => {
    const q = kusVyst(i);
    return x + (q ? val({ ...q[1], n: 1 }) * (doVozu(a, i) ? skryto(a) : 1) : 0);
  }, 0);
/** Bude na čem vařit, až si lokomotiva vezme svoje? Uhlí, které shoří v kotli, do kamen už nikdo nepřiloží. `L` = co se ještě přeloží. */
export const variPoRozjezdu = (a: Auto, pal: Cesta['pal'], L: [string, number][] = []) => {
  const uvnitr = (i: string) => volne(S.inv, i) + volne(a.nak, i) + L.reduce((x, q) => x + (q[0] === i ? q[1] : 0), 0);
  return variVlak(a, pal && !it(pal[0]).food ? cimTopi(pal[0], pal[1], i => Math.max(0, uvnitr(i) - cizi(i)), a.nad).co : [], L);
};
/** Kolik porcí bude ve vlaku, až se do něj přeloží `L` a vyjede se cestou `c`: jen z toho se uvnitř jí. */
export const porciVeVlaku = (a: Auto, L: [string, number][], c?: Cesta) => {
  const v = variPoRozjezdu(a, c?.pal, L);
  return (
    kusu([...bezCizich(S.inv), ...bezCizich(a.nak)].filter(s => sniSe(a, s, v))) +
    L.filter(([i, n]) => sniSe(a, { i, n }, v)).reduce((n, q) => n + q[1], 0)
  );
};
/** Kolik porcí ve vlaku zůstane ležet, i když nejsou zamčené: po svařáku se motá hlava a na syrové nejsou kamna. */
export const porciNavic = (a: Auto, c?: Cesta, L: [string, number][] = []) => {
  const v = variPoRozjezdu(a, c?.pal, L);
  return kusu([...bezCizich(S.inv), ...bezCizich(a.nak)].filter(s => naJidlo(s) && !s.jm && !sniSe(a, s, v)));
};
/** Odkud se na cestu bere: jméno místa a co v něm je. */
const zdrojeCesty = (): [string, St[]][] => [
  ['inv', S.inv],
  ['sklad', S.store],
  ...(skladMesta() ? [['mesto', skladMesta()] as [string, St[]]] : []),
  ...autaTu().map(a => [a.id, a.nak] as [string, St[]])
];
/**
 * Při výjezdu: palivo, jídlo, jízdenka a materiál na trať jdou stranou. Co má na cestu odložené, to už po cestě nemůže rozdat ani prodat.
 * Zapíše se, odkud co je: kdo nedojede nebo hru uprostřed zavře, tomu se to vrátí na místo.
 */
export function odlozNaCestu(c: Cesta) {
  vratZCesty();
  const P = pribal(c),
    Z = zdrojeCesty(),
    klic = (L: St[]) => Z.find(z => z[1] === L)?.[0] || 'sklad',
    pred = Z.map(([, L]) => L.map(s => [s, s.n] as const)),
    nad = c.auto?.nad,
    rub = S.rub;
  if (c.jizdne) kapsa(-Math.min(S.rub, c.jizdne));
  zaplatUseky((c.oprava?.U || []).filter(([a, b]) => !opraveno(a, b) && !naPraci(a, b)));
  if (c.pal) spalPalivo(c.pal[0], c.pal[1], c.auto);
  // dovolení přitopit zásilkou platilo jen pro tuhle cestu
  delete S.topSv;
  jidloNaCestu(c);
  const L: [string, St][] = [];
  Z.forEach(([k, l], i) => {
    for (const [s, n] of pred[i]) {
      const zb = l.includes(s) ? s.n : 0;
      if (zb < n) L.push([k, { ...s, n: n - zb }]);
    }
  });
  S.nacestu = {
    L,
    rub: rub - S.rub || undefined,
    nad: c.auto && c.auto.nad !== nad ? [c.auto.id, nad] : undefined,
    prib: P.length ? P.map(([z, L, s]) => [klic(z), klic(L), s] as [string, string, St]) : undefined
  };
}
/**
 * Na cestě se něco rozhodlo: kořist, rána i nový parťák platí, tak platí i cesta sama.
 * Kdo hru zavře až po tom, ten po načtení dojede; komu se ještě nic nestalo, ten nevyjel.
 */
export function rozjeto(c: Cesta, boj?: [string, number]) {
  if (!S.nacestu) return;
  const { auto, vlek, ...z } = c;
  S.nacestu.jede = { c: { ...structuredClone(z), auto: auto?.id, vlek: vlek?.id }, boj: boj || S.nacestu.jede?.boj };
}
/** Rozjetá cesta z uložené hry. */
export function rozjeta(): Cesta | null {
  const c = S.nacestu?.jede?.c,
    A = (S.auta || []) as Auto[];
  return c
    ? {
        ...c,
        auto: c.auto === 'spoj' ? SPOJ() : c.auto === 'expres' ? EXPRES() : A.find(a => a.id === c.auto) || null,
        vlek: A.find(a => a.id === c.vlek)
      }
    : null;
}
/** Cesta se nekonala: všechno odložené zpátky tam, odkud to je. */
export function vratZCesty() {
  const q = S.nacestu;
  if (!q) return;
  delete S.nacestu;
  const A = (S.auta || []) as Auto[],
    kam = (k: string) => (k === 'inv' ? S.inv : (k === 'mesto' && skladMesta()) || (k !== 'sklad' && A.find(a => a.id === k)?.nak) || S.store);
  for (const [k, s] of q.L) add(kam(k), s);
  // přibalená výstroj jde zpátky na místo, pokud ji hráč mezitím nedal jinam
  for (const [z, d, s] of q.prib || []) {
    const L = kam(d),
      x = L.find(y => y.i === s.i && !svoje(y) && (y.q || 0) === (s.q || 0)),
      ks = x && take(L, x, 1);
    if (ks) add(kam(z), ks);
  }
  kapsa(q.rub || 0);
  const a = q.nad && A.find(x => x.id === q.nad![0]);
  if (a) a.nad = q.nad![1];
}
/** Zaplatí cestu a odečte opotřebení. Volá se při příjezdu; zásoby na ni už mohly jít stranou při výjezdu. */
export function zaplatCestu(G: Hra, c: Cesta) {
  if (!S.nacestu) odlozNaCestu(c);
  const telo = S.nacestu?.telo || {},
    /** Co se cestou stalo, se nepřepíše tím, jak se dojelo. Kde se počítá z toho, co hráč má, tam už to je. */
    pridej = (k: 'food' | 'water' | 'warm' | 'nrg', kolik: number, od: number) => (S[k] = clamp(S[k] + (telo[k] || 0) * kolik, od, 100));
  delete S.nacestu;
  const t = dopad(c);
  S.hp = clamp(S.hp - t.hp, 1, maxHp());
  // jídlo na cestu je jídlo na dny; krátká jízda nikoho nenasytí
  S.food = c.jidlo || c.den >= 0.5 ? Math.max(t.food, 0) : clamp(S.food - c.den * 60 * skafV(), 0, 100);
  // na delší cestě se zastaví a napije: u studny, z potoka, z roztátého sněhu
  const pil = clamp((c.den - 0.15) / 0.3, 0, 1);
  S.water = clamp((S.water - c.den * 70 * zizenCesty()) * (1 - pil) + 62 * pil, 8, 100);
  S.warm = c.den < 0.4 ? clamp(S.warm - c.zima * 1.2, 4, 100) : t.warm;
  S.nrg = t.nrg;
  if (c.jidlo || c.den >= 0.5) pridej('food', 1, 0);
  pridej('water', pil, 8);
  if (c.den >= 0.4) (pridej('warm', 1, 4), pridej('nrg', 1, 5));
  if (c.zima > 8 && R.ch(Math.min(0.75, (c.zima / 40) * nemocV()))) dejUc('nachlaz', 2880);
  if (c.auto && !jeSpoj(c.auto)) odjezdi(c, S.city, (c.auto.dal?.kam === c.kam && c.auto.dal.km) || 0, c.auto.dal?.uc);
  if (c.auto?.vag?.length) {
    // ve vlastním vlaku se rány hojí a vagony pracují stejně, ať hráč cestu prožije uvnitř, nebo ji přeskočí
    if (!t.hlad) {
      S.hp = clamp(S.hp + c.den * 26 * lekV(c.auto), 1, maxHp());
      hojeni(G as any, c.den * 1440, false, lekV(c.auto));
    }
    const a = c.auto;
    dnyVeVlaku(a, minutCesty(c), (i, n) => {
      const v = Math.min(n, Math.floor(volnoNa(a, i) / objem(i) + 1e-6));
      if (v > 0) add(a.nak, mk(i, v));
    });
  } else if (!c.auto && c.km - (c.voda || 0) > 40) cvic('riz', 8, 'pesky');
  stat('km', c.km);
  void G;
}
/** Porce na cestu: nejdřív to nejlevnější, konzervy a dobroty zůstanou. */
function jidloNaCestu(c: Cesta) {
  let n = Math.min(c.jidlo, c.mam);
  const L = [S.inv, ...(c.auto && c.auto.nak !== S.store ? [c.auto.nak] : []), S.store];
  const f = L.flatMap(l => {
    const v = vlastnich(l);
    return l.filter(s => v(s) > 0 && naJidlo(s)).map(s => [l, s, v(s)] as const);
  }).sort((a, b) => it(a[1]).val - it(b[1]).val);
  for (const [l, s, je] of f) {
    if (n <= 0) break;
    const m = Math.min(n, je);
    take(l, s, m);
    n -= m;
  }
}
/** Kolik lekcí je v tak dlouhé cestě: učí i dlouhá, ale jednou jízdou se mistrem nikdo nestane. */
const lekci = (km: number) => (km > 0 ? Math.ceil(Math.min(6, 1 + km / 250)) : 0);
/** O kolik celá cesta zvedne Řízení tomu, kdo vyjel s `v` body a dnes už `n` lekcí měl. */
export function naucila(v: number, n: number, km: number): number {
  let x = v;
  for (let k = 0; k < lekci(km); k++) x = pokus('riz', x, 25 + Math.min(60, km / 25), n + k);
  return x - v;
}
/**
 * Opotřebení a co se řidič naučil. `uz` = kolik kilometrů k témuž cíli už má za sebou, `uc` = s čím tehdy vyjel a co mu to zatím dalo.
 * Je to pořád táž cesta: ať na ní zastaví kolikrát chce, naučí ho nakonec totéž co jízda vcelku. Vrací `uc` pro další úsek.
 */
export function odjezdi(
  c: Pick<Cesta, 'auto' | 'kam' | 'km'> & { voda?: number },
  od: string,
  uz = 0,
  uc?: [number, number, number]
): [number, number, number] | undefined {
  if (c.auto) {
    // na přívozu auto stojí: neopotřebí se a řidič se nic nenaučí
    const km = c.km - (c.voda || 0),
      w =
        (km / 100) *
        (stavCest(od, c.kam) === 'sucho' ? 0.8 : 1.15) *
        (1 - S.dov.riz / 260) *
        (c.auto.t === 'kolo' ? 1.4 : AUT[c.auto.t].kudy === 'koleje' ? 0.6 : 1);
    c.auto.st = clamp(c.auto.st - w, 2, 100);
    const klic = 'cesta' + dayN(),
      v = S.dov.riz || 0,
      [v0, n0, dalo] = (uz && uc) || [v, uz ? 0 : opakovani(klic), uz ? naucila(v, 0, uz) : 0],
      celkem = Math.max(dalo, naucila(v0, n0, uz + km));
    zvys('riz', celkem - dalo);
    S.cv[klic] = [uz || !opakovani(klic) ? S.t : S.cv[klic][0], n0 + lekci(uz + km)];
    stat('kmAuto', km);
    return [v0, n0, celkem];
  }
}

// ——— auta: koupit, opravit, vylepšit ———
let citac = 0;
export const novaIdA = () => 'a' + S.t.toString(36) + (citac++).toString(36) + Math.floor(R() * 1296).toString(36);
export const dilny: Record<string, number> = { kolo: 3, sane: 3, sobi: 3, ural: 8, ziguli: 12, uaz: 16, zil: 24, kamaz: 32, drezina: 4, motorova: 12, parni: 46, vlak: 70, obrneny: 80, kolos: 120, lod: 60, an2: 44 }; // prettier-ignore
const zeleza = () => {
  const k = ZBI.kov;
  return k === undefined ? 1 : Math.pow(svaz().m[IX[kMestu(S.city)] * MZ + k] || 1, 0.25);
};
export const cenaAuta = (t: string, st: number, up: string[] = []) =>
  Math.round(AUT[t].cena * (0.3 + 0.7 * (st / 100)) * zeleza() + cenaUprav(t, up));
export interface NabA {
  id: string;
  t: string;
  st: number;
  up: string[];
  cena: number;
  /** co o něm prodavač neřekne */ vada?: number;
}
/** Co je dnes na prodej. Nabídka se točí po čtyřech dnech, koupené zmizí. */
export function nabidkaAut(): NabA[] {
  const m = misto(S.city)!,
    k = Math.floor((dayN() + (hash(m.id) % 4)) / 4),
    r = rng(hash('auta' + S.seed + m.id + k)),
    pop = m.pop + (sviti(m.id) ? 1 : 0) - (jeMale(m.id) ? 0.5 : 0),
    L = AUTA.filter(
      a =>
        a.od <= pop &&
        // stroje na koleje má depo u nádraží, a pořád: na autoplace by čekaly jen náhodou
        a.kudy !== 'koleje' &&
        (a.kudy !== 'voda' || pristav(m.id)) &&
        (a.id !== 'sane' || krajM(m.id).mraz[0] < -14)
    ),
    o: NabA[] = [],
    n = Math.min(L.length, 1 + r.int(1, 2) + (pop > 3 ? 1 : 0));
  for (let i = 0; i < n; i++) {
    const w = r.w(Object.fromEntries(L.map((a, j) => [String(j), a.od === 1 ? 1.2 : 2.4 / Math.sqrt(a.cena / 900)]))),
      a = L.splice(+w, 1)[0],
      st = Math.round(34 + r() * 58),
      up = r.ch(0.22) ? [r.pick(Object.values(VYL).filter(v => !v.ne?.includes(a.id) && v.id !== 'kulomet')).id] : [],
      id = `${m.id}/${k}/${i}`;
    // háček se losuje i u koupeného: ostatní na place tak zůstanou, jaké byly
    const vada = r.ch(0.3) ? Math.round(12 + r() * 18) : 0;
    if ((S.koupA || []).includes(id)) continue;
    o.push({
      id,
      t: a.id,
      st,
      up,
      cena: Math.round((cenaAuta(a.id, st, up) * (1.06 + prirazka()) * (vada ? 0.86 : 1)) / 5) * 5,
      vada: vada || undefined
    });
  }
  return o;
}
/** Za kolik dní se nabídka otočí. */
export const dalsiAuta = () => 4 - ((dayN() + (hash(misto(S.city)!.id) % 4)) % 4);
/** Mechanik pozná, že auto není v tom stavu, jak ho prodávají. */
export const vidiVadu = () => S.dov.mec >= 25 || S.dov.riz >= 25;
export function kupAuto(n: NabA): string {
  if (!plat(n.cena)) return maloPenez();
  (S.koupA ||= []).push(n.id);
  if (S.koupA.length > 60) S.koupA.splice(0, 20);
  const a: Auto = { id: novaIdA(), t: n.t, kde: odVlaku(S.city), st: n.st - (n.vada || 0), nak: [], up: [...n.up] };
  // na dojetí domů v nádrži něco nechají
  if (AUT[n.t].pali?.[0] === 'kanystr') a.nad = 0.5;
  (S.auta ||= []).push(a);
  cvic('obc', 40, 'auto');
  stat('auta');
  zapis(AUT[n.t].ic, `${AUT[n.t].cs} je tvoje. ${misto(S.city)!.cs}`);
  return n.vada ? 'vada' : 'ok';
}
/** Jakou část ceny dá výkup. Bez papírů jen za šrot, ať stroj stojí sám, nebo ve vlaku. */
const dilVykupu = (bp?: 1) => (bp ? 0.09 : 0.72 - prirazka() / 2);
/** Lokomotiva navíc ve vlaku nevynese víc než sama v depu. */
const dilVlaku = (bp?: 1) => Math.min(0.6, dilVykupu(bp));
/** Výbava, kterou si stroj nese schovanou z doby, kdy táhl jiný vlak: každá taková sada se počítá, a každá jednou. */
const schovane = (t: string, st: number, vl: Auto['vl']): number =>
  vl ? cenaAuta(t, st, vl.up) - cenaAuta(t, st) + schovane(t, st, (vl as Auto).vl) : 0;
export const vykupAuta = (a: Auto) =>
  Math.round(
    (cenaAuta(a.t, a.st, a.up) * dilVykupu(a.bp) +
      (a.vag || []).reduce((x, v) => x + vykupVagonu(v), 0) +
      (a.lok || []).reduce((x, l) => x + (cenaAuta(l.t, l.st, l.up) + schovane(l.t, l.st, l.vl)) * dilVlaku(l.bp), 0) +
      schovane(a.t, a.st, a.vl) * dilVlaku(a.bp)) /
      5
  ) * 5;
export function prodejAuto(a: Auto): boolean {
  if (nejdeProdat(a)) return false;
  pripis(vykupAuta(a));
  S.auta = S.auta!.filter(x => x !== a);
  cvic('obc', 30, 'auto');
  return true;
}
/** Vrak: co k opravě chybí. S lanem si ho odtáhneš, doma stačí půlka dílů. */
/** Bydlím v tom městě? Tam mám dílnu a nářadí po ruce. */
const bydlim = (id: string) => (S.cities[id]?.base.b ?? -1) >= 0;
/** Vraky, o kterých hráč ví a nejsou tady: všechny z kolejí a z ostatních ty, na které se podíval. */
export const vrakyJinde = (kde?: string): Auto[] =>
  ((S.auta || []) as Auto[]).filter(a => a.vrak && !a.trasa && a.kde !== S.city && (!kde || a.kde === kde) && (a.vi || AUT[a.t].kudy === 'koleje'));
const zDoslechu = (t: string, m: string) => ({ id: 'depo:' + m, t, kde: m, st: 5, nak: [], up: [], vrak: 1 }) as Auto;
/** Kdo už jezdí parou, tomu železničáři v kraji řeknou i o odstaveném dieselu. */
export function dieselDoslech(): Auto[] {
  const kr = misto(kMestu(S.city))?.kraj,
    d = kr && ((S.auta || []) as Auto[]).some(a => !a.vrak && ['parni', 'vlak', 'obrneny', 'kolos'].includes(a.t)) ? depoD(kr) : undefined;
  return d && !S.cities[d] ? [zDoslechu('vlak', d)] : [];
}
/** Staré stroje na kolejích, o kterých hráč ví: vraky tady i jinde a pára v depu, kam ještě nedojel. */
export const vrakyKoleje = (t?: string): Auto[] =>
  [
    ...vrakyTu().filter(a => !a.trasa),
    ...vrakyJinde(),
    ...(S.depa || []).filter(m => !S.cities[m]).map(m => zDoslechu('parni', m)),
    ...dieselDoslech()
  ].filter(a => AUT[a.t].kudy === 'koleje' && (!t || a.t === t));
/** Všechno, co stojí jinde a jde to spravit: nalezené vraky i stroje, o kterých se jen mluví. */
export const vrakyVim = (kde?: string): Auto[] =>
  [...new Set([...vrakyJinde(), ...vrakyKoleje()])].filter(a => a.kde !== S.city && (!kde || a.kde === kde));
export function cenaVraku(a: Auto): [string, number][] {
  const k = (um('mecLevne') ? 0.5 : 1) * (um('rizVlek') && bydlim(a.kde) ? 0.6 : 1);
  return (a.dil || AUT[a.t].vrak || ([['soucastky', dilny[a.t]]] as [string, number][])).map(([i, n]) => [i, Math.max(1, Math.ceil(n * k))]);
}
/** V jakém stavu vyjede spravený vrak. Co se skládalo od podvozku z nových dílů, jede jako nové. */
export const stavPoVraku = (a?: { dil?: unknown }): number => (a?.dil ? 97 : Math.round(clamp(46 + S.dov.mec * 0.4, 46, 92)));
/** Čím se tu dá vrak odtáhnout: jen co samo vyjede, napřed co ještě nic netáhne, a z toho nejsilnější. */
export const utahnou = (): Auto[] =>
  autaTu()
    .filter(x => AUT[x.t].kudy === 'silnice' && x.t !== 'kolo' && !naSkluz(x.t) && !vozNe(x))
    .sort((x, y) => +!!naLane(x, x.kde) - +!!naLane(y, y.kde) || AUT[y.t].bedny - AUT[x.t].bedny);
/** Koho to u práce složilo, tomu materiál zůstal a hotovo není. */
export const NEDODELAL = 'Práce zůstala nedodělaná';
export function opravVrak(G: Hra, a: Auto): string {
  for (const [i, n] of cenaVraku(a)) if (bezSverenych(i) < n) return `Chybí ${it(i).cs.toLowerCase()}`;
  if (!odpracuj(G, 360, stranou(zKterych(), cenaVraku(a)))) return NEDODELAL;
  delete a.vrak;
  delete a.vlek;
  // co je z nových dílů, jede jako nové; z cizího vraku mechanik vyčte, jak se dělá něco dalšího
  a.st = stavPoVraku(a);
  if (!a.dil && S.cls === 'mechanik') {
    const p = G.naucPlan();
    if (p) G.ui.toast('Nový plán: ' + p, 'plan', 1);
  }
  delete a.dil;
  cvic('mec', 70, 'vrak');
  cvic('riz', 30, 'vrak');
  stat('vraky');
  zapis(AUT[a.t].ic, `${AUT[a.t].cs} zase jede`);
  return 'ok';
}
/** Oprava: kolik součástek chce do plného stavu. */
const plnaOprava = (a: Auto) => Math.max(1, Math.ceil(((100 - a.st) / 100) * dilny[a.t] * (um('mecLevne') ? 0.5 : 1)));
/** Do jakého stavu to mechanik umí dostat. */
export const stropOpravy = () => Math.min(100, 82 + S.dov.mec * 0.4);
/** Kolik součástek oprava vezme: jen tolik, kolik stačí na stav, který mechanik zvládne. */
export function cenaOpravy(a: Auto): number {
  const plna = plnaOprava(a),
    zaKus = Math.max(0.01, 100 - a.st) / plna;
  return clamp(Math.ceil((stropOpravy() - a.st) / zaKus - 1e-6), 1, plna);
}
/** V jakém stavu bude, když je na opravu tolik součástek. */
export const poOprave = (a: Auto, mam: number) =>
  Math.max(a.st, Math.min(stropOpravy(), a.st + ((100 - a.st) * Math.min(mam, cenaOpravy(a))) / plnaOprava(a)));
/** Co se dá opravit: stroj sám a po něm i ty, které jedou s ním. */
const keOprave = (a: Auto) => [a, ...((a.lok || []) as { t: string; st: number }[])].filter(s => s.st <= 97 && s.st < stropOpravy() - 0.5) as Auto[];
/** Kolik součástek vezme oprava všech strojů ve vlaku; 0 = není co opravovat, nebo to mechanik líp neumí. */
export const cenaOprav = (a: Auto) => keOprave(a).reduce((n, s) => n + cenaOpravy(s), 0);
/** Proč se na vlaku teď nic víc nespraví; prázdné = spravit jde. */
export const procNeopravis = (a: Auto): string =>
  cenaOprav(a) ? '' : stropOpravy() < 99.5 ? `Umíš opravit na ${Math.round(stropOpravy())} %, na víc chceš lepší mechaniku` : 'Líp už to nejde';
/** Nejhorší stroj soupravy: podle něj je vidět, jestli je na co sahat. */
export const nejhorsiSt = (a: Auto) => Math.min(a.st, ...(a.lok || []).map(l => l.st));
/** Kam přijde kolik součástek: napřed stroje, které samy nejedou, a pak ostatní od čela. */
export function planOprav(a: Auto, mam: number): { s: Auto; n: number; po: number }[] {
  const L = keOprave(a),
    P: { s: Auto; n: number; po: number }[] = [];
  for (const s of [...L.filter(s => s.st < NEJEDE), ...L.filter(s => s.st >= NEJEDE)]) {
    const n = Math.min(cenaOpravy(s), mam);
    if (n < 1) break;
    P.push({ s, n, po: poOprave(s, n) });
    mam -= n;
  }
  return P;
}
export const minutOprav = (kusu: number) => 20 + kusu * 12;
export function opravAuto(G: Hra, a: Auto): string {
  if (!keOprave(a).length) return nejhorsiSt(a) > 97 ? 'Jede jako nové' : 'Líp to neumíš';
  const mam = bezSverenych('soucastky');
  if (!mam) return 'Chybí součástky';
  const P = planOprav(a, mam),
    m = P.reduce((n, x) => n + x.n, 0);
  if (!odpracuj(G, minutOprav(m), stranou(zKterych(), [['soucastky', m]]))) return NEDODELAL;
  for (const { s, po } of P) s.st = po;
  cvic('mec', 40, 'auto');
  return 'ok';
}
/** Vozidla, která si hráč umí postavit sám, a co mu v tomhle městě brání. */
export const stavitelna = (): AutoD[] => AUTA.filter(d => d.stavba && (d.kudy !== 'koleje' || naTrati(S.city)));
export const stavPoStavbe = () => Math.round(clamp(70 + S.dov.mec * 0.3, 70, 100));
export const hodinStavby = (d: AutoD) => Math.max(1, Math.round((d.hodin || 6) / (1 + S.dov.mec / 80)));
export const cenaStavby = (d: AutoD): [string, number][] => d.stavba!.map(([i, n]) => [i, Math.max(1, Math.ceil(n * (um('mecLevne') ? 0.7 : 1)))]);
export function postavVozidlo(G: Hra, t: string): string {
  const d = AUT[t];
  if (d.kudy === 'koleje' && !naTrati(S.city)) return 'Tady nejsou koleje';
  for (const [i, n] of cenaStavby(d)) if (bezSverenych(i) < n) return `Chybí ${it(i).cs.toLowerCase()} ${n - bezSverenych(i)}×`;
  if (!odpracuj(G, hodinStavby(d) * 60, stranou(zKterych(), cenaStavby(d)))) return NEDODELAL;
  (S.auta ||= []).push({ id: novaIdA(), t, kde: odVlaku(S.city), st: stavPoStavbe(), nak: [], up: [] });
  cvic('mec', 80, 'stavba');
  stat('auta');
  zapis(d.ic, `${d.cs} je hotová. ${misto(S.city)!.cs}`.replace(/(vlak je) hotová/, '$1 hotový'));
  return 'ok';
}
/** Co se dá přidělat na auto. Vlaky se vylepšují po stupních (tuning.ts). */
export const vylPro = (a: Auto): VylD[] => vylVse(a).filter(v => !a.up.includes(v.id));
/** Všechno, co se na tohle auto dá přidělat, i to, co na něm už je. */
export const vylVse = (a: Auto): VylD[] => (jeStroj(a.t) ? [] : Object.values(VYL).filter(v => !v.ne?.includes(a.t)));
/** Kolik úprav se na auto vejde. */
export const MIST_VYL = 3;
export function vylepsiAuto(G: Hra, a: Auto, v: VylD): string {
  if (a.up.length >= MIST_VYL) return 'Víc než tři se tam nevejde';
  for (const [i, n] of v.c) if (bezSverenych(i) < n) return `Chybí ${it(i).cs.toLowerCase()}`;
  if (!odpracuj(G, 180, stranou(zKterych(), v.c))) return NEDODELAL;
  a.up.push(v.id);
  cvic('mec', 55, 'autoup');
  return 'ok';
}
/** Vraky stojící ve městě: v prvním vždycky jeden, jinde jak kde. */
export function vrakyTu(): Auto[] {
  const c = cityS();
  // ve vlaku žádné vraky nestojí: ukážou se, až hráč vystoupí do města
  if (naVlaku()) return [];
  if (!c.vraky) {
    c.vraky = 1;
    const r = rng(hash('vrak' + c.seed)),
      m = misto(c.id)!,
      L: string[] =
        c.seed === S.seed
          ? ['ural', 'ziguli', ...(naTrati(c.id) ? ['drezina'] : [])]
          : jeMale(c.id)
            ? (m as Male).typ === 'konvoj'
              ? ['zil', 'uaz']
              : r.ch(0.3)
                ? ['ural']
                : []
            : r.ch(0.55)
              ? [r.pick(['ziguli', 'uaz', m.pop > 2 ? 'zil' : 'ural'])]
              : [];
    // v nádraží zůstává, po čem nikdo nesáhl: tu a tam drezína a v jednom depu v kraji stará pára
    if (c.seed !== S.seed && naTrati(c.id)) {
      if (depo(m.kraj) === c.id) L.push('parni');
      else if (depoD(m.kraj) === c.id) L.push('vlak');
      else if (r.ch(0.3)) L.push(r.ch(0.35) ? 'motorova' : 'drezina');
    }
    for (const t of L) (S.auta ||= []).push({ id: novaIdA(), t, kde: c.id, st: 5, nak: [], up: [], vrak: 1 });
  }
  return ((S.auta || []) as Auto[]).filter(a => a.vrak && a.kde === c.id);
}
/** Vrak visí na laně jen tam, kde stojí i auto. Starší verze ho nechala za autem, které mezitím odjelo, a některé vraky zapsala
 * do vlaku místo do města, ve kterém vlak stál. Volá se při načtení. */
export function srovnejVlek() {
  const A = (S.auta || []) as Auto[];
  // zátaras uměl dřív na chvíli přestěhovat depo a stará pára pak v kraji nestála nikde. Komu chybí a žádný vrak ještě nespravil, tomu tam bude
  if (!S.stats.vraky && !A.some(a => a.t === 'parni' || a.lok?.some(l => l.t === 'parni'))) {
    const m = Object.keys(S.cities).find(id => S.cities[id].vraky && S.cities[id].seed !== S.seed && MESTO[id] && depo(MESTO[id].kraj) === id);
    if (m) (S.auta ||= []).push({ id: novaIdA(), t: 'parni', kde: m, st: 5, nak: [], up: [], vrak: 1 });
  }
  for (const a of A) if (jeVlak(a.kde || '')) a.kde = odVlaku(a.kde);
  for (const a of A) if (a.vlek && !A.some(b => b.id === a.vlek && b.kde === a.kde && !b.trasa)) delete a.vlek;
}
/** Přesune auto a s ním vrak na laně. Doma se vrak odpojí, jinde jede příště dál. Vrátí zprávu o něm. */
export function presunAuto(c: Cesta): string | undefined {
  if (!c.auto) return;
  if (jeSpoj(c.auto)) {
    // kolo, sáně a drezínu vezme zavazadlový vůz
    const L = veVoze();
    for (const a of L) {
      a.kde = c.kam;
      // i drezína vyložená u zátarasu ví, ze které strany přijela
      if (AUT[a.t].kudy === 'koleje') prijelK(a, c.pres);
    }
    return L.length ? `Vlakem s tebou ${L.length > 1 ? 'přijely' : 'přijela'}: ${L.map(a => AUT[a.t].cs.toLowerCase()).join(', ')}` : undefined;
  }
  const a = naLane(c.auto, c.auto.kde);
  c.auto.kde = c.kam;
  if (c.pres) for (const z of uklidiCestou(c.auto, c.pres)) uklidZatar(z.z);
  if (!a) return;
  a.kde = c.kam;
  if (!bydlim(c.kam)) return;
  delete a.vlek;
  return `${AUT[a.t].cs} je doma. Tady ho spravíš za míň dílů`;
}
export const vezeCo = (a: Auto) => a.nak.reduce((x, s) => x + objem(s.i) * s.n, 0);
export { cenaKoupe, CITIES, MESTO };

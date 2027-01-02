// Dvůr: volné stavění a výroba. Čistá logika bez grafiky, aby šla zkoušet i mimo prohlížeč.
// Pravidla jsou čtyři: stroj bere z pásu, který do něj VEDE; dává na pás, který od něj ZAČÍNÁ; stroje, které se dotýkají, si věci podají samy;
// potrubí spojí všechno, čeho se dotkne.
import { dodelej, naraz, type Kousky } from '../core/pokouskach';
import { rukyHal } from './obyvatele';
import { drzi, svych } from './dvory';
import { halaV, cenaStroje } from './vliv';
import {
  S,
  JEN_RUKOU,
  City,
  Mach,
  Belt,
  Hala,
  St,
  YardS,
  add,
  mk,
  kusy,
  zKrabic,
  has,
  volne,
  spend,
  it,
  um,
  mod,
  dayN,
  pribude,
  vyrobene
} from '../core/state';
import {
  STAVBY,
  Stavba,
  Rec,
  UZEL,
  V,
  GAP,
  DRAT,
  DOSAH,
  OPRAVNA,
  RUCNE,
  NABOJE,
  KULOMET,
  Def,
  AKU,
  STUPNE,
  HALA,
  TEZKE,
  PASY,
  JE_PAS,
  PODCHOD,
  TEKUTE,
  PALI,
  PALI_S,
  POTRUBI,
  MODULY,
  ROZHLAS,
  VOZY,
  VYKRESY,
  USTAV_MAX,
  PRESTAVBY,
  PLAT,
  VOZIK3,
  KONTEJNER,
  NAPLNO,
  TEPLARNA,
  LAZEN,
  KOMBAJN,
  REFLEKTOR
} from '../data/vyroba';
import { KRAJOVA } from '../data/krajove';
import { remesloK } from '../data/remesla';
import { STROJE, StrojKind } from '../world/stroje';
import { naKolejich } from '../world/trat-mesta';
import { propojDvory } from './ulicky';
import { podLedem } from '../world/estate';
import { PROPS, propBox } from '../world/props';
import { sezona } from '../world/sezona';
import type { Entry, Estate } from '../world/estate';
import type { P2 } from '../world/level';
import { barvy, cil, dohotov, pridejDavky, silaN } from './vyzkum';
import { Hodnoty, bezi, rozsvit, trida } from './rizeni';
export const DIR: P2[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0]
];
export type Stav = 'jede' | 'ceka' | 'plno' | 'rozbity' | 'vyber' | 'stoji' | 'porucha' | 'zima' | 'vypnuto';
/** Co na dvůr fouká, mrzne a teče. Nastavuje hra, aby šla logika zkoušet i bez ní. */
export interface Okoli {
  /** 0 bezvětří, 1 vichr */ vitr: number;
  T: number;
  /** řeka zamrzla */ led: boolean;
  /** leží sníh, který jde roztavit */ snih: boolean;
  /** 0 zima, 1 jaro, 2 léto, 3 podzim */ obd: number;
  /** pole je pod sněhem: v zimě všude, na Sibiři i na jaře */ spi?: boolean;
  /** na dvoře je nájezd */ najezd?: boolean;
  /** pole zalévá přehrada v kraji */ zavlaha?: boolean;
}
/** Síť drátů: kolik dává, kolik chce, a jak se dělí: první, běžní, co zbude. */
export interface Sit {
  have: number;
  need: number;
  sat: number;
  n: [number, number, number];
  s: [number, number, number];
  /** co by šlo přidat z akumulátorů a kolik se jich právě nabíjí */ aku: number;
  nab: number;
}
/** Je to vyzkoumané? */
export const umiStavet = (k: string) => {
  const v = STAVBY[k as Stavba]?.v;
  return !v || S.vyz.includes(v);
};
/** Klíč receptu: pořadí se výzkumem mění, tohle ne. Drží všechny vstupy, jinak by se dvě cesty k oceli spletly. */
/** Kolikrát rychleji jede mazlíček: jeden stroj na dvoře, o který se mechanik stará sám. */
export const mazlicek = (m: Mach) => (m.obl && um('mecTrikrat') ? 3 : 1);
export const rid = (r: Rec) => r.out + '<' + r.in.map(q => q[0]).join('<');
/** Recept podle klíče. Starší klíč zná jen první vstup: když mu jich odpovídá víc, rozhodne uložené pořadí. */
export function podleKlice(L: Rec[], co: string, n: number): Rec | undefined {
  const stary = (r?: Rec) => !!r && r.out + '<' + (r.in[0]?.[0] || '') === co;
  return L.find(r => rid(r) === co) || (stary(L[n]) ? L[n] : L.find(stary));
}
/** Stačí na recept výzkum? Stejně to vidí stroj i nápověda. */
export const znamRecept = (r: Rec) => (!r.v || S.vyz.includes(r.v)) && (!TEZKE.includes(r.out) || S.vyz.includes('tezke'));
/** Ve kterých obdobích v kraji něco roste: 1 jaro, 2 léto, 3 podzim. Stejně to pozná i stroj sám. */
export const kdyRoste = (kraj?: string) => [1, 2, 3].filter(o => sezona(kraj || 'sever', o).rost > 0);
/** „jen v létě“, „od jara do podzimu“. */
export const slovyRoste = (kraj?: string) => {
  const L = kdyRoste(kraj);
  return L.length > 2 ? 'od jara do podzimu' : L.length > 1 ? 'od léta do podzimu' : 'jen v létě';
};
/** Uzly sítě: sloupy a všechno, co proud dává. */
const zdroj = (k: string) => (STAVBY[k as Stavba]?.kw || 0) < 0;
const uzel = (k: string) => k === 'sloup' || zdroj(k);
/** Co topí palivem. */
const TOPI = new Set(['kotel', 'agregat', 'turbo', 'teplarna']);
/** Kdo svou surovinu pomalu ujídá, místo aby z ní něco vyrobil: `p` je u něj zbytek toho, co hoří nebo stojí na stole. */
export const HORI = new Set([...TOPI, 'cajovna', 'pochoden']);
/** Má smysl dělat z něj mazlíčka? Kotel dává proud a čajovna hosty podle svého, rychlejší být nemůžou. */
export const muzeMazlit = (k: string) => !!STAVBY[k as Stavba]?.recs && !TOPI.has(k) && k !== 'cajovna';
/** Komu písně z rozhlasu opravdu přidají: kdo vyrábí nebo zkoumá. Kotli je to jedno. */
export const slysiPisne = (k: string) => k === 'ustav' || (!!STAVBY[k as Stavba]?.recs && !HORI.has(k));
/** Kdo má plnou náruč různých věcí a rozdává, co zrovna drží. */
const NARUC = new Set(['prekladiste', 'kombajn']);
/** Co bere proud pořád, i když zrovna nic nedělá. */
const STALE = new Set(['delo', 'sirena', 'rozhlas', 'vozovna', 'stozar', 'velin', 'opravna']);
/** Co nic nevyrábí a neposílá dál. */
const TICHE = new Set([
  'sloup',
  'plot',
  'zed',
  'kulomet',
  'reflektor',
  'sklad',
  'kotel',
  'vetrnik',
  'agregat',
  'turbo',
  'vodni',
  'akumulator',
  'opravna',
  'vez',
  'delo',
  'sirena',
  'rozhlas',
  'vozovna',
  'teplarna',
  'pochoden',
  'cajovna',
  'stozar',
  'rampa',
  'velin'
]);
/** Co nejde řídit čidlem: stojí to samo od sebe, nebo se to vypnout nedá. */
const NERIDIT = new Set(['sloup', 'plot', 'zed', 'vez', 'sklad', 'kulomet', 'vetrnik', 'vodni', 'potrubi', 'velin']);
export const jdeRidit = (k: string) => !NERIDIT.has(k);
/** Co se dá vozíkem naložit, i když to nemá recept. */
export const TEZBA = new Set(['rypadlo', 'vrt', 'hlubina']);
export const ZABRANY = new Set(['plot', 'zed']);
/** Kam má vozík co vozit. */
export const vozimeK = (k: string) => !!STAVBY[k as Stavba]?.recs || ['kulomet', 'ustav', 'kombajn'].includes(k);
export const key = (x: number, z: number) => z * 1000 + x;
/** Kolik krabiček věci je ve skladu a jak se z něj berou: náboje jsou po pěti až šesti. */
const kus = (i: string) => it(i).stack || 1;
/** Kusů v jedné krabičce: dvůr počítá krabičky, hráči se všude ukazují kusy. */
export const vKrabici = kus;
export const skl = (i: string) => Math.floor(has(S.store, i) / kus(i));
/** Má hala ve skladu na celou další dávku? */
/** Kolik kusů smí ze skladu vzít stroj: co si hráč nechává, to zůstane na stavění. Pod nulou = zásoba se teprve doplňuje. */
export const proStroje = (c: City, L: St[], i: string) => svych(L, i) - (c.min?.[i] || 0) * kus(i);
/** Zásoba, kterou si hráč nechává, je pod hranicí: napřed se doplní ona. */
export const doplnuje = (c: City, L: St[], i: string) => !!c.min?.[i] && svych(L, i) / kus(i) < c.min[i] - 1 + 1e-6;
export const maNaDavku = (c: City, L: St[], R: Rec) => R.in.every(([i, n]) => proStroje(c, L, i) >= n * kus(i));
/** Kolikátá v pořadí si hala naposled vzala materiál (město|vchod): když ho je málo, střídají se. */
const halaBrala = new Map<string, number>();
let brani = 0;
export const halaVzala = (c: City, k: string) => void halaBrala.set(c.id + '|' + k, ++brani);
const kdyBrala = (c: City, k: string) => halaBrala.get(c.id + '|' + k) || 0;
/** Haly v pořadí, v jakém mají brát: napřed ta, která čeká nejdéle. */
export const poradiHal = (c: City): [string, Hala][] => Object.entries(c.haly || {}).sort((a, b) => kdyBrala(c, a[0]) - kdyBrala(c, b[0]));
/** Proč stroj čeká, když té věci doma pár kusů je: nechává ji hráči. */
export const setri = (c: City, i: string): string => {
  const z = drzi(S.store, i),
    n = c.min?.[i] || 0,
    jm = () => `Šetří ${it({ i, n: 1 }).cs.toLowerCase()}: máš ${has(S.store, i)}`;
  if ((!z && !n) || proStroje(c, S.store, i) >= kus(i)) return '';
  return jm() + (z ? `, ${z} je na zakázku` : '') + (n ? `, necháváš si ${n * kus(i)}` : '');
};
/** Vozík: 0 stojí ve vozovně, 1 veze, 2 vrací se. */
export interface Vuz {
  st: 0 | 1 | 2;
  c: P2[];
  s: number;
  i: string;
  n: number;
  zi: string;
  zn: number;
  m?: Mach;
}
/** Kus potrubí: co v něm teče, kolik toho je a koho se dotýká. */
export interface Trubky {
  c: number[];
  co: string;
  q: number;
  max: number;
  m: Mach[];
  rr: number;
  /** co z něj někdo chce: do prázdného potrubí nesmí nic jiného */ ch: Set<string>;
}
/** Co se stalo za deset vteřin: vyrobeno, spotřebováno, do skladu a ze skladu, dávky výzkumu, proud, kouř. */
export interface Kybl {
  t: number;
  m: Record<string, number>;
  u: Record<string, number>;
  s: Record<string, number>;
  v: number;
  kw: number;
  kn: number;
  d: number;
}
export const KYBL = 10;
/** Za kolik sekund se průměruje vytížení stroje. */
const PRUMER = 30;
/** Stavy, které netrvají jen mezi dvěma várkami. */
/** Bez receptů, ale taky jen podávají: výdej, výhybka, překladiště. Ostatní bez receptů (sloup, sklad, věž) mění stav doopravdy. */
const TECE = new Set<string>(['vydej', 'vyhybka', 'prekladiste']);
const HNED = new Set<Stav>(['rozbity', 'porucha', 'vypnuto', 'vyber', 'zima']);
export const kybl = (): Kybl => ({ t: 0, m: {}, u: {}, s: {}, v: 0, kw: 0, kn: 0, d: 0 });
/** Co si stroj pamatuje jen za běhu. */
/** Čím se hnojí, první je na řadě první, a na kolik várek jedna dávka stačí. */
export const HNOJIVA = ['ledek', 'sira'];
const HNOJ_VAREK = 6;
/** Kolik kusů jedné věci se vejde do bedny u stroje. */
export const BEDNA = 20;
interface Rt {
  st: Stav;
  miss: string;
  net: number;
  sat: number;
  outs: (Belt | Mach)[];
  /** kterým směrem je který výstup */ od: number[];
  rr: number;
  /** výdej: kdy si naposled vzal věc ze zásob */ bral: number;
  t: number;
  cool: number;
  /** recept, pro které číslo a pro kolik výzkumů platí */ R?: Rec;
  Rn: number;
  Rv: number;
  /** potrubí, kterých se dotýká */ tr: Trubky[];
  /** rozhlasy v dosahu a kolik zrovna přidávají */ rb: Mach[];
  b: number;
  /** stálý násobek rychlosti: stupeň, moduly, výzkum, ložisko */ k: number;
  /** jakou část času pracuje, 0 až 1: průměr za poslední půlminutu, u nového stroje za dobu, co stojí */ use: number;
  /** z čeho se to počítá: kolik sekund z každých pěti pracoval, naposled rozdělaných pět */ ko: number[];
  kt: number;
  /** co se ještě nezapočítalo: kolik sekund uběhlo a kolik z nich pracoval */ pd: number;
  pj: number;
  /** kolik sekund v kuse nepracuje */ sto: number;
  /** jakou část času stál a proč: 'ceka:uhli' → 0,3 */ du: Record<string, number>;
  /** Co se o stroji ukazuje. Mezi dvěma várkami každý na chvíli zaváhá, a to nikoho nezajímá: tady je jen to, co trvá. */
  us: Stav;
  um: string;
  /** pracuje, ale s přestávkami; us a um pak říkají, na co čeká */ uv: boolean;
  /** čidla říkají, že teď běžet nemá */ vyp?: boolean;
  /** co se před strojem vyhazuje, protože to nemá kam jít, a ještě kolik sekund se o tom mluví */ vyh?: [string, number];
  /** vozovna: vozíky, koho obslouží, kudy se kam jede */ vz?: Vuz[];
  kol?: { m: Mach; d: number; c: P2[] }[];
  /** kolik hotového u stroje vozíky viděly naposled a od kdy se to nehnulo */ vy?: [number, number];
  pv?: number;
  /** sousedé, kteří si vezmou vedlejší produkt */ bo?: Mach[];
  /** výhybka: pásy, které do ní vedou */ vst?: Belt[];
  /** kombajn: pole, která obslouží; pole: kombajn, který k němu jezdí */ pol?: Mach[];
  kom?: Mach[];
}
/** Starý vrak, který tu po někom zbyl a hráč na něj ještě nesáhl. */
const cizi = (o: Mach) => o.hp <= 0 && o.nv == null && (!!o.kv || o.k === 'rypadlo');
/** Co všechno zbude z rozebraného stroje: jeho cena, stupně, moduly, přestavby i to, co v něm leželo. `r` = na co je nastavený. */
export function vRozebranem(o: Mach, r?: Rec): [string, number][] {
  const L: [string, number][] = cenaStroje(o.k as Stavba, o.sl).map(c => [c[0], c[1]]);
  // ve starém vraku chybí přesně to, co by stála jeho oprava: rozebrat ho a postavit znovu vyjde nastejno
  if (cizi(o)) {
    let jine = 0;
    for (const [i, n] of (o.kv && Object.values(KRAJOVA).find(k => k.vrak === o.k)?.dil) || ([['soucastky', 2]] as [string, number][])) {
      const q = L.find(q => q[0] === i);
      if (q) q[1] = Math.max(0, q[1] - n);
      else jine += n;
    }
    // co v ceně není, to nejde vrátit: chybí místo toho stejně kusů toho, čeho je ve stroji nejvíc
    const q = L.reduce((a, b) => (b[1] > a[1] ? b : a));
    q[1] = Math.max(0, q[1] - jine);
  }
  for (let l = 1; l <= (o.lv || 0); l++) for (const c of STUPNE[l].cena) L.push([c[0], c[1]]);
  for (const q of [o.in, o.bed || {}]) for (const [i, n] of Object.entries(q || {})) if (n > 0) L.push([i, Math.floor(n)]);
  for (const i of o.mo || []) L.push([i, 1]);
  for (let n = VOZY.zaklad; n < (o.voz || 0); n++) for (const c of VOZY.cena) L.push([c[0], c[1]]);
  if (o.out > 0 && r?.out) L.push([r.out, o.out]);
  // rozdělaná várka i dávka výkresů se vrátí celá
  // u rampy je hotová věc až start: dokud se chystá, je celý náklad pořád tady
  if (o.p > 0 && r && (r.out || o.k === 'rampa')) for (const [i, n] of r.in) L.push([i, n]);
  if (o.p > 0 && o.vy && UZEL[o.vy]) for (const i of barvy(UZEL[o.vy])) L.push([i, 1]);
  if (o.f && o.out > 0) L.push([o.f, o.out]);
  if (o.ob && r?.b) L.push([r.b[0], o.ob]);
  if (r?.z) L.push(...r.z);
  for (const [i, n] of o.pri || []) L.push([i, n]);
  for (const p of PRESTAVBY) if (o.pr?.[p.id]) L.push([p.i, o.pr[p.id]!]);
  return L.filter(q => q[1] > 0);
}
/** Čím je kulomet nabitý, po kusech. Starší hry si pamatovaly jen součet: co v nich není zapsané, to jsou devítky. */
export function nabito(m: Pick<Mach, 'am' | 'nb'>): [string, number][] {
  const o: Record<string, number> = { ...m.nb },
    z = Math.floor(m.am || 0) - Object.values(o).reduce((a, n) => a + n, 0);
  if (z > 0) o.naboje9 = (o.naboje9 || 0) + z;
  return Object.entries(o).filter(q => q[1] > 0);
}
/** Přidá do kulometu náboje po kusech. */
export function nabij(m: Mach, i: string, n: number) {
  m.nb = Object.fromEntries(nabito(m));
  m.nb[i] = (m.nb[i] || 0) + n;
  m.am = (m.am || 0) + n;
}
/** Kulomet vystřílel n ran. Napřed jdou devítky, náboje do pušek až nakonec. */
export function vystrel(m: Mach, n: number) {
  const o = Object.fromEntries(nabito(m));
  m.am = Math.max(0, (m.am || 0) - n);
  for (const i of ['naboje9', 'naboje12', 'naboje762']) {
    const k = Math.min(n, o[i] || 0);
    n -= k;
    if (!(o[i] -= k)) delete o[i];
  }
  m.nb = o;
}
/** Rozebere stroj do skladu i s náboji, které nevystřílel. Vrátí, kolik kusů čeho přibylo. */
export function rozeberStroj(o: Mach, r?: Rec, navic: [string, number][] = []): [string, number][] {
  const L = [...vRozebranem(o, r), ...navic],
    N = o.k === 'kulomet' ? nabito(o) : [];
  for (const [i, n] of L) pribude(S.store, i, n);
  for (const [i, n] of N) add(S.store, kusy(i, n));
  return [...L.map(([i, n]) => [i, zKrabic(i, n)] as [string, number]), ...N];
}
/** Kolik stroj vydrží. Opancéřovaný víc. */
export function vydrzStroje(m: Pick<Mach, 'k' | 'pr'>): number {
  const d: Def = STAVBY[m.k as Stavba]!;
  return d.hp * (d.cat === 'obrana' && S.vyz.includes('pancir') ? 2 : 1) * (m.pr?.pl ? PLAT : 1);
}
/** Co stojí oprava stroje. Svářečka z `Ls` ušetří polovinu materiálu a kdo umí něco z ničeho, ten druhou polovinu. */
export function cenaOpravyStroje(c: City, m: Mach, Ls: St[][]): [string, number][] {
  const l = 1 - m.hp / vydrzStroje(m);
  if (l <= 0) return [];
  if (m.kv && m.hp <= 0)
    return (KRAJOVA[c.kraj || '']?.dil || [['soucastky', 2]]).map(([i, n]) => [i, Math.max(1, Math.ceil(n * (um('mecLevne') ? 0.5 : 1)))]);
  if (m.k === 'plot') return [['prkna', 1]];
  // šikovným rukám stačí míň materiálu
  const ruce = 1 / (1 + mod('oprava') / 100),
    sv = (Ls.some(L => has(L, 'svarecka') > 0) ? 0.5 : 1) * (um('mecLevne') ? 0.5 : 1);
  if (m.k === 'zed') return [['cihly', Math.max(1, Math.ceil(l * 6 * ruce * (um('mecLevne') ? 0.5 : 1)))]];
  return m.hp <= 0 ? [['soucastky', Math.max(1, Math.ceil(2 * sv))]] : [['srot', Math.max(1, Math.ceil(l * 5 * sv * ruce))]];
}
/** Opravář ve dvoře: napřed co stojí, pak co je jen potlučené, a jen z materiálu, který tam doopravdy je. Vrátí, kolik strojů spravil. */
export function spravStroje(c: City, L: St[], n: number, Ls: St[][] = [L]): number {
  const P = planOprav(c, L, n, Ls);
  for (const [m, C] of P) {
    for (const [i, q] of C) spend([L], i, q);
    m.hp = vydrzStroje(m);
    m.nv ??= 0;
    m.oh = 0;
  }
  return P.length;
}
/** Které stroje by `n` oprav spravilo a za co. Nic neudělá, jen to řekne předem. */
export function planOprav(c: City, L: St[], n: number, Ls: St[][] = [L]): [Mach, [string, number][]][] {
  const o: [Mach, [string, number][]][] = [],
    pryc: Record<string, number> = {},
    M = rozbite(c).sort((a, b) => (a.hp > 0 ? 1 : 0) - (b.hp > 0 ? 1 : 0));
  for (const m of M) {
    if (o.length >= n) break;
    const C = cenaOpravyStroje(c, m, Ls);
    if (!C.every(([i, q]) => has(L, i) - (pryc[i] || 0) >= q)) continue;
    for (const [i, q] of C) pryc[i] = (pryc[i] || 0) + q;
    o.push([m, C]);
  }
  return o;
}
/** Co je na dvoře potlučené nebo rozbité. */
export const rozbite = (c: City): Mach[] => (c.yard?.m || []).filter(m => m.hp < vydrzStroje(m));
/** Jak daleko od dveří se smí stavět: u domova a u ovládnutého vchodu. Dál jen tam, kam to má ze všech dveří nejblíž hráč. */
export const DVUR_DOMA = 34,
  DVUR_VCHOD = 22;
const NEJBLIZ = new WeakMap<Estate, { n: number; m: Int16Array }>();
/** Ke kterým dveřím to je z každého místa nejblíž: číslo vchodu, -1 = okraj mapy. */
function nejblizMapa(E: Estate): Int16Array {
  const ma = NEJBLIZ.get(E);
  if (ma?.n === E.entries.length) return ma.m;
  const m = new Int16Array(E.w * E.h).fill(-1),
    D = new Float32Array(E.w * E.h).fill(1e9);
  E.entries.forEach(({ out: [ox, oz] }, i) => {
    for (let z = 1; z < E.h - 1; z++)
      for (let x = 1; x < E.w - 1; x++) {
        const d = (x - ox) ** 2 + (z - oz) ** 2,
          k = z * E.w + x;
        if (d < D[k]) ((D[k] = d), (m[k] = i));
      }
  });
  NEJBLIZ.set(E, { n: E.entries.length, m });
  return m;
}
/** Čí dveře rozhodují o tom, komu místo patří. */
export const nejblizDvere = (E: Estate, x: number, z: number): Entry | undefined => E.entries[nejblizMapa(E)[z * E.w + x] ?? -1];
/** Kam sahá dvůr, když hráči patří vchod `e`. */
export const dosahDveri =
  (E: Estate, e: Entry, dum: boolean) =>
  (x: number, z: number): boolean =>
    Math.hypot(x - e.out[0], z - e.out[1]) <= (dum ? DVUR_DOMA : DVUR_VCHOD) || nejblizDvere(E, x, z) === e;
/** Vešlo by se k haldě rypadlo, kdyby hráči patřilo všechno, kde platí `moje`? Harampádí se před stavbou uklidí, dům, koleje a voda ne. */
export function mistoProRypadlo(E: Estate, h: { x: number; z: number }, moje: (x: number, z: number) => boolean): boolean {
  const { w, d } = STROJE.rypadlo,
    zed = (x: number, z: number) =>
      E.blds.some(b => x >= b.x && z >= b.z && x < b.x + (b.dir ? b.D : b.L) && z < b.z + (b.dir ? b.L : b.D)) ||
      E.heaps.some(q => x >= q.x && x < q.x + 3 && z >= q.z && z < q.z + 3),
    jde = (X: number, Z: number) => {
      for (let z = Z; z < Z + d; z++)
        for (let x = X; x < X + w; x++)
          if (x < 1 || z < 1 || x >= E.w - 1 || z >= E.h - 1 || !moje(x, z) || naKolejich(E, x, z) || podLedem(E, x, z) || zed(x, z)) return false;
      return true;
    };
  for (let i = -1; i < 3; i++) if (jde(h.x - w, h.z + i) || jde(h.x + 3, h.z + i) || jde(h.x + i, h.z - d) || jde(h.x + i, h.z + 3)) return true;
  return false;
}
export class Yard {
  y: YardS;
  at = new Map<number, Mach | Belt>();
  at2 = new Map<number, Belt>();
  /** kolik sekund už dvůr jede, od chvíle, co se postavil */ private cas = 0;
  /** potrubí: dlaždice → kus */ tr = new Map<number, Trubky>();
  trub: Trubky[] = [];
  rt = new Map<Mach, Rt>();
  private vydeje: Mach[] = [];
  ord: Belt[] = [];
  nx = new Map<Belt, Belt | Mach | null>();
  /** jak dlouhý je díl pásu: podchod víc než jednu dlaždici */ ln = new Map<Belt, number>();
  wires: [number, number, number, number][] = [];
  nets: Sit[] = [];
  ver = 0;
  sver = 0;
  zone: Uint8Array;
  heaps: { k: StrojKind; x: number; z: number; q?: number; dil?: 1 }[];
  /** pásy a stroje, které dávají rovnou do skladu */ private doS = new Map<Mach, (Belt | Mach)[]>();
  moved = 0;
  night = false;
  env: Okoli = { vitr: 0.5, T: -12, led: false, snih: true, obd: 0 };
  /** kolik proudu berou haly a z které sítě */ halaNet = new Map<string, number>();
  /** posledních patnáct minut po deseti vteřinách */ kyb: Kybl[] = [kybl()];
  /** má se po kroku přepočítat mřížka? */ znovu = false;
  /** které signály svítí, bit po bitu */ svit = 0;
  /** svítí velín? Bez něj jsou signály zhasnuté */ velin = false;
  /** signál se právě rozsvítil a má se ohlásit. Nastavuje hra. */ hlasSig?: (s: number) => void;
  /** co překáží samo od sebe, bez strojů; nastavuje hra */ pevne: Uint8Array | null = null;
  constructor(
    public c: City,
    public E: Estate
  ) {
    this.y = c.yard ||= { m: [], b: [], n: 1, wave: 0, made: {} };
    // co vozíky vezly, když se hra zavřela, je zpátky doma
    for (const [i, n, hotove] of this.y.nv || []) {
      // hotové zboží, které se do skladu nevešlo, čeká dál u vrat
      const m = hotove ? Math.max(0, Math.min(n, Math.floor(this.misto(i, this.cap()) + 1e-6))) : n;
      if (m > 0) vyrobene(S.store, i, m);
      if (n > m) this.uVrat.push([i, n - m]);
    }
    this.y.nv = undefined;
    this.zone = new Uint8Array(E.w * E.h);
    this.heaps = E.heaps;
    this.setZone();
    this.index();
    // a co teklo v potrubí, teče dál
    for (const [k, i, n] of this.y.tq || []) {
      const t = this.tr.get(k);
      if (t && !t.q) [t.co, t.q] = [i, n];
      else add(S.store, mk(i, n));
    }
    this.y.tq = undefined;
  }
  get kw() {
    return this.nets.reduce((a, n) => a + n.have, 0);
  }
  get kwNeed() {
    return this.nets.reduce((a, n) => a + n.need, 0);
  }
  /** Kolik proudu zbude pro město. Každá síť zvlášť: co chybí na druhém konci dvora, to sem bez drátu nikdo nevezme. */
  get prebytek() {
    return this.nets.reduce((a, n) => a + Math.max(0, n.have - n.need), 0);
  }
  /** Už se od posledního přepojení drátů změřilo, kolik kde teče? */ mereno = false;
  def(k: string): Def {
    return STAVBY[k as Stavba]!;
  }
  size(k: string, r = 0): P2 {
    if (JE_PAS(k) || k === 'podchod' || k === 'potrubi') return [1, 1];
    const d = STROJE[k as StrojKind];
    return r % 2 ? [d.d, d.w] : [d.w, d.d];
  }
  /** Kam všude jde stavět: kolem domova, kolem ovládnutých vchodů, na místech, kam to odjinud není blíž, a v uličkách mezi nimi. */
  setZone() {
    const { E, c } = this,
      Z = this.zone.fill(0),
      dvere: P2[] = [],
      svoje = new Set<number>();
    for (const [i, e] of E.entries.entries()) {
      const home = e.b === c.base.b && e.sec === c.base.sec,
        mine = c.houses[e.b + '/' + e.sec]?.mine;
      if (!home && !mine) continue;
      svoje.add(i);
      const R = home ? DVUR_DOMA : DVUR_VCHOD,
        [ox, oz] = e.out;
      if (home) dvere.unshift(e.out);
      else dvere.push(e.out);
      for (let z = Math.max(1, oz - R); z < Math.min(E.h - 1, oz + R); z++)
        for (let x = Math.max(1, ox - R); x < Math.min(E.w - 1, ox + R); x++) if (Math.hypot(x - ox, z - oz) <= R) Z[z * E.w + x] = 1;
    }
    const N = nejblizMapa(E);
    for (let k = 0; k < Z.length; k++) if (svoje.has(N[k])) Z[k] = 1;
    propojDvory(c, E, Z, dvere);
    for (const e of E.entries)
      for (const [x, z] of e.tiles)
        for (let a = 0; a < 2; a++)
          for (let b = -1; b < 2; b++) {
            const X = e.side === 'W' ? x + a : x + b,
              W = e.side === 'W' ? z + b : z + a;
            if (E.lvl.in(X, W)) Z[W * E.w + X] = 0;
          }
    this.ver++;
  }
  inZone(x: number, z: number) {
    return x >= 0 && z >= 0 && x < this.E.w && z < this.E.h && !!this.zone[z * this.E.w + x];
  }
  isBelt(o: any): o is Belt {
    return !!o && 'its' in o;
  }
  cells(m: { k: string; x: number; z: number; r: number }): P2[] {
    const [w, d] = this.size(m.k, m.r),
      o: P2[] = [];
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) o.push([m.x + x, m.z + z]);
    return o;
  }
  mid(m: { k: string; x: number; z: number; r: number }): P2 {
    const [w, d] = this.size(m.k, m.r);
    return [m.x + w / 2, m.z + d / 2];
  }
  mach(x: number, z: number) {
    const o = this.at.get(key(x, z));
    return o && !this.isBelt(o) ? o : null;
  }
  belt(x: number, z: number) {
    const o = this.at.get(key(x, z));
    return this.isBelt(o) ? o : null;
  }
  /** Halda, které se tahle plocha dotýká. */
  heapBy(cs: P2[]) {
    return (
      this.heaps.find(h =>
        cs.some(([x, z]) => (x >= h.x - 1 && x <= h.x + 3 && z >= h.z && z < h.z + 3) || (z >= h.z - 1 && z <= h.z + 3 && x >= h.x && x < h.x + 3))
      ) || null
    );
  }
  recs(m: { k: string; x: number; z: number; r: number }): Rec[] {
    const L = this.def(m.k).recs || [];
    if (m.k === 'rypadlo') {
      const h = this.heapBy(this.cells(m));
      return h ? L.filter(r => r.h === h.k) : [];
    }
    return this.umim(L);
  }
  /** Recepty, které jdou v tomhle kraji a na které stačí výzkum. */
  umim(L: Rec[]): Rec[] {
    return L.filter(r => (!r.kr || r.kr.includes(this.c.kraj || '')) && znamRecept(r));
  }
  /** Stojí kolo u vody? */
  uVody(cs: P2[]) {
    return (this.E.voda || []).some(([x0, z0, x1, z1]) => cs.some(([x, z]) => x >= x0 - 2 && x <= x1 + 1 && z >= z0 - 2 && z <= z1 + 1));
  }
  /** Co recept na tomhle dvoře opravdu chce: pole v kraji s hotovou přehradou vodu nepotřebuje. */
  vstupyR(k: string, r?: Rec): [string, number][] {
    const L = (r?.in || []) as [string, number][];
    return k === 'pole' && this.env.zavlaha ? L.filter(([i]) => i !== 'voda') : L;
  }
  /** Co se do stroje opravdu nosí. */
  vstupy(m: Mach): [string, number][] {
    return this.vstupyR(m.k, this.rec(m));
  }
  /** Co stroj dělá. Číslo receptu platí, dokud nepřibude výzkum; pak ho drží klíč. */
  rec(m: Mach): Rec | undefined {
    const r = this.rt.get(m),
      v = S.vyz.length;
    if (r && r.Rn === m.rec && r.Rv === v) return r.R;
    const L = this.recs(m);
    let x = m.co && (!r || r.Rn < 0 || r.Rn === m.rec) ? podleKlice(L, m.co, m.rec) : undefined;
    x ||= L[m.rec];
    if (x) {
      m.rec = L.indexOf(x);
      m.co = rid(x);
    }
    if (r) {
      r.R = x;
      r.Rn = m.rec;
      r.Rv = v;
    }
    return x;
  }
  /** Přepne výrobek; co už je uvnitř a nehodí se, vrátí domů. */
  vyber(m: Mach, n: number) {
    m.rec = n;
    m.co = undefined;
    this.rec(m);
  }
  // ——— stavění ———
  /** Proč sem tohle nejde ('' = jde). */
  why(
    k: Stavba,
    x: number,
    z: number,
    r = 0,
    free: (x: number, z: number) => boolean = () => true,
    /** co tu stojí, se před stavbou uklidí */ pryc: (x: number, z: number) => boolean = () => false,
    /** stroj, který se jen otáčí nebo posouvá: jeho staré místo je volné */ krome?: Mach
  ): string {
    const L = this.E.lvl,
      // auto nepřekáží, to si přeparkuje samo
      S0 = this.pevne || L.solid,
      pas = JE_PAS(k) || k === 'podchod',
      cs = this.cells({ k, x, z, r }),
      [w, d] = this.size(k, r);
    for (const [a, b] of cs) {
      if (!this.inZone(a, b)) return 'Mimo tvůj dvůr';
      if (naKolejich(this.E, a, b)) return 'Tudy jezdí vlaky';
      // led na jaře zmizí a s ním by zmizel i sklad; zatopená ulice je jen po kotníky
      if (!krome && podLedem(this.E, a, b)) return this.E.led ? 'Pod ledem je voda' : 'Tady je voda';
      if (!krome && k === 'pole' && this.E.roads.some(q => a + 0.5 > q[0] && a + 0.5 < q[2] && b + 0.5 > q[1] && b + 0.5 < q[3]))
        return 'Na silnici nic neporoste';
      const o = this.at.get(key(a, b));
      if (krome && o === krome) continue;
      if (o && (krome || !this.isBelt(o))) return 'Tady už něco stojí';
      if (!o && S0[L.i(a, b)] && !pryc(a, b)) return 'Překáží';
      if (!pas && k !== 'potrubi' && !free(a, b)) return 'Někdo tu stojí';
    }
    if (k === 'rypadlo' && !this.heapBy(cs)) return 'Musí stát hned u haldy';
    if (k === 'vodni' && !this.uVody(cs)) return this.E.voda?.length ? 'Musí stát hned u vody' : 'Tady není řeka';
    if (k === 'pole' && !kdyRoste(this.c.kraj).length) return 'Tady sníh neroztaje ani v létě';
    if (!this.pevna(k)) return '';
    if (!krome) return this.zavre(cs, [w, d]);
    // průchod se zkouší s uvolněným starým místem
    const B = this.pruchody().B,
      st = this.cells(krome)
        .map(c => L.i(...c))
        .filter(i => B[i]);
    for (const i of st) B[i] = 0;
    const ne = this.zavre(cs, [w, d]);
    for (const i of st) B[i] = 1;
    return ne;
  }
  // ——— průchod: stroji se nesmí obestavět vchod ani hráč ———
  /** Kde hráč venku stojí; nastavuje hra. */ ja: () => P2 | null = () => null;
  /** Dlaždice pod auty; nastavuje hra. */ vozy3d: () => number[] = () => [];
  private pru: { ver: string; z: Uint8Array | null; B: Uint8Array; T: Uint8Array; hl: Uint8Array; od: number } | null = null;
  /** Stroj, kterým se neprojde. Vlastními zábranami hráč projde. */
  private pevna(k: string) {
    return this.def(k).solid && !ZABRANY.has(k as StrojKind);
  }
  /** Kde kolem dvora mohou být škvíry: 1 = stroj, 2 = věc na ulici nebo halda. Mezi zábranami škvíra není, ty drží. */
  skviry(): Uint8Array {
    const L = this.E.lvl,
      T = new Uint8Array(L.solid.length),
      dej = (x: number, z: number, v: number) => void (L.in(x, z) && (T[L.i(x, z)] = v));
    for (const p of this.E.props) {
      if (p.off || !PROPS[p.k].solid) continue;
      const q = propBox(p);
      for (let z = q.z; z < q.z + q.h; z++) for (let x = q.x; x < q.x + q.w; x++) dej(x, z, 2);
    }
    for (const q of this.E.heaps) for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) dej(q.x + x, q.z + z, 2);
    for (const m of this.y.m) if (this.pevna(m.k)) for (const [x, z] of this.cells(m)) dej(x, z, 1);
    return T;
  }
  /** Kam se dá z políčka dojít, když je plné to, co je v B. T = kde se dá protáhnout šikmo přes roh. */
  private rozlij(B: Uint8Array, T: Uint8Array, od: number, D = new Uint8Array(B.length)): number[] {
    const { w, h } = this.E.lvl,
      Q = [od],
      roh = (c: number, dx: number, dz: number) => {
        const a = c + dx,
          b = c + dz * w,
          n = b + dx;
        if (T[b] && (T[a] | T[b]) & 1 && B[a] && B[b] && !B[n] && !D[n]) ((D[n] = 1), Q.push(n));
      };
    D[od] = 1;
    for (let i = 0; i < Q.length; i++) {
      const c = Q[i],
        x = c % w;
      if (x && !B[c - 1] && !D[c - 1]) ((D[c - 1] = 1), Q.push(c - 1));
      if (x < w - 1 && !B[c + 1] && !D[c + 1]) ((D[c + 1] = 1), Q.push(c + 1));
      if (c >= w && !B[c - w] && !D[c - w]) ((D[c - w] = 1), Q.push(c - w));
      if (c < w * (h - 1) && !B[c + w] && !D[c + w]) ((D[c + w] = 1), Q.push(c + w));
      for (let s = -1; s < 2; s += 2) {
        if (s < 0 ? !x : x === w - 1) continue;
        if (!T[c + s]) continue;
        if (c >= w) roh(c, s, -1);
        if (c < w * (h - 1)) roh(c, s, 1);
      }
    }
    return Q;
  }
  /** Co stojí v cestě a který kus země je „venku“: ten největší. */
  private pruchody() {
    const z = this.pevne,
      A = this.vozy3d(),
      ver = [this.ver, A.length, A[0]].join();
    if (this.pru?.ver === ver && this.pru.z === z) return this.pru;
    const L = this.E.lvl,
      T = this.skviry(),
      B = (z || L.solid).slice();
    for (const i of A) B[i] = 1;
    for (const m of this.y.m) if (this.pevna(m.k)) for (const [x, y] of this.cells(m)) B[L.i(x, y)] = 1;
    const vse = new Uint8Array(B.length);
    let n: number[] = [];
    for (let i = 0; i < B.length; i++) {
      if (B[i] || vse[i]) continue;
      const Q = this.rozlij(B, T, i, vse);
      if (Q.length > n.length) n = Q;
    }
    const hl = new Uint8Array(B.length),
      en = this.E.entries.find(e => e.b === this.c.base.b && e.sec === this.c.base.sec),
      [a, b] = en?.out || [0, 0];
    let od = -1,
      dal = -1;
    for (const c of n) {
      hl[c] = 1;
      const q = Math.hypot((c % L.w) - a, Math.floor(c / L.w) - b);
      if (q > dal) {
        dal = q;
        od = c;
      }
    }
    return (this.pru = { ver, z, B, T, hl, od });
  }
  /** Stojí tohle políčko odříznuté od ulice? Stává se jen ve starších hrách, dnes takhle stavět nejde. */
  odriznuto(p: P2): boolean {
    const P = this.pruchody(),
      i = this.E.lvl.i(...p);
    return P.od >= 0 && !P.B[i] && !P.hl[i];
  }
  /** Odřízla by nová stavba od ulice vchod, nebo hráče? wd = je to obdélník a takhle velký. */
  zavre(cs: P2[], wd?: P2): string {
    const L = this.E.lvl,
      P = this.pruchody();
    if (P.od < 0) return '';
    if (wd) {
      // rychlá zkouška: když je volno kolem dokola v jednom kuse, nic se odříznout nemůže
      const [x, z] = cs[0],
        [w, d] = wd,
        K: P2[] = [];
      for (let i = -1; i <= w; i++) K.push([x + i, z - 1]);
      for (let i = 0; i <= d; i++) K.push([x + w, z + i]);
      for (let i = w - 1; i >= -1; i--) K.push([x + i, z + d]);
      for (let i = d - 1; i >= 0; i--) K.push([x - 1, z + i]);
      const V = K.map(([a, b]) => L.in(a, b) && !P.B[L.i(a, b)]);
      if (V.filter((v, i) => v && !V[(i + V.length - 1) % V.length]).length < 2) return '';
    }
    const N = cs.map(c => L.i(...c)).filter(i => !P.B[i] && i !== P.od);
    if (!N.length) return '';
    const byl = N.map(i => P.T[i]);
    for (const i of N) P.B[i] = P.T[i] = 1;
    const D = new Uint8Array(P.B.length);
    this.rozlij(P.B, P.T, P.od, D);
    N.forEach((i, j) => ((P.B[i] = 0), (P.T[i] = byl[j])));
    const pryc = (p: P2 | null) => !!p && L.in(...p) && !!P.hl[L.i(...p)] && !D[L.i(...p)];
    if (this.E.entries.some(e => pryc(e.out))) return 'Zastavíš si cestu ke vchodu';
    return pryc(this.ja()) ? 'Zavřeš se mezi stroji' : '';
  }
  put(k: StrojKind, x: number, z: number, r = 0, o: Partial<Mach> = {}): Mach {
    dodelej();
    for (const [a, b] of this.cells({ k, x, z, r })) {
      this.take(a, b);
      this.trubkaPryc(a, b);
    }
    const m: Mach = { id: this.y.n++, k, x, z, r, hp: this.hpMax(o.pr ? { k, pr: o.pr } : k), rec: 0, in: {}, out: 0, p: 0, ...o };
    if (k === 'kulomet') m.am ??= 0;
    if (k === 'vozovna') m.voz ??= VOZY.zaklad;
    this.y.m.push(m);
    this.index();
    return m;
  }
  /** Položí díl pásu. Přes cizí pás kolmo = křížení, věci jedou rovně dál. Rychlejší pás starý vylepší, podchod ho nahradí. */
  lay(x: number, z: number, d: number, cross = false, l: 0 | 1 | 2 = 0, u?: 1 | 2): boolean {
    const k = key(x, z),
      o = this.at.get(k),
      novy = (x2?: 1): Belt => ({ x, z, d, its: [], ...(x2 && { x2 }), ...(l && { l }), ...(u && { u }) }),
      stupen = (b: Belt) => {
        if (l) b.l = l;
        else delete b.l;
      },
      // co na novém dílu nemá kudy jet, skončí ve skladu, stejně jako když se pás rozebere
      slozit = (L: Belt['its']) => L.forEach(i => add(S.store, mk(i[0], 1)));
    if (o && !this.isBelt(o)) return false;
    if (this.isBelt(o)) {
      const q = this.at2.get(k);
      if (u || (o.u && o.d !== d)) {
        // vjezd a výjezd nahradí, co tu leželo
        slozit([...o.its, ...(q?.its || [])]);
        this.y.b = this.y.b.filter(b => b !== o && b !== q);
        this.y.b.push(novy());
      } else if (o.u) stupen(o);
      else if (cross && o.d % 2 !== d % 2) {
        if (q) {
          q.d = d;
          slozit(q.its.filter(i => i[2] !== d));
          q.its = q.its.filter(i => i[2] === d);
          stupen(q);
        } else {
          o.x2 = 1;
          slozit(o.its.filter(i => i[2] !== o.d));
          o.its = o.its.filter(i => i[2] === o.d);
          this.y.b.push(novy(1));
        }
      } else {
        const c = q && q.d % 2 === d % 2 ? q : o;
        c.d = d;
        stupen(c);
      }
    } else this.y.b.push(novy());
    this.index();
    return true;
  }
  /** Potrubí: samostatná vrstva, smí vést i pod pásem. */
  trubka(x: number, z: number): boolean {
    const k = key(x, z),
      o = this.at.get(k),
      L = (this.y.tr ||= []);
    if ((o && !this.isBelt(o)) || L.includes(k)) return false;
    L.push(k);
    this.index();
    return true;
  }
  trubkaPryc(x: number, z: number): boolean {
    const n = this.y.tr?.indexOf(key(x, z)) ?? -1;
    if (n < 0) return false;
    this.y.tr!.splice(n, 1);
    add(S.store, mk('srot', 2));
    this.index();
    return true;
  }
  /** Za kolik je díl pásu, který tu leží. */
  cenaPasu(b: { l?: 1 | 2; u?: 1 | 2 }): [string, number][] {
    if (b.u) {
      const c: [string, number][] = b.u === 1 ? [['srot', 2], ['soucastky', 1]] : [['srot', 2]]; // prettier-ignore
      if (b.l) c.push(...(cenaStroje(b.l === 1 ? 'pas2' : 'pas3') as [string, number][]));
      return c;
    }
    return cenaStroje(b.l === 2 ? 'pas3' : b.l === 1 ? 'pas2' : 'pas') as [string, number][];
  }
  /** Rozebere, co na dlaždici stojí, a vrátí materiál. */
  /** tise = mřížka se přepočítá až potom, když se bere celý dvůr najednou */
  take(x: number, z: number, tise = false): { k: string; back: [string, number][] } | null {
    dodelej();
    const k = key(x, z),
      o = this.at.get(k);
    if (!o) return null;
    let back: [string, number][] = [];
    if (this.isBelt(o)) {
      const q = this.at2.get(k),
        // když se bere celý dvůr, mřížka se ještě nepřepočítala: co už je pryč, se podruhé nevrátí
        all = (q ? [o, q] : [o]).filter(b => this.y.b.includes(b));
      if (!all.length) return null;
      for (const b of all) {
        back.push(...this.cenaPasu(b));
        for (const i of b.its) back.push([i[0], 1]);
      }
      for (const [i, n] of back) if (n > 0) add(S.store, mk(i, n));
      back = back.map(([i, n]) => [i, zKrabic(i, n)]);
      this.y.b = this.y.b.filter(b => !all.includes(b));
    } else {
      if (!this.y.m.includes(o)) return null;
      const veze: [string, number][] = [];
      for (const v of this.rt.get(o)?.vz || []) {
        if (v.n) veze.push([v.i, v.n]);
        if (v.zn) veze.push([v.zi, v.zn]);
      }
      back = rozeberStroj(o, this.rec(o), veze);
      this.y.m = this.y.m.filter(m => m !== o);
      this.rt.delete(o);
    }
    if (!tise) this.index();
    return { k: this.isBelt(o) ? 'pas' : o.k, back: back.filter(b => b[1] > 0) };
  }
  /** Přepočítá mřížku, směr pásů, sousedy, potrubí a elektrickou síť. */
  index() {
    const { y } = this;
    this.at.clear();
    this.at2.clear();
    for (const b of y.b) {
      const k = key(b.x, b.z);
      if (this.at.has(k)) this.at2.set(k, b);
      else this.at.set(k, b);
    }
    for (const m of y.m) for (const [x, z] of this.cells(m)) this.at.set(key(x, z), m);
    this.vydeje = y.m.filter(m => m.k === 'vydej');
    this.nx.clear();
    this.ln.clear();
    this.memo.clear();
    this.vedou.clear();
    this.trat.clear();
    for (const b of y.b) this.nx.set(b, this.ahead(b));
    const seen = new Set<Belt>();
    this.ord = [];
    for (const s of y.b) {
      const st: Belt[] = [];
      let b: Belt | null = s;
      while (b && !seen.has(b)) {
        seen.add(b);
        st.push(b);
        const n: Belt | Mach | null = this.nx.get(b) || null;
        b = this.isBelt(n) ? n : null;
      }
      while (st.length) this.ord.push(st.pop()!);
    }
    this.fixOrd();
    this.potrubi();
    const RB = y.m.filter(m => m.k === 'rozhlas' && m.hp > 0).map(m => ({ m, p: this.mid(m) }));
    for (const m of y.m) {
      const o = this.rt.get(m),
        [outs, od] = this.vystupy(m),
        p = this.mid(m),
        cs = this.cells(m),
        tr = new Set<Trubky>();
      if (this.trub.length)
        for (const [x, z] of cs)
          for (const [a, b] of DIR) {
            const t = this.tr.get(key(x + a, z + b));
            if (t) tr.add(t);
          }
      const r: Rt = {
        st: o?.st || 'ceka',
        miss: '',
        net: -1,
        sat: 0,
        outs,
        od,
        rr: o?.rr || 0,
        bral: o?.bral ?? -1,
        t: o?.t || 0,
        cool: o?.cool || 0,
        Rn: o ? o.Rn : -1,
        Rv: o ? o.Rv : -1,
        R: o?.R,
        tr: [...tr],
        rb: !slysiPisne(m.k)
          ? []
          : RB.filter(q => q.m !== m && Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) <= ROZHLAS.r + this.pulka(m.k)).map(q => q.m),
        b: 0,
        k: 1,
        use: o?.use || 0,
        ko: o?.ko || [0],
        kt: o?.kt || 0,
        pd: o?.pd || 0,
        pj: o?.pj || 0,
        sto: o?.sto || 0,
        du: o?.du || {},
        us: o?.us || 'jede',
        um: o?.um || '',
        uv: o?.uv || false,
        vyp: o?.vyp,
        vz: o?.vz
      };
      this.rt.set(m, r);
      r.k = this.tempoStale(m);
      for (const t of tr) t.m.push(m);
    }
    for (const m of y.m) {
      const r = this.rt.get(m)!,
        b = this.rec(m)?.b;
      if (b) r.bo = this.near(m).map(q => q.o).filter((q): q is Mach => !this.isBelt(q) && (q.k === 'sklad' || (q.k !== 'vyhybka' && this.takes(q, b[0], new Set()) > 0))); // prettier-ignore
      if (m.k !== 'kombajn' || m.hp <= 0) continue;
      const [x, z] = this.mid(m);
      r.pol = y.m.filter(q => {
        const p = q.k === 'pole' && this.mid(q);
        return p && Math.hypot(p[0] - x, p[1] - z) <= KOMBAJN.r;
      });
      for (const q of r.pol) (this.rt.get(q)!.kom ||= []).push(m);
    }
    this.vozovny = y.m.filter(m => m.k === 'vozovna');
    this.doS.clear();
    const dava = (n: Belt | Mach | null, z: Belt | Mach) => {
      if (n && !this.isBelt(n) && n.k === 'sklad') this.doS.set(n, [...(this.doS.get(n) || []), z]);
    };
    for (const [b, n] of this.nx) dava(n, b);
    for (const [m, r] of this.rt) for (const n of r.outs) dava(n, m);
    this.flow();
    this.grid();
    this.kap = this.cap();
    this.ver++;
    this.sver++;
  }
  /** Spojí dlaždice potrubí do kusů. Co v nich teklo, teče dál. */
  private potrubi() {
    const L = this.y.tr || [],
      byl = new Map<number, [string, number]>();
    // po celých kusech: ze zbytků po dělení by se při každém přepočtu něco ztratilo
    for (const t of this.trub)
      if (t.q > 0) {
        const n = t.c.length;
        t.c.forEach((k, i) => byl.set(k, [t.co, Math.floor(t.q / n) + (i < t.q % n ? 1 : 0)]));
      }
    this.tr.clear();
    this.trub = [];
    const mam = new Set(L);
    for (const k0 of L) {
      if (this.tr.has(k0)) continue;
      const t: Trubky = { c: [], co: '', q: 0, max: 0, m: [], rr: 0, ch: new Set() },
        Q = [k0];
      this.tr.set(k0, t);
      while (Q.length) {
        const k = Q.pop()!;
        t.c.push(k);
        for (const [a, b] of DIR) {
          const n = k + b * 1000 + a;
          if (mam.has(n) && !this.tr.has(n)) {
            this.tr.set(n, t);
            Q.push(n);
          }
        }
      }
      t.max = t.c.length * POTRUBI + 6;
      const co = new Map<string, number>();
      for (const k of t.c) {
        const b = byl.get(k);
        if (b) co.set(b[0], (co.get(b[0]) || 0) + b[1]);
      }
      // když se spojí dvě různé, zůstane ta, které je víc, a ta druhá se vrátí do skladu
      for (const [i, n] of co) if (n > t.q) [t.co, t.q] = [i, n];
      for (const [i, n] of co) if (n > 0 && i !== t.co) add(S.store, mk(i, n));
      this.trub.push(t);
    }
    // co bylo v rozebraném kusu
    for (const [k, [i, n]] of byl) if (n > 0 && !this.tr.has(k)) add(S.store, mk(i, n));
  }
  /** O kolik tu jede druh stroje rychleji, protože tím město žije. Zdroje nejedou rychleji, ty dají víc proudu. */
  remeslo(k: string) {
    return zdroj(k) ? 0 : remesloK(this.c.id, k);
  }
  /** Stálý násobek rychlosti: stupeň, moduly, výzkum bez konce, řemeslo města, vydatnost ložiska. */
  tempoStale(m: Mach): number {
    if (!this.def(m.k).recs && m.k !== 'ustav') return STUPNE[m.lv || 0].k;
    let t = (m.dor ? NAPLNO.t : 1) + silaN('n_tempo') + this.remeslo(m.k);
    for (const i of m.mo || []) t += MODULY[i]?.t || 0;
    if (TEZBA.has(m.k)) t += silaN('n_tezba');
    return STUPNE[m.lv || 0].k * Math.max(0.2, t) * (m.k === 'rypadlo' ? this.heapBy(this.cells(m))?.q || 1 : 1);
  }
  /** Kolikrát rychleji než nový stroj na plný proud. */
  tempo(m: Mach): number {
    const r = this.rt.get(m);
    return r ? r.k * (1 + r.b) : 1;
  }
  /** Kolik kusů navíc dají moduly na každý vyrobený. */
  navic = (m: Mach) => (m.mo || []).reduce((a, i) => a + (MODULY[i]?.v || 0), 0);
  /** Kouř jednoho stroje, když jede. */
  dym(m: Mach): number {
    const d = this.def(m.k).kour || 0;
    return (
      d &&
      Math.max(0.1, 1 + (m.mo || []).reduce((a, i) => a + (MODULY[i]?.kour || 0), 0)) *
        d *
        (m.dor ? NAPLNO.kour : 1) *
        (S.vyz.includes('filtry') ? 0.5 : 1)
    );
  }
  /** Co všechno může po kterém pásu přijet. Podle toho se pozná smíšený pás. */
  src = new Map<Belt, Set<string>>();
  private flow() {
    this.src.clear();
    this.prijede.clear();
    // kdo co dostává sám: po pásu nebo od souseda. Vozíky sem to pak nevozí
    const dej = (m: Mach, i: string) => {
      let s = this.prijede.get(m);
      if (!s) this.prijede.set(m, (s = new Set()));
      s.add(i);
    };
    const Q: [Belt, string][] = [],
      add = (b: Belt, i: string) => {
        let s = this.src.get(b);
        if (!s) this.src.set(b, (s = new Set()));
        if (!s.has(i)) {
          s.add(i);
          Q.push([b, i]);
        }
      };
    /** Co přijelo k výhybce, jede dál všemi směry, které to pustí. */
    const rozdel = (n: Mach, i: string) => {
      const r = this.rt.get(n)!;
      r.outs.forEach((q, j) => {
        if (!this.pusti(n, r.od[j], i)) return;
        if (!this.isBelt(q)) dej(q, i);
        else if (this.leads(q, i) >= 0) add(q, i);
      });
    };
    for (const m of this.y.m) {
      const r = this.rt.get(m)!,
        L = NARUC.has(m.k) ? this.naruc(m, r) : [m.k === 'vydej' ? m.f : this.rec(m)?.out];
      for (const i of L)
        if (i)
          for (const q of r.outs)
            if (this.isBelt(q)) add(q, i);
            else if (q.k === 'vyhybka') (dej(q, i), rozdel(q, i));
    }
    while (Q.length) {
      const [b, i] = Q.pop()!,
        n = this.nx.get(b);
      if (!n) continue;
      if (this.isBelt(n)) add(n, i);
      else if (n.k === 'vyhybka') rozdel(n, i);
    }
    for (const [b, n] of this.nx)
      if (n && !this.isBelt(n)) {
        for (const i of this.src.get(b) || []) dej(n, i);
        if (n.k === 'vyhybka') (this.rt.get(n)!.vst ||= []).push(b);
      }
    for (const m of this.y.m) {
      const i = m.k === 'vydej' ? m.f : m.k === 'ustav' ? undefined : this.rec(m)?.out;
      if (i) for (const q of this.rt.get(m)!.outs) if (!this.isBelt(q)) dej(q, i);
      const b = this.rec(m)?.b;
      if (b) for (const q of this.rt.get(m)!.bo || []) dej(q, b[0]);
    }
    // co z potrubí kdo chce a někdo jiný mu to dává: podle toho se prázdné naplní tím pravým
    for (const t of this.trub) {
      t.ch.clear();
      for (const m of t.m) for (const i of this.tekuteVstupy(m)) if (t.m.some(q => q !== m && this.dava(q, i))) t.ch.add(i);
    }
  }
  /** Jestli ze stroje může téct zrovna tohle. */
  private dava(m: Mach, i: string): boolean {
    if (m.k === 'vydej') return m.f === i;
    const R = this.rec(m);
    return !!R && (R.out === i || R.b?.[0] === i);
  }
  /** Co tekutého stroj bere. */
  private tekuteVstupy(m: Mach): string[] {
    if (m.k === 'kombajn') return ['voda'];
    if (m.k === 'sklad' || m.k === 'vyhybka' || m.k === 'vydej') return [];
    return this.vstupy(m)
      .map(q => q[0])
      .filter(i => TEKUTE.includes(i));
  }
  /** Co všechno může z překladiště nebo kombajnu vylézt na pás. */
  private naruc(m: Mach, r: Rt): string[] {
    const L = (m.pri || []).map(q => q[0]);
    if (m.k === 'prekladiste') L.push(this.rec(m)?.out || '');
    for (const p of r.pol || []) L.push(this.rec(p)?.out || '');
    return [...new Set(L)];
  }
  private prijede = new Map<Mach, Set<string>>();
  /** Kterými směry výhybka opravdu něco posílá: pás nebo stroj, který tam býval, už nic nevyhrazuje. */
  private vedou = new Map<Mach, number[]>();
  smeryV(m: Mach): number[] {
    let L = this.vedou.get(m);
    if (!L) this.vedou.set(m, (L = this.vystupy(m)[1]));
    return L;
  }
  /** Pustí výhybka věc tímhle směrem? Co má kde vyhrazeno, jinam nesmí. */
  pusti(m: Mach, d: number, i: string): boolean {
    if (!m.vf) return true;
    const f = m.vf[d];
    if (f) return f === i;
    for (const k of this.smeryV(m)) if (m.vf[k] === i) return false;
    return true;
  }
  /** Co k výhybce přijíždí a žádný směr to nepustí: na tom se pás před ní zastaví. */
  private zavreno(m: Mach, r: Rt): string {
    for (const b of m.vf ? r.vst || [] : []) {
      const i = b.its[0]?.[1] >= 1 - 1e-6 ? b.its[0][0] : '';
      if (i && !r.od.some(d => this.pusti(m, d, i))) return i;
    }
    return '';
  }
  /** Co může k výhybce přijet, po pásu i rovnou ze stroje vedle: podle toho se nabízí třídění. */
  prijizdi = (m: Mach): string[] => [...(this.prijede.get(m) || [])];
  /** Veze už ten pás stroji na konci dost téhle věci? Výhybka pak pustí radši něco jiného. */
  private enough(b: Belt, i: string) {
    let c = b,
      n = 0;
    for (let g = 0; g < 80; g++) {
      for (const q of c.its) if (q[0] === i) n++;
      const x = this.nx.get(c);
      if (!x) return false;
      if (this.isBelt(x)) {
        c = x;
        continue;
      }
      const r = this.rec(x),
        k = r && r.in.length > 1 && r.in.find(q => q[0] === i);
      return !!k && (x.in[i] || 0) + n >= Math.max(4, k[1] * 3);
    }
    return false;
  }
  /** Celý pás od téhle dlaždice až ke stroji na konci: kolik se na něj vejde a jestli po něm jede směs. */
  private trat = new Map<Belt, { L: Belt[]; m: Mach | null; kap: number; mix: boolean }>();
  private kudy(b: Belt) {
    let t = this.trat.get(b);
    if (t) return t;
    const L = [b],
      S1 = new Set(L);
    let m: Mach | null = null,
      kap = this.ln.get(b) || 1;
    for (let x = this.nx.get(b); x; x = this.nx.get(x)) {
      if (!this.isBelt(x)) {
        m = x;
        break;
      }
      if (S1.has(x)) break;
      L.push(x);
      S1.add(x);
      kap += this.ln.get(x) || 1;
    }
    this.trat.set(b, (t = { L, m, kap: kap / GAP, mix: (this.src.get(L[L.length - 1])?.size || 0) > 1 }));
    return t;
  }
  /**
   * Na smíšený pás se podává jen to, co se na konci ještě hodí: každá věc smí zabrat svůj díl podle receptu a zbude místo pro ostatní.
   * Kdo vozí víc, počká, a na pásu se nic nehromadí ani nezahazuje.
   */
  private dost(b: Belt, i: string, zas?: 1): boolean {
    const t = this.kudy(b),
      m = t.m;
    if (!t.mix || !m) return false;
    if (m.k === 'sklad') return !this.maMisto(i) && !this.odvoz(i, zas);
    const R = this.rec(m),
      k = R?.in.find(q => q[0] === i);
    if (!k || R!.in.length < 2) return false;
    let n = (m.in[i] || 0) + (m.bed?.[i] || 0);
    for (const c of t.L) for (const q of c.its) if (q[0] === i) n++;
    return n >= this.strop(m, k[1]) + (0.6 * t.kap * k[1]) / R!.in.reduce((a, q) => a + q[1], 0);
  }
  /** Končí pás ve skladu? Výhybka mu dává až přebytek. */
  private spare(q: Belt | Mach) {
    let c: Belt | Mach | null = q;
    for (let g = 0; g < 80 && c && this.isBelt(c); g++) c = this.nx.get(c) || null;
    return !c || (!this.isBelt(c) && c.k === 'sklad');
  }
  /** Pásy se zpracují od konce, aby se věci nerozjížděly. */
  private fixOrd() {
    const pos = new Map(this.ord.map((b, i) => [b, i])),
      done = new Set<Belt>(),
      o: Belt[] = [];
    const go = (b: Belt) => {
      const st: Belt[] = [b];
      while (st.length) {
        const c = st[st.length - 1],
          n = this.nx.get(c);
        if (this.isBelt(n) && !done.has(n) && !st.includes(n) && pos.has(n)) {
          st.push(n);
          continue;
        }
        st.pop();
        if (!done.has(c)) {
          done.add(c);
          o.push(c);
        }
      }
    };
    for (const b of this.y.b) if (!done.has(b)) go(b);
    this.ord = o;
  }
  private ahead(b: Belt): Belt | Mach | null {
    const [dx, dz] = DIR[b.d];
    if (b.u === 1) {
      // vjezd hledá nejbližší výjezd ve stejném směru
      for (let n = 1; n <= PODCHOD + 1; n++) {
        const q = this.at.get(key(b.x + dx * n, b.z + dz * n));
        if (!this.isBelt(q) || !q.u || q.d !== b.d) continue;
        if (q.u === 1) return null;
        this.ln.set(b, n);
        return q;
      }
      return null;
    }
    const x = b.x + dx,
      z = b.z + dz,
      o = this.at.get(key(x, z));
    if (!o) return null;
    if (!this.isBelt(o)) return o;
    if (o.x2) {
      const q = this.at2.get(key(x, z));
      return o.d % 2 === b.d % 2 ? (o.d === b.d ? o : null) : q && q.d === b.d ? q : null;
    }
    // do výjezdu zezadu nejde, tam je stěna
    return (o.d + 2) % 4 === b.d || (o.u === 2 && o.d === b.d) ? null : o;
  }
  /**
   * Jak rychlý bude podchod, který z dlaždice povede směrem `d`: podle pásu, který do něj opravdu ústí, nebo podle toho, který
   * tudy vedl stejným směrem a podchod ho nahradí. Cizí pás vedle do toho nemluví.
   */
  rychlostPodchodu(x: number, z: number, d: number): 0 | 1 | 2 {
    let l = 0;
    for (let s = 0; s < 4; s++) {
      if ((s + 2) % 4 === d) continue;
      const k = key(x - DIR[s][0], z - DIR[s][1]),
        o = this.at.get(k);
      if (!this.isBelt(o)) continue;
      for (const b of [o, this.at2.get(k)]) if (b && b.d === s && b.u !== 1) l = Math.max(l, b.l || 0);
    }
    const tu = this.belt(x, z);
    return (l || (tu?.d === d && tu.l) || 0) as 0 | 1 | 2;
  }
  /** Kolik podchod stojí celý, oba konce. */
  cenaPodchodu(l: 0 | 1 | 2): [string, number][] {
    const c = new Map<string, number>();
    for (const u of [1, 2] as const) for (const [i, n] of this.cenaPasu({ l: l || undefined, u })) c.set(i, (c.get(i) || 0) + n);
    return [...c];
  }
  /** Najde podchod svůj protějšek? */
  spojeny(b: Belt): boolean {
    if (b.u === 1) return !!this.nx.get(b);
    for (const [q, n] of this.nx) if (n === b && q.u === 1) return true;
    return false;
  }
  /** Kam pás nakonec vede: 1 = věc tam chtějí, 0 = nikam (otevřený konec), −1 = tam ji nechtějí. */
  leads(b: Belt, i: string, seen = new Set<Belt | Mach>()): number {
    const top = !seen.size,
      c0 = this.memo.get(b)?.get(i);
    if (c0 != null) return c0;
    let c = b,
      v = 0;
    for (;;) {
      if (seen.has(c)) break;
      seen.add(c);
      const n = this.nx.get(c);
      if (!n) break;
      if (this.isBelt(n)) {
        c = n;
        continue;
      }
      v = this.takes(n, i, seen);
      break;
    }
    if (top) {
      let m = this.memo.get(b);
      if (!m) this.memo.set(b, (m = new Map()));
      m.set(i, v);
    }
    return v;
  }
  private memo = new Map<Belt, Map<string, number>>();
  private takes(m: Mach, i: string, seen: Set<Belt | Mach>): number {
    if (m.k === 'sklad') return 1;
    if (m.k === 'kulomet') return NABOJE[i] ? 1 : -1;
    if (m.k === 'ustav') return VYKRESY.includes(i) ? 1 : -1;
    if (m.k === 'kombajn') return i === 'voda' ? 1 : -1;
    if (m.k === 'pochoden') return PALI.includes(i) ? 1 : -1;
    if (m.k === 'vyhybka') {
      if (seen.has(m)) return 0;
      seen.add(m);
      let v = -1;
      for (const q of this.near(m)) {
        if (!this.pusti(m, q.d, i)) continue;
        const w = this.isBelt(q.o)
          ? q.o.d === q.d || !this.fed(q.o)
            ? this.leads(q.o, i, seen)
            : -1
          : q.o.k === 'vyhybka'
            ? -1
            : this.takes(q.o, i, seen);
        v = Math.max(v, w);
      }
      return v;
    }
    return this.vstupy(m).some(q => q[0] === i) ? 1 : -1;
  }
  /** Sousedé stroje po hranách: d = směr od stroje ven. */
  private near(m: Mach) {
    const o: { o: Belt | Mach; d: number }[] = [],
      cs = this.cells(m);
    for (const [x, z] of cs)
      DIR.forEach(([a, b], d) => {
        for (const q of [this.at.get(key(x + a, z + b)), this.at2.get(key(x + a, z + b))])
          if (q && q !== m && !o.some(e => e.o === q) && !(this.isBelt(q) && (q.d === (d + 2) % 4 || (q.u === 2 && q.d === d)))) o.push({ o: q, d });
      });
    return o;
  }
  /** Vede do pásu něco? Pás, do kterého nic nevede, u stroje začíná. */
  private fed(b: Belt) {
    if (b.u === 2) return true;
    for (let d = 0; d < 4; d++) {
      if ((d + 2) % 4 === b.d) continue;
      for (const q of [this.at.get(key(b.x - DIR[d][0], b.z - DIR[d][1])), this.at2.get(key(b.x - DIR[d][0], b.z - DIR[d][1]))])
        if (this.isBelt(q) && q.d === d && this.nx.get(q) === b) return true;
    }
    return false;
  }
  /** Kam stroj dává hotové věci: na pás, který u něj začíná, na pás kolem, pokud vede někam, kde to chtějí, a rovnou sousednímu stroji. */
  private vystupy(m: Mach): [(Belt | Mach)[], number[]] {
    if (TICHE.has(m.k)) return [[], []];
    if (m.k === 'ustav') {
      const N = this.near(m).filter(q => !this.isBelt(q.o) && q.o.k === 'ustav');
      return [N.map(q => q.o), N.map(q => q.d)];
    }
    const i = m.k === 'vydej' ? m.f : m.k === 'vyhybka' || NARUC.has(m.k) ? '' : this.rec(m)?.out,
      B: Belt[] = [],
      M: Mach[] = [],
      Bd: number[] = [],
      Md: number[] = [];
    if (i == null) return [[], []];
    for (const { o: q, d } of this.near(m)) {
      if (this.isBelt(q)) {
        if (q.d === d || (!q.x2 && !this.fed(q)) || (i && m.k !== 'vydej' && !q.x2 && this.leads(q, i) > 0)) {
          B.push(q);
          Bd.push(d);
        }
      } else if (
        q.k === 'sklad'
          ? m.k !== 'vydej'
          : q.k === 'vyhybka'
            ? m.k !== 'vyhybka'
            : i
              ? this.takes(q, i, new Set()) > 0
              : !!this.def(q.k).recs || q.k === 'kulomet' || q.k === 'ustav'
      ) {
        M.push(q);
        Md.push(d);
      }
    }
    return [
      [...B, ...M],
      [...Bd, ...Md]
    ];
  }
  /** Má hotová věc kudy pryč? */
  maKam = (r: Rt, i: string) => r.outs.length > 0 || (r.tr.length > 0 && TEKUTE.includes(i));
  // ——— elektřina ———
  /** O kolik dřív než ve středu stroje drát i písnička končí: podle delší strany, aby ho pouhé otočení nikdy neodpojilo. */
  pulka(k: string) {
    return Math.max(...this.size(k, 0)) / 2;
  }
  /** Zdroj nebo sloup, ze kterého stroj se středem [x, z] dostane proud. Náhled při stavění i hotová síť se ptají tady. */
  uzelPro(k: string, x: number, z: number, N = this.y.m.filter(m => uzel(m.k) && m.hp > 0)): Mach | undefined {
    const hs = this.pulka(k);
    let u: Mach | undefined,
      bd = DOSAH;
    for (const q of N) {
      const [a, c] = this.mid(q),
        d = Math.hypot(a - x, c - z) - hs - (zdroj(q.k) ? 1 : 0.5);
      if (d < bd) ((bd = d), (u = q));
    }
    return u;
  }
  private grid() {
    const N = this.y.m.filter(m => uzel(m.k) && m.hp > 0),
      P = N.map(m => this.mid(m)),
      par = N.map((_, i) => i),
      f = (i: number): number => (par[i] === i ? i : (par[i] = f(par[i]))),
      E: [number, number, number][] = [];
    this.wires = [];
    for (let i = 0; i < N.length; i++)
      for (let j = i + 1; j < N.length; j++) {
        const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
        if (d <= DRAT && !(zdroj(N[i].k) && zdroj(N[j].k) && d > 4)) E.push([d, i, j]);
      }
    E.sort((a, b) => a[0] - b[0]);
    for (const [, i, j] of E)
      if (f(i) !== f(j)) {
        par[f(i)] = f(j);
        this.wires.push([N[i].id, N[j].id, 0, 0]);
      }
    const id = new Map<number, number>();
    this.nets = [];
    this.mereno = false;
    N.forEach((_, i) => {
      const r = f(i);
      if (!id.has(r)) {
        id.set(r, this.nets.length);
        this.nets.push({ have: 0, need: 0, sat: 0, n: [0, 0, 0], s: [0, 0, 0], aku: 0, nab: 0 });
      }
    });
    for (const m of this.y.m) {
      const kw = this.def(m.k).kw,
        i0 = N.indexOf(m);
      const r = this.rt.get(m)!;
      if (i0 >= 0) {
        r.net = id.get(f(i0))!;
        continue;
      }
      if (!kw) continue;
      const u = this.uzelPro(m.k, ...this.mid(m), N),
        b = u ? N.indexOf(u) : -1;
      if (b >= 0) {
        r.net = id.get(f(b))!;
        this.wires.push([N[b].id, m.id, 1, 0]);
      }
    }
    // hala bere proud z nejbližšího sloupu u svého vchodu
    this.halaNet.clear();
    for (const k of Object.keys(this.c.haly || {})) {
      const e = this.vchod(k);
      let b = -1,
        bd = 11;
      if (e)
        P.forEach(([a, c], i) => {
          const d = Math.hypot(a - e[0], c - e[1]);
          if (d < bd) {
            bd = d;
            b = i;
          }
        });
      this.halaNet.set(k, b >= 0 ? id.get(f(b))! : -1);
    }
  }
  /** Místo před vchodem 'dům/vchod'. */
  vchod(k: string): P2 | null {
    const [b, s] = k.split('/').map(Number);
    return this.E.entries.find(e => e.b === b && e.sec === s)?.out || null;
  }
  // ——— zdroje a jejich slabiny ———
  /** Kolik by zdroj dal právě teď. Kotli dojde uhlí, větrníku vítr, kolu tekoucí voda, agregátu teplo. */
  vykon(m: Mach, /** jako by ho čidlo nedrželo vypnutý */ zapnuty = false): number {
    const kw = Math.round(-(this.def(m.k).kw || 0) * (1 + remesloK(this.c.id, m.k))),
      E = this.env,
      l = STUPNE[m.lv || 0];
    if (m.hp <= 0 || m.po || (!zapnuty && this.rt.get(m)?.vyp)) return 0;
    // hoří jen vybrané palivo, zbytek jiného v kotli nehřeje
    const pal = this.rec(m)?.in[0]?.[0],
      hori = m.p > 0 || (!!pal && (m.in[pal] || 0) >= 1);
    const plyn = m.dor ? NAPLNO.t : 1;
    if (m.k === 'kotel' || m.k === 'turbo' || m.k === 'teplarna') return hori ? kw * plyn : 0;
    if (m.k === 'agregat') return (hori ? kw * plyn : 0) * (E.T < -28 && !S.vyz.includes('izolace') ? 0.4 : 1);
    if (m.k === 'vetrnik') return Math.round(kw * l.k * Math.max(0, Math.min(1, (E.vitr - 0.12) * 1.35)));
    if (m.k === 'vodni') return E.led ? 0 : Math.round(kw * [0.6, 1.2, 0.9, 1][E.obd]);
    return 0;
  }
  /** Příkon stroje: stupeň a moduly přidají, úspora ubere. Každý vozík navíc chce svoje. */
  kwOf(m: Mach) {
    const kw = this.def(m.k).kw || 0;
    if (kw <= 0) return kw;
    if (m.dob && m.p > 0) return m.dob;
    let k = 1;
    for (const i of m.mo || []) k += MODULY[i]?.kw || 0;
    return (kw + Math.max(0, (m.voz || 0) - VOZY.zaklad) * 4) * STUPNE[m.lv || 0].kw * Math.max(0.2, k) * 0.95 ** (silaN('n_uspora') * 20);
  }
  /** Kdo dostane proud první: při nájezdu obrana, jinak jak si hráč řekl. */
  private bojuje = false;
  trida(m: Mach) {
    return trida(m.pt, this.def(m.k).cat === 'obrana', m.k === 'velin', this.bojuje);
  }
  tridaH = (h: Hala) => trida(h.pt, false, false, this.bojuje);
  /** Kolik z proudu, co chce, stroj opravdu dostane: 0 až 1. */
  satM(m: Mach): number {
    const n = this.rt.get(m)?.net ?? -1;
    return n >= 0 ? this.nets[n].s[this.trida(m)] : 0;
  }
  /** Kolik proudu by stroj dostal, kdyby se teď rozjel. Kdo stojí, ten se do odběru nepočítá, a sám by si připadal zásobený i z jednoho kilowattu. */
  satKdyby(m: Mach, kw = this.kwOf(m)): number {
    const r = this.rt.get(m),
      N = r && r.net >= 0 ? this.nets[r.net] : null;
    if (!N) return 0;
    const byl = r!.st === 'jede' ? this.kwOf(m) : 0;
    if (byl === kw) return this.satM(m);
    const t = this.trida(m),
      // nabíjení akumulátorů počká na každého, kdo proud opravdu chce
      n = (q: number) => N.n[q] - (q === 2 ? N.nab : 0);
    let zb = N.have + N.aku;
    for (let q = 0; q < t; q++) zb -= n(q);
    return Math.max(0, Math.min(1, zb / (n(t) - byl + kw)));
  }
  /** Dosvítí tenhle reflektor na ten kulomet? Měří se od středu ke středu, stejně jako kruh při stavění. */
  dosviti(q: Mach, m: Mach): boolean {
    const [x, z] = this.mid(q),
      [a, b] = this.mid(m);
    return Math.hypot(x - a, z - b) <= REFLEKTOR.r + 1e-6;
  }
  /**
   * Které stroje pojedou, až v noci přijdou. Do té doby může být den a klid, a čidla do té chvíle drží vypnuté i zdroje a
   * spotřebiče. Proto se počítá celá síť, jak bude vypadat při nájezdu: kdo bude vyrábět, kdo si řekne o proud a kdo ho dostane.
   */
  poplach(): Set<Mach> {
    const jede = new Set<Mach>(),
      stav = (m: Mach) => this.rt.get(m)!,
      A = this.y.m.filter(m => m.hp > 0 && this.rt.has(m)),
      prednost = this.y.obr !== 0 && S.vyz.includes('prednost'),
      tr = (m: Mach) => trida(m.pt, this.def(m.k).cat === 'obrana', m.k === 'velin', prednost),
      // čidla a signály si pamatují, co řekla: tady se jen zkouší, tak na kopii
      zkus = (velin: boolean) => {
        const sig = structuredClone(this.y.sig || []),
          H: Hodnoty = { ...this.hodnoty, noc: true, najezd: true, signal: s => velin && !!sig[s]?.on };
        for (let i = 0; velin && i <= sig.length; i++) rozsvit(sig, H);
        const smi = new Set(A.filter(m => !m.po && (!m.kdy || bezi(structuredClone(m.kdy), H)))),
          B = this.nets.map(() => ({ zb: 0, n: [0, 0, 0] })),
          maCo = (m: Mach) => m.p > 0 || this.vstupy(m).every(([i, n]) => (m.in[i] || 0) >= n);
        for (const m of smi) {
          const r = stav(m),
            N = B[r.net],
            kw = this.kwOf(m);
          if (!N) continue;
          if (m.k === 'akumulator') N.zb += (m.e || 0) > 0 ? -kw : 0;
          else if (kw < 0) N.zb += this.vykon(m, true);
          else if (r.st === 'jede' || m.k === 'reflektor' || STALE.has(m.k) || (r.vyp && maCo(m))) N.n[tr(m)] += kw;
        }
        for (const [k, h] of Object.entries(this.c.haly || {})) {
          const N = B[this.halaNet.get(k) ?? -1];
          if (N && h.st === 'jede') N.n[trida(h.pt, false, false, prednost)] += HALA.kw * h.n;
        }
        return {
          smi,
          /** kolik z proudu, co chce, by stroj dostal */ dil: (m: Mach) => {
            const N = B[stav(m).net],
              t = tr(m);
            if (!N) return 0;
            let zb = N.zb;
            for (let q = 0; q < t; q++) zb -= N.n[q];
            return Math.max(0, Math.min(1, zb / (N.n[t] || this.kwOf(m))));
          }
        };
      },
      sv = this.y.m.filter(m => m.k === 'velin');
    let Q = zkus(sv.length > 0);
    // velín, na který se proud nedostane, žádný signál nerozsvítí
    if (sv.length && !sv.some(m => Q.smi.has(m) && Q.dil(m) > 0.4)) Q = zkus(false);
    for (const m of Q.smi) if (this.def(m.k).cat === 'obrana' && this.kwOf(m) > 0 ? Q.dil(m) > 0.4 : stav(m).st === 'jede') jede.add(m);
    return jede;
  }
  // ——— řízení ———
  /** Co čidla vidí. Zásoby se v jednom kroku počítají jen jednou, a to na kusy, jak je hráč vidí všude jinde. */
  private zas = new Map<string, number>();
  hodnoty: Hodnoty = {
    zasoba: i => {
      let n = this.zas.get(i);
      if (n == null) this.zas.set(i, (n = has(S.store, i)));
      return n;
    },
    aku: 0,
    noc: false,
    najezd: false,
    T: 0,
    kour: 0,
    signal: s => this.velin && !!this.y.sig?.[s]?.on
  };
  /** Projde čidla a signály: kdo má teď stát. */
  private ridi() {
    const H = this.hodnoty,
      A = this.y.m.filter(m => m.k === 'akumulator' && m.hp > 0);
    this.zas.clear();
    H.aku = A.length ? (A.reduce((a, m) => a + (m.e || 0), 0) / (A.length * AKU)) * 100 : 0;
    H.noc = this.night;
    H.najezd = !!this.env.najezd;
    H.T = this.env.T;
    // jen kouř, celý průměr by se tu počítal zbytečně pořád dokola
    let kt = 0,
      kd = 0;
    for (let i = Math.max(0, this.kyb.length - 19); i < this.kyb.length; i++) {
      kt += this.kyb[i].t;
      kd += this.kyb[i].d * this.kyb[i].t;
    }
    H.kour = kt ? kd / kt : 0;
    this.bojuje = H.najezd && this.y.obr !== 0 && S.vyz.includes('prednost');
    this.velin = this.y.m.some(m => m.k === 'velin' && this.rt.get(m)?.st === 'jede');
    if (this.y.sig && this.velin) for (const s of rozsvit(this.y.sig, H)) if (this.y.sig[s].h) this.hlasSig?.(s);
    // žárovky na břevnu se překreslí, jen když se některá změnila
    const sv = this.velin ? (this.y.sig || []).reduce((a, q, i) => a | (q?.on ? 1 << i : 0), 0) : 0;
    if (sv !== this.svit) {
      this.svit = sv;
      this.sver++;
    }
    for (const m of this.y.m) {
      const r = this.rt.get(m)!;
      if (m.kdy) r.vyp = !bezi(m.kdy, H);
      else if (r.vyp) r.vyp = undefined;
    }
  }
  /** Kolik vydrží. Opancéřovaný stroj víc, proto se ptej strojem, ne jen druhem. */
  hpMax(m: string | Pick<Mach, 'k' | 'pr'>) {
    return vydrzStroje(typeof m === 'string' ? { k: m } : m);
  }
  // ——— chod ———
  cap() {
    let n = 60;
    for (const m of this.y.m) if (m.k === 'sklad' && m.hp > 0) n += 60 + KONTEJNER * (m.pr?.ko || 0);
    return n;
  }
  /** Kolik se do skladu od téhle věci vejde. */
  vejde(i: string) {
    return Math.min(this.kap, this.c.lim?.[i] ?? Infinity) * kus(i);
  }
  /** Věc nemá kam: ve skladu je jí po strop. */
  plny(i: string) {
    return this.y.m.some(m => m.k === 'sklad') && !this.maMisto(i);
  }
  /** Co stojí před skladem, protože se to do něj už nevejde. */
  ucpano(m: Mach): string {
    for (const z of this.doS.get(m) || []) {
      const h = this.isBelt(z) && z.its[0]?.[1] > 0.9 ? z.its[0] : undefined,
        i = this.isBelt(z) ? h?.[0] || '' : z.out > 0 && this.rt.get(z)?.st === 'plno' ? this.rec(z)?.out : '';
      if (i && !this.maMisto(i) && !this.odvoz(i, h?.[3])) return i;
    }
    return '';
  }
  /** Zastavil tu věc strop, který nastavil hráč, a ne plný sklad? Další sklad by pak nepomohl. */
  svujStrop(i: string) {
    return (this.c.lim?.[i] ?? Infinity) < this.kap;
  }
  /** Co s plným skladem, jednou větou. */
  plnoVeta(i: string) {
    const co = it(i).cs.toLowerCase();
    return this.svujStrop(i) ? `Strop ve skladu dosažen: ${co}, ${this.c.lim![i] * kus(i)}` : `Sklad je plný: ${co}. Postav další`;
  }
  /** Co se od minula nově nevejde. Hlásí se jednou, dokud se ve skladu zase neuvolní místo. */
  novePlne(): string[] {
    const P = (this.c.plno ||= []),
      N: string[] = [];
    for (const i of [...P]) if (this.misto(i) > Math.min(this.kap, this.c.lim?.[i] ?? Infinity) * 0.15) P.splice(P.indexOf(i), 1);
    for (const m of this.y.m) {
      const i = m.k === 'sklad' && m.hp > 0 ? this.ucpano(m) : '';
      if (!i || P.includes(i)) continue;
      P.push(i);
      N.push(i);
    }
    return N;
  }
  /** Kam pás nakonec vede a co na jeho konci právě čeká. */
  konec(b: Belt): { m: Mach | null; b: Belt; i: string } {
    let c = b;
    for (let g = 0; g < 300; g++) {
      const n = this.nx.get(c);
      if (!this.isBelt(n)) return { m: n || null, b: c, i: c.its[0]?.[1] > 0.9 ? c.its[0][0] : '' };
      if (n === b) break;
      c = n;
    }
    return { m: null, b: c, i: '' };
  }
  /** Co chce norma, to si stát odveze rovnou z pásu, i když je sklad plný. Jen nově vyrobené: `zas` = kus ze zásob, ten se vrací domů. */
  odvoz(i: string, zas?: 1) {
    if (zas) return false;
    const c = this.y.norma?.c.find(q => q[0] === i);
    return !!c && (this.y.made[i] || 0) - c[2] < c[1];
  }
  /** Kolik krabiček se ještě vejde domů: sklad má strop a hráč může dát svůj vlastní. */
  misto(i: string, kap = this.kap) {
    // na dálku se přebytek prodá, jen vlastní strop hráče platí i tam
    if (this.vyvoz && this.c.lim?.[i] == null) return Infinity;
    return Math.min(kap, this.c.lim?.[i] ?? Infinity) - has(S.store, i) / kus(i);
  }
  /** Vejde se ještě celá krabička? Náboje jsou po pěti až šesti a do poslední skuliny se nerozbalují. */
  private maMisto(i: string) {
    return this.misto(i) > 1 - 1e-6;
  }
  /** Kolik krabiček už vozíky vezou domů: i pro ně tam musí zbýt místo. */
  private vezouDomu(i: string): number {
    let n = this.uVrat.reduce((a, q) => a + (q[0] === i ? q[1] : 0), 0);
    for (const q of this.vozovny) for (const v of this.rt.get(q)?.vz || []) n += (v.zi === i ? v.zn : 0) + (v.st === 2 && v.i === i ? v.n : 0);
    return n;
  }
  private kap = 60;
  /** Hotové zboží, které vozíky přivezly před načtením hry a do skladu se nevejde: čeká, až se místo uvolní. */
  private uVrat: [string, number][] = [];
  private zVrat() {
    for (const q of this.uVrat) {
      const n = Math.max(0, Math.min(q[1], Math.floor(this.misto(q[0]) + 1e-6)));
      if (n) this.doSkladu(q[0], n);
      q[1] -= n;
    }
    this.uVrat = this.uVrat.filter(q => q[1] > 0);
  }
  /** Dvůr jede bez hráče: kolik z toho, co by šlo do skladu, tam opravdu zůstane. Zbytek se prodá. */ vyvoz?: (i: string, n: number) => number;
  private doSkladu(i: string, n: number) {
    if (this.vyvoz) n = this.vyvoz(i, n);
    if (n <= 0) return;
    vyrobene(S.store, i, n);
    this.y.made['>' + i] = (this.y.made['>' + i] || 0) + n;
    this.pis('s', i, n);
  }
  private zeSkladu(i: string, n: number): boolean {
    const u = n * kus(i);
    // pojmenovaný kus nikdo na pás nehodí: počítá se jen to, co jde opravdu vzít
    if (proStroje(this.c, S.store, i) < u || !spend([S.store], i, u)) return false;
    this.pis('s', i, -n);
    return true;
  }
  /** Když je věci málo, dostane ji výdej, který na ni čeká nejdéle. Kdyby si bral každý, jak přijde, ten dřív postavený by sebral všechno. */
  private naRade(m: Mach, r: Rt): boolean {
    let pred = 0;
    for (const q of this.vydeje) {
      if (q === m || q.f !== m.f || q.out > 0 || q.hp <= 0 || q.po) continue;
      const o = this.rt.get(q)!;
      if (o.bral < r.bral && !o.vyp && this.maKam(o, m.f!)) pred++;
    }
    return !pred || proStroje(this.c, S.store, m.f!) >= (pred + 1) * kus(m.f!);
  }
  /** Zapíše do posledního kyblíku: m vyrobeno, u spotřebováno, s pohyb ve skladu. */
  private pis(co: 'm' | 'u' | 's', i: string, n: number) {
    const k = this.kyb[this.kyb.length - 1][co];
    k[i] = (k[i] || 0) + n;
  }
  private vyrob(i: string, n: number) {
    if (!i) return;
    this.y.made[i] = (this.y.made[i] || 0) + n;
    this.pis('m', i, n);
  }
  /** Průměr za poslední vteřiny, přepočtený na minutu. */
  zaMin(sec = 60): Kybl {
    const L = this.kyb.slice(-Math.ceil(sec / KYBL) - 1),
      t = L.reduce((a, k) => a + k.t, 0) || 1,
      o = kybl();
    o.t = t;
    for (const k of L) {
      for (const co of ['m', 'u', 's'] as const) for (const i in k[co]) o[co][i] = (o[co][i] || 0) + (k[co][i] * 60) / t;
      o.v += (k.v * 60) / t;
      o.kw += (k.kw * k.t) / t;
      o.kn += (k.kn * k.t) / t;
      o.d += (k.d * k.t) / t;
    }
    return o;
  }
  /** Kouř za poslední minuty: podle něj tě vidí nájezdníci. */
  kour() {
    return this.zaMin(180).d;
  }
  /** Kolik se do stroje vejde jedné suroviny. */
  strop(m: Mach, n: number) {
    return Math.max(4, Math.ceil(n * 3 * Math.max(1, this.tempo(m) / 2)));
  }
  accept(m: Mach, i: string, zas?: 1): boolean {
    if (m.hp <= 0 || m.po) return false;
    if (m.k === 'sklad') {
      return this.maMisto(i) || this.odvoz(i, zas);
    }
    if (m.k === 'vyhybka') return !m.f && !this.rt.get(m)?.vyp;
    if (m.k === 'kulomet') return !!NABOJE[i] && (m.am || 0) + NABOJE[i] <= KULOMET.max;
    if (m.k === 'ustav') return VYKRESY.includes(i) && (m.in[i] || 0) < USTAV_MAX;
    if (m.k === 'kombajn') return i === 'voda' && (m.in.voda || 0) < KOMBAJN.n;
    if (m.k === 'pochoden') return PALI.includes(i) && (m.in[i] || 0) < 3;
    const r = this.rec(m);
    if (!r) return false;
    const n = this.vstupy(m).find(q => q[0] === i);
    return !!n && (m.in[i] || 0) < this.strop(m, n[1]);
  }
  /** Patří ta věc do toho stroje? Platí, i když je zrovna plný a čeká se, až se v něm udělá místo. */
  patri(m: Mach, i: string): boolean {
    if (m.k === 'sklad' || m.k === 'vyhybka') return true;
    if (m.k === 'kulomet') return !!NABOJE[i];
    if (m.k === 'ustav') return VYKRESY.includes(i);
    if (m.k === 'kombajn') return i === 'voda';
    if (m.k === 'pochoden') return PALI.includes(i);
    return this.vstupy(m).some(q => q[0] === i);
  }
  /** Proč tam ta správná věc teď nejde: kolik v něm je a kolik se vejde. Prázdné = vejde se. */
  plno(m: Mach, i: string): string {
    if (m.hp <= 0 || m.po || this.accept(m, i) || !this.patri(m, i)) return '';
    if (m.k === 'kulomet')
      return (m.am || 0) >= KULOMET.max ? `plný, ${m.am} z ${KULOMET.max}` : `${m.am} z ${KULOMET.max}, čeká na místo pro celou krabičku`;
    const max = m.k === 'ustav' ? USTAV_MAX : m.k === 'kombajn' ? KOMBAJN.n : m.k === 'pochoden' ? 3 : 0;
    return max ? `plný, ${Math.floor(m.in[i] || 0)} z ${max}` : 'má dost';
  }
  give(m: Mach, i: string, zas?: 1) {
    if (m.k === 'sklad') {
      if (this.maMisto(i)) this.doSkladu(i, 1);
    } else if (m.k === 'vyhybka') {
      m.f = i;
      m.out = 1;
      m.fz = zas;
    } else if (m.k === 'kulomet') nabij(m, i, NABOJE[i]);
    else {
      m.in[i] = (m.in[i] || 0) + 1;
      this.prislo?.(m, i, 1);
    }
  }
  /** Stroj dostal věc odjinud než z rukou. Nastavuje se, jen když se měří, na čem dvůr stojí. */ private prislo?: (
    m: Mach,
    i: string,
    n: number
  ) => void;
  /**
   * Zapamatuje si, co je zrovna ve strojích. Vrácená funkce pak řekne, co z toho za tu dobu ubylo a nikdo to nedoplnil:
   * klíč 'stroj:věc' → kusů, u paliva i zlomek toho, co hoří. Klíč '' = dojíždí várka, za kterou už nic nejde.
   */
  naZasobe(): () => Record<string, number> {
    const D = new Map<string, number>(),
      kolik = (m: Mach, i: string) => (m.in[i] || 0) + (m.bed?.[i] || 0) + (hori(m) === i ? Math.max(0, m.p) : 0),
      hori = (m: Mach) => (!HORI.has(m.k) ? undefined : m.k === 'pochoden' ? PALI.find(i => (m.in[i] || 0) > 0) : this.rec(m)?.in[0]?.[0]),
      S0 = this.y.m
        .filter(m => m.hp > 0)
        .map(m => {
          const pal = hori(m),
            L = new Set([...Object.keys(m.in), ...Object.keys(m.bed || {}), ...(pal ? [pal] : [])]);
          return {
            m,
            p: m.p,
            pal,
            L: [...L].map(i => [i, (m.in[i] || 0) + (m.bed?.[i] || 0) + (pal === i ? Math.max(0, m.p) : 0)] as [string, number])
          };
        });
    this.prislo = (m, i, n) => D.set(m.id + ':' + i, (D.get(m.id + ':' + i) || 0) + n);
    return () => {
      const o: Record<string, number> = {};
      this.prislo = undefined;
      for (const { m, p, pal, L } of S0) {
        const chce = new Map(m.k === 'ustav' && cil() ? barvy(cil()!).map(i => [i, 1]) : this.vstupy(m));
        for (const [i, bylo] of L) {
          const ubylo = bylo - kolik(m, i),
            dostal = D.get(m.id + ':' + i) || 0;
          // plný zásobník se během práce trochu vlní, to nic neznamená
          if (ubylo > 1e-6 && (dostal <= 0 || (ubylo > (chce.get(i) || 1) && ubylo > 0.15 * (ubylo + dostal)))) o[m.id + ':' + i] = ubylo;
        }
        if (!pal && p > 0 && m.p !== p) for (const [i, n] of chce) if ((m.in[i] || 0) < n && (D.get(m.id + ':' + i) || 0) <= 0) o[''] = 1;
      }
      return o;
    };
  }
  /**
   * Co je venku a není to vstup žádného stroje: na pásech, v trubkách, na překladišti a hotové u strojů. K tomu nabité akumulátory ('~e')
   * a v jakém stavu stroje jsou ('~hp', '~po'). Dokud se něco z toho mění jedním směrem, nejede dvůr ustáleně.
   */
  venku(): Record<string, number> {
    const o: Record<string, number> = {},
      dej = (k: string, n = 0) => n && (o[k] = (o[k] || 0) + n);
    for (const b of this.y.b) for (const q of b.its) dej(q[0], 1);
    for (const t of this.trub) dej(t.co, t.q);
    for (const [i, n] of this.uVrat) dej(i, n);
    for (const m of this.y.m) {
      for (const [i, n] of m.pri || []) dej(i, n);
      const R = m.out || m.ob ? this.rec(m) : undefined;
      if (R) dej(R.out, m.out);
      if (R?.b) dej(R.b[0], m.ob);
      dej('~e', (m.e || 0) / 60);
      dej('~hp', m.hp);
      if (m.po) dej('~po', 1);
    }
    return o;
  }
  /** Teče touhle trubkou, co stroj chce, nebo to do ní aspoň někdo umí poslat? Prázdná trubka nikoho nezásobí. */
  private tece1 = (t: Trubky, i: string): boolean =>
    t.co === i &&
    (t.q > 0 ||
      t.m.some(m => {
        if (m.hp <= 0 || m.po) return false;
        if (m.k === 'vydej') return m.f === i;
        const R = this.rec(m);
        return !!R && (R.out === i || R.b?.[0] === i);
      }));
  /** Co si hráč nechává a ještě toho nemá dost, to jde ze stroje rovnou do skladu vedle. */
  private doZasoby(L: (Mach | Belt)[], i: string): boolean {
    if (!doplnuje(this.c, S.store, i)) return false;
    const q = L.find(q => !this.isBelt(q) && q.k === 'sklad' && this.accept(q, i)) as Mach | undefined;
    if (q) this.give(q, i);
    return !!q;
  }
  /** Zkusí dát jednu hotovou věc dál. */
  private push(m: Mach, i: string, r: Rt, zas?: 1): boolean {
    const L = r.outs,
      n = L.length,
      sort = m.k === 'vyhybka' && n > 1,
      // přednostní směr jde první, ostatní až když je plno
      kola = sort ? 2 : 1;
    // zásoba, kterou si hráč nechává, se doplní dřív, než dostane potrubí a sousedi
    if (!sort && !zas && this.doZasoby(L, i)) return true;
    if (r.tr.length && TEKUTE.includes(i) && this.nalij(r, i)) return true;
    for (let j = 0; j < kola * n; j++) {
      const k = j % n,
        a = (r.rr + k) % n,
        q = L[a];
      if (sort && (m.vp != null ? r.od[a] !== m.vp : this.spare(q)) !== j >= n) continue;
      if (m.k === 'vyhybka' && !this.pusti(m, r.od[a], i)) continue;
      if (this.isBelt(q)) {
        if (m.k === 'vyhybka' ? this.leads(q, i) < 0 || (!m.vf && this.enough(q, i)) : this.dost(q, i, zas)) continue;
        const l = q.its[q.its.length - 1],
          side = this.sideOf(m, q),
          p0 = side === q.d ? 0 : 0.3 / (this.ln.get(q) || 1);
        if (l && l[1] < p0 + GAP / (this.ln.get(q) || 1)) continue;
        q.its.push(zas ? [i, p0, side, 1] : [i, p0, side]);
      } else {
        if (!this.accept(q, i, zas)) continue;
        this.give(q, i, zas);
      }
      r.rr = (r.rr + k + 1) % n;
      return true;
    }
    return false;
  }
  /** Do potrubí smí jen to, co v něm už teče. Prázdné vezme to, co z něj někdo chce, a když nikdo nic, tak cokoliv. */
  private nalij(r: Rt, i: string): boolean {
    const chce = r.tr.some(t => t.ch.has(i));
    for (const t of r.tr)
      if (t.q < t.max && (t.co === i || t.q <= 0) && (chce ? t.ch.has(i) : !t.ch.size)) {
        t.co = i;
        t.q++;
        return true;
      }
    return false;
  }
  /** Vedlejší produkt: potrubím, soused, nebo sklad hned vedle. */
  private pustB(m: Mach, r: Rt, i: string): boolean {
    if (this.doZasoby(r.bo || [], i)) return true;
    if (r.tr.length && this.nalij(r, i)) return true;
    for (const q of r.bo || [])
      if (this.accept(q, i)) {
        this.give(q, i);
        return true;
      }
    return false;
  }
  /** Kolik vedlejšího produktu se do stroje vejde, než se zastaví. */
  private stropB = (R: Rec) => R.b![1] * 3 + 2;
  /** Z potrubí si každý vezme, co chce; přebytek steče do skladu. */
  private tece() {
    for (const t of this.trub) {
      const n = t.m.length;
      if (t.q <= 0 || !n) continue;
      // po přestavbě v něm zůstalo, co už nikdo nechce: ať nezacpe, na co čekají stroje
      if (t.ch.size && !t.ch.has(t.co)) {
        if (t.m.some(berePrepad) && this.maMisto(t.co)) this.doSkladu(t.co, 1);
        // bez skladu na trase se vypustí do sudů, stejně jako když se trubka rozebere
        else add(S.store, mk(t.co, 1));
        t.q--;
        continue;
      }
      t.rr = (t.rr + 1) % n;
      for (let j = 0, dal = true; dal && t.q > 0;) {
        dal = false;
        for (j = 0; j < n && t.q > 0; j++) {
          const m = t.m[(j + t.rr) % n];
          if (m.k === 'sklad' || m.k === 'vyhybka' || m.k === 'vydej' || m.k === 'pochoden' || !this.accept(m, t.co)) continue;
          t.q--;
          this.give(m, t.co);
          dal = true;
        }
      }
      if (t.q > t.max * 0.6 && !t.m.some(m => m.k === 'vydej' && m.f === t.co)) {
        if (t.m.some(berePrepad)) while (t.q > t.max * 0.6 && this.maMisto(t.co)) (t.q--, this.doSkladu(t.co, 1));
      }
      // co se nevejde ani do skladu, to spálí pochodeň
      if (t.q > t.max * 0.75)
        for (const m of t.m) if (m.k === 'pochoden') while (t.q > t.max * 0.75 && this.accept(m, t.co)) (t.q--, this.give(m, t.co));
    }
  }
  private sideOf(m: Mach, b: Belt) {
    for (let d = 0; d < 4; d++) if (this.at.get(key(b.x - DIR[d][0], b.z - DIR[d][1])) === m && (d === b.d || d % 2 !== b.d % 2)) return d;
    return b.d;
  }
  /** Jeden krok, dt v sekundách dvora (nejvýš 0,25). */
  step(dt: number, speed = 1) {
    const { y } = this;
    this.cas += dt;
    this.kap = this.cap();
    let K = this.kyb[this.kyb.length - 1];
    if (K.t >= KYBL) {
      this.kyb.push((K = kybl()));
      if (this.kyb.length > 91) this.kyb.shift();
    }
    this.ridi();
    if (this.uVrat.length) this.zVrat();
    for (const n of this.nets) {
      n.have = n.need = n.aku = n.nab = 0;
      n.n[0] = n.n[1] = n.n[2] = 0;
    }
    const A: Mach[] = [];
    for (const m of y.m) {
      const r = this.rt.get(m)!,
        kw = this.kwOf(m);
      if (r.net < 0 || m.hp <= 0) continue;
      const N = this.nets[r.net];
      if (m.k === 'akumulator') {
        if (!m.po) A.push(m);
      } else if (kw < 0) N.have += this.vykon(m);
      else if (kw && (r.st === 'jede' || (!r.vyp && ((m.k === 'reflektor' && this.night) || (STALE.has(m.k) && !m.po))))) {
        N.need += kw;
        N.n[this.trida(m)] += kw;
      }
    }
    for (const [k, h] of Object.entries(this.c.haly || {})) {
      const n = this.nets[this.halaNet.get(k) ?? -1];
      if (n && h.st === 'jede') {
        n.need += HALA.kw * h.n;
        n.n[this.tridaH(h)] += HALA.kw * h.n;
      }
    }
    // akumulátor: přebytek schová, výpadek doplní
    for (const m of A) {
      const N = this.nets[this.rt.get(m)!.net],
        d = N.have - N.need,
        max = -(this.def(m.k).kw || 0);
      if (d > 0) {
        // co si vezme jeden akumulátor, to už druhý nedostane a zdroj na to musí topit
        const p = Math.min(max, d, (AKU - (m.e || 0)) / dt);
        m.e = (m.e || 0) + p * dt;
        N.need += p;
        N.n[2] += p;
        N.nab += p;
        if (!this.rt.get(m)!.vyp) N.aku += Math.min(max, m.e / dt);
      } else if ((m.e || 0) > 0 && !this.rt.get(m)!.vyp) {
        const p = Math.min(max, -d, m.e! / dt);
        m.e = Math.max(0, m.e! - p * dt);
        N.have += p;
        N.aku += Math.min(max - p, m.e / dt);
      }
    }
    let kw = 0,
      kn = 0,
      d = 0;
    for (const n of this.nets) {
      n.sat = n.need ? Math.min(1, n.have / n.need) : n.have ? 1 : 0;
      // napřed ti s předností, dál se dělí, co po nich zbylo
      let zb = n.have;
      for (const t of [0, 1, 2] as const) {
        n.s[t] = n.n[t] ? Math.min(1, zb / n.n[t]) : zb > 0.01 ? 1 : 0;
        zb = Math.max(0, zb - n.n[t]);
      }
      kw += n.have;
      kn += n.need;
    }
    this.mereno = true;
    if (this.trub.length) this.tece();
    for (const m of y.m) {
      const r = this.rt.get(m)!;
      if (r.rb.length) this.pisne(r);
      this.work(m, r, dt, speed);
      const jede = r.st === 'jede';
      // plný pás za výdejem je v pořádku, tak to má být
      const dela = jede || (m.k === 'vydej' && r.st === 'plno');
      // průměr stačí počítat dvakrát za vteřinu, porucha a vypnutí se ale ukážou hned
      r.pd += dt;
      if (dela) r.pj += dt;
      if (r.pd >= 0.5 || HNED.has(r.st)) {
        // zkušební běh na kopii nikdo nevidí, klidný stav k ukázání nepotřebuje
        if (!this.oko) this.prumer(m, r, dela, r.pd, r.pj);
        r.pd = r.pj = 0;
      }
      if (jede && this.def(m.k).kour) d += this.dym(m);
    }
    if (this.c.haly) this.haly(dt, speed);
    K.kw = (K.kw * K.t + kw * dt) / (K.t + dt);
    K.kn = (K.kn * K.t + kn * dt) / (K.t + dt);
    K.d = (K.d * K.t + d * dt) / (K.t + dt);
    K.t += dt;
    let mv = 0;
    for (const b of this.ord) {
      const L = b.its;
      if (!L.length) continue;
      const n = this.nx.get(b) || null,
        ln = this.ln.get(b) || 1,
        v = (V * PASY[b.l || 0] * dt) / ln,
        g = GAP / ln;
      let lim = 1;
      if (this.isBelt(n)) {
        const l = n.its[n.its.length - 1];
        lim = l ? Math.min(2, 1 + (l[1] * (this.ln.get(n) || 1) - GAP) / ln) : 2;
      } else if (n) lim = 1 + v;
      for (const i of L) {
        const p = Math.min(i[1] + v, Math.max(i[1], lim));
        if (p > i[1]) mv++;
        i[1] = p;
        lim = p - g;
      }
      while (L.length && L[0][1] >= 1) {
        const h = L[0];
        if (this.isBelt(n)) {
          const l = n.its[n.its.length - 1],
            nl = this.ln.get(n) || 1,
            p = Math.min(0.99, ((h[1] - 1) * ln) / nl);
          if (!l || l[1] - p >= GAP / nl - 1e-6) {
            L.shift();
            n.its.push(h[3] ? [h[0], p, b.d, 1] : [h[0], p, b.d]);
            continue;
          }
        } else if (
          n &&
          (n.k === 'vyhybka' && !n.f
            ? n.hp > 0 && !n.po && !this.rt.get(n)!.vyp && this.push(n, h[0], this.rt.get(n)!, h[3])
            : this.accept(n, h[0], h[3]))
        ) {
          L.shift();
          if (n.k !== 'vyhybka' || n.f) this.give(n, h[0], h[3]);
          continue;
        } else if (n && this.stuck(b, n, h[0], dt)) {
          L.shift();
          continue;
        }
        // dál to nejde: přední se zastaví na konci a ostatní za ní
        let p = 1;
        for (const i of L) {
          if (i[1] > p) i[1] = Math.max(0, p);
          p = i[1] - g;
        }
        break;
      }
    }
    this.moved = mv;
    if (this.znovu) {
      this.znovu = false;
      this.index();
    }
  }
  /** Rozhlasy v dosahu: první pomůže nejvíc, čtvrtý už nic. */
  private pisne(r: Rt) {
    let n = 0,
      b = 0;
    for (const q of r.rb) {
      const s = this.rt.get(q);
      if (s?.st !== 'jede' || n >= ROZHLAS.b.length) continue;
      b += ROZHLAS.b[n++] * this.satM(q);
    }
    r.b = b;
  }
  /**
   * Na pásu je směs a přední věci má stroj plno. Aby se pás neucpal, odloží ji do bedny vedle stroje a bere si ji odtud zpátky.
   * Plnou bednu někdo odnese do skladu. Zahodí se až to, čeho je plno i tam, a stroj to řekne.
   */
  private wait = new Map<Belt, number>();
  private stuck(b: Belt, m: Mach, i: string, dt: number) {
    const s = this.src.get(b),
      r = this.rt.get(m)!;
    if (!s || !(m.k === 'sklad' ? s.size > 1 : r.st === 'ceka' && r.miss !== i && s.has(r.miss))) {
      this.wait.delete(b);
      return false;
    }
    const t = (this.wait.get(b) || 0) + dt;
    if (t < 0.8) {
      this.wait.set(b, t);
      return false;
    }
    this.wait.delete(b);
    // výkres nikdo nevyhodí, někdo ho odnese domů
    if (VYKRESY.includes(i)) this.doSkladu(i, 1);
    else if (m.k !== 'sklad' && (m.bed?.[i] || 0) < BEDNA) (m.bed ||= {})[i] = (m.bed[i] || 0) + 1;
    // zdroje už stojí, na pásu dojíždí posledních pár kusů: ty se do skladu ještě vtěsnají
    else if (m.k === 'sklad' ? this.misto(i) > -BEDNA : this.maMisto(i)) this.doSkladu(i, 1);
    else r.vyh = [i, 45];
    return true;
  }
  /** Co stroj odložil do bedny, to si vezme dřív než z pásu. */
  private zBedny(m: Mach, R: Rec) {
    for (const [i, n] of R.in) {
      const k = Math.min(m.bed![i] || 0, this.strop(m, n) - (m.in[i] || 0));
      if (k <= 0) continue;
      m.in[i] = (m.in[i] || 0) + k;
      m.bed![i] -= k;
      if (m.bed![i] <= 0) delete m.bed![i];
    }
    if (!Object.keys(m.bed!).length) delete m.bed;
  }
  /** Vede do stroje pás, nebo mu něco podává soused? */
  linked(m: Mach) {
    for (const n of this.nx.values()) if (n === m) return true;
    for (const [o, r] of this.rt) if (o !== m && r.outs.includes(m)) return true;
    return false;
  }
  /** Z okamžitého stavu udělá klidný: průměrné vytížení, nejčastější důvod stání a co se má ukázat. */
  private prumer(m: Mach, r: Rt, jede: boolean, dt: number, jel: number) {
    const K = r.ko;
    if (r.kt >= PRUMER / 6) {
      K.push(0);
      if (K.length > 7) K.shift();
      r.kt = 0;
    }
    r.kt += dt;
    K[K.length - 1] += jel;
    let ok = 0;
    for (const q of K) ok += q;
    const vek = ((K.length - 1) * PRUMER) / 6 + r.kt,
      u = Math.min(1, dt / Math.min(PRUMER / 2, vek));
    r.use = Math.min(1, ok / vek);
    r.sto = jede ? 0 : r.sto + dt;
    let d = '',
      n = 0;
    for (const k in r.du) {
      const q = (r.du[k] -= r.du[k] * u);
      if (q < 0.004) delete r.du[k];
    }
    if (!jede) {
      const k = r.st + ':' + r.miss;
      r.du[k] = (r.du[k] || 0) + u;
    }
    // co se nemění po várkách, platí hned
    if (jede && r.st !== 'jede') return this.ukaz(r, 'jede', '', false);
    if (HNED.has(r.st) || (!this.def(m.k).recs && !TECE.has(m.k))) return this.ukaz(r, r.st, r.miss, false);
    const stal = r.us !== 'jede' && !r.uv;
    if (!jede && (r.use < 0.1 || r.sto > 20)) return this.ukaz(r, r.st, r.miss, false);
    if (stal && r.use < 0.2 && vek >= PRUMER) return;
    if (r.use > (r.uv ? 0.92 : 0.8)) return this.ukaz(r, 'jede', '', false);
    for (const k in r.du) {
      // ukázaný důvod se drží, dokud ho jiný jasně nepřeroste
      const q = r.du[k] * (r.uv && k === r.us + ':' + r.um ? 1.4 : 1);
      if (q > n) ((n = q), (d = k));
    }
    if (!d) return this.ukaz(r, 'jede', '', false);
    const j = d.indexOf(':');
    this.ukaz(r, d.slice(0, j) as Stav, d.slice(j + 1), true);
  }
  private ukaz(r: Rt, s: Stav, miss: string, uv: boolean) {
    r.us = s;
    r.um = miss;
    r.uv = uv;
  }
  /** Jezdí k tomu poli aspoň jeden kombajn, který zrovna pracuje? Kolik jich je, na tom už nezáleží. */
  pomaha = (r: Rt, co: 'st' | 'us' = 'us') => !!r.kom?.some(m => this.rt.get(m)?.[co] === 'jede');
  /** Kolik kusů za minutu stroj dá, když má z čeho a kam. lide = násobek od lidí na dvoře. */
  naplno(m: Mach, lide = 1): number {
    const r = this.rt.get(m),
      R = this.rec(m);
    if (!r || !R?.out) return 0;
    const sat = this.def(m.k).kw ? this.satM(m) : 1;
    return (60 / R.t) * this.zVarky(m) * lide * this.davky(m) * (RUCNE + (1 - RUCNE) * sat);
  }
  /** Kolikrát víc várek než úplně první stroj, na plný proud: i s písněmi, kombajnem a mazlíčkem. */
  davky(m: Mach): number {
    const r = this.rt.get(m);
    return r ? r.k * (1 + r.b) * (this.pomaha(r, 'us') ? KOMBAJN.t : 1) * mazlicek(m) : 1;
  }
  /** Kolik kusů je z jedné várky. Kombajn, podzim, hnojivo a moduly přidají, stejně jako při práci. */
  zVarky(m: Mach): number {
    const r = this.rt.get(m),
      R = this.rec(m);
    if (!R) return 0;
    return (this.zNove(m.k, R) + (r && this.pomaha(r, 'us') ? 1 : 0) + ((m.hn || 0) > 0 ? 0.5 : 0)) * (1 + this.navic(m));
  }
  /** Totéž u stroje, který ještě nestojí. */
  zNove = (k: string, R: Rec) => R.n + (k === 'pole' && this.env.obd === 3 ? 1 : 0);
  /** Kolikrát rychleji než úplně první pojede stroj, který se teprve postaví. Výzkum už umí a rypadlo půjde na nejlepší volnou haldu. */
  tempoNove(k: string, halda?: string): number {
    const q = k !== 'rypadlo' ? 0 : Math.max(0, ...this.heaps.filter(h => (!halda || h.k === halda) && !this.kope(h)).map(h => h.q || 1));
    return (1 + silaN('n_tempo') + this.remeslo(k) + (TEZBA.has(k) ? silaN('n_tezba') : 0)) * (q || 1);
  }
  /** Kope už z téhle haldy některé rypadlo? */
  kope(h: Yard['heaps'][number]) {
    return !!this.rypadloNa(h);
  }
  /** Rypadlo, které z téhle haldy bere, ať zrovna jede, nebo ne. */
  rypadloNa(h: Yard['heaps'][number]): Mach | undefined {
    return this.y.m.find(m => m.k === 'rypadlo' && this.heapBy(this.cells(m)) === h);
  }
  private set(r: Rt, s: Stav, miss = '') {
    if (r.st !== s) {
      r.st = s;
      this.sver++;
    }
    r.miss = miss;
  }
  private work(m: Mach, r: Rt, dt: number, speed: number) {
    if (m.hp <= 0) return this.set(r, 'rozbity');
    if (m.po) return this.set(r, 'porucha');
    r.cool -= dt;
    if (r.vyh && (r.vyh[1] -= dt) <= 0) r.vyh = undefined;
    const k = m.k;
    // vozíky dojedou domů, rozdělaná lázeň se dodělá a akumulátor se nabíjí dál
    if (r.vyp && k !== 'vozovna' && k !== 'akumulator' && !(k === 'elektrolyza' && m.p > 0)) return this.set(r, 'vypnuto');
    if (k === 'sloup') {
      const n = this.nets[r.net];
      return this.set(r, n && n.have > 0 ? 'jede' : 'stoji');
    }
    if (k === 'reflektor') {
      return this.set(r, this.night && this.satM(m) > 0.4 ? 'jede' : 'stoji');
    }
    if (k === 'plot' || k === 'zed' || k === 'vez') return;
    if (k === 'sklad') return this.set(r, this.ucpano(m) ? 'plno' : 'jede');
    if (k === 'vetrnik' || k === 'vodni') return this.set(r, this.vykon(m) > 0 ? 'jede' : 'stoji');
    if (k === 'akumulator') return this.set(r, (m.e || 0) > 1 ? (r.vyp ? 'vypnuto' : 'jede') : 'stoji');
    if (k === 'delo' || k === 'sirena' || k === 'rozhlas' || k === 'stozar' || k === 'velin')
      return this.set(r, this.satM(m) > 0.4 ? 'jede' : 'stoji');
    if (k === 'opravna') return this.udrzba(m, r, dt);
    if (k === 'kombajn') return this.sklizen(m, r, dt);
    if (k === 'vozovna') return this.vozy(m, r, dt);
    if (k === 'ustav') return this.ustav(m, r, dt, speed);
    if (k === 'kulomet') return this.set(r, (m.am || 0) > 0 ? 'jede' : 'ceka', 'naboje9');
    if (k === 'vyhybka') {
      if (m.f && this.push(m, m.f, r, m.fz)) {
        m.f = m.fz = undefined;
        m.out = 0;
      }
      const z = m.f && !r.od.some(d => this.pusti(m, d, m.f!)) ? m.f : this.zavreno(m, r);
      return this.set(r, m.f || z ? 'plno' : 'jede', z);
    }
    if (k === 'vydej') {
      // co má v sobě každý kus jiného, to pás neunese: starší výdej s ešusy čeká na novou volbu
      if (!m.f || JEN_RUKOU.has(m.f)) return this.set(r, 'vyber');
      const kam = this.maKam(r, m.f);
      if (m.out > 0) {
        if (r.cool <= 0 && this.push(m, m.f, r, 1)) {
          m.out = 0;
          r.cool = 0.2;
          m.p = 0;
        } else if (r.cool <= 0) return this.set(r, kam ? 'plno' : 'stoji');
        return this.set(r, 'jede');
      }
      if (kam && this.naRade(m, r) && this.zeSkladu(m.f, 1)) {
        m.out = 1;
        r.bral = this.cas;
        return this.set(r, 'jede');
      }
      return this.set(r, kam ? 'ceka' : 'stoji', m.f);
    }
    if (k === 'prekladiste' && m.pri?.length) return this.vyloz(m, r);
    if (k === 'pochoden') return this.dohor(m, r, PALI.find(i => (m.in[i] || 0) > 0) || '', dt / PALI_S);
    const R = this.rec(m);
    if (!R) return this.set(r, 'stoji');
    const kw = this.def(k).kw || 0;
    // čajovna: co je na stole, to se během dne vypije, a nic z toho neleze
    if (k === 'cajovna') return this.dohor(m, r, R.in[0][0], (dt * speed) / R.t);
    if (TOPI.has(k)) {
      const n = this.nets[r.net],
        // teplárna hřeje domy, i když proud nikdo nechce, a v mrazu přikládá víc
        tep = k === 'teplarna',
        min = tep ? TEPLARNA.min : 0.12,
        load =
          (n && n.have ? Math.max(min, Math.min(1, n.need / n.have)) : min) *
          (m.dor ? NAPLNO.t * NAPLNO.pal : 1) *
          (tep ? 1 + (Math.max(0, -this.env.T) / 10) * TEPLARNA.mraz : 1),
        pal = R.in[0][0];
      if (m.p <= 0) {
        if ((m.in[pal] || 0) >= 1) {
          m.in[pal]--;
          m.p = 1;
          this.pis('u', pal, 1);
        } else return this.set(r, 'ceka', pal);
      }
      m.p = Math.max(0, m.p - (dt * load) / R.t);
      return this.set(r, 'jede');
    }
    const kam = this.maKam(r, R.out),
      chvat = Math.max(1, r.k * (1 + r.b));
    if (m.out > 0 && r.cool <= 0 && this.push(m, R.out, r)) {
      m.out--;
      r.cool = 0.22 / chvat;
      // rychlý stroj podá víc kusů naráz, jinak by ho brzdily ruce
      for (let n = 1; n < Math.min(6, (dt * chvat) / 0.22) && m.out > 0 && this.push(m, R.out, r); n++) m.out--;
    }
    if (R.b) while ((m.ob || 0) > 0 && this.pustB(m, r, R.b[0])) m.ob!--;
    if (k === 'rampa' && m.p <= 0 && m.den === dayN()) return this.set(r, 'plno');
    if (this.odpociva(k)) return this.set(r, 'zima');
    r.sat = kw ? this.satM(m) : 1;
    const kom = this.pomaha(r, 'st');
    // lázeň si napřed řekne o proud: rozběhne se jen s tím, co na ni opravdu zbylo
    if (k === 'elektrolyza' && !this.lazen(m, r, dt)) return;
    let zbyva = (dt * speed * mazlicek(m) * r.k * (1 + r.b) * (kom ? KOMBAJN.t : 1) * (RUCNE + (1 - RUCNE) * r.sat)) / R.t;
    // rychlý stroj a krátký recept: za jeden krok může být i víc várek
    for (let g = 0; g < 8; g++) {
      if (m.p <= 0) {
        if (r.vyp) return this.set(r, 'vypnuto');
        if (m.out >= Math.max(2, R.n * Math.max(1, Math.min(3, chvat)))) return this.set(r, kam ? 'plno' : 'stoji');
        if (R.b && (m.ob || 0) + R.b[1] > this.stropB(R)) return this.set(r, 'plno', R.b[0]);
        if (m.bed) this.zBedny(m, R);
        const chce = this.vstupy(m),
          mi = chce.find(([i, n]) => (m.in[i] || 0) < n);
        if (mi) return this.set(r, 'ceka', mi[0]);
        for (const [i, n] of chce) {
          m.in[i] -= n;
          this.pis('u', i, n);
        }
        m.p = 1e-6;
        // hnojivo ze skladu: na každou várku špetka, z ní je úroda skoro o polovinu větší
        if (k === 'pole' || k === 'sklenik') {
          const h = (m.hn || 0) <= 0 && HNOJIVA.find(i => proStroje(this.c, S.store, i) >= 1 && spend([S.store], i, 1));
          if (h) {
            m.hn = HNOJ_VAREK;
            if (h === HNOJIVA[0]) delete m.hz;
            else m.hz = h;
          }
        }
      }
      const d = Math.min(zbyva, 1 - m.p);
      m.p += d;
      zbyva -= d;
      if (m.p < 1 - 1e-9) break;
      m.p = 0;
      // doběhla na starý příkon: na další várku si lázeň řekne znovu, a když proud nestačí, suroviny zůstanou celé
      const dobeh = m.dob;
      delete m.dob;
      // podzim je sklizeň
      let n = (k === 'pole' && this.env.obd === 3 ? R.n + 1 : R.n) + (kom ? 1 : 0);
      if ((m.hn || 0) > 0) {
        m.hn!--;
        // dávka se počítá po várkách, ne naráz: jen tak je vidět, kolik jí za minutu opravdu ubývá
        const h = m.hz || HNOJIVA[0];
        this.pis('s', h, -1 / HNOJ_VAREK / kus(h));
        this.pis('u', h, 1 / HNOJ_VAREK / kus(h));
        if (m.hn! % 2) n++;
      }
      if (m.mo) {
        // na kus zdarma se šetří u každé věci zvlášť: devět baterií nedá družici
        const P = (m.vbp ||= m.vb ? { [R.out]: m.vb } : {}),
          v = (P[R.out] || 0) + n * this.navic(m),
          w = Math.floor(v + 1e-9);
        m.vb = undefined;
        P[R.out] = v - w;
        n += w;
      }
      if (R.b) {
        m.ob = (m.ob || 0) + R.b[1];
        this.vyrob(R.b[0], R.b[1]);
      }
      if (k === 'rampa') {
        m.den = dayN();
        this.hlas?.(m, 'start');
        return this.set(r, 'plno');
      }
      m.out += n;
      this.vyrob(R.out, n);
      if (dobeh || zbyva <= 1e-9) break;
    }
    // co si vezme tahle lázeň, to už další, která se rozbíhá ve stejnou chvíli, nedostane
    if (k === 'elektrolyza' && r.st !== 'jede' && r.net >= 0) {
      const kw = this.kwOf(m);
      this.nets[r.net].need += kw;
      this.nets[r.net].n[this.trida(m)] += kw;
    }
    this.set(r, 'jede');
  }
  /** Co se na dvoře stalo a má se ukázat: ztuhlá lázeň, start sondy, sklizeň. Nastavuje hra. */ hlas?: (m: Mach, co: 'lazen' | 'start') => void;
  /** Lázeň elektrolýzy: bez proudu nejdřív stojí, pak ztuhne a várka je pryč. */
  private lazen(m: Mach, r: Rt, dt: number): boolean {
    r.sat = this.satKdyby(m);
    if (r.sat >= LAZEN.sat) {
      m.zt = 0;
      return true;
    }
    if (m.p > 0) {
      m.zt = (m.zt || 0) + dt;
      if (m.zt >= LAZEN.s) {
        m.p = 0;
        m.zt = 0;
        this.hlas?.(m, 'lazen');
      }
    }
    this.set(r, 'stoji', 'proud');
    return false;
  }
  /** Kus po kusu ubývá, dokud je co. */
  private dohor(m: Mach, r: Rt, i: string, k: number) {
    if (m.p <= 0) {
      if ((m.in[i] || 0) < 1) return this.set(r, 'ceka', i);
      m.in[i]--;
      m.p = 1;
      this.pis('u', i, 1);
    }
    m.p = Math.max(0, m.p - k);
    this.set(r, 'jede');
  }
  /** Překladiště: co auto z trasy vyložilo, jde kus po kusu na pásy kolem. */
  private vyloz(m: Mach, r: Rt) {
    if (r.cool > 0) return;
    const L = m.pri!;
    for (let j = 0; j < L.length; j++) {
      const q = L[(r.rr + j) % L.length];
      if (!this.push(m, q[0], r, 1)) continue;
      if (--q[1] <= 0) {
        L.splice(L.indexOf(q), 1);
        this.znovu = true;
      }
      r.cool = 0.2 / Math.max(1, r.k);
      r.t = 0;
      return this.set(r, 'jede');
    }
    // pás je plný nebo tu žádný není: co se nehne, odnese se po chvíli do skladu
    r.cool = 0.5;
    r.t += 0.5;
    if (r.t >= 20 || !r.outs.length) {
      const q = L.find(q => this.maMisto(q[0]));
      if (q) {
        const n = Math.min(q[1], Math.floor(this.misto(q[0])), 8);
        this.doSkladu(q[0], n);
        q[1] -= n;
        if (q[1] <= 0) {
          L.splice(L.indexOf(q), 1);
          this.znovu = true;
        }
        return this.set(r, 'jede');
      }
    }
    this.set(r, 'plno');
  }
  /** Auto z trasy dovezlo `ks` kusů: patří na rampu překladiště. Po pásu jezdí celé krabičky, zbytek jde rovnou do skladu. Vrací, jestli tu nějaké je. */
  privez(i: string, ks: number): boolean {
    const V = this.rampyPro(i);
    if (!V.length || ks <= 0) return false;
    const n = Math.floor(ks / kus(i)),
      zb = ks - n * kus(i);
    if (zb > 0) add(S.store, { i, n: zb });
    if (!n) return true;
    // víc ramp si dodávku rozdělí tak, aby na nich leželo stejně
    const F = V.map(m => (m.pri || []).reduce((a, q) => a + q[1], 0)),
      D = V.map(() => 0);
    for (let j = 0; j < n; j++) {
      const k = F.indexOf(Math.min(...F));
      F[k]++;
      D[k]++;
    }
    let nova = false;
    V.forEach((m, k) => {
      if (!D[k]) return;
      const L = (m.pri ||= []),
        q = L.find(q => q[0] === i);
      if (q) q[1] += D[k];
      else {
        L.push([i, D[k]]);
        nova = true;
      }
    });
    if (nova) this.index();
    return true;
  }
  /** Která překladiště dodávku převezmou: napřed to, které ji má za úkol, pak zapnuté, ze kterého vede pás k někomu, kdo ji bere. Na pořadí stavby nezáleží. */
  rampyPro(i: string): Mach[] {
    const V = this.y.m.filter(q => q.k === 'prekladiste' && q.hp > 0 && !q.po && (!q.jen || q.jen === i)),
      znamka = (m: Mach) => {
        const r = this.rt.get(m),
          vede = !!r?.outs.some(q => (this.isBelt(q) ? this.leads(q, i) : this.takes(q, i, new Set())) > 0);
        return (m.jen ? 4 : 0) + (r?.vyp ? 0 : 2) + (vede ? 1 : 0);
      },
      Z = V.map(znamka),
      nej = Math.max(...Z);
    return V.filter((_, k) => Z[k] === nej);
  }
  /** Kombajn: naveze polím vodu, sebere úrodu a pošle ji na pás. Bez pásu ji zaveze domů sám. */
  private sklizen(m: Mach, r: Rt, dt: number) {
    const P = r.pol || [],
      L = (m.pri ||= []),
      sat = this.satM(m);
    if (!P.length) return this.set(r, 'ceka', 'pole');
    if (this.odpociva(m.k)) return this.set(r, 'zima');
    if (r.cool <= 0 && L.length) {
      const q = L[0];
      if (r.outs.length ? this.push(m, q[0], r) : this.maMisto(q[0])) {
        if (!r.outs.length) this.doSkladu(q[0], 1);
        r.cool = r.outs.length ? 0.22 : 0.4;
        if (--q[1] <= 0) L.shift();
        else L.push(L.shift()!);
      }
    }
    // bez proudu jede na půl plynu
    m.p += dt * KOMBAJN.s * (RUCNE + (1 - RUCNE) * sat);
    let del = false;
    for (; m.p >= 1; m.p--) {
      if ((m.in.voda || 0) < 1 && !this.dostava(m, 'voda') && this.zeSkladu('voda', 1)) this.give(m, 'voda');
      const n = L.reduce((a, q) => a + q[1], 0);
      r.rr = (r.rr + 1) % P.length;
      for (let j = 0; j < P.length; j++) {
        const p = P[(r.rr + j) % P.length],
          R = this.rec(p);
        if (!R || p.hp <= 0 || p.po) continue;
        if (p.out > 0 && n < KOMBAJN.n) {
          const q = L.find(q => q[0] === R.out);
          p.out--;
          if (q) q[1]++;
          else L.push([R.out, 1]);
          del = true;
          break;
        }
        if ((m.in.voda || 0) >= 1 && this.accept(p, 'voda')) {
          m.in.voda--;
          this.give(p, 'voda');
          del = true;
          break;
        }
      }
    }
    if (del) r.t = 1.6;
    else r.t -= dt;
    this.set(r, r.t > 0 || L.length ? 'jede' : (m.in.voda || 0) < 1 ? 'ceka' : 'jede', r.t > 0 || L.length || (m.in.voda || 0) >= 1 ? '' : 'voda');
  }
  /** Ústav: jedna dávka výkresů, chvíle rýsování a kousek výzkumu. Přebytek podá sousednímu ústavu. */
  private ustav(m: Mach, r: Rt, dt: number, speed: number) {
    if (r.cool <= 0 && r.outs.length)
      for (let j = 0; j < r.outs.length; j++) {
        const q = r.outs[(r.rr + j) % r.outs.length] as Mach,
          i = VYKRESY.find(i => (m.in[i] || 0) > (q.in[i] || 0) + 1);
        // kdo má čidlem stát, tomu se do zásoby neodkládá: výkresy zůstanou tam, kde se pracuje
        if (!i || q.hp <= 0 || q.po || this.rt.get(q)?.vyp) continue;
        m.in[i]--;
        this.prislo?.(m, i, -1);
        this.give(q, i);
        r.rr = (r.rr + j + 1) % r.outs.length;
        r.cool = 0.3;
        break;
      }
    // co po zlevnění stojí míň, než už je hotovo, to je hotové: další výkres to nechce
    dohotov();
    const u = cil();
    if (!u) return this.set(r, 'vyber');
    r.sat = this.satM(m);
    // rozdělaná dávka patří výzkumu, pro který se začala: při změně se výkresy vrátí na stůl
    if (m.p > 0 && m.vy && m.vy !== u.id) {
      for (const i of barvy(UZEL[m.vy])) {
        m.in[i] = (m.in[i] || 0) + 1;
        this.pis('u', i, -1);
      }
      m.p = 0;
    }
    if (m.p <= 0) {
      const B = barvy(u),
        mi = B.find(i => (m.in[i] || 0) < 1);
      if (mi) {
        // rozdělená sada: každý soused má kus a nikdo celek. Vezme si ho ten, komu chybí míň
        const druhu = (q: Mach) => B.filter(i => (q.in[i] || 0) >= 1).length,
          ma = druhu(m);
        for (const q of r.cool <= 0 ? (r.outs as Mach[]) : []) {
          const d = druhu(q);
          if (q.k !== 'ustav' || q.p > 0 || (q.in[mi] || 0) < 1 || d === B.length || d > ma || (d === ma && q.id < m.id)) continue;
          q.in[mi]--;
          this.prislo?.(q, mi, -1);
          this.give(m, mi);
          r.cool = 0.3;
          break;
        }
        return this.set(r, 'ceka', mi);
      }
      for (const i of B) {
        m.in[i]--;
        this.pis('u', i, 1);
      }
      m.p = 1e-6;
    }
    m.vy = u.id;
    m.p += (dt * speed * r.k * (1 + r.b) * (RUCNE + (1 - RUCNE) * r.sat)) / u.t;
    if (m.p >= 1) {
      m.p = 0;
      delete m.vy;
      const n = 1 + this.navic(m);
      this.kyb[this.kyb.length - 1].v += n;
      pridejDavky(n);
    }
    this.set(r, 'jede');
  }
  // ——— vozíky ———
  /** Kam všude vozík z vozovny dojede: přes pásy ano, přes stroje a ploty ne. */
  private cesty(m: Mach, r: Rt) {
    r.pv = this.ver;
    r.kol = this.dojede(m);
  }
  /** Ke kterým strojům se od vozovny opravdu dostane vozík a kudy. Platí i pro vozovnu, která ještě nestojí. */
  dojede(m: Mach): { m: Mach; d: number; c: P2[] }[] {
    const kol: { m: Mach; d: number; c: P2[] }[] = [],
      pod = new Set(this.cells(m).map(([x, z]) => key(x, z))),
      L = this.E.lvl,
      S0 = this.pevne || L.solid,
      [mx, mz] = this.mid(m),
      R = VOZY.r,
      od = new Map<number, number>(),
      Q: number[] = [],
      jde = (x: number, z: number) => {
        if (x < 1 || z < 1 || x >= this.E.w - 1 || z >= this.E.h - 1 || Math.hypot(x + 0.5 - mx, z + 0.5 - mz) > R + 3) return false;
        if (pod.has(key(x, z))) return false;
        const o = this.at.get(key(x, z));
        return o ? this.isBelt(o) : !S0[L.i(x, z)];
      };
    for (const [x, z] of this.cells(m))
      for (const [a, b] of DIR) {
        const k = key(x + a, z + b);
        if (!od.has(k) && jde(x + a, z + b)) {
          od.set(k, -1);
          Q.push(k);
        }
      }
    for (let i = 0; i < Q.length; i++) {
      const k = Q[i],
        x = k % 1000,
        z = Math.floor(k / 1000);
      for (const [a, b] of DIR) {
        const n = key(x + a, z + b);
        if (od.has(n) || !jde(x + a, z + b)) continue;
        od.set(n, k);
        Q.push(n);
      }
    }
    const poradi = new Map(Q.map((k, i) => [k, i]));
    for (const q of this.y.m) {
      if (q === m || !vozimeK(q.k)) continue;
      const [x, z] = this.mid(q);
      if (Math.hypot(x - mx, z - mz) > R) continue;
      let b = -1,
        bi = 1e9;
      for (const [cx, cz] of this.cells(q))
        for (const [a, c] of DIR) {
          const i = poradi.get(key(cx + a, cz + c));
          if (i != null && i < bi) {
            bi = i;
            b = Q[i];
          }
        }
      if (b < 0) continue;
      const c: P2[] = [];
      for (let k = b; k >= 0; k = od.get(k)!) c.push([k % 1000, Math.floor(k / 1000)]);
      kol.push({ m: q, d: c.length, c: c.reverse() });
    }
    return kol;
  }
  /** Tenhle stroj teď kvůli roční době nemá co dělat: pole a kombajn pod sněhem, tavič beze sněhu. */
  private odpociva(k: string): boolean {
    return k === 'tavic' ? !this.env.snih : (k === 'pole' || k === 'kombajn') && (this.env.obd === 0 || !!this.env.spi);
  }
  /** Co stroji nikdo jiný nevozí: [věc, kolik se vejde, bez kolika stojí]. */
  private chce(m: Mach, r: Rt): [string, number, number][] {
    // kdo teď nepracuje, tomu by zásoby jen ležely; doma chybějí
    if (this.odpociva(m.k)) return [];
    if (m.k === 'kulomet') {
      // jakákoliv ráže, které je celá krabička; napřed ta, kterou mu nenosí nikdo jiný
      const L = ['naboje762', 'naboje9', 'naboje12'].filter(i => proStroje(this.c, S.store, i) >= kus(i)),
        i = L.find(i => !this.dostava(m, i)) || L[0];
      return i ? [[i, Math.floor(KULOMET.max / NABOJE[i]), 3]] : [];
    }
    if (m.k === 'ustav') {
      const u = cil();
      return u ? barvy(u).filter(i => !this.dostava(m, i)).map(i => [i, USTAV_MAX, 2]) : []; // prettier-ignore
    }
    if (m.k === 'kombajn') {
      // vodu chce, jen když má co zalévat: pole, které stojí, něco pěstuje a nezalévá ho přehrada
      const zaliva = (r.pol || []).some(p => p.hp > 0 && this.vstupy(p).some(([i]) => i === 'voda'));
      return !zaliva || r.tr.some(t => this.tece1(t, 'voda')) || this.dostava(m, 'voda') ? [] : [['voda', KOMBAJN.n, 4]];
    }
    return this.vstupy(m)
      .filter(([i]) => !(r.tr.length && TEKUTE.includes(i) && r.tr.some(t => this.tece1(t, i))) && !this.dostava(m, i))
      .map(([i, n]) => [i, this.strop(m, n), n]);
  }
  /** Vozí tuhle věc do stroje pás nebo mu ji podává soused? */
  private dostava = (m: Mach, i: string): boolean => !!this.prijede.get(m)?.has(i);
  private vozovny: Mach[] = [];
  private naCeste(m: Mach, i: string): number {
    let n = 0;
    for (const q of this.vozovny) for (const v of this.rt.get(q)?.vz || []) if (v.st === 1 && v.m === m && v.i === i) n += v.n;
    return n;
  }
  /** Najde vozíku nejdůležitější práci. */
  private ukol(m: Mach, r: Rt, v: Vuz): boolean {
    if (r.pv !== this.ver) this.cesty(m, r);
    let best = 0,
      B: { m: Mach; i: string; n: number; c: P2[] } | null = null;
    for (const q of r.kol!) {
      const a = q.m,
        s = this.rt.get(a);
      if (!s || a.bv || a.hp <= 0 || a.po) continue;
      for (const [i, max, nutne] of this.chce(a, s)) {
        const ma = a.k === 'kulomet' ? (a.am || 0) / NABOJE[i] : a.in[i] || 0;
        if (ma >= max * 0.6 && ma >= nutne * 2) continue;
        const cek = ma + this.naCeste(a, i),
          n = Math.min(this.uveze(m), Math.floor(max - cek), Math.floor(proStroje(this.c, S.store, i) / kus(i)));
        if (n < 1) continue;
        const p = (cek < nutne ? 4 : 1.4) + (s.st === 'ceka' && s.miss === i ? 1 : 0) - q.d * 0.04 + n * 0.02;
        if (p > best) [best, B] = [p, { m: a, i, n, c: q.c }];
      }
      const R = this.rec(a);
      if (a.out > 0 && R?.out && !this.maKam(s, R.out) && this.misto(R.out) - this.vezouDomu(R.out) > 1 - 1e-6 && !this.naCesteZpet(a)) {
        const plno = a.out >= Math.max(2, R.n),
          // na malý zbytek se chvíli počká, jestli nepřibude; kdo už nic nevyrábí, ke kterému se jede dřív
          lezi = s.vy?.[0] === a.out && this.cas - s.vy[1] > (s.st === 'jede' ? 120 : 20),
          p = Math.max(lezi ? 0.01 : 0, (plno ? 3 : a.out >= 4 ? 1 : 0) - q.d * 0.04);
        if (s.vy?.[0] !== a.out) s.vy = [a.out, this.cas];
        if (p > best) [best, B] = [p, { m: a, i: '', n: 0, c: q.c }];
      }
    }
    if (!B) return false;
    if (B.n && !this.zeSkladu(B.i, B.n)) return false;
    Object.assign(v, { st: 1, c: B.c, s: 0, i: B.i, n: B.n, zi: '', zn: 0, m: B.m });
    return true;
  }
  /** Kolik vozík uveze naráz: na volžských podvozcích třikrát tolik. */
  uveze = (m: Mach) => VOZY.n * (m.pr?.pv ? VOZIK3 : 1);
  private naCesteZpet(m: Mach) {
    return this.vozovny.some(q => (this.rt.get(q)?.vz || []).some(v => v.st === 1 && v.m === m && !v.n));
  }
  /** Vozík dojel ke stroji: vyloží, co veze, a naloží, co nemá kam jet. */
  private uStroje(v: Vuz, kolik: number) {
    const m = v.m!,
      r = this.rt.get(m),
      n0 = v.n;
    if (!r || m.hp <= 0) return;
    while (v.n > 0 && this.accept(m, v.i)) {
      this.give(m, v.i);
      v.n--;
    }
    const o = this.rec(m)?.out;
    if (o && m.out > 0 && !this.maKam(r, o)) {
      const n = Math.max(0, Math.min(kolik, m.out, Math.floor(this.misto(o) - this.vezouDomu(o) + 1e-6)));
      m.out -= n;
      v.zi = n ? o : '';
      v.zn = n;
    }
    if (v.n < n0 || v.zn) S.stats.vozilo = 1;
  }
  private vozy(m: Mach, r: Rt, dt: number) {
    const V = (r.vz ||= []),
      n = Math.min(VOZY.max, m.voz || VOZY.zaklad),
      sat = this.satM(m);
    while (V.length < n) V.push({ st: 0, c: [], s: 0, i: '', n: 0, zi: '', zn: 0 });
    if (sat < 0.15) return this.set(r, 'stoji');
    const krok = VOZY.v * (1 + silaN('n_vozy')) * (0.4 + 0.6 * sat) * dt;
    let jede = false;
    for (const v of V) {
      if (v.st === 0) {
        if (r.vyp || r.cool > 0) continue;
        if (!this.ukol(m, r, v)) {
          r.cool = 0.6;
          continue;
        }
      }
      jede = true;
      if (v.st === 1) {
        v.s += krok;
        if (v.s >= v.c.length - 1) {
          v.s = v.c.length - 1;
          this.uStroje(v, this.uveze(m));
          v.st = 2;
        }
      } else {
        v.s -= krok;
        if (v.s <= 0) {
          if (v.n) this.doSkladu(v.i, v.n);
          v.n = 0;
          // strop se mohl cestou snížit: co se nevejde, počká na vozíku u vrat
          const n = v.zn ? Math.min(v.zn, Math.max(0, Math.floor(this.misto(v.zi) + 1e-6))) : 0;
          if (n) this.doSkladu(v.zi, n);
          if ((v.zn -= n) > 0) {
            v.s = 0;
            jede = false;
            continue;
          }
          Object.assign(v, { st: 0, s: 0, i: '', n: 0, zi: '', zn: 0, m: undefined });
        }
      }
    }
    // bez zakázky vozíky jen čekají; s nákladem u vrat čekají na místo ve skladu
    this.set(r, jede ? 'jede' : r.vyp ? 'vypnuto' : 'plno', V.find(v => v.zn > 0)?.zi || '');
  }
  /** Co vozíky zrovna vezou a co je v potrubí, ať to při uložení hry nebo odchodu z města nezmizí. */
  naloz() {
    const L: [string, number, 1?][] = this.uVrat.map(([i, n]) => [i, n, 1]);
    for (const r of this.rt.values())
      for (const v of r.vz || []) {
        if (v.n) L.push([v.i, v.n]);
        if (v.zn) L.push([v.zi, v.zn, 1]);
      }
    this.y.nv = L.length ? L : undefined;
    const T = this.trub.filter(t => t.q > 0).map(t => [t.c[0], t.co, t.q] as [number, string, number]);
    this.y.tq = T.length ? T : undefined;
  }
  /** Doplní do stroje ze zásob, co se vejde. Vrací, kolik kusů. */
  naplnit(m: Mach): number {
    let k = 0;
    const L = m.k === 'ustav' ? (cil() ? barvy(cil()!) : VYKRESY) : m.k === 'kulomet' ? Object.keys(NABOJE) : this.vstupy(m).map(q => q[0]);
    for (const i of L)
      while (this.accept(m, i) && this.zeSkladu(i, 1)) {
        this.give(m, i);
        k++;
      }
    return k;
  }
  /** Údržba: každou chvíli opraví nejbližší stroj, co to potřebuje. Bere součástky ze skladu. */
  private udrzba(m: Mach, r: Rt, dt: number) {
    // bez proudu jen čeká, a je to na ní vidět
    if (this.satM(m) < 0.02) return this.set(r, 'stoji');
    m.p += (dt / 24) * this.satM(m);
    if (m.p >= 1) {
      m.p = 1;
      const [x, z] = this.mid(m),
        t = this.y.m
          .filter(
            q =>
              q !== m && !(q.kv && q.hp <= 0) && (q.hp < this.hpMax(q) || sama(q)) && Math.hypot(this.mid(q)[0] - x, this.mid(q)[1] - z) < OPRAVNA.r
          )
          .sort((a, b) => (sama(a) ? 0 : a.hp / this.hpMax(a)) - (sama(b) ? 0 : b.hp / this.hpMax(b)))[0];
      if (!t) return this.set(r, 'jede');
      if (!this.zeSkladu('soucastky', 1)) return this.set(r, 'ceka', 'soucastky');
      m.p = 0;
      // na co je potřeba člověk, to údržba nechá být a spraví aspoň plechy
      if (sama(t)) {
        t.po = t.pd = undefined;
        // sklad zase bere z pásů i z potrubí
        this.index();
      } else {
        const byl = t.hp <= 0;
        t.hp = Math.min(this.hpMax(t), t.hp + 60);
        if (byl) this.dirty = true;
      }
      this.sver++;
      this.opraveno?.(t);
    }
    this.set(r, 'jede');
  }
  /** Stroj v dosahu téhle údržby, na který sama nestačí a čeká na hráče. */
  nadSily(m: Mach): Mach | undefined {
    const [x, z] = this.mid(m);
    return this.y.m.find(q => q.hp > 0 && !!q.po && !q.pd && !sama(q) && Math.hypot(this.mid(q)[0] - x, this.mid(q)[1] - z) < OPRAVNA.r);
  }
  /** Rozbitý stroj zase stojí: hra má přepočítat mřížku. */ dirty = false;
  opraveno?: (m: Mach) => void;
  // ——— haly ———
  halaRec(h: Hala): Rec | undefined {
    const L = this.umim(this.def(h.k)?.recs || []);
    let x = h.co ? podleKlice(L, h.co, h.rec) : undefined;
    x ||= L[h.rec];
    if (x) {
      h.rec = L.indexOf(x);
      h.co = rid(x);
    }
    return x;
  }
  /** Kolik z proudu, co hala chce, do ní opravdu teče: 0 až 1. Samotný sloup u vchodu ještě nic nedává. Když stojí, je to to, co by dostala. */
  halaProud(k: string, h: Hala): number {
    const N = this.nets[this.halaNet.get(k) ?? -1];
    if (!N || !h.n) return 0;
    const t = this.tridaH(h);
    if (h.st === 'jede' && N.n[t] > 0) return N.s[t];
    let zb = N.have + N.aku + (t === 2 ? N.nab : 0);
    for (let q = 0; q <= t; q++) zb -= N.n[q];
    return Math.max(0, Math.min(1, zb / (HALA.kw * h.n)));
  }
  /** kdy do haly naposled tekl proud */ private halaKdy = new Map<string, number>();
  /** Svítí se v hale? Když zdroj jen na chvilku vynechá, světla kvůli tomu neblikají. */
  halaSviti(k: string): boolean {
    const h = this.c.haly?.[k];
    if (!h) return false;
    if (this.mereno && this.halaProud(k, h) > 0.05) this.halaKdy.set(k, S.t);
    const byl = this.halaKdy.get(k);
    if (byl !== undefined) return S.t >= byl && S.t - byl < 4;
    // po načtení ještě není změřeno: rozhodne, jestli do sítě vůbec něco dává proud
    const n = this.halaNet.get(k) ?? -1;
    return !this.mereno && n >= 0 && this.y.m.some(m => this.rt.get(m)?.net === n && m.hp > 0 && ((m.e || 0) > 0 || this.vykon(m) > 0));
  }
  /** Jak rychle hala jede: patra krát ruce krát proud. 1 = jeden stroj na dvoře. */
  halaTempo(k: string, h: Hala) {
    return (
      (h.n + halaV()) *
      0.8 *
      (1 + silaN('n_tempo') + this.remeslo(h.k)) *
      (HALA.bez + (HALA.plna - HALA.bez) * rukyHal(this.c)) *
      (RUCNE + (1 - RUCNE) * this.halaProud(k, h))
    );
  }
  /** Kolik kusů hala udělá za minutu, když dvůr jede rychlostí `dvur`. Náboje se dělají po krabičkách, hráč všude vidí kusy. */
  halaZaMin(k: string, h: Hala, dvur: number) {
    const R = this.halaRec(h);
    return R ? (this.halaTempo(k, h) / R.t) * 60 * R.n * vKrabici(R.out) * dvur : 0;
  }
  /** Měření dvora na dálku: haly jen berou proud a hlásí svoje tempo, dávky za ně počítá den po dni skutečný sklad. */
  oko?: { r: Record<string, number>; stoji: Set<string> };
  /** Vejde se domů celá další dávka, i když vedle dodělají ty, co už jedou? */
  private vejdeDavka(k: string, R: Rec) {
    let n = 0;
    for (const [q, h] of Object.entries(this.c.haly!)) if (q !== k && h.p > 0 && this.halaRec(h)?.out === R.out) n += this.halaRec(h)!.n;
    return this.misto(R.out) - n >= Math.min(R.n, this.vejde(R.out) / kus(R.out));
  }
  /** Co hala dělá nebo na co čeká. Nic přitom nespotřebuje, takže to okno ví hned po změně výrobku. */
  stavHaly(k: string, h: Hala): string {
    if (h.kdy && !bezi(h.kdy, this.hodnoty)) return 'vypnuto';
    const R = this.halaRec(h);
    if (!R || h.n < 1) return 'vyber';
    if (h.p > 0) return 'jede';
    if (!this.vejdeDavka(k, R)) return 'plno';
    const mi = R.in.find(([i, n]) => proStroje(this.c, S.store, i) < n * kus(i));
    return mi ? 'ceka:' + mi[0] : 'jede';
  }
  /** Hala bere z domácích zásob a zase je tam dává. */
  private haly(dt: number, speed: number) {
    const vem = (R: Rec) => {
      for (const [i, n] of R.in) {
        spend([S.store], i, n * kus(i));
        this.pis('s', i, -n);
        this.pis('u', i, n);
      }
    };
    for (const [k, h] of poradiHal(this.c)) {
      const R = this.halaRec(h),
        st = this.oko && h.p <= 0 ? this.stavHaly(k, { ...h, p: 1 }) : this.stavHaly(k, h);
      if (!R || st !== 'jede') {
        h.st = st;
        continue;
      }
      if (this.oko) {
        h.st = this.oko.stoji.has(k) ? 'ceka:' : 'jede';
        this.oko.r[k] = (this.oko.r[k] || 0) + (dt * speed * this.halaTempo(k, h)) / R.t;
        continue;
      }
      if (h.p <= 0) {
        vem(R);
        halaVzala(this.c, k);
        h.p = 1e-6;
      }
      h.st = 'jede';
      h.p += (dt * speed * this.halaTempo(k, h)) / R.t;
      while (h.p >= 1) {
        this.vyrob(R.out, R.n);
        this.doSkladu(R.out, R.n);
        h.p -= 1;
        // další várka jen z toho, co opravdu je; jinak se začne znovu od nuly
        if (this.vejdeDavka(k, R) && maNaDavku(this.c, S.store, R)) {
          vem(R);
          halaVzala(this.c, k);
          h.p = Math.max(1e-6, h.p);
        } else {
          h.p = 0;
          break;
        }
      }
    }
  }
  /** Delší skok: spánek, cesta, zavřená hra. */
  run(sec: number, speed = 1) {
    naraz(this.runPo(sec, speed));
  }
  *runPo(sec: number, speed = 1): Kousky {
    let n = Math.min(sec, 900),
      i = 0;
    while (n > 0) {
      const d = Math.min(0.2, n);
      this.step(d, speed);
      n -= d;
      if (++i % 4 === 0) yield;
    }
  }
  /** Dílna na dvoře hned od začátku: rozbité rypadlo, přetržený pás a sklad u domu. Ukáže víc než návod. */
  starter() {
    const en = this.E.entries.find(e => e.b === this.c.base.b && e.sec === this.c.base.sec);
    if (!en) return;
    const D = (p: P2) => Math.hypot(p[0] - en.out[0], p[1] - en.out[1]),
      h = this.heaps.filter(q => q.k === 'halda_srot').sort((a, b) => D([a.x, a.z]) - D([b.x, b.z]))[0];
    if (!h) return;
    const C: P2[] = [];
    for (let i = -1; i <= 2; i++) C.push([h.x - 2, h.z + i], [h.x + 3, h.z + i], [h.x + i, h.z - 2], [h.x + i, h.z + 3]);
    const r = C.filter(p => !this.why('rypadlo', ...p)).sort((a, b) => D(a) - D(b))[0];
    if (!r) return;
    this.put('rypadlo', r[0], r[1], 0, { hp: 0 });
    const L = this.E.lvl,
      W = this.E.w,
      free = (x: number, z: number) => this.inZone(x, z) && !L.solid[L.i(x, z)] && !L.vozy?.has(L.i(x, z)) && !this.at.has(key(x, z));
    let best: P2[] | null = null,
      bs: P2 | null = null;
    for (let t = 4; t < 11 && !best; t++)
      for (let dz = 2; dz <= t; dz++)
        for (const dx of [t, -t - 1, t - 2, 1 - t]) {
          const s: P2 = [en.out[0] + dx, en.out[1] + dz];
          if (best || Math.hypot(s[0] - r[0], s[1] - r[1]) < 6 || this.why('sklad', ...s)) continue;
          const goal = new Set(this.cells({ k: 'sklad', x: s[0], z: s[1], r: 0 }).map(c => key(...c))),
            from = new Map<number, number>(),
            Q: P2[] = [];
          for (const [x, z] of this.cells({ k: 'rypadlo', x: r[0], z: r[1], r: 0 }))
            for (const [a, b] of DIR)
              if (free(x + a, z + b) && !goal.has(key(x + a, z + b)) && !from.has(key(x + a, z + b))) {
                from.set(key(x + a, z + b), -1);
                Q.push([x + a, z + b]);
              }
          for (let i = 0; i < Q.length && i < 6000; i++) {
            const [x, z] = Q[i];
            if (DIR.some(([a, b]) => goal.has(key(x + a, z + b)))) {
              const p: P2[] = [];
              let k = key(x, z);
              while (k >= 0) {
                p.push([k % 1000, Math.floor(k / 1000)]);
                k = from.get(k)!;
              }
              p.reverse();
              if (p.length > 5 && p.length < 26) {
                best = p;
                bs = s;
              }
              break;
            }
            for (const [a, b] of DIR) {
              const k = key(x + a, z + b);
              if (from.has(k) || goal.has(k) || !free(x + a, z + b)) continue;
              from.set(k, key(x, z));
              Q.push([x + a, z + b]);
            }
          }
        }
    void W;
    if (!best || !bs) return this.krajovyVrak();
    const sk = this.put('sklad', bs[0], bs[1]),
      end = this.cells(sk),
      mid = Math.floor(best.length / 2);
    best.forEach((p, i) => {
      const n = best![i + 1] || end.find(c => Math.abs(c[0] - p[0]) + Math.abs(c[1] - p[1]) === 1)!,
        d = DIR.findIndex(([a, b]) => a === n[0] - p[0] && b === n[1] - p[1]);
      // v krátkém pásu chybí jen jeden díl, v delším tři
      if (Math.abs(i - mid) <= (best!.length > 7 ? 1 : 0)) return;
      this.y.b.push({ x: p[0], z: p[1], d, its: [] });
    });
    this.index();
    this.krajovyVrak();
  }
  /** Čím je kraj známý, to tu po předchozích lidech stojí rozbité: v každém kraji začíná dvůr jinak. */
  krajovyVrak() {
    const k = KRAJOVA[this.c.kraj || ''],
      en = this.E.entries.find(e => e.b === this.c.base.b && e.sec === this.c.base.sec);
    if (!k || !en) return;
    const [w, d] = this.size(k.vrak),
      // ložiskový stroj patří k haldě, ostatní na volné místo kousek od dveří, s ulicí kolem dokola
      volno = (x: number, z: number) => {
        for (let j = -1; j <= d; j++)
          for (let i = -1; i <= w; i++) if (this.at.has(key(x + i, z + j)) || this.E.lvl.solid[this.E.lvl.i(x + i, z + j)]) return false;
        return !this.why(k.vrak, x, z);
      };
    for (let R = 6; R < 26; R++)
      for (let i = 0; i < R * 6; i++) {
        const a = Math.PI / 2 + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / (R * 3),
          x = Math.round(en.out[0] + Math.cos(a) * R - w / 2),
          z = Math.round(en.out[1] + Math.sin(a) * R - d / 2);
        if (!volno(x, z)) continue;
        this.put(k.vrak as StrojKind, x, z, 0, { hp: 0, kv: 1 });
        return;
      }
  }
  private zab: { ver: number; S: Set<number> } | null = null;
  /** Patří to políčko dvoru? Stojí tam stroj, vede pás, nebo tam pás teprve chybí. */
  zabrano(x: number, z: number) {
    if (this.zab?.ver !== this.ver) this.zab = { ver: this.ver, S: new Set(this.dira().map(p => key(...p))) };
    return this.at.has(key(x, z)) || this.zab.S.has(key(x, z));
  }
  /** Mezera v pásu: dlaždice od konce jednoho k začátku dalšího. Prázdné, když nikde nic nechybí. */
  dira(max = 5): P2[] {
    const L = this.E.lvl,
      S0 = this.pevne || L.solid,
      volno = (x: number, z: number) => this.inZone(x, z) && !S0[L.i(x, z)] && !this.at.has(key(x, z)),
      krmeny = (b: Belt) => this.y.b.some(q => q !== b && q.x + DIR[q.d][0] === b.x && q.z + DIR[q.d][1] === b.z),
      /** Dojede se z `n` zase zpátky do `b`? Na vlastní začátek se konec nenapojuje, jezdilo by to dokola. */ kruh = (n: Belt, b: Belt) => {
        const S1 = new Set<Belt>();
        for (let q: Belt | Mach | null | undefined = n; q && this.isBelt(q) && !S1.has(q); q = this.nx.get(q)) {
          if (q === b) return true;
          S1.add(q);
        }
        return false;
      };
    for (const b of this.y.b) {
      const p: P2 = [b.x + DIR[b.d][0], b.z + DIR[b.d][1]];
      if (b.u || !volno(...p)) continue;
      // další pás začíná hned vedle, jen k němu tenhle není natočený
      if (
        [(b.d + 1) % 4, (b.d + 3) % 4].some(s =>
          ((n = this.belt(b.x + DIR[s][0], b.z + DIR[s][1])) => !!n && !n.u && n.d === s && !krmeny(n) && !kruh(n, b))()
        )
      )
        return [[b.x, b.z]];
      const od = new Map<number, number>([[key(...p), -1]]),
        Q: P2[] = [p];
      for (let i = 0; i < Q.length; i++) {
        const [x, z] = Q[i],
          o: P2[] = [];
        for (let k = key(x, z); k >= 0; k = od.get(k)!) o.push([k % 1000, Math.floor(k / 1000)]);
        for (const [a, c] of DIR) {
          const n = this.belt(x + a, z + c),
            k = key(x + a, z + c);
          if (n && n !== b && !krmeny(n) && !kruh(n, b) && (DIR[n.d][0] !== -a || DIR[n.d][1] !== -c)) return o.reverse();
          if (o.length < max && !od.has(k) && volno(x + a, z + c)) {
            od.set(k, key(x, z));
            Q.push([x + a, z + c]);
          }
        }
      }
    }
    return [];
  }
  /** Kam dojede, co rypadlo naloží: [dojede to někam, kde to někdo vezme, slepé konce pásů]. Bez rypadla se nemá odkud začít. */
  private odRypadla(): [boolean, Belt[]] {
    const Q: (Belt | Mach)[] = this.y.m.filter(m => m.k === 'rypadlo'),
      S0 = new Set(Q),
      konce: Belt[] = [];
    if (!Q.length) return [true, konce];
    for (let i = 0; i < Q.length; i++) {
      const o = Q[i],
        dal = this.isBelt(o) ? [this.nx.get(o) || null] : o.k === 'rypadlo' || o.k === 'vyhybka' ? this.rt.get(o)?.outs || [] : null;
      // stroj, který si to vezme: sklad, pec nebo cokoliv, z čeho to dál rozváží
      if (!dal) return [true, []];
      for (const n of dal)
        if (!n) konce.push(o as Belt);
        else if (!S0.has(n)) (S0.add(n), Q.push(n));
    }
    return [false, konce];
  }
  /** Dojede šrot od rypadla až do skladu nebo do stroje? */
  pasDojede = () => this.odRypadla()[0];
  /** Pás od rypadla končí naprázdno: políčka od jeho konce k nejbližšímu skladu nebo peci. Prázdné, když vede, nebo tudy cesta není. */
  konecPasu(max = 14): P2[] {
    const [jede, konce] = this.odRypadla(),
      L = this.E.lvl,
      S0 = this.pevne || L.solid,
      volno = (x: number, z: number) => this.inZone(x, z) && !S0[L.i(x, z)] && !this.at.has(key(x, z)),
      cil = (x: number, z: number) => DIR.some(([a, c]) => ['sklad', 'pec'].includes(this.mach(x + a, z + c)?.k || ''));
    let o: P2[] = [];
    if (jede) return o;
    for (const b of konce) {
      const p: P2 = [b.x + DIR[b.d][0], b.z + DIR[b.d][1]];
      if (b.u || !volno(...p)) continue;
      const od = new Map<number, number>([[key(...p), -1]]);
      for (const Q: [P2, number][] = [[p, 1]]; Q.length;) {
        const [[x, z], n] = Q.shift()!;
        if (cil(x, z)) {
          const T: P2[] = [];
          for (let k = key(x, z); k >= 0; k = od.get(k)!) T.push([k % 1000, Math.floor(k / 1000)]);
          if (!o.length || T.length < o.length) o = T.reverse();
          break;
        }
        if (n >= max) continue;
        for (const [a, c] of DIR)
          if (!od.has(key(x + a, z + c)) && volno(x + a, z + c)) {
            od.set(key(x + a, z + c), key(x, z));
            Q.push([[x + a, z + c], n + 1]);
          }
      }
    }
    return o;
  }
  /** Kudy pojede materiál po chybějících políčkách: k dalšímu z nich, z posledního do pásu, který na něj čeká, nebo do skladu či pece. */
  smery(D: P2[]): number[] {
    return D.map(([x, z], i) => {
      const n = D[i + 1],
        o = D[i - 1];
      if (n) return DIR.findIndex(([a, b]) => a === n[0] - x && b === n[1] - z);
      const L = [0, 1, 2, 3].filter(d => {
        const q = this.belt(x + DIR[d][0], z + DIR[d][1]);
        return q && q.d !== (d + 2) % 4 && !(o && o[0] === q.x && o[1] === q.z);
      });
      return (
        L.find(d => this.belt(x + DIR[d][0], z + DIR[d][1])!.d === d) ??
        L[0] ??
        Math.max(
          0,
          DIR.findIndex(([a, b]) => ['sklad', 'pec'].includes(this.mach(x + a, z + b)?.k || ''))
        )
      );
    });
  }
  /** Oprava: co to stojí. */
  fixCost(m: Mach): [string, number][] {
    return cenaOpravyStroje(this.c, m, [S.store, S.inv]);
  }
  live() {
    return this.y.m.some(m => !ZABRANY.has(m.k) && m.k !== 'sloup') || Object.keys(this.c.haly || {}).length > 0;
  }
  running() {
    let n = 0;
    for (const m of this.y.m) if (this.def(m.k).recs && this.rt.get(m)?.st === 'jede') n++;
    for (const h of Object.values(this.c.haly || {})) if (h.st === 'jede') n += h.n;
    return n;
  }
  /** Tolik jich tu ještě nikdy nestálo. Zbourat a postavit znovu se nepočítá. */
  rekord(k: string, n: number): boolean {
    const P = (this.y.nej ||= {});
    if (n <= (P[k] || 0)) return false;
    P[k] = n;
    return true;
  }
  tally(k: string) {
    return this.y.m.filter(m => m.k === k && m.hp > 0).length;
  }
}
/** Sklad, do kterého může z potrubí stéct, co je navíc: stojí a nikdo v něm nepřekáží. */
const berePrepad = (m: Mach) => m.k === 'sklad' && m.hp > 0 && !m.po;
const sama = (m: Mach) => !!m.po && PORUCHY_SAMY.has(m.po);
/** Poruchy, které zvládne údržba bez lidí: závady, škůdci, voda a písek. Co se musí domluvit nebo vystát, to čeká na hráče. */
export const PORUCHY_SAMY = new Set(['lozisko', 'zkrat', 'ucpane', 'zamrzle', 'krysy', 'zaplava', 'pisek']);

// Adresy: kam jít a proč je který byt označený. Čerpá z toho mapa, dveře, šipky, seznam úkolů i zápisník, ať všude stojí totéž.
import { slovoParty } from './prespolni';
import { kdeZije } from './ulice';
import type { Hra } from './base';
import { S, City, Job, Ukol, Clovek, kg, maxKg, povol, tihne, volne, zRuky } from '../core/state';
import { hash } from '../core/rng';
import { flatNo } from '../world/interior';
import { jmenoDomu, jmenoPatra, obytny } from '../world/domy';
import { BEH_NRG, CO_HLEDAJI } from '../data/rules';
import { objednany, Npc } from './people';
import type { Game } from './game';
import { HROMADKA } from './odlozene';
import { kdeSidli } from './obsazeni';
import { blato } from './pravidla';
import { spech } from './plizeni';
import type { Odchod } from './podzemi';
type Kde = [number, number, number, number];
/** Co stín najde, když má celý vchod prohledaný. */
export const SCHOVKA = 'Schovka ve zdi';
const cast = (k: string) => k.split('/').map(Number) as Kde;
/** „byt 15“, a kde se byty nečíslují, aspoň patro. */
export function bytCs(G: Game, k: string): string {
  const [b, s, f, n] = cast(k),
    B = G.city.blds[b];
  return B && obytny(B) ? 'byt ' + flatNo(B.floors, s, f, n) : jmenoPatra(f);
}
/** „dům 28, vchod 2, 1. patro, byt 15“. Bez čísla bytu do míst, kde je málo prostoru. */
export function adresa(G: Game, k: string, byt = true): string {
  const [b, s, f] = cast(k),
    B = G.city.blds[b];
  if (!B) return '';
  const d = jmenoDomu(B, s);
  if (f === undefined) return d[0].toLowerCase() + d.slice(1);
  return [d[0].toLowerCase() + d.slice(1), jmenoPatra(f), byt && obytny(B) ? bytCs(G, k) : ''].filter(Boolean).join(', ');
}
/** Kolik minut stojí jeden krok venku a kolik v běhu. */
export const MIN_KROK = 0.42;
export const MIN_BEH = 0.28;
/** Kolik minut stojí krok pod střechou a pod zemí a kolik vylézt po žebříku. */
export const MIN_DOMA = 0.15;
export const MIN_ZEBRIK = 2;
/** Kolik herních minut uteče za vteřinu na dvoře, kde běží stroje. */
export const MIN_DVUR = 0.5;
type Pole = [number, number];
/** Cesta po ulici z místa na místo; vlastními zábranami hráč projde. Začíná na poli, na kterém `od` leží: hráč venku stojí i mezi nimi. */
export const trasa = (G: Game, od: Pole, kam: Pole | Pole[]): Pole[] | null =>
  G.city.lvl.mine(() => G.city.lvl.path([Math.floor(od[0]), Math.floor(od[1])], kam, { near: false }));
/** Kolik síly vezme jeden krok navíc k tomu, co ubírá čas: brodění, běh a náklad nad mez. Platí to i při chůzi doopravdy. */
export const silaKroku = (bl: number, beh: boolean, pretizen = zaNaklad()) => (bl > 1.2 ? 0.04 * bl : 0) + (beh ? BEH_NRG : 0) + pretizen;
/** Co na každém kroku vezme přetížený batoh. */
const zaNaklad = () => (kg() > maxKg() ? Math.min(0.24, 0.02 + (kg() / maxKg() - 1) * 0.2) : 0);
/** Od kolika síly se ještě běží. */
export const SILA_BEH = 3;
export interface Chuze {
  min: number;
  /** kolik síly to vezme, nejvýš kolik jí je */ sil: number;
  /** dojdou síly dřív než cesta: od té chvíle ubývá zdraví */ dojdou: boolean;
}
/**
 * Co stojí dojít těmihle poli: minuty a síly. Na ulici se platí za krok, na dvoře, kde běží stroje, ubíhá čas podle hodin.
 * Běží se, jen dokud na to má hráč sílu a není přetížený.
 */
export function odhadChuze(G: Game, L: Pole[], beh = false, /** kudy se na ulici teprve vyjde */ od?: Odchod): Chuze {
  const dvur = G.yard?.live() ? G.yard : null,
    svizne = beh && tihne(true) > tihne() * 1.1;
  const unava = G.tok()[3] || 0,
    nes = zaNaklad();
  let sil = S.nrg,
    t = 0,
    dojdou = false,
    [px, pz] = G.floor ? L[0] || [0, 0] : [G.me.x, G.me.z];
  // pod zemí je krok krátký a po žebříku se leze chvíli
  for (const _ of od?.dole || []) {
    const dt = MIN_DOMA * (G.plizi ? 1.5 : 1);
    t += dt;
    sil -= dt * unava + silaKroku(1, svizne && sil > SILA_BEH, nes);
  }
  if (od?.zebrik) ((t += MIN_ZEBRIK), (sil -= MIN_ZEBRIK * unava));
  for (const [x, z] of L) {
    const bezi = svizne && sil > SILA_BEH,
      bl = blato(G, x, z),
      d = Math.hypot(x - px, z - pz);
    const dt = dvur?.inZone(x, z)
      ? (MIN_DVUR * (G.fast || 1) * (d < 2 ? d : 1)) / G.speed(bezi)
      : (bezi ? MIN_BEH : MIN_KROK) * bl * (G.plizi && !bezi ? 1.5 : 1);
    t += dt;
    sil -= dt * unava + silaKroku(bl, bezi, nes);
    if (sil <= 0) ((dojdou = true), (sil = 0));
    [px, pz] = [x, z];
  }
  return { min: t, sil: Math.max(0, S.nrg - sil), dojdou };
}
export const minutChuze = (G: Game, L: Pole[], beh = false, od?: Odchod) => odhadChuze(G, L, beh, od).min;
/** Proč běh teď nepomůže; '' = pomůže. */
export const procNeBeh = () => (S.nrg <= SILA_BEH ? 'Nemáš na běh síly.' : tihne(true) > tihne() * 1.1 ? '' : 'Neseš toho moc, běh by nepřidal.');
/** Jak dlouho se na adresu jde pěšky (minuty); kdo je v domě, počítá se mu to od vchodu. */
export function chuzeMin(G: Game, k: string): number {
  const [b, s] = cast(k),
    ven = (b: number, s: number) => G.city.entries.find(e => e.b === b && e.sec === s)?.out,
    od: Pole | undefined = G.floor ? ven(G.floor.b.id, G.floor.sec) : [G.me.x, G.me.z],
    kam = ven(b, s);
  return od && kam ? Math.round(minutChuze(G, trasa(G, od, kam) || [])) : 0;
}
/** Cesty k šipkám na okraji obrazu: kdo po nich jde, tomu se jen krátí. Znovu se hledá, až když z cesty sejde. */
let cestyK = new Map<string, { L: Pole[] | null; t: number; /** pole, pro které platí `m` */ p: string; m: number | null }>(),
  cestyM: unknown = null,
  cestyT = 0;
/** Za kolik minut se tam dojde skutečnou cestou, kdyby se na ni teď kliklo: kdo se plíží, plíží se dál. null = cesta tam nevede. */
export function minutKam(G: Game, kam: Pole | Pole[]): number | null {
  const ted = performance.now(),
    { x, z } = G.me;
  if (cestyM !== G.city) [cestyM, cestyK] = [G.city, new Map()];
  // už tam jde: zbytek cesty zná sám
  const jde = G.me.path,
    cil = jde[jde.length - 1];
  if (cil && ((Array.isArray(kam[0]) ? kam : [kam]) as Pole[]).some(q => cil[0] === q[0] && cil[1] === q[1])) return minutChuze(G, jde, G.me.run);
  const k = kam.join(),
    beh = spech(G),
    p = x + ',' + z + beh;
  let c = cestyK.get(k);
  // dokud hráč stojí na místě, není co přepočítávat
  if (c?.p === p && ted - c.t < 2000) return c.m;
  const i = c?.L ? c.L.findIndex(q => q[0] === x && q[1] === z) : -1;
  if (!c || (i < 0 && ted - cestyT > 400)) {
    const L = trasa(G, [x, z], kam);
    cestyT = ted;
    c = { L: L && [[x, z], ...L], t: ted, p, m: L && minutChuze(G, L, beh) };
    cestyK.set(k, c);
  } else if (i >= 0) Object.assign(c, { t: ted, p, m: minutChuze(G, c.L!.slice(i + 1), beh) });
  return c.m;
}
/** Jméno, které už na dopise do tohohle bytu stojí. */
const naObalce = (G: Game, k: string) =>
  (G.c.board || []).find(j => j.i === 'dopis' && j.key === k && j.kdo)?.kdo ||
  (S.ukoly || []).find(u => u.k === 'vzkaz' && u.mesto === S.city && u.key === k && u.pro)?.pro ||
  // kdo se podepsal na lístek, ten bydlí tam, kde se za něj rozsvítilo
  G.c.vzp?.[k]?.jm;
/** Kdo na dopis čeká. Stejný člověk stojí za dveřmi, až tam hráč přijde. */
export function adresatN(G: Game, k: string): Npc | null {
  const id = G.c.adr?.[k];
  if (!id) return null;
  // koho hráč hledá, toho zná jménem
  const h = (S.ukoly || []).find(u => u.k === 'najit' && u.osud === 'zije' && u.mesto === S.city && u.key === k)?.jm;
  return h ? objednany(id, hash(k + G.c.seed), h, { zena: false, vek: 1 }) : objednany(id, hash(k + G.c.seed), naObalce(G, k));
}
export const adresat = (G: Game, k?: string): Clovek | null => (k ? adresatN(G, k)?.c || null : null);
/** Co se má v bytě najít: u jednoho úkolu pořád totéž. */
export const hledanaVec = (j: Job) => CO_HLEDAJI[hash(j.id) % CO_HLEDAJI.length];
/** Vede do domu vůbec nějaký vchod? Do rozestavěného ne: nikdo v něm nebydlí a nikdo se tam nedostane. */
export const maVchod = (G: { city: { entries: { b: number; sec: number }[] } }, k: string): boolean => {
  const [b, s] = k.split('/').map(Number);
  return G.city.entries.some(e => e.b === b && e.sec === s);
};
/** Nemá už komu dopis předat: byt je můj, vchod je můj, nedá se tam dojít, nebo adresát nežije či odešel. */
export function bezAdresata(G: Hra, k: string): boolean {
  const c = G.c;
  return !maVchod(G, k) || c.own.includes(k) || !!c.houses[k.split('/').slice(0, 2).join('/')]?.mine || odstehovany(G, k);
}
/** Slíbený dopis: dokud adresát v bytě bydlí, předá se jemu, i když vchod mezitím patří hráči. */
export const adresatPryc = (G: Hra, k: string) => !maVchod(G, k) || G.c.own.includes(k) || odstehovany(G, k);
/** Čekal tu někdo na dopis a už tu nebydlí: odešel, přidal se k hráči, nebo nežije. Byt po něm je prázdný. */
export function odstehovany(G: Game, k: string): boolean {
  const c = G.c,
    id = c.adr?.[k];
  if (!id) return false;
  const n = adresatN(G, k)!;
  return !!(n.gone || n.left || c.met[id] || c.dead[id] || n.c?.mrtvy);
}
/** Doplní k úkolu jméno a adresu, ať je hra umí napsat i z jiného města. */
export function popisJob(G: Hra, j: Job) {
  if (!j.key || !G.c.board?.includes(j)) return;
  j.kde = adresa(G, j.key);
  if (j.i === 'dopis') j.kdo ||= adresat(G, j.key)?.name;
}
export function popisUkol(G: Hra, u: Ukol) {
  if (!u.key || u.mesto !== S.city) return;
  u.kde = adresa(G, u.key);
  if (u.k === 'vzkaz') u.pro ||= adresat(G, u.key)?.name;
}
/** Jméno slibu: u dopisu hlavně komu, od koho je až na druhém místě. */
export const ukolCs = (u: Ukol) => (u.k === 'vzkaz' && u.pro ? 'Dopis pro: ' + u.pro : u.k === 'najit' && u.jm ? 'Najít: ' + u.jm : u.cs);
/** Vysvětlivka k úkolu z nástěnky a k dopisu: co s ním a kam. Tvar pro data-tip. */
export function tipJob(G: Hra, j: Job): string {
  const kde = j.key ? 'kde=' + (j.kde || adresa(G, j.key)) : '',
    co =
      j.i === 'dopis'
        ? 'Dej ho do ruky. Zaplatí ti hned u dveří.'
        : j.k === 'byt'
          ? j.h
            ? 'Máš to. Odevzdej to u nástěnky.'
            : 'Prohledej tam skříně a pak zpátky k nástěnce.'
          : j.k === 'parta'
            ? j.h >= j.n
              ? 'Jsou pryč. Řekni to u nástěnky.'
              : `Přišli z horšího místa, takže jsou silnější než zdejší.`
            : j.k === 'oprav'
              ? j.h
                ? 'Jede. Řekni to u nástěnky.'
                : `Dole ve vchodě u schránek.${povol('elektrikar') ? '' : ' Chce to dvě součástky.'}`
              : j.k === 'zabij'
                ? `Nejspíš ${kdeZije(G, j.i)}. Počítají se i jim podobní, a kdo uteče nebo se vzdá, taky.`
                : `Odevzdáš u nástěnky. Bere se i ze skladu${zamceno(j) ? ', zamčené ne' : ''}.`;
  const kv = [
    kde,
    j.od ? 'napsal=' + j.od : '',
    j.mal ? 've městě chybí=platí víc=1' : '',
    j.k === 'parta' && j.h < j.n ? `stačíš na ně=${slovoParty(j)};odtáhnou po dni=${j.do}` : ''
  ]
    .filter(Boolean)
    .join(';');
  return `${G.jobName(j)}|${co}|${kv}|Klik: všechny úkoly.`;
}
/** Co udělat se slibem z rádia. */
const CO_SLIB: Record<string, string> = {
  h_svetlo: 'Oprav trafostanice, přiveď proud a zvedni vypínač v okně Moc.',
  h_dum: 'Poraz toho, kdo tu budovu drží. Pak je tvoje.',
  h_pan: 'Najdi ho v sídle. Boj, peníze, nebo slovo.'
};
export function tipUkol(G: Hra, u: Ukol): string {
  if (u.hl)
    return `${ukolCs(u)}|${CO_SLIB[u.k] || ''}|${u.key ? 'kde=' + adresa(G, u.key, false) : ''}|Slíbil${S.zena ? 'a' : ''} jsi to. Nespěchá to.`;
  const od = u.kdo && S.lide[u.kdo]?.name;
  return `${ukolCs(u)}|${u.k === 'vzkaz' ? 'Dej ho do ruky.' : u.k === 'najit' ? 'Je tam on, nebo co po něm zůstalo.' : 'Slíbil' + (S.zena ? 'a' : '') + ' jsi to.'}|${[od ? 'slib pro=' + od : '', u.kde ? 'kde=' + u.kde : ''].filter(Boolean).join(';')}|Klik: všechny úkoly.`;
}
export type CilT = 'parta' | 'dopis' | 'hledat' | 'oprav' | 'dluh' | 'tip' | 'veci' | 'sef' | 'uvnitr';
export interface Cil {
  k: string;
  t: CilT;
  ic: string;
  /** celá věta do vysvětlivky */ cs: string;
}
/** Jedním slovem ke dveřím a ke vchodu. */
export const CIL_CS: Record<CilT, string> = {
  parta: 'přespolní',
  dopis: 'dopis',
  hledat: 'hledej',
  oprav: 'oprav výtah',
  dluh: 'dluh',
  tip: 'tip',
  veci: 'tvoje věci',
  sef: 'pán kraje',
  uvnitr: 'zavření'
};
/** Druhy tipů: co na adrese má být, z čeho se to vylosuje, a „jsou tam zásoby“ proti „je tam výzbroj“. */
export const TIPY: Record<string, [string, string, string?]> = {
  zasoby: ['zásoby', 'zasoby'],
  leky: ['léky', 'lekar'],
  zbrane: ['výzbroj', 'zbrane', 'je'],
  cennosti: ['cennosti', 'trezor']
};
/** „Prý jsou tam léky“, „Prý je tu výzbroj“ */
export const pryTam = (co = '', kde = 'tam') => {
  const T = TIPY[co] || TIPY.zasoby;
  return `Prý ${T[2] || 'jsou'} ${kde} ${T[0]}`;
};
/** Kolik z toho, co lístek chce, má hráč pod zámkem: to se z ruky nedá, dokud ho neodemkne. */
export const zamceno = (j: Job) => (j.k === 'sezen' ? volne(S.inv, j.i) + volne(S.store, j.i) - zRuky([S.inv, S.store], j.i) : 0);
/** Pytle, které patří hráči, a co o nich říct na mapě. */
const MOJE_PYTLE: Record<string, [CilT, string, string]> = {
  'Tvoje věci': ['veci', 'bag', 'Tady leží tvoje věci'],
  'Roztrhaný batoh': ['veci', 'bag', 'Tady leží tvoje věci'],
  'Tvoje boty': ['veci', 'boot', 'Tady leží tvoje boty'],
  [SCHOVKA]: ['tip', 'crate', 'Schovka ve zdi']
};
/** Pytle, ve kterých v domech ještě něco je. Značka platí přesně tak dlouho jako ty věci. */
export function pytle(c: City): { k: string; co: [CilT, string, string] }[] {
  const o: { k: string; co: [CilT, string, string] }[] = [];
  for (const [id, L] of Object.entries(c.boxes)) {
    const [p, kde, xz, cs, n] = id.split('|'),
      co = p === 'pytel' && L.length && MOJE_PYTLE[cs];
    if (!co || !/^\d+\/\d+\/-?\d+$/.test(kde)) continue;
    // starší hra byt k pytli nezapsala: řekne ho stará značka na tomtéž patře
    const byt = n || (xz[0] === '?' ? xz.slice(1) : c.tips.find(t => VECI.includes(t.ic) && t.key.startsWith(kde + '/'))?.key.split('/')[3]) || '0';
    o.push({ k: kde + '/' + byt, co });
  }
  return o;
}
/** Značky k věcem hráče, jak je zapisovaly starší verze. */
export const VECI = ['poklad', 'bag', 'boot'];
/** Je ten pytel hráčův, nebo aspoň po někom jeho? Na cizí pořádek v domě nemá vliv. */
export const mujPytel = (id: string) => {
  const q = id.split('|');
  return q[0] === 'pytel' && (q[3] === HROMADKA || (q[3] !== SCHOVKA && q[3] in MOJE_PYTLE) || /^Věci: /.test(q[3]));
};
/** Všechny byty v tomhle městě, kam má hráč proč jít. */
export function cile(G: Hra): Cil[] {
  const c = G.c,
    o: Cil[] = [],
    ma = new Set<string>(),
    dej = (k: string | undefined, t: CilT, ic: string, cs: string) => {
      if (!k) return;
      ma.add(k);
      o.push({ k, t, ic, cs });
    };
  for (const j of c.board || [])
    if (j.on && j.k === 'byt' && !j.h) dej(j.key, j.i === 'dopis' ? 'dopis' : 'hledat', j.i === 'dopis' ? 'dopis' : 'search', G.jobName(j));
  for (const j of c.board || []) if (j.on && j.k === 'parta' && j.h < j.n) dej(j.key, 'parta', 'swords', `Přespolní ${j.kdo}, je jich ${j.n - j.h}`);
  for (const j of c.board || []) if (j.on && j.k === 'oprav' && !c.houses[j.key!]?.vytah) dej(j.key + '/0/0', 'oprav', 'up', 'Oprav tu výtah');
  for (const u of S.ukoly || [])
    if (u.key && u.hl && u.mesto === S.city) dej(u.key, 'uvnitr', u.ic, ukolCs(u));
    else if (u.key && !u.hot && u.mesto === S.city) dej(u.key, u.k === 'vzkaz' ? 'dopis' : 'hledat', u.k === 'vzkaz' ? 'dopis' : 'search', ukolCs(u));
  for (const s of S.smenky || []) if (s.mesto === S.city) dej(s.key, 'dluh', 'coin', `Dluží ti ${Math.round(s.kolik)} ₽: ${s.kdo}`);
  for (const p of pytle(c)) if (!ma.has(p.k)) dej(p.k, ...p.co);
  for (const t of c.tips)
    if (!ma.has(t.key)) {
      // starší značka ukazovala přízemí, ať pán sedí kdekoliv
      if (t.ic === 'crown') dej((c.sef && t.key.startsWith(c.sef + '/') && kdeSidli(G)) || t.key, 'sef', 'crown', 'Tady sídlí pán kraje');
      else if (['crate', 'skull'].includes(t.ic)) dej(t.key, 'tip', 'crate', pryTam(t.co, 'tu'));
      else if (t.ic === 'zpet') dej(t.key, 'tip', 'zpet', 'Něco se tu změnilo');
      else if (t.ic === 'window') dej(t.key, 'tip', 'window', t.co ? t.co[0].toUpperCase() + t.co.slice(1) : 'Svítí se tu');
      // ostatní je zbytek po hotovém úkolu
    }
  return o;
}
/** Cíle za jedním vchodem: co na něj napsat. */
export function napis(G: Hra, L: Cil[]): { ic: string; l: string } {
  const t = L[0].t,
    stejne = L.every(q => q.t === t);
  if (stejne && t === 'oprav') return { ic: 'up', l: 'Oprav výtah' };
  if (L.length === 1) return { ic: L[0].ic, l: `${CIL_CS[t][0].toUpperCase() + CIL_CS[t].slice(1)}: ${bytCs(G, L[0].k)}` };
  return { ic: stejne ? L[0].ic : 'quest', l: stejne && t === 'dopis' ? 'Dopisy: ' + L.length : 'Cíle: ' + L.length };
}
/** Cíle po vchodech: „dům/vchod“ → co tam hráče čeká. */
export function cilePodleVchodu(G: Hra): Map<string, Cil[]> {
  const M = new Map<string, Cil[]>();
  for (const q of cile(G)) {
    const v = q.k.split('/').slice(0, 2).join('/');
    M.has(v) ? M.get(v)!.push(q) : M.set(v, [q]);
  }
  return M;
}
/** Kde přesně za vchodem cíl je. Výtah se spravuje dole, žádný byt k němu nepatří. */
export const kdeCil = (G: Hra, q: Cil) => (q.t === 'oprav' ? 'přízemí' : bytCs(G, q.k));
/** Řádky do vysvětlivky: byt a proč tam jít. */
export const radkyCilu = (G: Hra, L: Cil[]): [string, string][] => L.slice(0, 5).map(q => [kdeCil(G, q), q.cs]);

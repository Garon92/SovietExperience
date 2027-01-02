// Kdo doma bydlí: jedno číslo, žádná jména. Nikdo je neverbuje. Přijdou sami, když je kam, čím topit, co jíst,
// kdo je ohlídá a když je o tvém světle slyšet. Odejdou jen kvůli hladu nebo zimě, a dřív to řeknou.
import { darPodz } from './podzemi';
import { slysetZdi } from './pohlednice';
import { kabatu, nalevaSe, topiMesto } from './krajove';
import { topiVanice, trpeli, zuri } from './vanice';
import type { Hra } from './base';
import { spravStroje } from './yard';
import {
  S,
  City,
  House,
  Crew,
  St,
  clamp,
  dayN,
  has,
  it,
  jeZam,
  mod,
  radsiNe,
  spend,
  stat,
  take,
  tempV,
  volne,
  kapsa,
  cityS,
  add,
  mk
} from '../core/state';
import { R, hash } from '../core/rng';
import { mn } from '../core/rod';
import { ITEMS } from '../data/items';
import { MYRULES } from '../data/rules';
import { bytyPatra, jeDum, obytny, patro } from '../world/domy';
import { platny, seProudem } from './domov';
import { kolikParty } from './parta';
import { proud } from './stanice';
import { vedleHrnce } from './paluba';
import { drziVyd } from './vydani';
import { drzi, skladV, svych } from './dvory';
import { odstehovany } from './adresa';
import { domov, maDomov } from './svet';
import { hlavniZ } from './moc';
import { zapis } from './denik';
import { veVagonu } from './vagon';
import { zDaru } from './dary';
import { verejnych } from './pristav';
import { lakaU } from './mojeulice';
import { slysiVsichni } from './vysilani';
import { odpracuj, stranou } from './prace';
/** Kolik lidí se vejde do bytu; v domku bydlí celá rodina a počítá se za dva byty. */
export const NA_BYT = 3;
/** Kolik lidí bydlí v jedné maringotce. */
export const V_MARINGOTCE = 8;
/** Tolik se jich uživí a zahřeje samo: mají svoje zásoby a svoje kamínka. */
export const SAMI = 12;
/** Čím déle tu žijí, tím víc si jich poradí bez hráčova skladu. Kdo z domova nejezdí, tomu dům pomalu přibývá. */
export const sami = (c: City) => Math.min(36, SAMI + Math.floor(Math.max(0, dayN() - (c.lidiOd ?? dayN())) / 6));
/** Kolik lidí ohřeje za den jedno uhlí a kolik jídla za den sní jeden člověk. */
const NA_UHLI = 6,
  JI = 0.5;
/** Na kolik dní dopředu se chce mít zásoba, aby se lidé nebáli přijít. */
const ZASOBA = 5;
/** Kolik jídla a uhlí si lidé nechají pro hráče a jeho partu. */
const REZ = { jidlo: 6, teplo: 4 };
export type Smer = NonNullable<City['hlavne']>;
export const SMERY: { id: Smer; cs: string; ic: string; t: string }[] = [
  { id: 'stroje', cs: 'Stroje', ic: 'gears', t: 'Dvůr a haly jedou rychleji. V noci se opraví, co je rozbité.' },
  { id: 'hlidka', cs: 'Hlídka', ic: 'shield', t: 'Dům se lépe brání.' },
  { id: 'sber', cs: 'Sběr', ic: 'crate', t: 'Každý den nanosí dřevo, dráty a cihly.' },
  { id: 'zahrady', cs: 'Zahrady', ic: 'plant', t: 'Pěstují si jídlo sami.' }
];
const dum = (b: number, s: number) => b + '/' + s;
/** Jde v domě proud i topení? Teprve pak se sem někdo nastěhuje. */
export const opraveny = (h?: House) => !!(h?.el && h.top);
/** Kdo má jméno: parta, která jde s hráčem, a pár lidí doma, ze kterých si vybírá. */
export const kolikJmen = () => kolikParty() + 3;
/** Kolik lidí se jménem by se ještě vešlo, kdyby byl domov v `id`. Kdo zůstal ve starém domově, o toho se stará správce: místo v novém nebere. */
export const volnoJmen = (id = domov()) => Math.max(0, kolikJmen() - S.parta.length - (S.cities[id]?.crew.length || 0));
/** Kolik lidí tu žije i s partou. Hráč se nepočítá. */
export const zije = (c: City) => (c.lidi || 0) + c.crew.length + (c.id === domov() ? S.parta.length : 0);
/** Kolik bytů ve vchodě jde obydlet: pod halou, bez hráčova bytu a bez cizích. */
export function bytuVe(G: Hra, b: number, s: number): number {
  const B = G.city.blds[b];
  if (!B) return 0;
  // z chalupy přestavěné celé na dílnu už se bydlet nedá
  if (jeDum(B)) return patraHaly(G, dum(b, s)).length >= pater(G, b, s) ? 0 : b === G.c.base.b ? 1 : 2;
  if (!obytny(B)) return 0;
  return volneByty(G, b, s).length;
}
/** O kolik míst k bydlení přijde město, když se z patra stane hala. Počítá se stejně jako kapacita domu. */
export function mistNaPatre(G: Hra, d: string, f: number): number {
  const [b, s] = d.split('/').map(Number),
    B = G.city.blds[b];
  if (!B || f < 0 || !opraveny(G.c.houses[d])) return 0;
  if (jeDum(B)) return patraHaly(G, d).length + 1 >= pater(G, b, s) ? bytuVe(G, b, s) * NA_BYT : 0;
  return obytny(B) ? volneByty(G, b, s).filter(k => k.startsWith(`${d}/${f}/`)).length * NA_BYT : 0;
}
/** Byty ve vchodě, kam se může někdo nastěhovat, odspoda. V domovním vchodě, dokud nahoře sedí domovník, jen do hráčova patra. */
function volneByty(G: Hra, b: number, s: number): string[] {
  const c = G.c,
    B = G.city.blds[b],
    h = c.houses[dum(b, s)],
    // přistavěný dům se počítá celý, i když ho scéna ještě ukazuje rozestavěný
    vse = pater(G, b, s),
    hal = new Set(patraHaly(G, dum(b, s))),
    moje = b === c.base.b && s === c.base.sec,
    top = h?.mine ? vse : moje ? Math.min(vse, c.base.floor + 1) : 0,
    L: string[] = [];
  for (let f = 0; f < top; f++)
    for (const n of hal.has(f) ? [] : bytyPatra(B, s, f)) {
      const k = `${b}/${s}/${f}/${n}`;
      if (!c.own.includes(k) && !drziVyd(c, k) && (!c.adr?.[k] || odstehovany(G, k)) && (h?.mine || G.occZaklad(b, s, f, n) === 'nic')) L.push(k);
    }
  return L;
}
/**
 * Vejde se do toho bytu člověk, který se do města vrátil na vlastní pěst? 'ne' = jsou tam stroje nebo už tam někdo bydlí,
 * 'tvuj' = volný je, ale počítá se s ním pro lidi, co přijdou k tobě: jen když jinde není kam.
 */
export function proNavrat(G: Hra, k: string): '' | 'ne' | 'tvuj' {
  const [b, s, f] = k.split('/').map(Number);
  if (drziVyd(G.c, k) || patraHaly(G, dum(b, s)).includes(f) || bydli(G, k)) return 'ne';
  return volneByty(G, b, s).includes(k) ? 'tvuj' : '';
}
/** Byty v chalupě nebo jurtě, které opravdu jsou a hráč v nich nebydlí. */
const bytyDomu = (G: Hra, b: number, s: number) =>
  bytyPatra(G.city.blds[b], s, 0)
    .map(n => `${b}/${s}/0/${n}`)
    .filter(k => !G.c.own.includes(k));
/** Přepočítá byty v opravených vchodech; volá se, když je scéna města po ruce. */
export function prepocti(G: Hra) {
  if (!maDomov(G.c)) return;
  const doma = dum(G.c.base.b, G.c.base.sec);
  for (const [k, h] of Object.entries(G.c.houses))
    if (opraveny(h) || k === doma) {
      const [b, s] = k.split('/').map(Number);
      h.byt = bytuVe(G, b, s);
      // v chalupě se vejde víc lidí, než kolik má oken
      const B = G.city.blds[b];
      h.okn = B && jeDum(B) && h.byt ? bytyDomu(G, b, s).length : undefined;
      if (G.view?.pokoje && B)
        h.pok = (jeDum(B) ? bytyDomu(G, b, s) : obytny(B) ? volneByty(G, b, s) : []).reduce((a, x) => a + pokojeSpani(G, x).slice(1).length, 0);
    }
  KDE.k = '';
}
/** Kolik lidí by se do opravených domů vešlo. Palandy přidají místo, až když je aspoň jeden dům opravený. */
export const mista = (c: City) => {
  const b = Object.values(c.houses).reduce((a, h) => a + (opraveny(h) ? (h.byt || 0) * NA_BYT : 0), 0);
  // vagon nebo autobus přivezený od hlasů je taky střecha nad hlavou
  // a kdo přijel se stěhováním, bydlí v maringotce, než se pro něj opraví dům
  return (b && b + naPalandach(c)) + (c.vag || 0) * V_MARINGOTCE + veVagonu(c);
};
/** Kolik lidí se vejde na palandy: přistýlky v druhém pokoji u těch, kdo už v domě bydlí. */
export const naPalandach = (c: City) => [0, 3, 7, 12][c.stations.palanda || 0] + (c.id === domov() ? zDaru('luzka') : 0);
/** Kolik druhých pokojů je na fasádě vidět. Ví se to z domu, ve kterém hráč stál; do té doby se počítá jeden na byt. */
const druhych = (c: City) => Object.values(c.houses).reduce((a, h) => a + (opraveny(h) ? (h.pok ?? h.byt ?? 0) : 0), 0);
/** Kolik lidí bydlí v opravených domech; kdo spí ve vagonu, ten v domě nesvítí. */
const vDomech = (c: City) => Math.max(0, Math.min(c.lidi || 0, mista(c)) - veVagonu(c));
/** Kolik oken svítí: hráčovy byty, obydlené byty a pokoje s palandami. */
export const oken = (c: City) => {
  // kdo spí ve vagonu, ten v domě nesvítí
  let zb = vDomech(c),
    n = c.own.length;
  for (const [, h] of zabydlene(c)) {
    const v = Math.min(zb, (h.byt || 0) * NA_BYT);
    n += Math.min(h.okn ?? 1e9, Math.ceil(v / NA_BYT));
    zb -= v;
  }
  // kdo spí na palandě, svítí si v druhém pokoji; na fasádě se rozsvítí přesně tolik oken, o kolik tu poskočí číslo
  const p = Math.min(zb, naPalandach(c));
  return n + Math.min(druhych(c), Math.ceil(p / NA_BYT)) + Math.ceil((zb - p) / NA_BYT);
};
/** Kolik pokojů svítí díky palandám. */
export const oknaPaland = (c: City) =>
  Math.min(
    druhych(c),
    Math.ceil(
      Math.min(naPalandach(c), Math.max(0, vDomech(c) - Object.values(c.houses).reduce((a, h) => a + (opraveny(h) ? (h.byt || 0) * NA_BYT : 0), 0))) /
        NA_BYT
    )
  );
/** Všechna okna, která tu svítí díky hráči: i u těch, komu pomohl přes nástěnku a bydlí jinde než u něj. */
export const rozsviceno = (c: City) => oken(c) + (c.dobB || []).filter(k => !c.own.includes(k)).length;
/** Opravené domy v pořadí, v jakém se zabydlují: počítadlo oken i světla ve scéně podle stejného. */
const zabydlene = (c: City) =>
  Object.entries(c.houses)
    .filter(h => opraveny(h[1]))
    .sort((a, b) => Math.max(a[1].el!, a[1].top!) - Math.max(b[1].el!, b[1].top!) || (a[0] < b[0] ? -1 : 1));
/** Jak moc svítící dům láká nájezdníky. První okna v tmavém městě bijí do očí nejvíc, padesáté už nic nepřidá. */
export const lakadlo = (c: City) => Math.min(6, 1.6 * Math.sqrt(oken(c)));
// ——— kdo kde bydlí ———
const KDE = { k: '', s: new Set<string>() };
/** Obydlené byty ve scéně. Kdo přijde dřív, bydlí níž a blíž k tobě; pořadí domů je dané, ať se nikdo nestěhuje. */
export function obyvane(G: Hra): Set<string> {
  const c = G.c,
    k = [c.id, vDomech(c), c.own.length, Object.values(c.houses).reduce((a, h) => a + (opraveny(h) ? 1 + (h.byt || 0) : 0), 0)].join();
  if (k === KDE.k) return KDE.s;
  KDE.k = k;
  const V = new Set<string>();
  let n = Math.ceil(vDomech(c) / NA_BYT);
  if (n)
    for (const [d] of zabydlene(c)) {
      const [b, s] = d.split('/').map(Number),
        B = G.city.blds[b];
      // v kině ani v kotelně nikdo nebydlí
      if (!B || !(jeDum(B) || obytny(B))) continue;
      const L = jeDum(B) ? bytyDomu(G, b, s) : volneByty(G, b, s);
      L.slice(0, n).forEach(x => V.add(x));
      n -= jeDum(B) ? c.houses[d].byt || L.length : L.length;
      if (n <= 0) break;
    }
  return (KDE.s = V);
}
export const bydli = (G: Hra, k: string) => !!G.c.lidi && obyvane(G).has(k);
/** Kde se dá spát. V kuchyni, na lodžii ani ve spíži nikdo bydlet nebude. */
export const SPACI = ['obyvak', 'garsonka', 'svetnice', 'pokoj', 'loznice', 'detsky'];
/** Místnosti bytu s oknem na fasádě, kde se dá spát: napřed ta, kde se žije, za ní druhé pokoje na palandy. */
export function pokojeSpani(G: Hra, k: string): string[] {
  const [b, s, f] = k.split('/').map(Number),
    B = G.city.blds[b],
    m = B && patro(B, s, f)?.map;
  if (!m || !G.view?.pokoje) return [];
  const L: string[] = G.view.pokoje(k).filter((ch: string) => SPACI.includes(m[ch])),
    hl = L.find(ch => SPACI.indexOf(m[ch]) < 3) ?? L[0];
  return hl ? [hl, ...L.filter(ch => ch !== hl)] : [];
}
/** Lampa u palandy: petrolejka, slabší než světlo v pokoji. */
export const LAMPA = 0xe08a3c;
/** Druhé pokoje obydlených bytů: napřed jeden v každém bytě, pak teprve třetí. */
function druhePokoje(G: Hra): string[] {
  const B = [...obyvane(G)].map(k =>
    pokojeSpani(G, k)
      .slice(1)
      .map(ch => `${k}/${ch}`)
  );
  return Array.from({ length: Math.max(0, ...B.map(x => x.length)) }, (_, i) => B.flatMap(x => x[i] || [])).flat();
}
/**
 * Pokoje, kam se vejdou palandy: byt/místnost a jestli se v nich svítí.
 * Dokud v nich nikdo nespí, je tam tma; každá další trojice lidí jeden rozsvítí.
 */
export function pokojePaland(G: Hra): Map<string, number> {
  const c = G.c,
    M = new Map<string, number>();
  if (!c.lidi || !G.view?.pokoje) return M;
  const L = druhePokoje(G),
    sviti = oknaPaland(c),
    // tolik pokojů, kolik by zaplnily palandy ze všech tří stupňů
    vse = Math.ceil((12 + (c.id === domov() ? zDaru('luzka') : 0)) / NA_BYT);
  L.slice(0, vse).forEach((k, i) => M.set(k, i < sviti ? LAMPA : 0));
  return M;
}
/**
 * Kde palandy opravdu stojí: byt → místnosti a jestli v nich někdo spí. Jsou to tytéž pokoje, které svítí na fasádě.
 * Na koho druhý pokoj nezbyl, ten má přistýlku tam, kde se žije.
 */
export function palandyV(G: Hra): Map<string, [string, boolean][]> {
  const c = G.c,
    M = new Map<string, [string, boolean][]>();
  if (!c.lidi || !naPalandach(c)) return M;
  const D = druhePokoje(G),
    H = [...obyvane(G)].flatMap(k =>
      pokojeSpani(G, k)
        .slice(0, 1)
        .map(ch => `${k}/${ch}`)
    ),
    sviti = oknaPaland(c);
  [...D, ...H].slice(0, Math.ceil(naPalandach(c) / NA_BYT)).forEach((p, i) => {
    const k = p.slice(0, p.lastIndexOf('/'));
    M.set(k, [...(M.get(k) || []), [p.slice(k.length + 1), i < sviti && i < D.length]]);
  });
  return M;
}
/** Zeď a palandy u lidí na patře, na kterém hráč stojí. Když se někdo nastěhuje, má to být vidět hned. */
export function srovnejSousedy(G: Hra): boolean {
  const F = G.floor;
  if (!F || !G.c.lidi || F.f < 0 || G.lock || G.mode !== 'volno') return false;
  const kl = (n: number) => `${F.b.id}/${F.sec}/${F.f}/${n}`,
    zdi = F.flats.filter((q: { n: number; brick: boolean }) => q.brick && bydli(G, kl(q.n))),
    P = palandyV(G);
  if (!zdi.length && !F.flats.some((q: { n: number }) => !G.c.own.includes(kl(q.n)) && String(P.get(kl(q.n)) || '') !== (F.palandy.get(q.n) || '')))
    return false;
  for (const q of zdi) (G.c.gone ||= {})['byt|' + kl(q.n)] = S.t;
  G.rebuild();
  if (zdi.length) G.ui.toast(`Byt ${zdi[0].no}: sousedi rozebrali zeď`, 'brick', 1);
  return true;
}
/** Kolik má vchod pater. Přistavěný dům se počítá celý, i když ho scéna ještě ukazuje rozestavěný. */
export const pater = (G: Hra, b: number, s: number) =>
  G.city.blds[b]?.top?.[s] ?? G.c.pristav?.find(p => p.b === b)?.p ?? G.city.blds[b]?.floors ?? 0;
/** Co je na patře: tvůj byt, tvoji lidé, někdo cizí nebo tvůj úkol, hala. Prázdné jde přestavět. */
export type NaPatre = 'moje' | 'lide' | 'cizi' | 'hala' | '';
export function coNaPatrech(G: Hra, d: string): NaPatre[] {
  const [b, s] = d.split('/').map(Number),
    B = G.city.blds[b],
    hal = patraHaly(G, d),
    lide = obyvane(G);
  return Array.from({ length: pater(G, b, s) }, (_, f): NaPatre => {
    if (hal.includes(f)) return 'hala';
    const K = [1, 2, 3, 4].map(n => `${d}/${f}/${n}`);
    if (K.some(k => G.c.own.includes(k))) return 'moje';
    if (B && bytyPatra(B, s, f).some(n => G.occZaklad(b, s, f, n) !== 'nic')) return 'cizi';
    return K.some(k => lide.has(k)) ? 'lide' : '';
  });
}
/** Která patra vchodu jsou hala. Starší zápis znal jen jejich počet: ta se přidělí odshora, vedle tvých bytů. */
export function patraHaly(G: Hra, d: string): number[] {
  const h = G.c.haly?.[d];
  if (!h) return [];
  const L = (h.pa ||= []);
  if (L.length < h.n) {
    const [b, s] = d.split('/').map(Number);
    for (let f = pater(G, b, s) - 1; f >= 0 && L.length < h.n; f--) if (!L.includes(f) && !G.c.own.some(o => o.startsWith(`${d}/${f}/`))) L.push(f);
  }
  return L;
}
// ——— práce ———
/** Kolik je doma dospělých: malé děti nepracují a nájem neplatí. */
export const dospeli = (c: City) => Math.max(0, (c.lidi || 0) - (c.deti || 0));
/** Pracují tři lidé z pěti. Polovina jde tam, co hráč označil, zbytek se rozdělí. Když je jich málo, střídají se: půl člověka je půl dne. */
export function prace(c: City, h = c.hlavne, lidi = dospeli(c)): Record<Smer, number> {
  const n = Math.floor(lidi * 0.6),
    v = (k: Smer) => n * (h ? (k === h ? 0.55 : 0.15) : 0.25);
  return { stroje: v('stroje'), hlidka: v('hlidka'), sber: v('sber'), zahrady: v('zahrady') };
}
/** Kolik strojů zvládnou lidé za noc opravit: na jeden jsou potřeba tři. */
export const nocniOpravy = (c: City, h = c.hlavne, lidi = dospeli(c)) => Math.min(12, Math.floor(prace(c, h, lidi).stroje / 3 + 1e-9));
/** Kolik dospělých ještě chybí, aby se v noci vůbec opravovalo. */
export function chybiNaOpravy(c: City, h = c.hlavne): number {
  const n = dospeli(c);
  let k = 0;
  while (k < 40 && !nocniOpravy(c, h, n + k)) k++;
  return k;
}
/** O kolik rychleji jede dvůr: každý další člověk u strojů pomůže o něco míň. */
export const tempoLidi = (c: City) =>
  Math.min(0.9, 0.028 * prace(c).stroje ** 0.78) + c.crew.reduce((a, q) => a + 0.08 * seProudem(q, 'vyrabi', c), 0);
/** Kdo z party je doma a na nohou: raněný ani ten, kdo je na výpravě, u stroje nestojí. */
export const rukyParty = (c: City) => c.crew.filter(q => !q.vyp && !lezi(q)).length;
/** Kolik rukou má jedno patro haly, 0 až 1. Čtyři lidé na patro. */
export function rukyHal(c: City): number {
  const p = Object.values(c.haly || {}).reduce((a, h) => a + h.n, 0);
  return p ? clamp((prace(c).stroje + rukyParty(c)) / (p * 2), 0, 1) : 1;
}
/** Kolik jídla si za den vypěstují. V mrazu jen ve sklepích a za okny. */
export const zahrady = (c: City) => prace(c).zahrady * (tempV(c) > 4 ? 1.1 : 0.55);
/** Co k obraně přidá hráč. Pravidla domů platí v tom městě, kde domy stojí, ne tam, kde je zrovna on. */
const pravidlaObrany = (c?: City) =>
    Object.values(c?.houses || {}).reduce((a, h) => a + (h.my ? MYRULES.find(r => r.id === h.my)?.m.def || 0 : 0), 0),
  obranaV = (c: City) => mod('def') - pravidlaObrany(cityS()) + pravidlaObrany(c);
/** Obrana domova: zbrojnice, hlídka, parta a hráč. */
export function obranaM(c: City): number {
  return Math.round(
    (8 +
      [0, 15, 30, 60][c.stations.zbrojnice || 0] +
      6.5 * prace(c).hlidka ** 0.55 +
      c.crew.reduce((a, q) => a + (lezi(q) || q.vyp ? 0 : 3 + 3 * platny(q, 'hlida')), 0) +
      obranaV(c) +
      (c.id === domov() ? zDaru('obrana') : 0) +
      S.lvl * 1.5) *
      proud(c)
  );
}
const lezi = (q: Crew) => (q.zran || 0) > S.t;
/** Kolik lidí z domu vyjde v noci s puškou před dveře. */
export const naHlidce = (c: City) => Math.min(6, Math.floor(prace(c).hlidka / 4));
const TVARE = ['l2', 'l5', 'l7', 'l3', 'l8', 'l4'];
export const hlidaci = (c: City): Crew[] =>
  Array.from(
    { length: naHlidce(c) },
    (_, i) => ({ id: 'dum' + i, por: TVARE[i], name: 'Soused', job: 'hlida', mood: 1, lvl: 2 + Math.floor(S.lvl / 6) }) as Crew
  );
/** Co na dvoře stojí a střílí: kdo to vidí, ten se nebojí přijít. */
const zbrane = (c: City) => (c.yard?.m || []).reduce((a, m) => a + (m.hp > 0 ? { kulomet: 5, vez: 8, delo: 12 }[m.k as string] || 0 : 0), 0);
// ——— kolik jich přijde ———
export type Strop = 'misto' | 'teplo' | 'jidlo' | 'bezpeci' | 'dosah';
export interface StropS {
  k: Strop;
  /** kolik lidí by to uneslo; Infinity = nevadí to */ n: number;
}
/** Kolik jídla ze skladu padne za den na lidi, kteří tu bydlí. */
export const snedi = (c: City) => Math.max(0, Math.max(0, (c.lidi || 0) - sami(c)) * JI - zahrady(c));
/** Co se dá jíst, se pozná až u konkrétního kusu: ešus sám nezasytí, guláš v něm ano. */
const kJidlu = (s: St) => (it(s).food || 0) > 4 && !jeZam(s) && !radsiNe(s);
/** `sklad` = opravdový sklad, když se počítá jen nanečisto v kopii: podle něj se pozná, co z toho je cizí náklad. */
const jidla = (L: St[], sklad = L) =>
  L.reduce((a, s) => a + (kJidlu(s) ? s.n : 0), 0) - [...new Set(L.filter(kJidlu).map(s => s.i))].reduce((a, i) => a + drzi(sklad, i), 0);
const nadRez = (L: St[], i: string, sklad = L) => Math.max(0, volne(L, i) - drzi(sklad, i) - REZ.teplo);
/**
 * Kolik dní jídlo doma vydrží, než bude někdo hladový. Parta sní cokoliv, sousedé nechají posledních pár porcí hráči.
 * Počítá se bez toho, co mezitím přibude.
 */
export function dniJidla(c: City, parta: number): number {
  const s = Math.ceil(snedi(c));
  let f = jidla(skladV(c.id) || []),
    n = 0;
  if (parta + s <= 0) return Infinity;
  for (; n < 999; n++) {
    f -= parta;
    if (f < 0 || Math.max(0, f - REZ.jidlo) < s) break;
    f -= s;
  }
  return n;
}
export const PORCI_TOBE = REZ.jidlo;
/** Kolik uhlí si sousedé můžou vzít: tři polena hřejí jako jedno, vorkutské jako dvě. Posledních pár kusů nechají hráči. */
export const topivoLidi = (L: St[], sklad = L) => nadRez(L, 'uhli', sklad) + Math.floor(nadRez(L, 'drevo', sklad) / 3) + 2 * volne(L, 'vorkut');
/** Kolik porcí si sousedé můžou vzít ze skladu. */
export const jidloLidi = (L: St[], sklad = L) => Math.max(0, jidla(L, sklad) - REZ.jidlo);
/** Topí se jen v zimě. */
export const topiSe = (c: City) => tempV(c) < 5;
/** Přikládá se do kamen? Komu topí teplárna, ten nemusí. */
const kamna = (c: City) => topiSe(c) && !topiMesto(c);
/** S kotelnou ohřeje jedno uhlí třikrát víc lidí, a kdo má teplý kabát, přikládá míň. */
const naUhli = (c: City) =>
  (darPodz('kolektor', c.id) ? 1.5 : 1) *
  NA_UHLI *
  (c.druhy?.includes('kotelna') ? 3 : 1) *
  ((c.stations.kamna || 0) > 2 ? 1.5 : 1) *
  (1 + 0.5 * kabatu(c));
/** Kolik uhlí za den spálí lidé, kteří tu bydlí. */
export const uhliDen = (c: City) => (c.lidi && kamna(c) ? Math.max(0, c.lidi - sami(c)) / naUhli(c) : 0);
/** Jak daleko je o domově slyšet: velikost města, vysílačka, opravené vysílače v krajích a to, co se o tobě povídá. */
export function slyset(c: City): number {
  if (S.moc?.st.some(q => q.id === 'vysilac' && q.hotovo) || (c.id === domov() && slysiVsichni())) return Infinity;
  const h = S.hl,
    hlasu = h ? Object.values(h.h).filter(x => x === 1).length : 0;
  return Math.round(
    (10 + 5 * (c.vel || 1)) *
      [1, 3, 8, 20][c.stations.vysilacka || 0] *
      (1 + 0.35 * (h?.pre.length || 0) + 0.06 * hlasu + 0.12 * verejnych(c) + (nalevaSe(c) ? 0.15 : 0) + (c.id === domov() ? slysetZdi() : 0))
  );
}
/** Jak se ve městě lidé bojí: jedno číslo pro všechny jeho čtvrti, totéž, co ukazuje Moc. */
export const strachM = (c: City): number => (hlavniZ(c.id) || c).cis?.strach ?? 45;
/** Pět věcí, na kterých záleží, a kolik lidí každá unese. */
export function stropy(c: City, L: St[] = skladV(c.id) || []): StropS[] {
  const strach = strachM(c),
    sklad = skladV(c.id) || L;
  return [
    { k: 'misto', n: mista(c) },
    { k: 'teplo', n: kamna(c) ? sami(c) + Math.floor(Math.floor(topivoLidi(L, sklad) / ZASOBA) * naUhli(c) + 1e-6) : Infinity },
    { k: 'jidlo', n: sami(c) + Math.floor((jidloLidi(L, sklad) / ZASOBA + zahrady(c)) / JI) },
    { k: 'bezpeci', n: Math.round((24 + 3.2 * (obranaM(c) + zbrane(c))) * clamp(1.45 - strach / 80, 0.4, 1.4)) },
    { k: 'dosah', n: slyset(c) }
  ];
}
/** Co drží počet lidí nejvíc zpátky. */
export const brzda = (c: City, L?: St[]): StropS => stropy(c, L).reduce((a, x) => (x.n < a.n ? x : a));
/** Kolik lidí by tu teď žít mohlo. */
export const kolikMuze = (c: City, L?: St[]) => brzda(c, L).n;
/** Kolik jich zítra přijde: domů, kde svítí hodně oken, jdou lidé ve větších skupinách. */
export function prijdeZitra(c: City, L?: St[]): number {
  const n = c.lidi || 0,
    m = kolikMuze(c, L) - n;
  if (m <= 0) return 0;
  return Math.min(m, Math.ceil(clamp(m * 0.25, 1, 2 + n * 0.35) * [1.25, 1, 0.75][S.dif ?? 1] * lakaU(c)));
}
/** Lidé se najedí od nejlevnějšího. Vrátí, na kolik porcí se nedostalo. `sklad` = opravdový sklad, když se počítá jen nanečisto. */
function najedi(L: St[], ji: number, sklad = L): number {
  for (const s of L.filter(kJidlu).sort((a, b) => it(a).val - it(b).val)) {
    if (ji <= 0) break;
    const q = Math.min(ji, s.n, jidloLidi(L, sklad), vedleHrnce(sklad, s.i), volne(L, s.i) - drzi(sklad, s.i));
    if (q > 0) ji -= take(L, s, q)?.n || 0;
  }
  return ji;
}
/** Přiloží se do kamen. Vrátí, kolik uhlí chybělo. */
function prilozi(L: St[], topi: number, zle: { zar?: number }, sklad = L): number {
  // co zbylo z velkého kusu od včerejška, hřeje napřed
  const zar = Math.min(topi, zle.zar || 0);
  if (zar) ((topi -= zar), (zle.zar = zle.zar! - zar || undefined));
  const u = Math.min(topi, nadRez(L, 'uhli', sklad));
  if (u) (spend([L], 'uhli', u), (topi -= u));
  const d = Math.min(topi, Math.floor(nadRez(L, 'drevo', sklad) / 3));
  if (d) (spend([L], 'drevo', d * 3), (topi -= d));
  // vorkutské je škoda na běžné topení: až když není nic jiného. Jeden kus vydrží na dvakrát
  const v = Math.min(Math.ceil(topi / 2), volne(L, 'vorkut'));
  if (v) {
    spend([L], 'vorkut', v);
    if (v * 2 > topi) zle.zar = (zle.zar || 0) + v * 2 - topi;
    topi = Math.max(0, topi - v * 2);
  }
  return topi;
}
/**
 * Kdo zítra přijde, se rozhodne až po půlnoci: nejdřív se doma najedí a zatopí. Vrátí, kolik jich přijde jistě,
 * kolik nejvýš, a co do skladu přidat, aby přišli všichni.
 */
export function predpoved(c: City, /** kolik porcí sní parta */ parta = 0): Predpoved {
  const ted = S.t;
  // o půlnoci bývá mráz, i když se odpoledne netopí
  S.t = (Math.floor(S.t / 1440) + 1) * 1440;
  try {
    return zuri(c.kraj) ? { jiste: 0, az: 0, chybi: [] } : oPulnoci(c, parta);
  } finally {
    S.t = ted;
  }
}
export interface Predpoved {
  jiste: number;
  az: number;
  chybi: [string, number][];
}
function oPulnoci(c: City, parta: number): Predpoved {
  const sklad = skladV(c.id) || [],
    noc = (f: (x: number) => number, p: number) => {
      const L = sklad.map(s => ({ ...s })),
        ji = f(snedi(c)),
        topi = f(uhliDen(c) * topiVanice(c));
      for (const s of L.filter(kJidlu).sort((a, b) => it(a).val - it(b).val))
        if (p > 0) p -= take(L, s, Math.min(p, s.n, volne(L, s.i) - drzi(sklad, s.i)))?.n || 0;
      const hlad = najedi(L, ji, sklad) > ji * 0.34,
        zima = prilozi(L, topi, { zar: c.zle?.zar }, sklad) > topi * 0.34;
      return { L, n: c.lidi && ((hlad && ji > 0) || (zima && topi > 0)) ? 0 : prijdeZitra(c, L) };
    },
    az = noc(Math.floor, 0).n,
    B = noc(Math.ceil, parta),
    chybi: [string, number][] = [];
  if (B.n < az) {
    const N: Record<string, number> = {};
    for (let i = 0; i < 80 && prijdeZitra(c, B.L) < az; i++) {
      const k = { teplo: 'uhli', jidlo: 'tusonka' }[brzda(c, B.L).k as 'teplo'];
      if (!k) break;
      add(B.L, mk(k, 1));
      N[k] = (N[k] || 0) + 1;
    }
    chybi.push(...Object.entries(N));
  }
  return { jiste: Math.min(B.n, az), az, chybi };
}
/** Kolik dní vydrží bez jídla nebo v zimě. */
export const trpi = () => [4, 3, 2][S.dif ?? 1];
export interface DenLidi {
  prislo: number;
  odeslo: number;
  /** co jim ten den chybělo */ chybi?: 'jidlo' | 'teplo';
  /** kvůli čemu opravdu odešli, a co zatím jen dochází */ proc?: string;
  hrozi?: ('jidlo' | 'teplo')[];
}
/** Jeden den doma: najedí se, zatopí si, něco udělají, zaplatí a někdo nový přijde. `get` přidá věc do domácího skladu. */
export function denLidi(G: Hra, c: City, N: string[], get: (i: string, n: number) => void, tady: boolean): DenLidi {
  const D: DenLidi = { prislo: 0, odeslo: 0 },
    L = skladV(c.id);
  if (!L) return D;
  // ve starších hrách se uměl nastěhovat i zlomek člověka
  if (c.lidi) c.lidi = Math.floor(c.lidi + 1e-6);
  // dětí nemůže zbýt víc než lidí
  if (c.deti) c.deti = Math.min(c.deti, c.lidi || 0);
  const n0 = c.lidi || 0,
    zle = (c.zle ||= {});
  if (n0) {
    // jídlo: napřed co si vypěstují, pak ze skladu od nejlevnějšího. Kus zásoby zůstane hráči
    let ji = snedi(c);
    ji = Math.floor(ji) + (R.ch(ji % 1) ? 1 : 0);
    const hlad = najedi(L, ji);
    zmer(zle, 'jidlo', hlad > ji * 0.34 && hlad > 0);
    // teplo
    const u0 = uhliDen(c) * topiVanice(c);
    const celkem = Math.floor(u0) + (R.ch(u0 % 1) ? 1 : 0),
      topi = prilozi(L, celkem, zle);
    zmer(zle, 'teplo', topi > celkem * 0.34 && topi > 0);
    pracuj(G, c, N, get, tady);
  }
  for (const k of ['jidlo', 'teplo'] as const) {
    const z = zle[k] || 0;
    if (!z) continue;
    D.chybi ||= k;
    if (trpeli(c)) N.push(k === 'jidlo' ? 'Lidé ve vánici hladoví' : 'Lidem je ve vánici zima, není čím topit');
    else if (z > trpi()) {
      const o = Math.min(n0 - sami(c), Math.max(1, Math.round(n0 * 0.08)));
      if (o > 0) {
        D.odeslo = Math.max(D.odeslo, o);
        D.proc = D.proc ? 'nebylo co jíst ani čím topit' : k === 'jidlo' ? 'nebylo co jíst' : 'nebylo čím topit';
        continue;
      }
    } else N.push(varovani(k, trpi() - z + 1));
    (D.hrozi ||= []).push(k);
  }
  if (D.odeslo) {
    c.lidi = Math.max(0, n0 - D.odeslo);
    N.push(`${mn(D.odeslo, 'člověk odešel', 'lidé odešli', 'lidí odešlo')}: ${D.proc}`);
    zapis('exit', `${mn(D.odeslo, 'člověk odešel', 'lidé odešli', 'lidí odešlo')} z domova`);
  } else if (!D.chybi && !zuri(c.kraj)) {
    D.prislo = prijdeZitra(c);
    if (D.prislo) prijdou(c, D.prislo, N);
  }
  if (!n0) c.zle = undefined;
  return D;
}
const zmer = (z: { jidlo?: number; teplo?: number }, k: 'jidlo' | 'teplo', zle: boolean) => {
  z[k] = zle ? (z[k] || 0) + 1 : undefined;
};
const varovani = (k: 'jidlo' | 'teplo', dni: number) =>
  (k === 'jidlo' ? 'Lidé doma mají hlad.' : 'Lidem doma je zima, došlo uhlí i dřevo.') + ` Vydrží ještě ${mn(dni, 'den', 'dny', 'dní')}`;
/** Přistěhovalci: odkudkoliv, i z příhody. Vrátí, kolik jich opravdu zůstalo. */
export function prijdou(c: City, n: number, N?: string[], odkud = ''): number {
  const m = c.lidi || 0,
    tma = oknaPaland(c);
  n = Math.floor(Math.min(n, Math.max(0, mista(c) - m)) + 1e-6);
  if (n <= 0) return 0;
  c.lidi = m + n;
  // děti narozené ještě před opravou nejsou nikdo, kdo by přišel
  const prvni = !c.stopy?.prisli && (c.lidiMax || 0) < 3;
  c.lidiOd ??= dayN();
  c.lidiMax = Math.max(c.lidiMax || 0, c.lidi);
  (c.stopy ||= {}).prisli = dayN();
  stat('prislo', n);
  if (prvni && c.id === domov()) zapis('people', 'První lidé se nastěhovali k tobě do domu');
  N?.push(
    prvni
      ? `Přišli první lidé: ${n}. V domě se svítí a topí`
      : `${odkud || ''}${mn(n, 'člověk se přistěhoval', 'lidé se přistěhovali', 'lidí se přistěhovalo')}. Žije vás tu ${c.lidi}${oknaPaland(c) > tma ? '. U sousedů svítí další pokoj' : ''}`
  );
  return n;
}
/** Někdo z příhody jde bydlet k tobě domů. Vrátí, kolik jich zůstalo; 0 = není kam. */
export const domuLide = (n: number, N?: string[], odkud = '') => {
  const c = S.cities[domov()];
  return c ? prijdou(c, n, N, odkud) : 0;
};
/** Kolik lidí by se doma ještě vešlo do opravených bytů. */
export const volnoDoma = () => {
  const c = S.cities[domov()];
  return c ? Math.max(0, mista(c) - (c.lidi || 0)) : 0;
};
/** Co lidé za den udělají a zaplatí. */
function pracuj(G: Hra, c: City, N: string[], get: (i: string, n: number) => void, tady: boolean) {
  const P = prace(c),
    n = Math.round(1.25 * P.sber ** 0.72),
    // když dochází, čím topit, jde se napřed pro dřevo
    mraz = kamna(c) && topivoLidi(skladV(c.id) || []) < (2 * (c.lidi || 0)) / naUhli(c);
  for (let i = 0; i < n; i++) get(mraz && R.ch(0.6) ? 'drevo' : sber(), 1);
  const opr = nocniOpravy(c);
  if (opr) {
    const k = tady ? G.spraviSam(opr) : spravStroje(c, skladV(c.id) || [], opr);
    if (k) N.push(`V noci lidé opravili ${mn(k, 'stroj', 'stroje', 'strojů')}`);
  }
  const r = Math.round(dospeli(c) * 0.6 * R.f(0.85, 1.15));
  if (r) {
    kapsa(r);
    c.kasa = (c.kasa || 0) + r;
    N.push(`Nájem a služby: +${r} ₽`);
  }
}
const SBER: [string, number][] = [
  ['drevo', 22],
  ['prkna', 13],
  ['hrebiky', 9],
  ['drat', 11],
  ['cihly', 10],
  ['latka', 6],
  ['soucastky', 9],
  ['uhli', 7],
  ['sklo', 4],
  ['zarovka', 3],
  ['trubka', 3],
  ['guma', 2],
  ['papir', 2]
];
const sber = () => {
  let k = R() * SBER.reduce((a, x) => a + x[1], 0);
  for (const x of SBER) if ((k -= x[1]) <= 0) return x[0];
  return 'drevo';
};
// ——— oprava domu ———
export type Oprava = 'el' | 'top';
/** Kolik vchodů už má to či ono opravené: každý další chce víc a lepších dílů. */
const hotovo = (c: City, co: Oprava) => Object.values(c.houses).filter(h => h[co]).length;
/** Cena opravy vchodu. První jde z toho, co se najde po bytech, další už z dílny. */
export function cenaOpravy(c: City, co: Oprava, pater: number, dumek = false): [string, number][] {
  const n = hotovo(c, co),
    k = (dumek ? 0.6 : 0.5 + pater * 0.12) * (1 + n * 0.22),
    v = (x: number) => Math.max(1, Math.round(x * k));
  return (
    co === 'el'
      ? ([
          ['drat', v(3)],
          ['zarovka', v(1.6)],
          ['soucastky', n ? v(2) : 1],
          ['kabel', n > 1 ? v(0.9) : 0]
        ] as [string, number][])
      : ([
          ['cihly', v(4)],
          ['soucastky', v(2)],
          ['trubka', n ? v(1.3) : 0],
          ['drat', n ? 0 : 1]
        ] as [string, number][])
  ).filter(x => x[1]);
}
/** Jde vchod opravit? Prázdné = ano, jinak proč ne. */
export function opravitJde(G: Hra, b: number, s: number): string {
  const c = G.c,
    B = G.city.blds[b],
    h = c.houses[dum(b, s)];
  if (c.id !== domov()) return maDomov(c) ? 'tady vede dům správce' : 'nejdřív tu bydlet';
  if (!obytny(B) && !jeDum(B)) return 'tady se bydlet nedá';
  if (h?.mine || (b === c.base.b && s === c.base.sec)) return '';
  if (jeDum(B)) {
    const o = G.occZaklad(b, s, 0, 1);
    return o === 'nic' || c.dead[`${b}/${s}/0/1`] ? '' : o === 'lide' ? 'bydlí tu sousedé' : 'někdo tu je';
  }
  return 'nejdřív domovník';
}
/** Kolik minut ta oprava zabere. */
export const MIN_VCHODU: Record<Oprava, number> = { el: 45, top: 90 };
/** Opraví proud nebo topení ve vchodě. Ráno je to poznat. */
export function opravVchod(G: Hra, b: number, s: number, co: Oprava, min = 0): boolean {
  const c = G.c,
    B = G.city.blds[b],
    cena = cenaOpravy(c, co, B.top?.[s] ?? B.floors, jeDum(B));
  if (opravitJde(G, b, s) || !G.can(cena)) return false;
  const h = G.house(b, s);
  if (h[co]) return false;
  if (!odpracuj(G, min, stranou([S.store, S.inv], cena))) return false;
  h[co] = dayN();
  if (jeDum(B)) h.mine = true;
  if (opraveny(h)) {
    prepocti(G);
    // první nečekají do rána: šli za světlem a stojí před domem
    if (!c.lidi || (!c.stopy?.prisli && c.lidi < 3)) prijdou(c, Math.min(3, mista(c)));
  }
  (c.stopy ||= {})[co] = dayN();
  stat('oprav');
  return true;
}
/** Tóny světla v oknech: petrolejka, žárovka, tu a tam televize. */
export const svetloOkna = (k: string, seed: number): number | undefined => {
  const h = hash(k + seed + 'okno') % 100;
  return h < 58 ? undefined : h < 90 ? 0xe08a3c : 0x7db8ff;
};

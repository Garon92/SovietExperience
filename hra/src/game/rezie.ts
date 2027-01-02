// Režisér: vybere situaci podle toho, kde hráč je, co mu chybí a co dlouho neviděl. Umí i následky.
import { naladaDolu } from './vliv';
import { stupen } from '../data/tuning';
import { vahaZ } from '../data/bohatstvi';
import { zajizdi } from './nadrazi';
import { dejPohlednici } from './pohlednice';
import { domuLide, volnoDoma, volnoJmen, oken } from './obyvatele';
import { kMestu, obecM, misto, jeMale, hlasMista, odVlaku, type Male } from '../data/mista';
import type { Hra } from './base';
import type { Unit } from './units';
import { objednany, type Npc } from './people';
import {
  S,
  St,
  City,
  Clovek,
  Crew,
  mk,
  add,
  take,
  spend,
  has,
  it,
  mod,
  um,
  clamp,
  maxHp,
  maxKg,
  kg,
  vahaKs,
  dayN,
  stat,
  stranka,
  temp,
  obdobi,
  cityS,
  volne,
  svoje,
  proDrzi,
  proNedam,
  prizen,
  zRuky,
  jeZam,
  kusy,
  zKrabic,
  pribude,
  radsiNe,
  dar,
  kapsa,
  weapon
} from '../core/state';
import { R, hash } from '../core/rng';
import { ITEMS, LOOT } from '../data/items';
import { vKraji } from '../data/korist';
import { MOD, ATTR } from '../data/rules';
import { SIT, SITM, Sit, Kon, Kde } from '../data/situace';
import type { Fx, Vol } from '../data/events';
import { DOVCS, POV, STR, SCH } from '../data/postava';
import { RYS } from '../data/lide';
import { CITIES, MESTO, dLon } from '../data/cities';
import { novyClovek, uHrace, uloz, veta, vyucen, znami } from './lide';
import { dejUc, zrusUc } from './ucinky';
import { cvic } from './vyvoj';
import { mn } from '../core/rod';
import { kamNovy, kolikParty, ulehl } from './parta';
import { zapis } from './denik';
import { AUT, naSkluz, veVete } from '../data/auta';
import { maDomov, domov, jeOsada, skladDoma } from './svet';
import { Auto, autaTu, cz, poRuce, tuSverene, vejde } from './obchod';
import { novaIdA, poloha, povrchV, usekyCesty, type Povrch } from './doprava';
import { jeSpoj } from './koleje';
import { naVlaku } from './souprava';
import { dopisDo } from './posta';
import { mojeStudna, nechNalez, objev, objevPobliz, objevU, zna } from './cestuj';
import { jmenovana, pojmenovana, ziskana } from './nalezy';
import { darHlasu, hl, hlasTady, uzavri, vel, volbaZ } from './hlasy';
import { NEJVYS_DAR, hromada, jehoKonec, zarucQ } from './odmeny';
import { hk } from './klice';
import { radkyDaru } from './dary';
import { sezona } from '../world/sezona';
import { proud } from './stanice';
import { palubaKus } from './paluba';
import { manzel } from './vztahy';
import { odejdeOd } from './druh';
import { behDvora } from './norma';
import { naraz } from '../core/pokouskach';
import { svych, vlastnich } from './dvory';
export interface Kdo {
  c?: Clovek;
  q?: Crew;
  q2?: Crew;
  u?: Unit;
  /** hlas z rádia, u kterého hráč zrovna stojí */ hlas?: string;
  /** první chvíle s cizím: peníze jdou z jeho kapsy a do ní, a podruhé se to neopakuje */ n?: Npc;
  /** kdo se přidá, když to není ten, s kým hráč mluví */ jde?: () => Clovek | null;
}
export type { Sit, Kde };
const zasoby = () => [S.inv, S.store];
/** Čím se právě jede a kam. Nastaví to mapa, když hráč vyrazí. */
let CESTA: { auto: Auto | null; cs: string; ic: string; kam: string; den: number; km?: number; voda?: number; pres?: string[] } | null = null;
/** Odkud se vyjelo a jak velký kus cesty už je za hráčem (0 až 1). Podle toho se pozná, co je kolem něj zrovna teď. */
let ODKUD = '',
  KDE = 0;
/** Zkrátí cestu o tolik minut a vrátí, kolik opravdu ušetřila. */
let ZKRAT: ((min: number) => number) | null = null;
/** Při zdržení se stojí: dá vědět, o kolik minut se cesta protáhla. */
let STOJI: ((min: number) => void) | null = null;
export const naCeste = (c: typeof CESTA, zkrat?: (min: number) => number, stoji?: (min: number) => void, od = S.city, k = 0) => {
  CESTA = c;
  ODKUD = od;
  KDE = k;
  ZKRAT = (c && zkrat) || null;
  STOJI = (c && stoji) || null;
};
/** Čím se zrovna jede: null = pěšky nebo osobním vlakem, undefined = hráč na cestě není. */
export const vuzCesty = (): Auto | null | undefined => (CESTA ? CESTA.auto : undefined);
export const ujeto = (k: number) => void (KDE = k);
/** Co je kolem hráče právě teď: na přívozu jen po tu část cesty, kdy se opravdu pluje. */
export const povrchTed = (): Povrch =>
  CESTA && (CESTA.voda || (CESTA.auto && AUT[CESTA.auto.t].kudy === 'voda')) ? povrchV(usekyCesty(CESTA as any, ODKUD), KDE) : 'zem';
/** Místo na mapě, kde hráč právě je: délka a šířka. Bez cesty to je město. */
export const polohaTed = (): [number, number] | null => (CESTA && misto(CESTA.kam) ? poloha(CESTA, ODKUD, KDE) : null);
/** Kterým krajem se právě jede: podle nejbližšího města, ne podle toho, odkud a kam. */
const krajTed = (): string | undefined => {
  const p = polohaTed();
  if (!p) return;
  const k = Math.cos((p[1] * Math.PI) / 180);
  return CITIES.reduce((a, m) => (d2(m, p, k) < d2(a, p, k) ? m : a)).kraj;
};
const d2 = (m: { lon: number; lat: number }, p: [number, number], k: number) => (dLon(p[0], m.lon) * k) ** 2 + (m.lat - p[1]) ** 2;
export const cim = () =>
  // na přívozu se neděje nic, co patří k silnici
  !CESTA
    ? 'pesky'
    : povrchTed() !== 'zem'
      ? 'voda'
      : CESTA.auto
        ? AUT[CESTA.auto.t].kudy
        : /vlak/i.test(CESTA.cs) || CESTA.ic === 'train'
          ? 'koleje'
          : 'pesky';
const motor = () => !!CESTA?.auto && !['kolo', 'sane', 'sobi', 'drezina'].includes(CESTA.auto.t);
/** Kam hráč při příhodě dosáhne: venku a v cizím bytě jen do batohu, na cestě a u hlasu i do auta, doma i do skladu. */
const dosah = (kde: Kde | undefined, G?: Hra): St[][] =>
  kde === 'ulice' || kde === 'dum' || kde === 'vytah' || (kde === 'noc' && !!G && !G.isHome())
    ? [S.inv]
    : kde === 'cesta'
      ? [S.inv, ...(CESTA?.auto ? [CESTA.auto.nak] : [])]
      : kde === 'hlas'
        ? [S.inv, ...autaTu().map(a => a.nak)]
        : zasoby();
/** Zvířata doma se v podmínkách píšou #pes, #kocka. */
const maVec = (i: string, n = 1, L = zasoby()) =>
  i[0] === '#' ? !!S.zver?.includes(i.slice(1)) : L.reduce((a, l) => a + has(l, i), 0) + Object.values(S.eq).filter(s => s?.i === i).length >= n;
/** Kdo jde pěšky, ten neprojíždí a nepřidává plyn. */
const PESKY: Record<string, string> = {
    'Jet dál': 'Jít dál',
    Projet: 'Projít kolem',
    'Projet zhasnutý': 'Projít potmě',
    Objet: 'Obejít to',
    'Objet to polem': 'Obejít to polem',
    Přejet: 'Přejít',
    'Svézt ho': 'Vzít ho s sebou',
    'Nabídnout odvoz': 'Nabídnout doprovod',
    'Krotitelka jede s tebou.': 'Krotitelka jde s tebou.',
    'Půl nákladu je v řece.': 'Půl batohu je v řece.',
    'Jen vítr. Věděl, kam jedeš.': 'Jen vítr. Věděl, kam jdeš.',
    'Kolona lidí s peřinami. Jdou odtamtud, kam jedeš.': 'Kolona lidí s peřinami. Jdou odtamtud, kam jdeš.'
  },
  BEZ_MOTORU: Record<string, string> = {
    'Přidat plyn': 'Přidat do kroku',
    'Ve zpětném zrcátku pořád mává.': 'Když se ohlédneš, pořád mává.',
    'V zrcátku tam opravdu nic není.': 'Za zády tam opravdu nic není.',
    'Majáček bliká v zrcátku dál.': 'Majáček ti bliká v zádech dál.'
  };
export const naSvych = (t: string) => (!motor() && BEZ_MOTORU[t]) || (cim() === 'pesky' && PESKY[t]) || t;
/** Lidé, kteří u toho opravdu jsou: venku a na cestě jen parta, doma i ostatní. */
const uToho = (kde: Kde | undefined, G?: Hra): Crew[] =>
  [...S.parta, ...(G && !(['cesta', 'ulice', 'dum', 'vytah', 'hlas'] as (Kde | undefined)[]).includes(kde) ? G.c.crew : [])].filter(q => !q.vyp);
/** Kde ve vsi někdo bydlí, tam se stane i ledacos z města. Jinde za městem jde za hráčem nanejvýš pes. */
const VE_VSI = new Set(['vesnice', 'kolchoz', 'nadrazi', 'cajovna', 'rybarna']),
  Z_MESTA = new Set(['u_pes', 'u_sachy', 'u_opilec', 'u_kocka', 'u_koule', 'u_slepec', 'u_pohreb', 'u_zlodej']);
/** Hodí se městská příhoda sem? Ve městě každá, za městem jen to, co se může stát i u cesty. */
const sediSem = (s: Sit) =>
  !jeMale(S.city) || s.kde.includes('cesta') || s.id === 'u_pes' || (Z_MESTA.has(s.id) && VE_VSI.has((misto(S.city) as Male | undefined)?.typ || ''));
export function kontext(G: Hra, kde: Kde): Kon {
  const c = G.c,
    cesta = kde === 'cesta',
    m = !cesta && jeMale(S.city) ? misto(S.city) : MESTO[S.city.split(/[~#]/)[0]],
    B = maDomov(c) ? G.city.blds[c.base.b] : null,
    /** z čeho se dá brát: na cestě jen z batohu a z vozu, kterým se jede. Stejně to počítá i tlačítko */ po = cesta ? dosah(kde, G) : zasoby();
  return {
    den: dayN(),
    noc: G.night() > 0.5,
    patro: G.floor?.f ?? 0,
    pater: G.floor ? (G.floor.b.top?.[G.floor.sec] ?? G.floor.b.floors) : 0,
    c,
    kde,
    T: temp(),
    snih: sezona(c.kraj || 'sever', obdobi()).snih > 0.2,
    cim: cesta ? cim() : 'pesky',
    pluh: cesta && CESTA?.auto && !jeSpoj(CESTA.auto) ? stupen(CESTA.auto.up, 'pluh') : 0,
    vuz: (cesta && (jeSpoj(CESTA?.auto) ? 'spoj' : CESTA?.auto?.t)) || '',
    povrch: cesta ? povrchTed() : 'zem',
    studna: !cesta && !!S.studny?.includes(S.city),
    proud: proud(c) > 1,
    // na cestě hraje jen to, co je s sebou: rádio v batohu, nebo v kabině
    radio: cesta ? motor() || maVec('radio', 1, po) : (c.stations.vysilacka || 0) > 0 || maVec('radio'),
    kamna: (c.stations.kamna || 0) > 0,
    vchodu: B?.tpl.length || 0,
    nahore: !B || c.base.floor >= B.floors - 1,
    vlak: !cesta && !!G.city?.trat && zajizdi(),
    kraj: (cesta && krajTed()) || c.kraj || m?.kraj || 'stred',
    pop: m?.pop || 3,
    tag: t => !!m?.tags?.includes(t as any),
    mraz: temp() < -4,
    rok: obdobi(),
    ma: (i, n = 1) => maVec(i, n, po),
    lidi: uToho(kde, G),
    s: S.parta,
    okna: oken(c),
    stroju: G.yard?.y.m.length || 0,
    auto: cesta && cim() === 'silnice' && motor(),
    pal: (cesta && CESTA?.auto && AUT[CESTA.auto.t].pali?.[0]) || '',
    jidla: ks(vyberJidla(po, 1e9)),
    rub: S.rub,
    vorKlid: prizen('vor') >= 2,
    boty: [...Object.values(S.eq), ...po.flat()].some(s => !!s && it(s).slot === 'nohy')
  };
}
/** Co hráči právě chybí. */
function nouze(G: Hra, k: Kon): Set<string> {
  const o = new Set<string>();
  if (k.jidla < 5) o.add('jidlo');
  if (S.warm < 45 || (k.mraz && !k.ma('drevo', 2) && !k.ma('uhli', 3))) o.add('teplo');
  if (S.hp < maxHp() * 0.5 || !k.ma('obvaz') || S.uc.some(u => ['otrava', 'nakaza', 'krvaci', 'nachlaz'].includes(u.id))) o.add('leky');
  if (S.rub < 25) o.add('rub');
  if ((kamNovy() && k.lidi.length < 3) || volnoDoma()) o.add('lide');
  if (!k.ma('soucastky', 5) || !k.ma('ocel', 3)) o.add('dily');
  if (S.nrg < 35) o.add('klid');
  return o;
}
const maRysy = (q: Crew, s: Sit) => !s.rys || s.rys.some(r => q.rysy?.includes(r));
/** Manželé odcházejí spolu. Dokud je jeden z nich pryč, nepřijde nic, po čem by ten druhý mohl odejít bez něj. */
const muzeS = (q: Crew, s: Sit) => !manzel(q)?.vyp || !s.o.some(o => o.ok.odejde || o.no?.odejde);
/** Najde k situaci lidi, kteří do ní pasují. */
function obsad(k: Kon, s: Sit, kde: Kde): Kdo | null {
  // delší cesta zažije den i noc
  if (kde === 'cesta' && CESTA && CESTA.den > 0.4 && !k.noc) return obsad1({ ...k, noc: false }, s, kde) || obsad1({ ...k, noc: true }, s, kde);
  return obsad1(k, s, kde);
}
function obsad1(k: Kon, s: Sit, kde: Kde): Kdo | null {
  if (!s.kdo) return !s.kdy || s.kdy(k) ? {} : null;
  if (s.kdo === 'cizi' || s.kdo === 'znamy') {
    if (s.kdy && !s.kdy(k)) return null;
    const z = s.kdo === 'znamy' ? znami(R, 'x' + Math.floor(R() * 1e9)) : null;
    if (s.kdo === 'znamy' && !z) return null;
    return { c: z || novyClovek('x' + Math.floor(R() * 1e9), R, k.kraj) };
  }
  const L = R.shuf((kde === 'ulice' || kde === 'cesta' ? k.s : k.lidi).slice()).filter(q => maRysy(q, s) && muzeS(q, s));
  for (const q of L) {
    if (s.kdy && !s.kdy({ ...k, q })) continue;
    if (s.kdo !== 'dva') return { q };
    const q2 = k.lidi.find(x => x !== q);
    return q2 ? { q, q2 } : null;
  }
  return null;
}
/** Vybraná příhoda. Počítá se, až když se v ní hráč rozhodl: co zapadlo při čekání nebo zavření hry, to teprve přijde. */
export interface Vybrana {
  s: Sit;
  k: Kdo;
  probehla?: () => void;
}
const muzeBoj = (s: Sit) => s.o.some(x => x.ok.boj || x.no?.boj);
/** Vybere situaci pro dané místo. Nic, co hráč viděl za posledních třicet dní. */
export function vyber(G: Hra, kde: Kde, o: { mirne?: boolean } = {}): Vybrana | null {
  if (S.prolog) return null;
  // dokud někdo volá, patří místo jen jemu
  const h = hlasMista(S.city);
  if (kde === 'ulice' && h && !S.hl?.h[h]) return null;
  const k = kontext(G, kde),
    den = k.den,
    // co začalo v jednom bytě, to jinde nepokračuje; a v tom bytě má přednost
    cekaji = (S.navaz || []).filter(n => n.den <= den && SITM[n.id]?.kde.includes(kde) && (!n.u || n.u === tady(G))).sort((a, b) => +!!b.u - +!!a.u);
  for (const n of cekaji) {
    const s = SITM[n.id],
      q = [...S.parta, ...G.c.crew].find(x => x.id === n.kdo),
      kdo = n.kdo ? (q ? { q } : S.lide[n.kdo] ? { c: S.lide[n.kdo] } : null) : obsad(k, s, kde);
    if (!kdo || (kdo.q && !muzeS(kdo.q, s))) continue;
    if (o.mirne && muzeBoj(s)) continue;
    // pokračování počká, až se pojede něčím, v čem se může stát
    if (kde === 'cesta' && !(s.cim || ['pesky', 'silnice']).includes(k.cim)) continue;
    return {
      s,
      k: kdo,
      probehla: () => {
        const i = (S.navaz || []).findIndex(x => x.id === n.id && x.den === n.den && x.kdo === n.kdo && x.u === n.u);
        if (i >= 0) S.navaz!.splice(i, 1);
        pokracuje(G);
        S.vid[s.id] = dayN();
      }
    };
  }
  const N = nouze(G, k),
    nap = S.vid['#nap'] || 0,
    V: [Sit, Kdo, number][] = [];
  for (const cekej of [30, 9]) {
    for (const s of SIT) {
      if (!s.kde.includes(kde) || s.jen || (s.kraj && !s.kraj.includes(k.kraj))) continue;
      if (kde === 'cesta' && !(s.cim || ['pesky', 'silnice']).includes(k.cim)) continue;
      if (kde === 'ulice' && !sediSem(s)) continue;
      const v = S.vid[s.id];
      if (v != null && (s.jednou || den - v < Math.min(cekej, s.znova?.() ?? cekej))) continue;
      if (o.mirne && muzeBoj(s)) continue;
      const kdo = obsad(k, s, kde);
      if (!kdo) continue;
      let w = (s.vaha?.() ?? s.w ?? 1) * (v == null ? 2 : 1) * (s.kraj ? 2.4 : 1) * (s.pro && N.has(s.pro) ? 1.9 : 1) * (s.kdo === 'parta' ? 1.2 : 1);
      if (s.nap) w *= s.nap * nap > 0 ? 0.55 : 1.35;
      V.push([s, kdo, w]);
    }
    if (V.length > 2) break;
  }
  if (!V.length) return null;
  let r = R() * V.reduce((a, x) => a + x[2], 0),
    z = V[0];
  for (const x of V) {
    r -= x[2];
    if (r <= 0) {
      z = x;
      break;
    }
  }
  return {
    s: z[0],
    k: z[1],
    probehla: () => {
      S.vid[z[0].id] = dayN();
      S.vid['#nap'] = clamp((S.vid['#nap'] || 0) * 0.7 + (z[0].nap || 0), -3, 3);
    }
  };
}
/** Byt, ve kterém příhoda začala: město a dveře. */
const tady = (G: Hra) => S.city + '|' + (G.prihByt || '');
/** Byty, kde něco za pár dní pokračuje, jsou na plánu od rána, kdy je na co se vrátit. Nic nespěchá. Vrátí ty, co přibyly. */
export function pokracuje(G: Hra): string[] {
  const c = G.c,
    K = (S.navaz || []).filter(n => n.u?.startsWith(S.city + '|') && n.den <= dayN()).map(n => n.u!.split('|')[1]);
  c.tips = c.tips.filter(t => t.ic !== 'zpet' || K.includes(t.key));
  const nove = K.filter(key => !c.tips.some(t => t.key === key && t.ic === 'zpet'));
  for (const key of nove) c.tips.push({ key, ic: 'zpet' });
  return nove;
}
/** Je v tom bytě na co se vrátit? */
export const maPokracovat = (k: string) => (S.navaz || []).some(n => n.u === S.city + '|' + k && n.den <= dayN());
/** Doplní jména a rod. */
/** „Do poledne“ trvá podle toho, kolik je teď. */
export function doKdy(f: Fx): Fx {
  if (f.do === undefined) return f;
  const { do: d, ...o } = f,
    h = d - ((S.t / 60) % 24);
  return { ...o, h: Math.max(1, Math.round(h > 0.5 ? h : h + 24)) };
}
/** Část dne podle hodin ve hře: [do kolika hodin, do kdy, kdy, k čemu, jak dlouho]. */
const DOBY: [number, string, string, string, string][] = [
  [4, 'do půlnoci', 'v noci', 'k půlnoci', 'půl noci'],
  [10, 'do rána', 'ráno', 'k ránu', 'celou noc'],
  [14, 'do poledne', 'v poledne', 'k polednímu', 'celé dopoledne'],
  [21, 'do večera', 'večer', 'k večeru', 'celý den'],
  [24, 'do půlnoci', 'v noci', 'k půlnoci', 'celý večer']
];
/** Slova o čase řekne až hra podle hodin: kdo přijde ráno a stráví tu osm hodin, tomu oheň nehoří „do rána“, ale do večera. Velké písmeno na začátku věty: {Do}. */
const dobou = (t: string) =>
  t.replace(/\{(do|kdy|k|celou)\}/gi, (_, w: string) => {
    const h = S ? (S.t / 60) % 24 : 7,
      o = DOBY.find(x => h < x[0])![({ do: 1, kdy: 2, k: 3, celou: 4 } as Record<string, 1 | 2 | 3 | 4>)[w.toLowerCase()]];
    return /^[A-Z]/.test(w) ? o[0].toUpperCase() + o.slice(1) : o;
  });
export function text(t: string, k: Kdo = {}): string {
  const p = k.q || k.c,
    j = (x?: { name: string }) => (x ? x.name.split(' ')[0] : 'Někdo');
  return veta(
    dobou(t)
      .replace(/\{jm\}/g, j(p))
      .replace(/\{jm2\}/g, j(k.q2))
      .replace(/\{\|\}/g, ''),
    !!p?.f
  );
}
export interface Smi {
  ok: boolean;
  /** má se volba vůbec ukázat */ vid: boolean;
  /** co chybí */ proc?: string;
  im?: string;
  n?: number;
  /** jídlo, které opravdu odejde: druh a kolik */ jid?: [string, number][];
  /** čím se otevřela */ dik?: string;
  /** kolik nábojů padne z těch, které hráč veze někomu jinému */ cizi?: number;
}
/** Jídlo po ruce, nejlevnější napřed. Po Břečce bývá zle: jako jídlo se nikomu nenabízí, stejně jako se s ní nepočítá na cestu. */
const jidlo = (L: St[][]) =>
  L.flat()
    .filter(s => it(s).food && !svoje(s) && !jeZam(s) && !radsiNe(s))
    .sort((a, b) => it(a).val - it(b).val);
/** Kolik té věci smí odejít, aby zbylo na svěřenou zásilku. */
const mimoZasilku = (L: St[][], i: string) => {
  const sv = tuSverene(i),
    v = sv ? L.reduce((a, l) => a + volne(l, i), 0) : 0;
  return sv ? clamp(Math.max(v, poRuce(i)) - sv, 0, v) : 1e9;
};
/**
 * Které jídlo volba opravdu sebere: od nejlevnějšího, hromádku po hromádce, a nikdy ze svěřené zásilky.
 * Ptá se na to nápověda, tlačítko i placení, takže se nemůžou rozejít. `da` = co odejde jmenovitě, to se nepočítá podruhé.
 */
function vyberJidla(L: St[][], n: number, da: [string, number][] = []): [St, number][] {
  const smi: Record<string, number> = {},
    o: [St, number][] = [],
    J = jidlo(L),
    V = L.map(vlastnich),
    // co leží přímo u zásilky, na to dojde, až když jinde vlastní není
    moje = (s: St) => Math.floor(V[L.findIndex(l => l.includes(s))](s));
  for (const jen of [moje, (s: St) => s.n])
    for (const s of J) {
      if (n < 1) break;
      smi[s.i] ??=
        Math.min(
          mimoZasilku(L, s.i),
          J.reduce((a, q) => a + (q.i === s.i ? q.n : 0), 0)
        ) - da.reduce((a, [i, k]) => a + (i === s.i ? k : 0), 0);
      const q = o.find(q => q[0] === s),
        k = Math.min(jen(s) - (q?.[1] || 0), smi[s.i], n);
      if (k < 1) continue;
      q ? (q[1] += k) : o.push([s, k]);
      smi[s.i] -= k;
      n -= k;
    }
  return o;
}
const ks = (J: [St, number][]) => J.reduce((a, q) => a + q[1], 0);
/** Stejné druhy dohromady: tak to stojí na tlačítku i v nápovědě. */
const druhy = (J: [St, number][]) => {
  const o: [string, number][] = [];
  for (const [s, n] of J) {
    const q = o.find(q => q[0] === s.i);
    q ? (q[1] += n) : o.push([s.i, n]);
  }
  return o;
};
/** Proč jídlo chybí, i když nějaké je vidět. */
const procHlad = (L: St[][], chybi: string) => {
  const J = L.flat().filter(s => it(s).food && !svoje(s));
  return J.some(jeZam)
    ? 'máš jen zamčené'
    : jidlo(L).some(s => mimoZasilku(L, s.i) < 1)
      ? 'zbylo jen svěřené, chybí'
      : J.some(radsiNe)
        ? 'Břečka se nepočítá, chybí'
        : chybi;
};
/** Kolik jídla ze skladu stojí volba, která si bere podíl. Zamčené ani svěřené se nepočítá. */
export const dilJidla = (v: Vol) => (v.jidD ? Math.max(v.jidD[1], Math.ceil(ks(vyberJidla([S.store], 1e9)) * v.jidD[0])) : 0);
/** Kolik je v hromadách hráčových kusů. Svěřené se nepočítají. */
const mych = (L: St[][], i: string) => L.reduce((a, l) => a + Math.max(0, svych(l, i)), 0);
/** Zaplatí z hromad: napřed vlastní kusy, ať leží kdekoli na dosah, a teprve pak ty, které leží u zásilky. */
function utrat(L: St[][], i: string, n: number) {
  const m = Math.min(n, mych(L, i));
  if (m > 0) spend(L, i, m, undefined, l => Math.max(0, svych(l, i)));
  if (n > m) spend(L, i, n - m);
}
/**
 * Zbraň, ze které jde vystřelit aspoň `n` ran: napřed ta v ruce, pak druhá u pasu, pak z batohu. Počítá se zásobník i náboje k ní.
 * Na svěřené náboje dojde, jen když žádná jiná nevystřelí: `cizi` = kolik jich padne.
 */
const strelna = (L: St[][], n = 1): { s: St; cizi: number } | undefined => {
  const Z = [...new Set([weapon(), S.eq.zbran, S.eq.zbran2, ...S.inv])].filter((s): s is St => !!s && !!it(s).ammo),
    moje = (s: St) => (s.z || 0) + mych(L, it(s).ammo!),
    s = Z.find(s => moje(s) >= n) || Z.find(s => (s.z || 0) + L.reduce((k, l) => k + volne(l, it(s).ammo!), 0) >= n);
  return s && { s, cizi: Math.max(0, n - moje(s)) };
};
/** Dává, prodává nebo mění hráč něco s někým? Na opravu zámek neplatí, na cizí ruce ano. */
export const zRukyJde = (v: Vol) =>
  !!v.dar || v.ic === 'swap' || /^(Dát|Darovat|Nalít|Dolít|Přinést|Přivézt|Prodat|Rozdat|Nabídnout|Pohostit) /.test(v.cs);
/** O kolik hráč přijde, když se to nepovede. */
export const vSazce = (v: Vol) => (v.p < 100 && v.az && (v.no?.rub || 0) < 0 ? -v.no!.rub! : 0);
/** Smí hráč tuhle volbu? Musí platit všechno, co chce, a co chybí, to se řekne najednou. */
export function smi(v: Vol, G?: Hra, kde?: Kde): Smi {
  const L = dosah(kde, G),
    o: Smi = { ok: true, vid: true },
    dik: string[] = [],
    ne: string[] = [],
    schovat: Smi = { ok: false, vid: false },
    // na tlačítku je obrázek toho, co chybí, a když nechybí nic, tak toho, co se dá
    chybi = (proc: string, im?: string, n?: number) => {
      if (im && !ne.length) [o.im, o.n] = [im, n];
      ne.push(proc);
    },
    da = (im: string, n?: number) => o.im || ([o.im, o.n] = [im, n]);
  if (v.cls) {
    if (S.cls !== v.cls) return schovat;
    dik.push(POV[v.cls].cs[S.zena ? 1 : 0]);
  }
  if (v.umi) {
    const [kdo, d, n] = v.umi;
    if (S.cls === kdo) dik.push(POV[kdo].cs[S.zena ? 1 : 0]);
    else if (S.dov[d] >= n) dik.push(DOVCS[d]);
    // kdo je v půlce cesty, ten už ví, že by to jednou šlo; ostatní to ani nenapadne
    else if (S.dov[d] >= n / 2) chybi(`${DOVCS[d]} ${n}, máš ${Math.floor(S.dov[d])}`);
    else return schovat;
  }
  if (v.str) {
    if (!stranka(v.str)) return schovat;
    dik.push(STR[v.str].cs[S.zena ? 1 : 0]);
  }
  if (v.rys) {
    const q = uToho(kde, G).find(x => x.rysy?.includes(v.rys!));
    if (!q) return schovat;
    dik.push(q.name.split(' ')[0]);
  }
  if (v.lidi && uToho(kde, G).length < v.lidi) return schovat;
  if (v.ma) {
    const i = v.ma.find(x => maVec(x, 1, L));
    if (!i && v.ma[0][0] === '#') return schovat;
    if (!i) chybi('chybí: ' + v.ma.map(x => it(x).cs.toLowerCase()).join(' nebo '), v.ma[0]);
    else if (i[0] !== '#') da(i);
  }
  for (const [i, n] of v.da || [])
    if (Math.min(zRukyJde(v) ? zRuky(L, i) : L.reduce((a, l) => a + volne(l, i), 0), mimoZasilku(L, i)) < n) {
      chybi(
        `${(mimoZasilku(L, i) < n && L.some(l => volne(l, i) > 0) ? 'zbylo jen svěřené' : '') || (zRukyJde(v) ? proNedam : proDrzi)(L, i) || (L.length < 2 && volne(S.store, i) >= n ? 'máš doma' : 'chybí')}: ${it(i).cs.toLowerCase()}${n > 1 ? ' ' + n + '×' : ''}`,
        i,
        n
      );
      break;
    }
  if (v.da && !ne.length) da(...v.da[0]);
  if (v.cepice) {
    const s = cepiceZRuky();
    if (s) da(s.i);
    else chybi('chybí: čepice', 'kulich');
  }
  if (v.jid) {
    const J = vyberJidla(L, v.jid, v.da),
      k = ks(J);
    if (k < v.jid) chybi((k ? 'chybí' : procHlad(L, 'chybí')) + ': jídlo' + (v.jid > 1 ? ` ${v.jid}×` : ''), 'chleb');
    else ((o.jid = druhy(J)), da(J[0][0].i, v.jid));
  }
  if (v.jidD) {
    const n = dilJidla(v),
      J = vyberJidla([S.store], n);
    if (ks(J) < n)
      chybi((S.store.some(s => it(s).food && jeZam(s)) ? 'bez zamčeného ve skladu chybí' : 've skladu chybí') + `: jídlo ${n}×`, 'chleb');
    else ((o.jid = druhy(J)), da(J[0][0].i, n));
  }
  if (v.strel) {
    const s = strelna(L, v.strel),
      jedna = s || strelna(L);
    if (s) (da(s.s.i), s.cizi && (o.cizi = s.cizi));
    // z jedné rány tři nebudou
    else if (jedna) chybi(`chybí: náboje, chce to ${v.strel}×`, it(jedna.s).ammo);
    else chybi('chybí: nabitá zbraň', 'puska');
  }
  if (v.lez && stranka('pravda')) chybi('neumíš lhát');
  if (v.um) um(v.um) ? dik.push(SCH[v.um]?.cs) : chybi('schopnost: ' + (SCH[v.um]?.cs || v.um));
  if (v.dov) S.dov[v.dov[0]] >= v.dov[1] ? dik.push(DOVCS[v.dov[0]]) : chybi(`${DOVCS[v.dov[0]]} ${v.dov[1]}, máš ${Math.floor(S.dov[v.dov[0]])}`);
  if (v.a) S.a[v.a[0]] >= v.a[1] ? dik.push(ATTR[v.a[0]][0]) : chybi(`${ATTR[v.a[0]][0]} ${v.a[1]}, máš ${S.a[v.a[0]]}`);
  if (S.rub < (v.rub || v.az || 0)) chybi(`${vSazce(v) ? `v sázce je ${v.az} ₽, ` : ''}máš jen ${Math.floor(S.rub)} ₽`);
  if (v.pet && (S.mos?.pet || 0) < v.pet) chybi(`v kapse ${S.mos?.pet || 0}× pětník`);
  if (ne.length) return { ...o, ok: false, proc: ne.join(' · ') };
  if (dik.length) o.dik = dik.join(' a ');
  return o;
}
/** Šance i s rozpisem. */
export function sanceV(v: Vol): { p: number; z: [string, number][] } {
  if (v.p >= 100) return { p: 100, z: [] };
  if (v.dvora) return { p: v.p, z: [['obrana dvora', v.p]] };
  const z: [string, number][] = [['základ', v.p]];
  if (v.m) {
    const b = Math.round(mod(v.m) * (v.m === 'trade' ? 2 : v.m === 'dodge' || v.m === 'light' ? 1 : 0.5));
    if (b) z.push([MOD[v.m][0], b]);
  }
  const d = v.zd ? Math.round(S.dov[v.zd] / 5) : 0;
  if (d) z.push([DOVCS[v.zd!], d]);
  const s = (S.a.ste - 4) * 2;
  if (s) z.push(['štěstí', s]);
  return {
    p: Math.round(
      clamp(
        z.reduce((a, x) => a + x[1], 0),
        5,
        95
      )
    ),
    z
  };
}
/** Kořist z tabulky. */
export function zTabulky(tbl: string, n: number, bonus = 0): St[] {
  const kraj = (CESTA && misto(CESTA.kam)?.kraj) || cityS().kraj || 'stred',
    kde = CESTA?.kam || S.city,
    T = LOOT[tbl]?.map(([i, w, m]) => [i, w * vKraji(ITEMS[i].kr, kraj) * vahaZ(i, kde), m] as [string, number, number?]),
    o: St[] = [];
  if (!T) return o;
  const tot = T.reduce((a, x) => a + x[1], 0);
  for (let i = 0; i < n; i++) {
    let k = R() * tot;
    for (const x of T) {
      k -= x[1];
      if (k <= 0) {
        add(o, mk(x[0], R.int(1, x[2] || 1), bonus + mod('rare')));
        break;
      }
    }
  }
  return o;
}
/** Pověst: klíč m = tohle město, k = kraj, jinak přímo f:frakce. Co se stane cestou, to se vypráví tam, kam jedeš. */
export function povest(kl: string, n: number): number {
  const k =
    kl === 'm' ? 'm:' + obecM(kMestu(CESTA?.kam || S.city)) : kl === 'k' ? 'k:' + ((CESTA ? misto(CESTA.kam)?.kraj : cityS().kraj) || 'stred') : kl;
  // v kukle tě pozná jen půlka svědků
  if (n < 0 && /^[mk]:/.test(k) && S.eq.oblicej?.i === 'kukla') n *= 0.5;
  // s frakcemi, se kterými je hráč zadobře, to jde rychleji odkudkoliv, nejen z jejich žádostí
  if (n > 0 && k.startsWith('f:') && dar('povest')) n *= 1.33;
  const pred = S.pov[k] || 0;
  S.pov[k] = clamp(pred + n, -100, 100);
  // mluvčí kraje: co uděláš v jednom městě, ví celý kraj
  if (k[0] === 'm' && n > 0 && um('recKraj')) povest('k:' + (misto(k.slice(2))?.kraj || 'stred'), n * 0.5);
  return Math.round((S.pov[k] - pred) * 10) / 10;
}
export const FRAKCE_CS: Record<string, string> = {
  odbory: 'odbory',
  armada: 'armáda',
  koop: 'kooperativa',
  verici: 'věřící',
  vedci: 'vědci',
  vor: 'vorové'
};
export const povCs = (k: string) =>
  k === 'm' ? (CESTA ? 'pověst, ' + misto(CESTA.kam)!.cs : 'pověst tady') : k[0] === 'k' ? 'pověst v kraji' : FRAKCE_CS[k.slice(2)] || k;
/** Větší náklad od hlasu: nejdřív do auta, zbytek dovezou domů. Kdo nemá auto ani domov, ten si odnese, co unese. */
function odvez(i: string, n: number, kam: { /** druh vozidla, do kterého se naložilo */ auto: string; dny: number }) {
  for (const a of autaTu()) {
    const v = Math.min(n, vejde(a.id, i));
    if (v < 1) continue;
    add(a.nak, kusy(i, v));
    n -= v;
    kam.auto = a.t;
  }
  if (n < 1) return;
  const d = domov();
  if (!d) return void add(S.inv, kusy(i, n));
  kam.dny ||= R.int(2, 4);
  (S.dodavky ||= []).push({ i, n, do: dayN() + kam.dny, kam: d });
}
/** Náklad nalezený cestou jde do toho, čím se jede, a zbytek na záda. Vrátí, kolik se vešlo; ostatní zůstane u cesty. */
function nalozCestou(i: string, n: number): number {
  const a = CESTA?.auto && !jeSpoj(CESTA.auto) ? CESTA.auto : null,
    // kdo jede uvnitř vlaku, tomu je skladem jeho náklad
    veVoze = Math.min(n, a ? vejde(a.id, i) : naVlaku() ? vejde('sklad', i) : 0),
    // na zádech jen tolik, aby se hráč nepřetížil
    ks = vahaKs(i),
    zada = Math.min(n - veVoze, ks ? Math.max(0, Math.floor((maxKg() - kg()) / ks + 1e-6)) : 9999);
  if (veVoze > 0) pribude(a ? a.nak : S.store, i, veVoze);
  if (zada > 0) pribude(S.inv, i, zada);
  return veVoze + zada;
}
/** Hodiny strávené příhodou stojí totéž co čekání jinde: jí se, pije, doma se topí a dvůr pracuje. Ublížit samy neumí. */
function hodiny(G: Hra, min: number, kde?: Kde) {
  if (kde !== 'cesta' && kde !== 'hlas') {
    if (G.yard && !(S.t < (G.c.stoji || 0))) {
      G.okoliDvora();
      naraz(behDvora(G, min));
    }
  }
  G.useky(
    min,
    { rest: true },
    (d, u) => {
      S.food = clamp(S.food - u[0], 0, 100);
      S.water = clamp(S.water - u[1], 0, 100);
      // ve vlaku se mezitím jí, pije a spravuje dál, ať vlak čeká kvůli komukoliv
      if (naVlaku()) palubaKus(G, d);
      // venku a u cizích kamen řekne o teple příhoda sama
      if (kde !== 'cesta' && G.isHome()) S.warm = clamp(S.warm - u[2], 0, 100);
    },
    kde === 'cesta' || kde === 'hlas' ? null : undefined
  );
}
/** Nejlepší kvalita, v jaké hráč takovou věc už má; −1 = nemá ji. */
export const mamQ = (i: string) => Math.max(-1, ...[...Object.values(S.eq), ...S.inv, ...S.store].map(s => (s?.i === i ? s.q || 0 : -1)));
const prvniVeta = (t: string) => t.split(/(?<=[.!?…])\s/)[0].replace(/\.$/, '');
/** Kdo po téhle volbě odejde, ten je pryč hned: zavře-li hráč hru dřív, než dočte, na místě už znovu nestojí. */
function odchazi(G: Hra, k: Kdo) {
  (k as any).pryc = true;
  G.c.met[k.u!.id] = 1;
}
/** Je ten člověk pořád s hráčem: v partě, nebo v některém jeho městě? */
const uMne = (q: Crew) => S.parta.includes(q) || Object.values(S.cities).some(c => c.crew?.includes(q));
/** Provede následky a vrátí, co se hráči ukáže. `f` = co se s ním opravdu stalo: zdraví a čas po všech mezích. */
export function ucin(G: Hra, f: Fx, k: Kdo = {}, kde?: Kde): { got: St[]; pozn: string[]; boj?: [string, number]; f: Fx } {
  const got: St[] = [],
    pozn: string[] = [],
    c = G.c,
    // koho se příhoda týká a s hráčem opravdu je: než čas volby uběhne, může odejít
    byli = [k.q, k.q2].filter(q => q && uMne(q)),
    uHlasu = kde === 'hlas',
    // co se stane u hlasu, to doma pocítí doma, ne v cizím městě
    dom = uHlasu ? S.cities[domov()] : undefined;
  if (k.n?.c) {
    k.n.c.vst = 1;
    uloz(k.n.c);
  }
  if (f.loot) {
    const w = uHlasu ? hlasTady()?.v : undefined,
      L = w && jehoKonec(w, f) ? hromada(w, f, zTabulky, 40) : zTabulky(f.loot, f.n || 3, 40);
    for (const s of L) {
      got.push({ ...s });
      add(S.inv, s);
    }
  }
  if (f.give) {
    // výstroj, kterou už hráč má, dostane jedině lepší
    const s = mk(f.give, 1, 30, Math.max(0, zarucQ({ ok: f } as Vol, f.give, mamQ(f.give))), 0, NEJVYS_DAR);
    got.push({ ...s });
    add(S.inv, s);
  }
  if (f.lose)
    for (let i = 0; i < f.lose; i++) {
      const L = S.inv.filter(s => !it(s).slot && !s.jm);
      if (!L.length) break;
      const s = R.pick(L),
        n = Math.ceil(s.n / 2);
      pozn.push(`−${n} ${it(s).cs}`);
      take(S.inv, s, n);
    }
  for (const [i, n] of f.vez || []) spend(dosah(kde, G), i, n);
  const kam = { auto: '', dny: 0 };
  for (const [i, n] of f.skl || []) {
    if (kde === 'cesta' && !f.domu) {
      const m = nalozCestou(i, n);
      if (m) got.push({ i, n: zKrabic(i, m) });
      if (m < n) pozn.push(m ? 'Víc se nevešlo, zbytek zůstal u cesty' : `${it(i).cs}: není kam naložit`);
      continue;
    }
    got.push({ i, n: uHlasu ? n : zKrabic(i, n) });
    if (uHlasu) odvez(i, n, kam);
    else pribude(f.domu ? skladDoma() : S.store, i, n);
  }
  if (kam.dny) pozn.push(`${kam.auto ? veVete(kam.auto, 'plne') + ', zbytek' : 'Náklad'} dovezou domů za ${mn(kam.dny, 'den', 'dny', 'dní')}`);
  else if (kam.auto) pozn.push('Naloženo ' + veVete(kam.auto, 'do'));
  if (f.jm) {
    const s = f.jm !== '?' && !S.stats['jm:' + f.jm] ? jmenovana(f.jm) : pojmenovana(c.kraj || 'stred', 1);
    if (s) {
      ziskana(s.jm!);
      got.push({ ...s });
      add(S.inv, s);
    }
  }
  if (f.auto) {
    // sáně bez sněhu od hlasu nedojedou: dovezou je hráči domů, ať je nehledá za městem
    const domu = naSkluz(f.auto) && jeMale(S.city) && S.cities[domov()] ? domov() : S.city,
      a: Auto = { id: novaIdA(), t: f.auto, kde: domu, st: f.auto === 'sobi' ? 90 : 52, nak: [], up: [] };
    if (AUT[f.auto].pali?.[0] === 'kanystr') a.nad = 0.5;
    ((S.auta ||= []) as Auto[]).push(a);
    if (f.auto === 'sobi' && S.hl) S.hl.sane = 1;
    stat('auta');
    zapis(AUT[f.auto].ic, `${AUT[f.auto].cs}: máš. ${misto(domu)!.cs}`);
    pozn.push(domu === S.city ? `Máš: ${AUT[f.auto].cs}` : `Máš: ${AUT[f.auto].cs}. Stojí u tebe před domem, na mapě je vybereš, až bude sníh`);
    G.vozySem();
  }
  if (f.objev && !zna(f.objev)) {
    objev(f.objev);
    pozn.push(`Na mapě přibylo: ${misto(f.objev)!.cs}`);
  }
  if (f.studna) {
    // u cesty patří studna k nejbližší obci: tam se k ní dá vrátit
    const kudy = kde === 'cesta' ? polohaTed() : null,
      m = kudy ? objevPobliz(kudy, 1, true)[0]?.id : S.city;
    if (m) {
      mojeStudna(G, m);
      pozn.push(kudy ? `${misto(m)!.cs}: studna je na mapě a voda zadarmo` : 'Voda z téhle studny je odteď zadarmo');
    }
  }
  if (f.mapa) {
    // u hlasu žádné město není: poslední známé je to, od kterého se k němu jde
    const kudy = kde === 'cesta' ? polohaTed() : null,
      L = kudy ? objevPobliz(kudy, f.mapa, !!f.nalez) : objevU(S.city, f.mapa);
    if (f.nalez && L[0]) nechNalez(L[0].id, f.nalez);
    if (L.length) pozn.push('Na mapě přibylo: ' + L.map(m => m.cs).join(', '));
  }
  if (f.svetla) {
    const p = polohaTed();
    if (p) {
      (S.svetla ||= []).push([p[0], p[1], dayN()]);
      pozn.push('Na mapě přibylo: světla pod křídlem');
    }
  }
  if (f.posta) {
    const kam = dopisDo((CESTA && kMestu(CESTA.kam)) || S.city);
    if (kam) pozn.push('Dopis do: ' + MESTO[kam].cs);
  }
  if (f.poh) {
    const k = f.poh === 1 ? '' : f.poh,
      p = dejPohlednici(k, k);
    if (p) pozn.push('Pohlednice: ' + p.cs);
  }
  if (f.dosah) {
    hl().dosah += f.dosah;
    pozn.push(`Rádio chytá o ${f.dosah} km dál`);
  }
  if (f.ztr) {
    const L = S.store.filter(s => it(s).food);
    let q = Math.ceil(L.reduce((a, s) => a + s.n, 0) * f.ztr);
    const z = q;
    while (q-- > 0 && L.length) {
      const s = R.pick(L);
      take(S.store, s, 1);
      if (s.n <= 0) L.splice(L.indexOf(s), 1);
    }
    if (z) pozn.push(`−${z} jídla ze skladu`);
  }
  if (f.rub) {
    // cizí člověk dá jen to, co má u sebe
    // a z prázdné kapsy se nevezme nic
    const r = f.rub > 0 ? (k.n ? Math.min(f.rub, Math.floor(k.n.rub)) : f.rub) : -Math.min(-f.rub, Math.floor(S.rub)),
      pred = S.rub;
    kapsa(Math.max(r, -S.rub));
    if (k.n) k.n.rub = Math.max(0, k.n.rub + pred - S.rub);
    pozn.push(r ? `${r > 0 ? '+' : '−'}${Math.abs(r)} ₽` : f.rub < 0 ? 'V kapse nemáš ani rubl' : 'Neměl' + (k.n!.f ? 'a' : '') + ' u sebe ani rubl');
  }
  if (f.hp) {
    // rána nikoho nezabije, ale ani nevyléčí: komu zbývá míň než pět, ten zůstane, kde je
    const pred = S.hp;
    S.hp = f.hp > 0 ? Math.max(pred, Math.min(maxHp(), pred + f.hp)) : Math.min(pred, Math.max(5, pred + f.hp));
    f = { ...f, hp: Math.round(S.hp - pred) };
  }
  // výsledek ukáže, co se opravdu změnilo: plný se víc nenají a dobré plíce pustí půlku
  const zmen = (k: 'warm' | 'food' | 'water' | 'rad' | 'nrg', n: number) => {
    const pred = S[k];
    S[k] = clamp(pred + n, 0, 100);
    // co příhoda udělá s tělem cestou, to platí i po příjezdu: na konci se to přičte k tomu, co udělala cesta sama
    if (kde === 'cesta' && S.nacestu && k !== 'rad') (S.nacestu.telo ||= {})[k] = (S.nacestu.telo[k] || 0) + S[k] - pred;
    f = { ...f, [k]: Math.round((S[k] - pred) * 10) / 10 };
  };
  if (f.warm) zmen('warm', f.warm);
  if (f.food) zmen('food', f.food);
  if (f.water) zmen('water', f.water);
  if (f.rad) zmen('rad', f.rad * (stranka('plice') && f.rad > 0 ? 0.5 : 1));
  if (f.do !== undefined) f = doKdy(f);
  // zkratka zkrátí jen cestu, která ještě zbývá: čas na světě nikdy neteče zpátky
  if (f.h! < 0) f = { ...f, h: -Math.round(((kde === 'cesta' && ZKRAT?.(-f.h! * 60)) || 0) / 6) / 10 || undefined };
  // do čeho se hráč pustil teď, to platí i přes půlnoc
  f.pred?.();
  if (f.h! > 0) {
    const d = dayN(),
      t = S.t;
    S.t += f.h! * 60;
    if (kde === 'cesta') STOJI?.(S.t - t);
    hodiny(G, S.t - t, kde);
    if (dayN() !== d) G.newDay();
    G.smenaUlice();
    const j = f.jinak?.();
    if (j) f = { ...j, h: f.h };
  }
  if (f.nrg) zmen('nrg', f.nrg);
  if (f.calm && G.floor) G.calm(f.calm, f.calm > 0 ? 'Klid' : 'Neklid', 'quiet');
  else if (f.calm && dom) {
    const h = dom.houses[hk(dom.base.b, dom.base.sec)];
    if (h && !h.mine) h.klid = clamp(h.klid + f.calm, 0, 100);
  }
  // za hlasem se chodí daleko: každý musí hráče znatelně posunout, i když už je silný
  if (f.xp) f = { ...f, xp: G.xp(Math.round(k.hlas ? f.xp * (1 + S.lvl * 0.35) : f.xp)) };
  if (f.fce) {
    const z = f.fce(k.c);
    if (z) pozn.push(z);
  }
  if (f.pov) f = { ...f, pov: Object.fromEntries(Object.entries(f.pov).map(([p, n]) => [p, povest(p, n)])) };
  if (f.uc) dejUc(f.uc[0], (f.uc[1] || 1) * 1440);
  if (f.bez) zrusUc(f.bez);
  if (f.dov) cvic(f.dov[0], f.dov[1] * 12);
  if (f.vz && k.c) {
    k.c.vz = clamp(k.c.vz + f.vz, -100, 100);
    uloz(k.c);
  }
  const pryc = (x?: Crew) => !!x && byli.includes(x) && !uMne(x),
    q = pryc(k.q) ? undefined : k.q;
  // kdo mezitím odešel, tomu se už nic nepřipíše
  if (k.q && !q && !pozn.some(t => t.includes('mezitím'))) pozn.push(`${k.q.name.split(' ')[0]} mezitím ${k.q.f ? 'odešla' : 'odešel'}`);
  if (q) {
    if (f.ver) q.ver = clamp((q.ver ?? 50) + f.ver, 0, 100);
    if (f.dovp) {
      // co uměli oba, to se připíše oběma; kdo už víc umět nemůže, o tom se nic nehlásí
      for (const x of f.dovo && k.q2 && !pryc(k.q2) ? [q, k.q2] : [q]) {
        const d = (Object.entries(x.dov || {}).sort((a, b) => b[1]! - a[1]!)[0]?.[0] || 'mec') as 'mec',
          bylo = x.dov?.[d] || 0,
          ted = Math.min(100, bylo + f.dovp);
        (x.dov ||= {})[d] = ted;
        const o = Math.round((ted - bylo) * 10) / 10;
        if (o > 0) pozn.push(`${x.name.split(' ')[0]}: ${DOVCS[d].toLowerCase()} +${String(o).replace('.', ',')}`);
      }
    }
    if (f.zran) {
      // zraněný se vrací domů, i když se to stalo cestou nebo v cizím městě
      const venku = S.parta.includes(q),
        t = ulehl(G, q, f.zran * 1440);
      pozn.push(venku ? t : `${q.name.split(' ')[0]} vynechá ${mn(f.zran, 'den', 'dny', 'dní')}`);
    }
    if (f.odejde) {
      const { L, nechali } = odejdeOd(G, q, 0);
      if (nechali) pozn.push('Zůstalo ti: ' + nechali);
      G.druzi.filter(u => L.includes(u.crew!)).forEach(u => G.pustDruha(u));
      for (const m of L.slice(1)) pozn.push(`${m.name.split(' ')[0]} ${m.f ? 'odešla' : 'odešel'} taky`);
    }
  } else if (!k.q && f.odejde && k.u) odchazi(G, k);
  // komu náladu drží Věřící, tomu ji nezkazí ani rozhodnutí; napíše se, co se opravdu stalo
  const nal = naladaDolu(f.nal || 0);
  if (f.nal! < 0 && !nal) pozn.push('Nálada drží, podrželi ji Věřící');
  if (f.nal)
    for (const x of [...S.parta, ...(dom && dom !== c ? dom.crew : []), ...c.crew]) {
      // co se stalo doma, to se k zajatému ani k řidiči na trase nedostane
      if (x.vyp && !S.parta.includes(x)) continue;
      x.mood = clamp(x.mood + nal, -3, 3);
      x.ver = clamp((x.ver ?? 50) + f.nal * 3, 0, 100);
    }
  if (f.crew || f.jde) {
    // koho hráč zná jménem, jde s partou. Ostatní, a pro koho v ní není místo, dojdou k němu domů po svých
    const venku = (kde === 'cesta' || uHlasu) && S.parta.length < kolikParty() && volnoJmen() > 0,
      znamy = (k.jde ? k.jde() : k.c) || null,
      // o kom příhoda řekla, co je zač, ten má tvář a jméno a svoje řemeslo umí
      kdo =
        f.rem && !znamy
          ? objednany('prih:' + f.rem[1] + dayN(), hash(f.rem[1] + S.t + S.seed), '', { vek: f.rem[2], zena: !!f.rem[3] }).c || null
          : znamy,
      uz = kdo && uHrace(f.rem ? vyucen(kdo, f.rem[0], f.rem[1]).id : kdo.id),
      n = !kdo ? null : uz || (venku ? G.novyCrew(kdo) : kamNovy() ? G.recruit({ c: kdo } as any) : null);
    if (n && venku && !uz) {
      S.parta.push(n);
      if (uHlasu) stat('parta');
    }
    // kolik jich příhoda slíbila, tolik jich dojde; na koho není místo, o tom se řekne
    const slib = typeof f.crew === 'number' ? f.crew : 1,
      zb = slib - (n ? 1 : 0),
      d = zb > 0 ? domuLide(zb) : 0;
    if (n) pozn.push(`${n.name} ${S.parta.includes(n) ? 'jde s tebou' : 'počká doma'}`);
    if (d) pozn.push(d > 1 ? `Bydlet k tobě domů: ${mn(d, 'člověk', 'lidé', 'lidí')}` : 'Jde bydlet k tobě domů');
    if (d < zb) pozn.push(n || d ? `Na ${zb - d > 1 ? 'zbytek' : 'dalšího'} už doma není volný byt` : 'Není kam: doma není volný byt');
    if ((n || d) && k.u && (!k.jde || kdo === k.c)) odchazi(G, k);
  }
  if (f.tip) {
    const t = G.tip(k.c ? ({ c: k.c } as any) : ({ trait: 'poctivy' } as any));
    if (t) pozn.push(t);
  }
  if (f.kod) {
    S.kody = (S.kody || 0) + 1;
    pozn.push('Znáš číslo k jednomu trezoru');
  }
  if (f.plan) {
    const p = G.naucPlan(f.plan === '?' ? undefined : f.plan);
    if (p) pozn.push('Nový plán: ' + p);
  }
  if (f.dluh) {
    (S.dluhy ||= []).push({ kdo: 'lichvar', kolik: f.dluh, do: dayN() + 7, mesto: odVlaku(S.city) });
    pozn.push(`Dlužíš ${f.dluh} ₽`);
  }
  // nájezdy chodí domů, ať se příhoda stala kdekoliv
  const D = f.najezd ? S.cities[domov()] : undefined;
  if (f.najezd && D) {
    if (f.najezd > 0) {
      D.klidDo = Math.max(D.klidDo || 0, dayN()) + f.najezd;
      pozn.push('Nájezd se odkládá');
    } else {
      // po osmé večer už se to týká až zítřejší noci
      D.vynuc = dayN() + Math.max(S.t % 1440 >= 1200 ? 1 : 0, 1 + f.najezd);
      pozn.push('Přijdou brzy');
    }
  }
  if (f.mesto) for (const [x, n] of Object.entries(f.mesto)) G.cislo(x as any, n!);
  if (f.rozbij && G.yard) {
    const M = G.yard.y.m.filter(m => m.hp > 0 && !['sklad', 'rozvadec'].includes(m.k));
    for (let i = 0; i < f.rozbij && M.length; i++) {
      const m = M.splice(R.int(0, M.length - 1), 1)[0];
      m.hp = 0;
      pozn.push('Rozbité: ' + G.yard.def(m.k).cs);
    }
  }
  if (f.stuj) {
    c.stoji = Math.max(c.stoji || 0, S.t) + f.stuj * 60;
    pozn.push(`Dvůr stojí ${f.stuj} h`);
  }
  // na cestě se mluví o městě, kam se jede
  if (f.cena) G.zasobaMesta(f.cena[0], f.cena[1], kde === 'cesta' && CESTA ? kMestu(CESTA.kam) : undefined);
  if (f.zver && !S.zver?.includes(f.zver)) {
    (S.zver ||= []).push(f.zver);
    pozn.push(f.zver === 'pes' ? 'Máš psa' : 'Máš kočku');
    zapis(f.zver === 'pes' ? 'dog' : 'cat', f.zver === 'pes' ? 'Přidal se pes' : 'Přidala se kočka');
  }
  if (f.hl && k.hlas) {
    const v = vel(k.hlas);
    uzavri(G, k.hlas, f.hl, volbaZ(k.hlas, f.t), !!f.bezDaru);
    if (f.hl === 1 && !f.bezDaru && v?.dar[0] && v.dar[1])
      pozn.push(
        `${dom ? 'U tebe doma bude stát' : 'Až budeš mít domov, bude u něj stát'}: ${prvniVeta(darHlasu(v.id)![1])}${radkyDaru(v.id)
          .map(([a, b]) => (a === 'přinese' ? ` (${b})` : ` (${a} ${b})`))
          .join('')}`
      );
    if (f.hl === 1 && v?.d === 'ticho') {
      pozn.push('Vysílač znovu běží. V celém kraji teď slyšíš dál');
      // kazeta té stanice, kterou karta slíbila
      const s = { ...mk('kazeta', 1), u: [v.kraj] };
      got.push({ ...s });
      add(S.inv, s);
    }
  }
  if (f.dal) {
    const [id, za] = f.dal,
      s = SITM[id];
    // co se stane jednou za život, to se nechystá podruhé
    if (!s?.jednou || (S.vid[id] == null && !(S.navaz || []).some(n => n.id === id))) {
      const u = s?.doma ? tady(G) : undefined;
      (S.navaz ||= []).push({ id, den: dayN() + za, kdo: q?.id || (k.c && S.lide[k.c.id] ? k.c.id : undefined), u });
      if (u) pozn.push('Tady to ještě neskončilo');
    }
  }
  if (pozn.some(x => /Máš|odešel|odešla/.test(x))) G.ui.hud();
  return { got, pozn, boj: f.boj, f: nal === (f.nal || 0) ? f : { ...f, nal } };
}
/** Zaplatí, co volba stojí. */
/** Co se nosí na hlavě proti zimě. Helma ani tankistická kukla není čepice. */
const jeCepice = (s?: St): s is St => !!s && it(s).slot === 'hlava' && !['helma', 'tankukla'].includes(s.i) && !jeZam(s) && !s.jm;
/** Čepice, kterou hráč opravdu má u sebe: nejlacinější z batohu, a když tam žádná není, ta z hlavy. */
export const cepiceZRuky = (): St | undefined => {
  const v = vlastnich(S.inv);
  return (
    S.inv.filter(s => jeCepice(s) && v(s) >= 1).sort((a, b) => it(a).val - it(b).val || (a.q || 0) - (b.q || 0))[0] ||
    (jeCepice(S.eq.hlava) ? S.eq.hlava : undefined)
  );
};
export function zaplat(v: Vol, kde?: Kde, G?: Hra, k?: Kdo) {
  const cep = v.cepice && cepiceZRuky();
  if (cep && S.eq.hlava === cep) {
    // z hlavy zmizí i na postavě
    delete S.eq.hlava;
    G?.dress?.();
  } else if (cep) take(S.inv, cep, 1);
  for (const [i, n] of v.da || []) utrat(dosah(kde, G), i, n);
  if (v.rub) {
    if (k?.n) k.n.rub += Math.min(S.rub, v.rub);
    kapsa(-Math.min(S.rub, v.rub));
  }
  if (v.pet && S.mos) S.mos.pet = Math.max(0, S.mos.pet - v.pet);
  const L = dosah(kde, G);
  // právě ty kusy, které slíbila nápověda: v druhém ešusu může být Břečka
  if (v.jid)
    for (const [s, n] of vyberJidla(L, v.jid))
      take(
        L.find(l => l.includes(s))!,
        s,
        n
      );
  if (v.jidD) for (const [s, n] of vyberJidla([S.store], dilJidla(v))) take(S.store, s, n);
  const g = v.strel ? strelna(L, v.strel)?.s : undefined;
  if (g) {
    // nejdřív to, co je v zásobníku, pak z batohu
    const z = Math.min(v.strel!, g.z || 0);
    if (z) g.z = g.z! - z;
    if (v.strel! > z) utrat(L, it(g).ammo!, v.strel! - z);
  }
}
export const pocetVidenych = () => SIT.filter(s => S.vid[s.id] != null).length;
export { hash, stat, RYS };
export type { City };

// Obchod: živé ceny pro celou hru, nákup a prodej ve velkém, co se ví o cenách jinde, zakázky, půjčky a pult pod pultem.
import { darPodz } from './podzemi';
import { dojemCena } from './dojem';
import { oken } from './obyvatele';
import { mn } from '../core/rod';
import { maDomov, jeDomov, domov, domovMesto } from './svet';
import { drzi, nadZasobu, preloz, rozdeleno, sverene, svych } from './dvory';
import { misto, jeVlak, obecM, kMestu, odVlaku } from '../data/mista';
import { Svaz, IX, N, M, kmI, zprava, silnice } from './svaz';
import { kmBezne } from './vzdalenosti';
import { CITIES, MESTO } from '../data/cities';
import { ITEMS, Item } from '../data/items';
import { ZBOZI, ZB, ZBI, koho, OTRESY, objem, STACI } from '../data/zbozi';
import { AUT, veVete } from '../data/auta';
import { soucetV, type LokN, type StrojSvuj } from '../data/vagony';
import { korbaU } from '../data/tuning';
import type { City } from '../core/state';
import {
  maJm,
  S,
  St,
  add,
  mk,
  has,
  take,
  mod,
  um,
  vahaKs,
  vahaS,
  it,
  dayN,
  stat,
  cityS,
  kg,
  maxKg,
  dnes,
  pouzij,
  clamp,
  val,
  obdobi,
  prizen,
  kusy,
  volne,
  svoje,
  jeZam,
  zRuky,
  spend,
  kdeSviti,
  sviti as jeSvetlo,
  kapsa
} from '../core/state';
import { STAVBY } from '../data/vyroba';
import { silaN } from './vyzkum';
import { prirazkaV, prirazkaM, nakupV, neurodaV, vykupV, korbaV, pultNavic } from './vliv';
import { R, rng, hash } from '../core/rng';
import { mistoJizdy } from '../core/prubeh';
import { cvic } from './vyvoj';
import { PRAHY } from '../data/postava';
import { zapis } from './denik';
import { povest, FRAKCE_CS } from './rezie';
import { povestM } from './lide';
import { objev } from './cestuj';
import { cenaK, pultVsem, slevaPult, rodak } from './pravidla';
import { pojmenovana, ziskana, MISTNI } from './nalezy';
import { dovezl } from './dalsikraj';
import { UPR } from '../data/dilna';
import { RECEPTY, type Recept } from '../data/kraft';
import { kupciDoma, VYS } from './vysilani';
import { ZABAVA } from './domov';
import { PRIMO } from '../data/uziti';
import type { Hra } from './base';

// ——— jediná ekonomika pro celou hru ———
let E: Svaz | null = null,
  ZE: any = null,
  VE = -1;
export function svaz(): Svaz {
  if (E && ZE === S) return E;
  ZE = S;
  E = new Svaz(S.seed || 1, S.svaz);
  if (!S.svaz) {
    E.d = dayN() - 10;
    for (let i = 0; i < 10; i++) E.den();
  }
  VE = -1;
  sviti();
  return E;
}
export const sviti = () => {
  if (!E) return;
  E.svit.fill(0);
  for (const id of kdeSviti()) if (IX[id] !== undefined) E.svit[IX[id]] = 1;
};
/** Zavolá se před uložením hry. */
export const ulozSvaz = () => {
  if (E && ZE === S && VE !== E.ver) {
    VE = E.ver;
    S.svaz = E.uloz();
  }
};
/** Index města v ekonomice; malá místa a čtvrti patří ke svému městu. */
export const ix = (id: string) => IX[id.split(/[~#]/)[0]];
/** Počet kusů: vždycky celé číslo. */
export const ks = (v: number) => String(Math.floor(v + 1e-6)).replace(/\B(?=(\d{3})+$)/g, '\u2009');
/** Cena, jak se ukáže, tak se i platí: do deseti rublů na desetníky, výš na celé rubly. */
export const naCenu = (v: number) => (v <= 0 ? 0 : v < 9.95 ? Math.max(0.1, Math.round(v * 10) / 10) : Math.round(v));
const desetnik = (v: number) => Math.round(v * 10) / 10;
/** Hotovost v kapse: desetníky jsou vidět, dokud na nich záleží. */
export const hotove = (v: number) => (v < 1000 && desetnik(v) % 1 ? desetnik(v).toFixed(1).replace('.', ',') : ks(v));
export const cz = (v: number) =>
  Math.abs(v) < 0.05 ? '0' : v < 9.95 ? v.toFixed(1).replace('.', ',') : String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '\u2009');

// ——— kolik co stojí ———
/** Zboží podle místního trhu, ostatní podle kraje: co je tu doma, je levnější. */
export function nasobek(i: string, mesto = S.city): number {
  const d = ITEMS[i];
  // zlato má všude stejnou cenu
  if (i === 'zlato') return 1;
  if (d.zb) return pevna(d.zb) ?? svaz().nas(mesto, d.zb);
  const k = MESTO[mesto]?.kraj,
    kr = cenaK(i, k);
  if (kr !== 1) return kr;
  // co je jen z jednoho kraje, není ani tam za hubičku, zato jinde se o to poperou
  if (d.jen) return d.jen === k ? 0.85 : 1.35;
  if (d.kr) return d.kr.includes(k) ? 0.72 : 1.45;
  if (d.heat && d.heat > 3) return { jakut: 1.35, sever: 1.25, vsibir: 1.2, zsibir: 1.15, asie: 0.6, jih: 0.8, kavkaz: 0.75 }[k] || 1;
  if (d.cat === 'zbran') return { ural: 0.82, povolzi: 0.88, kavkaz: 1.25, asie: 1.2, dalny: 1.15 }[k] || 1;
  return 1;
}
const pevna = (zb: string) => {
  const p = S.pevna;
  return p && um('obcPevna') && p.zb === zb && p.do >= dayN() ? p.m : undefined;
};
const krajM = (id: string) => (S.cities[id] || (id ? misto(id) : undefined))?.kraj;
/** Co si obchodník nechá pro sebe. Jeden bod lepších cen je jedno procento z ceny, při nákupu i při prodeji. Rozhoduje, jak hráče znají tam. */
export const prirazka = (mesto = S.city) =>
  maJm('perla')
    ? 0
    : clamp(
        (0.2 - mod('trade') / 100 - povestM(mesto) / 900 - (krajM(mesto) === 'asie' && rodak('asie') ? 0.05 : 0)) * prirazkaV() -
          prirazkaM() -
          dojemCena(),
        0.02,
        0.28
      );
/**
 * Kolikrát víc zaplatí zakázka tomu, kdo umí obchodovat. Ceny na trhu mají dno, pod které to nejde, jinak by se vyplatilo zboží jen přetáčet.
 * Tady dno není: každý bod lepších cen pořád něco přidá, jen čím dál míň.
 */
export const zakV = () => {
  const t = Math.max(0, mod('trade'));
  return 1 + t / (100 + t);
};
const MENE = 0.42;
/** Kolik z ceny dostane za výbavu. Víc než tři čtvrtiny nikdo nedá, jinak by šlo totéž zase levněji koupit. */
const zaVybavu = () => Math.min(0.75, MENE + mod('trade') / 100);
/** Velikost obchodu v kusech základní věci: věci ze stejné skupiny se přepočítají podle hodnoty. */
const ekv = (d: Item, n: number) => (n * d.val) / ITEMS[ZB[d.zb!].i].val;
export function cenaKoupe(i: string, n: number, mesto = S.city): number {
  const d = ITEMS[i],
    x = (1 + prirazka(mesto)) * nakupV(d.zb);
  if (!d.zb) return d.val * n * nasobek(i, mesto) * x;
  const q = ekv(d, n);
  return (pevna(d.zb) ?? svaz().prumer(ix(mesto), ZBI[d.zb], q) / ITEMS[ZB[d.zb].i].val) * d.val * n * x;
}
/** Znak kvality z výzkumu: co umí tvoje továrna, prodáš dráž. */
export const znakKvality = (i: string) =>
  VYRABI.has(i) || RUKAMA[i]?.some(r => (!r.plan || S.plany.includes(r.id)) && (!r.dov || S.dov[r.dov[0]] >= r.dov[1])) ? 1 + silaN('n_znak') : 1;
/** Co jde udělat v dílně vlastníma rukama. Plán, který hráč nemá, se nepočítá. */
const RUKAMA: Record<string, Recept[]> = {};
for (const r of RECEPTY) (RUKAMA[r.out] ||= []).push(r);
/** Kolik oken musí ve městě svítit, aby platil Monopol. */
export const MONOPOL = 12;
const monopol = (mesto = S.city) => (um('obcJediny') && S.cities[mesto] && oken(S.cities[mesto]) >= MONOPOL ? 1.25 : 1);
/** Čím je tahle věc tady dražší: pro bublinu u výkupu. Říká to jen, co se opravdu počítá. */
export function priplatky(s: St): [string, string, 1][] {
  const o: [string, string, 1][] = [];
  if (s.i !== 'zlato' && monopol() > 1) o.push(['z toho Monopol', 'až +25 %', 1]);
  if (s.i !== 'zlato' && kupciDoma(S.city)) o.push(['z toho pozvaní kupci', `až +${Math.round(VYS.drazsi * 100)} %`, 1]);
  if (s.i !== 'zlato' && znakKvality(s.i) > 1) o.push(['z toho Znak kvality', `+${Math.round((znakKvality(s.i) - 1) * 100)} %`, 1]);
  return o;
}
const VYRABI = new Set(Object.values(STAVBY).flatMap(d => (d.recs || []).map(r => r.out)));
export function cenaProdeje(s: St, n = s.n, mesto = S.city): number {
  const d = it(s),
    // koho hráč pozval rádiem, ten u něj doma platí líp
    kupci = kupciDoma(mesto) ? 1 + VYS.drazsi : 1,
    // koupit a hned tady prodat se nikdy nevyplatí, ať má hráč jakékoli slevy
    pr = prirazka(mesto),
    mo = monopol(mesto),
    x = Math.min((1 - pr) * vykupV() * kupci * neurodaV(d.zb) * mo * znakKvality(s.i), (1 + pr) * nakupV(d.zb) * 0.98),
    v = val({ ...s, n });
  if (s.i === 'zlato') return v * 0.9;
  // z katakomb jde zboží mimo celnici
  const pod = darPodz('kata', mesto) ? 1.08 : 1;
  // ani s Monopolem nikdo nedá za výbavu tolik, kolik stojí nová
  if (!d.zb) return v * nasobek(s.i, mesto) * Math.min(0.9, zaVybavu() * mo) * vykupV() * kupci * pod * znakKvality(s.i);
  return (
    (pevna(d.zb) ?? svaz().prumer(ix(mesto), ZBI[d.zb], -ekv(d, n)) / ITEMS[ZB[d.zb].i].val) *
    v *
    Math.min(x * pod, (1 + pr) * nakupV(d.zb) * 0.98) *
    (i0(s) ? 1 : 0.8)
  );
}
/** Kolik vynese prodat to všechno za sebou, jako to udělá jedno tlačítko: každý kus srazí cenu těm dalším. */
export const zaVsechno = (L: (readonly [St, number])[]) =>
  svaz().nanecisto(() =>
    desetnik(
      L.reduce((a, [s, n]) => {
        const c = naCenu(cenaProdeje(s, n)),
          zb = it(s).zb;
        if (zb) svaz().vec(ix(S.city), s.i, n);
        return a + c;
      }, 0)
    )
  );
/** Základní věc skupiny se vykupuje za plnou cenu, ostatní o kousek hůř. */
const i0 = (s: St) => ZB[it(s).zb!].i === s.i;
/** V malých místech peníze neplatí, dokud se tam nerozsvítí. */
export const smena = (mesto = S.city) => {
  // ve vlaku se platí v tom městě, kde vlak stojí
  const m = mesto.replace('~vlak', '');
  return (MESTO[m]?.pop || 1) <= 1 && !jeSvetlo(m) && !um('obcPenize');
};
/** Co má hráč u místních na účtu. Utratí se to tady jako první, i když už berou rubly. */
export const uNich = () => mistni().ucet || 0;
/** Kde ten účet je: ve stojícím vlaku platí město za oknem, za jízdy žádné. */
const mistni = () => (S.vlak?.j ? undefined : S.cities[S.city.replace('~vlak', '')]) || cityS();
export const naUctu = () => desetnik((smena() ? 0 : S.rub) + uNich());
/** Peníze nahoře v okně: hotovost a k ní, co má hráč u místních. */
export const penizeTu = () =>
  smena() ? 'rubly neberou · máš u nich ' + hotove(uNich()) : hotove(S.rub) + ' ₽' + (uNich() ? ` · u nich ${hotove(uNich())} ₽` : '');
/** Záložky tržiště, kde se platí účtem u místních. Všude jinde jdou peníze z kapsy a do kapsy, i kde jinak rubly neberou. */
export const NA_UCET = ['zbozi', 'vykup'];
const zUctu = (n: number) => void (mistni().ucet = desetnik(Math.max(0, uNich() - n)));
/** Jde to tady zaplatit, a kolik z toho zůstane na dluh. Podle toho se kreslí tlačítko i platí. */
export function zaplatim(n: number): { jde: boolean; dluh: number } {
  n = naCenu(n);
  if (naUctu() >= n) return { jde: true, dluh: 0 };
  const jde = !smena() && um('obcSekera') && naUctu() >= n * 0.3 && !(S.dluhy || []).some(d => d.kdo === 'trh');
  return { jde, dluh: jde ? Math.ceil(desetnik((n - naUctu()) * 1.15)) : 0 };
}
/** Proč na to nemá: kde rubly neberou, pomůže jen něco jim tu prodat. */
export const maloPenez = () => (smena() ? 'Rubly tu neberou. Napřed jim něco prodej' : 'Málo rublů');
export function plat(n: number): boolean {
  const { jde, dluh } = zaplatim(n);
  if (!jde) return false;
  n = naCenu(n);
  const u = Math.min(uNich(), n);
  if (u) zUctu(u);
  if (smena()) return true;
  if (dluh) {
    S.rub = 0;
    (S.dluhy ||= []).push({ kdo: 'trh', kolik: dluh, do: dayN() + 7, mesto: S.city });
    return true;
  }
  S.rub = desetnik(S.rub - (n - u));
  return true;
}
/** Zaplatí předem za práci, která chvíli potrvá. Vrátí, jak to celé vzít zpátky: hotovost, účet u místních i dluh. */
export function platPredem(n: number): (() => void) | null {
  const c = mistni(),
    pred = [S.rub, uNich()],
    dluhu = S.dluhy?.length || 0;
  if (!plat(n)) return null;
  const dal = [pred[0] - S.rub, pred[1] - uNich()],
    dluh = (S.dluhy || [])[dluhu];
  let zpet = false;
  return () => {
    if (zpet) return;
    zpet = true;
    S.rub = desetnik(S.rub + dal[0]);
    if (dal[1]) c.ucet = desetnik((c.ucet || 0) + dal[1]);
    if (dluh) S.dluhy = S.dluhy!.filter(d => d !== dluh);
  };
}
/** Peníze od místních: kde rubly neberou, připíšou je hráči na účet. */
export function vyplat(n: number) {
  if (smena()) mistni().ucet = desetnik(uNich() + n);
  else S.rub = desetnik(S.rub + n);
}
export function pripis(n: number) {
  n = naCenu(n);
  vyplat(n);
  const c = mistni();
  c.kasa = desetnik((c.kasa || 0) + n);
}

// ——— kam se nakládá ———
export interface Auto {
  id: string;
  t: string;
  /** město, kde stojí */ kde: string;
  st: number;
  nak: St[];
  up: string[];
  jm?: string;
  trasa?: string;
  /** ještě nejede */ vrak?: 1;
  /** vrak, který si hráč prohlédl: ukazuje se na mapě */ vi?: 1;
  /** visí na laně za tímhle autem */ vlek?: string;
  /** nemá papíry: vykoupí ho jen na šrot */ bp?: 1;
  /** staví se doma od kostry: co ještě chce, než pojede */ dil?: [string, number][];
  /** benzín v nádrži: kolik zbylo z posledního kanystru (0 až 1) */ nad?: number;
  /** vagony za lokomotivou, kolik jich je už zařízených a vlak jako místo k bydlení */ vag?: string[];
  /** lokomotivy navíc, vpředu nebo vzadu */ lok?: LokN[];
  /** stálé zásoby: kolik kusů čeho má vozidlo vždycky vézt. Doma se podle toho samo doplní */ mit?: Record<string, number>;
  /** po příjezdu domů se samo vyloží do skladu; palivo, jídlo a stálé zásoby v něm zůstanou */ vyl?: 1;
  /** co patří stroji v čele samotnému: jméno a úpravy z doby, kdy nebyl hlavní. Vrátí se mu, až zase pojede druhý */ vl?: StrojSvuj;
  /** kam vlak mířil, než zabrzdil u zastávky, co mu tam zaplatí cestující a kolik kilometrů už má za sebou */ dal?: {
    kam: string;
    cest?: [number, number, number?];
    km?: number;
    /** Řízení při výjezdu, kolik lekcí toho dne už bylo a kolik cesta zatím přidala */ uc?: [number, number, number];
  };
  vyb?: number;
  ves?: City;
  /** zralá přepravka ze skleníku čeká, až se hráč vrátí na palubu: kolik v ní je, ať se vlak mezitím přestaví jakkoliv */ zral?: number;
  /** u kterého zátarasu vlak stojí a na které straně */ zs?: { z: string; s: number };
  /** soupravu v téhle podobě už hráč zvenku viděl */ ukaz?: string;
}
export const autaTu = (mesto = S.city): Auto[] => {
  // ve stojícím vlaku jsou po ruce i vozy vedle na nádraží; vlak sám je tu skladem a za jízdy venku nic není
  const vlak = jeVlak(mesto);
  if (vlak && S.vlak?.j) return [];
  return ((S.auta || []) as Auto[]).filter(a => a.kde === odVlaku(mesto) && !a.trasa && !a.vrak && !(vlak && a.nak === S.store));
};
/** Kolik beden přidají vagony. */
export const bednyVag = (a: Auto) => soucetV(a.vag, 'bedny');
export const kapacita = (a: Auto) => {
  const n = (AUT[a.t].bedny * korbaU(a.up) + bednyVag(a)) * korbaV(AUT[a.t].kudy);
  return lehkeLetadlo(a) ? Math.min(BEZ_MOSTU, n) : n;
};
/** Kolik beden uveze letadlo, dokud hráč neumí vzdušný most. */
const BEZ_MOSTU = 4;
/** Proč letadlo neuveze plný náklad; '' = uveze, nebo to letadlo není. */
export const lehkeLetadlo = (a?: { t: string }) => (a?.t === 'an2' && !um('rizLet') ? `Bez vzdušného mostu uveze jen ${BEZ_MOSTU} bedny` : '');
export const naplneno = (L: St[]) => L.reduce((a, s) => a + objem(s.i) * s.n, 0);
/** Co teče: jen tohle se dá vozit v cisterně. */
const TECE = new Set(['kanystr', 'ropa', 'surova', 'mazut', 'dehet', 'voda']);
export const tece = (i: string) => TECE.has(i);
/** Kolik beden tekutin je v cisternách a kolik se do nich ještě vejde. */
export function vCisterne(a: Auto): { je: number; volno: number; max: number } {
  const max = soucetV(a.vag, 'nadrz'),
    je = max ? Math.min(max, naplneno(a.nak.filter(s => TECE.has(s.i)))) : 0;
  return { je, volno: max - je, max };
}
/** Kolik beden zabírá náklad v ostatních vagonech: co je v cisternách, to místo nebere. */
export const zabira = (a: Auto) => naplneno(a.nak) - vCisterne(a).je;
/** Je naloženo víc, než se tam vejde? */
export const prelozeno = (a: Auto, kap = kapacita(a)) => zabira(a) > kap + 0.01;
/** Kolik beden téhle věci by se ještě vešlo. */
export const volnoNa = (a: Auto, i: string) => Math.max(0, kapacita(a) - zabira(a)) + (TECE.has(i) ? vCisterne(a).volno : 0);
/** Počet beden slovy: 9 beden, 1 bedna, 4,5 bedny; u velkých nákladů bez desetin. */
export const beden = (v: number) => {
  const n = v < 20 ? Math.round(v * 10) / 10 : Math.round(v);
  // drobnost v kapse není prázdno
  if (!n && v > 0) return 'skoro nic';
  return n % 1 ? String(n).replace('.', ',') + ' bedny' : mn(n, 'bedna', 'bedny', 'beden');
};
/** Naloženo z kolika, na desetiny: „0,4 / 0,6 bedny“. Zaokrouhlené na celé by poslední volný kousek vypadal jako plno. */
export const nalozeno = (a: Auto) => {
  const v = zabira(a);
  return `${String(v < 20 ? Math.round(v * 10) / 10 : Math.round(v)).replace('.', ',')} / ${beden(kapacita(a))}`;
};
export const autoJm = (a: Auto) => a.jm || AUT[a.t].cs;
export type Kam = 'batoh' | 'sklad' | 'mesto' | string;
/** Sklad města, u kterého vlak stojí, když je hráč uvnitř: `S.store` je tam náklad vlaku. Za jízdy a tam, kde hráč nebydlí, nic. */
export const skladMesta = (): St[] | null => {
  const m = S.vlak && !S.vlak.j && jeVlak(S.city) ? odVlaku(S.city) : '',
    c = m && S.cities[m];
  return c && maDomov(c) ? (c.sklad ||= []) : null;
};
/** Sklad je jen tam, kde hráč bydlí; ve starší hře mohl něco nechat i jinde. Ve vlaku je `sklad` jeho náklad a `mesto` sklad za oknem. */
export const kamy = (): Kam[] => [
  'batoh',
  ...(maDomov(cityS()) || S.store.length || S.vlak ? ['sklad'] : []),
  ...(skladMesta() ? ['mesto'] : []),
  ...autaTu().map(a => a.id)
];
export const nakladK = (k: Kam): St[] =>
  k === 'batoh' ? S.inv : k === 'sklad' ? S.store : k === 'mesto' ? skladMesta() || [] : ((S.auta || []) as Auto[]).find(a => a.id === k)!.nak;
/** Vlak, ve kterém hráč je a jehož náklad je tu skladem. */
export const vlakSklad = (): Auto | undefined => (S.vlak ? ((S.auta || []) as Auto[]).find(x => x.nak === S.store) : undefined);
/** Jak se to místo jmenuje. */
export const kamJm = (k: Kam): string => {
  if (k === 'batoh') return 'Batoh';
  if (k === 'mesto') return 'Sklad';
  const v = k === 'sklad' ? vlakSklad() : ((S.auta || []) as Auto[]).find(a => a.id === k);
  return v ? autoJm(v) : 'Sklad';
};
/** Co vlak za jízdy ještě drží stranou: palivo, které neshořelo, a kolejnice, které nejsou pod ním. Když zabrzdí dřív, vrátí se to do nákladu. */
export function drziStranou(j = S.vlak?.j): [string, number][] {
  if (!j) return [];
  const p = j.puv || j,
    L = [...(p.mat?.co || [])],
    // kolik z odebraného už shořelo: od toho pravého paliva k náhražkám, stejně jako se bralo
    dil = p.pal && j.pal ? (j.pal[1] / Math.max(1e-6, p.pal[1])) * mistoJizdy(j, S.t) : 0,
    vse = (p.vz?.co || []).reduce((a, [i, n]) => a + n * VYHREV(i), 0);
  let shorelo = vse * dil;
  for (const [i, n] of p.vz?.co || []) {
    const v = Math.min(n, shorelo / VYHREV(i));
    shorelo -= v * VYHREV(i);
    if (n - v > 0.01) L.push([i, Math.ceil(n - v - 0.01)]);
  }
  return L;
}
/** Kolik jednotek paliva je v kusu: náhražky vydají míň. */
const VYHREV = (i: string) => ({ drevo: 1 / 3, vodka: 1 / 5 })[i] || 1;
/** Kolik beden to, co je stranou, zabere věci `i`. Co teče, vejde se napřed do volných cisteren a mezi bednami nepřekáží. */
export function nespaleno(i = ''): number {
  const L = drziStranou();
  if (!L.length) return 0;
  const vse = L.reduce((x, [k, n]) => x + objem(k) * n, 0);
  return TECE.has(i) ? vse : vse - stranouVCisterne(L);
}
/** Kolik beden paliva, které je za jízdy stranou, leží v cisternách. */
export function stranouVCisterne(L = drziStranou()): number {
  const a = L.length && ((S.auta || []) as Auto[]).find(x => x.id === S.vlak!.a);
  return a
    ? Math.min(
        vCisterne(a).volno,
        L.reduce((x, [k, n]) => x + (TECE.has(k) ? objem(k) * n : 0), 0)
      )
    : 0;
}
export const PLNY_BATOH = 'Batoh je plný, víc neuneseš';
/** Kolik z celé dávky se vejde do batohu najednou: co zabere jedna věc, to už nezbyde na další. */
export function vejdeSe(L: [string, number][]): [string, number][] {
  let zb = maxKg() * 1.25 - kg();
  return L.map(([i, n]) => {
    const v = vahaKs(i),
      m = v ? Math.min(n, Math.max(0, Math.floor(zb / v + 1e-9))) : n;
    zb -= m * v;
    return [i, m];
  });
}
/** Kolik kusů se tam ještě vejde. Do batohu se dá přetížit o čtvrtinu. */
export function vejde(k: Kam, i: string, /** jde o určitý kus, třeba upravený */ s?: St): number {
  // ve vlaku je skladem jeho náklad, a ten má strop. Uhlí, které za jízdy ještě neshořelo, si svoje místo drží
  const v = S.vlak && ((S.auta || []) as Auto[]).find(x => x.nak === S.store && (k === 'sklad' || k === x.id));
  if (v) return Math.max(0, Math.floor((volnoNa(v, i) - nespaleno(i)) / objem(i) + 1e-6));
  if (k === 'sklad' || k === 'mesto') return 9999;
  if (k === 'batoh') {
    const v = s ? vahaS(s) : vahaKs(i);
    return v ? Math.max(0, Math.floor((maxKg() * 1.25 - kg()) / Math.max(0.01, v) + 1e-6)) : 9999;
  }
  const a = ((S.auta || []) as Auto[]).find(x => x.id === k)!;
  return Math.max(0, Math.floor(volnoNa(a, i) / objem(i) + 1e-6));
}
/** Kolik se tam vejde, aby hráč nezpomalil. Do batohu se dá přetížit, ale jen když o tom ví. */
export const vejdeLehce = (k: Kam, i: string) =>
  k === 'batoh' && vahaKs(i) ? Math.max(0, Math.floor((maxKg() - kg()) / Math.max(0.01, vahaKs(i)) + 1e-6)) : vejde(k, i);
/** Nejvíc kusů, na které hráč má, aniž by si půjčoval. Cena s každým kusem roste, proto se hledá půlením. */
export function naKolik(max: number, cena: (n: number) => number): number {
  const ma = (n: number) => {
    const z = zaplatim(cena(n));
    return z.jde && !z.dluh;
  };
  let a = 0,
    b = Math.max(0, max);
  while (a < b) {
    const p = Math.ceil((a + b) / 2);
    if (ma(p)) a = p;
    else b = p - 1;
  }
  return a;
}
export function koupit(G: Hra, i: string, n: number, kam: Kam): number {
  n = Math.min(n, vejde(kam, i), vykoupit(i));
  if (n < 1) return 0;
  // do útraty patří, co se opravdu zaplatilo
  const c = naCenu(cenaKoupe(i, n));
  if (!plat(c)) return 0;
  const d = ITEMS[i];
  if (d.zb) {
    odeber(i, n);
    uzavri(d.zb);
  }
  add(nakladK(kam), kusy(i, n));
  const dil = otoc(i, n) / n;
  obrat('koupeno', c * dil);
  if (dil) cvic('obc', clamp(6 + (c * dil) / 25, 6, 60), 'trh');
  zapisCeny();
  G.ui.hud();
  return n;
}
/** Za kolik se obchodovalo: počítá se na desetník přesně, ať se prodává po kuse, nebo najednou. */
export const obrat = (k: 'koupeno' | 'prodano', c: number) => void (S.stats[k] = Math.max(0, desetnik((S.stats[k] || 0) + c)));
/** Co se dnes u tohohle pultu přetočilo tam a zpátky: [kolik kusů má hráč navíc, nejvíc, nejmíň]. */
const toceni = (i: string) => {
  const c = cityS();
  // pamatuje si to město i po načtení, ale jen do půlnoci
  if (c.toc?.d !== dayN()) c.toc = { d: dayN(), m: {} };
  return (c.toc.m[i] ||= [0, 0, 0]);
};
/** Kolik z těch kusů je opravdový obchod. Koupit a hned vrátit tentýž kus nikoho nic nenaučí. */
function otoc(i: string, n: number): number {
  const t = toceni(i),
    z = t[0];
  t[0] += n;
  if (n > 0) {
    const nove = Math.max(0, t[0] - Math.max(z, t[1]));
    t[1] = Math.max(t[1], t[0]);
    return nove;
  }
  const nove = Math.max(0, Math.min(z, t[2]) - t[0]);
  t[2] = Math.min(t[2], t[0]);
  return nove;
}
/** Drží si tuhle věc vůz ve stálých zásobách? */
export const vozDrzi = (k: Kam, i: string) => !!(k === 'sklad' ? vlakSklad() : ((S.auta || []) as Auto[]).find(a => a.id === k))?.mit?.[i];
/** Kolik věci smí z téhle hromady na pult: ve skladu zůstane, co si hráč nechává, a ve voze jeho stálá zásoba. */
export const naProdej = (kam: Kam, i: string) => {
  const v = kam === 'sklad' ? vlakSklad() : ((S.auta || []) as Auto[]).find(a => a.id === kam),
    n = v?.mit?.[i];
  if (n) return Math.max(0, Math.floor(has(v.nak, i) - drzi(v.nak, i) - n));
  return kam === 'sklad' || kam === 'mesto'
    ? Math.max(0, Math.floor(nadZasobu(kam === 'mesto' ? odVlaku(S.city) : S.city, i)))
    : Math.floor(nakladK(kam).reduce((a, s) => a + (s.i === i ? s.n : 0), 0));
};
/** Kdy se cennost hodí i samotnému hráči, a ne jen na dárek nebo na prodej. */
const JEN_ZBOZI = /^(dárek|na černém trhu|platí na černém trhu|výkup všude|smění se|hudba do)/;
/** Na dopis někdo čeká a talóny jsou výplata: ty nepřebývají nikdy. */
const NEPREBYVA = new Set(['dopis', 'talony']);
const potrebna = (i: string) => (PRIMO[i] || []).some(t => !JEN_ZBOZI.test(t));
/**
 * Z cenností na prodej jen to, co je navíc: z každé užitečné věci zůstane hráči jeden kus v batohu (když tam žádný není, tak jinde),
 * doma ještě jeden od všeho, z čeho je tam veselo, a dopisy i talóny všechny.
 */
export function prebytky<X extends { s: St; k: Kam }>(L: (readonly [X, number])[]): (readonly [X, number])[] {
  const nech = new Map<string, number>(),
    doma = (k: Kam) => (k === 'sklad' && !S.vlak && jeDomov(cityS())) || k === 'mesto';
  // kus, který si hráč nechá, nemusí být zrovna na prodej: stačí, že ho má
  const ma = (k: Kam, i: string) => nakladK(k).reduce((a, s) => a + (s.i === i ? s.n : 0), 0);
  for (const [{ s, k }] of L) {
    const i = s.i;
    if (nech.has(k + '|' + i)) continue;
    const vBat = ma('batoh', i) > 0,
      prvni = kamy().find(q => ma(q, i) > 0);
    nech.set(k + '|' + i, NEPREBYVA.has(i) ? 1e9 : (potrebna(i) && (vBat ? k === 'batoh' : k === prvni)) || (ZABAVA.includes(i) && doma(k)) ? 1 : 0);
  }
  return L.map(([v, n]) => {
    const kl = v.k + '|' + v.s.i,
      // co tam zůstává tak jako tak (zamčené, darované, rezerva), to už se počítá
      zbyde = ma(v.k, v.s.i) - L.reduce((a, [q, m]) => a + (q.k === v.k && q.s.i === v.s.i ? m : 0), 0),
      chce = Math.max(0, Math.min(n, nech.get(kl)! - zbyde));
    nech.set(kl, nech.get(kl)! - chce);
    return [v, n - chce] as const;
  }).filter(q => q[1] > 0);
}
/** Do `p` zapíše, co prodej udělal s městem a s hráčem, aby se dal vzít zpátky beze zbytku. */
export function prodat(G: Hra, s: St, n: number, kam: Kam, p?: Prodano): number {
  const L = nakladK(kam);
  n = Math.min(n, s.n, svoje(s) ? s.n : naProdej(kam, s.i));
  if (n < 1 || !L.includes(s)) return 0;
  const c = naCenu(cenaProdeje(s, n)),
    d = it(s);
  vybij(s, kam, p);
  take(L, s, n);
  const v0 = S.dov.obc || 0,
    t0 = toceni(s.i)[2],
    dil = otoc(s.i, -n) / n,
    st = desetnik(c * dil);
  const pribylo = d.zb ? svaz().vec(ix(S.city), s.i, n) : 0;
  pripis(c);
  obrat('prodano', st);
  if (dil) cvic('obc', clamp(6 + (c * dil) / 25, 6, 60), 'trh');
  if (p) {
    p.toc = t0;
    p.zas = pribylo;
    p.st = st;
    p.kr = dil ? 1 : 0;
    p.uc = (S.dov.obc || 0) - v0;
  }
  zapisCeny();
  G.ui.hud();
  return c;
}
/** Kolikrát se u pultu v kterém druhu zboží koupilo za cenu, kterou dřívější prodej srazil. Takový prodej už platí. */
const nakup: Record<string, number> = {};
export const uzavri = (zb: string) => void (nakup[zb] = (nakup[zb] || 0) + 1);
/** Jak plno tam je: batoh v kilech, vůz v bednách. Co je v cisternách, to mezi bednami místo nebere. */
const zatez = (k: Kam, navic?: St) => {
  if (k === 'batoh') return kg() + (navic ? vahaS(navic) * navic.n : 0);
  const a = k === 'sklad' ? vlakSklad() : ((S.auta || []) as Auto[]).find(x => x.id === k);
  return a ? zabira(navic ? { ...a, nak: [...a.nak, navic] } : a) : 0;
};
/** Co hráč zrovna prodal a může si to za stejné peníze vzít zpátky, dokud neodejde od pultu. */
export type Prodano = {
  /** co odešlo jedním stiskem, má stejné číslo a vrací se naráz */ dav?: number;
  s: St;
  c: number;
  kam: Kam;
  cerne?: boolean;
  /** kolik se v tom druhu předtím koupilo a jak plno bylo tam, odkud věc je */ nak?: number;
  bylo?: number;
  /** o kolik kusů toho má město opravdu víc */ zas?: number;
  /** kolik se započítalo do prodaného, kolikrát a co to hráče naučilo */ st?: number;
  kr?: number;
  uc?: number;
  /** kam až se u toho pultu prodávalo předtím */ toc?: number;
  /** kolik nábojů si z ní hráč před prodejem nechal */ nab?: number;
};
/** Nabitou zbraň nikdo za cenu prázdné nedává: náboje ze zásobníku zůstanou tam, kde ležela. Vrátí kus, který jde na pult. */
export function vybij(s: St, kam: Kam, p?: Prodano): void {
  const d = it(s);
  if (!(s.z! > 0) || !d.ammo) return;
  add(nakladK(kam), { i: d.ammo, n: s.z! });
  if (p) {
    p.nab = s.z!;
    p.s = { ...p.s, z: 0 };
  }
  s.z = 0;
}
/** Kusy prodané jedním držením tlačítka jsou jeden prodej. */
export function slejProdej(a: Prodano, b: Prodano) {
  a.s = { ...a.s, n: a.s.n + b.s.n };
  a.c = desetnik(a.c + b.c);
  a.zas = (a.zas || 0) + (b.zas || 0);
  a.st = (a.st || 0) + (b.st || 0);
  a.kr = (a.kr || 0) + (b.kr || 0);
  a.uc = (a.uc || 0) + (b.uc || 0);
}
/** Drží hráč prodej, který si ještě může rozmyslet? Dokud ano, nic se za něj nepřizná napořád. */
export const visi = { jde: (): boolean => false };
/** Zapamatuje si před prodejem, co musí platit, aby šel vzít zpátky. */
export const predProdejem = (p: Prodano) => {
  p.nak = nakup[it(p.s).zb || ''] || 0;
  p.bylo = zatez(p.kam);
};
/** Dá se ještě vzít zpátky? Když si hráč mezitím koupil zboží stejného druhu za sraženou cenu, prodej platí. */
export const jdeVratit = (p: Prodano) => !it(p.s).zb || (p.nak ?? 0) === (nakup[it(p.s).zb!] || 0);
/** Proč prodej nejde vzít zpátky; '' = jde. */
export function vratNejde(p: Prodano): '' | 'plati' | 'penize' | 'misto' {
  if (!jdeVratit(p)) return 'plati';
  if (p.cerne ? S.rub < p.c : naUctu() < p.c) return 'penize';
  // vejde se to, nebo tam není víc než před prodejem
  return vejde(p.kam, p.s.i, p.s) >= p.s.n || (p.bylo != null && zatez(p.kam, p.s) <= p.bylo + 1e-6) ? '' : 'misto';
}
export function vratProdej(G: Hra, p: Prodano): boolean {
  if (vratNejde(p)) return false;
  if (p.cerne) S.rub = desetnik(S.rub - p.c);
  else {
    const r = smena() ? 0 : Math.min(S.rub, p.c);
    S.rub = desetnik(S.rub - r);
    if (r < p.c) zUctu(p.c - r);
    cityS().kasa = desetnik(Math.max(0, (cityS().kasa || 0) - p.c));
    obrat('prodano', -(p.st ?? p.c));
    const t = toceni(p.s.i);
    t[0] += p.s.n;
    if (p.toc != null) t[2] = p.toc;
    const zb = it(p.s).zb,
      cv = S.cv.trh;
    if (zb && p.zas) svaz().vec(ix(S.city), p.s.i, -p.zas);
    // za co už padla nová schopnost, to se zpátky nebere, ať se vrací jeden prodej, nebo několik po sobě
    if (p.uc) S.dov.obc = Math.max(0, ...PRAHY.filter(h => h <= S.dov.obc), Math.round((S.dov.obc - p.uc) * 1000) / 1000);
    if (cv && p.kr) cv[1] = Math.max(0, cv[1] - p.kr);
    zapisCeny();
  }
  const zpet = add(nakladK(p.kam), p.s);
  // zbraň se vrací nabitá, pokud náboje z ní hráč mezitím nikam nedal
  if (p.nab) {
    const L = nakladK(p.kam),
      n = Math.min(p.nab, volne(L, it(p.s).ammo!));
    if (n > 0) spend([L], it(p.s).ammo!, n);
    zpet.z = n;
  }
  G.ui.hud();
  return true;
}
/** Město tuhle věc samo shání zakázkou. Platí to, ať už hráč Zakázky otevřel, nebo ne. */
export const samiShani = (i: string, mesto = S.city) =>
  [
    // nabídky platí pro celé město, i když visí v jiné jeho čtvrti
    ...(MESTO[mesto] && mesto === S.city ? nabidky() : []),
    ...Object.values(S.cities)
      .filter(x => obecM(x.id) === obecM(mesto) && !(MESTO[mesto] && x.id === S.city && mesto === S.city))
      .flatMap(x => (x.zak || []).filter(z => z.do >= dayN())),
    ...mojeZak()
  ].some(z => (z.typ === 'dovoz' || z.typ === 'staly') && z.i === i && z.kam === obecM(mesto));
/** Kolik kusů město pustí: pod třetinu zásoby nejde. */
export const naSklade = (i: string, mesto = S.city): number => {
  const d = ITEMS[i];
  if (!d.zb) return 99;
  // co město shání zakázkou, to samo neprodá
  if (samiShani(i, mesto)) return 0;
  return Math.floor(Math.max(0, zeZasoby(i, mesto) * 0.7) + svaz().leziTu(ix(mesto), i) + 1e-6);
};
/** Kolik kusů má město navíc nad to, co si nechává. Věc, která není základní ani se z ní nestáčí, je na trhu jen ta, kterou tam hráč prodal. */
const zeZasoby = (i: string, mesto: string) => {
  const zb = ZB[ITEMS[i].zb!],
    q = ix(mesto) * M + ZBI[zb.id],
    x = svaz();
  return zb.i === i || STACI[i] === zb.i ? ((x.s[q] - x.u[q] * 1.2) * ITEMS[zb.i].val) / ITEMS[i].val : 0;
};
/** Kusy z trhu odejdou: nejdřív ty, co sem hráč sám prodal, zbytek ze zásoby města. */
const odeber = (i: string, n: number, mesto = S.city) => {
  const x = svaz(),
    zb = ZB[ITEMS[i].zb!],
    m = zb.i === i ? 0 : Math.min(n, x.leziTu(ix(mesto), i));
  if (m) x.vec(ix(mesto), i, -m);
  if (n > m) x.zmena(ix(mesto), ZBI[zb.id], -ekv(ITEMS[i], n - m));
};
/** Kolik by se dalo vykoupit, kdyby se kupovalo pořád dokola: město pokaždé pustí jen část z toho, co má navíc. */
export const vykoupit = (i: string, mesto = S.city): number => {
  const d = ITEMS[i];
  let n = naSklade(i, mesto);
  if (!d.zb || !n) return n;
  const navic = Math.max(0, zeZasoby(i, mesto)) + svaz().leziTu(ix(mesto), i);
  for (let k = n; k > 0; n += k) k = Math.max(0, Math.floor((navic - n) * 0.7));
  return n;
};
/** Drží se u téhle věci cena, kterou si hráč sjednal? */
export const pevnaCena = (i: string) => !!ITEMS[i].zb && pevna(ITEMS[i].zb!) != null;
/** Přesune nejvýš n kusů mezi batohem, skladem a auty. Batoh se dá přetížit, auto ne. `rucne` = nakládá hráč sám. Vrátí, kolik jich prošlo. */
export function presunVec(z: Kam, kam: Kam, s: St, n: number, rucne = false): number {
  const L = nakladK(z);
  // dvě jména pro týž seznam: ve vlaku je jeho náklad zároveň skladem
  if (z === kam || L === nakladK(kam) || !L.includes(s)) return 0;
  n = Math.min(n, s.n, kam === 'batoh' ? s.n : vejde(kam, s.i));
  return n >= 1 && preloz(L, nakladK(kam), s, n, rucne) ? n : 0;
}

// ——— co se ví o cenách jinde ———
const KZ = 90 / Math.log(5 / 0.3),
  kod = (m: number) => String.fromCharCode(35 + clamp(Math.round(Math.log(clamp(m, 0.3, 5) / 0.3) * KZ), 0, 90)),
  odkod = (c: number) => 0.3 * Math.exp((c - 35) / KZ);
const radek = (mesto: string) => {
  const x = svaz(),
    b = (ix(kMestu(mesto)) ?? 0) * M;
  let o = '';
  for (let k = 0; k < M; k++) o += kod(x.m[b + k]);
  return o;
};
/** Zapíše si dnešní ceny města; tady a tam, kde to někdo řekl. */
export function zapisCeny(mesto = obecM(S.city)) {
  (S.cenik ||= {})[mesto] = [dayN(), radek(mesto)];
}
/** Obchod na dálku pohnul cenou: hráč ji zná hned, ostatní ceny města zůstávají, jak staré byly. */
const prepisCenu = (mesto: string, zb: string) => {
  const z = S.cenik?.[obecM(mesto)],
    k = ZBI[zb];
  if (z) z[1] = z[1].slice(0, k) + kod(svaz().nas(mesto, zb)) + z[1].slice(k + 1);
};
/** Poslední známá cena kusu a jak je stará. */
export const znama = (mesto: string, zb: string): { c: number; stari: number } | null => {
  const z = S.cenik?.[mesto];
  if (obecM(mesto) === obecM(S.city)) return { c: ITEMS[ZB[zb].i].val * svaz().nas(mesto, zb), stari: 0 };
  return z ? { c: ITEMS[ZB[zb].i].val * odkod(z[1].charCodeAt(ZBI[zb])), stari: dayN() - z[0] } : null;
};
/** Kolikrát se cena, kterou hráč zná, liší od té, jaká tam je. Zapisuje se po stupních: co je pořád ve stejném, to je dnešní cena přesně. */
const jinaNez = (mesto: string, zb: string, c: number) => {
  const x = c / ITEMS[ZB[zb].i].val,
    ted = svaz().nas(mesto, zb);
  return kod(x) === kod(ted) ? 1 : x / Math.max(1e-6, ted);
};
export interface KamS {
  mesto: string;
  c: number;
  stari: number;
  prodat: boolean;
  n: number;
  tu: number;
  tam: number;
}
/**
 * Kde se to podle toho, co hráč ví, nejvíc vyplatí prodat, nebo odkud vozit. Porovnává stejnou dávku tady i tam: malé město
 * dá za kus víc, ale za plné auto míň. `prodej`, `nakup` = kolik kusů základní věci. `tu`, `tam` = kolik stojí celá dávka.
 */
export function kamS(zb: string, prodej = 1, nakup = prodej): KamS | null {
  // se smluvenou cenou se platí všude stejně, tak není kam vozit
  if (pevna(zb) != null) return null;
  const i = ZB[zb].i,
    a = ix(S.city),
    tu = znama(S.city, zb)!.c,
    np = Math.max(1, prodej),
    nk = Math.max(1, nakup),
    za = (m: string) => cenaProdeje(kusy(i, np), np, m),
    od = (m: string) => cenaKoupe(i, nk, m),
    tuZa = za(S.city),
    tuOd = od(S.city);
  let hi: (KamS & { g: number }) | null = null,
    lo: (KamS & { g: number }) | null = null;
  for (const m in S.cenik || {}) {
    if (m === obecM(S.city)) continue;
    const z = znama(m, zb)!,
      // platí cena, kterou hráč zná, i když je to stará zpráva; z města je jen to, jak ji dávka pohne
      stara = jinaNez(m, zb, z.c),
      w = 1 / (1 + kmI(a, ix(m)) / 1500) / (1 + z.stari / 40),
      dam = za(m) * stara,
      dam2 = od(m) * stara,
      g = ((dam - tuZa) / np) * w,
      g2 = ((tuOd - dam2) / nk) * w;
    if (z.c > tu && dam >= tuZa * 1.12 && (!hi || g > hi.g)) hi = { mesto: m, ...z, prodat: true, n: np, tu: tuZa, tam: dam, g };
    // kdo to sám shání, od toho se nekoupí, ať je tam sebelevnější
    if (z.c < tu && dam2 * 1.12 <= tuOd && (!lo || g2 > lo.g) && !samiShani(i, m))
      lo = { mesto: m, ...z, prodat: false, n: nk, tu: tuOd, tam: dam2, g: g2 };
  }
  if (!hi || !lo) return hi || lo;
  return hi.tam / hi.tu >= lo.tu / Math.max(1e-6, lo.tam) ? hi : lo;
}
/**
 * Jedna bedna mezi tímhle městem a jiným, jak ji trh opravdu zaplatí: nákup i s přirážkou, výkup i s tím, jak větší dávka srazí cenu.
 * `sem` = koupit tam a prodat tady. Cizí cena platí tak, jak ji hráč zná.
 */
export function bedna(
  zb: string,
  mesto: string,
  sem: boolean
): { n: number; koupe: number; prodej: number; /** co by za totéž dali tady */ tady: number } | null {
  const i = ZB[zb].i,
    z = znama(mesto, zb),
    zde = obecM(S.city);
  if (!z || pevna(zb) != null) return null;
  const n = Math.min(ZB[zb].ks, naSklade(i, sem ? mesto : zde)),
    stara = jinaNez(mesto, zb, z.c);
  if (n < 1) return { n: 0, koupe: 0, prodej: 0, tady: 0 };
  const koupe = cenaKoupe(i, n, sem ? mesto : zde) * (sem ? stara : 1),
    prodej = cenaProdeje(kusy(i, n), n, sem ? zde : mesto) * (sem ? 1 : stara);
  return { n, koupe: naCenu(koupe), prodej: naCenu(prodej), tady: sem ? 0 : naCenu(cenaProdeje(kusy(i, n), n, zde)) };
}
/** Ceny za posledních 30 dní tady: z paměti, u známých měst i ze zápisu. */
export function krivka(mesto: string, zb: string): number[] {
  const x = svaz(),
    b = ITEMS[ZB[zb].i].val,
    q = ix(mesto) * M + ZBI[zb],
    k = S.krivky?.[mesto],
    o = x.dny.map(d => (d[q] / 50) * b);
  if (k && k[1].length / M > o.length) {
    const z: number[] = [];
    for (let i = ZBI[zb]; i < k[1].length; i += M) z.push(odkod(k[1].charCodeAt(i)) * b);
    return z.slice(-30);
  }
  return o;
}
function zapisKrivky() {
  const K = (S.krivky ||= {}),
    d = dayN();
  for (const m of new Set(Object.keys(S.cities).map(obecM))) {
    const z = K[m];
    if (z && z[0] === d) continue;
    if (!z && m !== obecM(S.city)) continue;
    const s = ((z && d - z[0] < 4 ? z[1] : '') + radek(m)).slice(-30 * M);
    K[m] = [d, s];
  }
  const L = Object.keys(K);
  if (L.length > 12)
    for (const m of L.sort((a, b) => (S.cities[a]?.left || 9e9) - (S.cities[b]?.left || 9e9)).slice(0, L.length - 12))
      if (m !== obecM(S.city)) delete K[m];
}
/** Rádio a řidiči: pár cizích ceníků za den. Rádio chytá velká města po celé zemi, od lidí se dá slyšet jen o okolí. */
export function slysel(n: number, kolem = S.city, odLidi = false): string[] {
  const o = oKomSeMluvi(n, kolem, odLidi);
  o.forEach(m => zapisCeny(m));
  return o;
}
/** O kterých městech je co slyšet. Ceny se hráč dozví, až když je někdo opravdu řekne. */
export function oKomSeMluvi(n: number, kolem = S.city, odLidi = false): string[] {
  const a = ix(kolem),
    W: Record<string, number> = {};
  for (let b = 0; b < N; b++)
    if (b !== a) W[CITIES[b].id] = odLidi ? (0.3 + CITIES[b].pop) / (60 + kmI(a, b)) ** 3 : (CITIES[b].pop * CITIES[b].pop) / (120 + kmI(a, b));
  const o: string[] = [];
  for (let i = 0; i < n; i++) {
    const m = R.w(W);
    delete W[m];
    o.push(m);
  }
  return o;
}
/** Dnešní otřesy, které hráč zná: v dosahu rádia, nebo ze zapsaných měst. */
export const zpravy = (): { t: string; ic: string; mesto: string; zb: string; o: string }[] =>
  svaz()
    .otresy.filter(z => (S.zpr || []).includes(z[1] + '.' + z[0]))
    .map(z => ({ t: zprava(z), ic: OTRESY[z[0]].ic, mesto: CITIES[z[1]].id, zb: ZBOZI[z[2]].id, o: OTRESY[z[0]].id }));
/** Zpráva z rádia: otřes v daném kraji, o kterém hráč ještě neví. */
export function zpravaKraje(kraj: string): string {
  const z = svaz().otresy.find(q => CITIES[q[1]].kraj === kraj && !(S.zpr || []).includes(q[1] + '.' + q[0]));
  if (!z) return '';
  (S.zpr ||= []).push(z[1] + '.' + z[0]);
  zapisCeny(CITIES[z[1]].id);
  return zprava(z);
}
function novaZprava(vic: number) {
  const x = svaz(),
    zive = new Set(x.otresy.map(z => z[1] + '.' + z[0])),
    a = ix(S.city);
  S.zpr = (S.zpr || []).filter(k => zive.has(k));
  const L = x.otresy.filter(z => !S.zpr!.includes(z[1] + '.' + z[0])).sort((p, q) => kmI(a, p[1]) * (0.6 + R()) - kmI(a, q[1]) * (0.6 + R()));
  for (const z of L.slice(0, vic)) {
    S.zpr!.push(z[1] + '.' + z[0]);
    zapisCeny(CITIES[z[1]].id);
  }
}
/** Věta o cenách do rozhovoru; hráč si ji hned zapíše. */
export function zpravaTrhu(): string {
  const x = svaz(),
    L = x.otresy.filter(z => !(S.zpr || []).includes(z[1] + '.' + z[0]));
  if (L.length && R.ch(0.55)) {
    const z = L.sort((p, q) => kmI(ix(S.city), p[1]) - kmI(ix(S.city), q[1]))[R.int(0, Math.min(4, L.length - 1))];
    (S.zpr ||= []).push(z[1] + '.' + z[0]);
    zapisCeny(CITIES[z[1]].id);
    return zprava(z) + '.';
  }
  const m = slysel(1, S.city, true)[0],
    r = ZBOZI.map(z => ({ z, p: x.nas(m, z.id) / x.nas(S.city, z.id) })).sort((a, b) => b.p - a.p),
    hi = r[0],
    lo = r[r.length - 1];
  return hi.p > 1 / lo.p
    ? `${MESTO[m].cs}: za ${koho(hi.z)} tam dají ${hi.p > 2 ? 'dvakrát' : 'o hodně'} víc.`
    : `${MESTO[m].cs}: ${koho(lo.z)} tam mají skoro zadarmo.`;
}
export function zasobaMesta(zb: string, krat: number, mesto = S.city) {
  const x = svaz(),
    q = ix(mesto) * M + ZBI[zb];
  if (ZBI[zb] !== undefined) x.zmena(ix(mesto), ZBI[zb], x.s[q] * (krat - 1));
}

// ——— zakázky ———
export interface Zak {
  id: string;
  typ: 'dovoz' | 'odvoz' | 'staly' | 'tajny';
  /** věc a kusů */ i: string;
  n: number;
  /** kde vzniklo, kam patří */ z: string;
  kam: string;
  do: number;
  cena: number;
  pok: number;
  kdo: string;
  fr?: string;
  /** stálý odběr: kolikrát už a kolikrát celkem */ x?: number;
  kolik?: number;
  /** stálý odběr: den poslední dodávky */ posl?: number;
  /** převoz: kde náklad leží a kolik ho tam je; vůz svým číslem, 'batoh', nebo sklad jako '@' a město */ u?: [string, number][];
  den: number;
}
/** Další dodávka stálého odběru je až za pár dní. */
export const cekaZak = (z: Zak) => (z.posl ? Math.max(0, z.posl + 5 - dayN()) : 0);
/** Co hráč zrovna uveze, v bednách: podle toho chodí nabídky. */
export const uvezu = () => Math.max(2.2, ...autaTu().map(kapacita));
const KDO = [
  'Semjon',
  'Nina',
  'Rustam',
  'Galina',
  'Boris',
  'Zoja',
  'Ojars',
  'Aida',
  'Matvej',
  'Tamara',
  'Gurgen',
  'Lída',
  'Timur',
  'Vera',
  'Oleg',
  'Sofie'
];
const zaokr = (v: number) => (v < 100 ? Math.round(v / 5) * 5 : v < 1000 ? Math.round(v / 10) * 10 : Math.round(v / 50) * 50);
export function nabidky(): Zak[] {
  const c = cityS(),
    d = dayN();
  if (c.zakD === d && c.zak) return c.zak;
  const x = svaz(),
    r = rng(hash(S.city + d + S.seed)),
    a = ix(S.city),
    kap = uvezu(),
    dosah = kap < 3 ? 420 : kap < 60 ? 1500 : 4000,
    L = (c.zak || []).filter(z => z.do - d > 2 && r.ch(0.6)).slice(0, 2),
    pop = MESTO[S.city].pop,
    kolik = 3 + (pop > 2 ? 1 : 0) + (pop > 3 ? 1 : 0) + (povestM() > 25 ? 1 : 0),
    dist = silnice(),
    // daleko je to po cestě, ne vzdušnou čarou: přes moře a kolem Kaspiku je to o hodně dál
    C = new Map<number, { km: number; dni: number }>(),
    cesta = (b: number) => C.get(b) || (C.set(b, kmBezne(CITIES[a].id, CITIES[b].id, kap < 3 ? 100 : 420)), C.get(b)!),
    okoli = [...Array(N).keys()].filter(b => b !== a && dist[a * N + b] < dosah && cesta(b).km < dosah);
  // kdo je od všeho daleko, toho posílají k nejbližším sousedům, ne na druhý konec Svazu
  if (!okoli.length)
    okoli.push(
      ...[...Array(N).keys()]
        .filter(b => b !== a)
        .sort((p, q) => dist[a * N + p] - dist[a * N + q])
        .slice(0, 16)
        .sort((p, q) => cesta(p).km - cesta(q).km)
        .slice(0, 6)
    );
  let pokus = 0;
  while (L.length < kolik && pokus++ < 20) {
    const typ = r.w<Zak['typ']>({ dovoz: 40, odvoz: 40, staly: pop > 2 && kap > 6 ? 14 : 0, tajny: S.lvl > 3 ? 12 : 4 }),
      id = 'z' + hash(S.city + d + pokus + typ).toString(36),
      kdo = r.pick(KDO);
    if (typ === 'dovoz' || typ === 'staly') {
      const K = ZBOZI.map((z, k) => ({ z, m: x.m[a * M + k] }))
          .filter(q => q.m > 1.05 && !L.some(l => l.i === q.z.i))
          .sort((p, q) => q.m - p.m),
        q = K[Math.floor(r() * Math.min(4, K.length))];
      if (!q) continue;
      const b = Math.max(1, Math.round(kap * r.f(0.3, 0.9) * (typ === 'staly' ? 0.5 : 1))),
        n = Math.max(3, Math.round((b * q.z.ks) / 5) * 5),
        // nejbližší místo, kde se to dá rozumně koupit
        zdroj = okoli.filter(o => x.m[o * M + ZBI[q.z.id]] < q.m * 0.8).sort((p, s) => cesta(p).km - cesta(s).km)[0] ?? okoli[0],
        { km, dni } = cesta(zdroj),
        cena = zaokr(n * ITEMS[q.z.i].val * Math.max(1.15, q.m) * 1.22 + 25 + km * 0.05 * b ** 0.8);
      L.push({
        id,
        typ,
        i: q.z.i,
        n,
        z: obecM(S.city),
        kam: obecM(S.city),
        do: d + Math.ceil(dni * 2.4) + 4,
        cena,
        pok: zaokr(cena * 0.3),
        kdo,
        den: d,
        ...(typ === 'staly' ? { x: 0, kolik: 4, do: d + 7 } : {})
      });
    } else {
      const K = ZBOZI.map((z, k) => ({ z, k, m: x.m[a * M + k] })).sort((p, q) => p.m - q.m),
        q = K[Math.floor(r() * 5)],
        kam = okoli.map(o => ({ o, v: (x.m[o * M + q.k] / q.m) * (0.5 + r()) * Math.sqrt(CITIES[o].pop) })).sort((p, s) => s.v - p.v)[0]?.o;
      if (kam === undefined) continue;
      const taj = typ === 'tajny',
        i = taj ? r.pick(['morfium', 'naboje762', 'propustka', 'granat', 'dolary', 'ikona', 'cip']) : q.z.i,
        b = Math.max(1, kap * r.f(0.3, 0.95)),
        n = taj ? Math.max(1, Math.round(Math.min(b, 6) / Math.max(0.05, objem(i)) / 5)) : Math.max(3, Math.round((b * q.z.ks) / 5) * 5),
        { km, dni } = cesta(kam),
        hodn = n * ITEMS[i].val,
        cena = zaokr((22 + 0.1 * km * (taj ? Math.min(b, 6) : b) ** 0.78) * (taj ? 2.3 : 1) + (taj ? hodn * 0.25 : hodn * 0.06));
      L.push({
        id,
        typ,
        i,
        n,
        z: obecM(S.city),
        kam: CITIES[kam].id,
        do: d + Math.ceil(dni * 1.6) + 2,
        cena,
        // kdo náklad cestou prodá, nesmí na tom vydělat
        pok: zaokr(hodn * Math.max(1.2, ITEMS[i].zb ? x.m[kam * M + ZBI[ITEMS[i].zb!]] * 1.3 : 1.2) + 20),
        kdo,
        den: d
      });
    }
  }
  c.zak = L;
  c.zakD = d;
  return L;
}
/** Kolik nabídnutá zakázka vynese tomuhle hráči. Co se ukáže, to se při převzetí domluví a už se to nezmění. */
export const cenaNab = (z: Zak) => zaokr(z.cena * zakV());
export const mojeZak = () => (S.zak ||= []) as Zak[];
/** Kolik kusů z hromady smí na pult jedním klikem. Totéž číslo platí pro cenovku i pro klik; `vse` = „co se vejde“, a to svěřený náklad vynechá. */
export const kProdeji = (kam: Kam, i: string, vse = false) =>
  Math.max(
    0,
    Math.min(
      Math.floor(nakladK(kam).reduce((a, s) => a + (s.i === i && !jeZam(s) && !svoje(s) ? s.n : 0), 0)),
      naProdej(kam, i),
      vse && sverene(i) ? Math.min(bezSverenych(i), Math.floor(svych(nakladK(kam), i))) : 1e9
    )
  );
/** Kolik kusů na tom místě je hráčových: bez nákladu, který veze někomu jinému. */
export const svychK = (kam: Kam, i: string) => Math.max(0, Math.floor(has(nakladK(kam), i) - drzi(nakladK(kam), i)));
/** Prodá `n` kusů, i když leží na víc hromadách. Vrátí, kolik jich opravdu odešlo. */
export function prodatK(G: Hra, kam: Kam, i: string, n: number): number {
  let zb = n;
  for (const s of nakladK(kam).filter(s => s.i === i && !jeZam(s) && !svoje(s))) {
    const m = Math.min(zb, s.n);
    if (m < 1) continue;
    prodat(G, s, m, kam);
    zb -= m;
  }
  return n - zb;
}
/** Kolik svěřených kusů je tady po ruce. Co leží doma nebo ve voze jinde, to tu nikomu nechybí. */
export const tuSverene = (i: string): number => {
  if (!sverene(i)) return 0;
  const tu = new Set(kamy().map(nakladK));
  return rozdeleno(i).reduce((a, q) => a + (tu.has(q.L) ? q.n : 0), 0);
};
/** Kolik ze svěřeného nákladu by odešlo, kdyby hráč dal pryč `n` kusů. */
export const zeZasilky = (i: string, n: number) => clamp(tuSverene(i) - (poRuce(i) - n), 0, Math.min(tuSverene(i), n));
/** Kolik kusů jde prodat naráz jedním tlačítkem: svěřený náklad mezi ně nepatří, ať leží kdekoli. */
export const bezSverenych = (i: string) => Math.max(0, poRuce(i) - tuSverene(i));
export { sverene };
const veze = (z: Zak) => z.typ === 'odvoz' || z.typ === 'tajny';
/** Proč se věc teď nevejde, kam míří nákup. */
export const procNevejde = (i: string, n: number, kam: Kam): string =>
  vejde(kam, i) >= n
    ? ''
    : kam === 'batoh'
      ? `Do batohu se toho vejde jen ${vejde(kam, i)}. Vezmi to autem.`
      : `Vejde se toho ${veVete(kam === 'sklad' ? vlakSklad()?.t : ((S.auta || []) as Auto[]).find(a => a.id === kam)?.t, 'do')} jen ${vejde(kam, i)}.`;
/** Proč zakázku teď vzít nejde. */
export const procZak = (z: Zak, kam: Kam): string =>
  mojeZak().length >= 6 ? 'Šest zakázek naráz stačí.' : veze(z) ? procNevejde(z.i, z.n, kam) : '';
/** Vezme zakázku; u převozu dostane náklad hned do ruky. */
export function vezmiZak(G: Hra, z: Zak, kam: Kam): string {
  const ne = procZak(z, kam);
  if (ne) return ne;
  if (veze(z)) {
    add(nakladK(kam), kusy(z.i, z.n));
    // ve vlaku je jeho náklad zároveň skladem, a ten jede s ním
    z.u = [[kam === 'mesto' ? '@' + odVlaku(S.city) : kam === 'sklad' ? vlakSklad()?.id || '@' + S.city : kam, z.n]];
  }
  cityS().zak = nabidky().filter(q => q.id !== z.id);
  z.cena = cenaNab(z);
  mojeZak().push(z);
  // kam se to má dovézt, to ti řeknou: na mapě to najdeš
  const nove = objev(z.kam);
  zapis('papir', 'Zakázka: ' + zakJm(z));
  if (nove) G.ui.toast?.(`Na mapě přibylo: ${nove.cs}`, 'map');
  G.ui.hud();
  return '';
}
/** Kde náklad zakázky leží: místo a kolik ho tam je. */
export const kdeZak = (z: Zak): { jm: string; L: St[]; n: number; /** ve voze nebo v batohu, ne ve skladu */ nalozeno: boolean }[] =>
  rozdeleno(z.i)
    .filter(q => q.z === z)
    .map(({ L, n }) => {
      const a = ((S.auta || []) as Auto[]).find(a => a.nak === L),
        m = L === S.store ? S.city : Object.keys(S.cities).find(m => S.cities[m].sklad === L);
      return {
        jm:
          L === S.inv
            ? 'v batohu'
            : a
              ? autoJm(a) + (a.kde === odVlaku(S.city) ? '' : ', ' + misto(a.kde)!.cs)
              : 've skladu' + (m ? ', ' + misto(m)!.cs : ''),
        L,
        n,
        nalozeno: L === S.inv || !!a
      };
    });
/** Kolik z nákladu zakázky pojede s hráčem, když vyrazí s tímhle vozem. `dalsi` = co jede s ním, třeba sáně v zavazadlovém voze. */
export const pojede = (z: Zak, a?: Auto | null, dalsi: Auto[] = []) =>
  kdeZak(z).reduce((n, q) => n + (q.L === S.inv || q.L === a?.nak || dalsi.some(b => b.nak === q.L) ? q.n : 0), 0);
export const zakJm = (z: Zak) => `${z.n}× ${ITEMS[z.i].cs.toLowerCase()} → ${MESTO[z.kam].cs}`;
/** Kolik kusů je po ruce tady: batoh, sklad, auta. */
export const poRuce = (i: string) => kamy().reduce((a, k) => a + volne(nakladK(k), i), 0);
/** Kolik je z hromady hráčových kusů: bez těch, které patří zákazníkovi. */
export const vlastni = (l: St[], i: string) => Math.max(0, volne(l, i) - drzi(l, i));
/** Kolik věci jde z hromady vzít, aniž by se sáhlo na to, co si hráč nechává doma, na stálou zásobu vozu nebo na svěřený náklad. */
export const nadNechane = (l: St[], i: string) => {
  const v = vlastni(l, i),
    k = l === S.store ? 'sklad' : l === skladMesta() ? 'mesto' : '',
    a = k ? null : ((S.auta || []) as Auto[]).find(a => a.nak === l);
  return k ? clamp(naProdej(k, i) - (vlakSklad() && k === 'sklad' ? 0 : drzi(l, i)), 0, v) : a?.mit?.[i] ? clamp(naProdej(a.id, i), 0, v) : v;
};
/** Rozdělí `n` kusů mezi hromady: v jejich pořadí a na nechanou zásobu až potom. Na svěřený náklad nesáhne. */
export function zHromad(L: St[][], i: string, n: number): [St[], number][] {
  const o = L.map(l => [l, 0] as [St[], number]);
  for (const f of [nadNechane, vlastni])
    for (const q of o) {
      const m = Math.min(n, f(q[0], i) - q[1]);
      if (m > 0) ((q[1] += m), (n -= m));
    }
  return o.filter(q => q[1] > 0);
}
/** Kolik z toho jde odevzdat: co má hráč zamčené, to z ruky nedá. Z převozů se počítá jen náklad téhle zakázky, ten ostatní patří někomu jinému. */
export const naZak = (i: string, z?: Zak) => kamy().reduce((a, k) => a + zKam(k, i, z), 0);
/** Kolik jde z jednoho místa: ze skladu jen to, co přebývá nad „nechat si“, stejně jako při prodeji. Svěřený náklad mezi nechané nepatří nikdy. */
const zKam = (k: Kam, i: string, z?: Zak) => {
  const L = nakladK(k),
    sv = drzi(L, i),
    jeho = z && sv ? rozdeleno(i).reduce((a, q) => a + (q.z === z && q.L === L ? q.n : 0), 0) : 0;
  return Math.min(zRuky([L], i), Math.max(0, (k === 'sklad' || k === 'mesto' ? naProdej(k, i) : volne(L, i)) - sv) + jeho);
};
/** Kolik z toho leží po ruce zamčené: do hotového se to nepočítá, ale má to být vidět. */
export const zamcZak = (i: string) => kamy().reduce((a, k) => a + nakladK(k).reduce((q, s) => q + (s.i === i && jeZam(s) ? s.n : 0), 0), 0);
/** Proč se `n` kusů odevzdat nedá, i když je hráč třeba má. '' = dá. */
export function procChybi(i: string, n: number, z?: Zak): string {
  const ma = naZak(i, z);
  return ma >= n
    ? ''
    : ma + zamcZak(i) >= n
      ? 'Máš to zamčené. Odemkneš v batohu nebo ve skladu.'
      : poRuce(i) >= n && bezSverenych(i) + (z ? kdeZak(z).reduce((a, q) => a + q.n, 0) : 0) < n
        ? 'Zbytek vezeš někomu jinému, ten na to nepadne.'
        : poRuce(i) >= n
          ? 'Necháváš si to doma. Vezmi to do batohu, nebo to povol v přehledu dvora.'
          : `Chybí ${n - ma}× ${ITEMS[i].cs}.`;
}
/** Vezme na odevzdání jen to, co počítá `naZak`: nic zamčeného a nic z toho, co si hráč nechává. */
export function odevzdej(i: string, n: number, z?: Zak) {
  // kolik odkud smí, to se ví, než se začne brát
  const Z = kamy().map(k => [k, zKam(k, i, z)] as const);
  for (const [k, m] of Z.reverse()) {
    let smi = Math.min(n, m);
    for (const s of [...nakladK(k)])
      if (s.i === i && !svoje(s) && !jeZam(s) && smi > 0) {
        const m = Math.min(smi, s.n);
        take(nakladK(k), s, m);
        smi -= m;
        n -= m;
      }
  }
}
export function predejZak(G: Hra, z: Zak): boolean {
  if (z.kam !== obecM(S.city) || naZak(z.i, z) < z.n || cekaZak(z)) return false;
  odevzdej(z.i, z.n, z);
  const zb = ITEMS[z.i].zb;
  if (zb) svaz().vec(ix(S.city), z.i, z.n);
  kapsa(z.cena);
  stat('zakazky');
  // za vlastní zboží i za odvoz cizího se počítá to, co hráč opravdu dostal na ruku
  obrat('prodano', z.cena);
  povest('m', z.typ === 'staly' ? 3 : 5);
  povest('k', 1);
  if (z.typ === 'tajny') {
    povest('f:vor', 6);
    povest('f:armada', -3);
  } else povest('f:koop', 3);
  cvic('obc', clamp(20 + z.cena / 20, 20, 120));
  G.xp(Math.round(20 + Math.sqrt(z.cena)));
  if (z.typ === 'staly' && (z.x = (z.x || 0) + 1) < z.kolik!) {
    z.posl = dayN();
    z.do = dayN() + 10;
    z.cena = zaokr(z.cena * 1.06);
  } else S.zak = mojeZak().filter(q => q !== z);
  G.ui.hud();
  return true;
}
export function denZakazek(N: string[]) {
  const dluh = new Map<string, number>();
  for (const z of [...mojeZak()])
    if (z.do < dayN()) {
      S.zak = mojeZak().filter(q => q !== z);
      const m = Math.min(Math.floor(S.rub), z.pok);
      kapsa(-m);
      if (z.pok > m) {
        const kdo = z.typ === 'tajny' ? 'vor' : 'koop';
        (S.dluhy ||= []).push({ kdo, kolik: z.pok - m, do: dayN() + 5, mesto: z.z, den: dayN(), pok: 1 });
        dluh.set(kdo, (dluh.get(kdo) || 0) + z.pok - m);
      }
      S.pov['m:' + z.kam] = clamp((S.pov['m:' + z.kam] || 0) - 10, -100, 100);
      povest(z.typ === 'tajny' ? 'f:vor' : 'f:koop', -6);
      // co se opravdu zaplatilo, to jsou peníze; na co nebylo, to je závazek a píše se zvlášť
      N.push(m ? 'Zakázka propadla. Pokuta ' + cz(m) + ' ₽' : 'Zakázka propadla, na pokutu nemáš');
    }
  for (const [kdo, n] of dluh) N.push(`Nový dluh, ${VERITEL[kdo]}: ${cz(n)} ₽ do ${dayN() + 5}. dne`);
}

// ——— půjčky a dluhy ———
export const PUJCKY = () => {
  const k = 1 + Math.max(0, S.pov['f:koop'] || 0) / 40 + S.dov.obc / 60;
  return [zaokr(250 * k), zaokr(1200 * k), zaokr(6000 * k)].filter((v, i) => i === 0 || S.lvl >= i * 4);
};
export const urok = () => (prizen('koop') >= 2 ? 0 : Math.round(clamp(28 - mod('trade') / 3 - (S.pov['f:koop'] || 0) / 8, 8, 35)));
export function pujc(v: number) {
  kapsa(v);
  (S.dluhy ||= []).push({ kdo: 'koop', kolik: Math.round(v * (1 + urok() / 100)), do: dayN() + 14, mesto: S.city, den: dayN() });
}
export function splat(d: { kolik: number }): boolean {
  if (S.rub < d.kolik) return false;
  kapsa(-d.kolik);
  vyrovnano(d);
  return true;
}
/** Dluh je celý zaplacený, ať na trhu, nebo do ruky vymahačům. Peníze už jsou pryč. */
export function vyrovnano(d: { kolik: number }) {
  S.dluhy = S.dluhy!.filter(x => x !== d);
  // kdo vrátí dřív než za tři dny, nic tím nedokázal
  // a doplacená pokuta není půjčka: za tu se nechválí. U starého dluhu bez data se neví, tak taky ne
  const q = d as { kdo?: string; den?: number; pok?: 1 };
  if (q.kdo === 'koop' && !q.pok && q.den != null && dayN() - q.den >= 3) povest('f:koop', 2);
}
export const VERITEL: Record<string, string> = { koop: 'Kooperativa', vor: 'Vorové', trh: 'Tržiště', lichvar: 'Lichvář', zachrance: 'Zachránce' };

// ——— pod pultem ———
export interface Pult {
  den: number;
  L: { s: St; c: number; up?: string; /** čí je to díl regálu */ f?: string }[];
}
/** Co se z kraje vyplatí schovávat. Ruda, nafta ani bavlna to není, ty se vozí na trh po vagonech. */
const vzacne = (kr: string) => (MISTNI[kr] || []).filter(i => ITEMS[i].val > 10 && !ITEMS[i].jen);
/** Zbraně a pancíř, které rozhodnou boj. */
const VAHY: Record<string, number> = { svd: 1.4, kulomet: 0.7, pancir: 1 },
  TEZKE = Object.keys(VAHY);
/** Po první věci z cizího kraje se překupník doma ozve sám. Jen jednou a jen tam, kde hráč zrovna bydlí. Vrátí, jestli ho předtím neznal. */
export function ozveSe(): boolean {
  if (!dovezl() || S.stats.kontakt) return false;
  const znal = znamPult();
  S.stats.kontakt = 1;
  cityS().pultik = 1;
  return !znal;
}
/** Jak často je překupník má: ve slabém městě čtvrtina, v silném nebo tam, kde si to hráč zasloužil, naplno. */
export const silaPultu = (c = cityS()) => (pultNaplno(c) ? 1 : clamp((c.danger || 1) / 4, 0.25, 1));
/** Kdo ví, kde zaklepat: pověst u vorů, zkušenost, nebo ti to někdo řekl. A kdo městu rozsvítil, toho tu zná každý. */
export const znamPult = () => pultVsem() || prizen('vor') >= 1 || S.dov.obc >= 20 || !!cityS().pultik || jeSvetlo() || !!S.svit?.[obecM(S.city)];
/** Vozí překupník i to nejlepší? Tam, kde se svítí, v silném městě, a doma, jakmile mapa na zdi ukáže cizí kraj. */
export const pultNaplno = (c = cityS()) => jeSvetlo(c.id) || (c.id === domov() && dovezl());
export function podPultem(): Pult {
  const c = cityS(),
    d = dayN();
  if (c.pult && c.pult.den > d - 3) {
    // plán, který se hráč mezitím naučil jinde, už tu nemá co dělat
    c.pult.L = c.pult.L.filter(x => !x.up || !S.plany.includes(x.up));
    return c.pult;
  }
  const r = rng(hash('pult' + S.city + Math.floor(d / 3) + S.seed)),
    kr = MESTO[S.city].kraj,
    W: Record<string, number> = {
      zlato: 4,
      dolary: 5,
      morfium: 4,
      adrenalin: 4,
      granat: 5,
      dynamit: 3,
      mina: 3,
      revolver: 4,
      sks: 4,
      ppsh: 3,
      ...VAHY,
      oblek: 2,
      cip: 4,
      uran: 0.6,
      razitko: 3,
      propustka: 5,
      plyn: 2,
      prach: 4,
      titan: 3,
      vysilacka: 3,
      ikona: 2,
      kaviar: 3,
      paklice: 3,
      dalekohled: 3,
      raketnice: 3,
      naboje762: 6,
      motor: 2
    },
    L: Pult['L'] = [];
  for (const i of vzacne(kr)) W[i] = (W[i] || 0) + (ITEMS[i].slot ? 5 : 2);
  // to nejlepší sem zabloudí i ve tmě, jen míň často
  for (const i of TEZKE) W[i] -= VAHY[i] * (1 - silaPultu());
  for (let q = 0; q < 6 + pultNavic(); q++) {
    const i = r.w(W);
    delete W[i];
    const D = ITEMS[i],
      s = kusy(
        i,
        D.slot ? 1 : Math.max(1, Math.round((D.cat === 'naboje' ? 30 : 90 / D.val) * r.f(0.6, 1.5))),
        40,
        D.slot && r.ch(0.5) ? 2 : undefined
      );
    L.push({ s, c: Math.round(val(s) * Math.max(i === 'zlato' ? 0.98 : 0, nasobek(i) * r.f(0.95, 1.5) * slevaPult())) });
  }
  const j = pojmenovana(kr, 0.12, true);
  if (j) L.push({ s: j, c: Math.round(val(j) * r.f(2.4, 3.4)) });
  const P = Object.keys(UPR).filter(u => UPR[u].plan && !S.plany.includes('up:' + u));
  if (P.length && r.ch(0.5)) {
    const u = r.pick(P);
    L.push({ s: mk('papir', 1), c: 160 + Math.round(r() * 120), up: 'up:' + u });
  }
  c.pult = { den: d, L };
  return c.pult;
}
// ——— regál pro známé ———
/** Armáda prodá zbraně ze skladu, kooperativa vzácné věci. */
export const maRegal = () => prizen('armada') >= 3 || prizen('koop') >= 3;
/** Co prodává armáda: podle toho se pozná díl regálu uloženého starší verzí. */
const ZE_SKLADU = new Set('pistole puska samopal ppsh sks svd kulomet naboje762 naboje9 granat helma vesta pancir gp5 dalekohled'.split(' '));
/** Co je v regálu; mění se po třech dnech. */
export function regal(): Pult {
  const c = cityS(),
    d = dayN();
  // každá frakce má svůj díl: co její přízeň nedovolí, to není vidět, a co se jednou vyprodalo, to s ní nepřibude znovu
  const R0: Pult & { f?: string[] } = c.regal && c.regal.den > d - 3 ? c.regal : (c.regal = { den: d, L: [], f: [] }),
    ma = (f: string) => prizen(f as any) >= 3;
  R0.f ||= [...new Set(R0.L.map(x => (x.f ||= ZE_SKLADU.has(x.s.i) ? 'armada' : 'koop')))];
  const vse = R0.L,
    kr = MESTO[obecM(S.city)].kraj;
  let r = rng(0),
    f = '';
  const nove = (x: string) => {
      if (!ma(x) || R0.f!.includes(x)) return false;
      R0.f!.push((f = x));
      r = rng(hash('regal' + x + S.city + Math.floor(d / 3) + S.seed));
      return true;
    },
    L = { push: (x: Pult['L'][0]) => vse.push({ ...x, f }) },
    dej = (W: Record<string, number>, n: number, q: number, k: number) => {
      for (let j = 0; j < n && Object.keys(W).length; j++) {
        const i = r.w(W);
        delete W[i];
        const D = ITEMS[i],
          s = kusy(i, D.slot ? 1 : Math.max(1, Math.round((D.cat === 'naboje' ? 26 : 70 / D.val) * r.f(0.7, 1.3))), 30, D.slot ? q : undefined);
        L.push({ s, c: Math.round(val(s) * nasobek(i) * r.f(k, k + 0.3)) });
      }
    };
  if (nove('armada'))
    dej(
      {
        pistole: 3,
        puska: 4,
        samopal: 4,
        ppsh: 3,
        sks: 4,
        svd: 1.6,
        kulomet: 1.2,
        naboje762: 9,
        naboje9: 5,
        granat: 4,
        helma: 3,
        vesta: 3,
        pancir: 1.4,
        gp5: 2,
        dalekohled: 2
      },
      5,
      2,
      1
    );
  if (nove('koop')) {
    const W: Record<string, number> = {
      hodinky: 3,
      magnetofon: 2,
      fotak: 2,
      samovar: 2,
      harmonika: 1.5,
      naradi: 4,
      paklice: 3,
      varic: 3,
      spacak: 3,
      krosna: 3,
      dolary: 2,
      zlato: 1.5,
      vino: 2,
      panel: 2
    };
    for (const i of vzacne(kr)) W[i] = (W[i] || 0) + 4;
    dej(W, 5, 3, 1.15);
    const j = pojmenovana(kr, 0.2, true);
    if (j) L.push({ s: j, c: Math.round(val(j) * r.f(2.2, 3)) });
  }
  return { den: R0.den, L: vse.filter(x => ma(x.f!)) };
}
export function koupRegal(G: Hra, x: Pult['L'][0], kam: Kam): 'ok' | 'penize' | 'misto' {
  if (S.rub < x.c || !regal().L.includes(x)) return 'penize';
  if (vejde(kam, x.s.i, x.s) < x.s.n) return 'misto';
  kapsa(-x.c);
  const c = cityS();
  c.regal!.L = c.regal!.L.filter((y: Pult['L'][0]) => y !== x);
  if (x.s.jm) ziskana(x.s.jm);
  add(nakladK(kam), x.s);
  cvic('obc', 18, 'regal');
  stat('regal');
  G.ui.hud();
  return 'ok';
}
/** Koupě pod pultem. Občas je v krabici cihla a občas za rohem stojí hlídka. */
export function koupPult(G: Hra, x: Pult['L'][0], kam: Kam): 'ok' | 'penize' | 'misto' | 'podvod' | 'hlidka' | 'umis' {
  if (S.rub < x.c) return 'penize';
  if (!x.up && vejde(kam, x.s.i, x.s) < x.s.n) return 'misto';
  if (x.up && S.plany.includes(x.up)) return 'umis';
  kapsa(-x.c);
  const c = cityS();
  c.pult!.L = c.pult!.L.filter(y => y !== x);
  povest('f:vor', 2);
  povest('f:armada', -1);
  cvic('obc', 24, 'pult');
  const p = clamp(0.13 - mod('trade') / 150 - Math.max(0, S.pov['f:vor'] || 0) / 700, 0.01, 0.2);
  if (R.ch(p) && !x.s.jm) {
    // co se do plného auta nevejde, to hráči zůstane v ruce
    add(vejde(kam, 'cihly') ? nakladK(kam) : S.inv, mk('cihly', 1));
    return 'podvod';
  }
  if (x.up) {
    if (!S.plany.includes(x.up)) S.plany.push(x.up);
    zapis('plan', 'Nový plán z pultu');
  } else add(nakladK(kam), x.s);
  if (x.s.jm) ziskana(x.s.jm);
  stat('pult');
  G.ui.hud();
  return R.ch(0.05) ? 'hlidka' : 'ok';
}
/** Pod pultem se vykupuje, co na trhu nikdo nechce vidět. */
export const PASOVANE = [
  'zlato',
  'ikona',
  'dolary',
  'uran',
  'cip',
  'morfium',
  'adrenalin',
  'kaviar',
  'propustka',
  'razitko',
  'medaile',
  'granat',
  'dynamit',
  'mina',
  'svd',
  'kulomet',
  'pancir',
  'titan'
];
export const cenaPult = (s: St) => naCenu(val(s) * nasobek(s.i) * (0.92 + mod('trade') / 100 + Math.max(0, S.pov['f:vor'] || 0) / 500));

// ——— nový den v ekonomice ———
export function denSvazu(G: Hra, N: string[], /** auto, ve kterém hráč zrovna jede */ jede?: { up: string[] } | null) {
  const x = svaz();
  let n = 0;
  while (x.d < dayN() && n++ < 45) x.den();
  x.d = dayN();
  zapisCeny();
  const v = cityS().stations.vysilacka || 0,
    // vysílačka ve voze slyší ceny taky, když v něm hráč zrovna jede; v garáži doma nic nehlásí
    r =
      v ||
      has(S.inv.concat(S.store), 'radio') ||
      has(S.inv, 'vysilacka') ||
      jede?.up.includes('radio') ||
      (S.auta || []).some(a => a.id === S.vlak?.a && a.up.includes('radio'))
        ? 1
        : 0;
  // vlastní vysílač slyší celou zemi
  const vys = S.moc?.st.some(q => q.id === 'vysilac' && q.hotovo);
  slysel(vys ? 60 : r ? 1 + v * 2 : R.ch(0.45) ? 1 : 0, S.city, !vys && !r);
  novaZprava(vys ? 9 : r ? 1 + v : R.ch(0.35) ? 1 : 0);
  zapisKrivky();
  // staré zprávy zmizí
  for (const m in S.cenik || {}) if (dayN() - S.cenik![m][0] > 60) delete S.cenik![m];
  denZakazek(N);
  void G;
}
/** Dnešní rozdíl proti minulému týdnu: šipka u ceny. */
export const trend = (zb: string) => {
  const k = krivka(S.city, zb);
  return k.length > 3 ? k[k.length - 1] / k[Math.max(0, k.length - 8)] - 1 : 0;
};
export { ZBOZI, ZB, ZBI, FRAKCE_CS, objem, obdobi, dnes, pouzij };

// ——— burza po rádiu: koupit tam, prodat odsud, zboží dojede s karavanou ———
export const PRES_RADIO = 0.12;
export const mamRadio = () => um('obcRadio') && ((cityS().stations.vysilacka || 0) > 0 || autaTu().some(a => a.up.includes('radio')));
/** Kam dojede, co hráč po rádiu koupí: domů, ať vysílá odkudkoliv. */
export const kamRadio = () => domovMesto() || S.city;
/** Za kolik dní to dojede. Koupené jede od prodejce ke skladu doma, prodané odtud, kde hráč zboží nakládá. */
export const dnyRadio = (mesto: string, koupe: boolean) => 1 + Math.max(1, Math.ceil(kmI(ix(koupe ? kamRadio() : S.city), ix(mesto)) / 450));
/** Odkud se dá po rádiu prodávat a kolik: bez zamčeného, bez svěřeného a bez toho, co si hráč nechává doma nebo ve voze. */
const kOdeslani = (i: string): [St[], number][] => {
  const videl = new Set<St[]>();
  return ['sklad', ...kamy().filter(k => k !== 'sklad')].map(k => {
    const L = nakladK(k);
    // ve vlaku je skladem jeho náklad, ať se nepočítá dvakrát
    if (videl.has(L)) return [L, 0];
    videl.add(L);
    const v = L.reduce((a, s) => a + (s.i === i && !jeZam(s) && !svoje(s) ? s.n : 0), 0);
    // vůz má svou stálou zásobu stejně jako domov: co neprodá trh, neprodá ani rádio
    return [L, Math.max(0, Math.floor(Math.min(v, vlastni(L, i), naProdej(k, i))))];
  });
};
export const poslu = (i: string) => kOdeslani(i).reduce((a, [, n]) => a + n, 0);
/** Kolik kusů po rádiu opravdu půjde, za kolik, a proč ne. Stejná čísla ukáže tlačítko i zaplatí hráč. Platí se jen rubly. */
export function nabidkaRadia(mesto: string, i: string, n: number, koupe: boolean): { n: number; c: number; ne: string } {
  n = Math.max(0, Math.floor(Math.min(n, koupe ? naSklade(i, mesto) : poslu(i))));
  if (!n) return { n, c: 0, ne: !koupe ? 'Nemáš co poslat' : samiShani(i, mesto) ? 'Sami to tam shánějí' : 'Tohle tam teď nemají' };
  if (!koupe) return { n, c: Math.round(cenaProdeje(kusy(i, n), n, mesto) * (1 - PRES_RADIO)), ne: '' };
  const c = naCenu(cenaKoupe(i, n, mesto) * (1 + PRES_RADIO));
  return { n, c, ne: S.rub < c ? 'Na to nemáš rubly' : '' };
}
export function radiem(G: Hra, mesto: string, i: string, kolik: number, koupe: boolean): string {
  const d = ITEMS[i],
    za = dayN() + dnyRadio(mesto, koupe),
    { n, c, ne } = nabidkaRadia(mesto, i, kolik, koupe);
  if (ne) return ne;
  if (koupe) {
    S.rub = desetnik(S.rub - c);
    odeber(i, n, mesto);
    (S.dodavky ||= []).push({ i, n, do: za, kam: kamRadio() });
  } else {
    let z = n;
    for (const [L, ma] of kOdeslani(i)) {
      const m = Math.min(z, ma);
      if (m > 0) spend([L], i, m);
      z -= m;
    }
    svaz().vec(ix(mesto), i, n);
    (S.dodavky ||= []).push({ i: 'rub', n: c, do: za, kam: S.city });
  }
  prepisCenu(mesto, d.zb!);
  cvic('obc', 40, 'radio');
  stat('radiem');
  G.ui.hud();
  return 'ok';
}

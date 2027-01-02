// Štafeta: ve stejném světě začne někdo nový. Kdo žil, zůstane doma jako hlídač; kdo zemřel, má hrob.
import { add, dayN, mk, newSave, type Pas, type Save, type St } from '../core/state';
import { odVlaku } from '../data/mista';
import { srovnejVyzkum } from './vyzkum';
import { NOSI_PARTA } from './parta';
import { odjelH, prijelH } from './hlasy';
import { drziStranou } from './obchod';

/**
 * Co je světa a zůstane (1), co patřilo jen té postavě (0). Je tu každý klíč uložené hry:
 * když nějaký přibude a tady ne, neprojde kontrola typů. Zapomenutý klíč by znamenal ztracený krám nebo zhasnutý kraj.
 */
const SVET: Record<keyof Save, 0 | 1> = {
  v: 0,
  // ——— kdo to je a co umí ———
  name: 0,
  cls: 0,
  zena: 0,
  tvar: 0,
  foto: 0,
  fotoK: 0,
  rod: 0,
  str: 0,
  a: 0,
  dov: 0,
  umi: 0,
  cesty: 0,
  volby: 0,
  cv: 0,
  uc: 0,
  dnes: 0,
  xp: 0,
  lvl: 0,
  pts: 0,
  pasB: 0,
  perks: 0,
  pick: 0,
  smery: 0,
  smula: 0,
  tvrdy: 0,
  // ——— jak na tom je a co má u sebe ———
  hp: 0,
  food: 0,
  water: 0,
  warm: 0,
  nrg: 0,
  rad: 0,
  light: 0,
  lamp: 0,
  torch: 0,
  boots: 0,
  filt: 0,
  lek: 0,
  rub: 0,
  inv: 0,
  eq: 0,
  hold: 0,
  over: 0,
  // ——— kde zrovna byl a co měl rozdělané ———
  kde: 0,
  jede: 0,
  vlak: 0,
  vst: 0,
  uvod: 0,
  prolog: 0,
  stret: 0,
  denik: 0,
  kody: 0,
  karty: 0,
  stul: 0,
  vezu: 0,
  nacestu: 0,
  nalezy: 0,
  svetla: 0,
  studny: 0,
  // ——— přenáší se zvlášť ———
  parta: 0,
  goals: 0,
  stats: 0,
  ukoly: 0,
  // ——— místa, čas a počasí ———
  seed: 1,
  city: 1,
  cities: 1,
  store: 1,
  dom: 1,
  zac: 1,
  dif: 1,
  t: 1,
  last: 1,
  zal: 1,
  ceka: 1,
  jasno: 1,
  sonda: 1,
  van: 1,
  povan: 1,
  sl: 1,
  slk: 1,
  slz: 1,
  tma: 1,
  neklid: 1,
  mapy: 1,
  zna: 1,
  svit: 1,
  mos: 1,
  // ——— lidé ———
  lide: 1,
  pov: 1,
  zver: 1,
  hrnec: 1,
  odKoho: 1,
  brecky: 1,
  lihem: 1,
  pani: 1,
  vzt: 1,
  vztT: 1,
  slavi: 1,
  vztB: 1,
  kout: 1,
  nabK: 1,
  nabD: 1,
  navaz: 1,
  hlid: 1,
  osy: 1,
  moc: 1,
  // ——— hlasy a vysílání ———
  hl: 1,
  vys: 1,
  stanice: 1,
  pasky: 1,
  zpravy: 1,
  // ——— práce, výroba a obchod ———
  vyz: 1,
  vyzT: 1,
  vyzP: 1,
  vyzF: 1,
  vyzN: 1,
  plany: 1,
  sablony: 1,
  kram: 1,
  kramy: 1,
  svaz: 1,
  cenik: 1,
  krivky: 1,
  zpr: 1,
  zak: 1,
  prace: 1,
  pevna: 1,
  dodavky: 1,
  dluhy: 1,
  smenky: 1,
  // ——— cesty, auta a trať ———
  auta: 1,
  koupA: 1,
  trasy: 1,
  vypravy: 1,
  trate: 1,
  pout: 1,
  pak: 1,
  depa: 1,
  zast: 1,
  zatar: 1,
  vagNaz: 1,
  odst: 1,
  drahy: 1,
  vyd: 1,
  sni: 1,
  kasym: 1,
  zachr: 1,
  sest: 1,
  expres: 1,
  exOd: 1,
  vcM: 1,
  zs: 0,
  // ——— sbírky ———
  album: 1,
  poh: 1,
  trof: 1,
  krj: 1,
  mapaD: 1,
  znam: 1,
  // ——— co už člověk u obrazovky viděl a jak má hru nastavenou ———
  vid: 1,
  evs: 1,
  marne: 1,
  oci: 1,
  ociP: 1,
  ociT: 1,
  vlakK: 1,
  uvnitr: 1,
  zavaz: 1,
  topSv: 1,
  samo: 1,
  vylV: 1,
  rozkaz: 1,
  nosit: 1,
  zamky: 1,
  pin: 1,
  pinM: 1
};
/** Co si z počítadel svět nepamatuje: vousy, cigarety, léky. */
const MOJE = ['holeni', 'kour', 'kourdo', 'morfium', 'predel'];
/** Co se dnes vyčerpalo věcem, domu a sousedům, ne člověku. */
const DOMA_DNES = /^(hudba.*|sirena|placici|hostina|koupel|lazen|ryby|telefon|stanice:.*)$/;

/** Nový člověk přichází domů, ne tam, kde ten před ním zůstal ležet. */
function domu(old: Save) {
  const C = old.cities;
  if (old.vlak) {
    // vlak zůstane stát, kde je; město pod ním si vezme svůj sklad zpátky
    const m = odVlaku(old.city);
    // palivo, které ještě neshořelo, a kolejnice, které nebyly pod vlakem, zůstanou v jeho nákladu
    for (const [i, n] of drziStranou(old.vlak.j)) old.store.push(mk(i, n));
    delete C[old.city];
    delete old.vlak;
    old.city = C[m] ? m : C[old.dom!] ? old.dom! : Object.keys(C)[0];
    old.store = C[old.city].sklad || [];
    delete C[old.city].sklad;
  }
  const D = C[old.dom!];
  if (!D || old.dom === old.city || !(D.base?.b >= 0)) return;
  C[old.city].sklad = old.store;
  old.city = old.dom!;
  old.store = D.sklad || [];
  delete D.sklad;
}
/** Co na začátku zabavili, to se vrátí. Co má hráč na sobě teď, jde do batohu. */
export function vratVeci(s: Save) {
  const v = s.prolog?.v;
  if (!v) return;
  const ted = Object.values(s.eq).filter(Boolean) as St[];
  s.eq = v.eq;
  s.rub += v.rub;
  for (const x of [...v.inv, ...ted]) add(s.inv, x);
  delete s.prolog!.v;
}
/** První noc jinde končí: věci se vrátí a vánice, která k ní patřila, přejde. */
export function uklidZac(s: Save) {
  vratVeci(s);
  if (s.prolog?.id === 'polar') s.van = undefined;
  // první noc nikdo neumírá, ani když se hra zavřela v půlce omdlení
  if (s.prolog && s.prolog.m === s.city && s.hp <= 0) s.hp = 1;
}
/** Uložená hra pro nového člověka ve světě toho předchozího. */
export function predej(p: Pas, old: Save): Save {
  uklidZac(old);
  const zije = !old.tvrdy || old.hp > 0,
    kde = old.city;
  domu(old);
  const n: any = newSave(p, old.seed, old.city, old.cities[old.city]),
    // co si nový člověk přinesl s sebou, svět nepřepíše: přidá se k němu, každá věc jednou
    {
      auta = [],
      dluhy = [],
      pov = {},
      vyz = []
    } = structuredClone({ auta: n.auta, dluhy: n.dluhy, pov: n.pov, vyz: n.vyz }) as Pick<Save, 'auta' | 'dluhy' | 'pov' | 'vyz'>;
  for (const k in SVET)
    if (SVET[k as keyof Save]) {
      if (old[k as keyof Save] !== undefined) n[k] = old[k as keyof Save];
      else if (k === 'auta' || k === 'dluhy') delete n[k];
    }
  // komu se na silnici pomohlo, ten dluží domu. Nového člověka ale ještě neviděl
  for (const z of n.zachr || []) z.za ??= old.name;
  auta.forEach((a, i) => (n.auta ||= []).push({ ...a, id: 'a' + Date.now().toString(36) + (i || '') }));
  for (const d of dluhy) (n.dluhy ||= []).push({ ...d, do: d.do + dayN(old.t) - 1 });
  // dobrá pověst se s novým člověkem nesčítá, špatná ano
  for (const [k, v] of Object.entries(pov)) n.pov[k] = v < 0 ? Math.max(-100, (n.pov[k] || 0) + v) : Math.max(n.pov[k] || 0, v);
  n.vyz = [...new Set([...n.vyz, ...vyz])];
  // co nový člověk už umí, na tom ústavy dál nepracují
  srovnejVyzkum(n);
  // závazky vůči městům drží dům, soukromé sliby odešly s tím, kdo je dal
  n.ukoly = (old.ukoly || []).filter(u => u.hl);
  n.stats = { ...old.stats, stafeta: (old.stats.stafeta || 0) + 1 };
  for (const k of MOJE) delete n.stats[k];
  // stárne se od prvního vlastního dne
  n.stats.prisel = dayN(old.t);
  n.stats.zabitoPred = old.stats.zabito || 0;
  // co dnes už zahrálo nebo se vyčerpalo, to je vyčerpané, ať to do ruky vezme kdokoliv. Co kdo pil a uměl, to je jeho
  for (const [k, v] of Object.entries(old.dnes || {})) if (DOMA_DNES.test(k)) n.dnes[k] = v;
  // nový člověk přichází do domu, kde už se svítí
  n.uvod = undefined;
  for (const [k, v] of Object.entries({ prohledano: 2, mluvil: 1, byty: 1, prihody: 1, spal: 1 })) n.stats[k] = Math.max(n.stats[k] || 0, v);
  n.goals = { ...old.goals };
  // parta zůstává doma, ať velel kdokoli
  const c = n.cities[n.city];
  c.crew.push(...(old.parta || []).filter((q: any) => q.hp === undefined || q.hp > 0));
  if (zije) {
    for (const s of old.inv || []) add(n.store, s);
    // zbraň a zbroj si náčelník nechá, zbytek výstroje je pro toho, kdo přišel po něm
    const eq: Record<string, St> = {};
    for (const [sl, s] of Object.entries(old.eq || {}) as [string, St][]) if (s) NOSI_PARTA.includes(sl) ? (eq[sl] = s) : add(n.store, s);
    c.crew.push({
      id: 'nac' + Date.now(),
      name: old.name,
      f: !!old.zena,
      por: 'l1',
      job: 'hlida',
      lvl: Math.min(10, Math.ceil(old.lvl / 3)),
      mood: 3,
      ver: 100,
      dov: old.dov,
      eq
    });
  }
  // rádio patří tomu, kdo je doma: na koho ten předchozí narazil jinde, ten na nikoho nečeká
  if (kde !== n.city) {
    odjelH();
    prijelH();
  }
  return n;
}

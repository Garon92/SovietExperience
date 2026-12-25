// Doprava: čím, jak dlouho a za co se dostaneš jinam. Cesta, palivo, zima, nebezpečí, opravy aut a tratí.
import {
  S,
  St,
  has,
  take,
  spend,
  mod,
  um,
  it,
  dayN,
  stat,
  cityS,
  kg,
  maxKg,
  clamp,
  obdobi,
  maxHp,
  val,
  maJm,
  prizen,
  hacek,
  mrazV
} from '../core/state';
import { palivoV, cestaV, mrazMotoru, nemocV, trhZavren } from './vliv';
import { KRAJ } from '../data/kraje';
import { dejUc } from './ucinky';
import { R, rng, hash } from '../core/rng';
import { MESTO, CITIES } from '../data/cities';
import { misto, jeMale, kMestu, DRUH, Male } from '../data/mista';
import { AUT, AUTA, AutoD, VYL, VylD } from '../data/auta';
import TRATE from '../../assets/trate.json';
import { Auto, autaTu, kapacita, naplneno, cenaKoupe, poRuce, naSklade, vejde, svaz, prirazka, plat, pripis, autoJm } from './obchod';
import { IX, M as MZ } from './svaz';
import { ZBI, objem } from '../data/zbozi';
import { cvic } from './vyvoj';
import { zapis } from './denik';
import type { Hra } from './base';

// ——— vzdálenosti ———
const RAD = Math.PI / 180;
/** Kolik toho řidič spálí proti ostatním: dovednost, výbava, lehká noha. */
export const naftaV = () => (1 + mod('nafta') / 100) * (um('rizNafta') ? 0.5 : 1);
/** Po silnici mezi dvěma místy, i malými. */
export function kmM(a: string, b: string): number {
  const A = misto(a),
    B = misto(b);
  if (!A || !B || a === b) return 0;
  const q = Math.sin(((B.lat - A.lat) * RAD) / 2) ** 2 + Math.cos(A.lat * RAD) * Math.cos(B.lat * RAD) * Math.sin(((B.lon - A.lon) * RAD) / 2) ** 2;
  return Math.max(4, Math.round(2 * 6371 * Math.asin(Math.min(1, Math.sqrt(q))) * 1.25));
}
/** Po cestě se počasí mění: vezme se horší konec. */
const krajM = (id: string) => KRAJ[misto(id)?.kraj || 'stred'] || KRAJ.stred;

// ——— koleje ———
type Usek = [string, string, number, number[]];
const US = TRATE as unknown as Usek[],
  klic = (a: string, b: string) => (IX[a] < IX[b] ? a + '|' + b : b + '|' + a),
  UK: Record<string, Usek> = Object.fromEntries(US.map(u => [klic(u[0], u[1]), u])),
  SOUS: Record<string, string[]> = {};
for (const [a, b] of US) {
  (SOUS[a] ||= []).push(b);
  (SOUS[b] ||= []).push(a);
}
export const naTrati = (id: string) => !!SOUS[id];
export const useky = () => US;
export const usek = (a: string, b: string) => UK[klic(a, b)];
export const trate = () => (S.trate ||= []);
export const klicTrati = klic;
export const opraveno = (a: string, b: string) => trate().includes(klic(a, b));
/** Nejkratší cesta po kolejích; bez oprav = jen po hotových úsecích. */
export function poKolejich(a: string, b: string, jenHotove = true): { km: number; L: string[] } | null {
  if (!SOUS[a] || !SOUS[b]) return null;
  const D: Record<string, number> = { [a]: 0 },
    F: Record<string, string> = {},
    Q = new Set([a]),
    hot = new Set<string>();
  while (Q.size) {
    let u = '',
      m = 1e9;
    for (const q of Q) if (D[q] < m) ((m = D[q]), (u = q));
    Q.delete(u);
    hot.add(u);
    if (u === b) {
      const L = [b];
      while (L[0] !== a) L.unshift(F[L[0]]);
      return { km: Math.round(D[b]), L };
    }
    for (const v of SOUS[u]) {
      if (hot.has(v)) continue;
      const ok = opraveno(u, v);
      if (jenHotove && !ok) continue;
      const w = D[u] + usek(u, v)[2] * (ok ? 1 : 1.6);
      if (w < (D[v] ?? 1e9)) {
        D[v] = w;
        F[v] = u;
        Q.add(v);
      }
    }
  }
  return null;
}
/** Co stojí oprava úseku. */
export function cenaUseku(a: string, b: string): { co: [string, number][]; dni: number; km: number } {
  const km = usek(a, b)[2],
    k = prizen('odbory') >= 1 ? 0.67 : 1;
  return {
    km,
    dni: Math.max(1, Math.round(km / 90)),
    co: [
      ['ocel', Math.ceil((km / 13) * k)],
      ['prkna', Math.ceil((km / 9) * k)],
      ['hrebiky', Math.ceil((km / 7) * k)]
    ]
  };
}
export function opravUsek(a: string, b: string): string {
  const k = klic(a, b);
  if (opraveno(a, b)) return 'Už jezdí';
  if ((S.prace || []).some(p => p.k === k)) return 'Už se na ní dělá';
  const c = cenaUseku(a, b);
  for (const [i, n] of c.co) if (poRuce(i) < n) return `Chybí ${it(i).cs.toLowerCase()} ${n - poRuce(i)}×`;
  for (const [i, n] of c.co) zPoRuky(i, n);
  (S.prace ||= []).push({ typ: 'trat', k, do: dayN() + c.dni });
  cvic('mec', 60, 'trat');
  stat('trate');
  return 'ok';
}
/** Vezme věci odkudkoliv z místa: sklad, batoh, auta. */
export function zPoRuky(i: string, n: number) {
  const L: St[][] = [S.store, S.inv, ...autaTu().map(a => a.nak)];
  for (const l of L) {
    if (n <= 0) return;
    const m = Math.min(n, has(l, i));
    if (m > 0) {
      spend([l], i, m);
      n -= m;
    }
  }
}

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
const led = () => (obdobi() === 0 ? 'SOJLAVR' : obdobi() === 1 ? 'SL' : '');
/** Cesta po vodě: přes nejvýš dvě překladiště. */
export function poVode(a: string, b: string, sLedem = true): { km: number; L: string[] } | null {
  const A = pristav(a),
    B = pristav(b),
    Z = sLedem ? led() : '',
    spol = (x: string, y: string) => [...x].some(q => y.includes(q) && !Z.includes(q));
  if (!A || !B) return null;
  if (spol(A, B)) return { km: Math.round(kmM(a, b) * 1.12), L: [a, b] };
  let n: { km: number; L: string[] } | null = null;
  const P = Object.keys(VODA).filter(p => VODA[p].length > 1);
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
  asie: [1.25, 0.9]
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
  mraz: number;
  /** kolik stupňů chybí do tepla */ zima: number;
  /** procento, že cestou někdo zastoupí cestu */ neb: number;
  /** procento, že se auto rozbije */ por: number;
  /** procento, že pod autem praskne led */ led: number;
  /** z čeho se skládá rychlost a nebezpečí */ rych: [string, string][];
  zneb: [string, string][];
  /** přes která města */ pres?: string[];
  ne?: string;
  /** úsek kolejí, který chybí jako první */ chybi?: [string, string];
  /** vrak, který jede na laně */ vlek?: Auto;
}
const ks = (n: number) => (n > 0 ? '+' : '−') + Math.abs(Math.round(n * 100)) + ' %';
/** Sníh, bláto nebo suchá cesta: průměr obou konců. */
export function stavCest(a: string, b: string): 'snih' | 'bahno' | 'sucho' | 'led' {
  const K = [krajM(a), krajM(b)],
    o = obdobi(),
    t = (K[0].mraz[o] + K[1].mraz[o]) / 2;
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
export function planCesty(G: Hra, kam: string, auto: Auto | null, od = S.city): Cesta {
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
    pres: string[] | undefined,
    chybi: [string, string] | undefined;
  const krat = (k: number, cs: string) => {
    if (Math.abs(k - 1) < 0.02) return 1;
    rych.push([cs, ks(k - 1)]);
    return k;
  };
  let v = d ? d.km : 110;
  rych.push([d ? 'běžně' : 'kus pěšky, kus stopem', v + ' km za den']);
  if (!d || d.kudy === 'silnice') {
    if (um('rizTeren')) {
      km = Math.round(km * 0.8);
      rych.push(['Mimo cesty', '−20 % km']);
    }
    if (!d) {
      const ly = poRuce('lyze') > 0 && (st === 'snih' || st === 'led');
      v *= ly ? krat(1.45, 'lyže') : st === 'snih' ? krat(um('rizSnih') ? 1 : 0.8, 'sníh') : st === 'bahno' ? krat(0.85, 'bahno') : 1;
      if (poRuce('kompas')) v *= krat(1.12, 'kompas');
      if (S.eq.nohy?.i === 'holinky' && st === 'bahno') v *= krat(1.15, 'holínky');
      if (kg() > maxKg()) v *= krat(0.6, 'těžký batoh');
    } else {
      const pluh = auto!.up.includes('pluh') || um('rizSnih');
      if (st === 'snih' && !(pluh && d.snih < 1)) v *= krat(d.snih, 'sníh');
      if (st === 'bahno' && !pluh) v *= krat(Math.max(0.35, d.bahno), 'bahno');
      if (st === 'led') v *= krat(1.3, 'po ledě');
      if (d.id === 'sane' && st !== 'snih' && st !== 'led') ne = 'Bez sněhu nejedou';
      // bažiny zamrzají jen v zimě
      if (K.some(k => k.id === 'zsibir') && o !== 0 && !um('rizTeren')) v *= krat(S.rod === 'zsibir' ? 0.8 : 0.42, 'bažiny');
      if (auto!.st < 40) v *= krat(0.8, 'sotva jede');
      if (vlek) v *= krat(0.75, 'vrak na laně');
    }
    const r = (KRJ[K[0].id][1] + KRJ[K[1].id][1]) / 2;
    v *= krat(r, 'kraj');
  } else if (d.kudy === 'koleje') {
    const t = poKolejich(od, kam),
      c = t ? null : poKolejich(od, kam, false);
    if (t) ((km = t.km), (pres = t.L));
    else if (!naTrati(od)) ne = 'Tady nejsou koleje';
    else if (!naTrati(kam)) ne = 'Koleje tam nevedou';
    else if (c) {
      ne = 'Trať je rozbitá';
      km = Math.round(c.km);
      pres = c.L;
      for (let i = 1; i < c.L.length; i++)
        if (!opraveno(c.L[i - 1], c.L[i])) {
          chybi = [c.L[i - 1], c.L[i]];
          break;
        }
    } else ne = 'Koleje tam nevedou';
    if (!um('rizVlak') && lidi + G.c.crew.length < 3) ne ||= 'Vlak chce tři lidi';
    if (st === 'snih' && !auto!.up.includes('pluh')) v *= krat(d.snih, 'sníh');
  } else if (d.kudy === 'voda') {
    const w = poVode(od, kam);
    if (w) ((km = w.km), (pres = w.L));
    else ne = !pristav(od) ? 'Tady není voda' : !pristav(kam) ? 'Tam voda není' : poVode(od, kam, false) ? 'Zamrzlo to' : 'Tudy voda nevede';
  } else {
    km = Math.round(km / 1.25);
    if (jeMale(kam) && DRUH[(B as Male).typ]?.id !== 'letiste' && !um('rizTeren')) ne = 'Není kde přistát';
  }
  if (cestaV() !== 1) v *= krat(cestaV(), 'pětiletka');
  if (maJm('sever')) {
    km = Math.round(km * 0.75);
    rych.push(['Severka', '−25 % km']);
  }
  if (d && d.mist < lidi) ne ||= `Místo je pro ${d.mist}, je vás ${lidi}`;
  if (auto && auto.st < 8) ne ||= 'Auto nejede, oprav ho';
  if (auto && naplneno(auto.nak) > kapacita(auto) + 0.01) ne ||= 'Přeloženo';
  if (d?.id === 'an2' && !um('rizLet') && auto && naplneno(auto.nak) > 4) ne ||= 'Bez vzdušného mostu uveze jen 4 bedny';
  if (rych.length > 1) rych.push(['celkem', Math.round(v) + ' km za den']);
  const den = Math.max(0.05, km / v);
  // palivo
  let pal: Cesta['pal'] = null;
  if (d?.pali) {
    const i = d.pali[0],
      zimni = mrazMotoru() && (i === 'ropa' || i === 'kanystr') && K.some(k => k.id === 'jakut') && o === 0 && S.rod !== 'jakut' ? 1.5 : 1,
      n = (km / 100) * d.pali[1] * zimni * palivoV() * naftaV() * (auto!.up.includes('nadrz') ? 0.67 : 1) * (vlek ? 1.3 : 1);
    // co z kanystru nedohoří, zůstane v nádrži na příště
    pal = [i, i === 'kanystr' ? Math.max(0.1, Math.ceil(n * 10) / 10) : Math.max(1, Math.ceil(n)), palivo(i, auto)];
  }
  // jídlo pro všechny
  const tajga = S.rod === 'vsibir' && K.some(k => k.id === 'vsibir') ? 0.4 : 1,
    jidlo = Math.ceil(den * 2 * lidi * (1 + mod('eat') / 100) * (um('varCesta') ? 0.5 : 1) * (poRuce('udice') ? 0.8 : 1) * tajga - 0.35),
    mam = [...S.inv, ...S.store, ...(auto?.nak || [])].filter(s => it(s).food).reduce((a, s) => a + s.n, 0);
  // zima: nejhorší konec, noc a vítr, proti tomu oblečení a auto
  const m0 = Math.min(K[0].mraz[o], K[1].mraz[o]) - (den > 0.6 ? 7 : 3) - (o === 0 && hacek('mraz') ? 8 : 0),
    mraz = Math.round(m0 < 16 ? 16 - (16 - m0) * mrazV() : m0),
    topi = d ? d.teplo + (auto!.up.includes('kamna') ? 14 : 0) : (poRuce('spacak') ? 9 : 0) + (poRuce('varic') ? 6 : 0) + (poRuce('zapalky') ? 5 : 0),
    zima = Math.max(0, Math.round(16 - mraz - mod('heat') - topi));
  // nebezpečí
  const cena = naOcich(auto),
    nk = (KRJ[K[0].id][0] + KRJ[K[1].id][0]) / 2,
    sv = (S.svit?.[kMestu(od)] ? 0.5 : 0) + (S.svit?.[kMestu(kam)] ? 0.5 : 0);
  let h = (km / 1000) * 0.55 * nk + 0.03;
  // rozpis se sčítá: každý řádek říká, o kolik procent se šance pohnula
  const sance = () => Math.round(clamp((1 - Math.exp(-h)) * 100, 0, 90));
  zneb.push([`za ${km} km cesty`, sance() + ' %']);
  const nas = (k: number, cs: string) => {
    if (Math.abs(k - 1) < 0.02) return;
    const pred = sance();
    h *= k;
    const r = sance() - pred;
    if (r) zneb.push([cs, `${r > 0 ? '+' : '−'}${Math.abs(r)} %`]);
  };
  nas(1 + Math.min(0.7, Math.log10(1 + cena / 250) * 0.32), 'cena nákladu');
  nas(1 - sv * 0.45, 'svítící města');
  nas(Math.pow(0.86, S.parta.length), 'parta s tebou');
  if (auto?.up.includes('kulomet')) nas(0.6, 'kulomet na střeše');
  if (d?.kudy === 'vzduch') nas(0.12, 've vzduchu');
  if (d?.kudy === 'voda') nas(0.6, 'na vodě');
  if (d?.kudy === 'koleje') nas(0.7, 'na kolejích');
  nas([0.7, 1, 1.35][S.dif ?? 1], 'obtížnost');
  // auta kooperativy a jejích přátel nikdo nepřepadne
  const kryt = !!auto && prizen('koop') >= 4;
  if (kryt) zneb.push(['Kooperativa', 'nikdo si netroufne']);
  const neb = kryt ? 0 : Math.max(1, sance()),
    por =
      auto && d!.id !== 'kolo' && d!.id !== 'sane'
        ? Math.round(
            clamp(
              (km / 1000) * (auto.st < 35 ? 90 : auto.st < 60 ? 32 : 9) * (K.some(k => k.id === 'vsibir') ? 1.6 : 1) * (1 - S.dov.riz / 220),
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
    cs: d ? autoJm(auto!) : poRuce('lyze') && (st === 'snih' || st === 'led') ? 'Na lyžích' : 'Pěšky a stopem',
    ic: d ? d.ic : poRuce('lyze') && st === 'snih' ? 'lyze' : 'walk',
    km,
    den,
    pal,
    jidlo,
    mam,
    mraz,
    zima,
    neb,
    por,
    led,
    rych,
    zneb,
    pres,
    ne,
    chybi,
    vlek
  };
}
/** Vrak, který v tomhle městě visí na laně za autem. */
export const naLane = (auto: Auto | null, kde: string): Auto | undefined =>
  auto ? ((S.auta || []) as Auto[]).find(a => a.vrak && a.vlek === auto.id && a.kde === kde) : undefined;
const d1 = (x: number) => Math.round(x * 10) / 10;
/** Kolik paliva je po ruce. K benzínu patří zbytek v nádrži a pálenka, když ji umíš. */
export const palivo = (i: string, a?: Auto | null) =>
  i === 'kanystr' ? d1(poRuce(i) + (a?.nad || 0) + (um('varPalenka') ? poRuce('vodka') / 5 : 0)) : poRuce(i);
export function spalPalivo(i: string, n: number, a?: Auto | null) {
  if (i !== 'kanystr') return zPoRuky(i, Math.min(n, poRuce(i)));
  n = d1(n - (a?.nad || 0));
  if (a) a.nad = Math.max(0, -n);
  if (n <= 0) return;
  const k = Math.min(Math.ceil(n), poRuce(i));
  zPoRuky(i, k);
  if (a && k > n) a.nad = d1(k - n);
  if (n > k && um('varPalenka')) zPoRuky('vodka', Math.min(Math.ceil((n - k) * 5), poRuce('vodka')));
}
/** Kolik ujede na kanystr nebo kolik spálí na sto kilometrů, slovy. */
export const spotreba = (t: string, up: string[] = []): [string, string, string, string] => {
  const p = AUT[t].pali;
  if (!p) return ['fuel', 'palivo', 'žádné', 'Šlapeš sám.'];
  const n = p[1] * palivoV() * naftaV() * (up.includes('nadrz') ? 0.67 : 1);
  return p[0] === 'kanystr'
    ? ['fuel', 'na kanystr', Math.round(10 / n) * 10 + ' km', 'Jezdí na benzín. Co nedohoří, zůstane v nádrži.']
    : [
        { uhli: 'uhli', maso: 'meat' }[p[0]] || 'fuel',
        'na 100 km',
        `${n < 10 && n % 1 ? n.toFixed(1).replace('.', ',') : Math.round(n)} ${{ ropa: 'nafty', uhli: 'uhlí', maso: 'maso' }[p[0]]}`,
        { ropa: 'Jezdí na naftu.', uhli: 'Topí se uhlím.', maso: 'Psi chtějí maso.' }[p[0]] || ''
      ];
};
/** Palivo, které na cestu chybí, jde koupit rovnou z mapy, když je ve městě trh. */
export function dokupit(G: Hra, c: Cesta): { i: string; n: number; cena: number } | null {
  if (!c.pal || !c.auto || c.pal[2] >= c.pal[1] || !it({ i: c.pal[0], n: 1 }).zb) return null;
  if (trhZavren() || !G.city.spots.some(s => s.t === 'trh')) return null;
  const i = c.pal[0],
    n = Math.ceil(d1(c.pal[1] - c.pal[2]));
  return naSklade(i) >= n && vejde(c.auto.id, i) >= n ? { i, n, cena: Math.ceil(cenaKoupe(i, n)) } : null;
}
/** Cena nákladu, který je vidět: dvojité dno půlku schová. */
export const naOcich = (a: Auto | null | undefined) => {
  const k = a?.up.includes('skrys') ? 0.5 : 1;
  return [...(a?.nak || [])].reduce((x, s) => x + val(s) * k, 0) + S.inv.reduce((x, s) => x + val(s), 0);
};
/** Čím se dá jet: nohy a všechno, co tu stojí. */
export const cim = (): (Auto | null)[] => [null, ...autaTu().filter(a => !a.trasa)];
/** Co s tělem udělá cesta: jídlo, zima, únava. Vrátí, kolik by ubylo zdraví. */
export function dopad(c: Cesta): { hp: number; food: number; warm: number; nrg: number } {
  const chyb = c.jidlo ? clamp(1 - c.mam / c.jidlo, 0, 1) : 0,
    hlad = chyb * c.den * 26,
    mrz = c.zima > 0 ? Math.min(c.den, 6) * c.zima * 0.85 : 0;
  return {
    hp: Math.round(Math.max(0, hlad - 14) + Math.max(0, mrz - 12)),
    food: Math.round(clamp(72 - chyb * 62 * Math.min(1, c.den), 5, 80)),
    warm: Math.round(clamp(72 - c.zima * 3.2 * Math.min(1, c.den * 1.6), 4, 80)),
    nrg: Math.round(clamp(c.auto ? 74 - c.den * 5 : 62 - c.den * 6, 18, 80))
  };
}
/** Zaplatí cestu a odečte opotřebení. Volá se při výjezdu. */
export function zaplatCestu(G: Hra, c: Cesta) {
  if (c.pal) spalPalivo(c.pal[0], c.pal[1], c.auto);
  let n = Math.min(c.jidlo, c.mam);
  const L = [S.inv, ...(c.auto ? [c.auto.nak] : []), S.store];
  // nejdřív to nejlevnější, konzervy a dobroty zůstanou
  const f = L.flatMap(l => l.filter(s => it(s).food).map(s => [l, s] as const)).sort((a, b) => it(a[1]).val - it(b[1]).val);
  for (const [l, s] of f) {
    if (n <= 0) break;
    const m = Math.min(n, s.n);
    take(l, s, m);
    n -= m;
  }
  const t = dopad(c);
  S.hp = clamp(S.hp - t.hp, 1, maxHp());
  // jídlo na cestu je jídlo na dny; krátká jízda nikoho nenasytí
  S.food = c.jidlo || c.den >= 0.5 ? Math.max(t.food, 0) : clamp(S.food - c.den * 60, 0, 100);
  S.water = clamp(c.den < 0.5 ? S.water - c.den * 70 : 62, 8, 100);
  S.warm = c.den < 0.4 ? clamp(S.warm - c.zima * 1.2, 4, 100) : t.warm;
  S.nrg = c.den < 0.4 ? clamp(S.nrg - c.den * (c.auto ? 25 : 70), 5, 100) : t.nrg;
  if (c.zima > 8 && R.ch(Math.min(0.75, (c.zima / 40) * nemocV()))) dejUc('nachlaz', 2880);
  if (c.auto) {
    const w = (c.km / 100) * (stavCest(S.city, c.kam) === 'sucho' ? 0.8 : 1.15) * (1 - S.dov.riz / 260) * (c.auto.t === 'kolo' ? 1.4 : 1);
    c.auto.st = clamp(c.auto.st - w, 2, 100);
    // učí i dlouhá cesta, ale jednou jízdou se mistrem nestaneš
    for (let k = 0; k < Math.min(6, 1 + c.km / 250); k++) cvic('riz', 25 + Math.min(60, c.km / 25), 'cesta' + dayN());
    stat('kmAuto', c.km);
  } else if (c.km > 40) cvic('riz', 8, 'pesky');
  stat('km', c.km);
  void G;
}

// ——— auta: koupit, opravit, vylepšit ———
let citac = 0;
export const novaIdA = () => 'a' + S.t.toString(36) + (citac++).toString(36) + Math.floor(R() * 1296).toString(36);
export const dilny: Record<string, number> = { kolo: 3, sane: 3, ural: 8, ziguli: 12, uaz: 16, zil: 24, kamaz: 32, vlak: 70, lod: 60, an2: 44 };
const zeleza = () => {
  const k = ZBI.kov;
  return k === undefined ? 1 : Math.pow(svaz().m[IX[kMestu(S.city)] * MZ + k] || 1, 0.25);
};
export const cenaAuta = (t: string, st: number, up: string[] = []) =>
  Math.round(
    AUT[t].cena * (0.3 + 0.7 * (st / 100)) * zeleza() + up.reduce((a, u) => a + VYL[u].c.reduce((b, [i, n]) => b + it(i).val * n, 0) * 0.6, 0)
  );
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
    pop = m.pop + (S.svit?.[m.id] ? 1 : 0) - (jeMale(m.id) ? 0.5 : 0),
    L = AUTA.filter(
      a =>
        a.od <= pop &&
        (a.kudy !== 'koleje' || naTrati(m.id)) &&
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
    if ((S.koupA || []).includes(id)) continue;
    const vada = r.ch(0.3) ? Math.round(12 + r() * 18) : 0;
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
  if (!plat(n.cena)) return 'Málo peněz';
  (S.koupA ||= []).push(n.id);
  if (S.koupA.length > 60) S.koupA.splice(0, 20);
  const a: Auto = { id: novaIdA(), t: n.t, kde: S.city, st: n.st - (n.vada || 0), nak: [], up: [...n.up] };
  // na dojetí domů v nádrži něco nechají
  if (AUT[n.t].pali?.[0] === 'kanystr') a.nad = 0.5;
  (S.auta ||= []).push(a);
  cvic('obc', 40, 'auto');
  stat('auta');
  zapis(AUT[n.t].ic, `${AUT[n.t].cs} je tvoje. ${misto(S.city)!.cs}`);
  return n.vada ? 'vada' : 'ok';
}
export const vykupAuta = (a: Auto) => Math.round((cenaAuta(a.t, a.st, a.up) * (a.bp ? 0.09 : 0.72 - prirazka() / 2)) / 5) * 5;
export function prodejAuto(a: Auto): boolean {
  if (a.nak.length) return false;
  pripis(vykupAuta(a));
  S.auta = S.auta!.filter(x => x !== a);
  cvic('obc', 30, 'auto');
  return true;
}
/** Vrak: co k opravě chybí. S lanem si ho odtáhneš, doma stačí půlka dílů. */
/** Bydlím v tom městě? Tam mám dílnu a nářadí po ruce. */
const bydlim = (id: string) => (S.cities[id]?.base.b ?? -1) >= 0;
export function cenaVraku(a: Auto): [string, number][] {
  const k = (um('mecLevne') ? 0.5 : 1) * (um('rizVlek') && bydlim(a.kde) ? 0.6 : 1);
  return (AUT[a.t].vrak || ([['soucastky', dilny[a.t]]] as [string, number][])).map(([i, n]) => [i, Math.max(1, Math.ceil(n * k))]);
}
export function opravVrak(G: Hra, a: Auto): string {
  for (const [i, n] of cenaVraku(a)) if (poRuce(i) < n) return `Chybí ${it(i).cs.toLowerCase()}`;
  for (const [i, n] of cenaVraku(a)) zPoRuky(i, n);
  delete a.vrak;
  delete a.vlek;
  a.st = Math.round(clamp(46 + S.dov.mec * 0.4, 46, 92));
  G.pass(360);
  cvic('mec', 70, 'vrak');
  cvic('riz', 30, 'vrak');
  stat('vraky');
  zapis(AUT[a.t].ic, `${AUT[a.t].cs} zase jede`);
  return 'ok';
}
/** Oprava: kolik součástek chce do plného stavu. */
export const cenaOpravy = (a: Auto) => Math.max(1, Math.ceil(((100 - a.st) / 100) * dilny[a.t] * (um('mecLevne') ? 0.5 : 1)));
export function opravAuto(G: Hra, a: Auto): string {
  if (a.st > 97) return 'Jede jako nové';
  const strop = Math.min(100, 82 + S.dov.mec * 0.4);
  if (a.st >= strop - 0.5) return 'Líp to neumíš';
  const n = cenaOpravy(a),
    m = Math.min(n, poRuce('soucastky'));
  if (!m) return 'Chybí součástky';
  zPoRuky('soucastky', m);
  a.st = clamp(a.st + ((100 - a.st) * m) / n, 0, strop);
  G.pass(20 + m * 12);
  cvic('mec', 40, 'auto');
  return 'ok';
}
export const vylPro = (a: Auto): VylD[] => Object.values(VYL).filter(v => !v.ne?.includes(a.t) && !a.up.includes(v.id));
export function vylepsiAuto(G: Hra, a: Auto, v: VylD): string {
  if (a.up.length >= 3) return 'Víc než tři se tam nevejde';
  for (const [i, n] of v.c) if (poRuce(i) < n) return `Chybí ${it(i).cs.toLowerCase()}`;
  for (const [i, n] of v.c) zPoRuky(i, n);
  a.up.push(v.id);
  G.pass(180);
  cvic('mec', 55, 'autoup');
  return 'ok';
}
/** Vraky stojící ve městě: v prvním vždycky jeden, jinde jak kde. */
export function vrakyTu(): Auto[] {
  const c = cityS();
  if (!c.vraky) {
    c.vraky = 1;
    const r = rng(hash('vrak' + c.seed)),
      m = misto(c.id)!,
      L =
        c.seed === S.seed
          ? ['ural', 'ziguli']
          : jeMale(c.id)
            ? (m as Male).typ === 'konvoj'
              ? ['zil', 'uaz']
              : r.ch(0.3)
                ? ['ural']
                : []
            : r.ch(0.55)
              ? [r.pick(['ziguli', 'uaz', m.pop > 2 ? 'zil' : 'ural'])]
              : [];
    for (const t of L) (S.auta ||= []).push({ id: novaIdA(), t, kde: c.id, st: 5, nak: [], up: [], vrak: 1 });
  }
  return ((S.auta || []) as Auto[]).filter(a => a.vrak && a.kde === c.id);
}
/** Přesune auto a s ním vrak na laně. Doma se vrak odpojí, jinde jede příště dál. Vrátí zprávu o něm. */
export function presunAuto(c: Cesta): string | undefined {
  if (!c.auto) return;
  const a = naLane(c.auto, c.auto.kde);
  c.auto.kde = c.kam;
  if (!a) return;
  a.kde = c.kam;
  if (!bydlim(c.kam)) return;
  delete a.vlek;
  return `${AUT[a.t].cs} je doma. Tady ho spravíš za míň dílů`;
}
export const vezeCo = (a: Auto) => a.nak.reduce((x, s) => x + objem(s.i) * s.n, 0);
export { cenaKoupe, CITIES, MESTO };

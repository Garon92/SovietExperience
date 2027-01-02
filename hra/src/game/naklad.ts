// Náklad: odkud se dá do vlaku nebo auta nakládat, na jak dlouho mu stačí zásoby a co se doma vyloží jedním klikem.
import {
  HLAD_ZA_MIN,
  JEN_RUKOU,
  S,
  add,
  cityS,
  clamp,
  has,
  hladK,
  hladV,
  it,
  jeZam,
  mod,
  kusy,
  radsiNe,
  skafV,
  svoje,
  um,
  kPraci,
  type St,
  spend
} from '../core/state';
import { mn } from '../core/rod';
import { AUT } from '../data/auta';
import { nejV, VAG } from '../data/vagony';
import { ITEMS, SYROVE, sytiSyrove, sytiVarene } from '../data/items';
import { odVlaku } from '../data/mista';
import { kmZaDen, lahvi, naKm, POLEN, REZERVA } from './doprava';
import { autoJm, kamy, nadNechane, nakladK, nespaleno, objem, presunVec, skladMesta, volnoNa, type Auto, type Kam } from './obchod';
import { bezCizich, drzi, kPrevozu, svych, vlastnich } from './dvory';
import { porceLidi } from './domov';
import { maDomov } from './svet';
import { HORI } from './stanice';
import { vezmeSi } from './pouziti';
import { JIST } from './paluba';

/** Pod jakým jménem místa má vlak nebo auto svůj náklad: když je hráč uvnitř, je to jeho sklad. */
export const nakK = (a: Auto): Kam => (S.vlak && a.nak === S.store ? 'sklad' : a.id);
/** Je to vozidlo zrovna tam, kde hráč? Jen tehdy se do něj dá nakládat. */
export const jeTu = (a: Auto) => a.nak === S.store || (a.kde === odVlaku(S.city) && !a.trasa && !a.vrak);
/** Odkud a kam se s nákladem dá: sklad, batoh a ostatní vozidla, co tu stojí. */
export function vedleN(a: Auto): Kam[] {
  const K = kamy().filter(k => k !== nakK(a) && nakladK(k) !== a.nak);
  return [...K.filter(k => k === 'sklad' || k === 'mesto'), ...K.filter(k => k !== 'sklad' && k !== 'mesto')];
}
/** Sklad, do kterého se tu dá vyložit; prázdné = hráč tu nebydlí. */
export const skladTu = (a: Auto): Kam | '' =>
  a.nak === S.store ? (skladMesta() ? 'mesto' : '') : maDomov(cityS()) && a.kde === S.city ? 'sklad' : '';
/** Čím se topí nebo jezdí, i s tím, co palivo zastoupí: kolik kusů je jedna jednotka. Stejně to počítá plán cesty. */
const palivaV = (a: Auto): [string, number][] => {
  const i = AUT[a.t].pali?.[0];
  if (!i) return [];
  return [[i, 1], ...((i === 'uhli' ? [['drevo', POLEN]] : i === 'kanystr' && um('varPalenka') ? [['vodka', 5]] : []) as [string, number][])];
};
/** Čím stroj jezdí, kolik toho veze a kam s tím dojede; null = nic nepotřebuje. */
export function palivoVe(a: Auto): { i: string; n: number; km: number; bez: string } | null {
  const [p] = palivaV(a);
  if (!p) return null;
  return {
    i: p[0],
    n: a.nak.reduce((n, s) => n + (s.i === p[0] ? s.n : 0), 0),
    km: vydrzi(a, 'pal'),
    bez: 'bez ' + ({ uhli: 'uhlí', ropa: 'nafty', kanystr: 'benzínu', maso: 'masa' }[p[0]] || 'paliva')
  };
}
/** Dá se tohle vzít na cestu? Zamčené jídlo ne, ani když ho žerou psi. Z batohu nejde samo nic zamčeného; rukou ano. */
const jdeVzit = (s: St, k?: Kam) => !svoje(s) && !((it(s).food || k === 'batoh') && jeZam(s));
const kolik = (L: St[], i: string, k?: Kam) => L.reduce((n, s) => n + (s.i === i && jdeVzit(s, k) ? s.n : 0), 0);
/** Co je na cestu a doma se nevykládá: palivo do stroje, jídlo a co má hráč zamčené. */
const naCestuV = (a: Auto, s: St) => !!it(s).food || palivaV(a).some(q => q[0] === s.i) || jeZam(s) || svoje(s);
/**
 * Co se doma vyloží a kolik z které hromádky. Čemu hráč určil stálou zásobu, z toho odejde jen přebytek, ať je to palivo, nebo hřebíky.
 * Svěřený náklad jede dál: kdyby zůstal doma, zákazník by ho nedostal.
 */
function kVylozeni(a: Auto): [St, number][] {
  const zb: Record<string, number> = {};
  return a.nak.flatMap((s): [St, number][] => {
    const m = mit(a, s.i);
    if (jeZam(s) || svoje(s) || (!m && naCestuV(a, s))) return [];
    zb[s.i] ??= Math.max(0, svych(a.nak, s.i) - m);
    const n = Math.min(s.n, zb[s.i]);
    zb[s.i] -= n;
    return n > 0 ? [[s, n]] : [];
  });
}
/** Co by vykládka udělala: věc, kolik jí půjde do skladu a kolik zůstane ve voze. Napřed to, čemu hráč určil zásobu: tam jde pryč i palivo a jídlo. */
export function planVylozeni(a: Auto): { i: string; jde: number; zustane: number }[] {
  const M = new Map<string, number>();
  for (const [s, n] of skladTu(a) ? kVylozeni(a) : []) M.set(s.i, (M.get(s.i) || 0) + n);
  return [...M]
    .map(([i, jde]) => ({ i, jde, zustane: a.nak.reduce((n, s) => n + (s.i === i ? s.n : 0), 0) - jde }))
    .sort((x, y) => +!!mit(a, y.i) - +!!mit(a, x.i) || y.jde - x.jde);
}
/** Kam to dojede po vykládce; null = na palivo se nesáhne. */
export function kmPoVylozeni(a: Auto): number | null {
  const P = planVylozeni(a);
  if (!P.some(q => palivaV(a).some(p => p[0] === q.i))) return null;
  const zkus = { ...a, nak: a.nak.map(s => ({ ...s })) } as Auto;
  for (const q of P) spend([zkus.nak], q.i, q.jde);
  return vydrzi(zkus, 'pal');
}
/** Vyloží do skladu všechno, nebo jen to, co není na cestu. Vrátí, kolik kusů. */
export function vyloz(a: Auto, vse = false): number {
  const kam = skladTu(a);
  if (!kam || S.vlak?.j) return 0;
  let n = 0;
  for (const [s, k] of vse ? a.nak.map((s): [St, number] => [s, s.n]) : kVylozeni(a)) n += presunVec(nakK(a), kam, s, k);
  return n;
}
/** Kolik kusů by se vyložilo. */
export const kVylozeniN = (a: Auto) => (skladTu(a) ? kVylozeni(a).reduce((n, q) => n + q[1], 0) : 0);

// ——— stálé zásoby ———
/** Nejvíc kusů jedné věci, které se dají nastavit. */
export const MIT_MAX = 9999;
/** Kolik kusů téhle věci má vozidlo vždycky vézt; 0 = hráč nic neurčil. */
export const mit = (a: Auto, i: string) => a.mit?.[i] || 0;
export function nastavMit(a: Auto, i: string, n: number) {
  const M = { ...a.mit };
  n = Math.max(0, Math.min(MIT_MAX, Math.round(n) || 0));
  if (n) M[i] = n;
  else delete M[i];
  if (Object.keys(M).length) a.mit = M;
  else delete a.mit;
}
/** Dá se téhle věci určit stálá zásoba? Výbava, památky a to, co je v každém kusu jiné, ne. */
export const jdeMit = (s: St) => !it(s).slot && !svoje(s) && !JEN_RUKOU.has(s.i) && s.i !== 'dopis';
/** Co vozidlu do stálých zásob chybí. Svěřený náklad se do nich nepočítá. */
export const chybiMit = (a: Auto): [string, number][] =>
  Object.entries(a.mit || {}).flatMap(([i, n]): [string, number][] => (svych(a.nak, i) < n ? [[i, n - svych(a.nak, i)]] : []));
/** Kolik kusů by se teď z domova dalo vzít. Na to, co si tam hráč nechává, se nesahá. */
export const domaNaMit = (a: Auto, i: string) => (skladTu(a) ? kPrevozu(odVlaku(S.city), i) : 0);
/**
 * Co by doplnění teď udělalo: kolik čeho chybí, kolik je doma a kolik se toho opravdu naloží. Místo ubývá, jak se nakládá,
 * proto jde napřed palivo, pak jídlo a potom ostatní tak, jak je má hráč v seznamu.
 */
export function planMit(a: Auto): { i: string; chybi: number; doma: number; jde: number }[] {
  const poradi = (i: string) => (palivaV(a)[0]?.[0] === i ? 0 : ITEMS[i]?.food ? 1 : 2),
    zkus = { ...a, nak: a.nak.map(s => ({ ...s })) } as Auto;
  return chybiMit(a)
    .sort((x, y) => poradi(x[0]) - poradi(y[0]))
    .map(([i, chybi]) => {
      const doma = domaNaMit(a, i),
        jde = Math.max(0, Math.min(chybi, doma, Math.floor(volnoNa(zkus, i) / objem(i) + 1e-6)));
      if (jde) add(zkus.nak, kusy(i, jde));
      return { i, chybi, doma, jde };
    });
}
/** Doplní stálé zásoby ze skladu. Vrátí, co přibylo, co doma není a co by doma bylo, ale nevejde se to. */
export function doplnMit(a: Auto): { L: [string, number][]; chybi: [string, number][]; plno: [string, number][] } {
  const kam = skladTu(a),
    L: [string, number][] = [];
  if (kam && !S.vlak?.j)
    for (const { i, jde } of planMit(a)) {
      let zb = jde;
      for (const s of [...nakladK(kam)]) if (zb > 0 && s.i === i && !svoje(s)) zb -= presunVec(kam, nakK(a), s, zb);
      if (jde > zb) L.push([i, jde - zb]);
    }
  const zbylo = chybiMit(a),
    jeDoma = ([i]: [string, number]) => domaNaMit(a, i) > 0;
  return { L, chybi: zbylo.filter(q => !jeDoma(q)), plno: zbylo.filter(jeDoma) };
}
/** Co doplnění udělalo, jednou větou. Prázdné = nic. `vse` = říct i to, co se nedoplnilo. */
export function rekniMit(a: Auto, r: ReturnType<typeof doplnMit>, vse = true): string {
  const sez = (L: [string, number][]) =>
      L.slice(0, 4)
        .map(([i, n]) => `${it(i).cs.toLowerCase()} ${n}×`)
        .join(', ') + (L.length > 4 ? ` a ${mn(L.length - 4, 'další', 'další', 'dalších')}` : ''),
    o = [
      r.L.length ? 'naloženo: ' + sez(r.L) : '',
      vse && r.plno.length ? 'nevešlo se: ' + sez(r.plno) : '',
      vse && r.chybi.length ? 'doma chybí: ' + sez(r.chybi) : ''
    ].filter(Boolean);
  return o.length ? `${autoJm(a)}, ${o.join('. ').replace(/\. ./g, x => x.toUpperCase())}` : '';
}
/** Dá se téhle voze teď doplnit, co má vozit vždycky? */
const jdeDoplnit = (a?: Auto | null): a is Auto => !!a?.mit && !a.trasa && !a.vrak && !a.dil && !S.vlak?.j && !!skladTu(a);
/** Doma se doplní vůz, kterým se přijelo, a před cestou ten, kterým se pojede. Ostatní nechají zásoby na něj. */
export const doplnVuz = (a?: Auto | null, vse = true): string => (jdeDoplnit(a) ? rekniMit(a, doplnMit(a), vse) : '');
/** Co se do vozu doloží, až se s ním vyrazí. */
export const dolozi = (a?: Auto | null): [string, number][] =>
  jdeDoplnit(a) ? planMit(a).flatMap(({ i, jde }): [string, number][] => (jde ? [[i, jde]] : [])) : [];
/** Spočítá `f`, jako by vůz už měl stálé zásoby doplněné, a všechno vrátí, jak bylo. Kdo se jen dívá do mapy, ten nic nenakládá. */
export function sDolozenym<T>(a: Auto | null | undefined, f: () => T): T {
  if (!jdeDoplnit(a) || !dolozi(a).length) return f();
  const pred = [nakladK(skladTu(a) as Kam), a.nak].map(L => ({ L, veci: L.map(s => ({ s, o: { ...s } })) }));
  doplnMit(a);
  try {
    return f();
  } finally {
    for (const { L, veci } of pred) {
      L.length = 0;
      for (const { s, o } of veci) L.push(Object.assign(s, o));
    }
  }
}

// ——— zásoby na cestu ———
export type Zasoba = 'pal' | 'jidlo' | 'trat';
/** Materiál na sto kilometrů rozbité trati tak, jak by ho chtěl skutečný úsek. */
export const NA_TRAT: [string, number][] = [
  ['ocel', 5],
  ['prkna', 9.1],
  ['hrebiky', 9.1]
];
/** Za kolik strávníků je hráč s partou: střídmý je za půl a kuchař všem kolem ušetří třetinu, stejně jako doma i na výpravě. */
export const strav = () => mojePorce() + porceLidi(S.parta);
/** Kolik porcí místo jedné stačí hráči: koho jídlo víc zasytí, ten ho i cestou sní míň. */
const mojePorce = () => skafV() / (1 + mod('jidlo') / 100);
/** O kolik procent míň toho cestou padne, protože jede někdo střídmý nebo kuchař. */
export const setriParta = () => (S.parta.length ? Math.round((1 - strav() / (S.parta.length + mojePorce())) * 100) : 0);
/** Kolik porcí za den sní hráč s partou. */
export const porciZaDen = (a?: Auto) => (2 * strav() * hladK() * (um('varCesta') ? 0.5 : 1)) / (1 + nejV(a?.vag, 'syti') / 100);
/** Tak dlouho musí kamna ještě hořet, aby se na nich stihlo uvařit, co se cestou sní. */
const DOHORI = 60;
/** Dá se ve vlaku vařit? Chce to vagon s kamny, a buď v nich ještě hoří, nebo je co přiložit. `spali` = co si při rozjezdu vezme lokomotiva, `pribyde` = co se ještě naloží. */
export const variVlak = (a: Auto, spali: [string, number][] = [], pribyde: [string, number][] = []) => {
  const n = (L: [string, number][], i: string) => L.reduce((x, q) => x + (q[0] === i ? q[1] : 0), 0);
  return (
    (a.vag || []).some(v => VAG[v]?.st?.kamna) &&
    ((a.ves?.topi || 0) - S.t >= DOHORI ||
      Object.keys(HORI).some(i => svych(a.nak, i) + (jeTu(a) ? svych(S.inv, i) : 0) + n(pribyde, i) - n(spali, i) > 0))
  );
};
/** Sní se tohle cestou samo? Ve vlaku nic syrového, když není čím zatopit: to by leželo v nákladu a lidé hladověli. */
export const sniSe = (a: Auto, s: St, vari?: boolean) =>
  AUT[a.t].kudy === 'koleje' ? vezmeSi(s, vari ?? variVlak(a)) : !!it(s).food && !jeZam(s) && !radsiNe(s);
/** Kolik kusů jídla veze vlak jen syrových: samo se nesní, uvařit nebo sníst ručně jde. */
export const syroveV = (a: Auto) => a.nak.reduce((n, s) => n + (SYROVE.has(s.i) && !jeZam(s) && !sniSe(a, s) ? s.n : 0), 0);
/** Kolik hladu tenhle kus na palubě zažene. Hráč si bere, až když má hlad, a co je nad plný žaludek, to se ztratí. */
const nasyti = (a: Auto, s: St, vari: boolean) =>
  Math.min(
    100 - JIST,
    (s.i === 'esus' ? +(s.u?.[1] || 38) : it(s).food || 0) *
      (SYROVE.has(s.i) ? (vari ? sytiVarene : sytiSyrove) : 1) *
      (1 + mod('jidlo') / 100) *
      (1 + nejV(a.vag, 'syti') / 100)
  );
/** Co tahá psí spřežení a zároveň se to dá jíst: z téhle hromady berou napřed psi. Jinak prázdné. */
export const krmivo = (a: Auto): string => {
  const i = AUT[a.t].pali?.[0];
  return i && ITEMS[i].food ? i : '';
};
/** Kolik krmení padne za jeden den jízdy. */
export const krmivaZaDen = (a: Auto) => (krmivo(a) ? naKm(a) * kmZaDen(a) : 0);
/** Na kolik dní jízdy je jídlo na saních: napřed se nažerou psi, a teprve co zbude, jí lidé. */
function dniNaSanich(a: Auto, L: St[]): number {
  const k = krmivo(a),
    krm = L.reduce((n, s) => n + (s.i === k ? s.n : 0), 0),
    jine = L.reduce((n, s) => n + s.n, 0) - krm,
    psi = krmivaZaDen(a),
    lidi = porciZaDen(a);
  // dokud maso stačí psům na celou cestu, jí z něj všichni; když ne, zbude lidem jen to ostatní
  return Math.max(jine / lidi, Math.min((jine + krm) / (lidi + psi), krm / Math.max(1e-9, psi)));
}
/**
 * Na kolik dní to jídlo opravdu je. Po mapě padnou na každého dvě porce denně. Kdo ale jede uvnitř vlaku, jí podle hladu:
 * šest cibulí nejsou tři dny. Platí to horší z obojího, ať se jede kterýmkoliv způsobem.
 */
function dniJidla(a: Auto, L: St[]): number {
  const mapa = krmivo(a) ? dniNaSanich(a, L) : L.reduce((n, s) => n + s.n, 0) / porciZaDen(a);
  if (AUT[a.t].kudy !== 'koleje') return mapa;
  const vari = variVlak(a),
    // snídaně party se počítá na kusy
    parta = porceLidi(S.parta) / (1 + nejV(a.vag, 'syti') / 100),
    hlad = 1440 * HLAD_ZA_MIN * hladK() * hladV() * (um('varCesta') ? 0.5 : 1),
    Z = L.map(s => ({ n: s.n, f: nasyti(a, s, vari), val: it(s).val })),
    rano = [...Z].sort((x, y) => x.val - y.val),
    hrac = Z.filter(q => q.f > 0).sort((x, y) => x.val / x.f - y.val / y.f);
  for (let d = 0; d < mapa; d++) {
    let p = parta,
      h = hlad;
    for (const q of rano) {
      const m = Math.min(q.n, p);
      q.n -= m;
      p -= m;
    }
    for (const q of hrac) {
      const m = Math.min(q.n, h / q.f);
      q.n -= m;
      h -= m * q.f;
    }
    const chybi = Math.max(parta ? p / parta : 0, h / hlad);
    if (chybi > 1e-6) return Math.min(mapa, d + 1 - chybi);
  }
  return mapa;
}
/** Na jak dlouho stačí, co vlak veze: palivo a trať v kilometrech, jídlo ve dnech. */
export function vydrzi(a: Auto, z: Zasoba): number {
  if (z === 'pal') {
    const P = palivaV(a);
    if (!P.length) return Infinity;
    const n = P.reduce((x, [i, k]) => x + kolik(a.nak, i) / k, P[0][0] === 'kanystr' ? a.nad || 0 : 0);
    return n / Math.max(1e-6, naKm(a));
  }
  if (z === 'jidlo')
    return dniJidla(
      a,
      bezCizich(a.nak).filter(s => sniSe(a, s))
    );
  return Math.min(...NA_TRAT.map(([i, n]) => naTrat(a, i) / n)) * 100;
}
/** Kolejnice vydá za tolik ocelí. */
const KOLEJ = 5,
  /** víc kolejnic se najednou nenakládá: na sto kilometrů stačí jedna */ KOLEJI = 2;
/** Kolik toho na opravu trati ve vlaku je. Ocel, kterou vlak veze zákazníkovi, do kolejí nepřijde, tak se ani nepočítá. */
const naTrat = (a: Auto, i: string) => kPraci(a.nak, i) + (i === 'ocel' ? kPraci(a.nak, 'kolej') * KOLEJ : 0);
/**
 * Odkud se doplňuje: ze skladu a z ostatních vozidel. Do batohu se sahá, jen když nic jiného není,
 * nebo když ho má hráč vedle nákladu otevřený: pak z něj jde, co jinde chybí.
 */
const zdrojeD = (a: Auto, batoh: boolean): Kam[] => {
  const K = vedleN(a),
    bez = K.filter(k => k !== 'batoh');
  return !bez.length ? K : batoh ? [...bez, 'batoh'] : bez;
};
/** Leží to, čím by se dalo doplnit, jen v batohu? */
export const jenVBatohu = (a: Auto, z: Zasoba) => davkaZ(a, z).every(q => !q[2]) && davkaZ(a, z, true).some(q => q[2] > 0);
/** Co se jedním doplněním přidá a kolik toho je mimo vlak po ruce. `batoh` = smí se sáhnout i do něj. */
export function davkaZ(a: Auto, z: Zasoba, batoh = false): [i: string, chce: number, je: number][] {
  const mimo = (i: string) => zdrojeD(a, batoh).reduce((n, k) => n + kolik(nakladK(k), i, k), 0);
  if (z === 'pal') {
    const [p, nahr] = palivaV(a);
    if (!p) return [];
    const n = Math.max(1, Math.ceil(REZERVA * naKm(a))),
      je = mimo(p[0]),
      jine = nahr ? mimo(nahr[0]) : 0;
    // na co pravé palivo nestačí, to doplní, co ho zastoupí
    return [
      [p[0], n, je],
      ...(je < n && jine ? [[nahr[0], nahr[0] === 'vodka' ? lahvi(n - je) : (n - je) * nahr[1], jine] as [string, number, number]] : [])
    ];
  }
  if (z === 'trat') {
    const ted = vydrzi(a, 'trat'),
      M = Object.fromEntries(['kolej', ...NA_TRAT.map(q => q[0])].map(i => [i, mimo(i)])),
      // co už ve vlaku přebývá, to se znovu nenakládá: přidá se jen to, co na dalších `km` kilometrů chybí
      na = (km: number, kolej = M.kolej) =>
        NA_TRAT.flatMap(([i, n]): [string, number, number][] => {
          const chce = Math.ceil((n * (ted + km)) / 100 - naTrat(a, i) - 1e-6);
          if (chce <= 0) return [];
          const kol = i === 'ocel' ? kolej : 0,
            dvou = Math.ceil(chce / KOLEJ),
            zb = chce - Math.min(kol, dvou) * KOLEJ;
          return [
            ...(kol ? [['kolej', Math.min(kol, dvou), M.kolej] as [string, number, number]] : []),
            ...(zb > 0 ? [[i, zb, M[i]] as [string, number, number]] : [])
          ];
        }),
      jde = (D: [string, number, number][]) => D.every(q => q[1] <= q[2]) && vejdeZ(a, D).every((n, i) => n === D[i][1]);
    // když na celých sto kilometrů není místo nebo materiál, vezme se od všeho tolik, aby to spolu vydalo co nejdál
    // hotová kolejnice ušetří ocel, ale je neskladná: kde není místo, jede radši ocel
    for (let km = 100; km > 0; km--)
      for (let kol = Math.min(M.kolej, KOLEJI); kol >= 0; kol--) {
        const D = na(km, kol);
        if (D.length && jde(D)) return D;
      }
    return na(100);
  }
  return [
    [
      '',
      jidloNa(a, batoh).L.reduce((q, x) => q + x[2], 0),
      zdrojeD(a, batoh).reduce((q, k) => q + bezCizich(nakladK(k)).reduce((x, s) => x + (sniSe(a, s) ? s.n : 0), 0), 0)
    ]
  ];
}
/** Na kolik dní se jedním doplněním jídlo přidá. */
const DNI = 3;
/**
 * Co se na další tři dny naloží: odkud, co a kolik. Do vlaku jde napřed to, co za svou cenu nejvíc zasytí, protože v tom pořadí se tam i jí;
 * do auta to nejlevnější, tam se počítá na porce. Když se levné a neskladné jídlo na tři dny nevejde, nechá se doma a vezme se to, co
 * z téhož místa vystačí déle. `dni` = na jak dlouho to pak je, `plno` = víc už by se nevešlo.
 */
export function jidloNa(a: Auto, batoh = false): { L: Beru[]; dni: number; plno: boolean } {
  const vlak = AUT[a.t].kudy === 'koleje',
    vari = variVlak(a),
    bere = (s: St) => sniSe(a, s),
    cena = (s: St) => it(s).val / (vlak ? Math.max(1, nasyti(a, s, vari)) : 1),
    ma = bezCizich(a.nak).filter(bere),
    cil = dniJidla(a, ma) + DNI,
    nej = vyberJidlo(a, batoh, ma, cil, bere, cena);
  if (!nej.plno) return nej;
  // nevešlo se to: postupně se vynechává, co z jedné bedny nasytí nejmíň
  const Z = zdrojeD(a, batoh).flatMap(k => bezCizich(nakladK(k)).filter(bere));
  let L = nej;
  for (const hustota of [(s: St) => 1 / objem(s.i), ...(vlak ? [(s: St) => nasyti(a, s, vari) / objem(s.i)] : [])])
    for (const h of [...new Set(Z.map(hustota))].sort((x, y) => x - y).slice(1)) {
      const q = vyberJidlo(a, batoh, ma, cil, s => bere(s) && hustota(s) >= h, cena);
      if (q.dni > L.dni + 1e-6) L = q;
      if (!q.plno) break;
    }
  return L;
}
/** Jeden pokus: od nejlevnějšího, dokud nejsou tři dny, nebo dokud je místo. */
function vyberJidlo(a: Auto, batoh: boolean, mam: St[], cil: number, bere: (s: St) => boolean, cena: (s: St) => number) {
  const ma = [...mam],
    L: Beru[] = [];
  let misto = Math.max(0, volnoNa(a, '') - (a.nak === S.store ? nespaleno() : 0)),
    plno = false;
  for (const [k, s, je, rez] of zdrojeD(a, batoh)
    .flatMap(k => {
      const l = nakladK(k),
        v = vlastnich(l),
        // kolik od každého jídla tam přebývá nad to, co si tam hráč nechává
        pres: Record<string, number> = {};
      return l.flatMap((s): Beru[] => {
        if (v(s) <= 0 || !bere(s)) return [];
        const n = clamp((pres[s.i] ??= nadNechane(l, s.i)), 0, v(s));
        pres[s.i] -= n;
        return ([[k, s, n, false], [k, s, v(s) - n, true]] as Beru[]).filter(q => q[2] > 0); // prettier-ignore
      });
    })
    // na stálou zásobu jiného vozu se sáhne, až když není z čeho; krmení zůstane psům, dokud je po ruce cokoliv jiného
    .sort(
      (x, y) =>
        +x[3] - +y[3] || +(x[0] === 'batoh') - +(y[0] === 'batoh') || +(x[1].i === krmivo(a)) - +(y[1].i === krmivo(a)) || cena(x[1]) - cena(y[1])
    )) {
    const vejde = Math.min(je, Math.floor(misto / objem(s.i) + 1e-6)),
      x = { ...s, n: vejde };
    if (vejde < je) plno = true;
    if (!vejde) continue;
    ma.push(x);
    // z poslední hromádky jen tolik, kolik je na ty tři dny opravdu potřeba
    if (dniJidla(a, ma) >= cil) {
      let malo = 0,
        dost = vejde;
      while (dost - malo > 1) {
        x.n = (malo + dost) >> 1;
        if (dniJidla(a, ma) < cil) malo = x.n;
        else dost = x.n;
      }
      x.n = dost;
    }
    L.push([k, s, x.n, rez]);
    misto -= x.n * objem(s.i);
    const dni = dniJidla(a, ma);
    if (dni >= cil) return { L, dni, plno: false };
  }
  return { L, dni: dniJidla(a, ma), plno };
}
/** Kolik kilometrů trati půjde spravit, až se dávka naloží. */
export function tratPo(a: Auto, batoh = false): number {
  const D = davkaZ(a, 'trat', batoh),
    V = vejdeZ(a, D),
    o: Record<string, number> = {};
  D.forEach(([i], q) => (o[i === 'kolej' ? 'ocel' : i] = (o[i === 'kolej' ? 'ocel' : i] || 0) + V[q] * (i === 'kolej' ? KOLEJ : 1)));
  return Math.min(...NA_TRAT.map(([i, n]) => (naTrat(a, i) + (o[i] || 0)) / n)) * 100;
}
/** Kolik kusů dávky se do vozu opravdu vejde, po řádcích: co zabere první, to už nezbyde na druhý. */
export function vejdeZ(a: Auto, D: [string, number, number][]): number[] {
  let zabrano = a.nak === S.store ? nespaleno() : 0;
  return D.map(([i, chce, je]) => {
    const n = Math.max(0, Math.min(chce, je, Math.floor((volnoNa(a, i) - zabrano) / objem(i) + 1e-6)));
    zabrano += n * objem(i);
    return n;
  });
}
/** Kolik kusů jedné dávky půjde z otevřeného batohu, protože jinde jich není dost. */
export function zBatohu(a: Auto, z: Zasoba): number {
  if (z === 'jidlo') return jidloNa(a, true).L.reduce((n, [k, , m]) => n + (k === 'batoh' ? m : 0), 0);
  return odkudDavka(a, z, true).reduce((n, [k, , m]) => n + (k === 'batoh' ? m : 0), 0);
}
/** Jedna hromádka, ze které se doplňuje: odkud, co, kolik a jestli si to tam hráč nechával. */
export type Beru = [Kam, St, number, boolean];
/**
 * Odkud přesně se dávka vezme. Napřed co jinde přebývá, potom z otevřeného batohu, a na stálé zásoby domova a vozů, které tu zůstanou,
 * až když to jinak nejde. Stejně to počítá i odjezd z mapy.
 */
export function odkudDavka(a: Auto, z: Zasoba, batoh = false): Beru[] {
  if (z === 'jidlo') return jidloNa(a, batoh).L;
  const D = davkaZ(a, z, batoh),
    V = vejdeZ(a, D),
    o: Beru[] = [];
  D.forEach(([i], q) => {
    let zb = V[q];
    for (const rez of [false, true])
      for (const k of zdrojeD(a, batoh)) {
        let smi = rez ? Infinity : nadNechane(nakladK(k), i);
        for (const s of nakladK(k)) {
          if (s.i !== i || !jdeVzit(s, k)) continue;
          const n = Math.min(zb, smi, s.n - o.reduce((x, b) => x + (b[1] === s ? b[2] : 0), 0));
          if (n <= 0) continue;
          o.push([k, s, n, rez]);
          zb -= n;
          smi -= n;
        }
      }
  });
  return o;
}
/** Kolik by doplnění vzalo ze stálých zásob jiných vozů: ať to hráč ví dřív, než klikne. */
export const zeStalych = (a: Auto, z: Zasoba, batoh = false): [Kam, string, number][] => {
  const M = new Map<string, [Kam, string, number]>();
  for (const [k, s, n, rez] of odkudDavka(a, z, batoh)) {
    if (!rez) continue;
    const q = M.get(k + s.i) || [k, s.i, 0];
    q[2] += n;
    M.set(k + s.i, q);
  }
  return [...M.values()];
};
/** Doplní do vlaku jednu dávku ze skladu a z ostatních míst. Vrátí, kolik kusů přibylo. */
export function dopln(a: Auto, z: Zasoba, batoh = false): number {
  let m = 0;
  const kam = nakK(a);
  for (const [k, s, n] of odkudDavka(a, z, batoh)) m += presunVec(k, kam, s, n);
  return m;
}

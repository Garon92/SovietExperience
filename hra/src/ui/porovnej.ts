// Který kus je lepší: jedno pravidlo pro batoh, výkup, partu i dílnu. Jedno číslo nestačí, protože batoh s větší kořistí může míň unést.
import { S, it, St, Crew, brzda, horko, kg, maSvetlo, maxKg, temp, pancirKusu, jeZam } from '../core/state';
import { rodem } from '../data/postava';
import { DOJEM, dojem } from '../game/dojem';
import { MOD, Mod } from '../data/rules';
import { niciSe } from '../data/dilna';
import { hodnota } from '../game/bonusy';
import { KRIT, KRIT_DRUHA } from '../data/boj';
import { dostrelDruha, trefaDruha, zUprav } from '../game/parta';
import { akciNaRanu, ochranaKusu, zasekne } from '../game/vystroj';
import { sg, zaTah } from './kit';

/** Od jakého rozdílu už na tom záleží. Záporný práh = lepší je míň. */
const PRAH: Record<string, number> = {
  arm: 2,
  heat: 3,
  chlad: 3,
  cap: 3,
  ochr: 10,
  rng: 2,
  hit: 8,
  crit: 8,
  noise: -4,
  mag: 5,
  zas: -8,
  sesly: -20,
  krvaci: 10,
  omracen: 10,
  prurez: 3,
  lept: 1,
  tah: 1
};
const CISLO: Record<string, [string, string]> = {
  arm: ['ochrana', ''],
  heat: ['teplo', '°'],
  chlad: ['v horku', ''],
  cap: ['nosnost', 'kg'],
  ochr: ['proti záření', '%'],
  rng: ['dostřel', 'm'],
  hit: ['přesnost', '%'],
  crit: ['kritický', '%'],
  noise: ['hluk', ''],
  mag: ['zásobník', ''],
  zas: ['zaseknutí', '%'],
  sesly: ['opotřebení', '%'],
  krvaci: ['krvácení', '%'],
  omracen: ['omráčí', '%'],
  prurez: ['projde pancířem', ''],
  lept: ['rozleptá pancíř za ránu', ''],
  sila: ['rána na akci', '%'],
  tah: ['rány za tah', '']
};
/** Co zbraň s úpravou udělá zasaženému, ať ji drží hráč, nebo parťák. */
const EF = ['krvaci', 'omracen', 'prurez', 'lept'] as const;
/** Bonusy, u kterých je lepší míň. */
const MIN = new Set<Mod>(['eat', 'nafta']);
const PRAHM: Partial<Record<Mod, number>> = { kg: 3, hp: 5, ap: 1, arm: 2, heat: 3, light: 2, def: 1 };
const JAKO: Partial<Record<Mod, string>> = { kg: 'cap', arm: 'arm', heat: 'heat', hit: 'hit', crit: 'crit' };
const prahM = (m: Mod) => (PRAHM[m] || 6) * (MIN.has(m) ? -1 : 1);

export interface Rozdil {
  cs: string;
  /** „+18 %“ */ o: string;
  /** o kolik prahů je kus lepší (záporné = horší) */ v: number;
  /** jen pro pořádek, o tom, který je lepší, to nerozhoduje */ jen?: 1;
}
/** Jak silná je jedna rána: těžká zbraň s méně ranami má smysl proti pancíři. */
const rana = (s: St) => (it(s).dmg ? (it(s).dmg![0] + it(s).dmg![1]) / 2 : 0);
const strelna = (s: St) => (it(s).rng || 1) > 3;
/** Všechno, co kus tomu, kdo ho nosí, opravdu dá. Parťákovi jen rána, dostřel a pancíř: na bonusy zbraní a výstroje nedosáhne. */
const cisla = (s: St, q?: Crew) => {
  const d = it(s) as any,
    o: Record<string, number> = {};
  if (q) {
    if (d.dmg) {
      o.sila = rana(s) / (d.ap || 1);
      o.tah = zaTah(s, q);
      if (strelna(s)) o.rng = dostrelDruha(d);
      // jakost a bonusy mu k ničemu nejsou, úpravy z dílny ano: počítají se mu i v boji
      for (const k of ['hit', 'crit'] as const) if (zUprav(s, k)) o[k] = zUprav(s, k);
      for (const k of EF) if (d.ef?.[k]) o[k] = k === 'lept' ? d.ef[k] * 2 : d.ef[k];
    } else o.arm = pancirKusu(s);
    return o;
  }
  for (const k in PRAH) if (d[k]) o[k] = d[k];
  // tišší spony a měkčí podrážka platí stejně jako bonus na kusu
  if (d.quiet) o['m:quiet'] = d.quiet;
  if (d.slot === 'oblicej' || d.ochr) o.ochr = ochranaKusu(s);
  if (s.o && s.o > 5) o.sesly = Math.round(s.o);
  if (d.dmg) {
    o.sila = rana(s) / akciNaRanu(d);
    o.tah = zaTah(s);
    if (d.ammo) o.zas = Math.round(zasekne(s));
  }
  for (const [m, v] of [...((d.mm || []) as [Mod, number][]), ...((s.m || []) as [Mod, number][])]) {
    const k = JAKO[m] || 'm:' + m;
    o[k] = (o[k] || 0) + v;
  }
  return o;
};
/** V čem se kus liší od druhého; nejdůležitější první. */
export function rozdily(s: St, od: St, q?: Crew): Rozdil[] {
  const A = cisla(s, q),
    B = cisla(od, q),
    L: Rozdil[] = [];
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[k] || 0,
      b = B[k] || 0;
    if (Math.abs(a - b) < 0.05) continue;
    if (k === 'tah') {
      L.push({ cs: CISLO.tah[0], o: `${b} → ${a}`, v: a - b });
      continue;
    }
    if (k === 'sila') {
      const p = Math.round((a / Math.max(0.01, b) - 1) * 100);
      if (p) L.push({ cs: CISLO.sila[0], o: sg(p) + ' %', v: p / 20 });
      continue;
    }
    const m = k.startsWith('m:') ? (k.slice(2) as Mod) : undefined,
      p = m ? prahM(m) : PRAH[k],
      [cs, j] = m ? MOD[m] : CISLO[k];
    L.push({ cs, o: m ? hodnota(m, a - b) : sg(a - b) + (j === '°' ? j : j && ' ' + j), v: (a - b) / p });
  }
  if (!q) L.push(...latka(s, od));
  return L.sort((x, y) => Math.abs(y.v) - Math.abs(x.v));
}
/** Od kolika kilo rozdílu je těžší věc něco jiného než prostě lepší. */
const TEZSI = 2.5;
/** Váha a výdrž. Dva stejné kusy z různé látky se liší hlavně jimi, tam rozhodne každé deko. Kabát proti bundě až od dvou a půl kila. */
function latka(s: St, od: St): Rozdil[] {
  const a = it(s),
    b = it(od),
    L: Rozdil[] = [],
    kg = Math.round(a.kg * 10) / 10 - Math.round(b.kg * 10) / 10,
    // za kolik ran se kus rozpadne: kdo se ranami neničí, tomu je to jedno
    w = (d: typeof a) => (niciSe(d) ? Math.round(100 / (d.ot ?? 1)) : 100),
    dw = w(a) - w(b);
  if (s.i === od.i ? kg : Math.abs(kg) >= 1)
    L.push({ cs: 'váha', o: sg(Math.round(kg * 10) / 10) + ' kg', v: -kg / 2, ...(s.i !== od.i && Math.abs(kg) < TEZSI ? { jen: 1 as const } : {}) });
  if (s.i === od.i && dw) L.push({ cs: 'výdrž', o: sg(dw) + ' %', v: dw / 25 });
  return L;
}
/** Kusy, které umí něco, co v číslech není: v holínkách se nebrodí bláto, valenky na ledu drží, páčidlem se páčí a kuklu nikdo nepozná. */
const UMI = new Set([
  ...['holinky', 'valenky', 'raketnice', 'kytara', 'kukla', 'svarbryle', 'plast', 'petrolejka'],
  ...['pacidlo', 'sekera', 'krumpac', 'lopatka', 'kladivo', 'hasak']
]);
/** Umí kus něco, co ten druhý ne, a v číslech to není: jiný náboj, úprava, schopnost, jméno nebo těžká rána. */
const navic = (s: St, od: St, dalsi: boolean) =>
  (!!s.jm && s.jm !== od.jm) ||
  rana(s) > rana(od) * 1.15 ||
  (!!it(s).ammo && it(s).ammo !== it(od).ammo) ||
  (s.up || []).some(u => !od.up?.includes(u)) ||
  Object.entries(it(s).ef || {}).some(([k, v]) => v > ((it(od).ef as any)?.[k] || 0)) ||
  (!dalsi && UMI.has(s.i) && s.i !== od.i);
/** Opotřebení samo nic neubírá: co udělá s ranou, pancířem a spouští, to už v číslech je. */
const SAMO = new Set([CISLO.sesly[0]]);
/** Má kus aspoň v něčem navrch? I o jediný bod: pak ho nejde vzít jen jako horší verzi téhož. */
export const vynika = (s: St, od: St, /** má stejný ještě jednou */ dalsi = false): boolean =>
  rozdily(s, od).some(r => r.v > 0 && !r.jen && !SAMO.has(r.cs)) || navic(s, od, dalsi);
/** Je kus ve všem aspoň stejný a v něčem lepší? */
export const prebije = (s: St, od: St) => !vynika(od, s) && vynika(s, od, true);
/** Vyměnit bez rozmýšlení: nový je lepší a o nic se nepřijde. V horku nic hřejivějšího. */
export const jasneLepsi = (novy: St, ma: St | undefined) => !ma || (prebije(novy, ma) && score(novy) > score(ma));
const hreje = (s: St) => (it(s).heat || 0) * 0.6 - (it(s).chlad || 0) * 1.2;
/** Jak by na tom hráč byl po převléknutí celé sady: co nese, co unese, o kolik ho to zpomalí a jak na něj budou lidé koukat. */
export function poPrevleceni(V: St[], stare: St[] = S.inv): { kg: number; max: number; brzda: number; dojem: number } {
  const { eq, inv } = S,
    nove = { ...eq },
    batoh = inv.filter(s => s.n > 1 || !V.includes(s)).map(s => (V.includes(s) ? { ...s, n: s.n - 1 } : s));
  for (const s of V) {
    const m = it(s).slot!,
      ma = nove[m];
    if (ma && stare === inv) batoh.push(ma);
    nove[m] = s.n > 1 ? { ...s, n: 1 } : s;
  }
  try {
    S.eq = nove;
    S.inv = batoh;
    return { kg: kg(), max: maxKg(), brzda: brzda(), dojem: dojem().n };
  } finally {
    S.eq = eq;
    S.inv = inv;
  }
}
/** Zpomalilo by převléknutí hráče víc než teď, nebo by v něm hůř vypadal? */
export function pohorsi(V: St[], stare: St[] = S.inv): boolean {
  const a = poPrevleceni([], stare),
    b = poPrevleceni(V, stare);
  return Math.max(0, b.kg - b.max) > Math.max(0, a.kg - a.max) + 0.05 || b.dojem < a.dojem;
}
/** Totéž slovy: co by převléknutí stálo. Prázdné = nic. */
export function cenaPrevleku(V: St[], stare: St[] = S.inv): string {
  const a = poPrevleceni([], stare),
    b = poPrevleceni(V, stare);
  return [
    b.brzda > a.brzda ? `rychlost −${b.brzda} %` : Math.max(0, b.kg - b.max) > Math.max(0, a.kg - a.max) + 0.05 ? 'na tvoji nosnost moc těžké' : '',
    b.dojem < a.dojem ? `dojem ${rodem(DOJEM[b.dojem][0], S.zena).toLowerCase()}` : ''
  ]
    .filter(Boolean)
    .join(', ');
}
/**
 * Co si z těch kusů obléct: na každé místo nejlepší z těch, u kterých není co řešit. Zbraně si hráč vybírá sám. Na pořadí kusů nezáleží.
 * `vadi` řekne, jestli by celá sada hráče něco stála: pak se vybere jen to, co nestojí nic, třeba lehčí vesta místo těžké.
 */
export function coObleci(eq: Partial<Record<string, St>>, L: St[], vadi?: (V: St[]) => boolean): St[] {
  const o = new Map<string, St>(),
    // ve vedru se samo neobleče nic, z čeho by víc ubývala voda: to si hráč vybere ručně
    strop = Math.max(0, horko(eq)),
    snese = (m: string, s: St) => horko({ ...eq, ...Object.fromEntries(o), [m]: s }) <= strop + 1e-9;
  // napřed co chladí nebo nehřeje, pak teprve to teplejší, dokud na to zbývá rezerva
  if (temp() > 18) L = [...L].sort((a, b) => hreje(a) - hreje(b) || score(b) - score(a));
  for (const s of L) {
    const m = it(s).slot,
      p = m && o.get(m);
    // lampa bez benzínu není lepší než světlo, které hráč už má
    if (s.i === 'petrolejka' && !((S.lamp ?? 0) > 0) && maSvetlo()) continue;
    if (m && m !== 'zbran' && jasneLepsi(s, eq[m]) && (!p || score(s) > score(p)) && snese(m, s)) o.set(m, s);
  }
  if (!vadi || !o.size || !vadi([...o.values()])) return [...o.values()];
  const K = L.filter(s => {
      const m = it(s).slot;
      return m && m !== 'zbran' && jasneLepsi(s, eq[m]) && !(s.i === 'petrolejka' && !((S.lamp ?? 0) > 0) && maSvetlo());
    })
      // napřed batoh, ať je kam nakládat, a z každého druhu to nejlepší
      .sort((a, b) => +(it(b).slot === 'zada') - +(it(a).slot === 'zada') || score(b) - score(a)),
    V = new Map<string, St>();
  for (let dal = true; dal;) {
    dal = false;
    for (const s of K) {
      const m = it(s).slot!,
        p = V.get(m);
      if (p && score(p) >= score(s)) continue;
      const Z = new Map(V).set(m, s);
      if (horko({ ...eq, ...Object.fromEntries(Z) }) > strop + 1e-9 || vadi([...Z.values()])) continue;
      V.set(m, s);
      dal = true;
    }
  }
  return [...V.values()];
}
/** Zastoupí `x` kus `s` úplně ve všem? Zachovalejší kus téhož druhu sešlejší nezastoupí, i když teď ještě umí totéž. */
const zastoupi = (x: St, s: St, dalsi = false) =>
  x !== s && it(x).slot === it(s).slot && strelna(x) === strelna(s) && !(x.i === s.i && (x.o || 0) > (s.o || 0)) && !vynika(s, x, dalsi);
/**
 * Prodat nebo rozebrat bez rozmýšlení: to, co má na sobě, je ve všem aspoň tak dobré a v něčem lepší. Zbraň se měří se stejným druhem.
 * Nástroj, který umí něco navíc, jde pryč, jen když z `vse` zbude jiný stejný. Stejně dobrý kus taky: jeden zůstane v záloze.
 */
export const jasneHorsi = (s: St, nosi: (St | undefined)[], vse: St[] = []) => {
  const n = vse.indexOf(s),
    dalsi = UMI.has(s.i) && vse.some((x, i) => x !== s && x.i === s.i && (score(x) > score(s) || (score(x) === score(s) && i < n))),
    zaloha = () => vse.some((x, i) => zastoupi(x, s, dalsi) && (i < n || !zastoupi(s, x, true)));
  return nosi.some(x => !!x && zastoupi(x, s, dalsi) && (!zastoupi(s, x, true) || zaloha()));
};
/** Které kusy to přesně jsou, než je hráč prodá nebo rozebere: jméno a jak jsou obnošené. */
export const soupisKusu = (L: St[]): [string, string, number][] => {
  const r = [...L]
    .sort((a, b) => it(b).val - it(a).val)
    .map(s => [it(s).cs, (s.o || 0) >= 1 ? `opotřebení ${Math.round(s.o!)} %` : 'bez opotřebení', 0] as [string, string, number]);
  return r.length > 7 ? [...r.slice(0, 6), ['a další', `${r.length - 6}×`, 0]] : r;
};
/** Pár slov do bubliny: „+18 % kořist · −6 kg nosnost“. */
export const vymena = (s: St, od: St, n = 4, q?: Crew) => {
  const R = rozdily(s, od, q),
    // drobnosti jen tehdy, když nic většího není: jinak by se ztratilo, o co jde
    V = R.filter(r => Math.abs(r.v) >= 0.34);
  return (V.length ? V : R)
    .slice(0, n)
    .map(r => `${r.o} ${r.cs}`)
    .join(' · ');
};
/** Jak dobrý kus výbavy to je, jedním číslem i s bonusy: na pořadí a na to, co se vybere samo. */
export const score = (s: St) => {
  const o = cisla(s),
    zbran = !!it(s).dmg;
  let b = 0;
  for (const k in o) {
    const m = k.startsWith('m:') ? (k.slice(2) as Mod) : undefined;
    if (m) b += (o[k] / prahM(m)) * 1.2;
    else if (k === 'hit' || k === 'crit') b += o[k] * 0.15;
  }
  // když je jinak všechno stejné: radši lehčí a z látky, která víc vydrží
  b -= it(s).kg * 0.05 + (niciSe(it(s)) ? (it(s).ot ?? 1) * 0.1 : 0);
  if (zbran) b += o.sila * 3 + ((it(s).rng || 1) > 1 ? 4 : 0);
  return (
    b + (o.arm || 0) + (temp() > 20 ? (o.chlad || 0) * 0.8 - (o.heat || 0) * 0.3 : (o.heat || 0) * 0.5) + (o.cap || 0) * 0.4 + (o.ochr || 0) * 0.02
  );
};
const NOVACEK = { lvl: 1 } as Crew;
/** Co přidají úpravy, které zasaženému udělají něco navíc: pancíř prorazí nebo rozežerou, kdo krvácí, ztrácí další tři kola, a omráčený tah vynechá. */
const efektDruha = (s: St): [krat: number, plus: number] => {
  const ef = it(s).ef || {};
  return [1 + (ef.prurez || 0) * 0.05 + (ef.lept || 0) * 0.15, (ef.krvaci || 0) * 0.12 + (ef.omracen || 0) * 0.1];
};
/** Kolik parťák s tou zbraní za tah v průměru ubere, počítané jako v boji i s úpravami z dílny. Kdo střílí, nemusí k soupeři dojít. */
export const silaDruha = (s: St, q: Crew = NOVACEK) => {
  const dal = strelna(s),
    [krat, plus] = efektDruha(s),
    krit = 1 + (KRIT_DRUHA + zUprav(s, 'crit') / 100) * (KRIT - 1);
  return (
    (rana(s) * krit * krat + plus) * zaTah(s, q) * (Math.max(8, trefaDruha(q, dal) + zUprav(s, 'hit')) / 100) * (dal ? 1 : 0.8) +
    (dal ? 4 + dostrelDruha(it(s)) * 0.3 : 0)
  );
};
const proNej = (sl: string, s: St, q?: Crew) => (sl === 'zbran' ? silaDruha(s, q) : pancirKusu(s));
/** Pořadí kusů pro parťáka, nejlepší první. Platí na něm rána, pancíř a dostřel; teprve při stejném rozhodne, co by si vzal hráč. */
export const proDruha =
  (sl: string, q?: Crew) =>
  (a: St, b: St): number =>
    proNej(sl, b, q) - proNej(sl, a, q) || score(b) - score(a);
/** Vlastní páčidlo má každý: s prázdným místem na zbraň bojuje tímhle, takže slabší kus by mu jen uškodil. */
export const VLASTNI: St = { i: 'pacidlo', n: 1 };
/** Lepší kus na parťáka, než má teď. */
export function lepsiNaDruha(sl: string, L: St[], o: St | undefined = sl === 'zbran' ? VLASTNI : undefined, q?: Crew): St | undefined {
  const s = L.filter(s => it(s).slot === sl && !jeZam(s) && !s.jm).sort(proDruha(sl, q))[0];
  return !s || !o || proNej(sl, s, q) > proNej(sl, o, q) + 0.05 ? s : undefined;
}

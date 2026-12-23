// Stálé trasy: auto s řidičem jezdí tam a zpátky samo. Každý den ujede svůj kus, na konci prodá, naloží a jede zpátky.
import { S, St, add, mk, has, take, spend, mod, um, it, dayN, stat, clamp, cityS, prizen, kusy } from '../core/state';
import { palivoV } from './vliv';
import { R } from '../core/rng';
import { misto, jeMale, kMestu } from '../data/mista';
import { AUT } from '../data/auta';
import { ZB, ZBI, ZBOZI, objem } from '../data/zbozi';
import { Auto, autoJm, kapacita, naplneno, svaz, znama, prirazka, znakKvality, cz } from './obchod';
import { skladV, volnoV } from './dvory';
import { kmM, planCesty, stavCest, poKolejich, poVode, naftaV } from './doprava';
import { IX, M } from './svaz';
import { cvic } from './vyvoj';
import { zapis } from './denik';
import type { Hra } from './base';
export interface Trasa {
  id: string;
  auto: string;
  a: string;
  b: string;
  /** zboží tam a zpátky; prázdné = jede naprázdno */ tam: string;
  zpet: string;
  /** kolik lidí hlídá, každý bere mzdu */ straz: number;
  /** kdo řídí: jméno parťáka, jinak najatý */ ridic?: string;
  /** tam veze ze skladu v A, zpátky ze skladu v B */ sklad?: 1;
  zsk?: 1;
  /** náklad nevyloží na trh, ale do vlastního skladu: v B a v A */ tdo?: 1;
  zdo?: 1;
  /** kde je: 0 v A, 1 v B, mezi tím na cestě */ p: number;
  smer: 1 | -1;
  /** co veze: [index zboží, beden, za kolik koupeno] */ nak?: [string, number, number];
  /** zisk za poslední dny */ vyd: number[];
  dnes: number;
  /** stojí do dne */ stoji?: number;
  od: number;
}
export const trasy = () => (S.trasy ||= []) as Trasa[];
const autoT = (t: Trasa) => ((S.auta || []) as Auto[]).find(a => a.id === t.auto);
export const MZDA = 9;
/** Zboží na trase: druh z velkoobchodu, nebo 'i:věc' z vlastního dvora. */
export const vecT = (z: string) => (z.startsWith('i:') ? z.slice(2) : ZB[z].i);
export const zbCs = (z: string) => (z ? it(vecT(z)).cs : 'nic');
const jenMoje = (z: string) => z.startsWith('i:');
/** Odkud a kam trasa vozí: vlastní sklad místo trhu. */
export interface Sklady {
  sklad?: boolean;
  zsk?: boolean;
  tdo?: boolean;
  zdo?: boolean;
}
/** Kolik řidičů je potřeba: kolona jede za jedním. */
export const ridicu = () => {
  const n = trasy().length;
  return um('rizKolona') ? Math.ceil(n / 3) : n;
};
const iq = (m: string) => IX[kMestu(m)] * M;
/** Kilometry za den a délka trasy pro dané auto. */
export function jizda(G: Hra, a: Auto, x: string, y: string): { km: number; v: number; ne?: string } {
  const c = planCesty(G, y, { ...a, kde: x, nak: [] }, x);
  return { km: c.km, v: Math.max(30, c.km / Math.max(0.05, c.den)), ne: c.ne && /pro \d|tři lidi|dílo|Auto nejede/.test(c.ne) ? undefined : c.ne };
}
/** Odhad zisku za den podle cen, které hráč zná. */
export function odhad(
  G: Hra,
  a: Auto,
  x: string,
  y: string,
  tam: string,
  zpet: string,
  straz: number,
  K: Sklady = {}
): { den: number; kolo: number; proc: [string, string][]; ne?: string } {
  const j = jizda(G, a, x, y),
    kap = kapacita(a),
    kolo = (2 * j.km) / j.v + 0.5,
    cena = (m: string, z: string) => znama(m, z)?.c,
    zisk = (z: string, od: string, k: string, ze?: boolean, dovnitr?: boolean) => {
      if (!z || jenMoje(z)) return 0;
      const A = ze ? 0 : cena(od, z),
        B = dovnitr ? 0 : cena(k, z);
      if (A === undefined || B === undefined) return 0;
      const n = Math.min(kap, 60) * ZB[z].ks,
        sm = Math.min(0.35, kap / 260);
      return n * (B * (1 - sm) * (1 - prirazka()) - A * (1 + sm) * (1 + prirazka()));
    },
    t = zisk(tam, x, y, K.sklad, K.tdo),
    z = zisk(zpet, y, x, K.zsk, K.zdo),
    d = AUT[a.t],
    pal = d.pali ? ((2 * j.km) / 100) * d.pali[1] * it(d.pali[0]).val * (a.up.includes('nadrz') ? 0.67 : 1) * naftaV() * palivoV() : 0,
    mz = (1 + straz) * MZDA * kolo;
  return {
    ne: j.ne,
    kolo,
    den: (t + z - pal - mz) / kolo,
    proc: [
      ['tam', cz(Math.round(t)) + ' ₽'],
      ['zpátky', cz(Math.round(z)) + ' ₽'],
      ['palivo', '−' + cz(Math.round(pal)) + ' ₽'],
      ['mzdy', '−' + cz(Math.round(mz)) + ' ₽'],
      ['jedno kolo', kolo < 1.5 ? 'den' : Math.round(kolo) + ' dní']
    ]
  };
}
/** Nejlepší zboží tam a zpátky z toho, co hráč ví. */
export function navrh(x: string, y: string): [string, string] {
  const nej = (od: string, k: string) => {
    let b = '',
      m = 0.08;
    for (const z of ZBOZI) {
      const A = znama(od, z.id)?.c,
        B = znama(k, z.id)?.c;
      if (A === undefined || B === undefined) continue;
      // co se vydělá na bednu
      const q = ((B * (1 - prirazka()) - A * (1 + prirazka())) * z.ks) / 100;
      if (q > m) ((m = q), (b = z.id));
    }
    return b;
  };
  return [nej(x, y), nej(y, x)];
}
export function zalozTrasu(G: Hra, a: Auto, x: string, y: string, tam: string, zpet: string, straz: number, K: Sklady = {}): string {
  const j = jizda(G, a, x, y);
  if (j.ne) return j.ne;
  if (a.nak.length) return 'Nejdřív vylož náklad';
  if (a.st < 20) return 'Auto by nedojelo';
  const t: Trasa = {
    id: 't' + S.t.toString(36) + a.id.slice(-3),
    auto: a.id,
    a: x,
    b: y,
    tam,
    zpet,
    straz,
    p: 0,
    smer: 1,
    vyd: [],
    dnes: 0,
    od: dayN(),
    sklad: K.sklad ? 1 : undefined,
    zsk: K.zsk ? 1 : undefined,
    tdo: K.tdo ? 1 : undefined,
    zdo: K.zdo ? 1 : undefined
  };
  a.trasa = t.id;
  trasy().push(t);
  cvic('obc', 55, 'trasa');
  cvic('vel', 40, 'trasa');
  stat('tras');
  zapis('karavana', `Nová trasa: ${misto(x)!.cs} – ${misto(y)!.cs}`);
  return 'ok';
}
export function zrusTrasu(t: Trasa) {
  const a = autoT(t);
  if (a) {
    a.trasa = undefined;
    a.kde = t.p < 0.5 ? t.a : t.b;
    // náklad zůstane na autě
    if (t.nak) add(a.nak, kusy(vecT(t.nak[0]), Math.round(t.nak[1] / objem(vecT(t.nak[0])))));
  }
  S.trasy = trasy().filter(x => x !== t);
}
/** Koupí nebo prodá zboží v městě přímo do ekonomiky. */
function trh(m: string, z: string, kusu: number): number {
  const E = svaz(),
    k = ZBI[z],
    q = iq(m) + k,
    pr = prirazka(),
    base = it(ZB[z].i).val;
  const c0 = E.m[q];
  E.zmena(IX[kMestu(m)], k, kusu);
  const c = (c0 + E.m[q]) / 2;
  return kusu > 0 ? kusu * base * c * (1 - pr) * znakKvality(ZB[z].i) : -kusu * base * c * (1 + pr);
}
function naloz(t: Trasa, a: Auto, m: string, z: string) {
  if (!z) return;
  const i = vecT(z),
    ks = 1 / objem(i),
    zA = m === t.a;
  let n = Math.floor(kapacita(a) * ks + 1e-6);
  // do vlastního skladu nevozí víc, než se tam vejde
  if (zA ? t.tdo : t.zdo) n = Math.min(n, volnoV(zA ? t.b : t.a, i));
  if (jenMoje(z) || (zA ? t.sklad : t.zsk)) {
    // vozí to, co leží doma ve skladu
    const L = skladV(m);
    if (!L) return;
    n = Math.min(n, has(L, i));
    if (n > 0) {
      spend([L], i, n);
      t.nak = [z, n / ks, 0];
    }
    return;
  }
  // nekupuje víc, než na co má, a přestane, když by to prodělal
  const E = svaz(),
    zas = E.s[iq(m) + ZBI[z]];
  n = Math.min(n, Math.floor(zas * 0.45));
  const cena1 = it(ZB[z].i).val * E.m[iq(m) + ZBI[z]] * (1 + prirazka());
  n = Math.min(n, Math.floor((S.rub * 0.8) / cena1));
  if (n < 1) return;
  const c = Math.round(trh(m, z, -n));
  S.rub -= c;
  t.dnes -= c;
  t.nak = [z, n / ks, c];
}
function vyloz(t: Trasa, m: string) {
  if (!t.nak) return;
  const [z, b] = t.nak,
    i = vecT(z);
  if (jenMoje(z) || (m === t.a ? t.zdo : t.tdo)) {
    const L = skladV(m),
      n = Math.round(b / objem(i));
    if (L) add(L, kusy(i, n));
    stat('trasyKusu', n);
    t.nak = undefined;
    return;
  }
  const v = Math.round(trh(m, z, b * ZB[z].ks));
  S.rub += v;
  t.dnes += v;
  stat('trasyRub', v);
  t.nak = undefined;
}
/** Jeden den všech tras. Ráno se hráč dozví, co se stalo. */
export function denTras(G: Hra, N: string[]) {
  const L = trasy();
  if (!L.length) return;
  let celkem = 0,
    ceka = 0;
  for (const t of [...L]) {
    const a = autoT(t);
    if (!a) {
      S.trasy = trasy().filter(x => x !== t);
      continue;
    }
    t.dnes = 0;
    const mz = (t.ridic ? 0 : MZDA) / (um('rizKolona') ? 3 : 1) + t.straz * MZDA;
    // řidiči berou i talóny ze skladu, kus za rubl
    const tal = Math.min(Math.ceil(mz), has(S.store, 'talony')),
      hot = Math.max(0, mz - tal);
    if (mz > 0 && S.rub < hot) {
      // bez výplaty se nejezdí
      ceka++;
      konec(t);
      continue;
    }
    if (tal) spend([S.store], 'talony', tal);
    S.rub -= hot;
    t.dnes -= hot;
    if ((t.stoji || 0) > dayN()) {
      konec(t);
      continue;
    }
    if (a.st < 12) {
      t.stoji = dayN() + 2;
      const c = Math.min(Math.floor(S.rub), Math.round((100 - a.st) * 0.4 * Math.sqrt(AUT[a.t].cena / 100)));
      S.rub -= c;
      t.dnes -= c;
      a.st = 70;
      N.push(`${autoJm(a)} je v opravně. Stálo to ${cz(c)} ₽`);
      konec(t);
      continue;
    }
    const j = jizda(G, a, t.a, t.b);
    if (j.ne) {
      // zamrzlá řeka, bahno: auto čeká
      konec(t);
      continue;
    }
    if (t.p === 0 && t.smer === 1 && !t.nak) naloz(t, a, t.a, t.tam);
    let km = j.v,
      n = 0;
    const d = AUT[a.t];
    // krátká trasa se za den otočí víckrát
    while (km > 0 && n++ < 8) {
      const cil = t.smer === 1 ? 1 : 0,
        zb = Math.abs(cil - t.p) * j.km;
      if (zb > km) {
        t.p += (t.smer * km) / j.km;
        ujel(t, a, d, km);
        km = 0;
      } else {
        t.p = cil;
        ujel(t, a, d, zb);
        km -= zb + j.v * 0.25;
        const m = cil ? t.b : t.a;
        vyloz(t, m);
        t.smer = cil ? -1 : 1;
        naloz(t, a, m, cil ? t.zpet : t.tam);
      }
    }
    // přepadení: podle kraje, ceny nákladu, stráže a světla
    const c = planCesty(G, t.b, { ...a, nak: [] }, t.a),
      cena = t.nak ? t.nak[2] || t.nak[1] * 60 : 0,
      p = clamp((c.neb / 100) * Math.min(1, j.v / j.km) * (0.5 + Math.min(1, cena / 1500)) * Math.pow(0.62, t.straz) * 0.55, 0, 0.4);
    if (R.ch(p)) prepadena(t, a, N);
    konec(t);
    celkem += t.dnes;
    cvic('vel', 20, 'trasy' + dayN());
  }
  if (ceka) N.push('Řidiči stojí. Není na výplaty');
  if (Math.abs(celkem) >= 1) N.push(`Trasy: ${celkem > 0 ? '+' : '−'}${cz(Math.abs(Math.round(celkem)))} ₽`);
  void G;
}
function konec(t: Trasa) {
  t.vyd.push(Math.round(t.dnes));
  if (t.vyd.length > 14) t.vyd.shift();
}
function ujel(t: Trasa, a: Auto, d: (typeof AUT)[string], km: number) {
  if (d.pali) {
    const n = (km / 100) * d.pali[1] * (a.up.includes('nadrz') ? 0.67 : 1) * naftaV() * palivoV(),
      z = ZBOZI.find(x => x.i === d.pali![0]),
      c = n * it(d.pali[0]).val * (z ? svaz().m[iq(t.p < 0.5 ? t.a : t.b) + ZBI[z.id]] : 1);
    S.rub = Math.max(0, S.rub - c);
    t.dnes -= c;
  }
  a.st = Math.max(2, a.st - (km / 100) * (stavCest(t.a, t.b) === 'sucho' ? 0.35 : 0.5));
  stat('kmTrasy', Math.round(km));
}
function prepadena(t: Trasa, a: Auto, N: string[]) {
  const u = `${misto(t.a)!.cs} – ${misto(t.b)!.cs}`,
    ubr = R.ch(0.18 + t.straz * 0.24 + (a.up.includes('kulomet') ? 0.25 : 0));
  stat('prepadene');
  if (ubr) return void N.push(`${u}: přepadení odraženo`);
  a.st = Math.max(4, a.st - (a.up.includes('pancir') ? 9 : 22));
  if (t.nak) {
    N.push(`${u}: přepadli je, ${zbCs(t.nak[0]).toLowerCase()} je pryč`);
    t.nak = undefined;
  } else N.push(`${u}: auto dostalo zásah`);
  t.stoji = dayN() + 1;
  zapis('skull', `Přepadená trasa ${u}`);
}
/** Místo na mapě, kde auto právě je: 0 až 1 po čáře. */
export const kdeJe = (t: Trasa) => t.p;
export const trasaKm = (t: Trasa) => {
  const a = autoT(t);
  return a && AUT[a.t].kudy === 'koleje'
    ? poKolejich(t.a, t.b)?.km || kmM(t.a, t.b)
    : a && AUT[a.t].kudy === 'voda'
      ? poVode(t.a, t.b)?.km || kmM(t.a, t.b)
      : kmM(t.a, t.b);
};
export { autoT, jeMale, naplneno, objem, take, cityS };

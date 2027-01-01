// Stálé trasy: auto s řidičem jezdí tam a zpátky samo. Naloží, co se v cíli vyplatí, prodá, naloží a jede zpátky; když se nevyplatí nic, počká.
import { mn } from '../core/rod';
import { S, add, has, take, spend, vyndej, um, it, dayN, obdobi, stat, clamp, cityS, kusy, jeZam, kapsa } from '../core/state';
import type { Crew, St, ZatarS } from '../core/state';
import { nakupV, neurodaV, palivoV, vykupV } from './vliv';
import { R } from '../core/rng';
import { misto, jeMale, kMestu } from '../data/mista';
import { AUT, poKoleji } from '../data/auta';
import { ZB, ZBI, ZBOZI, objem } from '../data/zbozi';
import { ranaU, stupen, usporaU } from '../data/tuning';
import { palivoVl, skodaV } from './sila-vlaku';
import { Auto, autoJm, kapacita, lehkeLetadlo, naplneno, svaz, znama, prirazka, znakKvality, cz, beden, cenaKoupe, samiShani, tece } from './obchod';
import { soucetV } from '../data/vagony';
import { MIN_DEN, kPrevozu, mistoV, proRidice, skladV, tokDne, volnoV } from './dvory';
import { denneJen, odeberJen, zasobaJen } from './jentady';
import {
  kmM,
  mimoCesty,
  mrazPal,
  poSouse,
  naLane,
  palivoNa,
  planCesty,
  vzduchem,
  stavCest,
  poKolejich,
  poVode,
  rozmrzne,
  naftaV,
  skryto
} from './doprava';
import { BASE, IX, LO, M, cenaZasoby, nasobek } from './svaz';
import { cvic } from './vyvoj';
import { zapis } from './denik';
import { domov } from './svet';
import { zdravy } from './parta';
import { projede, uklidilCs } from './tuning';
import { naCesteZ } from './koleje';
import { usekCs } from './zastavky';
import { cestouZ } from './jizda-vlaku';
import type { Hra } from './base';
/** Kus nákladu: zboží, beden, za kolik koupeno a u vlastních věcí ty kusy samotné. */
export type Naklad = [string, number, number, St[]?];
export interface Trasa {
  id: string;
  auto: string;
  a: string;
  b: string;
  /** zboží tam a zpátky: '*' = co se vyplatí, prázdné = nic */ tam: string;
  zpet: string;
  /** kolik lidí hlídá, každý bere mzdu */ straz: number;
  /** kdo řídí: jméno a id člověka z domova, jinak najatý */ ridic?: string;
  rid?: string;
  /** tam veze ze skladu v A, zpátky ze skladu v B */ sklad?: 1;
  zsk?: 1;
  /** náklad nevyloží na trh, ale do vlastního skladu: v B a v A */ tdo?: 1;
  zdo?: 1;
  /** kde je: 0 v A, 1 v B, mezi tím na cestě */ p: number;
  smer: 1 | -1;
  /** vyjel a ještě nedojel */ jede?: 1;
  nak?: Naklad[];
  /** zisk za poslední dny */ vyd: number[];
  dnes: number;
  /** stojí do dne */ stoji?: number;
  /** je v opravně: na kolik procent ji za ty peníze spraví a kolik se zaplatilo */ opr?: { st: number; c: number };
  /** kolikátý den čeká v městě a proč: nic nevynáší, sklad je prázdný nebo plný, nejsou peníze */ ceka?: number;
  proc?: Proc;
  /** kvůli čemu se dnes na cestu vůbec nedá: led, sníh, bahno */ ne?: string;
  /** dnes nebylo na výplatu: řidič stojí, kde je */ bezM?: 1;
  od: number;
  /** ještě nikdy nedojela: zkušenosti jsou za jízdu, ne za podpis */ nova?: 1;
}
type Proc = 'ztrata' | 'sklad' | 'plno' | 'penize' | 'zamek' | 'shani' | 'palivo' | 'oprava';
export const trasy = () => (S.trasy ||= []) as Trasa[];
const autoT = (t: Trasa) => ((S.auta || []) as Auto[]).find(a => a.id === t.auto);
export const MZDA = 9;
/** Řidič bere, co se zrovna vyplatí. */
export const SAM = '*';
/** Zboží na trase: druh z velkoobchodu, 'i:věc' z vlastního dvora, nebo 'j:věc', kterou prodají jen tam. */
export const vecT = (z: string) => (z[1] === ':' ? z.slice(2) : ZB[z].i);
export const zbCs = (z: string) => (z === SAM ? 'co se vyplatí' : z ? it(vecT(z)).cs : 'nic');
/** Co trasy vozí do vlastního skladu v tomhle městě. */
export const dovazi = (mesto: string): string[] => {
  const o = new Set<string>();
  for (const t of trasy()) {
    if (t.b === mesto && doSkl(t, true)) o.add(vecT(t.tam));
    if (t.a === mesto && doSkl(t, false)) o.add(vecT(t.zpet));
    // co už je na cestě, to se vyloží, i když se trasa mezitím přepsala
    const tam = t.smer > 0;
    if ((tam ? t.b : t.a) === mesto) for (const n of t.nak || []) if (jenMoje(n[0]) || doSkl(t, tam)) o.add(vecT(n[0]));
  }
  return [...o].filter(i => !it(i).slot);
};
/** Jede do vlastního skladu, ne na trh. */
const jenMoje = (z: string) => z[1] === ':';
export const jenTam = (z: string) => z.startsWith('j:');
/** Odkud a kam trasa vozí: vlastní sklad místo trhu. */
export interface Sklady {
  sklad?: boolean;
  zsk?: boolean;
  tdo?: boolean;
  zdo?: boolean;
}
/** Kolik lidí z domova řídí. Každý sedí ve svém autě a doma chybí. */
export const vlastnich = () => trasy().filter(t => ridicT(t)).length;
/** Kolik aut vede najatý řidič. */
export const najatych = () => trasy().length - vlastnich();
/** Co stojí najatý řidič na jednu trasu za den: kolona jede za třetinu. */
export const mzdaRidice = () => MZDA / (um('rizKolona') ? 3 : 1);
/** Kdo z domova by mohl řídit: zdravý, doma a nejlepší řidič napřed. */
export const ridiciDoma = (): Crew[] => (S.cities[domov()]?.crew || []).filter(zdravy).sort((a, b) => (b.dov?.riz || 0) - (a.dov?.riz || 0));
const ridicT = (t: Trasa) => (t.rid ? Object.values(S.cities).flatMap(c => c.crew.filter(q => q.id === t.rid))[0] : undefined);
/** Řidič se vrátí domů: trasa skončila nebo auto není. */
const domu = (t: Trasa) => {
  const q = ridicT(t);
  if (q?.vyp === 'trasa') delete q.vyp;
};
/** Dobrý řidič se přepadení častěji vyhne. */
const umi = (j: Jede, q?: Crew): Jede => (q ? { ...j, neb: j.neb * (1 - Math.min(100, q.dov?.riz || 0) / 250) } : j);
interface Jede {
  km: number;
  v: number;
  /** nebezpečí cesty v procentech */ neb: number;
  ne?: string;
  /** kudy po kolejích */ pres?: string[];
  /** jakou část cesty krmí opravené vodárny */ voda?: number;
  /** jakou část cesty jede po svých: na trajektu motor stojí a nic se neojíždí */ sous: number;
  /** kolikrát víc spálí v jakutské zimě */ mraz: number;
}
/** Kilometry za den a délka trasy pro dané auto. */
export function jizda(G: Hra, a: Auto, x: string, y: string): Jede {
  // co veze doopravdy, připočte až riziko(): na hráčově batohu a partě řidičova cesta nestojí
  const c = planCesty(G, y, { ...a, kde: x, nak: [] }, x, false, true);
  if (!a.trasa && naLane(a, a.kde)) c.ne ||= 'Nejdřív odpoj vrak';
  return {
    km: c.km,
    neb: c.neb,
    pres: c.pres,
    voda: palivoNa(a, x, y, c.km - (c.voda || 0), c.pres)?.voda || 0,
    sous: 1 - Math.min(1, (c.voda || 0) / Math.max(1, c.km)),
    mraz: mrazPal(a, x, y),
    v: Math.max(30, c.km / Math.max(0.05, c.den)),
    ne: c.ne && /pro \d|Auto nejede/.test(c.ne) ? undefined : c.ne
  };
}

// ——— jeden výpočet pro skutečnou trasu i pro odhad, ať se nikdy nerozejdou ———
type Konec = 0 | 1;
/** Dva trhy a dva sklady, mezi kterými auto jezdí: doopravdy, nebo jen v hlavě. */
interface Dvojice {
  /** zásoba na trhu, NaN = hráč tamní cenu nezná */ zas(m: Konec, k: number): number;
  /** o kolik je trh plnější vším, co tam hráč prodal a není to základní věc: cenu to sráží, koupit to nejde */ jine(m: Konec, k: number): number;
  spotreba(m: Konec, k: number): number;
  hni(m: Konec, k: number, n: number): void;
  /** kolik tam už vezou ostatní tvoje auta */ jede(m: Konec, k: number): number;
  /** kolik leží ve vlastním skladu a kolik se tam ještě vejde */ doma(m: Konec, i: string): number;
  volno(m: Konec, i: string): number;
  /** vydá věci ze skladu a vrátí je i s tím, jaké jsou; odhad žádné nemá */ vezmi(m: Konec, i: string, n: number): St[] | void;
  uloz(m: Konec, i: string, n: number, V?: St[]): void;
  /** město tu věc samo shání zakázkou: řidič ji tam nekoupí, stejně jako hráč */ shani(m: Konec, i: string): boolean;
  /** pult „jen tady“: kolik tam leží a zač je kus */ jen(m: Konec, i: string): [number, number];
  kupJen(m: Konec, n: number): void;
  rub: number;
  /** kam nestačí palivo, tam se nejede */ hotove?: 1;
  stat?(k: string, n: number): void;
  /** auto je na konci cesty */ dojel?(): void;
}
/** Auto na cestě: kolik uveze, co spálí a co mu cestou v průměru seberou, když veze náklad za tolik. */
interface Vuz {
  kap: number;
  /** beden navíc jen na benzín */ tek: number;
  /** palivo na tolik kilometrů, koupené tam, odkud se vyjelo */ pal(km: number, od: Konec): number;
  rz(cena: number): number;
}
type Jizda = Pick<Trasa, 'tam' | 'zpet' | 'sklad' | 'zsk' | 'tdo' | 'zdo' | 'p' | 'smer' | 'jede' | 'nak' | 'ceka' | 'proc'>;
interface Kus {
  z: string;
  n: number;
  cena: number;
  vynos: number;
  /** vlastní věc do vlastního skladu: nejde o zisk, ale o to, aby tam byla */ sve?: boolean;
}
/** Stálý zákazník: na trase je přirážka pětinová proti tržišti. Kde hráč zrovna stojí, na tom řidiči nezáleží. */
const PR = () => prirazka(domov()) * 0.2;
/** Kolik z tvých peněz si řidič smí vzít na jeden náklad. */
const KASA = 0.5;
/** Kolik smí padnout na zboží: vždycky zbyde na palivo do cíle. */
const naZbozi = (W: Dvojice, palivo: number) => (W.hotove ? Math.max(0, Math.min(W.rub * KASA, W.rub - palivo)) : W.rub * KASA);
/** Kolik řidič na trhu nejvýš koupí: díl zásoby, ale jen to, co město opravdu pustí. Poslední zbytek si nechává. */
const kKoupi = (W: Dvojice, m: Konec, k: number, dil: number) => Math.min(W.zas(m, k) * dil, Math.max(0, W.zas(m, k) - W.spotreba(m, k) * LO));
/** Řidič nakupuje a prodává na stejných trzích jako hráč: neúroda, tisk talónů i horší odbyt platí i pro něj. */
const zaKus = (k: number) => BASE[k] * nakupV(ZBOZI[k].id) * (1 + PR());
const odKusu = (k: number) => BASE[k] * neurodaV(ZBOZI[k].id) * vykupV() * (1 - PR()) * znakKvality(ZBOZI[k].i);
/** Nákup n kusů na trhu: cena při tom roste. Každý kus se počítá zvlášť, ať vyjde stejně, když se zásilka rozdělí. */
const zaKolik = (W: Dvojice, m: Konec, k: number, n: number) => {
  const u = W.spotreba(m, k),
    s = W.zas(m, k) + W.jine(m, k);
  return (cenaZasoby(u, s) - cenaZasoby(u, s - n)) * zaKus(k);
};
/** Prodej n kusů: cena při tom padá. */
const vynese = (W: Dvojice, m: Konec, k: number, n: number, uz = 0) => {
  const u = W.spotreba(m, k),
    s = W.zas(m, k) + W.jine(m, k) + uz;
  return (cenaZasoby(u, s + n) - cenaZasoby(u, s)) * odKusu(k);
};
/**
 * Bere se tím směrem náklad z vlastního skladu a vykládá se do vlastního? Volba patří k jednomu vybranému zboží:
 * když si řidič vybírá sám, co se vyplatí, vždycky nakoupí a prodá, i kdyby u trasy zbyla z dřívějška.
 */
type SeSkl = Pick<Trasa, 'tam' | 'zpet' | 'sklad' | 'zsk' | 'tdo' | 'zdo'>;
const zeSkl = (t: SeSkl, tam: boolean) => (tam ? t.tam !== SAM && !!t.sklad : t.zpet !== SAM && !!t.zsk);
/** Co je z vlastního dvora nebo se prodává jen tam, to na trh nejde nikdy. */
export const doSkl = (t: SeSkl, tam: boolean) => {
  const z = tam ? t.tam : t.zpet;
  return !!z && z !== SAM && (jenMoje(z) || !!(tam ? t.tdo : t.zdo));
};
/** Co v městě m naložit: vybrané zboží, nebo to, co se na druhém konci prodá nejlíp, klidně víc druhů. */
function vyber(t: Jizda, W: Dvojice, m: Konec, { kap, tek, rz }: Vuz, palivo = 0): { L: Kus[]; proc?: Proc } {
  const chce = m ? t.zpet : t.tam,
    ze = zeSkl(t, !m),
    dom = doSkl(t, !m),
    cil = (1 - m) as Konec;
  if (!chce) return { L: [] };
  if (jenTam(chce)) {
    const i = vecT(chce),
      [mam, kus] = W.jen(m, i),
      vic = (kap + (tece(i) ? tek : 0)) / objem(i);
    let n = Math.min(vic, mam);
    if (n < 1) return { L: [], proc: 'sklad' };
    n = Math.min(n, W.volno(cil, i));
    if (n < 1) return { L: [], proc: 'plno' };
    n = Math.floor(Math.min(n, naZbozi(W, palivo) / kus) + 1e-6);
    if (n < 1) return { L: [], proc: 'penize' };
    if (n < Math.min(vic / 4, 6) && (t.ceka || 0) < 2) return { L: [], proc: 'sklad' };
    return { L: [{ z: chce, n, cena: n * kus, vynos: 0, sve: true }] };
  }
  if (chce !== SAM && (ze || dom || jenMoje(chce))) {
    const i = vecT(chce),
      sve = dom || jenMoje(chce),
      zeS = ze || jenMoje(chce),
      vic = (kap + (tece(i) ? tek : 0)) / objem(i),
      k = ZBI[chce];
    // zamčené se neprodává ani řidičem; mezi vlastními sklady se převézt smí
    if (zeS && !sve && jeZam({ i, n: 1 })) return { L: [], proc: 'zamek' };
    if (!zeS && W.shani(m, i)) return { L: [], proc: 'shani' };
    let n = Math.min(vic, zeS ? W.doma(m, i) : kKoupi(W, m, k, 0.45));
    // kde hráč ceny nezná, tam se náklad odhadnout nedá
    if (Number.isNaN(n)) return { L: [] };
    if (n < 1) return { L: [], proc: 'sklad' };
    if (sve) n = Math.min(n, W.volno(cil, i));
    if (n < 1) return { L: [], proc: 'plno' };
    if (!zeS) n = Math.min(n, naZbozi(W, palivo) / (nasobek(W.spotreba(m, k), W.zas(m, k) + W.jine(m, k)) * zaKus(k)));
    n = Math.floor(n + 1e-6);
    // cena během nákupu roste: do té poloviny peněz se musí vejít celá dávka, ne jen první kus
    if (!zeS) while (n >= 1 && Math.round(zaKolik(W, m, k, n)) > naZbozi(W, palivo)) n--;
    if (n < 1) return { L: [], proc: 'penize' };
    // kvůli pár kusům se nejezdí, počká, až se jich nastřádá víc
    if (sve && zeS && n < vic / 4 && (t.ceka || 0) < 2) return { L: [], proc: 'sklad' };
    return {
      L: [{ z: chce, n, cena: zeS ? 0 : zaKolik(W, m, k, n), vynos: sve ? 0 : vynese(W, cil, k, n, W.jede(cil, k)), sve }],
      proc: zeS && n < vic / 2 ? 'sklad' : undefined
    };
  }
  const V = ZBOZI.map((z, k) => ({ z, k, n: 0, cena: 0, vynos: 0, uz: W.jede(cil, k), max: Math.floor(kKoupi(W, m, k, 0.35)) })).filter(
    v => (chce === SAM || v.z.id === chce) && v.max > 0 && W.zas(cil, v.k) > 0 && !W.shani(m, v.z.i)
  );
  if (!V.length && chce !== SAM && W.shani(m, vecT(chce))) return { L: [], proc: 'shani' };
  let volno = kap,
    /** cisterny: berou jen benzín a ten do nich jde dřív než mezi bedny */ volnoT = tek,
    rub = naZbozi(W, palivo),
    dano = 0,
    chudy = false;
  for (let j = 0; j < 18 && volno + volnoT > 0.02; j++) {
    let nej: [(typeof V)[0], number, number, number] | null = null,
      top = 0;
    for (const v of V) {
      const mist = volno + (tece(v.z.i) ? volnoT : 0),
        o = Math.min(v.max - v.n, Math.floor(mist * v.z.ks + 1e-6), Math.max(1, Math.round((Math.max(kap, mist) / 12) * v.z.ks)));
      if (o < 1) continue;
      const c = zaKolik(W, m, v.k, v.n + o),
        y = vynese(W, cil, v.k, v.n + o, v.uz),
        dc = c - v.cena,
        zisk = y - v.vynos - dc,
        // zisk na bednu
        q = (zisk * v.z.ks) / o;
      if (zisk < dc * 0.08 + rz(dano + dc) - rz(dano) || q <= top) continue;
      if (dc > rub) {
        chudy = true;
        continue;
      }
      top = q;
      nej = [v, v.n + o, c, y];
    }
    if (!nej) break;
    const [v, n, c, y] = nej;
    const bed = (n - v.n) / v.z.ks,
      vT = tece(v.z.i) ? Math.min(volnoT, bed) : 0;
    volnoT -= vT;
    volno -= bed - vT;
    rub -= c - v.cena;
    dano += c - v.cena;
    v.n = n;
    v.cena = c;
    v.vynos = y;
  }
  const L = V.filter(v => v.n > 0).map(v => ({ z: v.z.id, n: v.n, cena: v.cena, vynos: v.vynos }));
  return L.length ? { L } : { L, proc: chudy ? 'penize' : 'ztrata' };
}
const ziskZ = (L: Kus[]) => L.reduce((a, q) => a + q.vynos - q.cena, 0);
const kusuV = (V: St[]) => V.reduce((a, s) => a + s.n, 0);
/** Kolik kusů věci už tyhle trasy vezou do vlastního skladu v cíli: pro ně tam místo musí zbýt. `sem` = míří tam trasa? */
const uzVezou = <T extends Jizda>(L: T[], i: string, sem: (t: T) => boolean) =>
  L.reduce(
    (a, t) =>
      a +
      (t.nak?.length && sem(t)
        ? t.nak.reduce((q, [z, b]) => q + (vecT(z) === i && (jenMoje(z) || doSkl(t, t.smer > 0)) ? Math.round(b / objem(i)) : 0), 0)
        : 0),
    0
  );
/** Zač náklad stojí lupičům: co se za něj dalo, u vlastních věcí co vynese. */
const zaCo = (L: Kus[]) => L.reduce((a, q) => a + (q.cena || q.vynos), 0);
/** Vyjet teď z města m? Buď se vyplatí tahle jízda, nebo aspoň cesta tam a zpátky. */
function vyjede(t: Jizda, W: Dvojice, m: Konec, a: Vuz, km: number): { L: Kus[]; proc?: Proc; jet: boolean } {
  const palivo = a.pal(km, m);
  // na půl cesty se nevyjíždí: palivo do cíle musí být z čeho zaplatit
  if (W.hotove && W.rub < palivo) return { L: [], proc: 'palivo', jet: false };
  const { L, proc } = vyber(t, W, m, a, palivo);
  // zpátky nic nevozí: vrací se hned
  if (!(m ? t.zpet : t.tam)) return { L, jet: true };
  if (L.some(q => q.sve)) return { L, jet: true };
  const z = ziskZ(L) - a.rz(zaCo(L)),
    d = vyber(t, W, (1 - m) as Konec, a).L,
    zp = !!(m ? t.tam : t.zpet);
  const jet = (zp && L.length > 0 && z > palivo) || z + ziskZ(d) - a.rz(zaCo(d)) > palivo + a.pal(km, (1 - m) as Konec) || d.some(q => q.sve);
  return { L: jet ? L : [], proc: jet ? undefined : proc || 'ztrata', jet };
}
/** Jeden den na trase. Vrátí zisk bez mezd: co stálo zboží, se odečte, až když se prodá. */
function jedDen(t: Jizda, W: Dvojice, j: { km: number; v: number }, a: Vuz, ujel?: (km: number) => void): number {
  let km = j.v,
    zisk = 0;
  for (let n = 0; n < 20 && km > 0; n++) {
    if (!t.jede) {
      const m: Konec = t.p >= 0.5 ? 1 : 0;
      for (const [z, b, c, V] of t.nak || []) {
        const i = vecT(z),
          ks = V ? kusuV(V) : Math.round(b / objem(i));
        zisk -= c;
        if (jenMoje(z) || doSkl(t, !!m)) {
          W.uloz(m, i, ks, V);
          W.stat?.('trasyKusu', ks);
          continue;
        }
        const v = Math.round(vynese(W, m, ZBI[z], ks));
        W.hni(m, ZBI[z], ks);
        W.rub += v;
        zisk += v;
        W.stat?.('trasyRub', v);
      }
      t.nak = undefined;
      const r = vyjede(t, W, m, a, j.km);
      t.proc = r.proc;
      if (!r.jet) {
        t.ceka = (t.ceka || 0) + 1;
        break;
      }
      for (const q of r.L) {
        const i = vecT(q.z),
          c = Math.round(q.cena);
        let V: St[] | void;
        if (jenTam(q.z)) W.kupJen(m, q.n);
        else if (jenMoje(q.z) || zeSkl(t, !m)) V = W.vezmi(m, i, q.n);
        else W.hni(m, ZBI[q.z], -q.n);
        W.rub -= c;
        // na autě je přesně to, co opravdu zmizelo ze skladu
        (t.nak ||= []).push(V ? [q.z, kusuV(V) * objem(i), c, V] : [q.z, q.n * objem(i), c]);
      }
      t.ceka = undefined;
      t.jede = 1;
      t.smer = m ? -1 : 1;
    }
    const cil = t.smer === 1 ? 1 : 0,
      /** nádrž je z města, odkud se vyjelo, i když mezitím minula půlnoc */ od = (1 - cil) as Konec,
      zb = Math.abs(cil - t.p) * j.km,
      /** peníze mezitím došly: dojede se, kam to stačí */ dost = W.hotove && a.pal(1, od) > 0 ? W.rub / a.pal(1, od) : Infinity,
      u = Math.min(zb, km, dost + 1e-6),
      c = a.pal(u, od);
    if (u >= 0.5) ujel?.(u);
    if (u < Math.min(zb, km) - 1e-6) {
      t.proc = 'palivo';
      t.ceka = (t.ceka || 0) + 1;
      zisk -= Math.min(W.rub, c);
      W.rub = Math.max(0, W.rub - c);
      t.p += (t.smer * u) / j.km;
      break;
    }
    t.ceka = undefined;
    // odhad počítá plnou cenu, výkaz jen to, co se opravdu zaplatilo
    zisk -= W.stat ? Math.min(W.rub, c) : c;
    W.rub = Math.max(0, W.rub - c);
    if (zb > km) {
      t.p += (t.smer * km) / j.km;
      break;
    }
    t.p = cil;
    t.jede = undefined;
    W.dojel?.();
    // vyložit, sehnat náklad, naložit
    km -= zb + j.v * 0.25;
  }
  return zisk;
}
/** Palivo na ujeté kilometry za cenu ve městě, kde se natankovalo. Opravené vodárny ho na trati ušetří řidiči stejně jako hráči. */
const palivoZa = (a: Auto, cena: Ceny, j: Jede) => {
  const d = AUT[a.t];
  return (km: number, od: Konec) =>
    d.pali
      ? (km / 100) *
        d.pali[1] *
        usporaU(a.up) *
        palivoVl(a) *
        naftaV() *
        palivoV() *
        (1 - (j.voda || 0) * 0.5) *
        j.sous *
        j.mraz *
        it(d.pali[0]).val *
        (it(d.pali[0]).zb ? cena[od] : 1)
      : 0;
};
/** Kolikrát je palivo dražší než obvykle v A a v B. */
type Ceny = [number, number];
/** Kolikrát je v městě m palivo do tohohle auta dražší než obvykle. `nas` = násobek ceny zboží v městě. */
const cenaPal = (a: Auto, m: string, nas: (m: string, zb: string) => number | undefined) => {
  const kus = ZB[it(AUT[a.t].pali?.[0] || 'kanystr').zb || ''];
  return (kus && nas(m, kus.id)) || 1;
};
/** Šance, že auto za den jízdy přepadnou: podle kraje, ceny nákladu, stráže a světla. A jestli se ubrání. */
const riziko = (j: Jede, cena: number, straz: number) =>
  clamp((j.neb / 100) * Math.min(1, j.v / j.km) * (0.5 + Math.min(1, cena / 1500)) * Math.pow(0.62, straz) * 0.55, 0, 0.4);
const ubrani = (a: Auto, straz: number) =>
  Math.min(
    1,
    0.18 +
      straz * 0.24 +
      [0, 0.25, 0.35, 0.45][stupen(a.up, 'kulomet')] +
      [0, 0.06, 0.12, 0.2][stupen(a.up, 'ostr')] +
      soucetV(a.vag, 'proraz') * 0.006
  );
/** Kolik stojí spravit auto o tolik procent. */
const oprava = (a: Auto, st: number) => st * 0.4 * Math.sqrt(AUT[a.t].cena / 100);
/** Pod tolik procent auto z trasy odstaví opravna, na tolik dní a na tolik ho spraví. */
const STARE = 12,
  OPRAVNA = 2;
/** Spraví se, na co je: za půlku peněz půlka díry. Bez peněz nic. */
const doOpravny = (a: Auto, st: number, rub: number): { c: number; plna: number; st: number } | null => {
  const plna = Math.max(1, Math.round(oprava(a, 100 - st))),
    c = Math.min(Math.floor(rub), plna);
  return c < 1 ? null : { c, plna, st: st + ((70 - st) * c) / plna };
};
const opotrebi = (t: { a: string; b: string }, km: number) => (km / 100) * (stavCest(t.a, t.b) === 'sucho' ? 0.35 : 0.5);
/** Kolik auto dostane, když ho přepadnou a neubrání se. */
const skodaZa = (a: Auto) => (stupen(a.up, 'pancir') ? 18 * ranaU(a.up) : 22) * skodaV(a);
const vuz = (a: Auto, j: Jede, straz: number, cena: Ceny): Vuz => ({
  kap: kapacita(a),
  tek: soucetV(a.vag, 'nadrz'),
  pal: palivoZa(a, cena, j),
  rz: c => Math.min(0.9, riziko(j, c * skryto(a), straz) * Math.max(0.3, j.km / j.v)) * (1 - ubrani(a, straz)) * (c + oprava(a, skodaZa(a)))
});
const mzda = (straz: number, ridic?: string) => (ridic ? 0 : mzdaRidice()) + straz * MZDA;
export interface Odhad {
  /** průměr za den, když se bude jezdit dva týdny */ den: number;
  /** co by řidič naložil dnes */ tam: Kus[];
  zpet: Kus[];
  proc: [string, string][];
  /** jak staré jsou ceny na druhém konci; undefined = hráč je nezná */ stare?: number;
  /** kolik tvých aut už tu jezdí */ uz: number;
  /** šance na přepadení za den jízdy, v procentech */ neb: number;
  /** tudy se jezdí bez přepadení */ klid: boolean;
  /** kolik kusů za týden přiveze do vlastního skladu */ kusu: number;
  /** řidič nevyjede ani jednou: není z čeho ho zaplatit */ bezMzdy?: boolean;
  /** … nebo není za co natankovat */ bezPaliva?: boolean;
  ne?: string;
}
const DNI = 14;
/** Kolik stráží se na trase vyplatí nejvíc. */
export function kolikStrazi(G: Hra, a: Auto, x: string, y: string, tam: string, zpet: string, K: Sklady = {}): number {
  const L = [0, 1, 2, 3].map(n => odhad(G, a, x, y, tam, zpet, n, K).den);
  return L.indexOf(Math.max(...L));
}
/** Kolik druhu k vezou tyhle trasy do svého konce m. */
const naCeste = (L: Jizda[], m: Konec, k: number) => {
  let n = 0;
  for (const t of L)
    if (t.jede && (t.smer > 0 ? 1 : 0) === m && !doSkl(t, !!m)) for (const q of t.nak || []) if (q[0] === ZBOZI[k].id) n += q[1] * ZBOZI[k].ks;
  return n;
};
/** Tatáž trasa z druhého konce. */
const obrat = (t: Jizda): Jizda => ({
  ...t,
  p: 1 - t.p,
  smer: t.smer > 0 ? -1 : 1,
  tam: t.zpet,
  zpet: t.tam,
  sklad: t.zsk,
  zsk: t.sklad,
  tdo: t.zdo,
  zdo: t.tdo
});
/** Odhad podle cen, které hráč zná: projede se dva týdny nanečisto, i s tím, jak auta sama pohnou cenami. */
export function odhad(G: Hra, a: Auto, x: string, y: string, tam: string, zpet: string, straz: number, K: Sklady = {}, rid?: Crew): Odhad {
  let nebezpeci = 0,
    dnu = 0,
    kusu = 0,
    stal = 0,
    bezP = 0,
    neJede = '',
    stoji = 0;
  const j = jizda(G, a, x, y),
    // cesta, jaká bude za `d` dní: led, sníh i bahno patří k období, a to se do dvou týdnů změní. Každý vůz má svoji
    pozdeji = new Map([[a.id + obdobi(), j]]),
    jDen = (q: Auto, d: number): Jede => {
      const t = S.t,
        o = q.id + obdobi(t + d * 1440);
      if (!pozdeji.has(o)) {
        S.t = t + d * 1440;
        try {
          pozdeji.set(o, jizda(G, q, x, y));
        } finally {
          S.t = t;
        }
      }
      return pozdeji.get(o)!;
    },
    // tankuje se tam, odkud se jede, za cenu, kterou hráč zná
    nafta = (q: Auto) =>
      J.map(m =>
        cenaPal(q, m, (m, zb) => {
          const z = znama(m, zb);
          return z ? z.c / it(ZB[zb].i).val : undefined;
        })
      ) as Ceny,
    /** kolik talónů je na výplaty: leží doma, a odtamtud je může vozit i trasa */ talony = has(skladV(domov()) || S.store, 'talony'),
    ju = umi(j, rid),
    E = svaz(),
    J = [x, y],
    I = J.map(m => IX[kMestu(m)] * M),
    // z ceny se pozná, kolik zboží v městě mají
    Z0 = J.map((m, w) =>
      ZBOZI.map((z, k) => {
        const c = znama(m, z.id)?.c;
        // co tam hráč sám prodal, to ví: cenu to sráží, ale není to zboží, které by se dalo odvézt
        return c === undefined ? NaN : Math.max(E.u[I[w] + k] * LO, E.u[I[w] + k] * 20 * Math.pow(c / BASE[k], -1 / 0.55) - E.t[I[w] + k]);
      })
    ),
    nova: Jizda = {
      tam,
      zpet,
      p: 0,
      smer: 1,
      sklad: K.sklad ? 1 : undefined,
      zsk: K.zsk ? 1 : undefined,
      tdo: K.tdo ? 1 : undefined,
      zdo: K.zdo ? 1 : undefined
    },
    sami: Record<string, boolean>[] = [{}, {}],
    shani = (m: Konec, i: string) => (sami[m][i] ??= samiShani(i, J[m])),
    tyhle = (t: Trasa) => (t.a === x && t.b === y) || (t.a === y && t.b === x),
    // auta, která tu už jezdí, berou z téhož. Jsou, kde jsou, i s tím, co vezou nebo čekají, až vyloží
    jine = trasy()
      .filter(t => t.auto !== a.id && autoT(t) && tyhle(t))
      .map(t => ({
        a: autoT(t)!,
        t: t.a === x ? t : obrat(t),
        s: t.straz,
        rid: ridicT(t),
        stoji: Math.max(0, (t.stoji || 0) - dayN()),
        opr: t.opr?.st
      })),
    /** tvoje auta odjinud, která sem zrovna něco vezou */
    odjinud = trasy().filter(t => t.auto !== a.id && t.nak?.length && !tyhle(t)),
    sem = (m: Konec) => (t: Trasa) => (t.smer > 0 ? t.b : t.a) === J[m],
    /** dva týdny s těmihle auty: co vydělají dohromady, i s opravami a tím, co jim cestou seberou */
    projed = (L: { a: Auto; t: Jizda; s: number; rid?: Crew; stoji?: number; opr?: number }[]) => {
      const Z = Z0.map((q, m) =>
          // co sem na trh už jede odjinud, to cenu srazí taky
          q.map(
            (z, k) =>
              z +
              odjinud.reduce(
                (w, t) =>
                  !sem(m as Konec)(t) || doSkl(t, t.smer > 0)
                    ? w
                    : w + (t.nak || []).reduce((c, n) => (n[0] === ZBOZI[k].id ? c + n[1] * ZBOZI[k].ks : c), 0),
                0
              )
          )
        ),
        pult = J.map(m => zasobaJen(m)),
        // jeden sklad: o kolik se v něm od začátku pohnulo. Co se vyloží, to jde zase naložit, a co odjede, po tom zbude místo
        H: Record<string, number>[] = [{}, {}],
        zakl = J.map(() => ({}) as Record<string, [number, number]>),
        stav0 = (m: Konec, i: string) => (zakl[m][i] ??= [proRidice(J[m], i), mistoV(J[m], i) - uzVezou(odjinud, i, sem(m))]),
        hneSe = (m: Konec, i: string, n: number) => void (H[m][i] = (H[m][i] || 0) + n),
        doma = (m: Konec, i: string) => Math.max(0, stav0(m, i)[0] + (H[m][i] || 0)),
        prostor = (m: Konec, i: string) => stav0(m, i)[1] - (H[m][i] || 0),
        // talóny na výplaty jsou ty samé, které odveze trasa z domova
        dm = J.indexOf(domov()) as Konec | -1,
        tal = () => Math.max(0, talony + ((dm < 0 ? jinam : H[dm].talony) || 0)),
        vyplatT = (n: number) => void (dm < 0 ? (jinam -= n) : hneSe(dm as Konec, 'talony', -n)),
        T = L.map(q => ({
          a: q.a,
          s: q.s,
          moje: q.a === a,
          rid: q.rid,
          stoji: q.stoji || 0,
          /** stav vozu, na kolik ho spraví opravna a kolik z ojetí už je v odhadu započítané */ st: q.a.st,
          opr: q.opr,
          ojeto: 0,
          t: { ...q.t, nak: q.t.nak?.map(n => [...n]) } as Jizda
        })),
        W: Dvojice = {
          zas: (m, k) => Z[m][k],
          jine: (m, k) => E.t[I[m] + k],
          spotreba: (m, k) => E.u[I[m] + k],
          hni: (m, k, n) => void (Z[m][k] = Math.max(E.u[I[m] + k] * 0.3, Z[m][k] + n)),
          jede: (m, k) =>
            naCeste(
              T.map(q => q.t),
              m,
              k
            ),
          doma,
          volno: (m, i) =>
            prostor(m, i) -
            uzVezou(
              T.map(q => q.t),
              i,
              t => (t.smer > 0 ? 1 : 0) === m
            ),
          vezmi: (m, i, n) => hneSe(m, i, -n),
          uloz: hneSe,
          shani,
          jen: (m, i) => [Math.floor(pult[m]), cenaKoupe(i, 1, J[m])],
          kupJen: (m, n) => void (pult[m] -= n),
          rub: S.rub,
          // na palivo musí být i v odhadu: jinak by sliboval cestu, na kterou nikdo nevyjede
          hotove: 1
        };
      let sum = 0,
        jinam = 0;
      for (let d = 0; d < DNI; d++) {
        for (const q of T) {
          const jd = jDen(q.a, d + 1);
          let km = 0;
          if (q.opr != null && q.stoji <= d + 1) {
            q.st = Math.max(q.st, q.opr);
            q.opr = undefined;
          }
          /** auto čeká, najatý řidič svoje dostane */
          const ceka = () => {
            const m = Math.min(mzda(0, q.rid?.name), W.rub + tal()),
              zT = Math.min(Math.ceil(m), tal());
            vyplatT(zT);
            W.rub -= Math.max(0, m - zT);
            sum -= m;
          };
          if (q.stoji > d + 1) {
            ceka();
            continue;
          }
          // ojeté auto odstaví opravna i v odhadu: dva dny se nejezdí a zaplatí se to
          if (q.st < STARE) {
            ceka();
            const o = doOpravny(q.a, q.st, W.rub);
            if (!o) continue;
            W.rub -= o.c;
            // co z toho už odhad započítal jako ojetí, to podruhé neplatí
            sum -= Math.max(0, o.c - q.ojeto);
            q.ojeto = Math.max(0, q.ojeto - o.c);
            q.stoji = d + 1 + OPRAVNA;
            q.opr = o.st;
            continue;
          }
          if (jd.ne) {
            ceka();
            if (q.moje) ((neJede = jd.ne), stoji++);
            continue;
          }
          // řidiči berou i talóny z domova, kus za rubl, a dávají se stranou dřív, než se nakládá
          const kdo = q.rid?.name,
            mz = mzda(q.s, kdo),
            zTal = Math.min(Math.ceil(mz), tal()),
            hot = Math.max(0, mz - zTal);
          // bez výplaty se nejezdí ani v odhadu
          if (mz > 0 && W.rub < hot) {
            if (q.moje) stal++;
            continue;
          }
          W.rub -= hot;
          vyplatT(zTal);
          const J1 = umi(jd, q.rid);
          W.stat = q.moje ? (k, n) => void (k === 'trasyKusu' && (kusu += n)) : undefined;
          const vydelek = jedDen(q.t, W, jd, vuz(q.a, jd, q.s, nafta(q.a)), u => (km += u)),
            m = mzda(km ? q.s : 0, kdo),
            zT = Math.min(Math.ceil(m), zTal);
          vyplatT(zT - zTal);
          W.rub += hot - Math.max(0, m - zT);
          sum += vydelek - m;
          if (q.moje && !km && q.t.proc === 'palivo') bezP++;
          if (!km) continue;
          const cena = (q.t.nak || []).reduce((w, n) => w + (n[2] || n[1] * 60), 0),
            r = riziko(J1, cena * skryto(q.a), q.s),
            p = r * (1 - ubrani(q.a, q.s));
          const ojel = opotrebi({ a: x, b: y }, km * jd.sous);
          q.st = Math.max(2, q.st - ojel);
          q.ojeto += oprava(q.a, ojel);
          sum -= oprava(q.a, ojel) + p * (cena + oprava(q.a, skodaZa(q.a)));
          if (q.moje) ((nebezpeci += r), dnu++);
        }
        for (const m of [0, 1] as const) {
          // trh se vzpamatuje asi o osmnáctinu denně, vlastní dvůr mezitím vyrábí
          Z[m] = Z[m].map((s, k) => s + (Z0[m][k] - s) * 0.055);
          const c = S.cities[J[m]];
          if (c) pult[m] += denneJen(c);
          const tok = tokDne(c);
          for (const i in zakl[m]) {
            const t = (tok[i] || 0) * MIN_DEN;
            // vyrábí se, dokud je kam dávat, a bere se, dokud je z čeho
            hneSe(m, i, t > 0 ? Math.min(t, Math.max(0, prostor(m, i))) : -Math.min(-t, doma(m, i)));
          }
        }
      }
      return sum;
    },
    v = vuz(a, j, straz, nafta(a)),
    /** výplata na první den a kolik z ní pokryjí talóny z domova */ mz1 = mzda(straz, rid?.name),
    tal1 = Math.min(Math.ceil(mz1), talony),
    W0: Dvojice = {
      zas: (m, k) => Z0[m][k],
      jine: (m, k) => E.t[I[m] + k],
      spotreba: (m, k) => E.u[I[m] + k],
      hni: () => {},
      jede: () => 0,
      doma: (m, i) => Math.max(0, proRidice(J[m], i) - (i === 'talony' && J[m] === domov() ? tal1 : 0)),
      volno: (m, i) =>
        volnoV(J[m], i) -
        uzVezou(
          trasy().filter(t => t.auto !== a.id),
          i,
          t => (t.smer > 0 ? t.b : t.a) === J[m]
        ),
      vezmi: () => {},
      uloz: () => {},
      shani,
      jen: (m, i) => [zasobaJen(J[m]), cenaKoupe(i, 1, J[m])],
      kupJen: () => {},
      // výplata se dává stranou dřív, než se nakupuje
      rub: Math.max(0, S.rub - Math.max(0, mz1 - tal1)),
      hotove: 1
    },
    benzin = v.pal(j.km, 0),
    benzinZ = v.pal(j.km, 1),
    V0: { L: Kus[]; proc?: Proc } = W0.rub < benzin ? { L: [], proc: 'palivo' } : vyber(nova, W0, 0, v, benzin),
    // zpátky už jede s tím, co zbylo po nákupu a palivu a co za náklad dostal
    W1: Dvojice = { ...W0, rub: Math.max(0, W0.rub - benzin + ziskZ(V0.L.filter(q => isFinite(q.vynos)))) },
    V1 = vyber(nova, W1, 1, v, benzinZ),
    L0 = V0.L,
    L1 = V1.L;
  // co přidá tohle auto k těm, co tam už jezdí
  const den = j.ne ? 0 : (projed([...jine, { a, t: nova, s: straz, rid }]) - (jine.length ? projed(jine) : 0)) / DNI,
    // když zatím není s čím jet, počítá se s obyčejným nákladem
    neb = (dnu ? nebezpeci / dnu : riziko(ju, 400, straz)) * 100,
    stari = J.map(m => ZBOZI.reduce((q, z) => Math.max(q, znama(m, z.id)?.stari ?? Infinity), 0)),
    stare = Math.max(...stari),
    ks = ({ L, proc }: { L: Kus[]; proc?: Proc }, m: Konec) =>
      (m ? zpet : tam) && (L.length ? !isFinite(ziskZ(L)) : !proc && !isFinite(stari[m]))
        ? 'ceny neznáš'
        : L.length
          ? cz(Math.round(ziskZ(L))) + ' ₽'
          : proc === 'zamek'
            ? 'nic, je to zamčené'
            : proc === 'shani'
              ? 'nic, město to samo shání'
              : proc === 'palivo'
                ? 'nic, není na palivo'
                : 'nic';
  return {
    ne: j.ne,
    den,
    tam: L0,
    zpet: L1,
    stare: isFinite(stare) ? stare : undefined,
    uz: jine.length,
    neb,
    kusu: (kusu / DNI) * 7,
    bezMzdy: !j.ne && stal >= DNI,
    bezPaliva: !j.ne && bezP > 0 && !dnu,
    klid: j.neb < 1,
    proc: [
      ...(stoji ? [[neJede.toLowerCase(), stoji >= DNI ? 'celé dva týdny' : `${mn(stoji, 'den', 'dny', 'dní')} ze ${DNI}`] as [string, string]] : []),
      ['první jízda tam', ks(V0, 0)],
      ['zpátky', ks(V1, 1)],
      ...(L0.some(q => q.cena) ? [['na nákup potřebuje', cz(Math.round(L0.reduce((q, k) => q + k.cena, 0))) + ' ₽'] as [string, string]] : []),
      ...(lehkeLetadlo(a) ? [['náklad', lehkeLetadlo(a)] as [string, string]] : []),
      ...(j.sous < 0.995 ? [['z toho na trajektu', `${cz(Math.round(j.km * (1 - j.sous)))} km, motor stojí`] as [string, string]] : []),
      ['palivo na kolo', '−' + cz(Math.round(benzin + benzinZ)) + ' ₽'],
      ['řidič za den', rid ? 'zadarmo' : '−' + cz(Math.round(mzda(0))) + ' ₽'],
      ...(straz ? [['stráž, když jede', '−' + straz * MZDA + ' ₽'] as [string, string]] : []),
      ['přepadení', neb < 0.5 ? 'skoro nehrozí' : `${Math.round(neb)} % za den`],
      ['jedno kolo', ((q: number) => (q < 1.5 ? 'den' : mn(Math.round(q), 'den', 'dny', 'dní')))((2 * j.km) / j.v + 0.5)]
    ]
  };
}
/** Co je potřeba udělat s autem, než může jezdit samo. */
export const nachystej = (a: Auto): string => (a.nak.length ? 'Nejdřív vylož náklad' : a.st < 20 ? 'Takhle by to nedojelo, napřed oprava' : '');
export function zalozTrasu(G: Hra, a: Auto, x: string, y: string, tam: string, zpet: string, straz: number, K: Sklady = {}, rid?: Crew): string {
  const j = jizda(G, a, x, y);
  if (j.ne) return j.ne;
  const ne = nachystej(a);
  if (ne) return ne;
  const t: Trasa = {
    // auto má trasu nejvýš jednu: s celou jeho značkou se dvě trasy nikdy nespletou
    id: 't' + S.t.toString(36) + a.id,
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
    nova: 1,
    sklad: K.sklad && tam !== SAM ? 1 : undefined,
    zsk: K.zsk && zpet !== SAM ? 1 : undefined,
    tdo: K.tdo && tam !== SAM ? 1 : undefined,
    zdo: K.zdo && zpet !== SAM ? 1 : undefined,
    ridic: rid?.name,
    rid: rid?.id
  };
  if (rid) rid.vyp = 'trasa';
  a.trasa = t.id;
  trasy().push(t);
  zapis('karavana', `Nová trasa: ${misto(x)!.cs} – ${misto(y)!.cs}`);
  return 'ok';
}
export function zrusTrasu(t: Trasa) {
  const a = autoT(t);
  domu(t);
  if (a) {
    a.trasa = undefined;
    // rozdělaná oprava se nedodělá: auto je, jaké bylo, a peníze jsou zpátky
    if (t.opr) kapsa(t.opr.c);
    a.kde = t.p < 0.5 ? t.a : t.b;
    // náklad zůstane na autě
    for (const [z, b, , V] of t.nak || []) for (const s of V || [kusy(vecT(z), Math.round(b / objem(vecT(z))))]) add(a.nak, s);
  }
  S.trasy = trasy().filter(x => x !== t);
}
/** Proč auto čeká, jednou větou. */
export const CEKA: Record<Proc, string> = {
  ztrata: 'až se něco vyplatí',
  sklad: 'až bude ve skladu co vzít',
  plno: 'až se v cíli uvolní sklad',
  penize: 'až budeš mít na zboží',
  zamek: 'zboží máš zamčené',
  shani: 'město to samo shání',
  palivo: 'až bude na palivo',
  oprava: 'až bude na opravu'
};
/** Co trasa vozí, na jeden řádek. */
export const popisT = (t: Trasa) =>
  t.tam === SAM && t.zpet === SAM ? 'vozí, co se vyplatí' : `${t.tam ? zbCs(t.tam) : '–'} / ${t.zpet ? zbCs(t.zpet) : '–'}`;
/** Proč se dnes nejede, podle toho, jak je teď: rozebraný zátaras ani opravená trať nečekají do rána. */
export const neTed = (G: Hra, t: Trasa): string | undefined => {
  const a = t.ne ? autoT(t) : undefined;
  return a ? jizda(G, a, t.a, t.b).ne : undefined;
};
/** Je v opravně, nebo se vzpamatovává z přepadení, a jak dlouho ještě. */
export const odstavka = (t: Trasa): string => {
  const n = (t.stoji || 0) - dayN();
  return n > 0 ? `${t.opr ? 'spravuje se' : 'po přepadení stojí'}, ${mn(n, 'den', 'dny', 'dní')}` : '';
};
/** Co auto právě dělá, pro kartu trasy. */
export function coDela(t: Trasa, ne = t.ne): string {
  if (t.bezM) return 'stojí, řidič čeká na výplatu';
  if (ne) {
    const a = autoT(t),
      d = a && AUT[a.t].kudy === 'voda' ? rozmrzne(t.a, t.b) : 0;
    return `stojí: ${ne.toLowerCase()}${d ? `, popluje ${d}. den` : ''}`;
  }
  if (t.ceka && t.jede && t.proc === 'palivo') return 'stojí na půl cesty, ' + CEKA.palivo;
  if (t.nak?.length) {
    const b = t.nak.reduce((q, n) => q + n[1], 0),
      za = Math.round(t.nak.reduce((q, n) => q + n[2], 0)),
      L = t.nak.map(n => zbCs(n[0]).toLowerCase());
    return `veze ${L.length > 3 ? mn(L.length, 'druh', 'druhy', 'druhů') + ' zboží' : L.length > 1 ? L.slice(0, -1).join(', ') + ' a ' + L[L.length - 1] : L[0]}${za ? ` za ${cz(za)} ₽` : `, ${beden(b)}`}`;
  }
  if (t.ceka) return `${misto(t.p >= 0.5 ? t.b : t.a)!.cs}: čeká, ${CEKA[t.proc || 'ztrata']}`;
  return t.jede ? 'jede naprázdno' : 'vykládá a nakládá';
}
/** Jeden den všech tras. Ráno se hráč dozví, co se stalo. */
export function denTras(G: Hra, N: string[]) {
  const L = trasy(),
    /** výplata jde z domova, ať je hráč kdekoliv */ kasa = skladV(domov()) || S.store;
  if (!L.length) return;
  let celkem = 0,
    ceka = 0,
    such = 0;
  for (const t of [...L]) {
    const a = autoT(t);
    if (!a) {
      domu(t);
      kapsa(t.opr?.c || 0);
      S.trasy = trasy().filter(x => x !== t);
      continue;
    }
    // kdo řídil a už tu není, toho zastoupí najatý
    const rid = ridicT(t);
    if (t.rid && !rid) t.rid = t.ridic = undefined;
    t.dnes = 0;
    // zaplacená oprava je hotová, kdy být měla, i když zrovna není na řidiče
    if (t.opr && (t.stoji || 0) <= dayN()) {
      a.st = Math.max(a.st, t.opr.st);
      delete t.opr;
    }
    delete t.bezM;
    // vůz, který dnes určitě nevyjede, stráž nepotřebuje: na opravu nebo na čekání stačí mít na řidiče
    const stojiJiste = (t.stoji || 0) > dayN() || a.st < STARE || !!jizda(G, a, t.a, t.b).ne,
      mz = mzda(stojiJiste ? 0 : t.straz, t.ridic);
    // řidiči berou i talóny ze skladu, kus za rubl
    const tal = Math.min(Math.ceil(mz), has(kasa, 'talony')),
      hot = Math.max(0, mz - tal);
    if (mz > 0 && S.rub < hot) {
      // bez výplaty se nejezdí
      t.bezM = 1;
      ceka++;
      konec(t);
      continue;
    }
    // talóny na výplatu jdou stranou dřív, než se nakládá: jinak by je řidič odvezl jako zboží
    if (tal) spend([kasa], 'talony', tal);
    /** co z dneška přijde do souhrnu; oprava se hlásí zvlášť */
    const hotovo = (servis = 0) => {
      konec(t);
      celkem += t.dnes + servis;
    };
    /** stráž dostane, jen když se jede */
    const vyplat = (jel: boolean) => {
      const m = jel ? mz : mzda(0, t.ridic),
        z = Math.min(Math.ceil(m), tal),
        h = Math.min(S.rub, Math.max(0, m - z));
      if (tal > z) add(kasa, kusy('talony', tal - z));
      kapsa(-h);
      t.dnes -= h;
    };
    if ((t.stoji || 0) > dayN()) {
      vyplat(false);
      hotovo();
      continue;
    }
    if (a.st < STARE) {
      vyplat(false);
      // hotové je to, až auto z opravny vyjede
      const o = doOpravny(a, a.st, S.rub);
      if (!o) {
        t.proc = 'oprava';
        if ((t.ceka = (t.ceka || 0) + 1) === 1) N.push(`${autoJm(a)} na trase už nejede. Čeká, ${CEKA.oprava}`);
        hotovo();
        continue;
      }
      const { c, plna, st } = o;
      kapsa(-c);
      t.dnes -= c;
      t.ceka = undefined;
      t.stoji = dayN() + OPRAVNA;
      t.opr = { st, c };
      N.push(`${autoJm(a)} je v opravně. Stálo to ${cz(c)} ₽`);
      if (c < plna) N.push(`${autoJm(a)}: na celou opravu peníze nestačily`);
      hotovo(c);
      continue;
    }
    const j = jizda(G, a, t.a, t.b);
    if (j.ne) {
      // zamrzlá řeka, bahno: auto čeká
      t.ne = j.ne;
      vyplat(false);
      hotovo();
      continue;
    }
    delete t.ne;
    const mistni = [t.a, t.b].map(m => cenaPal(a, m, (m, zb) => svaz().m[IX[kMestu(m)] * M + ZBI[zb]])) as Ceny;
    let ujel = 0;
    const Z = zaveje(a, j.pres);
    // výplata se odkládá stranou dřív, než se kupuje zboží a palivo
    t.dnes += jedDen(t, doopravdy(G, t, Math.min(S.rub, hot)), j, vuz(a, j, t.straz, mistni), km => {
      ujel += km;
      // fréza a dělo uklidí jen to, přes co ten den opravdu přejela
      const p = t.p + (t.smer * km) / j.km;
      for (const [z, k] of Z)
        if (k >= Math.min(t.p, p) && k <= Math.max(t.p, p) && S.zatar?.includes(z)) {
          S.zatar = S.zatar.filter(x => x !== z);
          N.push(uklidilCs(z, usekCs(z.k)));
        }
    });
    vyplat(ujel > 0);
    a.st = Math.max(2, a.st - opotrebi(t, ujel * j.sous));
    stat('kmTrasy', Math.round(ujel));
    const cena = (t.nak || []).reduce((q, n) => q + (n[2] || n[1] * 60), 0);
    if (ujel && rid) (rid.dov ||= {}).riz = Math.min(100, (rid.dov.riz || 0) + 0.3);
    if (ujel && R.ch(riziko(umi(j, rid), cena * skryto(a), t.straz))) prepadena(t, a, N);
    // když se dlouho nic neděje, ať o tom hráč ví
    if (t.ceka && t.proc === 'palivo') such++;
    else if (t.ceka === 4) N.push(`${autoJm(a)} na trase: ${coDela(t)}`);
    hotovo();
    // velet se učí, dokud se jezdí. Čekáním na palivo nebo na náklad ne
    if (ujel) cvic('vel', 20, 'trasy' + dayN());
  }
  if (ceka) N.push('Řidiči stojí. Není na výplaty');
  if (such) N.push(such > 1 ? 'Na trasách se stojí. Není na palivo' : 'Na trase se stojí. Není na palivo');
  if (Math.abs(celkem) >= 1) N.push(`Trasy: ${celkem > 0 ? '+' : '−'}${cz(Math.abs(Math.round(celkem)))} ₽`);
}
/** Závěje a zátarasy, přes které se vlak na své trase dostane, a kde na ní leží: 0 v A, 1 v B. */
const zaveje = (a: Auto, L?: string[]): [ZatarS, number][] => {
  if (!L || !S.zatar?.length) return [];
  const K = new Map(cestouZ({ pres: L }).map(q => [q.id, q.k]));
  return naCesteZ(L)
    .filter(z => projede(a, z) && K.has(z.z))
    .map(z => [z, K.get(z.z)!]);
};
function konec(t: Trasa) {
  t.vyd.push(Math.round(t.dnes));
  if (t.vyd.length > 14) t.vyd.shift();
}
/** Skutečné trhy a sklady na obou koncích trasy. */
function doopravdy(G: Hra, t: Trasa, stranou = 0): Dvojice {
  const E = svaz(),
    J = [t.a, t.b],
    I = J.map(m => IX[kMestu(m)]);
  return {
    zas: (m, k) => E.s[I[m] * M + k],
    jine: (m, k) => E.t[I[m] * M + k],
    spotreba: (m, k) => E.u[I[m] * M + k],
    hni: (m, k, n) => E.zmena(I[m], k, n),
    jede: (m, k) =>
      trasy().reduce((q, x) => {
        // jiná auta do téhož města, ať už odkudkoliv
        const kam = x.smer > 0 ? x.b : x.a;
        return x === t || !x.jede || kam !== J[m] || doSkl(x, x.smer > 0)
          ? q
          : q + (x.nak || []).reduce((w, n) => (n[0] === ZBOZI[k].id ? w + n[1] * ZBOZI[k].ks : w), 0);
      }, 0),
    doma: (m, i) => kPrevozu(J[m], i),
    volno: (m, i) =>
      volnoV(J[m], i) -
      uzVezou(
        trasy().filter(x => x !== t),
        i,
        x => (x.smer > 0 ? x.b : x.a) === J[m]
      ),
    vezmi: (m, i, n) => vyndej(skladV(J[m])!, i, n),
    uloz: (m, i, n, V) => {
      // co se vaří nebo nosí, to má svoje vlastnosti a jde do skladu; surovina kde stojí překladiště, tam na jeho rampu a rovnou na pás
      const zvl = V?.some(s => s.u || it(s).slot);
      if (!zvl && J[m] === G.c?.id && G.yard?.privez(i, n)) return;
      for (const s of V || [kusy(i, n)]) add(skladV(J[m])!, s);
    },
    shani: (m, i) => samiShani(i, J[m]),
    jen: (m, i) => [zasobaJen(J[m]), cenaKoupe(i, 1, J[m])],
    kupJen: (m, n) => odeberJen(J[m], n),
    hotove: 1,
    get rub() {
      return S.rub - stranou;
    },
    set rub(v) {
      S.rub = v + stranou;
    },
    stat,
    dojel() {
      if (!t.nova) return;
      delete t.nova;
      cvic('obc', 55, 'trasa');
      cvic('vel', 40, 'trasa');
      stat('tras');
    }
  };
}
function prepadena(t: Trasa, a: Auto, N: string[]) {
  const u = `${misto(t.a)!.cs} – ${misto(t.b)!.cs}`,
    ubr = R.ch(ubrani(a, t.straz));
  stat('prepadene');
  if (ubr) return void N.push(`${u}: přepadení odraženo`);
  a.st = Math.max(4, a.st - skodaZa(a));
  if (t.nak?.length) {
    // ztráta má vždycky důvod, a tím i radu, co s tím
    N.push(
      `${u}: přepadli je ${t.straz ? 'a stráž je neubránila' : 'a jeli bez stráže'}, náklad je pryč (${t.nak.map(n => zbCs(n[0]).toLowerCase()).join(', ')})`
    );
    for (const n of t.nak) t.dnes -= n[2];
    t.nak = undefined;
  } else N.push(`${u}: vůz dostal zásah`);
  t.stoji = dayN() + 1;
  zapis('skull', `Přepadená trasa ${u}`);
}
/** Místo na mapě, kde auto právě je: 0 až 1 po čáře. */
export const kdeJe = (t: Trasa) => t.p;
export const trasaKm = (t: Trasa) => {
  const a = autoT(t),
    km = kmM(t.a, t.b);
  return a && poKoleji(a.t)
    ? poKolejich(t.a, t.b)?.km || km
    : a && AUT[a.t].kudy === 'voda'
      ? poVode(t.a, t.b, false)?.km || km
      : a && AUT[a.t].kudy === 'silnice'
        ? mimoCesty(poSouse(t.a, t.b).km) + poSouse(t.a, t.b).voda
        : a && AUT[a.t].kudy === 'vzduch'
          ? vzduchem(km)
          : km;
};
export { autoT, jeMale, naplneno, objem, take, cityS };

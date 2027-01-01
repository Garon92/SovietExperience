// Karty: s kým, o co a co se stane, když se dohraje. Pravidla samotná jsou v durak.ts.
import { audio } from '../audio/audio';
import { hash, R } from '../core/rng';
import { S, St, add, clamp, dayN, it, jeZam, stat, stejnyKus, take, type Clovek, type Crew, kapsa } from '../core/state';
import { STOLY, type StulD } from '../data/karty';
import type { Hra } from './base';
import type { Styl } from './durak';
import { splnDruhovi } from './druh';
import { vlastnich } from './dvory';
import { maRys, nalada, pamatuj, sklon, tajD, tajRec, uloz, veta } from './lide';
import { lezi } from './parta';
import type { Npc } from './people';
import { diky, splnSpolecnost } from './rozhovor';
import { maVagon, naVlaku } from './souprava';
import { hraciCestujici } from './spolucestujici';
import { cvic } from './vyvoj';
import type { Unit } from './units';
import { dvojice, posun } from './vztahy';

/** Kdo sedí u stolu proti hráči. */
export interface Spoluhrac {
  id: string;
  jm: string;
  por: string;
  f: boolean;
  c: Clovek | Crew;
  /** cestující, který s hráčem jen jede: hraje se s ním jen tak */ cizi?: boolean;
  u?: Unit;
  n?: Npc;
}
export interface Sazka {
  id: 'nic' | 'rub' | 'vec' | 'slovo' | 'sluzba';
  /** o kolik rublů */ rub?: number;
  /** o jejich věc proti hráčově */ jeho?: St;
  moje?: St;
}
const zCrew = (q: Crew): Spoluhrac => ({ id: q.id, jm: q.name.split(' ')[0], por: q.por, f: q.f, c: q });
export const zNpc = (u: Unit): Spoluhrac => ({
  id: u.id,
  jm: u.npc!.name.split(' ')[0],
  por: u.npc!.por,
  f: !!u.npc!.c!.f,
  c: u.npc!.c!,
  u,
  n: u.npc!
});
/** Kdo doma nebo ve vlaku zrovna může zasednout. */
export function spoluhraci(G: Hra): Spoluhrac[] {
  const L = naVlaku() ? S.parta : G.isHome() ? [...S.parta, ...G.c.crew] : S.parta;
  return [...L.filter((q, i) => !lezi(q) && !q.vyp && L.indexOf(q) === i).map(zCrew), ...hraciCestujici(G)];
}
/** Jak kdo hraje: chytrý počítá, odvážný přihazuje a lháři občas přebijí, čím se nemá. */
export function styl({ c, id }: Spoluhrac): Styl {
  const h = hash(id + 'durak') % 100,
    r = (x: string) => maRys(c, x);
  return {
    um: r('chytry')
      ? 0.95
      : r('hrac')
        ? 0.9
        : r('prostoduchy')
          ? 0.1
          : r('blazen')
            ? 0.2
            : clamp(0.36 + h / 260 + ((c.vek || 30) > 58 ? 0.22 : 0) - (r('opilec') ? 0.2 : 0)),
    odv: clamp(0.5 + sklon(c.rysy, 'odv') / 80),
    svin: r('poctivy') || r('pobozny') ? 0 : r('dlouhoprsty') ? 0.65 : r('lhar') ? 0.55 : r('vypocitavy') || r('hrac') ? 0.22 : 0.05
  };
}
/** Nábytek, u kterého se dá hrát. */
export const STOLKY = new Set(['kuch_stul', 'stul', 'stul_prostreny', 'stul_dlouhy', 'stul_caj', 'sachy_stolek']);
export const stulU = (G: Hra): StulD =>
  STOLY[naVlaku() ? (maVagon('salonni') ? 'sukno' : 'vlak') : !G.floor ? (G.fireNear() ? 'ohen' : 'bedna') : G.floor.f < 0 ? 'bedna' : 'voskovka'];

// ——— o co se hraje ———
export const CASTKY = [5, 20, 50, 200, 1000];
/** O kolik se dá hrát: co mají oba. */
export const castky = (n?: Npc) => (n ? CASTKY.filter(x => x <= S.rub && x <= n.rub) : []);
const cenaSt = (s: St) => it(s).val * s.n * (it(s).slot ? 1 + 0.5 * (s.q || 0) : 1);
/** Co by druhý dal do hry: tři nejlepší kusy, které má. */
export const jehoVeci = (n?: Npc): St[] =>
  (n?.goods || [])
    .map(s => ({ ...s, n: Math.min(s.n, it(s).slot ? 1 : Math.max(1, Math.round(18 / Math.max(1, it(s).val)))) }))
    .filter(s => cenaSt(s) >= 6)
    .sort((a, b) => cenaSt(b) - cenaSt(a))
    .slice(0, 3);
/** Čím to hráč dorovná: tři nejbližší věci z batohu, které nemá zamčené. Cizí náklad se neprosází. */
export const mojeVeci = (s: St): St[] => {
  const cil = cenaSt(s),
    me = vlastnich(S.inv);
  return S.inv
    .filter(q => !jeZam(q) && it(q).val > 0 && !q.jm && me(q) >= 1)
    .map(q => ({ ...q, n: it(q).slot ? 1 : clamp(Math.ceil((cil * 0.85) / it(q).val), 1, Math.floor(me(q))) }))
    .filter(q => cenaSt(q) >= cil * 0.75 && cenaSt(q) <= cil * 2.4)
    .sort((a, b) => cenaSt(a) - cenaSt(b))
    .slice(0, 3);
};
/** Ví ještě něco, co by mohl prohrát? Soused zná adresu, jen když ve městě ještě nějaká zbývá. */
export const maSlovo = (p: Spoluhrac, G: Hra) => (!!tajZ(p).taj && !tajZ(p).tajz) || (!!p.n && !p.n.hot.tip && G.maTip());
/** Tajemství podle karty člověka: pomocník si doma nese jen opis z chvíle, kdy se přidal, a co se mezitím vyřešilo, to už neplatí. */
const tajZ = (p: Spoluhrac): { taj?: string; tajz?: number } => S.lide[p.c.id!] || p.c;
/** Cena toho, co ví, kdyby hráč prohrál. */
export const SLOVO = 15;
export const uzHral = (p: Spoluhrac) => (p.n ? (p.n.hot.durak || 0) > 2 : false);
/** Vklady jdou na stůl hned: kdo vstane, o svoje přijde. Než se dohraje, ví se o nich i v uložené hře. */
export function vloz(p: Spoluhrac | undefined, z: Sazka, G?: Hra): boolean {
  if (z.id === 'rub') {
    if (S.rub < z.rub! || !p?.n || p.n.rub < z.rub!) return false;
    kapsa(-z.rub!);
    p.n.rub -= z.rub!;
  } else if (z.id === 'vec') {
    // na stůl jde přesně ten kus, který si hráč vybral: ne jiný stejně dobrý, a nikdy zamčený
    const me = vlastnich(S.inv),
      muj = S.inv.find(q => !jeZam(q) && !q.jm && stejnyKus(q, z.moje!) && me(q) >= z.moje!.n),
      jeho = p?.n?.goods.find(q => stejnyKus(q, z.jeho!) && q.n >= z.jeho!.n);
    if (!muj || !jeho) return false;
    z.moje = take(S.inv, muj, z.moje!.n)!;
    z.jeho = take(p!.n!.goods, jeho, z.jeho!.n)!;
  } else if (z.id === 'slovo') {
    if (S.rub < SLOVO || !p || (G && !maSlovo(p, G))) return false;
    kapsa(-SLOVO);
  }
  if (z.id !== 'nic' && z.id !== 'sluzba') S.stul = { z: { ...z }, kdo: p?.c?.id || '' };
  return true;
}
/** Hra se zavřela uprostřed partie: každému zpátky, co vložil. */
export function vratVklady() {
  const q = S.stul;
  if (!q) return;
  delete S.stul;
  const { z, kdo } = q,
    d = S.lide[kdo]?.dnes;
  if (z.id === 'rub') {
    kapsa(z.rub!);
    if (d) d[2] += z.rub!;
  } else if (z.id === 'vec') {
    add(S.inv, z.moje!);
    if (d) add(d[1], z.jeho!);
  } else if (z.id === 'slovo') kapsa(SLOVO);
}
export interface Vysledek {
  /** co se stalo, krátké řádky */ L: string[];
  got: St[];
  /** co prozradil */ rec?: string;
}
/** Dohráno. `durak`: 0 = hráč, 1… = spoluhráč, −1 = nikdo; `vzdal` = hráč vstal od stolu. */
export function dohraj(G: Hra, P: Spoluhrac[], z: Sazka, durak: number, vzdal = false): Vysledek {
  const L: string[] = [],
    got: St[] = [],
    vyhra = durak > 0,
    p = P[0];
  let rec: string | undefined;
  delete S.stul;
  G.pass(vzdal ? 8 : 18 + 6 * P.length);
  const K = (S.karty ||= { n: 0, v: 0, p: 0 });
  if (K.den !== dayN()) ((K.den = dayN()), (K.dnes = 0));
  // partu sblíží dvě partie za den; rozehraná a opuštěná ani hra s cizím se do nich nepočítá
  const doma = !vzdal && P.some(q => !q.n && !q.cizi);
  if (doma) K.dnes = (K.dnes || 0) + 1;
  if (!vzdal) {
    K.n++;
    if (vyhra) K.v++;
    else if (!durak) K.p++;
    if (vyhra) stat('durak');
    cvic('rec', 10, 'durak' + p.id);
  }
  if (z.id === 'rub') {
    if (vyhra) (kapsa(z.rub! * 2), L.push(`+${z.rub} ₽`));
    else if (durak < 0) (kapsa(z.rub!), (p.n!.rub += z.rub!), L.push('Každému zpátky, co vložil.'));
    else ((p.n!.rub += z.rub! * 2), L.push(`−${z.rub} ₽`));
  } else if (z.id === 'vec') {
    if (vyhra) (add(S.inv, z.moje!), add(S.inv, z.jeho!), got.push(z.jeho!));
    else if (durak < 0) (add(S.inv, z.moje!), add(p.n!.goods, z.jeho!), L.push('Každému zpátky, co vložil.'));
    else (add(p.n!.goods, z.moje!), add(p.n!.goods, z.jeho!), L.push(`${S.zena ? 'Přišla' : 'Přišel'} jsi o ${it(z.moje!).cs.toLowerCase()}.`));
  } else if (z.id === 'slovo') {
    if (vyhra) {
      kapsa(SLOVO);
      const t = tajZ(p);
      if (t.taj && !t.tajz) {
        t.tajz = p.c.tajz = 1;
        rec = tajRec(t as Clovek);
        L.push(veta(tajD(t)?.cs || '', p.f));
      } else if (p.n) {
        p.n.hot.tip = (p.n.hot.tip || 0) + 1;
        rec = G.tip(p.n) || undefined;
      }
      audio.sfx('paper', { vol: 0.8 });
    } else if (durak < 0) kapsa(SLOVO);
    else if (p.n) ((p.n.rub += SLOVO), L.push(`−${SLOVO} ₽`));
    else L.push(`−${SLOVO} ₽`);
  } else if (z.id === 'sluzba' && durak >= 0) {
    // kdo od stolu vstane, prohrál stejně jako u každé jiné sázky
    if (!durak) {
      S.nrg = clamp(S.nrg - 5, 0, 100);
      L.push('Myješ nádobí. Parta se baví.');
    } else L.push(`Nádobí myje ${P[durak - 1].jm}.`);
  }
  // sázka je rozhodnutá. Kdo u stolu padl, tomu nic dalšího nezačne: na přání i sblížení je čas příště
  if (G.poSmrti()) {
    G.save();
    return { L: L.filter(Boolean), got, rec };
  }
  // kdo spolu sedí u karet, ten se sblíží; doma se to počítá dvakrát za den. Kdo o půlnoci odešel, tomu už je to jedno
  const jsou = new Set(
    spoluhraci(G)
      .filter(q => !q.cizi)
      .map(q => q.id)
  );
  for (const q of P) {
    const c = q.c;
    if (!q.n && !jsou.has(q.id)) continue;
    if (q.n) {
      q.n.hot.durak = (q.n.hot.durak || 0) + 1;
      q.n.mood += 1;
      const k = c as Clovek;
      if (!vzdal) pamatuj(k, 'zahral', false);
      // kdo hráče obral, ten si to pamatuje a peníze mu zůstanou, i když se potkali poprvé
      else if (z.id !== 'nic') uloz(k);
      k.vz = clamp(k.vz + (vzdal ? 1 : (z.id === 'nic' ? 10 : vyhra ? 3 : 7) + (nalada(k) === 'smutek' ? 8 : 0)), -100, 100);
      // komu chyběla společnost, ten ji teď měl
      if (!vzdal && k.prani === 'spolecnost') {
        got.push(...splnSpolecnost(G, k));
        L.push(diky(k));
      }
    } else if (doma && K.dnes! < 3) {
      const m = c as Crew;
      m.mood = Math.min(3, m.mood + (durak > 0 && P[durak - 1] === q ? 0.2 : 0.5) + (maRys(m, 'hrac') ? 0.3 : 0));
      m.ver = clamp((m.ver ?? 50) + 1.5, 0, 100);
    }
    // komu z vlastních chyběla společnost, ten ji teď měl taky
    if (!q.n && !vzdal && S.lide[q.id]?.prani === 'spolecnost' && !splnDruhovi(G, c as Crew, [])) L.push(diky(S.lide[q.id]));
  }
  if (P.length > 1 && doma && K.dnes! < 3) {
    for (const [a, b] of dvojice(P.filter(q => jsou.has(q.id)).map(q => q.c as Crew))) posun(a, b, 3 + R.f(0, 2));
    L.push('Parta drží víc pohromadě.');
  }
  G.save();
  return { L: L.filter(Boolean), got, rec };
}

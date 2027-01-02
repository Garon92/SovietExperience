// Co se dá v dílně dělat: vyrobit, vyměnit díl, přidat úpravu, opravit, rozebrat.
import { mn } from '../core/rod';
import { dalsiPal, HORI, kdeCs, kdeStoji, paliva, tady, vydrzi, zatop } from './stanice';
import { jeSnih, ohen } from './hrnec';
import type { Hra } from './base';
import {
  S,
  St,
  cityS,
  it,
  add,
  mk,
  take,
  has,
  spend,
  svoje,
  um,
  mod,
  stat,
  clamp,
  volne,
  vyndejZe,
  ktereKusy,
  kusy,
  dnes,
  pouzij,
  STROP_VYROBY,
  kPraci,
  kg,
  maxKg,
  vahaKs,
  vahaS
} from '../core/state';
import { ITEMS } from '../data/items';
import { MISTA, Misto, nutne, PLANY, Recept, RECEPTY, RECM, ROZ, VENKU_BERE, zbude } from '../data/kraft';
import { dilyVeci, druhVeci, hodiSe, MISTDALSICH, opravaZa, puvodni, slozeny, UPR, vadi } from '../data/dilna';
import { DOVCS, Dov } from '../data/postava';
import { skalaQ } from '../data/bohatstvi';
import { audio } from '../audio/audio';
import { cvic } from './vyvoj';
import { domov, maDomov } from './svet';
import { skladV } from './dvory';
import { MESTO } from '../data/cities';
import { kMestu, misto as naMape } from '../data/mista';
import { NIC, dohromady, naStole, odpracuj, stranou } from './prace';
import { R } from '../core/rng';
import { ponkVsude, rodak } from './pravidla';
import { jakoNove } from './vliv';
import { autaTu, autoJm, vejde, vlakSklad } from './obchod';
import { HROMADKA } from './odlozene';
import { AUT } from '../data/auta';
/** Pro kterou dílnu se zrovna počítá, když v ní hráč nestojí: co leží v jejím skladu a co v ní stojí, to se nemusí shánět. */
let naDalku: string | null = null;
/** Jak dobré místo má teď po ruce. Kufřík s nářadím je malý ponk na cesty. */
export function uroven(G: Hra, st: Misto): number {
  if (st === 'ruce') return 9;
  if (naDalku) return Math.max(um('mecDilna') || (st === 'ponk' && has(S.inv, 'naradi')) ? 1 : 0, S.cities[naDalku]?.stations[st] || 0);
  const l = tady(G, st);
  if (um('mecDilna')) return Math.max(1, l, G.c.stations[st] || 0);
  return l || (st === 'ponk' && has(S.inv, 'naradi') ? 1 : 0);
}
/** Doma se bere i ze skladu, venku jen z batohu. Svěřený náklad se do výroby nepočítá. */
export const kolik = (G: Hra, i: string) => kPraci(S.inv, i) + (naDalku ? kPraci(skladV(naDalku) || [], i) : G.isHome() ? kPraci(S.store, i) : 0);
/** Čím by se peklo v dílně, pro kterou se počítá: rozhodují kamna tam a topivo, které tam je nebo ho hráč nese, ne oheň, u kterého zrovna stojí. */
const ohenV = (G: Hra): ReturnType<typeof ohen> => {
  const c = naDalku && S.cities[naDalku];
  if (!c) return ohen(G);
  const hori = (c.topi || 0) > S.t || Object.keys(HORI).some(i => has(S.inv, i) + has(skladV(naDalku!) || [], i) > 0);
  return c.stations.kamna && hori ? 'kamna' : has(S.inv, 'varic') ? 'varic' : '';
};
/** Z čeho se při práci bere. Náboje z předělané zbraně zůstanou, stejně jako při rozebrání. */
const zasobyPrace = (G: Hra): St[][] => (G.isHome() ? [S.store, S.inv] : [S.inv]);
export const mamSur = (G: Hra, c: [string, number][]) => c.every(([i, n]) => kolik(G, i) >= n);
export const znaPlan = (r: { id: string; plan?: 1 }) => !r.plan || S.plany.includes(r.id);
export { nutne };
/** Co hráč neumí nebo nezná, ať stojí kdekoliv. */
const neumi = (r: Recept) => (!znaPlan(r) ? 'chybí plán' : r.dov && S.dov[r.dov[0]] < r.dov[1] ? `${DOVCS[r.dov[0]].toLowerCase()} ${r.dov[1]}` : '');
const jakouStanici = (r: Recept) => `${MISTA[r.st][0].toLowerCase()}${r.lvl > 1 ? ' ' + r.lvl + '. stupeň' : ''}`;
/** Proč by to nešlo ani doma u dílny, kam hráč teprve dojde. Suroviny se sem nepočítají. Prázdné = půjde. */
export function nepujdeDoma(G: Hra, r: Recept): string {
  const c = G.c,
    b = c.base,
    n = neumi(r);
  if (n) return n;
  const tam = (st: string) => (maDomov(c) && kdeStoji(c, st) === [b.b, b.sec, b.floor, b.flat].join('/') ? c.stations[st] || 0 : 0),
    stoji = tam(r.st),
    l = r.st === 'ruce' ? 9 : Math.max(stoji, um('mecDilna') ? 1 : 0, r.st === 'ponk' && has(S.inv, 'naradi') ? 1 : 0);
  if (l < r.lvl) return (c.stations[r.st] || 0) >= r.lvl ? 'stojí: ' + kdeCs(G, r.st) : jakouStanici(r);
  if (VENKU_BERE[r.id] && !jeSnih()) return VENKU_BERE[r.id][1];
  // kamna bez dřeva a uhlí nic neupečou, na to se přijde tady, ne až doma
  const ohenDoma = has(S.inv, 'varic') || (tam('kamna') > 0 && ((c.topi || 0) > S.t || paliva(true).some(q => q[1] > 0)));
  return NA_OHNI.has(r.id) && !ohenDoma ? 'není čím topit' : '';
}
/** Co se peče, vaří nebo škvaří: bez ohně to nejde. Recepty, do kterých se dřevo dává rovnou, si oheň nesou s sebou. */
export const NA_OHNI = new Set(['chleb', 'chleb.k', 'suchary', 'kompot', 'kompot.j', 'svicka', 'salo']);
/** Proč to teď nejde. Prázdné = jde. */
export function brani(G: Hra, r: Recept, k = 1, mamSe = false): string {
  const n = neumi(r);
  if (n) return n;
  const l = uroven(G, r.st);
  if (l < r.lvl) return !naDalku && G.c.stations[r.st] >= r.lvl ? 'stojí: ' + kdeCs(G, r.st) : jakouStanici(r);
  // co je potřeba venku a na čem se peče, to se pozná dřív než suroviny: jinak by se začalo vyrábět něco, co nejde dodělat
  if (VENKU_BERE[r.id] && !jeSnih()) return VENKU_BERE[r.id][1];
  if (NA_OHNI.has(r.id) && !ohenV(G)) return 'není čím topit';
  if (
    !mamSe &&
    !mamSur(
      G,
      nutne(r).map(([i, n]) => [i, n * k])
    )
  )
    return 'chybí suroviny';
  return '';
}
// ——— polotovary: co chybí a jde to udělat, udělá se cestou ———
export interface Rozpis {
  /** co po čem vyrobit; hotová věc je poslední */ kroky: [Recept, number][];
  chybi: [string, number][];
  /** co se cestou dodělá */ pol: [string, number][];
  /** co se při tom přiloží do kamen */ pal: [string, number][];
  /** kolikrát by nebylo co přiložit; v `chybi` je to jako dřevo */ bezPal: number;
}
/** Rozepíše výrobu i s polotovary, na které má hráč suroviny, místo i um. */
export function rozpis(G: Hra, r: Recept, k = 1): Rozpis {
  let mam: Record<string, number> = {},
    pol: Record<string, number> = {},
    kroky: [Recept, number][] = [];
  const chybi: Record<string, number> = {},
    kol = (i: string) => (mam[i] ??= kolik(G, i)),
    /** Rozepíše jeden recept. Polotovar, na který není z čeho, se nezačne a nic nevezme. Vrátí, jestli je na všechno. */
    jdi = (r: Recept, k: number, cesta: string[]): boolean => {
      let ok = true;
      // co je po ruce hotové, to se odloží napřed: polotovar pro jednu surovinu nesmí sníst druhou
      const zbyva = nutne(r).map(([i, n]) => {
        const z = Math.min(kol(i), n * k);
        mam[i] -= z;
        return [i, n * k - z] as const;
      });
      for (const [i, n] of zbyva) {
        const ch = n - kol(i);
        if (ch > 0 && cesta.length < 4) {
          const Q = RECEPTY.filter(x => x.out === i && !ITEMS[i].slot && !cesta.includes(i) && ['', 'chybí suroviny'].includes(brani(G, x))),
            dost = (x: Recept) => nutne(x).every(([j, m]) => kol(j) >= m * Math.ceil(ch / x.n)),
            // napřed z hotového, a když musí vzniknout i něco cestou, zkusí se každý postup
            H = Q.find(dost);
          // jedním postupem, a když to nevyjde, celými várkami z několika
          if (!jeden(H ? [H, ...Q.filter(x => x !== H)] : Q, i, ch, cesta)) smes(Q, i, ch, cesta);
        }
        const zb = kol(i) - n;
        if (zb < 0) {
          ok = false;
          // co chybí uvnitř polotovaru, je jeho věc: hráči chybí ten polotovar
          if (cesta.length > 1) return false;
          chybi[i] = (chybi[i] || 0) - zb;
        }
        mam[i] = Math.max(0, zb);
      }
      kroky.push([r, k]);
      return ok;
    };
  /** Pokryje `ch` kusů věci celými várkami různých postupů. Když to nejde, nechá všechno, jak bylo. */
  const smes = (Q: Recept[], i: string, ch: number, cesta: string[]): boolean => {
    if (Q.length < 2) return false;
    const bylo = [{ ...mam }, { ...pol }, [...kroky]] as const,
      zpet = () => void ([mam, pol, kroky] = [{ ...bylo[0] }, { ...bylo[1] }, [...bylo[2]]]),
      zkus = (q: Recept, kk: number) => (zpet(), !kk || jdi(q, kk, [...cesta, i])),
      /** nejvíc várek jednoho postupu z toho, co je */
      strop = (q: Recept) => {
        let a = 0,
          b = Math.ceil(ch / q.n) + 1;
        while (b - a > 1) {
          const m = (a + b) >> 1;
          if (zkus(q, m)) a = m;
          else b = m;
        }
        return a;
      },
      N = Q.map(q => [q, strop(q)] as const).filter(x => x[1]);
    // ani kdyby si postupy nebraly navzájem suroviny
    if (N.length > 1 && N.reduce((a, [q, m]) => a + q.n * m, 0) >= ch)
      for (let kk = N[0][1]; kk >= 0; kk--) {
        const [q] = N[0];
        if (!zkus(q, kk)) continue;
        if (kk) {
          mam[i] = kol(i) + kk * q.n;
          pol[i] = (pol[i] || 0) + kk * q.n;
        }
        const zb = ch - kk * q.n,
          dal = N.slice(1).map(x => x[0]);
        if (zb <= 0 || jeden(dal, i, zb, cesta) || smes(dal, i, zb, cesta)) return true;
      }
    zpet();
    return false;
  };
  /** Zbytek jedním z postupů. */
  const jeden = (Q: Recept[], i: string, ch: number, cesta: string[]): boolean => {
    for (const q of Q) {
      const kk = Math.ceil(ch / q.n),
        bylo = [{ ...mam }, { ...pol }, [...kroky]] as const;
      if (jdi(q, kk, [...cesta, i])) {
        mam[i] = kol(i) + kk * q.n;
        pol[i] = (pol[i] || 0) + kk * q.n;
        return true;
      }
      [mam, pol, kroky] = [{ ...bylo[0] }, { ...bylo[1] }, [...bylo[2]]];
    }
    return false;
  };
  jdi(r, k, [r.out]);
  // topí se při každém pečení, při kterém už kamna nehoří, a to jen tím, co nepadlo na díly
  const pal: Record<string, number> = {};
  let bezPal = 0;
  // studená kamna bez topiva jsou taky kamna: dřevo k receptu chybí stejně jako mouka
  const pec = ohenV(G) || ((naDalku ? S.cities[naDalku].stations.kamna : G.isHome() && G.c.stations.kamna) ? 'kamna' : '');
  if (kroky.some(([q]) => NA_OHNI.has(q.id)) && pec === 'kamna') {
    const jinde = has(S.inv, 'varic') || (!naDalku && !!G.fireNear());
    let t = S.t,
      hori = (naDalku ? S.cities[naDalku].topi : G.c.topi) || 0;
    for (const [q, n] of kroky) {
      if (NA_OHNI.has(q.id) && hori <= t) {
        const i = dalsiPal(Object.keys(HORI).map(i => [i, kol(i)]))?.[0];
        if (i) ((mam[i] -= 1), (pal[i] = (pal[i] || 0) + 1));
        else if (!jinde) ((chybi.drevo = (chybi.drevo || 0) + 1), bezPal++);
        if (i || !jinde) hori = t + vydrzi(G as any, i || 'drevo');
      }
      t += q.min * Math.sqrt(n);
    }
  }
  return { kroky, chybi: Object.entries(chybi), pol: Object.entries(pol), pal: Object.entries(pal), bezPal };
}
/** Co po výrobě zbude z polotovarů: dělají se po várkách a poslední nemusí padnout celá. */
function zbydePol(Z: Rozpis): [string, number][] {
  const mam: Record<string, number> = {},
    cil = Z.kroky.at(-1)?.[0].out;
  for (const [q, n] of Z.kroky) {
    for (const [i, m] of nutne(q)) mam[i] = Math.max(0, (mam[i] || 0) - m * n);
    mam[q.out] = (mam[q.out] || 0) + q.n * n;
  }
  return Object.entries(mam).filter(([i, n]) => i !== cil && n > 0);
}
/** Jak těžký bude batoh, až bude hotovo, a kolik hotových kusů už hráč neunese. Doma jde všechno do skladu: null. */
export function batohPo(G: Hra, r: Recept, k: number, Z = rozpis(G, r, k)): { kg: number; zem: number } | null {
  if (G.isHome()) return null;
  const kusy = padneKusy(G, Z),
    pryc = ubude(Z).reduce((a, [i, n]) => a + (ITEMS[i].slot ? 0 : vahaKs(i) * n), 0) + kusy.reduce((a, s) => a + vahaS(s), 0),
    po = kg() - pryc + zbydePol(Z).reduce((a, [i, n]) => a + vahaKs(i) * n, 0),
    v = vahaKs(r.out),
    n = r.n * k,
    m = v ? clamp(Math.floor((maxKg() * 1.25 - po) / v + 1e-6), 0, n) : n;
  return { kg: po + m * v, zem: n - m };
}
/** Kolikrát to teď jde vyrobit, i s polotovary. */
export function nejvic(G: Hra, r: Recept, strop = 50): number {
  if (!['', 'chybí suroviny'].includes(brani(G, r))) return 0;
  let a = 0,
    b = strop + 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (rozpis(G, r, m).chybi.length) b = m;
    else a = m;
  }
  return a;
}
/** Dá se to udělat hned, třeba i s tím, že si dílna chybějící kus napřed vyrobí? */
export const jdeHned = (G: Hra, r: Recept): boolean => {
  const b = brani(G, r);
  return !b || (b === 'chybí suroviny' && nejvic(G, r, 1) > 0);
};
/** Co na to doopravdy padne ze zásob, i s tím, co spolknou polotovary. */
export function spotreba(Z: Rozpis): [string, number][] {
  const ber: Record<string, number> = {},
    mam: Record<string, number> = {};
  for (const [q, n] of Z.kroky) {
    for (const [i, m] of nutne(q)) {
      const zb = (mam[i] || 0) - m * n;
      if (zb < 0) ber[i] = (ber[i] || 0) - zb;
      mam[i] = Math.max(0, zb);
    }
    mam[q.out] = (mam[q.out] || 0) + q.n * n;
  }
  return Object.entries(ber);
}
/** Co všechno po výrobě ubude: suroviny i to, co se přitom přiloží do kamen. */
export function ubude(Z: Rozpis): [string, number][] {
  const o = Object.fromEntries(spotreba(Z));
  for (const [i, n] of Z.pal) o[i] = (o[i] || 0) + n;
  return Object.entries(o);
}
/** Co by výroba sebrala do posledního kusu, ačkoli to v receptu nestojí: spolknou to polotovary. Co se jen přiloží, to na kartě vidět je. */
export const padnePosledni = (G: Hra, r: Recept, Z: Rozpis) => {
  const celkem = Object.fromEntries(ubude(Z));
  return spotreba(Z)
    .filter(([i]) => !nutne(r).some(x => x[0] === i) && celkem[i] >= kolik(G, i))
    .map(x => x[0]);
};
/** Které kusy výstroje výroba rozebere na díly: přesně ty, které pak opravdu padnou. */
export const padneKusy = (G: Hra, Z: Rozpis): St[] =>
  spotreba(Z).flatMap(([i, n]) => (ITEMS[i].slot ? ktereKusy(zasobyPrace(G), i, n).map(q => q[1]) : []));
/** Kus, kterého by byla škoda: import a výš se nerozebere bez zeptání. */
export const jeSkoda = (s: St) => (s.q || 0) >= 3;
/** Vyrobí i polotovary. */
export function vyrobVse(G: Hra, r: Recept, k = 1): boolean {
  const Z = rozpis(G, r, k);
  if (Z.chybi.length) return false;
  if (Z.kroky.length < 2) return vyrob(G, r, k);
  // suroviny na všechny kroky se vezmou naráz: než dojde na poslední, kamna ani lidé doma na ně nesáhnou
  const V: St[] = [],
    L = spotreba(Z);
  if (G.poSmrti() || !mamSur(G, L)) return false;
  // odloží se ty samé kusy, které by padly: když se práce přeruší, vrátí se maska taková, jaká byla
  const Ls = zasobyPrace(G);
  for (const [i, n] of L) for (const s of vyndejZe(Ls, i, n)) add(V, s);
  // co zbylo, nebo na co už nedošlo, se vrátí
  const vrat = () => V.splice(0).forEach(s => uloz(G, s)),
    pred = G.rozdelano;
  G.rozdelano = () => (vrat(), pred?.());
  const ok = Z.kroky.every(([q, n], j) => vyrob(G, q, n, V, j < Z.kroky.length - 1));
  G.rozdelano = pred;
  vrat();
  return ok;
}
export const minut = (Z: Rozpis) => Z.kroky.reduce((a, [r, k]) => a + r.min * Math.sqrt(k), 0);
// ——— hledaný recept: visí na obrazovce a věci na něj svítí v kořisti ———
export const hledany = (): Recept | null => (S.pin && RECM[S.pin]) || null;
/** Kde se připnutý recept bude vyrábět: v té dílně, kde si ho hráč připnul, jinak doma. */
export const pinKde = (): string => (S.pinM && S.cities[S.pinM] && maDomov(S.cities[S.pinM]) ? S.pinM : domov());
/** Připne recept, nebo ho sundá. */
export function pripni(G: Hra, r: Recept) {
  S.pin = S.pin === r.id ? undefined : r.id;
  S.pinM = S.pin && maDomov(G.c) ? G.c.id : undefined;
}
/** Stojí hráč v té dílně, pro kterou shání? Vlastní byt v jiném městě to není. */
export const vPinu = (G: Hra): boolean => G.isHome() && pinKde() === G.c.id;
/** Jméno města, kde se připnutý recept bude vyrábět. Prázdné = tady. */
export const pinMesto = (G: Hra): string => (pinKde() === G.c.id ? '' : MESTO[kMestu(pinKde())]?.cs || naMape(pinKde())?.cs || '');
/** Co z chybějícího leží ve vlastním skladu tady a má se vzít s sebou tam, kde se bude vyrábět. */
export const vzitS = (G: Hra, i: string, n: number): number => (G.isHome() && !vPinu(G) ? Math.min(n, Math.floor(kPraci(S.store, i))) : 0);
/** Spočítá něco tak, jako by hráč s tím, co nese, došel do dílny, pro kterou shání. */
const vDilne = <X>(G: Hra, f: () => X): X => {
  const m = pinKde();
  if (vPinu(G) || !m || !S.cities[m]) return f();
  naDalku = m;
  try {
    return f();
  } finally {
    naDalku = null;
  }
};
/** Kolik kusů má hráč do připnutého receptu: u sebe a v dílně, pro kterou shání. */
export const proPin = (G: Hra, i: string): number => vDilne(G, () => kolik(G, i));
/** Kolik kusů ještě chybí do hledaného receptu. */
export const shanim = (G: Hra, i: string): number =>
  vDilne(G, () => {
    const r = hledany();
    if (!r) return 0;
    // co jde cestou udělat z toho, co hráč má, to neshání. Do kamen poslouží i jiné topivo než dřevo
    const Z = rozpis(G, r);
    return Z.chybi.find(x => x[0] === i)?.[1] || (HORI[i] ? Z.bezPal : 0);
  });
/** Jak je na tom hledaný recept: co opravdu chybí, a když nic, tak co ho ještě brání. */
export function stavHledaneho(G: Hra, r: Recept): { C: [string, number][]; ne: string } {
  // co jde vyrobit na místě, to není proč nosit domů
  if (!vPinu(G) && jdeHned(G, r)) return { C: [], ne: '' };
  const [C, b] = vDilne(G, () => {
    const C = rozpis(G, r).chybi;
    return [C, C.length ? '' : brani(G, r)] as const;
  });
  // na suroviny, které si dílna umí dodělat sama, se nečeká: to, že v zásobách ještě nejsou, hotovému rozpisu nevadí
  if (!C.length && (!b || b === 'chybí suroviny') && !vPinu(G))
    return { C, ne: pinMesto(G) ? `vyrobíš to doma (${pinMesto(G)})` : 'vyrobíš to doma' };
  return {
    C,
    ne:
      !b || b === 'chybí suroviny' ? '' : b.startsWith('stojí: ') ? `${MISTA[r.st][0].toLowerCase()} ${b}` : /^chybí|^není/.test(b) ? b : 'chybí ' + b
  };
}
const DOVM: Record<Misto, Dov> = { ruce: 'mec', ponk: 'mec', sici: 'mec', lekar: 'lec', zbrojnice: 'mec', kamna: 'var' };
let plnoT = -1e4;
/** Co z práce vzniklo: doma do skladu, jinde do batohu. Do plného vlaku se nic nenacpe, zbytek zůstane u hráče. */
export function uloz(G: Hra, s: St) {
  if (!G.isHome()) {
    // jinde do batohu, kolik hráč unese; přes to už nic nepřibude, zbytek leží u nohou jako každá odložená věc
    const n = clamp(vejde('batoh', s.i, s), 0, s.n);
    if (n > 0) add(S.inv, { ...s, n });
    if (n >= s.n) return;
    G.drop(G.me.x, G.me.z, [{ ...s, n: s.n - n }], HROMADKA);
    if (performance.now() - plnoT > 1500) G.ui.toast('Víc neuneseš, zbytek leží u tebe na zemi', 'weight', -1);
    plnoT = performance.now();
    return;
  }
  const n = Math.min(s.n, vejde('sklad', s.i));
  if (n > 0) add(S.store, { ...s, n });
  if (n >= s.n) return;
  add(S.inv, { ...s, n: s.n - Math.max(0, n) });
  if (performance.now() - plnoT > 1500) G.ui.toast('Vlak je plný, zbytek máš v batohu', 'crate', -1);
  plnoT = performance.now();
}
/** Co z rukou vyjde: jakost, která je jistá, a kolik kusů ze sta bude jaké. Rozhoduje mechanika a dílna, ne to, jak bohaté je město. */
export function jakostVyroby(G: Hra, r: Recept): { jiste: number; stesti: number; P: number[] } {
  const l = r.st === 'ruce' ? 1 : Math.max(1, uroven(G, r.st)),
    um0 = S.dov[DOVM[r.st]],
    jiste = Math.min(2, l - 1 + (um0 >= 60 ? 1 : 0)),
    stesti = um0 * 1.4 + l * 12 + mod('oprava'),
    P = skalaQ(0, STROP_VYROBY, stesti);
  for (let i = 0; i < jiste; i++) ((P[jiste] += P[i]), (P[i] = 0));
  return { jiste, stesti, P };
}
/** V = suroviny, které si výroba vzala předem; pol = polotovar, zůstane u nich na další krok. */
export function vyrob(G: Hra, r: Recept, k = 1, V?: St[], pol = false): boolean {
  if (G.poSmrti() || brani(G, r, k, !!V)) return false;
  // do kamen se přiloží, když v nich nehoří; jinak poslouží sud nebo vařič
  // svěřeným nákladem se při práci netopí, i kdyby nic jiného po ruce nebylo
  if (NA_OHNI.has(r.id) && ohen(G) === 'kamna' && paliva().some(q => q[1] > 0)) zatop(G);
  const cena = nutne(r).map(([i, n]) => [i, n * k] as [string, number]);
  if (!odpracuj(G, r.min * Math.sqrt(k), stranou(V ? [V] : zasobyPrace(G), cena))) return false;
  const d = ITEMS[r.out],
    J = jakostVyroby(G, r),
    kus = d.slot ? r.n * k : 1;
  for (let i = 0; i < kus; i++) {
    const s = d.slot ? mk(r.out, 1, J.stesti, J.jiste, 0, STROP_VYROBY, 1) : kusy(r.out, r.n * k);
    if (d.slot && r.id !== r.out) s.rc = r.id;
    if (pol) add(V!, s);
    else uloz(G, s);
  }
  cvic(DOVM[r.st], 14 + r.lvl * 12 + (r.plan ? 30 : 0), 'v:' + r.id);
  stat('vyrobeno', k);
  S.stats['v:' + r.out] = (S.stats['v:' + r.out] || 0) + r.n * k;
  audio.sfx(r.st === 'kamna' ? 'ohen' : r.lvl >= 2 && r.st === 'ponk' ? 'svar' : r.st === 'ponk' ? 'pila' : 'build');
  // zkušenost dá jen něco nového, ne stý hřebík za den
  if (dnes('vyr:' + r.id) < 3) G.xp(4 + r.lvl * 4);
  pouzij('vyr:' + r.id);
  G.checkGoals();
  return true;
}
/** Kde věc je. */
/** Kde věc leží: batoh, sklad, auto venku nebo hromádka či skříň po ruce. */
export const misto = (s: St): St[] | null =>
  [S.inv, S.store, ...autaTu().map(a => a.nak), ...Object.values(cityS().boxes || {})].find(L => L.includes(s)) || null;
/** Kde kus leží, slovem a ikonou: dva stejné jinak od sebe nejdou poznat a z vozu není sklad. */
export function kdeLezi(s: St): [ikona: string, kde: string] {
  if (Object.values(S.eq).includes(s)) return ['body', 'na sobě'];
  const L = misto(s);
  if (L === S.inv) return ['bag', 'v batohu'];
  const v = (L === S.store && vlakSklad()) || autaTu().find(a => a.nak === L);
  if (v) return [AUT[v.t].ic, autoJm(v)];
  if (!L || L === S.store) return ['crate', 've skladu'];
  return Object.entries(cityS().boxes || {}).some(([k, x]) => x === L && /^(pytel|u:)/.test(k)) ? ['bag', 'na zemi'] : ['search', 've skříni'];
}
/** Má ho hráč ještě? Zatímco pracoval na jiném, mohl si ho ze skladu někdo vzít. */
export const maHo = (s: St): boolean => Object.values(S.eq).includes(s) || !!misto(s);
export const dily = (s: St): string[] => s.mt || puvodni(ITEMS[s.i]);
export function cenaDilu(s: St, i: number, m: string): [string, number][] {
  return [[m, dilyVeci(ITEMS[s.i])[i].n]];
}
/** Krátce do seznamu; čím se to dá spravit, říká naCem. */ export const NENI_KDE = 'není na čem';
/** Ponk, nebo šicí stroj u látek. */
export const kdeSe = (s: St): Misto => (['odev', 'zada'].includes(druhVeci(ITEMS[s.i]) || '') ? 'sici' : 'ponk');
/** Co k té práci pomůže, když není po ruce nic: každá z těch věcí stačí sama. */
export const naCem = (s: St): string => `Pomůže ${kdeSe(s) === 'sici' ? 'šicí stroj, ponk' : 'ponk'} nebo kufřík nářadí.`;
export const dosah = (G: Hra, s: St): boolean => uroven(G, kdeSe(s)) > 0 || uroven(G, 'ponk') > 0;
/** Jaký kus to bude po výměně dílu: i s tím, že nový díl věc omladí. Líp než opravou to nepůjde. */
export function poVymene(G: Hra, s: St, i: number, m: string): St {
  const mt = dily(s).map((x, j) => (j === i ? m : x)),
    n: St = { ...s, mt, o: Math.max(Math.min(s.o || 0, dnoOpravy(G)), (s.o || 0) - 12) || undefined };
  if (String(mt) === String(puvodni(ITEMS[s.i]))) delete n.mt;
  return n;
}
export function vymen(G: Hra, s: St, i: number, m: string): boolean {
  // z čeho se ten díl nedělá, tím se nevymění
  if (!dilyVeci(ITEMS[s.i])[i]?.na.includes(m)) return false;
  const c = cenaDilu(s, i, m);
  if (G.poSmrti() || !maHo(s) || !dosah(G, s) || !odpracuj(G, VYMENA_MIN, dohromady(naStole(misto(s), s), stranou(zasobyPrace(G), c)))) return false;
  const stare = dily(s),
    st = stare[i];
  const zpet = zDilu(s, i);
  if (st && ITEMS[st] && zpet) uloz(G, mk(st, zpet));
  const novy = poVymene(G, s, i, m);
  s.mt = novy.mt;
  s.o = novy.o;
  if (!s.mt) delete s.mt;
  prebytek(s);
  cvic('mec', 40, 'dil:' + s.i + i + m);
  audio.sfx('build');
  G.dress();
  return true;
}
/** Kolik materiálu ve věci opravdu je: podle receptu, u nalezené podle toho, co z ní zbude. Nic = neví se, hráč ji nevyrobí. */
function obsah({ i, rc }: St): Record<string, number> | null {
  const r = RECM[rc || i] || RECM[i];
  return r
    ? Object.fromEntries(r.need.map(([x, n]) => [x, n / Math.max(1, r.n)]))
    : ROZ[i]
      ? Object.fromEntries(ROZ[i].map(([x, n]) => [x, n * 2]))
      : null;
}
/** Co se vrátilo z původních dílů, které už ve věci nejsou. `bez` = kromě tohohle. */
function vraceno(s: St, bez = -1): Record<string, number> {
  const d = ITEMS[s.i],
    P = puvodni(d),
    O = obsah(s),
    V: Record<string, number> = {};
  if (s.mt)
    dilyVeci(d).forEach((x, j) => {
      if (j === bez || s.mt![j] === P[j]) return;
      const n = Math.floor(x.n / 2);
      V[P[j]] = (V[P[j]] || 0) + (O ? Math.max(0, Math.min(n, Math.floor((O[P[j]] || 0) - (V[P[j]] || 0)))) : n);
    });
  return V;
}
/** Kolik zbude z dílu, který se vyměňuje: půlka, ale z původního nikdy víc, než v té věci je. */
function zDilu(s: St, i: number): number {
  const d = ITEMS[s.i],
    n = Math.floor(dilyVeci(d)[i].n / 2),
    O = obsah(s),
    m = dily(s)[i];
  return m !== puvodni(d)[i] || !O ? n : Math.max(0, Math.min(n, Math.floor((O[m] || 0) - (vraceno(s, i)[m] || 0))));
}
/** U čeho je lepší míň. */
const DOLU = ['noise', 'kg', 'jam', 'ot', 'ap'],
  BEZNE: Record<string, number> = { ot: 1, mz: 5 };
/** Pojmenovaná věc už něco umí naplno: úprava by se jen zaplatila, nebo by jí dokonce ubrala a nic za to nedala. */
function nicNeprida(s: St, id: string) {
  const a = slozeny(ITEMS[s.i], s) as unknown as Record<string, unknown>,
    b = slozeny(ITEMS[s.i], { ...s, up: [...(s.up || []), id] }) as unknown as Record<string, unknown>;
  return !Object.keys({ ...a, ...b }).some(k => {
    // cena ani zvuk výstřelu nic neumí
    if (k === 'val' || k === 'tich' || JSON.stringify(a[k]) === JSON.stringify(b[k])) return false;
    const x = a[k] ?? BEZNE[k] ?? 0,
      y = b[k] ?? BEZNE[k] ?? 0;
    if (k === 'dmg' && a[k] && b[k]) return (y as number[])[0] + (y as number[])[1] > (x as number[])[0] + (x as number[])[1];
    if (typeof x !== 'number' || typeof y !== 'number') return true;
    return DOLU.includes(k) ? y < x : y > x;
  });
}
/** Úpravy a materiály, které na věc nepatří, se ze starší hry sundají a polovina surovin se vrátí. */
export function srovnejDily() {
  const Ls = [S.inv, S.store, ...Object.values(S.cities).flatMap(c => (c.sklad ? [c.sklad] : [])), ...(S.auta || []).map(a => a.nak)] as St[][],
    lidi = [...S.parta, ...Object.values(S.cities).flatMap(c => c.crew)],
    V = [...Ls.flat(), ...Object.values(S.eq), ...lidi.flatMap(q => Object.values(q.eq || {}))].filter(
      s => s && ITEMS[s.i] && (s.up || s.mt)
    ) as St[];
  for (const s of new Set(V)) {
    const d = ITEMS[s.i],
      k = druhVeci(d),
      H = hodiSe(d).map(u => u.id),
      zle = (s.up || []).filter(id => !H.includes(id));
    for (const id of zle) for (const [i, n] of UPR[id]?.need || []) if (Math.floor(n / 2)) add(S.store, kusy(i, Math.floor(n / 2)));
    if (zle.length) s.up = s.up!.filter(id => H.includes(id));
    if (!s.up?.length) delete s.up;
    if (s.mt && k) s.mt = s.mt.map((m, i) => (dilyVeci(d)[i]?.na.includes(m) ? m : puvodni(d)[i]));
    if (s.mt && (!k || String(s.mt) === String(puvodni(d)))) delete s.mt;
  }
}
export function braniUprave(G: Hra, s: St, id: string): string {
  const u = UPR[id];
  if (!hodiSe(ITEMS[s.i]).includes(u)) return 'sem nepatří';
  if ((s.up || []).includes(id)) return 'už tam je';
  if ((s.up || []).length >= MISTDALSICH(s.q)) return 'není místo';
  const v = vadi(id, s.up);
  if (v) return 'vadí ' + UPR[v].cs.toLowerCase();
  if (u.plan && !S.plany.includes('up:' + id)) return 'chybí plán';
  if (s.jm && nicNeprida(s, id)) return 'téhle nic nepřidá';
  if (u.dov && S.dov[u.dov[0]] < u.dov[1]) return `${DOVCS[u.dov[0]].toLowerCase()} ${u.dov[1]}`;
  if (!dosah(G, s)) return NENI_KDE;
  if (!mamSur(G, u.need)) return 'chybí suroviny';
  return '';
}
/** Do menšího zásobníku se všechno nevejde: náboje navíc spadnou zpátky do batohu. */
function prebytek(s: St) {
  const d = it(s),
    n = (s.z || 0) - (d.mag ?? Infinity);
  if (!d.ammo || n <= 0) return;
  s.z = d.mag;
  add(S.inv, { i: d.ammo, n });
}
/** Kus výbavy, po kterém se při placení sáhne: ten nejhorší, co je po ruce. */
const nejhorsi = (G: Hra, i: string): St | undefined =>
  (G.isHome() ? [S.store, S.inv] : [S.inv])
    .flatMap(L => L.filter(s => s.i === i && !svoje(s)))
    .sort((a, b) => (a.q || 0) - (b.q || 0) || (b.o || 0) - (a.o || 0))[0];
export function uprav(G: Hra, s: St, id: string): boolean {
  if (G.poSmrti() || !maHo(s) || braniUprave(G, s, id)) return false;
  const stul = naStole(misto(s), s);
  // baterka, nůž nebo dalekohled jdou na úpravu jako určitý kus, a až se sundá, vrátí se zase ten
  const kus = UPR[id].need.filter(([i]) => ITEMS[i].slot).map(([i]) => nejhorsi(G, i))[0],
    vzor = kus && { ...kus, n: 1 };
  if (!odpracuj(G, UPRAVA_MIN, dohromady(stul, stranou(zasobyPrace(G), UPR[id].need)))) return false;
  s.up = [...(s.up || []), id];
  if (vzor) (s.dil ||= {})[id] = vzor;
  prebytek(s);
  cvic('mec', 70, 'up:' + id);
  audio.sfx('build');
  audio.sfx('loot_rare', { vol: 0.5 });
  G.xp(12);
  stat('uprav');
  G.dress();
  return true;
}
/** Co po sundání úpravy zbyde a co se při tom zničí. */
export function zbydeZUpravy(s: St, id: string): { zpet: St[]; pryc: [string, number][] } {
  const kus = s.dil?.[id],
    zpet: St[] = [],
    pryc: [string, number][] = [];
  for (const [i, n] of UPR[id].need) {
    const z = kus?.i === i ? { ...kus } : ITEMS[i].slot && ITEMS[i].cat === 'nastroj' ? { i, n: 1 } : null,
      m = z ? 1 : ITEMS[i].cat === 'nastroj' ? Math.max(1, Math.floor(n / 2)) : Math.floor(n / 2);
    // z dřívější hry se neví, který to byl: vrátí se obyčejný
    if (m) zpet.push(z || mk(i, m));
    if (m < n) pryc.push([i, n - m]);
  }
  return { zpet, pryc };
}
export function sundej(G: Hra, s: St, id: string) {
  if (G.poSmrti() || !maHo(s) || !s.up?.includes(id) || !odpracuj(G, SUNDANI_MIN, naStole(misto(s), s))) return;
  s.up = (s.up || []).filter(x => x !== id);
  if (!s.up.length) delete s.up;
  prebytek(s);
  for (const z of zbydeZUpravy(s, id).zpet) uloz(G, z);
  if (s.dil) delete s.dil[id];
  if (s.dil && !Object.keys(s.dil).length) delete s.dil;
  audio.sfx('clank');
  G.dress();
}
/** Pod jaké opotřebení se s dnešními schopnostmi dostane. */
export const dnoOpravy = (G: Hra) =>
  S.a.roz >= 8 || jakoNove()
    ? 0
    : Math.max(
        0,
        Math.round((G.isHome() || um('mecDilna') || ponkVsude() ? 28 : 42) - S.dov.mec * 0.45 - uroven(G, 'ponk') * 6 - (rodak('stred') ? 10 : 0))
      );
export const cenaOpravy = (s: St): [string, number][] =>
  opravaZa(ITEMS[s.i], s.mt, s.o || 0, (um('mecLevne') || ponkVsude() ? 0.5 : 1) / (1 + mod('oprava') / 100));
export function braniOprave(G: Hra, s: St): string {
  if ((s.o || 0) <= dnoOpravy(G) + 1) return (s.o || 0) < 2 ? 'jako nová' : 'líp to neumíš';
  if (!dosah(G, s) && !ponkVsude()) return NENI_KDE;
  if (!mamSur(G, cenaOpravy(s))) return 'chybí suroviny';
  return '';
}
/** Kolik minut zabere výměna dílu, přidání a sundání úpravy a zdokonalení. */
export const ZDOK_MIN = 60,
  VYMENA_MIN = 20,
  UPRAVA_MIN = 35,
  SUNDANI_MIN = 10;
/** Kolik minut zabere oprava jednoho kusu výbavy. */
export const OPRAVA_MIN = 25;
export function oprav(G: Hra, s: St): boolean {
  if (G.poSmrti() || !maHo(s) || braniOprave(G, s)) return false;
  if (!odpracuj(G, OPRAVA_MIN, dohromady(naStole(misto(s), s), stranou(zasobyPrace(G), cenaOpravy(s))))) return false;
  s.o = dnoOpravy(G) || undefined;
  cvic('mec', 45, 'opr:' + s.i);
  audio.sfx('build');
  G.dress();
  return true;
}
/** Které z nich se opraví, když se půjde jeden po druhém: co spotřebuje první, to na další už není. */
export function keOprave(G: Hra, V: St[]): St[] {
  const vzato: Record<string, number> = {};
  return V.filter(s => {
    if (braniOprave(G, s)) return false;
    const c = cenaOpravy(s);
    if (c.some(([i, k]) => kolik(G, i) - (vzato[i] || 0) < k)) return false;
    for (const [i, k] of c) vzato[i] = (vzato[i] || 0) + k;
    return true;
  });
}
/** Co z věci zbude. */
export function zbytky(s: St, vic = um('mecBourat')): [string, number][] {
  const d = ITEMS[s.i],
    L: Record<string, number> = {},
    u = vic ? 0.75 : 0.5;
  // i věc bez vlastního receptu si pamatuje, podle čeho ji hráč vyrobil
  if (ROZ[s.i] || RECM[s.i] || (s.rc && RECM[s.rc]?.out === s.i)) for (const [i, n] of zbude(s.i, u, s.rc)) L[i] = n;
  else if (d.slot) puvodni(d).forEach((m, j) => ITEMS[m] && dily(s)[j] === m && (L[m] = (L[m] || 0) + 1));
  if (s.mt) {
    const P = puvodni(d),
      O = obsah(s),
      V = vraceno(s);
    // co se vrátilo při výměně, to ve věci už není
    if (O)
      for (const m of new Set(P.filter((m, j) => s.mt![j] !== m))) if (L[m]) L[m] = Math.min(L[m], Math.floor(Math.max(0, (O[m] || 0) - V[m]) * u));
    dilyVeci(d).forEach((x, j) => s.mt![j] !== P[j] && (L[s.mt![j]] = (L[s.mt![j]] || 0) + Math.floor(x.n * u)));
  }
  // úpravy se přidaly navíc: kolik z nich zbude, na výměnách původních dílů nezáleží
  for (const id of s.up || []) for (const [i, n] of UPR[id].need) if (s.dil?.[id]?.i !== i) L[i] = (L[i] || 0) + Math.floor(n * u);
  for (const k of Object.values(s.dil || {})) L[k.i] = (L[k.i] || 0) + 1;
  const V = Object.entries(L).filter(x => x[1] > 0 && ITEMS[x[0]]) as [string, number][];
  return V;
}
/** Co by „Bez ztráty kytičky“ udělala s tím, co hráč nese: nejdřív kde přidá, pak kde ne. */
export function prikladSberu(): string[] {
  const kusu = (s: St, vic: boolean) => zbytky(s, vic).reduce((a, x) => a + x[1], 0),
    L = [...S.inv, ...S.store]
      .filter((s, i, A) => !s.jm && A.findIndex(q => q.i === s.i) === i)
      .map(s => ({ s: { ...s, n: 1 }, a: kusu(s, false), b: kusu(s, true) }))
      .filter(q => q.a || q.b),
    vic = L.filter(q => q.b > q.a).sort((x, y) => y.b - y.a - (x.b - x.a)),
    nic = L.filter(q => q.b === q.a);
  return [...vic.slice(0, 2), ...nic.slice(0, 1)].map(
    q => `${it(q.s).cs}: ${q.b > q.a ? `${q.a} → ${mn(q.b, 'kus', 'kusy', 'kusů')}` : 'pořád ' + mn(q.a, 'kus', 'kusy', 'kusů')}`
  );
}
export const jdeRozebrat = (s: St) => !s.jm && zbytky(s).length > 0;
/** Plány, které hráč ještě nemá a které vedou k téhle věci. Jedna věc se dá dělat i víc způsoby. */
const planyK = (i: string) => PLANY.filter(p => RECM[p].out === i && !S.plany.includes(p));
/** Kolik kusů už rozebral a kolik chybí k plánu. Nic, když se rozebráním nenaučí: všechno už umí, nebo to rozebrat nejde. */
export const kPlanu = (i: string): [number, number] | null => {
  if (!planyK(i).length || !jdeRozebrat({ i, n: 1 })) return null;
  const n = um('mecPlan') || S.cls === 'mechanik' ? 1 : 3;
  return [Math.min(n, S.stats['roz:' + i] || 0), n];
};
/** Jak se k plánu dostat, jednou větou. */
export const kdePlan = (i: string): string => {
  const p = kPlanu(i);
  return p
    ? p[1] > 1
      ? 'Tři rozebrané kusy prozradí, jak se dělá.'
      : 'Rozeber jeden kus a budeš vědět, jak se dělá.'
    : 'Tohle rozebrat nejde. Plán bývá ve vracích a spotřebičích.';
};
/** Co už hráč rozebral dost, to umí vyrobit: hned po posledním kuse, i když mu ke stejnému plánu mezitím stačí kusů míň. */
export function dozrajiPlany(G: Hra, L = Object.keys(S.stats).flatMap(k => (k.startsWith('roz:') ? [k.slice(4)] : []))) {
  for (const i of L) {
    const p = ITEMS[i] && kPlanu(i);
    if (!p || p[0] < p[1]) continue;
    const [prvni, ...dalsi] = planyK(i);
    novyPlan(G, prvni);
    S.plany.push(...dalsi);
  }
}
/** Jak dlouho trvá rozebrat jeden kus, v minutách. */
export const ROZEBER_MIN = 15;
export function rozeber(G: Hra, s: St): [string, number][] | null {
  if (G.poSmrti() || !jdeRozebrat(s)) return null;
  const Z = zbytky(s),
    L = misto(s),
    k = Object.keys(S.eq).find(x => S.eq[x as 'zbran'] === s) as 'zbran' | undefined;
  if (!L && !k) return null;
  // rozebíraný kus leží rozložený na ponku: než je hotovo, nikdo na něj nesáhne, a když není, složí se zpátky
  if (L) take(L, s, 1);
  else delete S.eq[k!];
  let stranou1 = true;
  const vrat = () => {
    if (!stranou1) return;
    stranou1 = false;
    if (!L) return void (S.eq[k!] = s);
    s.n++;
    if (!L.includes(s)) L.push(s);
  };
  if (!odpracuj(G, ROZEBER_MIN, { ...NIC, vrat })) return null;
  const D = Object.values(s.dil || {});
  for (const [i, n] of Z) {
    const K = D.filter(k => k.i === i);
    for (const k of K) uloz(G, { ...k });
    if (n > K.length) uloz(G, mk(i, n - K.length));
  }
  if (s.z! > 0 && it(s).ammo) add(S.inv, { i: it(s).ammo!, n: s.z });
  S.stats['roz:' + s.i] = (S.stats['roz:' + s.i] || 0) + 1;
  cvic('mec', 26, 'roz:' + s.i);
  audio.sfx('clank');
  dozrajiPlany(G, [s.i]);
  G.dress();
  return Z;
}
/** Rozebere kus po kuse, dokud je z čeho a nic do toho nepřijde. Trvá to stejně, jako kdyby je hráč bral po jednom. */
export function rozeberVic(G: Hra, s: St, n: number): { n: number; z: [string, number][] } | null {
  const z: Record<string, number> = {};
  let k = 0;
  for (const celkem = Math.min(n, s.n); k < celkem && s.n > 0 && (!k || misto(s)); k++) {
    const x = rozeber(G, s);
    if (!x) break;
    for (const [i, m] of x) z[i] = (z[i] || 0) + m;
  }
  return k ? { n: k, z: Object.entries(z) } : null;
}
export const jmenoPlanu = (id: string) => (id.startsWith('up:') ? UPR[id.slice(3)]?.cs : ITEMS[RECM[id]?.out || id]?.cs) || id;
/** Plán, který hráč ještě nemá: ze tří náhodných ten na nejlevnější věc. Recept se nemusí jmenovat jako to, co z něj je. */
export function dalsiPlan(id?: string): string | undefined {
  const cena = (p: string) => ITEMS[RECM[p].out].val;
  return R.shuf(PLANY.filter(p => !S.plany.includes(p) && (!id || p === id)))
    .slice(0, 3)
    .sort((a, b) => cena(a) - cena(b))[0];
}
export function novyPlan(G: Hra, id: string) {
  if (S.plany.includes(id)) return;
  S.plany.push(id);
  audio.sfx('level_up', { vol: 0.6 });
  G.ui.banner('Nový plán', jmenoPlanu(id));
  G.xp(20);
}
/** Z rozebraného stroje nebo vraku občas vypadne, jak byl udělaný. */
export function planZVraku(G: Hra, p: number) {
  if (!R.ch(p)) return;
  const L = PLANY.filter(x => !S.plany.includes(x));
  if (L.length) novyPlan(G, R.pick(L.slice(0, Math.max(6, Math.ceil(L.length / 2)))));
}
/** Co všechno se dá z téhle suroviny udělat, do vysvětlivky. */
export const naCo = (i: string): string[] => [...new Set(RECEPTY.filter(r => r.need.some(n => n[0] === i)).map(r => ITEMS[r.out].cs))];
export { hodiSe, clamp };

// Expres přes celou zemi: kudy jede, kde který zrovna je a kdy projede kterou stanicí.
import { S, clamp } from '../core/state';
import { AUT } from '../data/auta';
import { MESTO } from '../data/cities';
import { zastM } from '../data/zastavky';
import type { Auto } from './obchod';
import { JIZDA, klicTrati, usek, type VlakTed } from './koleje';
import { jeZast, velka } from './zastavky';

const DEN = 1440,
  /** ve velkém městě stojí čtvrt hodiny, na konci se otáčí nejmíň šest hodin */ STANI = 15,
  OBRAT = 360,
  /** každý druhý den vyjede další */ PO = 2 * DEN,
  /** kolem domova jede večer, když svítí okna */ VECER = 21 * 60 + 40;
/** Expres jako vůz do nabídky dopravy. Nepatří nikomu, stejně jako osobní vlak. */
const EX1: Auto = { id: 'expres', t: 'expres', kde: '', st: 100, nak: [], up: [] };
export const EXPRES = (): Auto => ((EX1.kde = S.city), (EX1.nak = []), (EX1.zs = undefined), EX1);
export const jeExpres = (a?: Auto | null) => a?.t === 'expres';

interface Rad {
  L: string[];
  /** v kolikáté minutě od výjezdu dojede do které stanice */ C: number[];
  /** kolik minut tam stojí; 0 = projíždí */ st: number[];
  T: number;
  /** za kolik minut je zase na začátku */ P: number;
  /** kolik jich jezdí */ n: number;
}
let rad: Rad | null = null,
  radL: string[] | null = null;
const staviV = (L: string[], i: number) => !i || i === L.length - 1 || (MESTO[L[i]]?.pop || 0) >= 4;
/** Jízdní řád po Velké cestě, i dřív, než po ní něco vyjede. */
function radC(L: string[]): Rad {
  if (rad && radL === L) return rad;
  const km = (AUT.expres.km * JIZDA) / DEN,
    C = [0],
    st = L.map((_, i) => (i && i < L.length - 1 && staviV(L, i) ? STANI : 0));
  for (let i = 1; i < L.length; i++) C.push(C[i - 1] + st[i - 1] + usek(L[i - 1], L[i])[2] / km);
  const T = C[C.length - 1],
    // sudý počet: v tu chvíli, kdy jeden vyjede od západu, vyjede druhý od oceánu
    n = 2 * Math.max(1, Math.ceil((T + OBRAT) / PO));
  radL = L;
  return (rad = { L, C, st, T, P: n * PO, n });
}
/** Jezdí už? Jízdní řád, nebo nic. */
const jezdi = (): Rad | null => {
  const c = S.expres ? velka() : null;
  return c && !c.chybi.length && !c.mosty.length && c.L.length > 1 ? radC(c.L) : null;
};
/** V kolikáté minutě projede místem na trase, když jede na východ. Zastávka leží uprostřed úseku. */
function minutaV(q: Rad, id: string): { m: number; st: number; i: number } | null {
  const i = q.L.indexOf(id);
  if (i >= 0) return { m: q.C[i], st: q.st[i], i };
  const z = zastM(id);
  if (!z) return null;
  for (let j = 1; j < q.L.length; j++) {
    const a = q.L[j - 1];
    if (klicTrati(a, q.L[j]) !== klicTrati(z.a, z.b)) continue;
    const od = q.C[j - 1] + q.st[j - 1],
      p = klicTrati(z.a, z.b).startsWith(a + '|') ? z.p! : 1 - z.p!;
    return { m: od + p * (q.C[j] - od), st: 0, i: j - 1 };
  }
  return null;
}
/** Velká cesta je celá: vyjede první. Kdo ji dostavěl na místě, tomu projede před očima; jinak vyjde na večer u domova. */
export function vypravExpres(doma: string) {
  const c = velka();
  if (!c) return;
  const q = radC(c.L),
    tu = minutaV(q, S.city),
    d = minutaV(q, doma);
  let od = S.t + 60;
  const h = S.t % DEN,
    vecer = (m: number) => S.t - h + (h < VECER - 60 ? 0 : DEN) + VECER - m;
  if (tu && jeZast(S.city)) od = S.t + 95 - tu.m;
  else if (tu) od = vecer(tu.m);
  else if (d) od += po(VECER - od - d.m, DEN);
  S.exOd = [od, S.t];
}
/** Kdy vyjel první a odkdy se jezdí. Starší hra to neví: srovná se podle dne, kdy se cesta dostavěla. */
const zacatek = (): [number, number] => (S.exOd ||= [(S.expres! - 1) * DEN + 21 * 60, (S.expres! - 1) * DEN + 21 * 60]);
/** Zátarasy na trase: mezi kterými stanicemi a odkdy. */
const steny = (q: Rad) =>
  (S.zatar || []).flatMap(z => {
    const i = q.L.findIndex((m, i) => i > 0 && klicTrati(q.L[i - 1], m) === z.k);
    return i > 0 ? [{ i: i - 1, od: (z.od - 1) * DEN }] : [];
  });
const po = (x: number, P: number) => ((x % P) + P) % P;
/** Kdy vyjede expres číslo j: první hned, ostatní postupně z obou konců, jak na ně přijde řada. */
const prvniJ = (q: Rad, j: number): [d: number, prvni: number] => {
  const [d0, t0] = zacatek(),
    d = d0 + j * PO;
  return [d, j ? t0 + po(d - t0, q.P / 2) : d0];
};
/** Kde na své okružní cestě je expres číslo j; null = ještě nevyjel. Před zátarasem stojí ve stanici. */
function kde(q: Rad, j: number, t: number): number | null {
  const [d, prvni] = prvniJ(q, j);
  // chvíli před první jízdou už stojí na nádraží a topí
  if (t < prvni - OBRAT) return null;
  const x = po(t - d, q.P),
    Z = steny(q);
  if (!Z.length) return x;
  const od = Math.max(prvni, Math.min(t, ...Z.map(z => z.od))),
    x0 = po(od - d, q.P),
    dal = Math.min(...Z.flatMap(z => [po(q.C[z.i] - x0, q.P), po(q.P / 2 + q.T - q.C[z.i + 1] - q.st[z.i + 1] - x0, q.P)]));
  return po(x0 + Math.min(t - od, dal), q.P);
}
/** Všechny expresy na mapě. */
export function expresyTed(t = S.t): VlakTed[] {
  const q = jezdi(),
    o: VlakTed[] = [];
  if (!q) return o;
  const n = q.L.length - 1;
  for (let j = 0; j < q.n; j++) {
    const x = kde(q, j, t);
    if (x === null) continue;
    const zpet = x >= q.P / 2,
      y = zpet ? x - q.P / 2 : x;
    // na konci trati stojí a čeká na zpáteční
    if (y >= q.T) {
      o.push({ a: zpet ? q.L[1] : q.L[n - 1], b: zpet ? q.L[0] : q.L[n], t: 1, kind: 'expres', stoji: true });
      continue;
    }
    // stejná cesta pozpátku: měří se od východu
    const e = zpet ? q.T - y : y;
    let i = 0;
    while (i < n - 1 && q.C[i + 1] <= e) i++;
    const ode = q.C[i] + q.st[i],
      p = clamp((e - ode) / (q.C[i + 1] - ode)),
      // i kde se jen projíždí, tam se před zátarasem stojí
      stoji = p < 1e-6;
    if (!zpet)
      o.push(stoji && i ? { a: q.L[i - 1], b: q.L[i], t: 1, kind: 'expres', stoji: true } : { a: q.L[i], b: q.L[i + 1], t: p, kind: 'expres' });
    else o.push(stoji ? { a: q.L[i + 1], b: q.L[i], t: 1, kind: 'expres', stoji: true } : { a: q.L[i + 1], b: q.L[i], t: 1 - p, kind: 'expres' });
  }
  return o;
}
export interface Prujezd {
  /** konečná, kam jede */ kam: string;
  /** ze které strany přijede */ z: string;
  /** za kolik minut tu bude; 0 = už je tu */ za: number;
  /** za kolik minut odjede */ odj: number;
  /** jen projede */ jen: boolean;
}
/** Kdy tudy pojede expres: nejbližší z každé strany první. Když před ním leží zátaras, nepřijede. */
export function expresV(id: string, t = S.t): Prujezd[] {
  const q = jezdi(),
    m = q && minutaV(q, id);
  if (!q || !m || steny(q).length) return [];
  const n = q.L.length - 1,
    o: Prujezd[] = [];
  const trat = jeZast(id),
    zac = !trat && !m.i,
    kon = !trat && m.i === n;
  for (const zpet of [false, true]) {
    // z konečné se odjíždí jen na druhou stranu, a to až se soupravou, která tam stojí
    if (zpet ? zac : kon) continue;
    const st = zac || kon ? q.P / 2 - q.T : m.st,
      x = zac ? q.T - q.P / 2 : kon ? q.T : zpet ? q.P / 2 + q.T - m.m - st : m.m;
    let za = Infinity,
      odjede = Infinity;
    for (let j = 0; j < q.n; j++) {
      const [d, prvni] = prvniJ(q, j),
        od = Math.max(t + 1e-6, prvni),
        // kdy odtud odjede poprvé potom; na konečné stojí před první jízdou jen chvíli
        odj = od + po(d + x + st - od, q.P);
      odjede = Math.min(odjede, odj);
      za = Math.min(za, Math.max(odj - st, prvni - OBRAT) - t);
    }
    o.push({
      kam: zpet ? q.L[0] : q.L[n],
      z: trat ? q.L[zpet ? m.i + 1 : m.i] : zac ? q.L[1] : kon ? q.L[n - 1] : q.L[zpet ? m.i + 1 : m.i - 1],
      za: Math.max(0, za),
      odj: odjede - t,
      jen: !st
    });
  }
  return o.sort((a, b) => a.odj - b.odj);
}
/** Kde se dá z expresu vystoupit: stanice za sebou až na konečnou, kdy tam bude a jak dlouho se do ní jede. */
export function vystupy(od: string, konec: string): { z: string; bude: number; jede: number; km: number }[] {
  const q = jezdi(),
    a = q ? q.L.indexOf(od) : -1,
    b = q ? q.L.indexOf(konec) : -1;
  if (!q || a < 0 || b < 0 || a === b) return [];
  const o: { z: string; bude: number; jede: number; km: number }[] = [];
  for (let i = a; i !== b;) {
    i += b > a ? 1 : -1;
    const e = expresem(od, q.L[i]);
    if (e) o.push({ z: q.L[i], bude: e.za + e.jede, jede: e.jede, km: e.km });
  }
  return o;
}
/** Dá se expresem jet odsud tam? Za kolik minut odjíždí a kolik minut pojede. */
export function expresem(od: string, kam: string): { za: number; jede: number; km: number } | null {
  const q = jezdi();
  if (!q) return null;
  const a = q.L.indexOf(od),
    b = q.L.indexOf(kam);
  if (a < 0 || b < 0 || a === b || !staviV(q.L, a) || !staviV(q.L, b)) return null;
  const p = expresV(od).find(x => x.kam === (b > a ? q.L[q.L.length - 1] : q.L[0]));
  if (!p) return null;
  const [x, y] = a < b ? [a, b] : [b, a];
  let km = 0;
  for (let i = x + 1; i <= y; i++) km += usek(q.L[i - 1], q.L[i])[2];
  return { za: p.odj, jede: q.C[y] - q.C[x] - q.st[x], km };
}

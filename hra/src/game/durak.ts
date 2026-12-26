// Durak, čistá pravidla bez hry kolem: 36 karet, trumfy, přihazování. Kdo zůstane poslední s kartami, je durak. A taky jak hrají ti druzí.
import { R, type Rng } from '../core/rng';

/** Karta 0–35: barva × 9 + hodnota (0 = šestka … 8 = eso). */
export const barva = (k: number) => (k / 9) | 0;
export const hodnota = (k: number) => k % 9;
export const CS_H = ['6', '7', '8', '9', '10', 'В', 'Д', 'К', 'Т'];
export interface Dvojka {
  /** útok a čím je přebitý */ u: number;
  o?: number;
  /** přebito načerno: kdo se kouká, chytí to */ podvod?: 1;
}
export interface Hra {
  /** balík; poslední karta v něm (index 0) je ta otočená s trumfem */ b: number[];
  trumf: number;
  r: number[][];
  st: Dvojka[];
  /** kdo útočí, kdo se brání, kdo je zrovna na řadě */ ut: number;
  ob: number;
  na: number;
  /** kdo už v tomhle kole nepřihodí */ dost: boolean[];
  /** obránce bere, ostatní mu ještě můžou naložit */ bere: boolean;
  /** kolik karet se do kola vejde */ max: number;
  /** odložené karty */ pryc: number[];
  kolo: number;
  /** index duraka, −1 = nikdo, dokud se hraje chybí */ konec?: number;
}
export const kopie = (d: Hra): Hra => ({
  ...d,
  b: d.b.slice(),
  r: d.r.map(x => x.slice()),
  st: d.st.map(x => ({ ...x })),
  dost: d.dost.slice(),
  pryc: d.pryc.slice()
});
export const bije = (d: Hra, o: number, u: number) => (barva(o) === barva(u) ? hodnota(o) > hodnota(u) : barva(o) === d.trumf);
const dalsi = (d: Hra, i: number) => {
  for (let k = 1; k <= d.r.length; k++) {
    const j = (i + k) % d.r.length;
    if (d.r[j].length) return j;
  }
  return i;
};
export function rozdej(n: number, r: Rng = R, zacina?: number): Hra {
  const b = Array.from({ length: 36 }, (_, i) => i);
  for (let i = 35; i > 0; i--) {
    const j = r.int(0, i);
    [b[i], b[j]] = [b[j], b[i]];
  }
  const h: number[][] = Array.from({ length: n }, () => []);
  for (let k = 0; k < 6; k++) for (let i = 0; i < n; i++) h[i].push(b.pop()!);
  const d: Hra = { b, trumf: barva(b[0]), r: h, st: [], ut: 0, ob: 1, na: 0, dost: h.map(() => false), bere: false, max: 6, pryc: [], kolo: 1 };
  // začíná nejnižší trumf, nebo ten, kdo minule vyhrál
  let kdo = zacina ?? -1;
  if (kdo < 0) {
    let m = 99;
    h.forEach((x, i) => x.forEach(k => barva(k) === d.trumf && k < m && ((m = k), (kdo = i))));
    if (kdo < 0) kdo = r.int(0, n - 1);
  }
  noveKolo(d, kdo);
  return d;
}
function noveKolo(d: Hra, ut: number) {
  d.st = [];
  d.bere = false;
  d.dost = d.r.map(() => false);
  const zive = d.r.filter(x => x.length).length;
  if (!d.b.length && zive < 2) {
    d.konec = d.r.findIndex(x => x.length);
    return;
  }
  d.ut = d.r[ut].length ? ut : dalsi(d, ut);
  d.ob = dalsi(d, d.ut);
  d.na = d.ut;
  d.max = Math.min(6, d.r[d.ob].length);
}
/** Karty, které teď smí hráč na řadě vyložit. */
export function smi(d: Hra, kdo = d.na): number[] {
  if (d.konec !== undefined || kdo !== d.na) return [];
  const L = d.r[kdo];
  if (kdo === d.ob) {
    const q = d.st.find(x => x.o === undefined);
    return q ? L.filter(k => bije(d, k, q.u)) : [];
  }
  if (d.st.length >= d.max) return [];
  if (!d.st.length) return L.slice();
  const h = new Set(d.st.flatMap(x => (x.o === undefined ? [x.u] : [x.u, x.o])).map(hodnota));
  return L.filter(k => h.has(hodnota(k)));
}
/** Kdo je další na přihození; −1 = nikdo a kolo končí. */
function naRade(d: Hra): number {
  if (d.st.length >= d.max) return -1;
  for (let k = 0; k < d.r.length; k++) {
    const i = (d.ut + k) % d.r.length;
    if (i === d.ob || d.dost[i] || !d.r[i].length) continue;
    const na = d.na;
    d.na = i;
    const je = smi(d, i).length;
    d.na = na;
    if (je) return i;
    d.dost[i] = true;
  }
  return -1;
}
function uklid(d: Hra) {
  const karty = d.st.flatMap(x => (x.o === undefined ? [x.u] : [x.u, x.o])),
    ut = d.ut,
    ob = d.ob,
    vzal = d.bere;
  if (vzal) d.r[ob].push(...karty);
  else d.pryc.push(...karty);
  d.st = [];
  // dobírá se do šesti: první útočník, pak ostatní, obránce poslední
  for (let k = 0; k <= d.r.length; k++) {
    const i = k === d.r.length ? ob : (ut + k) % d.r.length;
    if (i === ob && k < d.r.length) continue;
    while (d.r[i].length < 6 && d.b.length) d.r[i].push(d.b.pop()!);
  }
  d.kolo++;
  noveKolo(d, vzal ? dalsi(d, ob) : ob);
}
/** Zahraje kartu, nebo „dost“ (útočník končí) či „beru“ (obránce to vzdá). Vrátí, co se stalo. */
export function zahraj(d: Hra, co: number | 'dost' | 'beru', podvod = false): 'karta' | 'dost' | 'beru' | 'odhoz' | 'vzal' {
  const kdo = d.na;
  if (typeof co === 'number') {
    d.r[kdo].splice(d.r[kdo].indexOf(co), 1);
    if (kdo === d.ob) {
      const q = d.st.find(x => x.o === undefined)!;
      q.o = co;
      if (podvod) q.podvod = 1;
    } else d.st.push({ u: co });
    if (kdo !== d.ob && !d.bere) {
      d.na = d.ob;
      return 'karta';
    }
    // nová hodnota na stole: ostatní smí zase přihodit
    if (kdo === d.ob) d.dost = d.r.map(() => false);
    if (!d.r[d.ob].length && !d.bere) return (uklid(d), 'odhoz');
  } else if (co === 'beru') d.bere = true;
  else d.dost[kdo] = true;
  const n = naRade(d);
  if (n < 0) {
    const v = d.bere;
    uklid(d);
    return v ? 'vzal' : 'odhoz';
  }
  d.na = n;
  return co === 'beru' ? 'beru' : co === 'dost' ? 'dost' : 'karta';
}
/** Obránce chycený při podvodu si bere všechno, co leží na stole. */
export function chycen(d: Hra) {
  d.bere = true;
  uklid(d);
}

// ——— jak hrají ti druzí ———
export interface Styl {
  /** 0 = hraje, co má v ruce první, 1 = počítá karty */ um: number;
  /** jak rád utrácí trumfy a přihazuje */ odv: number;
  /** jak často zkusí podvádět */ svin: number;
}
const cena = (d: Hra, k: number) => hodnota(k) + (barva(k) === d.trumf ? 9 : 0);
/** Kolik karet jedné hodnoty drží: dvojice se vyplatí nechat pohromadě. */
const dvojic = (L: number[], k: number) => L.filter(x => hodnota(x) === hodnota(k)).length;

/** Závěr bez balíku ve dvou: každý ví, co má ten druhý, a dá se to dopočítat. Kladné = vyhraje `ja`. */
function dopocti(d: Hra, ja: number, a: number, b: number, h: { n: number }): number {
  if (d.konec !== undefined) return d.konec < 0 ? 0 : d.konec === ja ? -100 : 100;
  if (--h.n < 0) return d.r[1 - ja].length - d.r[ja].length;
  const mne = d.na === ja,
    T: (number | 'dost' | 'beru')[] = smi(d).sort((x, y) => cena(d, x) - cena(d, y));
  if (d.na === d.ob) T.push('beru');
  else if (d.st.length) T.push('dost');
  let nej = mne ? -999 : 999;
  for (const t of T) {
    const q = kopie(d);
    zahraj(q, t);
    const v = dopocti(q, ja, a, b, h);
    if (mne) ((nej = Math.max(nej, v)), (a = Math.max(a, v)));
    else ((nej = Math.min(nej, v)), (b = Math.min(b, v)));
    if (b <= a) break;
  }
  return nej;
}
/** Co zahraje ten, kdo je na řadě. `cerna` = karta, kterou bije načerno. */
export function rozmysli(d: Hra, s: Styl, r: Rng = R): { co: number | 'dost' | 'beru'; cerna?: true } {
  const L = smi(d).sort((a, b) => cena(d, a) - cena(d, b)),
    ja = d.na,
    ruka = d.r[ja],
    brani = ja === d.ob,
    pozde = !d.b.length;
  if (pozde && d.r.length === 2 && s.um > 0.75 && ruka.length + d.r[1 - ja].length < 13) {
    const T: (number | 'dost' | 'beru')[] = [...L];
    if (brani) T.push('beru');
    else if (d.st.length) T.push('dost');
    let nej = -999,
      co = T[0];
    for (const t of T) {
      const q = kopie(d);
      zahraj(q, t);
      const v = dopocti(q, ja, -999, 999, { n: 2600 });
      if (v > nej) ((nej = v), (co = t));
    }
    return { co };
  }
  if (brani) {
    const q = d.st.find(x => x.o === undefined)!;
    if (!L.length) {
      // načerno: karta, která vypadá skoro dobře
      if (r.ch(s.svin) && ruka.length > 1) {
        const x = ruka.filter(k => barva(k) !== d.trumf).sort((a, b) => hodnota(b) - hodnota(a))[0];
        if (x !== undefined) return { co: x, cerna: true };
      }
      return { co: 'beru' };
    }
    if (r.ch((1 - s.um) * 0.25)) return { co: r.pick(L) };
    // radši kartu, která nepřidá novou hodnotu k přihození
    const hod = new Set(d.st.flatMap(x => [x.u, x.o ?? x.u]).map(hodnota)),
      v = (k: number) => cena(d, k) - (hod.has(hodnota(k)) ? 2.5 * s.um : 0) + (dvojic(ruka, k) > 1 ? 0.6 : 0),
      k = L.sort((a, b) => v(a) - v(b))[0],
      drahe = cena(d, k) > 13 - (pozde ? 20 : 0) && cena(d, q.u) < 9;
    // vysoký trumf na šestku se nevyplatí, dokud je z čeho brát
    if (drahe && d.st.length < 3 && d.b.length > 6 && r.ch(0.75 - s.odv * 0.5)) return { co: 'beru' };
    return { co: k };
  }
  if (!d.st.length) {
    if (r.ch((1 - s.um) * 0.35)) return { co: r.pick(ruka) };
    const v = (k: number) => cena(d, k) - (dvojic(ruka, k) - 1) * 2.2 * s.um;
    return { co: L.sort((a, b) => v(a) - v(b))[0] };
  }
  if (!L.length) return { co: 'dost' };
  const k = L[0],
    trumf = barva(k) === d.trumf,
    mez = pozde ? 17 : d.bere ? 4 + s.odv * 3 : 5 + s.odv * 4;
  if (trumf && !pozde && !r.ch(s.odv * 0.12)) return { co: 'dost' };
  if (cena(d, k) > mez) return { co: 'dost' };
  return { co: k };
}
export const vsechnyKarty = (d: Hra) =>
  d.b.length + d.pryc.length + d.r.reduce((a, x) => a + x.length, 0) + d.st.reduce((a, x) => a + (x.o === undefined ? 1 : 2), 0);

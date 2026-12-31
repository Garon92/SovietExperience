// Živá ekonomika Svazu: 343 měst, 12 druhů zboží, zásoby, výroba, spotřeba, karavany, roční doby a otřesy.
// Cena = základ × (zásoba na 20 dní / skutečná zásoba)^0,55. Hráč hýbe stejnými zásobami jako všichni ostatní.
import { CITIES, MESTO } from '../data/cities';
import { KRAJE, KRAJE_SVAZU } from '../data/kraje';
import { ITEMS } from '../data/items';
import { ZBOZI, ZB, ZBI, koho, VYROBA, ZNACKA, OTRESY, BEDNA, Otres, zastane } from '../data/zbozi';
import { clamp, hash, rng } from '../core/rng';

export const N = CITIES.length,
  M = ZBOZI.length,
  LUDI = [0, 1, 3, 8, 20, 50],
  IX: Record<string, number> = Object.fromEntries(CITIES.map((c, i) => [c.id, i]));
const KI: Record<string, number> = Object.fromEntries(KRAJE.map((k, i) => [k.id, i])),
  KR = CITIES.map(c => KI[c.kraj]),
  BASE = ZBOZI.map(z => ITEMS[z.i].val),
  KS = ZBOZI.map(z => z.ks),
  /** o kolik víc se vyrábí, aby byl běžný násobek ceny kolem jedné */ VIC = [1.12, 1.2, 1.25, 1.2, 1.15, 1.3, 1.3, 1.2, 1.2, 1.25, 1.5, 1.3];

// ——— vzdálenosti po silnici, spočítají se jednou ———
const RAD = Math.PI / 180;
let D: Float32Array | null = null,
  NEAR: Uint16Array;
const BL = 45;
export function silnice(): Float32Array {
  if (D) return D;
  D = new Float32Array(N * N);
  const X = CITIES.map(c => [Math.cos(c.lat * RAD) * Math.cos(c.lon * RAD), Math.cos(c.lat * RAD) * Math.sin(c.lon * RAD), Math.sin(c.lat * RAD)]);
  for (let a = 0; a < N; a++)
    for (let b = 0; b < a; b++) {
      const h = Math.hypot(X[a][0] - X[b][0], X[a][1] - X[b][1], X[a][2] - X[b][2]);
      D[a * N + b] = D[b * N + a] = 2 * 6371 * Math.asin(Math.min(1, h / 2)) * 1.25;
    }
  NEAR = new Uint16Array(N * BL);
  for (let a = 0; a < N; a++) {
    const L = [...Array(N).keys()].filter(b => b !== a).sort((x, y) => D![a * N + x] - D![a * N + y]);
    for (let q = 0; q < BL; q++) NEAR[a * BL + q] = L[q];
  }
  return D;
}
export const kmI = (a: number, b: number) => silnice()[a * N + b];

/** Hladký šum: jak se kde zrovna daří, −1 až 1, mění se během devíti dnů. */
const h1 = (x: number) => {
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
};
const sum9 = (seed: number, q: number, d: number) => {
  const t = (d + (q % 9)) / 9,
    a = Math.floor(t),
    f = t - a,
    k = f * f * (3 - 2 * f),
    u = h1(seed + q * 7919 + a * 104729),
    v = h1(seed + q * 7919 + (a + 1) * 104729);
  return (u + (v - u) * k) * 2 - 1;
};
export interface SvazS {
  d: number;
  s: string;
  /** otřesy: druh, město, zboží, do kdy */ o: [number, number, number, number][];
  /** odříznuté kraje: index → do kdy */ x?: Record<number, number>;
  /** kde se dnes obchodovalo: přesná zásoba, ať drobný nákup po načtení nezmizí */ z?: Record<number, number>;
  /** co hráč na trh přinesl a není to základní věc: místo a druh → věc → kusů */ j?: Record<number, Record<string, number>>;
}
/** Kolik si město nechá, i kdyby se kupovalo sebevíc: díl denní spotřeby. */
export const LO = 0.3;
/** kolik z toho, co na trh přinesl hráč, zmizí za den navíc k běžné spotřebě */
const ROZEBEROU = 0.14,
  /** a kolik z denní spotřeby zastane */ SNI = 0.25;
const HI = 170,
  KQ = 255 / Math.log(HI / LO);
export interface Tok {
  a: number;
  b: number;
  k: number;
  n: number;
}
/** Násobek základní ceny při denní spotřebě u a zásobě s. */
export const nasobek = (u: number, s: number) => clamp(Math.pow((u * 20) / Math.max(s, 1e-6), 0.55), 0.3, 5);
/** Kolik stojí dohromady všechny kusy od prázdného skladu až po zásobu s (v násobcích základní ceny). Stejně pro trh, rádio i řidiče. */
export function cenaZasoby(u: number, s: number): number {
  const a = 1 - 0.55,
    // pod nejmenší a nad největší zásobou se cena nehýbe, stejně jako tam, kde naráží na strop nebo na dno
    z = Math.max(u * LO, (u * 20) / 5 ** (1 / 0.55)),
    d = Math.min(u * HI, (u * 20) / 0.3 ** (1 / 0.55)),
    x = clamp(s, z, d);
  return nasobek(u, z) * Math.min(s, z) + ((u * 20) ** 0.55 * (x ** a - z ** a)) / a + nasobek(u, d) * Math.max(0, s - d);
}
export class Svaz {
  s = new Float32Array(N * M);
  u = new Float32Array(N * M);
  p = new Float32Array(N * M);
  /** násobek ceny, přepočítá se po změně zásoby */ m = new Float32Array(N * M);
  /** co hráč prodal a není to základní věc skupiny: leží na trhu jako to, co to je. Cenu sráží, ale zrno z vodky nebude */
  j: Record<number, Record<string, number>> = {};
  /** totéž přepočítané podle hodnoty na kusy základní věci: o tolik je na trhu plněji */ t = new Float32Array(N * M);
  d = 0;
  otresy: [number, number, number, number][] = [];
  odriznuto: Record<number, number> = {};
  /** největší náklady posledního dne */ toky: Tok[] = [];
  /** násobky z posledních dnů (kruhem), pro křivku ceny */ dny: Uint8Array[] = [];
  /** kde se od rána něco koupilo nebo prodalo: tam se zásoba ukládá přesně */ presne = new Set<number>();
  /** rozsvícená města: víc lidí, víc práce */ svit = new Uint8Array(N);
  constructor(
    public seed: number,
    old?: SvazS
  ) {
    const r = rng((seed ^ 0x51ab) >>> 0);
    for (let i = 0; i < N; i++) {
      const c = CITIES[i];
      for (let k = 0; k < M; k++) {
        const z = ZBOZI[k],
          t = ZNACKA[z.id],
          q = i * M + k;
        this.u[q] = z.jí * LUDI[c.pop] * (z.zima ? (c.lat > 62 ? 1.6 : c.lat < 45 ? 0.7 : 1) : 1) * (0.8 + 0.4 * r());
        this.p[q] = z.jí * LUDI[c.pop] * (VYROBA[c.kraj]?.[z.id] || 0.42) * (0.6 + 0.8 * r()) * (t && c.tags.includes(t[0]) ? t[1] : 1);
      }
    }
    // země jako celek vyjde nastejno, rozdíly dělá zeměpis
    for (let k = 0; k < M; k++) {
      let a = 0,
        b = 0;
      for (let i = 0; i < N; i++) {
        a += this.u[i * M + k];
        b += this.p[i * M + k];
      }
      for (let i = 0; i < N; i++) this.p[i * M + k] *= (a / b) * VIC[k];
    }
    if (old) {
      const b = atob(old.s);
      for (let q = 0; q < N * M; q++) this.s[q] = this.u[q] * LO * Math.exp(b.charCodeAt(q) / KQ);
      this.d = old.d;
      // vlastní kopie: zkušební svaz nesmí sahat na ten opravdový
      this.otresy = (old.o || []).map(z => [...z] as [number, number, number, number]);
      this.odriznuto = { ...old.x };
      for (const q in old.z || {}) ((this.s[+q] = old.z![+q]), this.presne.add(+q));
      for (const q in old.j || {}) {
        for (const i in old.j![+q]) if (ITEMS[i]?.zb === ZBOZI[+q % M]?.id) (this.j[+q] ||= {})[i] = old.j![+q][i];
        this.plno(+q);
      }
    } else
      // začátek blízko rovnováhy, ať se svět nemusí dlouho rozjíždět
      for (let q = 0; q < N * M; q++) {
        const v = clamp(1.2 * Math.pow(this.u[q] / this.p[q], 0.4), 0.36, 3.2) * (0.8 + 0.4 * r());
        this.s[q] = this.u[q] * 20 * Math.pow(v, -1 / 0.55);
      }
    this.vse();
  }
  uloz(): SvazS {
    let b = '';
    for (let q = 0; q < N * M; q++) b += String.fromCharCode(clamp(Math.round(Math.log(this.s[q] / this.u[q] / LO) * KQ), 0, 255));
    return {
      d: this.d,
      s: btoa(b),
      o: this.otresy.map(z => [...z] as [number, number, number, number]),
      x: Object.keys(this.odriznuto).length ? { ...this.odriznuto } : undefined,
      ...(Object.keys(this.j).length ? { j: this.kopieJ() } : {}),
      ...(this.presne.size ? { z: Object.fromEntries([...this.presne].map(q => [q, Math.round(this.s[q] * 1000) / 1000])) } : {})
    };
  }
  /** Násobek základní ceny. Zásoba na 20 dní = 1, prázdný sklad = až 5. */
  mul(q: number, st = this.s[q] + this.t[q]) {
    return nasobek(this.u[q], st);
  }
  private kopieJ = () => Object.fromEntries(Object.entries(this.j).map(([q, v]) => [q, { ...v }])) as Record<number, Record<string, number>>;
  /** Přepočítá, jak plno na trhu dělá zboží, které přinesl hráč. */
  private plno(q: number) {
    const v = this.j[q] || {};
    for (const i in v) if (v[i] < 0.005) delete v[i];
    if (!Object.keys(v).length) delete this.j[q];
    this.t[q] = Object.entries(v).reduce((a, [i, n]) => a + (n * ITEMS[i].val) / BASE[q % M], 0);
  }
  /** Na trhu přibude (nebo ubude) n kusů věci. Základní věc rozšíří zásobu města, jiná zůstane tím, čím je. Vrátí, o kolik se to opravdu pohnulo. */
  vec(i: number, co: string, n: number): number {
    const k = ZBI[ITEMS[co].zb!],
      q = i * M + k;
    if (ZBOZI[k].i === co) {
      const s0 = this.s[q];
      this.zmena(i, k, n);
      return this.s[q] - s0;
    }
    const v = (this.j[q] ||= {}),
      n0 = v[co] || 0,
      // víc než na půl roku toho město nevezme, ať je to cokoli
      strop = Math.max(0, ((this.u[q] * HI - this.s[q] - this.t[q]) * BASE[k]) / ITEMS[co].val);
    v[co] = Math.max(0, n0 + Math.min(n, strop));
    const o = v[co] - n0;
    this.ver++;
    this.plno(q);
    this.m[q] = this.mul(q);
    return o;
  }
  /** Kolik kusů věci, která není základní, tu od hráče ještě leží. */
  leziTu = (i: number, co: string) => this.j[i * M + ZBI[ITEMS[co].zb!]]?.[co] || 0;
  private vse() {
    for (let q = 0; q < N * M; q++) this.m[q] = this.mul(q);
  }
  obdobi = () => Math.floor(((((this.d - 1) % 28) + 28) % 28) / 7);
  /** Jeden den. vans = kolik karavan vyjede. */
  /** mění se s každou změnou zásob, ať se ukládá jen, když je co */ ver = 0;
  den(vans = 900) {
    this.d++;
    this.ver++;
    const r = rng((this.seed + this.d * 7919) >>> 0),
      ob = this.obdobi(),
      { s, u, p, m } = this;
    // co způsobil mráz, to s ním i končí
    this.otresy = this.otresy.filter(z => z[3] > this.d && this.mrzne(OTRESY[z[0]], z[1]));
    for (const k in this.odriznuto) if (this.odriznuto[k] <= this.d) delete this.odriznuto[k];
    for (let q = 0; q < 7; q++) if (r() < 0.5) this.otres(r);
    if (r() < 0.05) this.odriznuto[r.int(0, KRAJE_SVAZU.length - 1)] = this.d + r.int(6, 14);
    // co přinesl hráč, to nikdo nevyrábí, nepeče a karavany to neodvezou: den spočítá trh bez toho
    const JQ = Object.keys(this.j).map(Number);
    for (const q of JQ) {
      this.t[q] = 0;
      m[q] = this.mul(q);
    }
    const P = new Float32Array(N * M).fill(1),
      U = new Float32Array(N * M).fill(1);
    for (const [o, i, k] of this.otresy) {
      P[i * M + k] *= OTRESY[o].p;
      U[i * M + k] *= OTRESY[o].u;
    }
    const need = new Float32Array(N);
    for (let k = 0; k < M; k++) {
      const z = ZBOZI[k],
        sp = z.v?.[ob] ?? 1,
        su = z.s?.[ob] ?? 1;
      for (let i = 0; i < N; i++) {
        const q = i * M + k,
          w = 1 + 0.55 * sum9(this.seed, q, this.d),
          sv = this.svit[i],
          made = p[q] * sp * P[q] * w * clamp(Math.pow(m[q], 0.35), 0.5, 1.6) * (sv ? 1.35 : 1),
          eaten = u[q] * su * U[q] * clamp(Math.pow(m[q], -0.8), 0.1, 1.7) * (sv ? 1.25 : 1);
        s[q] = clamp(s[q] + made - eaten, u[q] * LO, u[q] * HI);
        m[q] = this.mul(q);
        need[i] += m[q] * m[q];
      }
    }
    // karavany táhne nouze: vyberou hladové město a hledají, odkud se tam vyplatí jet
    const dist = silnice(),
      T: Tok[] = [];
    for (let q = 0; q < vans; q++) {
      let b = -1;
      for (let t = 0; t < 3; t++) {
        const j = Math.floor(r() * N);
        if (b < 0 || need[j] * (0.6 + 0.8 * r()) > need[b]) b = j;
      }
      if (this.odriznuto[KR[b]]) continue;
      let bg = 0,
        bn = 0,
        ba = -1,
        bk = 0;
      for (let t = 0; t < 12; t++) {
        const a = r() < 0.3 ? Math.floor(r() * N) : NEAR[b * BL + Math.floor(r() * BL)];
        if (a === b || this.odriznuto[KR[a]]) continue;
        const cesta = dist[a * N + b] * 0.55;
        for (let k = 0; k < M; k++) {
          const A = a * M + k,
            B = b * M + k;
          if (m[B] * 0.86 <= m[A]) continue;
          const n = Math.min(s[A] * 0.25, 90 * KS[k], u[B] * 14);
          // horní odhad bez posunu ceny: většinu možností vyřadí bez mocnin
          if (n * BASE[k] * (m[B] * 0.86 - m[A]) - cesta <= bg) continue;
          const g = n * BASE[k] * (this.mul(B, s[B] + n / 2) * 0.86 - this.mul(A, s[A] - n / 2)) - cesta;
          if (g > bg) {
            bg = g;
            bn = n;
            ba = a;
            bk = k;
          }
        }
      }
      if (ba >= 0) {
        this.presun(ba, b, bk, bn);
        T.push({ a: ba, b, k: bk, n: bn });
      }
    }
    // a lidé si to postupně rozeberou
    for (const q of JQ) {
      const v = this.j[q],
        t = Object.entries(v).reduce((a, [i, n]) => a + (n * ITEMS[i].val) / BASE[q % M], 0),
        zb = 1 - clamp((u[q] * SNI + t * ROZEBEROU) / Math.max(t, 1e-6), 0, 1);
      for (const i in v) v[i] *= zb;
      this.plno(q);
      m[q] = this.mul(q);
    }
    this.toky = T.sort((a, b) => b.n * BASE[b.k] - a.n * BASE[a.k]).slice(0, 60);
    const H = new Uint8Array(N * M);
    for (let q = 0; q < N * M; q++) H[q] = Math.round(m[q] * 50);
    this.dny.push(H);
    if (this.dny.length > 30) this.dny.shift();
    this.presne.clear();
  }
  presun(a: number, b: number, k: number, n: number) {
    this.zmena(a, k, -n);
    this.zmena(b, k, n);
  }
  /** Vyzkouší si `f` a vrátí trh tam, kde byl: kolik vynese deset prodejů za sebou, se jinak dopředu neví. */
  nanecisto<T>(f: () => T): T {
    const s = this.s.slice(),
      m = this.m.slice(),
      t = this.t.slice(),
      j = this.kopieJ(),
      p = [...this.presne];
    try {
      return f();
    } finally {
      this.s.set(s);
      this.m.set(m);
      this.t.set(t);
      this.j = j;
      this.presne = new Set(p);
      this.ver++;
    }
  }
  zmena(i: number, k: number, n: number) {
    this.ver++;
    const q = i * M + k;
    this.presne.add(q);
    this.s[q] = clamp(this.s[q] + n, this.u[q] * LO, this.u[q] * HI);
    this.m[q] = this.mul(q);
  }
  private mrzne = (o: Otres, i: number) => o.mraz == null || KRAJE[KR[i]].mraz[this.obdobi()] <= o.mraz;
  private otres(r: ReturnType<typeof rng>) {
    const ob = this.obdobi(),
      W: Record<string, number> = {};
    OTRESY.forEach((o, x) => {
      if (!o.ob || o.ob.includes(ob)) W[x] = o.w;
    });
    const x = +r.w(W),
      o = OTRESY[x];
    for (let t = 0; t < 30; t++) {
      const i = Math.floor(r() * N);
      if ((o.tag && !CITIES[i].tags.includes(o.tag)) || !this.mrzne(o, i)) continue;
      if (this.otresy.some(z => z[1] === i)) continue;
      this.otresy.push([x, i, o.k ? ZBI[o.k] : r.int(0, M - 1), this.d + r.int(8, 24)]);
      return;
    }
  }
  /** Průměrná cena kusu, když se koupí (n > 0) nebo prodá (n < 0) n kusů základní věci. Bez přirážky obchodníka. */
  prumer(i: number, k: number, n: number) {
    const q = i * M + k,
      s = this.s[q] + this.t[q];
    // sečte se cena každého kusu zvlášť: ať se obchod rozdělí jakkoli, vyjde stejně
    return BASE[k] * (Math.abs(n) < 1e-6 ? this.mul(q) : (this.soucet(q, Math.max(s, s - n)) - this.soucet(q, Math.min(s, s - n))) / Math.abs(n));
  }
  private soucet = (q: number, s: number) => cenaZasoby(this.u[q], s);
  nas = (city: string, zb: string) => this.m[(IX[mestoZ(city)] ?? 0) * M + ZBI[zb]];
  zasobaDni = (city: string, zb: string) => {
    const q = (IX[mestoZ(city)] ?? 0) * M + ZBI[zb];
    return this.s[q] / this.u[q];
  };
  /** O kolik cenu sráží, co sem hráč prodal a není to základní věc, a co to je, od nejcennějšího. */
  srazeno = (city: string, zb: string): { o: number; L: string[] } => {
    const q = (IX[mestoZ(city)] ?? 0) * M + ZBI[zb],
      v = this.j[q] || {};
    return {
      o: 1 - this.m[q] / this.mul(q, this.s[q]),
      L: Object.keys(v)
        .sort((a, b) => v[b] * ITEMS[b].val - v[a] * ITEMS[a].val)
        .slice(0, 2)
    };
  };
  /** Na kolik dní to městu vystačí i s tím, co základní věc zastane: chléb nasytí jako zrno, vodka ne. */
  vystaciDni = (city: string, zb: string) => {
    const q = (IX[mestoZ(city)] ?? 0) * M + ZBI[zb];
    return (this.s[q] + Object.entries(this.j[q] || {}).reduce((a, [i, n]) => a + n * zastane(i), 0)) / this.u[q];
  };
  /** Kolik kusů zboží město spotřebuje za den. */
  potrebaDne = (city: string, zb: string) => this.u[(IX[mestoZ(city)] ?? 0) * M + ZBI[zb]];
  otresVe = (city: string): [Otres, string][] => this.otresy.filter(z => z[1] === IX[mestoZ(city)]).map(z => [OTRESY[z[0]], ZBOZI[z[2]].id]);
}
/** Čtvrti a malá místa obchodují s městem, ke kterému patří. */
function mestoZ(id: string) {
  return id.split(/[~#]/)[0];
}
export const zprava = (z: [number, number, number, number]) =>
  OTRESY[z[0]].t.replace('{m}', CITIES[z[1]].cs).replace('{z}', ZBOZI[z[2]].cs.toLowerCase()).replace('{ko}', koho(ZBOZI[z[2]]));
export { BASE, ZB, MESTO, hash, BEDNA };

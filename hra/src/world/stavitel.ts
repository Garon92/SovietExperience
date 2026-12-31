// Stavitel: pokládá silnice, domy a rekvizity na mřížku města druhé generace. Kvartály jsou v ctvrte.ts, kraje v mesto2.ts.
import { hash, rng, Rng } from '../core/rng';
import { Level, P2 } from './level';
import { Splat, Biome } from './ground';
import type { BK, Bld } from './panelak';
import { dejSklepy, DOMY, patro, pudorysy, STOJANY } from './domy';
import { PROPS as PR, PropDef, PropKind, LIGHTS as LI } from './props';
import { entU, Estate, HaldaDruh, MrtvaVoda, Prop } from './estate';
import { KRATER_VAL } from './kratery';
import { naKolejich } from './trat-mesta';
import { jeOhen } from './hori';
export interface Ctv {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** kvartál sahá až ke vodě: 'J' dole, 'V' vpravo */ voda?: 'J' | 'V';
}
export type Q4 = [number, number, number, number];
export interface VecO {
  on?: boolean;
  broken?: boolean;
  /** neptat se, jestli je místo volné */ free?: boolean;
  s?: number;
  txt?: string;
  /** leží tu, jen dokud zastávku někdo neopraví */ pred?: 1;
  /** svítí samo a nezhasne ani tam, kde po hlasu zůstala tma */ vl?: boolean;
  /** souprava uvízlá na trati */ stoji?: 1;
  /** co je uvnitř a jak se to jmenuje, když to není obyčejná krabice */ obsah?: [string, string];
}
const PI = Math.PI,
  PROPS = PR as Record<string, PropDef>,
  LIGHTS = LI as Record<string, { color: number; int: number; dist: number; y: number; x?: number; z?: number; flicker?: number }>;
const ROSTE = new Set([
  'briza',
  'topol',
  'ker',
  'smrk',
  'borovice',
  'cypris',
  'palma_venku',
  'moruse',
  'vrba',
  'jablon',
  'saxaul',
  'parez',
  'vinice',
  'rakosi'
]);
/** Co nikdy nestojí uprostřed silnice. */
/** Řádky, ze kterých se sklízí. Projít se jimi dá, ale stavět se na nich nemá. */
export const PLODINY = new Set(['zelnik', 'kukurice', 'slunecnice', 'bavlnik', 'vinice']);
/** Projde se tudy, ale halda sem nepatří: záhon, prkenný chodník, úzkokolejka, oblouk teplovodu. */
export const MEKKE = new Set([...PLODINY, 'chodnik_prkna', 'uzka_kolej', 'teplovod_brana']);
export const naMekkem = (E: Estate, a: number, b: number, c: number, d: number) =>
  E.props.some(p => {
    if (p.off || !MEKKE.has(p.k)) return false;
    const o = PROPS[p.k],
      sv = Math.abs(Math.sin(p.ry || 0)) > 0.7,
      w = (sv ? o.d : o.w) / 2,
      h = (sv ? o.w : o.d) / 2;
    return p.x + w > a && p.x - w < c && p.z + h > b && p.z - h < d;
  });
const MIMO_CESTU = new Set([
  ...ROSTE,
  'lampa_ulice',
  'lucerna',
  'telefon_boudy',
  'budka',
  'plakatovaci_sloup',
  'automat_voda',
  'poutac',
  'rozhlas',
  'sachy',
  'zastavka',
  'lavicka',
  'nastenka',
  'popelnice'
]);
/** Co dýchá, to se nerozbije jako auto. */
export const ZIVE = new Set(['velbloud', 'sobi_sane', 'kurnik', 'holubi_klece']);
/** Jména věcí, které generátor chtěl a nemají model (hlídá test). */
export const CHYBI = new Set<string>();
/** Roury, jejichž díly na sebe navazují, a čím se pod nimi nebo skrz ně projde: model a kolik dlaždic zabere. */
const PRUCHOD: Record<string, [string, number]> = { trubka: ['trubka_brana', 6], teplovod: ['teplovod_brana', 6], ropovod: ['ropovod_dira', 4] };
/** Vozy, které stojí na kolejích: jejich osa je osa trati. */
const VOZY = new Set(['lokomotiva', 'vagon_nakladni', 'vagon_osobni', 'vagon_cisterna']);
export class Stavitel {
  E: Estate;
  sp: Splat;
  lvl: Level;
  r: Rng;
  res: Q4[] = [];
  cislo: number;
  constructor(
    public seed: number,
    public w: number,
    public h: number,
    public biome: Biome,
    public kraj: string,
    public ruin: number,
    public vel: number
  ) {
    this.r = rng(seed ^ 0x2b7e);
    this.sp = new Splat(w, h);
    this.lvl = new Level('ulice', 0, 0, w, h);
    this.cislo = this.r.int(1, 30) * 2;
    this.E = {
      seed,
      w,
      h,
      biome,
      blds: [],
      props: [],
      roads: [],
      lamps: [],
      splat: this.sp,
      lvl: this.lvl,
      entries: [],
      spots: [],
      home: { b: 0, sec: 0, floor: 0, flat: 1 },
      curbs: [],
      trail: [],
      heaps: [],
      gen: 2,
      kraj,
      vel,
      voda: [],
      kratery: [],
      koleje: [],
      ctvrti: [],
      start: [w >> 1, h - 4],
      auto: { x: w / 2 + 4, z: h - 4, ry: 0 }
    };
  }
  // ——— mřížka ———
  zaber(x0: number, z0: number, x1: number, z1: number, low = 0) {
    const L = this.lvl;
    for (let z = Math.floor(z0); z < z1; z++)
      for (let x = Math.floor(x0); x < x1; x++)
        if (L.in(x, z)) {
          const i = L.i(x, z);
          L.solid[i] = 1;
          L.low[i] = low;
          this.hladina.delete(i);
          this.mel.delete(i);
        }
  }
  /** mělčina: brodí se přes ni v každé roční době */ mel = new Set<number>();
  /** dlaždice volné vody: až na konci se rozhodne, jestli po nich jde chodit */ hladina = new Set<number>();
  /** domov prvního města */ domov?: Estate['home'];
  /** povaha města (cities.ts) */ tags = new Set<string>();
  /** noční objev města, viz divy.ts: čtvrť vedle nepostaví podruhé totéž */ div?: string;
  /** jméno města azbukou */ jm?: string;
  /** Číslo linky: každé město má svoje a na jedné ulici jezdí jedna. */
  linka(k: string, x: number, z: number, ry: number) {
    const ulice = Math.round((Math.abs(Math.sin(ry)) > 0.7 ? x : z) / 14),
      q = rng(hash(`${this.seed}/${k}/${ulice}`));
    return String(k === 'tramvaj' ? q.int(1, 39) : q.int(1, 24));
  }
  volno(x0: number, z0: number, x1: number, z1: number) {
    const L = this.lvl;
    for (let z = Math.floor(z0); z < z1; z++) for (let x = Math.floor(x0); x < x1; x++) if (!L.in(x, z) || L.solid[L.i(x, z)]) return false;
    return true;
  }
  drzi(x0: number, z0: number, x1: number, z1: number) {
    this.res.push([x0, z0, x1, z1]);
  }
  drzeno(x0: number, z0: number, x1: number, z1: number) {
    return this.res.some(q => x0 < q[2] && x1 > q[0] && z0 < q[3] && z1 > q[1]);
  }
  // ——— domy ———
  /** Rozměr budovy na zemi. n = počet sekcí. */
  rozmer(k: BK, dir: 0 | 1, n = 1): P2 {
    const d = DOMY[k];
    return dir ? [d.D, d.L * n] : [d.L * n, d.D];
  }
  /** Dům; vrátí null, když se nevejde. */
  dum(
    kind: BK,
    x: number,
    z: number,
    dir: 0 | 1 = 0,
    o: { n?: number; p?: number; ruin?: number; top?: number[]; pod?: number; mosaic?: boolean; name?: string; tesne?: boolean; sirka?: number } = {}
  ): Bld | null {
    if (this.kvota <= 0) return null;
    const r = this.r,
      d = DOMY[kind],
      n = d.byty ? (o.n ?? 1) : 1,
      // radnice a pošta v malém městě nemají čtyři patra a ve velkém nemají dvě
      floors = o.p ?? (kind === 'urad' && this.vel !== 3 ? this.vel + 1 : r.int(...d.p)),
      pl = pudorysy(kind, r, n, floors, { pod: o.pod, sirka: o.sirka }),
      D = pl.tpl[0].rows.length,
      L = pl.tpl.reduce((a, t) => a + t.rows[0].length, 0),
      w = dir ? D : L,
      h = dir ? L : D,
      m = o.tesne ? 0 : 1;
    x = Math.round(x);
    z = Math.round(z);
    // dům neleze do silnice: uhne
    for (const [a, b, c, e] of this.E.roads) {
      if (a >= x + w || c <= x || b >= z + h || e <= z) continue;
      // k nejbližší straně, aby mezi zdí a silnicí zbyl chodník
      const vl = x + w - a + 1,
        vp = c - x + 1,
        na = z + h - b + 1,
        dol = e - z + 1,
        q = Math.min(vl, vp, na, dol);
      if (q === vl) x = Math.floor(a - w - 1);
      else if (q === vp) x = Math.ceil(c + 1);
      else if (q === na) z = Math.floor(b - h - 1);
      else z = Math.ceil(e + 1);
    }
    if (!this.volno(x - m, z - m, x + w + (dir ? 3 : m), z + h + (dir ? m : 3))) return null;
    const kul = this.kraj === 'jakut' && !d.dum && !['metro', 'bunkr', 'dul', 'lod', 'benzinka', 'stodola', 'hangar', 'souprava'].includes(kind),
      b: Bld = {
        id: this.E.blds.length,
        kind,
        x,
        z,
        dir,
        L,
        D,
        floors,
        ...pl,
        secW: 16,
        seed: r.int(1, 1e9),
        ruin: Math.max(0, Math.min(1, o.ruin ?? this.ruin + r.f(-0.15, 0.2))),
        no: this.cislo,
        top: o.top,
        mosaic: (o.mosaic ?? (d.byty && r.ch(0.7))) ? r.int(0, 999) : undefined,
        name: o.name ?? (d.n ? r.pick(d.n) : undefined),
        // Moskva staví po středoruském způsobu, vlastní má jen výškové domy
        styl: this.kraj === 'moskva' ? 'stred' : this.kraj,
        y0: kul ? 1.2 : 0
      };
    this.cislo += 2;
    this.kvota--;
    dejSklepy(b);
    this.E.blds.push(b);
    this.zaber(x, z, x + w, z + h);
    let U = 0;
    for (let s = 0; s < b.tpl.length; s++) {
      const c = U + entU(patro(b, s, 0)),
        us = [Math.floor(c) - 1, Math.floor(c)];
      if (!o.top || o.top[s] > 0) {
        const tiles = us.map(u => (dir ? [x + D, z + L - 1 - u] : [x + u, z + D]) as P2),
          ins = us.map(u => (dir ? [x + D - 1, z + L - 1 - u] : [x + u, z + D - 1]) as P2);
        this.E.entries.push({ b: b.id, sec: s, out: tiles[1], in: ins[1], side: dir ? 'W' : 'N', tiles, no: b.no });
        for (const [a, c] of tiles) this.drzi(a - (dir ? 0 : 1), c - (dir ? 1 : 0), a + (dir ? 4 : 2), c + (dir ? 2 : 4));
      }
      U += b.tpl[s].rows[0].length;
    }
    if (kind === 'benzinka') {
      // ostrůvky se stojany stojí před průčelím: jsou pevné, ke dveřím mezi nimi vede volno
      const c = entU(patro(b, 0, 0));
      for (const s of [-1, 1])
        for (let u = Math.floor(c + s * STOJANY.x - 0.98); u <= Math.floor(c + s * STOJANY.x + 0.98); u++) {
          const [a, e] = dir ? [x + D + STOJANY.rada, z + L - 1 - u] : [x + u, z + D + STOJANY.rada];
          this.zaber(a, e, a + 1, e + 1);
        }
    }
    if (!d.dum) {
      if (dir) this.sp.rect(x + D, z - 0.5, x + D + 2.6, z + L + 0.5, 2, 230, 0.3);
      else this.sp.rect(x - 0.5, z + D, x + L + 0.5, z + D + 2.6, 2, 230, 0.3);
    }
    if (dir) this.drzi(x + D, z, x + D + 2, z + L);
    else this.drzi(x, z + D, x + L, z + D + 2);
    this.sp.rect(x - 0.8, z - 0.8, x + w + 0.8, z + h + 0.8, 1, 120, 0.8);
    if (b.ruin > 0.55) for (let i = 0; i < 7; i++) this.sp.blob(x + r.f(0, w), z + h + r.f(-1, 5), r.f(2, 5), 3, 150);
    return b;
  }
  /** Vchod domu ve světě (dlaždice před dveřmi). */
  vchod(b: Bld | null, sec = 0): P2 {
    const e = b && this.E.entries.find(q => q.b === b.id && q.sec === sec);
    return e ? e.out : [this.w >> 1, this.h >> 1];
  }
  /** Řada domů vedle sebe podél severní hrany. Vrací postavené domy. */
  rada(
    kinds: BK[],
    x0: number,
    x1: number,
    z: number,
    o: { mez?: number; p?: [number, number]; ruin?: number; n?: [number, number]; tesne?: boolean } = {}
  ) {
    const out: Bld[] = [];
    let x = x0;
    for (let i = 0; i < 24 && x < x1 - 6; i++) {
      const k = kinds[i % kinds.length],
        d = DOMY[k],
        mx = Math.floor((x1 - x) / d.L);
      if (mx < 1) {
        if (kinds.length === 1 || i > 14) break;
        continue;
      }
      const n = d.byty ? Math.min(mx, this.r.int(...(o.n ?? ([2, 4] as [number, number])))) : 1,
        b = this.dum(k, x, z, 0, { n, p: o.p ? this.r.int(...o.p) : undefined, ruin: o.ruin, tesne: o.tesne });
      if (!b) {
        x += 4;
        continue;
      }
      out.push(b);
      x += b.L + (o.mez ?? this.r.int(4, 8));
    }
    return out;
  }
  // ——— rekvizity ———
  /** x, z = střed; ry v násobcích 90° drží mřížku. */
  /** kolik domů ještě smí stát v čtvrti, která se právě staví */ kvota = Infinity;
  /** porost a drobnosti čekají, až stojí všechny domy */ fronta: (() => void)[] | null = null;
  potom(f: () => void) {
    if (this.fronta) this.fronta.push(f);
    else f();
  }
  /** Konec čekání: vysází, co se odložilo. */
  dosad() {
    const F = this.fronta;
    this.fronta = null;
    F?.forEach(f => f());
  }
  vec(k: string, x: number, z: number, ry = 0, q: VecO = {}) {
    const d = PROPS[k];
    if (!d) return !CHYBI.add(k);
    const sw = Math.abs(Math.round(Math.sin(ry))) === 1,
      w = sw ? d.d : d.w,
      h = sw ? d.w : d.d,
      x0 = Math.round(x - w / 2),
      z0 = Math.round(z - h / 2);
    if (!q.free && !this.volno(x0, z0, x0 + w, z0 + h)) return false;
    const X = x0 + w / 2,
      Z = z0 + h / 2,
      s = this.r.int(1, 1e9);
    if (d.solid) this.zaber(x0, z0, x0 + w, z0 + h, d.h < 1.25 ? 1 : 0);
    const od: Prop = {
      k: k as PropKind,
      x: X,
      z: Z,
      ry,
      seed: s,
      on: q.on,
      // zvíře nebývá rozbité: porucha se losuje jen tomu, na čem je vidět
      broken: q.broken && !ZIVE.has(k),
      s: q.s,
      txt: q.txt ?? (k === 'tramvaj' || k === 'trolejbus' ? this.linka(k, X, Z, ry) : undefined),
      ...(q.pred && { pred: 1 as const }),
      ...(q.vl && { vl: true }),
      ...(q.stoji && { stoji: 1 as const })
    };
    // vůz stojí přesně na ose koleje; do mřížky se zaokrouhluje jen to, kudy se neprojde
    if (VOZY.has(k))
      for (const [a, b, c, e] of this.E.koleje!) {
        const sv = Math.abs(c - a) < 1;
        if (sv !== sw || Math.abs(Math.sin(ry) * Math.cos(ry)) > 0.01) continue;
        if (sv ? Math.abs(x - a) > 0.8 || z < b || z > e : Math.abs(z - b) > 0.8 || x < a || x > c) continue;
        if (sv) od.x = a;
        else od.z = b;
        od.osa = 1;
        break;
      }
    this.E.props.push(od);
    const l = LIGHTS[k];
    if (l && (q.on || k === 'barel' || k === 'ohniste'))
      this.E.lamps.push({
        x: X + Math.sin(ry) * (l.z || 0) + Math.cos(ry) * (l.x || 0),
        y: l.y,
        z: Z + Math.cos(ry) * (l.z || 0) - Math.sin(ry) * (l.x || 0),
        color: l.color,
        int: l.int,
        dist: l.dist,
        flicker: l.flicker,
        od
      });
    // v ohni se nehrabe
    const box = q.obsah?.[0] || (q.on && jeOhen(k) ? undefined : d.box);
    if (box)
      this.lvl.boxes.push({
        id: 'u' + this.lvl.boxes.length,
        kind: k as PropKind,
        cs: q.obsah?.[1] || d.cs,
        x: x0,
        z: z0,
        w,
        d: h,
        tbl: box,
        seed: s,
        h: d.h
      });
    return true;
  }
  /** Polní kuchyně: u kotle se vaří a zásoby jsou v bedně vedle něj. */
  kuchyne(x: number, z: number, on = true, ry = 0): boolean {
    if (!this.vec('polni_kuchyne', x, z, ry, { on })) return false;
    for (const [a, b] of [
      [-2.5, 0.5],
      [2.5, 0.5],
      [-2.5, -0.5],
      [2.5, -0.5],
      [-1, -1.6],
      [1, -1.6],
      [-3.5, 0],
      [3.5, 0]
    ])
      if (this.vec('krabice', x + a, z + b, 0, { obsah: ['kuchyn', 'Zásoby kuchyně'] })) break;
    return true;
  }
  /** Rozhází n věcí v okruhu; vyhýbá se cestám a vchodům. */
  kolem(k: string | [string, number][], x: number, z: number, R: number, n: number, o: VecO & { ry?: () => number; R2?: number } = {}) {
    const r = this.r;
    let c = 0;
    // loďka na souši leží jen tam, kde je blízko voda, ze které ji vytáhli
    if (Array.isArray(k) && k.some(q => q[0] === 'lodka') && !this.uVody(x, z, R + 18)) k = k.filter(q => q[0] !== 'lodka');
    for (let t = 0; t < n * 12 && c < n; t++) {
      const q = Array.isArray(k) ? (r.w(Object.fromEntries(k)) as string) : k;
      if (!PROPS[q]) {
        CHYBI.add(q);
        continue;
      }
      const X = x + r.f(-R, R),
        Z = z + r.f(-(o.R2 ?? R), o.R2 ?? R),
        d = PROPS[q];
      if (X < 1 || Z < 1 || X > this.w - 1 || Z > this.h - 1) continue;
      if (this.drzeno(X - d.w / 2 - 0.4, Z - d.d / 2 - 0.4, X + d.w / 2 + 0.4, Z + d.d / 2 + 0.4)) continue;
      if (ROSTE.has(q) && this.tvrdo(X, Z)) continue;
      if (this.vec(q, X, Z, o.ry ? o.ry() : (r.int(0, 3) * PI) / 2, o)) c++;
    }
    return c;
  }
  /** Je do `d` polí voda? */
  uVody(x: number, z: number, d: number) {
    return !!this.E.voda?.some(v => Math.hypot(Math.max(v[0] - x, 0, x - v[2]), Math.max(v[1] - z, 0, z - v[3])) < d);
  }
  /** Asfalt nebo dlažba: tam nic neroste. */
  tvrdo(x: number, z: number) {
    const s = this.sp,
      i = (Math.floor(z * s.s) * s.w * s.s + Math.floor(x * s.s)) * 4;
    return s.d[i] > 90 || s.d[i + 2] > 90;
  }
  /** Rozhází věci po obdélníku. */
  poli(k: string | [string, number][], q: Ctv, n: number, o: VecO & { ry?: () => number } = {}) {
    this.potom(() => void this.kolem(k, (q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, (q.x1 - q.x0) / 2 - 1, n, { ...o, R2: (q.z1 - q.z0) / 2 - 1 }));
  }
  lampa(x: number, z: number, ry = 0, on = false) {
    return this.vec(this.lampy, x, z, ry, { on });
  }
  lampy = 'lampa_ulice';
  /** Místo, kde někdo bývá. */
  misto(x: number, z: number, t: string) {
    this.E.spots.push({ x: Math.round(x), z: Math.round(z), t });
  }
  /** Halda suroviny pro rypadlo. */
  halda(k: HaldaDruh, x: number, z: number) {
    x = Math.round(x);
    z = Math.round(z);
    if (!this.volno(x - 1, z - 1, x + 4, z + 4) || this.drzeno(x, z, x + 3, z + 3)) return false;
    if (naMekkem(this.E, x, z, x + 3, z + 3)) return false;
    if (this.E.heaps.some(h => Math.hypot(h.x - x, h.z - z) < 8) || this.E.spots.some(q => q.x > x - 2 && q.x < x + 5 && q.z > z - 2 && q.z < z + 5))
      return false;
    this.E.heaps.push({ k, x, z });
    this.zaber(x, z, x + 3, z + 3, 1);
    this.sp.blob(x + 1.5, z + 1.5, 3.4, 1, 235);
    return true;
  }
  haldy(q: Ctv, L: HaldaDruh[]) {
    for (const k of L) for (let t = 0; t < 60; t++) if (this.halda(k, this.r.f(q.x0 + 3, q.x1 - 6), this.r.f(q.z0 + 12, q.z1 - 6))) break;
  }
  // ——— cesty, voda, koleje ———
  silnice(x0: number, z0: number, x1: number, z1: number, o: { chodnik?: boolean; hlina?: boolean } = {}) {
    const sp = this.sp,
      sv = x1 - x0 < z1 - z0,
      ch = o.chodnik !== false && !o.hlina;
    sp.rect(x0, z0, x1, z1, o.hlina ? 1 : 0, 255, o.hlina ? 0.9 : 0.25);
    this.E.roads.push([x0, z0, x1, z1]);
    this.drzi(x0 - 1, z0 - 1, x1 + 1, z1 + 1);
    if (!ch) return;
    if (sv) {
      sp.rect(x0 - 2.4, z0, x0 - 0.1, z1, 2, 225, 0.25);
      sp.rect(x1 + 0.1, z0, x1 + 2.4, z1, 2, 225, 0.25);
    } else {
      sp.rect(x0, z0 - 2.4, x1, z0 - 0.1, 2, 225, 0.25);
      sp.rect(x0, z1 + 0.1, x1, z1 + 2.4, 2, 225, 0.25);
    }
  }
  /** Nakonec úklid: co zbylo uprostřed silnice, ve dveřích nebo na záhonu, zmizí. */
  uklid() {
    const E = this.E,
      kryje = (a: Q4, b: Q4) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.2 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.2,
      dvere = this.prahy(),
      // dům, který přišel až na zorané pole: řádek pod ním už nikdo nesklidí
      domy = [
        ...E.blds.map(b => [b.x, b.z, b.x + (b.dir ? b.D : b.L), b.z + (b.dir ? b.L : b.D)] as Q4),
        ...E.heaps.map(h => [h.x, h.z, h.x + 3, h.z + 3] as Q4)
      ],
      B = E.props.map(p => [p, this.obrys(p)] as [Prop, Q4]),
      pryc = B.filter(
        ([p, q]) =>
          (MIMO_CESTU.has(p.k) && E.roads.some(r => p.x > r[0] + 0.3 && p.x < r[2] - 0.3 && p.z > r[1] + 0.3 && p.z < r[3] - 0.3)) ||
          (PROPS[p.k].solid && PROPS[p.k].w * PROPS[p.k].d <= 6 && dvere.some(d => kryje(d, q))) ||
          ((PLODINY.has(p.k) || p.k === 'chodnik_prkna') && domy.some(d => kryje(d, q))) ||
          (PLODINY.has(p.k) && B.some(([o, b]) => o !== p && !PLODINY.has(o.k) && kryje(q, b)))
      );
    this.smaz(pryc.map(q => q[0]));
  }
  /** Dlaždice, na kterých se u dveří stojí. */
  private prahy(): Q4[] {
    return this.E.entries.flatMap(e =>
      [...e.tiles, [e.out[0] + (e.side === 'W' ? 1 : 0), e.out[1] + (e.side === 'W' ? 0 : 1)]].map(([x, z]) => [x, z, x + 1, z + 1] as Q4)
    );
  }
  /** Garáž nebo náklaďák přímo ve dveřích zmizí taky. */
  odeDveri() {
    const D = this.prahy();
    this.smaz(
      this.E.props.filter(p => {
        const q = this.obrys(p);
        return (
          PROPS[p.k].solid &&
          !p.off &&
          D.some(d => Math.min(d[2], q[2]) - Math.max(d[0], q[0]) > 0.2 && Math.min(d[3], q[3]) - Math.max(d[1], q[1]) > 0.2)
        );
      })
    );
  }
  /** Kudy jezdí vlak, tam nestojí lampa, traktor ani saně. */
  odeKoleji() {
    if (!this.E.trat) return;
    this.smaz(
      this.E.props.filter(p => {
        // most koleje nese, ten jim nepřekáží
        if (p.off || p.stoji || /^(semafor_trat|kriz_prejezd|most_trat)$/.test(p.k)) return false;
        const [x0, z0, x1, z1] = this.obrys(p);
        for (let z = Math.floor(z0 + 0.2); z < z1 - 0.2; z++)
          for (let x = Math.floor(x0 + 0.2); x < x1 - 0.2; x++) if (naKolejich(this.E, x, z)) return true;
        return false;
      })
    );
  }
  /**
   * Nábřeží: silnice podél vody od konce mostu k nejbližší ulici. Staví se do hotového města a co na ní stálo, ustoupí.
   */
  nabrezi(x0: number, z0: number, x1: number, z1: number) {
    const E = this.E,
      v = (x: number, z: number) => x > x0 - 0.3 && x < x1 + 0.3 && z > z0 - 0.3 && z < z1 + 0.3;
    this.sp.rect(x0, z0, x1, z1, 0, 255, 0.25);
    this.smaz(
      E.props.filter(p => {
        const q = this.obrys(p);
        return !p.off && q[0] < x1 && q[2] > x0 && q[1] < z1 && q[3] > z0;
      })
    );
    // obrubník se v ústí přeruší a podél nové silnice pokračuje
    E.curbs = E.curbs.filter(q => !v(q[0], q[1]));
    for (let x = x0; x < x1; x += 2)
      for (const z of [z0 - 0.1, z1 + 0.1])
        if (!E.roads.some(q => x + 1 > q[0] - 1.2 && x + 1 < q[2] + 1.2 && z > q[1] - 1.2 && z < q[3] + 1.2)) E.curbs.push([x + 1, z, 1.96, 0]);
    E.roads.push([x0, z0, x1, z1]);
  }
  /** Půdorys věci. */
  obrys(p: Prop): Q4 {
    const d = PROPS[p.k],
      sv = Math.abs(Math.round(Math.sin(p.ry))) === 1,
      w = (sv ? d.d : d.w) / 2,
      h = (sv ? d.w : d.d) / 2;
    return [p.x - w, p.z - h, p.x + w, p.z + h];
  }
  /** Odklidí věci: uvolní dlaždice, zhasne jejich světla a vyprázdní bedny. */
  /** Kolik políček věc zabírá. */
  plocha(k: string) {
    return (PROPS[k]?.w || 1) * (PROPS[k]?.d || 1);
  }
  smaz(pryc: Prop[]) {
    const E = this.E,
      L = this.lvl;
    for (const p of pryc) {
      const l = LIGHTS[p.k],
        q = this.obrys(p);
      if (PROPS[p.k].solid)
        for (let z = Math.floor(q[1]); z < q[3]; z++)
          for (let x = Math.floor(q[0]); x < q[2]; x++) if (L.in(x, z)) L.solid[L.i(x, z)] = L.low[L.i(x, z)] = 0;
      if (l) {
        const x = p.x + Math.sin(p.ry) * (l.z || 0) + Math.cos(p.ry) * (l.x || 0),
          z = p.z + Math.cos(p.ry) * (l.z || 0) - Math.sin(p.ry) * (l.x || 0);
        E.lamps = E.lamps.filter(k => (k.od ? k.od !== p : Math.hypot(k.x - x, k.z - z) > 0.05));
      }
      L.boxes = L.boxes.filter(b => b.kind !== p.k || Math.hypot(b.x - q[0], b.z - q[1]) > 0.05);
    }
    if (pryc.length) {
      const P = new Set(pryc);
      E.props = E.props.filter(p => !P.has(p));
    }
  }
  /** Ke každému vchodu se musí dát dojít. Kudy to jde jen přes harampádí, tudy se harampádí odklidí. Vrátí, kolik vchodů zůstalo zavřených. */
  prujdi(z0: P2): number {
    const L = this.lvl,
      E = this.E,
      [W, H] = [L.w, L.h],
      // čí je dlaždice: 0 nic, −1 dům, voda nebo halda, jinak číslo věci + 1
      kdo = new Int32Array(W * H),
      zed = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (L.solid[i]) zed[i] = 1;
    E.props.forEach((p, k) => {
      if (!PROPS[p.k].solid) return;
      const q = this.obrys(p);
      for (let z = Math.floor(q[1] + 0.01); z < q[3] - 0.01; z++)
        for (let x = Math.floor(q[0] + 0.01); x < q[2] - 0.01; x++) if (L.in(x, z)) kdo[L.i(x, z)] = k + 1;
    });
    for (const b of E.blds) {
      const w = b.dir ? b.D : b.L,
        h = b.dir ? b.L : b.D;
      for (let z = b.z; z < b.z + h; z++) for (let x = b.x; x < b.x + w; x++) if (L.in(x, z)) kdo[L.i(x, z)] = 0;
    }
    const cena = (i: number) => (!zed[i] ? 0 : kdo[i] ? (PROPS[E.props[kdo[i] - 1].k].w * PROPS[E.props[kdo[i] - 1].k].d > 30 ? 40 : 6) : Infinity),
      D = new Float32Array(W * H).fill(Infinity),
      Z = new Int32Array(W * H).fill(-1),
      s = L.i(Math.round(z0[0]), Math.round(z0[1])),
      vedra: number[][] = [[s]];
    D[s] = 0;
    for (let c = 0; c < vedra.length; c++) {
      const V = vedra[c];
      if (!V) continue;
      for (let j = 0; j < V.length; j++) {
        const i = V[j];
        if (D[i] !== c) continue;
        const x = i % W;
        for (const n of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
          if (n < 0 || n >= W * H) continue;
          const q = c + cena(n);
          if (q < D[n]) {
            D[n] = q;
            Z[n] = i;
            (vedra[q] ||= []).push(n);
          }
        }
      }
    }
    const pryc = new Set<Prop>();
    let zavrene = 0;
    for (const e of E.entries) {
      let i = L.i(...e.out);
      if (!L.in(...e.out) || D[i] === Infinity) {
        zavrene++;
        continue;
      }
      for (; i >= 0 && D[i] > 0; i = Z[i]) if (zed[i] && kdo[i]) pryc.add(E.props[kdo[i] - 1]);
    }
    if (pryc.size) this.smaz([...pryc]);
    return zavrene;
  }
  /** Nejbližší volný obdélník k bodu (levý horní roh). */
  volnyKout(
    w: number,
    h: number,
    x: number,
    z: number,
    jen?: false | 0 | ((a: number, b: number, w: number, h: number) => boolean),
    krok = 2
  ): P2 | null {
    let o: P2 | null = null,
      d = Infinity;
    for (let b = 3; b < this.h - h - 3; b += krok)
      for (let a = 3; a < this.w - w - 3; a += krok) {
        const q = Math.hypot(a + w / 2 - x, b + h / 2 - z);
        if (q < d && (!jen || jen(a, b, w, h)) && !this.drzeno(a, b, a + w, b + h) && this.volno(a, b, a + w, b + h)) ((d = q), (o = [a, b]));
      }
    return o;
  }
  /** Stanice metra ve čtvrti: velkoměsta mají metro v každé své části. */ metro = false;
  /** Molo do vody: dá se po něm chodit, i když je kolem voda. */
  molo(x: number, z: number) {
    if (!this.vec('molo', x, z, 0, { free: true })) return;
    // na prkna ani před ně nic nevyroste
    this.drzi(x - 2, z - 5, x + 2, z + 5);
    const L = this.lvl;
    for (let j = Math.round(z - 4); j < Math.round(z + 4); j++)
      for (let i = Math.round(x - 1.5); i < Math.round(x + 1.5); i++)
        if (L.in(i, j)) {
          L.solid[L.i(i, j)] = L.low[L.i(i, j)] = 0;
          this.hladina.delete(L.i(i, j));
        }
  }
  /** Kde se obchoduje, tam visí i lístky s prací. */
  nastenka() {
    const E = this.E,
      T = E.spots.filter(s => s.t === 'trh');
    if (!T.length || E.props.some(p => p.k === 'nastenka')) return;
    const C: [number, number, number][] = [];
    for (const t of T)
      for (let b = -13; b <= 13; b++)
        for (let a = -13; a <= 13; a++) {
          const x = t.x + a,
            z = t.z + b,
            d = Math.min(...T.map(q => Math.hypot(q.x - x, q.z - z)));
          if (d >= 3.5) C.push([d, x, z]);
        }
    for (const [, x, z] of C.sort((a, b) => a[0] - b[0]))
      if (!this.drzeno(x - 1.5, z - 1, x + 1.5, z + 2.5) && this.volno(x - 1, z - 1, x + 1, z + 2) && this.vec('nastenka', x, z)) return;
  }
  /** Obrubníky až nakonec, když jsou známé všechny silnice (na křižovatkách nesmí být). */
  obrubniky() {
    const R = this.E.roads.filter(q => this.asfalt(q)),
      hit = (x: number, z: number, me: Q4) => R.some(q => q !== me && x > q[0] - 1.2 && x < q[2] + 1.2 && z > q[1] - 1.2 && z < q[3] + 1.2);
    for (const q of R) {
      const [x0, z0, x1, z1] = q;
      if (x1 - x0 < z1 - z0) {
        for (let z = z0; z < z1; z += 2)
          for (const x of [x0 - 0.1, x1 + 0.1]) if (!hit(x, z + 1, q) && this.r.ch(0.9)) this.E.curbs.push([x, z + 1, 1.96, 1]);
      } else
        for (let x = x0; x < x1; x += 2)
          for (const z of [z0 - 0.1, z1 + 0.1]) if (!hit(x + 1, z, q) && this.r.ch(0.9)) this.E.curbs.push([x + 1, z, 1.96, 0]);
    }
  }
  private asfalt(q: Q4) {
    const s = this.sp,
      i = (Math.floor(((q[1] + q[3]) / 2) * s.s) * s.w * s.s + Math.floor(((q[0] + q[2]) / 2) * s.s)) * 4;
    return s.d[i] > 120;
  }
  /** Vyšlapaná pěšina. Kde mezitím vyrostl dům, tam končí. */
  pesina(...p: P2[]) {
    this.stezky.push(p);
  }
  /** Zamýšlené pěšiny: kreslí se až nakonec, kolem toho, co mezitím přibylo. */ stezky: P2[][] = [];
  /** Pěšina ode dveří: vyjde ven z domu, ne podél zdi. */
  odDveri(b: Bld, kam: P2, sec = 0) {
    const v = this.vchod(b, Math.min(sec, b.tpl.length - 1));
    this.pesina(b.dir ? [v[0] + 1, v[1]] : [v[0], v[1] + 1], kam);
  }
  /**
   * Vyšlapané cesty: kudy se tu opravdu dá projít. Vedou kolem domů, plotů i hrobů, a kdo šel stejným směrem, šel ve stejné stopě.
   */
  vyslapej() {
    const L = this.lvl,
      [W, H] = [L.w, L.h],
      N = W * H,
      D = L.dosah(Math.round(this.E.start![0]), Math.round(this.E.start![1])),
      r = rng(this.seed ^ 0x5e57),
      g = new Float32Array(N),
      z = new Int32Array(N),
      // číslo hledání místo mazání celých polí
      kolo = new Int32Array(N),
      slap = new Uint8Array(N),
      // těsně kolem zdi a plotu se nechodí
      blizko = new Uint8Array(N);
    for (let i = 0; i < N; i++)
      if (L.solid[i]) {
        const x = i % W;
        for (const n of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (n >= 0 && n < N) blizko[n] = 1;
      }
    const pole = ([x, y]: P2) => {
        const a = Math.round(x),
          b = Math.round(y);
        for (let d = 0; d < 5; d++)
          for (let v = -d; v <= d; v++)
            for (let u = -d; u <= d; u++)
              if (Math.max(Math.abs(u), Math.abs(v)) === d && L.in(a + u, b + v) && D[L.i(a + u, b + v)]) return L.i(a + u, b + v);
        return -1;
      },
      hledej = (a: number, b: number, c: number): number[] | null => {
        const bx = b % W,
          bz = Math.floor(b / W),
          od = (i: number) => {
            const p = Math.abs((i % W) - bx),
              q = Math.abs(Math.floor(i / W) - bz);
            return 0.6 * (Math.max(p, q) + 0.414 * Math.min(p, q));
          },
          vedra: number[][] = [],
          dej = (i: number, f: number) => (vedra[Math.floor(f * 2)] ||= []).push(i);
        g[a] = 0;
        z[a] = -1;
        kolo[a] = c;
        dej(a, od(a));
        for (let k = 0; k < vedra.length; k++) {
          const V = vedra[k];
          if (!V) continue;
          for (let j = 0; j < V.length; j++) {
            const i = V[j];
            if (i === b) {
              const o: number[] = [];
              for (let q = b; q >= 0; q = z[q]) o.push(q);
              return o.reverse();
            }
            if (Math.floor((g[i] + od(i)) * 2) < k) continue;
            const x = i % W,
              y = Math.floor(i / W);
            for (let dz = -1; dz < 2; dz++)
              for (let dx = -1; dx < 2; dx++) {
                if (!(dx || dz) || x + dx < 0 || x + dx >= W || y + dz < 0 || y + dz >= H) continue;
                const n = i + dx + dz * W;
                if (!D[n] || (dx && dz && (!D[i + dx] || !D[i + dz * W]))) continue;
                const f = g[i] + (dx && dz ? 1.414 : 1) * (slap[n] ? 0.6 : 1 + blizko[n] * 0.8);
                if (kolo[n] === c && g[n] <= f) continue;
                kolo[n] = c;
                g[n] = f;
                z[n] = i;
                dej(n, f + od(n));
              }
          }
        }
        return null;
      };
    let c = 0;
    for (const p of this.stezky) {
      const B = p.map(pole);
      let cesta: number[] = [];
      for (let k = 1; k < B.length; k++) {
        const u = B[k - 1] < 0 || B[k] < 0 || B[k] === B[k - 1] ? null : hledej(B[k - 1], B[k], ++c);
        if (u) cesta = cesta.concat(cesta.length ? u.slice(1) : u);
      }
      if (cesta.length < 3) continue;
      for (const i of cesta) slap[i] = 1;
      // stopa není podle pravítka: vezme každé třetí pole a v zatáčkách se zakulatí
      const Q = cesta
        .filter((i, k) => !k || k === cesta.length - 1 || k % 3 === 0 || blizko[i])
        .map(i => [(i % W) + 0.5, Math.floor(i / W) + 0.5] as P2);
      this.sp.line(
        Q.map(([x, y], k) => {
          if (!k || k === Q.length - 1) return [x, y];
          const [a, b] = Q[k - 1],
            [e, f] = Q[k + 1],
            i = Math.floor(y) * W + Math.floor(x),
            t = blizko[i] ? 0.12 : 0.4;
          return [x * 0.5 + (a + e) * 0.25 + r.f(-t, t), y * 0.5 + (b + f) * 0.25 + r.f(-t, t)];
        }),
        0.95,
        1,
        190
      );
    }
    this.stezky = [];
  }
  /** Kráter po bombě. Díra nesmí zasáhnout dům, cestu, vchod, strom ani nic jiného: když tu není místo, posune se nebo nebude. */
  krater(x: number, z: number, R: number) {
    const r = this.r;
    for (let t = 0; t < 18; t++) {
      const d = Math.max(1.6, R * (t < 9 ? 0.62 : 0.42)),
        X = Math.round(x + (t ? r.f(-8, 8) : 0)) + 0.5,
        Z = Math.round(z + (t ? r.f(-8, 8) : 0)) + 0.5,
        k = d * KRATER_VAL + 0.2,
        v = Math.ceil(d * 1.6);
      if (X < v + 3 || Z < v + 3 || X > this.w - v - 3 || Z > this.h - v - 3) continue;
      if (!this.volno(X - v, Z - v, X + v, Z + v) || this.drzeno(X - v, Z - v, X + v, Z + v) || this.tvrdo(X, Z)) continue;
      if (this.E.spots.some(q => Math.hypot(q.x + 0.5 - X, q.z + 0.5 - Z) < k + 1.5)) continue;
      const L = this.lvl;
      for (let j = Math.floor(Z - k); j <= Z + k; j++)
        for (let i = Math.floor(X - k); i <= X + k; i++) if (Math.hypot(i + 0.5 - X, j + 0.5 - Z) < k) L.solid[L.i(i, j)] = L.low[L.i(i, j)] = 1;
      this.E.kratery!.push([X, Z, d]);
      // spálená zem kolem díry ještě září
      this.sp.blob(X, Z, d * 2.2, 3, 215);
      this.sp.blob(X, Z, d * 3.1, 1, 190);
      this.kolem('sut', X, Z, d * 2, 3);
      this.drzi(X - k, Z - k, X + k, Z + k);
      return true;
    }
    return false;
  }
  dlazba(x0: number, z0: number, x1: number, z1: number, v = 240) {
    this.sp.rect(x0, z0, x1, z1, 2, v, 0.5);
  }
  hlina(x0: number, z0: number, x1: number, z1: number, v = 200) {
    this.sp.rect(x0, z0, x1, z1, 1, v, 0.8);
  }
  /** Vodní plocha: neprůchozí, dokud nezamrzne. */
  voda(x0: number, z0: number, x1: number, z1: number, led: boolean, mrtva?: MrtvaVoda) {
    this.E.voda!.push([x0, z0, x1, z1]);
    if (mrtva) (this.E.mrtva ||= []).push([x0, z0, x1, z1, mrtva]);
    this.E.led = led;
    const L = this.lvl;
    // při stavbě je voda vždycky překážka, ať město vypadá stejně v zimě i v létě
    for (let z = Math.floor(z0); z < z1; z++)
      for (let x = Math.floor(x0); x < x1; x++)
        if (L.in(x, z)) {
          const i = L.i(x, z);
          L.solid[i] = L.low[i] = 1;
          this.hladina.add(i);
        }
    this.drzi(x0 - 1, z0 - 1, x1 + 1, z1 + 1);
    this.sp.rect(x0 - 2.5, z0 - 2.5, x1 + 2.5, z1 + 2.5, 1, 170, 1.4);
  }
  /** Zatopená ulice: v zimě led, jinak voda po kotníky. */
  melko(x0: number, z0: number, x1: number, z1: number) {
    (this.E.melko ||= []).push([x0, z0, x1, z1]);
    if (this.E.led) return this.voda(x0, z0, x1, z1, true);
    const L = this.lvl;
    for (let z = Math.floor(z0); z < z1; z++)
      for (let x = Math.floor(x0); x < x1; x++)
        if (L.in(x, z)) {
          const i = L.i(x, z);
          L.solid[i] = L.low[i] = 1;
          this.mel.add(i);
        }
    this.drzi(x0 - 1, z0 - 1, x1 + 1, z1 + 1);
    this.sp.rect(x0 - 1.5, z0 - 1.5, x1 + 1.5, z1 + 1.5, 1, 170, 1.4);
  }
  /** Solná kůra: pevná bílá zem u vody, nic na ní neroste. */
  solna(x0: number, z0: number, x1: number, z1: number) {
    (this.E.sul ||= []).push([x0, z0, x1, z1]);
    this.drzi(x0, z0, x1, z1);
    this.sp.rect(x0, z0 + 1, x1 - 1.5, z1 - 1, 1, 235, 2.2);
  }
  /** Prkna přes vodu: po nich se jde suchou nohou. */
  lavka(x: number, z: number) {
    if (!this.vec('chodnik_prkna', x, z, 0, { free: true })) return;
    const p = this.E.props[this.E.props.length - 1];
    (this.E.lavky ||= []).push([p.x - 2, p.z - 1, p.x + 2, p.z + 1]);
  }
  /** Tramvaj na kolejích: vůz i kus trati pod ním, od `a` do `b` podél ulice. */
  tramvaj(x: number, z: number, a: number, b: number, svisle = false, o: VecO = {}) {
    // vůz se staví dřív: dlaždice tratě si drží místo a nic dalšího na ně nepřijde
    const ok = this.vec('tramvaj', x, z, svisle ? PI / 2 : 0, o),
      p = ok && this.E.props[this.E.props.length - 1];
    // koleje vedou středem vozu, i když ho mřížka o půl pole posunula
    if (p) svisle ? this.kolej(p.x, a, p.x, b, true) : this.kolej(a, p.z, b, p.z, true);
    return ok;
  }
  /** Trať podél osy x nebo z (střed koleje). V dlažbě a asfaltu pod ní není štěrk. */
  kolej(x0: number, z0: number, x1: number, z1: number, vUlici = false) {
    this.E.koleje!.push([x0, z0, x1, z1]);
    const sv = Math.abs(x1 - x0) < 1;
    if (sv) {
      if (!vUlici) this.sp.rect(x0 - 1.8, z0, x0 + 1.8, z1, 1, 240, 0.8);
      this.drzi(x0 - 2, z0, x0 + 2, z1);
    } else {
      if (!vUlici) this.sp.rect(x0, z0 - 1.8, x1, z0 + 1.8, 1, 240, 0.8);
      this.drzi(x0, z0 - 2, x1, z0 + 2);
    }
  }
  /** Plot dokola s mezerami. brana = strana a poloha mezery. */
  plot(
    k: string,
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    o: { dir?: number; mezery?: { s: 'N' | 'S' | 'W' | 'E'; a: number; w: number }[] } = {}
  ) {
    if (!PROPS[k]) return void CHYBI.add(k);
    const st = PROPS[k].w,
      r = this.r,
      mz = (s: string, a: number) => (o.mezery || []).some(m => m.s === s && a > m.a - m.w / 2 && a < m.a + m.w / 2);
    for (let x = x0 + st / 2; x < x1; x += st) {
      if (!mz('N', x) && !r.ch(o.dir ?? 0.08)) this.vec(k, x, z0, 0, { broken: r.ch(0.25) });
      if (!mz('S', x) && !r.ch(o.dir ?? 0.08)) this.vec(k, x, z1, 0, { broken: r.ch(0.25) });
    }
    for (let z = z0 + st / 2; z < z1; z += st) {
      if (!mz('W', z) && !r.ch(o.dir ?? 0.08)) this.vec(k, x0, z, PI / 2, { broken: r.ch(0.25) });
      if (!mz('E', z) && !r.ch(o.dir ?? 0.08)) this.vec(k, x1, z, PI / 2, { broken: r.ch(0.25) });
    }
  }
  /** Pás věcí za sebou (trubky, lavičky, stromořadí). */
  pas(k: string, x0: number, z0: number, x1: number, z1: number, krok: number, ry = 0, o: VecO & { sance?: number } = {}) {
    if (PRUCHOD[k]) return this.roura(k, x0, z0, x1, z1, o.sance ?? 1);
    const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / krok);
    for (let i = 0; i <= n; i++)
      if (this.r.ch(o.sance ?? 1)) this.vec(k, x0 + ((x1 - x0) * i) / Math.max(1, n), z0 + ((z1 - z0) * i) / Math.max(1, n), ry, o);
  }
  /**
   * Potrubí: díly na sebe navazují přesně, žádná mezera o jedné dlaždici mezi rovně uříznutými konci. Uprostřed delší roury
   * se projde: pod obloukem, nebo tam, kde praskla.
   */
  roura(k: string, x0: number, z0: number, x1: number, z1: number, sance = 1) {
    const sv = Math.abs(z1 - z0) > Math.abs(x1 - x0),
      od = Math.round(sv ? z0 : x0),
      len = Math.round(sv ? z1 : x1) - od,
      q = sv ? x0 : z0,
      w = PROPS[k].w,
      [br, bw] = PRUCHOD[k],
      n = Math.floor((len - bw) / w),
      st = n >= 3 ? n >> 1 : -1,
      dej = (kind: string, a: number, l: number, ry: number) => this.vec(kind, sv ? q : a + l / 2, sv ? a + l / 2 : q, ry);
    for (let a = od, i = 0; a + w <= od + len; i++) {
      if (i === st) {
        // oblouk je v modelu kolmo na rouru, prasklý kus leží jako ona
        if (dej(br, a, bw, (PROPS[br].w === 1) === sv ? 0 : PI / 2))
          for (const b of [a, a + bw - 1])
            sv
              ? this.zaber(Math.round(q - 0.5), b, Math.round(q - 0.5) + 1, b + 1)
              : this.zaber(b, Math.round(q - 0.5), b + 1, Math.round(q - 0.5) + 1);
        a += bw;
        continue;
      }
      if (this.r.ch(sance)) dej(k, a, w, sv ? PI / 2 : 0);
      a += w;
    }
  }
  /** Úzkokolejka v kuse: koleje na sebe navazují a na dílech `voz` stojí vozík. */
  vlecka(x0: number, z: number, n: number, voz: number[]) {
    for (let i = 0; i < n; i++) this.vec(voz.includes(i) ? 'uhelny_vozik' : 'uzka_kolej', Math.round(x0) + 1.5 + i * 3, z);
  }
  ctvrt(q: Ctv, id: string, cs: string) {
    this.E.ctvrti!.push({ id, cs, x0: q.x0, z0: q.z0, x1: q.x1, z1: q.z1 });
  }
}

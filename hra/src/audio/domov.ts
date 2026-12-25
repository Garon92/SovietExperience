// POZOR, PROZRAZUJE: píseň z domova a co v ní chybí. Je to pořád jedna a tatáž píseň, jen v tónině místa. Každý kraj, který svítí, do ní přidá svůj nástroj: jednou podehrává, jednou má v mezeře melodie svoji větu. Kraj, který zhasne, po sobě nechá prázdnou židli.
// Osm posledních taktů má nad melodií volno pro šest tónů, které celou dobu zní odněkud zdálky z rádia.
import type { Drum } from './bank';
import { type Engine, Pad, type Par } from './engine';
import { figura, type Hit, Kapela, cely, celek, type Cell, cink, dor, duck, klidne, kvinta, Plan, vyber, utrzky } from './scenes';
import { type Kraj, kraj } from './kraje';
import * as S from './score';
import { type Ch, type Line, line } from './score';
import { cinkot, ZNELKA } from './vlny';

type Dil = 'A' | 'E' | 'B' | 'M';
const D: Record<Dil, { ch: Ch[][]; lead: Line }> = Object.fromEntries(
  (['A', 'E', 'B', 'M'] as Dil[]).map(x => [x, { ch: S.HOME[x].ch.map(b => b.map(n => S.C[n])), lead: S.HOME[x].lead }])
) as any;
/** Dlouhé hlasy pod melodií a nad ní, všechno v d moll. */
const HOUS: Partial<Record<Dil, Line>> = {
    A: line('A5:16 | F5:16, | A5:16 | G5:16, | A5:16 | D5:8 F5:8, | G5:16 | G5:8 E5:8,'),
    M: line('A5:16 | F5:16, | G5:16 | G5:16, | A5:16 | D5:8 F5:8, | G5:8 E5:8 | A5:16,')
  },
  ZEST: Partial<Record<Dil, Line>> = {
    A: line('F4:16 | F4:16, | A4:16 | G4:16, | F4:16 | F4:16, | D4:16 | D4:8 E4:8,'),
    M: line('A4:16 | F4:16, | D4:16 | E4:16, | F4:16 | F4:16, | D4:8 E4:8 | F4:16,')
  },
  CELO: Partial<Record<Dil, Line>> = {
    A: line('D3:8 A3:8 | D4:12 A3:4, | A3:8 C4:8 | G3:16, | D3:8 F3:8 | F3:8 D4:8, | G3:8 D4:8 | C4:8 Bb3:8,'),
    M: line('F3:8 A3:8 | D4:16, | G3:8 Bb3:8 | A3:12 G3:4, | D3:8 F3:8 | D4:12 C4:4, | G3:8 C4:8 | F3:16,')
  },
  TEREMIN: Partial<Record<Dil, Line>> = {
    B: line('A5:16 | G5:16, | E5:16 | A5:12 -:4, | G5:8 D5:8 | F5:4 E5:12, | A5:8 C6:8 | G5:8 E5:8,'),
    E: line('A5:16 | F5:16, | A5:16 | G5:16, | D5:8 A5:8 | F5:16, | D5:8 G5:8 | F5:16,')
  },
  TRUBKA: Partial<Record<Dil, Line>> = { B: line('-:20 E5:4 D5:8, | C5:12 -:4 | A4:12 -:4, | -:20 G4:4 A4:8, | A4:8 C5:8 | D5:8 E5:8,') };
/** Židle: v kterém dílu a kam do mezery kdo vstoupí. [díl, takt, noty, nástroj, síla, posun po oktávách] */
const ZIDLE: Record<string, [Dil, number, Line, string, number, number?]> = {
  sever: ['A', 1, line('-:5 A5:2 F5:2 D5:2 F5:5'), 'led', 0.2],
  povolzi: ['A', 3, line('-:4 F5:2 G5:2 E5:6'), 'jazycek', 0.24, -12],
  ukraj: ['A', 5, line('-:4 D5:1 C5:1 A4:2 F4:2 D4:6'), 'band', 0.12],
  stred: ['A', 7, line('-:8 G5:3 A5:1 G5:4'), 'housle', 0.085],
  kazach: ['E', 1, line('-:6 D4:1 F4:1 A4:2 F4:2 D4:4'), 'dom', 0.23, 0],
  jih: ['E', 3, line('-:4 G5:2 A5:2 G5:2 E5:4'), 'harmo', 0.08],
  asie: ['E', 5, line('-:8 D5:2 F5:2 E5:2 D5:2'), 'ney', 0.14],
  jakut: ['E', 7, line('-:4 D5:1 F5:1 A5:2 E5:7'), 'hvizd', 0.038, 12],
  pobalti: ['B', 0, line('-:8 D5:2 F5:2 A5:2 C6:2 | -:8 E5:2 G5:2 Bb5:2 D6:2'), 'kant', 0.085],
  kavkaz: ['B', 3, line('-:4 D5:2 C5:2 A4:7'), 'duduk', 0.073, 0],
  zsibir: ['B', 4, line('-:8 G5:8 | F5:4 E5:4 C5:6'), 'teremin', 0.037],
  dalny: ['B', 7, line('-:9 E5:2 G5:2 A5:3'), 'trubka', 0.085],
  vsibir: ['M', 1, line('-:2 D4:4 F4:4 A4:6'), 'celo', 0.055, 0],
  ural: ['M', 3, line('-:4 E4:2 G4:2 A4:7'), 'zest', 0.09, 0]
};
/** Kdy ve sloce zazní šest tónů z rádia. */
const KDY = [64, 72, 80, 96, 104, 112];
/** Pořadí, ve kterém se na konci písně rozpočítají, a ve kterém v napětí mlknou (od nejvzdálenějších). */
const RADA = [
    'moskva',
    'dalny',
    'jakut',
    'vsibir',
    'asie',
    'zsibir',
    'kazach',
    'kavkaz',
    'ural',
    'pobalti',
    'jih',
    'ukraj',
    'povolzi',
    'stred',
    'sever'
  ],
  /** Čím se kdo ozve jediným tónem. */
  TON: Record<string, string> = {
    sever: 'ep',
    stred: 'pizz',
    povolzi: 'jazycek',
    ural: 'pipe',
    zsibir: 'teremin',
    vsibir: 'celo',
    jakut: 'led',
    dalny: 'trubka',
    jih: 'kyt',
    ukraj: 'band',
    pobalti: 'kant',
    kavkaz: 'duduk',
    kazach: 'dom',
    asie: 'dut',
    moskva: 'bell'
  };
/** Ve kterých dvou dílech kraj podehrává. */
const KDE: Record<string, string> = {
  sever: 'AM',
  stred: 'MA',
  povolzi: 'BE',
  ural: 'AM',
  zsibir: 'EB',
  vsibir: 'AM',
  jakut: 'EA',
  dalny: 'EB',
  jih: 'ME',
  ukraj: 'EB',
  pobalti: 'BA',
  kavkaz: 'AB',
  kazach: 'ME',
  asie: 'BM',
  moskva: 'ME'
};
/** Hlasitost a dozvuk vrstvy, kterou kraj přidá. */
const VRSTVA: Record<string, [number, number]> = {
  sever: [0.8, 0.4], stred: [0.21, 0.7], povolzi: [2.6, 0.35], ural: [0.52, 0.3], zsibir: [0.12, 0.9], vsibir: [0.2, 0.5], jakut: [0.5, 0.8], dalny: [0.27, 0.9],
  jih: [0.47, 0.6], ukraj: [1.1, 0.35], pobalti: [0.7, 0.8], kavkaz: [0.26, 0.5], kazach: [1.6, 0.25], asie: [0.9, 0.35], moskva: [0.15, 1.5]
}; // prettier-ignore
/** Pět tváří dne: kolik z čeho hraje. */
type Tvar = { pad: number; sbor: number; bas: number; klav: number; lead: number; bici: number; kr: number; jas: number };
const TVARE: Record<string, Tvar> = {
  noc: { pad: 0.95, sbor: 0.5, bas: 0.7, klav: 1, lead: 0, bici: 0, kr: 0.45, jas: 0.62 },
  svitani: { pad: 0.9, sbor: 0.7, bas: 0.8, klav: 0.9, lead: 0.4, bici: 0.45, kr: 0.85, jas: 1.15 },
  den: { pad: 0.8, sbor: 0.6, bas: 1, klav: 0.75, lead: 0.7, bici: 1, kr: 1, jas: 1.1 },
  soumrak: { pad: 0.9, sbor: 0.9, bas: 1.1, klav: 0.7, lead: 0.85, bici: 1.05, kr: 0.95, jas: 0.8 },
  vecer: { pad: 1, sbor: 1, bas: 1, klav: 0.9, lead: 1, bici: 0.8, kr: 1, jas: 1 }
};
export const tvar = (h: number) => (h < 5 || h >= 22.5 ? 'noc' : h < 8 ? 'svitani' : h < 16.5 ? 'den' : h < 19 ? 'soumrak' : 'vecer');
/** Pořadí slok: písmena jsou díly písně, malé písmeno sloka místní kapely, - jen pozadí. */
const RIDCE = ['A-M-', 'E-A-', 'M-B-', 'A-E-'],
  PLNE = ['AEBM', 'AaBM', 'EABM', 'MbEB', 'AMBE', 'EkBM'];

export class Domov extends Kapela {
  private kr: GainNode;
  private klav: AudioNode;
  private jih: Pad = null;
  private den = TVARE.vecer;
  private kdo = '';
  /** Přeladění písně z d moll do tóniny místa. */
  private tr: number;
  private K4: Kraj;
  private mist: Kraj;
  constructor(e: Engine, p: Par) {
    super(e, p, 0, 78 + (e.kr.bpm[0] - 78) * 0.3);
    this.swing = 0.1;
    this.tr = this.z0 - 62;
    this.mist = this.K;
    // píseň je vždycky na čtyři, i kde se jinak tančí na tři
    this.K4 = { ...this.K, bar: 16, doby: [0, 4, 8, 12] };
    const L = this.desk({ klav: [0.8, 0.45], bici: [0.42, 0.12] });
    this.base.klav = 0.8;
    this.base.bici = 0.42;
    L.klav.gain.value = L.bici.gain.value = 0;
    this.kr = e.g();
    this.kr.connect(this.dry);
    const f = e.flt('lowpass', 1800, 0.8);
    f.connect(this.chorus(L.klav, { wet: 0.7, dry: 0.8, f: 0.6, depth: 0.0011 }));
    f.connect(this.echo(L.klav, this.sd * 3, 0.34, 0.6, 1700));
    this.klav = f;
  }
  begin(t: number) {
    super.begin(t);
    // celá píseň je na pásce: pomalu a sotva znatelně plave
    this.lfo(0.13, [this.pf.det[0], 90], [this.pf.det[1], 90]);
  }
  private get sviti() {
    return this.p.kraje || [];
  }
  private ma(k: string) {
    return this.sviti.includes(k);
  }
  /** Kolik už toho Unie umí zahrát. */
  private get plno() {
    return this.sviti.length + Math.min(this.p.windows, 12) / 5;
  }
  private vrstva(k: string) {
    if (this.bus['k_' + k]) return this.bus['k_' + k];
    const [v, w] = VRSTVA[k] || [0.4, 0.4],
      g = this.layer('k_' + k, v, w, this.kr);
    this.serad();
    return g;
  }
  /** V napětí odcházejí kraje jeden po druhém od nejvzdálenějšího, pak bicí, zpěv, klavír, bas a nakonec i pozadí. */
  private serad() {
    this.mizi = [
      ...RADA.filter(k => this.ma(k)).map(k => 'k_' + k),
      'drums,bici,fkit',
      'lead,flead,arp',
      'sbor',
      'klav,pipe,belt',
      'bass,fbass,press',
      'pad,dyn'
    ].join(' ');
    this.napni(this.e.nap);
  }
  update() {
    const { windows: w, night } = this.p,
      n = this.sviti.length,
      v = (this.den = TVARE[tvar(this.p.hodina ?? (night ? 23 : 12))]),
      t = this.c.currentTime,
      set = (k: string, x: number, tau = 1.6) => {
        this.on[k] = x > 0;
        this.to(this.bus[k].gain, this.vol(k, x * this.base[k]), tau, t);
      },
      teplo = !!this.p.topi || w > 1 || n > 0;
    set('pad', v.pad * (teplo ? 1 : 0.72));
    set('sbor', w > 7 || n > 3 ? v.sbor : 0.35 * v.sbor);
    set('hiss', 1);
    set('bass', teplo ? v.bas * (w > 1 || n ? 1 : 0.7) : 0);
    this.fac.own = teplo;
    // melodie je tu od prvního večera, jen co se rozhoří v kamnech: nejdřív ji někdo vyťukává na klavír
    set('klav', teplo ? v.klav * (w > 4 || n > 1 ? 0.8 : 1) : 0.4);
    set('lead', w > 4 || n > 1 ? v.lead : 0);
    set('arp', w > 2 || n ? v.kr : 0);
    set('drums', w > 4 || n > 2 ? v.bici : 0);
    set('bici', w > 2 || n > 1 ? v.bici : 0);
    // čím víc hráčů, tím víc si každý dává pozor na ostatní
    this.to(this.kr.gain, v.kr / Math.sqrt(1 + 0.2 * Math.max(0, n - 1)), 1.6, t);
    this.pf.set((teplo ? 540 + Math.min(w + n, 16) * 34 : 330) * v.jas, 2.4, t);
    this.fac.set(this.p.factory, night);
    const k = this.sviti.join(' ');
    if (k !== this.kdo) {
      this.kdo = k;
      this.serad();
      if (!this.fresh || this.pos.s > 8) this.recut(128);
    }
  }
  plan(k: number) {
    const F = this.plno < 1.6 ? RIDCE : PLNE,
      P = new Plan('pisen' + k + this.mist.id),
      { dila } = this;
    let at = 0;
    this.kdo = this.sviti.join(' ');
    for (const x of F[k % F.length]) {
      P.at = at;
      if (/[a-z]/.test(x)) {
        // místní kapela zahraje svoje
        this.K = this.mist;
        dila.call(this, P, k);
        at += 8 * this.K.bar;
        continue;
      }
      this.K = this.K4;
      if (x === '-') this.ticho(P, k);
      else this.sloka(P, x as Dil, k);
      at += 128;
    }
    this.K = this.mist;
    return { len: at, ev: P.ev };
  }
  /** Sloka místní kapely: dvě témata kraje se střídají. */
  private dila(P: Plan, k: number) {
    P.add(0, () => this.jih?.off(this.c.currentTime, 2));
    this.dil(P, (k % 4 > 1 ? 'B' : 'A') + '1', 'domov' + k);
  }
  private akordy(x: Dil): Cell[] {
    const u = (m: number, lo: number) => (m < lo ? m + 12 : m);
    return cely(
      D[x].ch.map(b =>
        b.map(c => ({
          b: u(c.b + this.tr, 30),
          p: [...new Set(c.p.map(m => u(m + this.tr, 44)))].sort((a, b) => a - b),
          a: c.a.map(m => m + this.tr)
        }))
      ),
      16
    );
  }
  /** Osm taktů, kdy hraje jen pozadí a melodii si domýšlíš. */
  private ticho(P: Plan, k: number) {
    const cells = this.akordy(k % 2 ? 'M' : 'E');
    this.pozadi(P, cells, 0.9);
    const { f } = vyber(P.r, utrzky(kraj('sever')), 64, cells, this.uz),
      q = 16 * P.r.int(1, 3);
    for (const n of f.n) P.add(q + n.s * 1.5, t => this.drnk(this.klav, 'ep', n.m + this.tr - 12, t, 0.17, 0.2), 'klav', [n.m + this.tr - 12], n.d);
    this.fac.plan(P, 'ticho' + k, cells, 8, { low: undefined });
  }
  private pozadi(P: Plan, cells: Cell[], v = 1) {
    for (const { c, s, l } of cells) {
      P.add(s, t => this.pad.chord(c.p, t, 0.21 * v, l < 16 ? 0.7 : 1.1, l < 16 ? 1.1 : 1.6), 'pad', c.p, l);
      // bas dýchá: dlouhý tón, který se pomalu nadme a zase opadne
      P.add(s, t => this.on.bass && !this.ma('ural') && this.note(this.bassD, 'bass', c.b, t, l * this.sd * 0.8, 0.25 * v, { cut: 230, env: 1.3, fd: 0.5, a: 0.16, sus: 0.72, dec: 0.9, rel: 0.24 }), 'bass', [c.b], l); // prettier-ignore
    }
  }
  /** Jedna sloka písně. */
  private sloka(P: Plan, x: Dil, k: number) {
    const lead = posun(D[x].lead, this.tr),
      hr = this.hraji(x, k);
    let cells = this.akordy(x);
    if (x === 'A' && hr.includes('kavkaz')) cells = uhni(cells, posun(lead, -12));
    if (hr.includes('moskva')) cells = povys(cells, this.tr);
    const r = P.r,
      vrch = x === 'B' || x === 'M';
    this.pozadi(P, cells);
    for (const { c, s, l } of cells)
      P.add(s, t => this.sbor.chord(vrch ? c.p.slice(-3) : c.p.slice(-1), t, vrch ? 0.13 : 0.08, 1.5, 2), 'sbor', c.p.slice(-3), l);
    // klavír: potichu ťuká melodii, a když ji převezme zpěv, jen přikládá akordy
    const zpiva = () => this.on.lead && (vrch || this.p.windows > 9);
    for (const n of lead.n)
      P.add(
        n.s,
        t => !zpiva() && this.drnk(this.klav, 'ep', n.m, t + r.f(0, 0.018), (n.s % 8 ? 0.17 : 0.2) * r.f(0.9, 1.05), 0.12),
        'klav',
        [n.m],
        n.d
      );
    for (const { c, s, l } of cells)
      for (const q of l > 8 ? [0, 6, 10] : [0, 4])
        P.add(s + q, t => {
          if (zpiva() || (q && this.den !== TVARE.noc && !this.ma('sever')))
            c.a.slice(q ? 1 : 0, q ? 3 : 2).forEach((m, i) => this.drnk(this.klav, 'ep', m, t + i * 0.02, q ? 0.07 : 0.1, -0.15, 1.7, 0.3));
        });
    const h = this.mist.hlas[k % 3 === 2 ? 1 : 0],
      tr = this.poloha(lead, h);
    this.hraj(P.ev, lead, P.at, h, this.lead, (x === 'B' ? 0.125 : 0.135) * klidne(h), { kdy: zpiva, abs: tr, k: 'lead', cut: 0.92 });
    this.rytmus(P, x);
    this.basa(P, cells);
    for (const q of this.sviti) if (VRSTVA[q]) this.zidle(P, q, x);
    for (const q of hr) this.kraj(P, q, x, cells, hr);
    if (!hr.includes('jih')) P.add(0, t => this.jih?.off(t, 2));
    if (x === 'M') this.rozpocet(P, cells);
    this.fac.plan(P, 'pisen' + k + x, cells, 8, { low: posun(S.WORKS.home['AMBE'.indexOf(x)], this.tr) });
  }
  private rytmus(P: Plan, x: Dil) {
    const r = P.r,
      B = (v: string, n: Drum, g: number, pan = 0, rt = 1): Hit => (t, q) => {
        if (this.on[v]) this.drum(this.bus[v], n, t, g * q * r.f(0.92, 1.06), rt, pan);
      }, // prettier-ignore
      kop = B('drums', 'kickS', 0.6);
    for (let b = 0; b < 8; b++) {
      const s = b * 16;
      P.pat(s, r.pick(['x.oox.oox.oox.oo', 'x.o.x.oox.o.x.oo']), B('bici', 'shaker', 0.9, -0.25), 'hat');
      P.pat(
        s,
        r.pick(['X.......X.......', 'X.....o.X.......', 'X.......X.x.....']),
        (t, v) => (kop(t, v), this.on.drums && duck(this.bassD.gain, t, 0.55)),
        'kick'
      );
      P.pat(s, '....X.......X...', B('drums', x === 'B' ? 'snareS' : 'rim', x === 'B' ? 0.5 : 0.34, 0.1), 'snare');
      if (b === 7) P.pat(s, '.............ox.', B('drums', 'tomL', 0.3, 0.2));
    }
  }
  /** Kdo z rozsvícených v téhle sloce podehrává: tři a Moskva navrch. Když jich je víc, střídají se, jinak by z písně byla kaše. */
  private hraji(x: Dil, k: number) {
    const ma = RADA.filter(q => q !== 'moskva' && this.ma(q) && KDE[q].includes(x)),
      o = ma.length > 3 ? (k * 3) % ma.length : 0;
    return [...ma.slice(o), ...ma.slice(0, o)].slice(0, 3).concat(this.ma('moskva') && KDE.moskva.includes(x) ? ['moskva'] : []);
  }
  /** Věta, kterou má kraj jen pro sebe: vejde se do mezery v melodii a když zhasne, zbude po ní ticho. */
  private zidle(P: Plan, k: string, x: Dil) {
    const [d, b, l, n, v, o] = ZIDLE[k] || ([] as any);
    if (d !== x) return;
    this.hraj(P.ev, posun(l, this.tr), P.at + b * 16, n, this.vrstva(k), v / VRSTVA[k][0], {
      kdy: () => this.ma(k),
      abs: o ?? (n === 'led' ? 12 : 0),
      k: 'k_' + k
    });
  }
  /** Čím kraj podehrává celých osm taktů. */
  private kraj(P: Plan, k: string, x: Dil, cells: Cell[], hr: string[]) {
    const r = P.r,
      { tr } = this,
      at = celek(cells),
      ja = () => this.ma(k),
      sbor = this.sviti.length > 3,
      out = this.vrstva(k),
      ton = (q: number, n: string, i: number, v: number, o: { up?: number; pan?: number; po?: number; cut?: number } = {}) => {
        const c = at(q),
          m = c.a[i % c.a.length] + (o.up || 0),
          z = v * r.f(0.88, 1.08);
        P.add(q, t => ja() && this.drnk(out, n, m, t + (o.po || 0), z, o.pan || 0, o.cut || 0, 0.12), 'k_' + k, [m], 2);
      },
      hlas = (l: Line, n: string, v: number) => l && this.hraj(P.ev, posun(l, tr), P.at, n, out, v, { kdy: ja, abs: 0, k: 'k_' + k, cut: 0.9, sbor }),
      kazdy = (f: (s: number, b: number) => void) => {
        for (let b = 0; b < 8; b++) f(b * 16, b);
      },
      buben =
        (n: Drum, g: number, pan = 0): Hit =>
        (t, v) => {
          if (ja()) this.drum(out, n, t, g * v, 1, pan);
        };
    switch (k) {
      case 'sever':
        // klavír v osminách, jako když jde někdo po schodech nahoru a dolů
        kazdy(s =>
          [0, 1, 2, 3, 4, 3, 2, 1].forEach((y, i) => ton(s + i * 2, 'ep', y, i % 4 ? 0.12 : 0.16, { pan: i % 2 ? 0.2 : -0.2, cut: this.sd * 4 }))
        );
        break;
      case 'stred':
        hlas(HOUS[x], 'housle', 0.105);
        break;
      case 'povolzi':
        // harmonika přitakává na lehkou dobu
        kazdy(s => {
          for (const q of [4, 12, 14])
            for (const m of at(s + q).p.slice(-2))
              P.add(s + q, t => ja() && this.reed(out, m > 70 ? m - 12 : m, t, q === 14 ? 0.1 : 0.2, 0.075, -0.25), 'k_' + k, [m], 1);
        });
        break;
      case 'ural':
        // vedle duduku ve stejné poloze by se tloukly o půltón
        hlas(posun(ZEST[x] as Line, x === 'A' && hr.includes('kavkaz') ? -12 : 0), 'zest', 0.09);
        break;
      case 'zsibir':
        hlas(TEREMIN[x], 'teremin', 0.075);
        break;
      case 'vsibir':
        hlas(CELO[x], 'celo', 0.13);
        break;
      case 'jakut':
        // brumle drží jediný tón a jen mění ústa
        kazdy((s, b) =>
          figura('0..2..1.3..0..2.').forEach((q, i) =>
            q.forEach(y => P.add(s + i, t => ja() && cink(this, out, 'brum', (y + b) % 4, t, i % 8 ? 0.26 : 0.4, 0.3), 'k_' + k, [this.zb], 1))
          )
        );
        break;
      case 'dalny':
        hlas(TRUBKA[x], 'trubka', 0.1);
        // bóje na vlnách
        if (x === 'E')
          for (const b of [0, 2, 4, 6]) {
            ton(b * 16, 'bell', 0, 0.2, { up: -12, pan: 0.45 });
            ton(b * 16 + 5, 'bell', 0, 0.1, { up: -12, pan: 0.45 });
          }
        break;
      case 'jih':
        // mužský sbor hodně dole, jen s otevřenou pusou
        this.jih ||= new Pad(this, out, 'hum');
        for (const { c, s, l } of cells) {
          const m = c.p.slice(0, 3).map(q => (q > 62 ? q - 12 : q));
          P.add(s, t => this.jih.chord(ja() ? m : [], t, 0.16, 0.9, 1.4), 'k_' + k, m, l);
        }
        break;
      case 'ukraj':
        // bandura: akord přes struny a pár tónů za ním
        kazdy(s => {
          [0, 1, 2].forEach(i => ton(s, 'band', i, 0.13, { po: i * 0.022, pan: 0.3 }));
          [6, 10, 12, 14].forEach((q, i) => ton(s + q, 'band', [3, 2, 4, 1][i], 0.1, { pan: 0.3 }));
        });
        break;
      case 'pobalti':
        // kantele: světlo na vodě
        kazdy(s => [0, 1, 2, 3, 4].forEach(() => ton(s + r.int(0, 15), 'kant', r.int(1, 4), 0.1, { up: 12, pan: r.f(-0.7, 0.7) })));
        break;
      case 'kavkaz':
        // duduk jde s melodií o oktávu níž, na vrcholu ho vystřídá buben
        if (x === 'A') this.hraj(P.ev, posun(D.A.lead, tr), P.at, 'duduk', out, 0.1, { kdy: ja, abs: -12, k: 'k_' + k, late: 0.02, sbor });
        else kazdy((s, b) => P.pat(s, b % 2 ? 'x.....o.x.o.....' : 'x.....o.x.......', buben('dum', 0.4, -0.2)));
        break;
      case 'kazach':
        // dombra nikam nespěchá, ale nezastaví se
        kazdy(s =>
          [0, 3, 6, 8, 11, 14].forEach((q, i) =>
            [0, i % 2 ? 2 : 1].forEach((y, j) => ton(s + q, 'dom', y, i % 3 ? 0.09 : 0.12, { po: j * 0.012, pan: -0.35 }))
          )
        );
        break;
      case 'asie':
        kazdy(s => {
          P.pat(s, 'X.....x.X.......', buben('dum', 0.42, 0.25));
          P.pat(s, '..o.x.....o.x.oo', buben('tek', 0.3, 0.3));
          [0, 2, 4, 6, 7, 10, 12, 14].forEach((q, i) => ton(s + q, 'dut', [0, 2, 0, 1, 0, 2, 0, 1][i], i % 4 ? 0.055 : 0.08, { pan: 0.4 }));
        });
        break;
      case 'moskva':
        // šest tónů z rádia konečně zní tam, kde celou dobu chyběly
        KDY.forEach((s, i) => P.add(s, t => ja() && cinkot(this, out, ZNELKA[i][1] + tr, t, 0.55), 'k_' + k, [ZNELKA[i][1] + tr], 8));
    }
  }
  /** Bas z haly: Ural ho roztočí a už nezastaví. */
  private basa(P: Plan, cells: Cell[]) {
    for (const { c, s, l } of cells)
      for (const [q, o, n] of [
        [0, 0, 3],
        [3, 0, 2],
        [6, 12, 2],
        [8, 0, 3],
        [11, 0, 2],
        [14, 7, 2]
      ]) {
        if (q >= l) continue;
        const m = c.b + (o === 7 ? kvinta(c) : o);
        P.add(
          s + q,
          t =>
            this.ma('ural') &&
            this.on.bass &&
            this.note(this.bassD, 'bass', m, t, n * this.sd * 0.9, q % 8 ? 0.21 : 0.27, {
              cut: 260,
              env: 2,
              fd: 0.09,
              a: 0.01,
              sus: 0.66,
              dec: 0.4,
              rel: 0.06
            }),
          'bass',
          [m],
          n
        );
      }
  }
  /** Poslední takt: každý, kdo svítí, přidá jeden tón. Kdo počítá, ví, kolik jich je. */
  private rozpocet(P: Plan, cells: Cell[]) {
    const c = cells[cells.length - 1].c,
      stup = [0, 1, 2, 3, 4].flatMap(() => c.a),
      ma = [...RADA].reverse().filter(k => this.ma(k));
    if (ma.length < 2) return;
    ma.forEach((k, i) => {
      const n = TON[k],
        m = stup[i % 5] + (i % 10 > 4 ? 12 : 0),
        q = 112 + i;
      if (/^(teremin|celo|trubka|duduk|jazycek)$/.test(n))
        this.hraj(P.ev, { n: [{ s: 0, d: 3, m, end: true }], len: 3 }, P.at + q, n, this.vrstva(k), 0.1, {
          kdy: () => this.ma(k),
          abs: n === 'celo' ? -12 : 0,
          k: 'k_' + k
        });
      else P.add(q, t => this.ma(k) && this.drnk(this.vrstva(k), n, m, t, 0.2, ((i % 5) - 2) * 0.25), 'k_' + k, [m], 2);
    });
  }
  dispose() {
    super.dispose();
    this.kr.disconnect();
  }
}
/** Kde by držený akord třel o hlubokou melodii, sestoupí jeho tón o oktávu. */
const uhni = (cells: Cell[], l: Line): Cell[] =>
  cells.map(z => {
    const L = l.n.filter(n => Math.min(z.s + z.l, n.s + n.d) - Math.max(z.s, n.s) > 2).map(n => n.m),
      p = z.c.p.map((m, i) => (i && L.some(q => Math.abs(q - m) === 1) ? m - 12 : m));
    return { ...z, c: { ...z.c, p: [...new Set(p)].sort((a, b) => a - b) } };
  });
/** Pod šesti tóny z rádia nesmí nic ležet o půltón níž: tón pozadí k nim vystoupí. */
const povys = (cells: Cell[], tr: number): Cell[] =>
  cells.map(z => {
    const L = KDY.map((s, i) => ({ s, m: ZNELKA[i][1] + tr })).filter(n => Math.min(z.s + z.l, n.s + 8) > Math.max(z.s, n.s));
    return L.length ? { ...z, c: { ...z.c, p: [...new Set(z.c.p.map(m => (L.some(n => (n.m - m) % 12 === 1) ? m + 1 : m)))] } } : z;
  });
const posun = (l: Line, tr: number): Line => (l && tr ? { ...l, n: l.n.map(n => ({ ...n, m: n.m + tr })) } : l);

/** Co je potřeba upéct, aby se kraj mohl do písně přidat (jinde než doma jeho nástroje nejsou po ruce). */
export function nastroje(kraje: string[], K: Kraj): string[] {
  const tr = 56 + ((K.t + 4) % 12) - 62,
    A = [
      ...new Set(
        Object.values(D)
          .flatMap(d => d.ch.flat())
          .flatMap(c => c.a)
      )
    ],
    o = new Set<string>(),
    // u basových poloh a rozpočítávání se bere i oktáva nad akordem
    str = (n: string, up: number[]) => {
      for (const m of A) for (const u of up) o.add(`${n} ${Math.round((m + tr + u) / 3) * 3}`);
    },
    pad = (n: string, a: number, b: number) => {
      for (let m = a; m <= b; m += 5) o.add(`pad ${n} ${m}`);
    };
  for (const k of kraje) {
    if (k === 'sever') str('led', [12, 0]);
    if (k === 'stred') str('pizz', [0]);
    if (k === 'ukraj') str('band', [0]);
    if (k === 'pobalti') str('kant', [0, 12]);
    if (k === 'kazach') str('dom', [0]);
    if (k === 'jih') (pad('hum', 45, 65), str('kyt', [0]));
    if (k === 'jakut') (str('led', [0]), [0, 1, 2, 3].forEach(i => o.add('brum ' + i)));
    if (k === 'dalny') str('bell', [-12]);
    if (k === 'moskva') for (const [, m] of ZNELKA) o.add('bell ' + Math.round((m + tr - 12) / 3) * 3);
    if (k === 'asie') (str('dut', [0]), o.add('drum dum').add('drum tek'));
    if (k === 'kavkaz') o.add('drum dum');
  }
  return [...o];
}

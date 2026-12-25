// Kazety a rozhlas: pro každý kraj jedna celá skladba (úvod, dvě témata, mezihra, vrchol, závěr). Rádio hraje totéž přes malý reproduktor, se šumem a hlasatelem.
import { clamp, rng } from '../core/rng';
import type { Drum } from './bank';
import { db } from './dsp';
import { type Engine, type Ev, Pad, type Par, podhlas, Scn } from './engine';
import { mluv } from './hlasy';
import type { Kraj } from './kraje';
import { bici, celek, type Cell, cely, cink, duck, figura, type Hit, kvinta, nakrok, Plan, takt, utrzky, type Utr, vyber } from './scenes';
import type { Ch, Line } from './score';

/** Skladba: pořadí dílů (I úvod, A první téma, K druhé, M mezihra s motivem hry, V vrchol, Z závěr), která témata, bicí automat, bas, arpeggio, kytara, úvod a o kolik půltónů vrchol povyskočí. */
type Styl = { f: string; t: string; b: number; bas: number; arp: number; gtr: number; uv: number; mod?: number; pad?: 'warm' | 'str' };
const STYL: Record<string, Styl> = {
  sever: { f: 'IAKAMKVZ', t: 'ZK', b: 0, bas: 0, arp: 0, gtr: 0, uv: 0 },
  stred: { f: 'IAAKMKVZ', t: 'AK', b: 4, bas: 3, arp: 3, gtr: 2, uv: 1, mod: 2 },
  moskva: { f: 'IKAMKVZ', t: 'KA', b: 5, bas: 2, arp: 1, gtr: 2, uv: 1 },
  povolzi: { f: 'IAKAKMAKVZ', t: 'AK', b: 5, bas: 5, arp: 4, gtr: 1, uv: 2, mod: 2 },
  ural: { f: 'IAKAKMKVZ', t: 'KB', b: 2, bas: 1, arp: 1, gtr: 3, uv: 3 },
  zsibir: { f: 'IAKMKVZ', t: 'AK', b: 3, bas: 2, arp: 2, gtr: 2, uv: 0 },
  vsibir: { f: 'IAAKMAKVZ', t: 'KB', b: 1, bas: 0, arp: 4, gtr: 0, uv: 3 },
  jakut: { f: 'IAKMVZ', t: 'AK', b: 3, bas: 2, arp: 3, gtr: 0, uv: 1 },
  dalny: { f: 'IAKMAVZ', t: 'AB', b: 6, bas: 3, arp: 2, gtr: 1, uv: 0 },
  jih: { f: 'IAKAKMKVVZ', t: 'AK', b: 2, bas: 1, arp: 4, gtr: 3, uv: 2, mod: 2 },
  ukraj: { f: 'IAKMAKVZ', t: 'BK', b: 0, bas: 4, arp: 4, gtr: 0, uv: 2 },
  pobalti: { f: 'IAKMKVZ', t: 'KB', b: 6, bas: 2, arp: 1, gtr: 2, uv: 1 },
  kavkaz: { f: 'IAKAMKAVZ', t: 'AB', b: 7, bas: 6, arp: 4, gtr: 0, uv: 0 },
  kazach: { f: 'IAKAKMKAVZ', t: 'AK', b: 1, bas: 4, arp: 0, gtr: 3, uv: 3, mod: 2 },
  asie: { f: 'IAKAMKVZ', t: 'KB', b: 4, bas: 3, arp: 4, gtr: 1, uv: 2 }
};
/** Automatický bubeník: kopák, malý, činel ve sloce; činel, otevřený činel nebo tlesknutí v refrénu; přechod. */
const KIT: { k: string[]; s: string; h: string; h2: string; o: string; c: string; z: string }[] = [
  { k: ['X.....x.X.......', 'X.....x.X.x.....'], s: '....X.......X...', h: 'X.x.X.x.X.x.X.x.', h2: 'X.xoX.x.X.x.X.xo', o: '..............x.', c: '....x.......x...', z: '....X...x.x.XXxX' }, // prettier-ignore
  { k: ['X...X...X...X...'], s: '....X.......X...', h: 'x.xxx.xxx.xxx.xx', h2: 'xoxxxoxxxoxxxoxx', o: '..............x.', c: '............x...', z: '....X..x..x.X.XX' }, // prettier-ignore
  { k: ['X...X...X...X...', 'X...X...X...X.x.'], s: '....X.......X...', h: 'x...x...x...x...', h2: 'x.oxx.oxx.oxx.ox', o: '..X...X...X...X.', c: '....X.......X...', z: '....X.......xXxX' }, // prettier-ignore
  { k: ['X.....x.........', 'X.........x.....'], s: '........X.......', h: 'x...x...x...x...', h2: 'x.o.x.o.x.o.x.oo', o: '......x.........', c: '........x.......', z: '........X.x.XxXX' }, // prettier-ignore
  { k: ['X..X..X...X.....', 'X..X......X.....'], s: '....X.......X..o', h: 'x.xxx.x.x.xxx.x.', h2: 'x.xxxoxox.xxxoxo', o: '......x.......x.', c: '....x.......x...', z: '....X..X..X.X.XX' }, // prettier-ignore
  {
    k: ['X...........', 'X.......x...'],
    s: '....x...x...',
    h: 'x.x.x.x.x.x.',
    h2: 'x.xoxoxoxoxo',
    o: '..........x.',
    c: '....x...x...',
    z: '....X...xxXX'
  },
  { k: ['X.........X.....', 'X.....o...X.....'], s: '....X.......X...', h: '..x...x...x...x.', h2: 'x.o.x.o.x.o.x.o.', o: '..............x.', c: '............x...', z: '....X.....x.X.xX' }, // prettier-ignore
  {
    k: ['X....x......', 'X.......x...'],
    s: '......X.....',
    h: 'x.x.x.x.x.x.',
    h2: 'xoxoxoxoxoxo',
    o: '..........x.',
    c: '......x.....',
    z: '......X..xXX'
  }
];
/** Basové figury na celý takt: [krok, půltóny nad základem (7 = kvinta akordu), délka]. */
const BASY: number[][][] = [
  [[0, 0, 2], [2, 0, 2], [4, 0, 2], [6, 0, 2], [8, 0, 2], [10, 0, 2], [12, 0, 2], [14, 12, 2]], // prettier-ignore
  [[0, 0, 2], [2, 12, 2], [4, 0, 2], [6, 12, 2], [8, 0, 2], [10, 12, 2], [12, 0, 2], [14, 12, 2]], // prettier-ignore
  [[0, 0, 10], [12, 0, 3]], // prettier-ignore
  [[0, 0, 3], [3, 0, 3], [6, 12, 2], [8, 0, 3], [11, 0, 2], [14, 7, 2]], // prettier-ignore
  [[0, 0, 2], [3, 0, 1], [4, 12, 2], [6, 0, 2], [8, 0, 2], [10, 7, 2], [12, 12, 2], [14, 0, 2]], // prettier-ignore
  [[0, 0, 4], [4, 7, 3], [8, 7, 3]], // prettier-ignore
  [[0, 0, 5], [6, 7, 3], [10, 0, 2]] // prettier-ignore
];

/** Zpoždění pásky, když jede svou rychlostí. */
const KLID = 0.155;
/** Jak daleko od ucha je vysílač. */
export type Radio = { signal: number };
export class Kazeta extends Scn {
  st: Styl;
  forma: string;
  pad: Pad;
  str: Pad;
  sbor: Pad;
  pf;
  af;
  bd: GainNode;
  lead: GainNode;
  ld2: GainNode;
  gi: GainNode;
  zv: GainNode;
  uz = new Map<Utr, number>();
  private pas: DelayNode;
  private ven: GainNode;
  private rad: { sum: GainNode; pisk: GainNode; os: OscillatorNode; hud: GainNode; f: BiquadFilterNode } = null;
  constructor(
    e: Engine,
    p: Par,
    K: Kraj,
    public radio: Radio = null
  ) {
    super(e, p, K.bpm[4], radio ? 0.62 * db(K.db?.[8] || 0) : 0.74 * db(K.db?.[5] || 0));
    this.K = K;
    this.naladit(K);
    this.st = STYL[K.id];
    this.forma = this.st.f;
    this.swing = K.sw || 0;
    this.pick = 4;
    const c = this.c,
      d3 = this.sd * (K.doby.length === 2 ? 4 : 3),
      // páska: nasycení, plavání, zakulacené výšky; celá skladba jde přes ni
      sat = e.g(0.5),
      sh = c.createWaveShaper(),
      lp = e.flt('lowpass', radio ? 3400 : 9200, 0.65),
      mok = c.createDelay(1);
    sh.curve = new Float32Array(2049).map((_, i) => Math.tanh((i / 1024 - 1) * 2 * 1.25) / 1.25);
    this.pas = c.createDelay(1);
    this.pas.delayTime.value = mok.delayTime.value = KLID;
    this.ven = e.g();
    const suche = this.wet;
    if (radio) {
      const hp = e.flt('highpass', 330, 0.9),
        pk = e.flt('peaking', 1150, 1.1, 6),
        pk2 = e.flt('peaking', 2500, 1.6, 4),
        hud = e.g(0);
      sat.channelCount = 1;
      sat.channelCountMode = 'explicit';
      sat
        .connect(e.flt('highpass', 300, 0.7))
        .connect(hp)
        .connect(pk)
        .connect(sh)
        .connect(this.pas)
        .connect(hud)
        .connect(pk2)
        .connect(lp);
      lp.connect(e.flt('lowpass', 3600, 0.8)).connect(this.ven);
      this.ven.connect(this.dry);
      this.ven.connect(e.g(0.1)).connect(this.wet);
      // šum éteru, hvizd sousední vlny a pomalé únikové vlny
      const sum = e.g(0),
        pisk = e.g(0),
        os = c.createOscillator();
      sum.connect(lp);
      pisk.connect(lp);
      os.frequency.value = 1400;
      os.connect(pisk);
      this.run(os, c.currentTime);
      this.lfo(0.13, [hud.gain, 0.09]);
      this.lfo(0.047, [hud.gain, 0.07], [os.frequency, 60]);
      this.rad = { sum, pisk, os, hud, f: lp };
      this.wet = e.g(0); // malé rádio vlastní dozvuk nemá
    } else {
      sat
        .connect(sh)
        .connect(this.pas)
        .connect(e.flt('peaking', 95, 0.8, 1.5))
        .connect(lp)
        .connect(this.ven)
        .connect(this.dry);
      const w = e.g();
      w.connect(mok).connect(this.wet);
      this.wet = w;
    }
    const L = this.desk(
      {
        pad: [0.36, 0.5],
        str: [1.25, 0.6],
        sbor: [0.62, 0.8],
        bass: [1, 0],
        arp: [1, 0.3],
        gtr: [0.8, 0.3],
        lead: [0.92, 0.4],
        lead2: [0.8, 0.5],
        zvon: [0.62, 0.8],
        kick: [0.9, 0.02],
        snare: [0.95, 0.16],
        hats: [2.1, 0.06],
        perc: [0.7, 0.14],
        toms: [0.85, 0.2],
        fx: [0.8, 0.3],
        hiss: [radio ? 0 : 0.05, 0]
      },
      sat
    );
    this.mok = mok;
    this.wet = suche;
    // kolébání pásky: pomalé plavání a drobné chvění
    for (const [f, h] of radio
      ? [
          [0.37, 0.0021],
          [2.3, 0.00018]
        ]
      : [
          [0.31, 0.0016],
          [0.83, 0.00055],
          [6.7, 0.000045]
        ])
      // prettier-ignore
      this.lfo(f, [this.pas.delayTime, h], [mok.delayTime, h]);
    this.pf = this.lp24(900, 0.9);
    // šířku ani ozvěny kytary malé rádio nepřenese, tak ať nestojí výkon
    this.pf.out.connect(radio ? L.pad : this.chorus(L.pad, { wet: 0.84, dry: 0.8 }));
    this.pad = new Pad(this, this.pf.in, 'warm');
    const sf = e.flt('highpass', 420, 0.7);
    sf.connect(L.str);
    this.str = new Pad(this, sf, 'str', 12);
    this.sbor = new Pad(this, L.sbor, K.sbor === 'vox' || K.sbor === 'hum' ? 'vox' : 'choir');
    this.bd = e.g();
    this.bd.connect(L.bass);
    this.af = this.lp24(2200, 0.9);
    this.af.out.connect(L.arp);
    this.af.out.connect(this.echo(L.arp, d3, 0.4, 0.84, 2800));
    this.lfo(0.057, [this.pf.det[0], 420], [this.pf.det[1], 420], [this.af.det[0], -450], [this.af.det[1], -450]);
    this.gi = e.g();
    this.gi.connect(radio ? L.gtr : this.chorus(L.gtr, { wet: 0.62, dry: 0.6, depth: 0.0021, f: 0.7, d: 0.011 }));
    if (!radio) this.gi.connect(this.echo(L.gtr, d3, 0.25, 0.18, 2600));
    this.lead = e.g();
    this.lead.connect(L.lead);
    this.lead.connect(this.echo(L.lead, d3, 0.34, 0.3, 2400, 420));
    this.ld2 = L.lead2;
    this.zv = e.g();
    this.zv.connect(L.zvon);
    if (!radio) this.zv.connect(this.echo(L.zvon, d3, 0.48, 0.9, 3000));
  }
  private mok: DelayNode;
  /** Kolik vteřin smyčka trvá i se znělkou. */
  static delka(K: Kraj, radio: boolean) {
    return ((STYL[K.id].f.length * 8 + (radio ? 9 : 0)) * K.bar * 15) / K.bpm[4];
  }
  /** Dohráno? */
  get hotovo() {
    const { k, s } = this.pos;
    return !this.radio && (k > this.forma.length || (k === this.forma.length && s > 4));
  }
  /** Rozjezd a doběh pásky: zpoždění roste, takže výška naběhne z poloviny (nebo klesne k nule). */
  private rozjezd(t: number, konec = false) {
    const n = 64,
      T = konec ? 1.05 : 0.55,
      x = new Float32Array(n + 1).map((_, i) => {
        const u = (i / n) * T;
        return KLID + (konec ? (u * u) / (2 * T) : (u - (u * u) / (2 * T) - T / 2) * 0.5);
      });
    for (const d of [this.pas, this.mok]) d.delayTime.setValueCurveAtTime(x, t, T);
  }
  begin(t: number) {
    const B = this.e.bank;
    if (this.radio) {
      this.loop(this.rad.sum, B.hiss(), t, 0.8, 0.3);
      this.loop(this.rad.sum, B.hiss(), t, 0.41, 1.3);
      // ladění: hvizd sjede k nule, teprve pak vyplave hudba
      const { os, pisk, sum, hud } = this.rad;
      os.frequency.setValueAtTime(2900, t);
      os.frequency.exponentialRampToValueAtTime(900, t + 0.35);
      os.frequency.exponentialRampToValueAtTime(1700, t + 0.5);
      os.frequency.exponentialRampToValueAtTime(130, t + 0.95);
      pisk.gain.setValueAtTime(0.05, t);
      sum.gain.setValueAtTime(1.2, t);
      hud.gain.setValueAtTime(0, t);
      this.naladeno(t + 0.95);
      return;
    }
    if (B.ok('hiss')) this.loop(this.bus.hiss, B.hiss(), t, 1, 0.4);
    if (B.ok('drum clunk')) this.drum(this.dry, 'clunk', t + 0.01, 0.3);
    this.rozjezd(t);
  }
  /** Přenese sílu signálu do šumu, hvizdu a hlasitosti hudby. */
  private naladeno(t: number, tau = 0.12) {
    const s = clamp(this.radio.signal),
      { sum, pisk, os, hud, f } = this.rad;
    hud.gain.setTargetAtTime(0.16 + 0.84 * s ** 0.8, t, tau);
    sum.gain.setTargetAtTime(0.1 + 0.92 * (1 - s) ** 1.6, t, tau);
    pisk.gain.setTargetAtTime(s > 0.93 ? 0 : 0.034 * Math.min(1, (0.93 - s) * 2.5), t, tau);
    os.frequency.setTargetAtTime(140 + 2300 * (1 - s), t, tau);
    f.frequency.setTargetAtTime(2100 + 1300 * s, t, tau);
  }
  update() {
    if (this.radio && this.c.currentTime > this.od + 1) this.naladeno(this.c.currentTime);
  }
  private od = 0;
  enter(t: number, d: number, k = 0, skip = 0) {
    this.od = t;
    super.enter(t, this.radio ? 0.05 : 0.03, k, skip);
  }
  plan(k: number): { len: number; ev: Ev[] } {
    const F = this.forma,
      { bar } = this.K;
    if (this.radio) {
      const n = F.length + 1,
        P = new Plan('stanice' + this.K.id + k);
      if (k % n === n - 1) return this.znelka(P);
      this.dil(P, F[k % n], F.slice(0, k % n + 1).split(F[k % n]).length - 1, k); // prettier-ignore
      // praskne to a zavane šum
      for (let i = 0; i < 5; i++) {
        const a = P.r.f(0.2, 1),
          v = 0.02 + P.r() ** 3 * 0.12;
        P.add(P.r.int(0, 8 * bar - 1), t => this.shot(this.rad.sum, this.e.bank.drum('hat'), t, v * 14 * (1.2 - this.radio.signal), a));
      }
      return { len: 8 * bar, ev: P.ev };
    }
    if (k >= F.length) return { len: 64, ev: [] };
    const P = new Plan('kazeta' + this.K.id + k);
    this.dil(P, F[k], F.slice(0, k + 1).split(F[k]).length - 1, k);
    return { len: (F[k] === 'Z' ? 9 : 8) * bar, ev: P.ev };
  }
  /** Mezi písněmi: znělka stanice ze začátku motivu, hlasatel, kterému není rozumět, a časové znamení. */
  private znelka(P: Plan) {
    const { K } = this,
      { bar } = K,
      r = P.r,
      m = K.D.M.lead.n.slice(0, 3).map(n => n.m),
      hl = 'hlasatel' + K.id,
      zena = rng(hl).ch(0.4);
    P.add(0, t => {
      this.pad.off(t, 1.5);
      this.str.off(t, 1);
      this.sbor.off(t, 1);
    });
    [0, 3, 6].forEach((s, i) => P.add(bar / 2 + s, t => cink(this, this.zv, 'bell', m[i], t, 0.34), 'bell', [m[i]], 4));
    const c = K.D.M.ch[7][0];
    P.add(bar * 1.5, t => this.pad.chord(c.p, t, 0.1, 2, 2), 'pad', c.p, 4 * bar);
    let q = 2 * bar;
    for (let i = 0; q < 5.4 * bar && i < 9; i++) {
      const n = r.int(3, 7);
      P.add(q, t => mluv(this.e, this.bus.lead, t, hl, { zena, vek: 45, n, vol: 1.3, nalada: 0.1 }));
      q += Math.round((n * 0.17 + r.f(0.15, 0.5)) / this.sd);
    }
    // přesný čas: pět krátkých pípnutí, šesté dlouhé, a do něj začne další píseň
    P.add(Math.floor(9 * bar - 5.45 / this.sd), t => {
      for (let i = 0; i < 6; i++) this.note(this.bus.lead, 'soft', 83, t + i, i < 5 ? 0.09 : 0.4, 0.085, { cut: 4000, a: 0.004, sus: 1, rel: 0.008 });
    });
    return { len: 9 * bar, ev: P.ev };
  }
  /** Jeden osmitaktový díl; `n` = pokolikáté se tenhle díl hraje. */
  private dil(P: Plan, x: string, n: number, k: number) {
    const { K, st } = this,
      { bar, D, hlas } = K,
      B = this.e.bank,
      r = P.r,
      L = this.bus,
      uvod = x === 'I',
      mez = x === 'M',
      vrch = x === 'V',
      zav = x === 'Z',
      ref = x === 'K' || vrch,
      klid = uvod || mez || zav,
      d = mez ? D.M : D[st.t[ref ? 1 : 0]],
      po = this.forma.slice(0, k % (this.forma.length + 1) + 1).includes('V'), // prettier-ignore
      tr = po ? st.mod || 0 : 0,
      T = (c: Ch): Ch => (tr ? { b: c.b + tr > 43 ? c.b + tr - 12 : c.b + tr, p: c.p.map(m => m + tr), a: c.a.map(m => m + tr) } : c),
      ch = d.ch.map(b => b.map(T)),
      cells = cely(ch, bar),
      at = celek(cells),
      lead: Line = tr ? { ...d.lead, n: d.lead.n.map(y => ({ ...y, m: y.m + tr })) } : d.lead,
      kon = zav ? 4 * bar : 8 * bar; // v závěru od pátého taktu jen doznívá
    P.add(0, t => {
      this.pf.set(uvod ? 520 : mez ? 760 : vrch ? 2300 : ref ? 1800 : 1200, uvod ? 2 : 1.2, t);
      this.af.set(uvod ? 700 : mez ? 1500 : 2400 + (vrch ? 900 : 0), uvod ? 1 : 2, t);
      if (!ref) this.str.off(t, 1.8);
      if (!vrch && !(ref && n > 1)) this.sbor.off(t, 2);
      if (k && !zav) this.drum(L.fx, 'crash', t, mez ? 0.14 : vrch ? 0.32 : 0.22, 1, 0.1);
    });
    if (uvod) P.add(3 * bar, t => (this.pf.set(1300, 3.5, t), this.af.set(2300, 3, t)));
    if (zav) P.add(2 * bar, t => (this.pf.set(520, 2.6, t), this.af.set(900, 2.4, t)));
    // plochy
    cells.forEach(({ c, s, l }) => {
      if (zav && s >= 5 * bar) return;
      P.add(
        s,
        t => {
          this.pad.chord(c.p, t, klid ? 0.31 : 0.25, uvod && !s ? 2.4 : 0.5, 0.7);
          if (ref) this.str.chord(c.p.slice(-2), t, vrch ? 0.05 : 0.036, 0.9, 1);
          if (vrch || (ref && n > 1)) this.sbor.chord(c.p.slice(-3), t, vrch ? 0.17 : 0.08, 0.6, 1);
        },
        'pad',
        c.p,
        l
      );
    });
    this.basy(P, cells, ch, x);
    this.arpy(P, at, x, n, kon);
    this.kyt(P, cells, x, n);
    // zpěv: sloka první hlas, refrén druhý, podruhé dvojhlasem, ve vrcholu oba v oktávě a se sborem
    const h1 = hlas[ref && !vrch ? 1 : 0],
      p1 = this.poloha(lead, h1);
    if (x === 'A' || ref) {
      this.hraj(P.ev, lead, P.at, h1, this.lead, 0.075, { abs: p1, cut: ref ? 1.25 : 1.05, late: 0.012 });
      if (n > 1 || vrch) this.hraj(P.ev, podhlas(lead, ch, bar), P.at, h1, this.ld2, 0.045, { abs: p1, k: 'lead2', late: 0.022 });
      if (vrch)
        this.hraj(P.ev, lead, P.at, hlas[1], this.lead, 0.05, {
          k: 'lead2',
          cut: 1.3,
          abs: this.poloha(lead, hlas[1]) - (this.poloha(lead, hlas[1]) === p1 ? 12 : 0)
        });
    } else if (mez) {
      // mezihra: motiv hry na zvonky nebo elektrické piano, první půle sama, ve druhé se přidá hlas
      const l: Line = { ...lead, n: lead.n.filter(y => y.s < 4 * bar - 4) },
        i = K.arp[0] === 'led' ? 'led' : st.uv % 2 ? 'ep' : 'bell';
      for (const y of l.n) P.add(y.s, t => cink(this, this.zv, i, y.m + (i === 'led' ? 12 : 0), t, i === 'ep' ? 0.24 : 0.17), 'bell', [y.m], y.d);
      this.hraj(P.ev, { ...lead, n: lead.n.filter(y => y.s >= 4 * bar - 4) }, P.at, hlas[0], this.lead, 0.06, { cut: 0.8 });
    } else {
      // úvod a závěr: útržky; v závěru poslední věta tématu
      if (uvod)
        for (const b of [2, 5]) {
          const { f } = vyber(r, utrzky(K), b * bar, cells, this.uz),
            i = st.uv % 2 ? 'bell' : 'ep';
          for (const y of f.n) P.add(b * bar + y.s, t => cink(this, this.zv, i, y.m, t, i === 'ep' ? 0.2 : 0.14), 'bell', [y.m], y.d);
        }
      else {
        const z = lead.n.filter(y => y.s >= 6 * bar - 4).map(y => ({ ...y, s: y.s - 4 * bar }));
        this.hraj(P.ev, { n: z, len: 4 * bar }, P.at, hlas[0], this.lead, 0.062, { cut: 0.85 });
      }
    }
    if (zav) {
      const c = ch[7][0];
      P.add(4 * bar, t => {
        this.pad.chord(c.p, t, 0.31, 0.5, 1);
        this.drum(L.fx, 'crash', t, 0.12);
      });
      if (this.radio) P.add(7 * bar, t => this.pad.off(t, 2));
      else
        P.add(7 * bar, t => {
          // páska doběhne a přehrávač cvakne
          this.rozjezd(t, true);
          this.ven.gain.setTargetAtTime(0, t + 0.86, 0.05);
          if (B.ok('drum clunk')) this.drum(this.dry, 'clunk', t + 1.15, 0.26, 0.94);
        });
    }
    this.bubny(P, x, n);
  }
  private basy(P: Plan, cells: Cell[], ch: Ch[][], x: string) {
    const { K, st } = this,
      { bar } = K,
      r = P.r,
      klid = x === 'I' || x === 'M' || x === 'Z',
      f = BASY[klid ? (bar === 16 ? 2 : K.doby.length === 3 ? 5 : 6) : st.bas],
      v = klid ? 0.17 : x === 'A' ? 0.19 : 0.21;
    for (let b = 0; b < 8; b++) {
      if (x === 'I' && b < (st.uv === 2 ? 0 : 4)) continue;
      if (x === 'Z' && b > 4) break;
      const nx = ch[(b + 1) % 8][0].b;
      for (const [i, o, d] of f) {
        const s = b * bar + i,
          c = cells.find(q => s >= q.s && s < q.s + q.l).c,
          posl = i >= bar - 4 && nx !== c.b && r.ch(0.4),
          m = posl ? nakrok(K, c.b, nx) : c.b + (o === 7 ? kvinta(c) : o);
        P.add(
          s,
          t =>
            this.note(this.bd, 'bass', m, t, this.sd * d * (d > 3 ? 0.92 : 0.8), v * (i % 4 ? 0.82 : 1), {
              cut: x === 'V' ? 430 : 340,
              env: 2.5,
              fd: 0.07,
              sus: 0.62,
              dec: d > 5 ? 0.5 : 0.15,
              rel: 0.035
            }),
          'bass',
          [m],
          d
        );
      }
    }
  }
  private arpy(P: Plan, at: (q: number) => Ch, x: string, n: number, kon: number) {
    const { K, st } = this,
      { bar } = K,
      r = P.r,
      a0 = K.arp[0],
      drn = /^(led|pipe)$/.test(a0) ? 'ep' : a0,
      sh = r.pick([
        [0, 1, 2, 3, 4, 3, 2, 1],
        [0, 2, 1, 3, 2, 4, 3, 1],
        [0, 1, 3, 2, 4, 2, 3, 1]
      ]),
      klid = x === 'I' || x === 'M' || x === 'Z',
      v0 = klid ? 0.1 : x === 'V' ? 0.14 : 0.12,
      ton = (s: number, i: number, nn: string, v: number, up = 0) => {
        const c = at(s),
          m = c.a[i % c.a.length] + up;
        P.add(s, t => cink(this, this.af.in, nn, m, t, v * r.f(0.9, 1.1), (i % 3) * 0.2 - 0.2), 'arp', [m], 1);
      };
    const od = x === 'I' && st.uv === 2 ? 2 * bar : 0;
    // figura kraje na jeho nástroj, nebo některé z pevných arpeggií
    if (st.arp === 4) {
      const f = figura(r.pick(K.figura));
      for (let b = 0; b < kon / bar; b++)
        f.forEach((q, i) => i < bar && b * bar + i >= od && q.forEach(y => ton(b * bar + i, y, drn, v0 * (q.length > 1 ? 1 : 1.4), 0)));
    }
    for (let s = od; s < kon; s++) {
      const q = s % bar;
      if (st.arp === 0 || (st.arp === 4 && x === 'V')) ton(s, sh[q % 8], 'pluck', v0 * (q % 4 ? 0.75 : 1) * (st.arp ? 0.6 : 1), x === 'M' ? 12 : 0);
      else if (st.arp === 1 && q % 2 === 0) ton(s, sh[(q / 2) % 8], 'pluck', v0 * 1.25);
      else if (st.arp === 1 && q % 4 === 3) ton(s, sh[(q >> 2) + 2], 'pluck', v0 * 0.7, 12);
      else if (st.arp === 2 && q % 2 === 0) ton(s, sh[(q / 2) % 8], 'ep', v0 * 1.3);
      else if (st.arp === 3 && s % 3 === 0) ton(s, sh[(s / 3) % 8], n % 2 ? 'pluck' : drn, v0 * 1.4, a0 === 'led' ? 12 : 0);
    }
  }
  /** Kytara přes chorus: rozklad, přiznávky, hrábnutí, nebo krátké dvojhmaty. */
  private kyt(P: Plan, cells: Cell[], x: string, n: number) {
    const { K, st } = this,
      { bar } = K,
      r = P.r;
    if (x === 'I' || (x === 'A' && n < 2) || x === 'Z') return;
    const T = (t: string) => takt(t, K),
      fig = r.pick(
        [
          ['3.1.4.1.3.1.4.3.', '4.2.3.2.4.2.3.1.'],
          ['..(234)...(234)...(234)...(234).', '..(234)...(234).....(234)..(34).'],
          ['(01234)...............', '(01234).........(234).....'],
          ['..(34).(34)..(23)..(34)..(23)..(34)', '(34)..(34)..(23)...(34).(23)...']
        ][st.gtr]
      ),
      F = figura(st.gtr ? fig : T(fig)),
      kr = st.gtr === 3 ? 1.1 : st.gtr === 1 ? 1.6 : st.gtr === 2 ? 12 : 2,
      v = [0.24, 0.13, 0.17, 0.13][st.gtr] * (x === 'M' ? 0.7 : x === 'V' ? 1.15 : 1);
    if (x === 'M' && st.gtr % 2) return;
    for (let b = 0; b < 8; b++)
      F.forEach((q, i) => {
        if (i >= bar) return;
        const s = b * bar + i,
          c = cells.find(y => s >= y.s && s < y.s + y.l).c;
        q.forEach((y, j) => {
          const m = c.a[y % c.a.length] + (c.a[0] < 62 && st.gtr !== 2 ? 12 : 0);
          P.add(
            s,
            t => this.drnk(this.gi, 'gtr', m, t + j * (st.gtr === 2 ? 0.022 : 0.006), v * r.f(0.88, 1.1), 0, this.sd * kr, 0.03),
            'gtr',
            [m],
            2
          );
        });
      });
  }
  private bubny(P: Plan, x: string, n: number) {
    const { K, st } = this,
      { bar } = K,
      G = KIT[st.b],
      r = P.r,
      ref = x === 'K' || x === 'V',
      D =
        (l: string, m: Drum, g: number, pan = 0, rt = 1): Hit =>
        (t, v) =>
          this.drum(this.bus[l], m, t, g * v, rt, pan),
      kk = D('kick', st.b === 3 || st.b > 4 ? 'kickS' : 'kick', st.b === 3 || st.b > 4 ? 0.5 : 0.38),
      kop: Hit = (t, v) => {
        kk(t, v);
        duck(this.bd.gain, t, 0.45);
        duck(this.bus.pad.gain, t, this.vol('pad', 0.36 * 0.88), 0.12);
        this.bus.pad.gain.setTargetAtTime(this.vol('pad', 0.36), t + 0.07, 0.12);
      },
      mal = D('snare', st.b === 5 || st.b > 5 ? 'snareS' : 'snare', st.b > 4 ? 0.42 : 0.32),
      hat = D('hats', 'hat', 0.3, 0.18),
      toms = () => {
        const f = r.pick([
          ['........Xx......', '..........X.x...', '.............xX.'],
          ['..........Xx....', '............Xx..', '..............Xx'],
          ['........x..x....', '..........x..x..', '..............XX']
        ]);
        (['tomH', 'tomM', 'tomL'] as Drum[]).forEach((m, i) => P.pat(7 * bar, takt(f[i], K), D('toms', m, 0.26, i * 0.35 - 0.35), 'tom'));
        P.add(8 * bar - 2.4 / this.sd, t => this.drum(this.bus.fx, 'swell', t, 0.3));
      };
    if (x === 'Z') {
      for (let b = 0; b < 4; b++) {
        P.pat(b * bar, G.k[0], kop, 'kick');
        if (b < 3) P.pat(b * bar, G.s, mal, 'snare');
        P.pat(b * bar, G.h, hat, 'hat');
      }
      P.pat(3 * bar, G.z, mal, 'snare');
      return;
    }
    if (x === 'M' || x === 'I') {
      // úvod a mezihra: nejdřív nic, pak činel, nakonec přechod
      for (let b = x === 'I' && st.uv === 3 ? 0 : 4; b < 8; b++) {
        P.pat(b * bar, b < 6 ? takt('x...o...x...o...', K) : G.h, hat, 'hat');
        P.pat(b * bar, takt('X.......x.......', K), kop, 'kick');
      }
      toms();
      return;
    }
    for (let b = 0; b < 8; b++) {
      const s = b * bar,
        end = b === 7;
      P.pat(s, end ? G.k[0] : r.pick(G.k), kop, 'kick');
      P.pat(s, end && ref ? G.z : G.s, mal, 'snare');
      P.pat(s, ref ? G.h2 : G.h, hat, 'hat');
      if (ref || b % 2) P.pat(s, G.o, D('hats', 'hatO', 0.17, 0.18));
      if (ref) P.pat(s, G.c, D('snare', 'clap', 0.2, -0.1));
      if (x === 'V' || (ref && n > 1)) P.pat(s, takt('ooxooooxooxoooxo', K), D('hats', 'shaker', 0.18, -0.3));
      // barva kraje: jeho vlastní bicí tiše pod automatem
      bici(P, s, K.bic.filter(q => !/^(kick|snare|shaker|hat|rim)/.test(q[0])), K, (m, g, pan, rt) => D('perc', m, g * (ref ? 0.8 : 0.6), pan, rt)); // prettier-ignore
    }
    if (!ref) toms();
  }
}

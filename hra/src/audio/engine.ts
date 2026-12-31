// Zvukový stroj: páska, deskový dozvuk, plánovač dopředu a základ scény s nástroji.
import { clamp } from '../core/rng';
import { Bank, type Drum, type Tone } from './bank';
import { BARVY, VLNY } from './barvy';
import { cents, mtof } from './dsp';
import { type Kraj, kraj } from './kraje';
import type { Ch, Line, Nt } from './score';
/** `factory` 0–1: kolik strojů na dvoře běží; `svit` 0–1: kolik města svítí; `sef`: boj s pánem kraje. */
export type Par = {
  windows: number;
  night: boolean;
  danger: number;
  snow: number;
  factory: number;
  svit?: number;
  sef?: boolean;
  /** které kraje svítí */ kraje?: string[];
  /** hoří v kamnech */ topi?: boolean;
  /** jak vysoko na věži */ patro?: number;
  hodina?: number;
  /** cesta: jede se strojem s motorem */ motor?: boolean;
};
/** Místo: dozvuk hudby [délka, výšky, síla] a ozvěna efektů [délka, velikost, výšky, síla]. */
const MISTA: Record<string, number[]> = {
  venku: [3.3, 3700, 1, 1.1, 1.7, 1500, 0.1],
  byt: [2.5, 3500, 0.9, 0.38, 0.36, 3600, 0.11],
  chodba: [2.9, 4000, 1, 1.25, 0.8, 3100, 0.26],
  hala: [3.9, 3600, 1.12, 2.3, 1.5, 2300, 0.24],
  sklep: [2.7, 2500, 1, 0.95, 0.62, 1500, 0.24],
  kostel: [5.4, 3400, 1.25, 4, 1.8, 2600, 0.34],
  metro: [4.4, 2900, 1.15, 2.8, 2, 1900, 0.32]
};
export type Prostor = 'venku' | 'byt' | 'chodba' | 'hala' | 'sklep' | 'kostel' | 'metro';
type Src = OscillatorNode | AudioBufferSourceNode;
/** Převodní křivka pro vstup ±2 (před tvarovačem je zesílení 0,5). */
const curve = (f: (x: number) => number, n = 4097) => {
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = f(((i / (n - 1)) * 2 - 1) * 2);
  return a;
};

/** Tvary vln, ze kterých hrají oscilátory. */
function tvary(c: BaseAudioContext) {
  const w: Record<string, PeriodicWave> = {};
  const H = (n: number, f: (h: number) => number) => Array.from({ length: n }, (_, i) => f(i + 1)),
    pw = (n: string, h: number[]) => {
      const im = new Float32Array(h.length + 1);
      h.forEach((x, i) => (im[i + 1] = x));
      w[n] = c.createPeriodicWave(new Float32Array(h.length + 1), im);
    };
  // „…/2“ = vlna o oktávu níž, první složka je spodní oktáva; oscilátor tak zpívá i s podkladem
  const sub = (k: number, h: number[]) => {
    const o = new Array(h.length * 2).fill(0);
    o[0] = k;
    h.forEach((x, i) => (o[i * 2 + 1] = x));
    return o;
  };
  pw(
    'bass',
    H(28, h => (h === 1 ? 1.3 : 1) / h ** 1.05)
  );
  pw(
    'drive',
    H(36, h => (h === 1 ? 1.2 : 1) / h ** 0.92)
  );
  pw(
    'pluck',
    H(30, h => Math.abs(Math.sin(Math.PI * h * 0.31)) / h ** 0.95)
  );
  pw(
    'soft',
    H(6, h => 1 / h ** 2.2)
  );
  pw(
    'lead/2',
    sub(
      0.16,
      H(24, h => (h % 2 ? 1 : 0.6) / h ** 1.4)
    )
  );
  pw(
    'bright/2',
    sub(
      0.1,
      H(32, h => 1 / h ** 1.1)
    )
  );
  for (const n in VLNY) pw(n, VLNY[n]);
  return w;
}

export class Engine {
  mus: GainNode;
  musV: GainNode;
  sfxV: GainNode;
  /** Stažení hudby, když má být ticho (ztis). */
  stah: GainNode;
  /** Okolí: počasí, věci kolem hráče a dálky. Stahuje se spolu s hudbou. */
  okol: GainNode;
  /** Hlasy, éter a srdce: ticho kolem se jich netýká. */
  hlasy: GainNode;
  verb: GainNode;
  plateOut: GainNode;
  out: GainNode;
  cur: Scn = null;
  old: Scn[] = [];
  solo: string[] = null;
  late = 0;
  w: Record<string, PeriodicWave> = {};
  /** Kraj, ze kterého si nové scény berou noty, nástroje a tempo. */
  kr: Kraj = kraj('sever');
  /** Vstup efektů: rovnou ven a kousek do ozvěny místa. */
  fx: GainNode;
  private ozv: { g: GainNode; d: DelayNode[]; f: BiquadFilterNode[]; z: GainNode[]; out: GainNode; on: number };
  private smy: { d: number; g: GainNode; f: BiquadFilterNode }[] = [];
  misto: Prostor = 'venku';
  /** Napětí 0–1, které právě platí, a kam se plíží (viz `napni`). */
  nap = 0;
  napCil = 0;
  private napT = 0;
  private wow: DelayNode;
  private tape: AudioBufferSourceNode = null;
  private sway: [AudioParam, number][] = [];
  constructor(
    public c: BaseAudioContext,
    public bank = new Bank()
  ) {
    this.mus = this.g(0.5);
    this.musV = this.g();
    this.sfxV = this.g();
    this.stah = this.g();
    this.okol = this.g();
    this.hlasy = this.g();
    this.out = this.g();
    // hudba: páskové nasycení → kolísání → zastřené výšky → jemné slepení
    const sat = c.createWaveShaper();
    sat.curve = curve(x => Math.tanh(x * 1.2) / 1.2);
    this.wow = c.createDelay(0.1);
    this.wow.delayTime.value = 0.014;
    const lp = this.flt('lowpass', 12000, 0.6),
      hp = this.flt('highpass', 36, 0.75),
      co = c.createDynamicsCompressor();
    co.threshold.value = -20;
    co.ratio.value = 1.8;
    co.knee.value = 16;
    co.attack.value = 0.03;
    co.release.value = 0.3;
    this.mus.connect(sat).connect(this.wow).connect(hp).connect(lp).connect(co).connect(this.stah).connect(this.musV);
    // společný výstup s měkkým stropem pod −1 dB
    const half = this.g(0.5),
      clip = c.createWaveShaper();
    clip.curve = curve(x => {
      const a = Math.abs(x);
      return Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.25 * Math.tanh((a - 0.6) / 0.25));
    });
    this.musV.connect(half);
    this.sfxV.connect(half);
    this.okol.connect(this.sfxV);
    this.hlasy.connect(this.sfxV);
    half.connect(clip).connect(this.out).connect(c.destination);
    this.plateOut = this.g();
    this.plateOut.connect(this.mus);
    this.verb = this.plate(this.plateOut);
    this.fx = this.g();
    this.fx.connect(this.sfxV);
    this.ozvena();
    this.w = tvary(c);
  }
  /** Malý stroj, kterým se hlasy a písničky pečou do zásoby: jen nářadí a dozvuk dlouhý `rt` vteřin, bez pásky, slepení a stropu. */
  static maly(c: BaseAudioContext, bank: Bank, out: AudioNode, K: Kraj, rt = 0): Engine {
    const e: Engine = Object.create(Engine.prototype);
    Object.assign(e, { c, bank, w: tvary(c), kr: K, cur: null, old: [], solo: null, late: 0, nap: 0, smy: [], sway: [] });
    e.mus = e.g();
    e.mus.connect(out);
    e.verb = rt ? e.plate(e.mus, rt) : e.g();
    return e;
  }
  g(v = 1) {
    const n = this.c.createGain();
    n.gain.value = v;
    return n;
  }
  /** Filtr řízený po blocích (levnější). U dolní a horní propusti je `q` skutečná jakost, ne decibely. */
  flt(type: BiquadFilterType, f: number, q = 0.7, gain = 0) {
    const n = this.c.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = type === 'lowpass' || type === 'highpass' ? 20 * Math.log10(q) : q;
    n.gain.value = gain;
    for (const p of [n.frequency, n.detune, n.Q, n.gain]) p.automationRate = 'k-rate';
    return n;
  }
  /** Rozptyl: zpoždění, které zvuku nemění barvu, jen ho v čase přeháze. */
  private rozptyl(x: AudioNode, ms: number, k: number) {
    // Do smyčky se smí sahat jen v jednom místě. Prohlížeč ji rozetne o 128 vzorků dál podle toho, odkud do ní přijde,
    // a ze dvou odboček by se z rozptylu stal pokaždé jiný hřeben; takhle je to týž vzorec rozepsaný na součet.
    const v = this.g(),
      d = this.c.createDelay(0.05),
      out = this.g();
    d.delayTime.value = Math.round((ms / 1000) * this.c.sampleRate) / this.c.sampleRate;
    x.connect(v).connect(d).connect(this.g(k)).connect(v);
    v.connect(this.g(1 / k - k)).connect(out);
    x.connect(this.g(-1 / k)).connect(out);
    return out;
  }
  /** Deskový dozvuk: krátká konvoluce zvuk rozptýlí, čtyři křížené smyčky ho protáhnou. Stojí osminu dlouhé konvoluce. Počítá se jen jedna, levá a pravá strana z ní vzniknou přeházením. */
  private plate(out: AudioNode, rt = 3.3) {
    const c = this.c,
      i = mono(this.g()),
      pre = c.createDelay(0.1),
      cv = c.createConvolver(),
      rane = c.createChannelMerger(2),
      mg = c.createChannelMerger(2),
      x = this.g(-0.5);
    pre.delayTime.value = 0.016;
    cv.normalize = false;
    cv.buffer = this.bank.ir(c.sampleRate);
    i.connect(this.flt('highpass', 240, 0.7))
      .connect(pre)
      .connect(cv);
    const LR = [this.rozptyl(cv, 22.3, 0.58), this.rozptyl(cv, 22.3, -0.58)];
    LR.forEach((y, k) => y.connect(rane, 0, k));
    rane.connect(this.g(0.85)).connect(out);
    mg.connect(this.g(0.48)).connect(out);
    [0.1993, 0.2311, 0.2677, 0.3041].forEach((d, k) => {
      const l = c.createDelay(0.4),
        f = this.flt('lowpass', 3700, 0.6),
        g = this.g(10 ** ((-3 * d) / rt));
      l.delayTime.value = Math.round(d * c.sampleRate) / c.sampleRate;
      LR[k % 2].connect(l);
      this.smy.push({ d, g, f });
      l.connect(f).connect(g);
      g.connect(l);
      g.connect(x);
      x.connect(l);
      g.connect(mg, 0, k % 2);
      if (k % 3 === 0) this.sway.push([l.delayTime, k ? -0.0004 : 0.0004]);
    });
    return i;
  }
  /** Ozvěna místa pro efekty: čtyři krátké smyčky do kříže. Připojí se, jen když je co odrážet. */
  private ozvena() {
    const c = this.c,
      g = this.g(),
      x = this.g(-0.5),
      out = this.g(MISTA.venku[6]),
      d: DelayNode[] = [],
      f: BiquadFilterNode[] = [],
      z: GainNode[] = [],
      mg = c.createChannelMerger(2);
    g.channelCount = 1;
    g.channelCountMode = 'explicit';
    const h = this.flt('highpass', 170, 0.7);
    g.connect(h);
    [0.0313, 0.0379, 0.0457, 0.0541].forEach((_, k) => {
      const l = c.createDelay(0.2),
        q = this.flt('lowpass', 1500, 0.6),
        y = this.g(0.5);
      h.connect(l);
      l.connect(q).connect(y);
      y.connect(l);
      y.connect(x);
      x.connect(l);
      y.connect(mg, 0, k % 2);
      d.push(l);
      f.push(q);
      z.push(y);
    });
    mg.connect(out).connect(this.sfxV);
    this.ozv = { g, d, f, z, out, on: 0 };
    this.zde('venku', true);
  }
  /** Přejde do jiného místa: hudbě se plynule změní dozvuk, ozvěna efektů se na okamžik ztiší a přeladí. */
  zde(k: Prostor, hned = false) {
    const M = MISTA[k] || MISTA.venku,
      t = this.c.currentTime,
      { d, f, z, out } = this.ozv,
      S = (p: AudioParam, v: number, tau = 0.7) => (hned ? (p.value = v) : p.setTargetAtTime(v, t, tau));
    this.misto = k;
    for (const s of this.smy) {
      S(s.g.gain, 10 ** ((-3 * s.d) / M[0]));
      S(s.f.frequency, M[1]);
    }
    S(this.plateOut.gain, M[2]);
    if (!hned) out.gain.setTargetAtTime(0, t, 0.03);
    [0.0313, 0.0379, 0.0457, 0.0541].forEach((x, i) => {
      const y = Math.min(0.19, x * M[4]);
      if (hned) d[i].delayTime.value = y;
      else d[i].delayTime.setValueAtTime(y, t + 0.2);
      S(z[i].gain, 10 ** ((-3 * y) / M[3]), 0.05);
      S(f[i].frequency, M[5], 0.05);
    });
    if (hned) out.gain.value = M[6];
    else out.gain.setTargetAtTime(M[6], t + 0.24, 0.08);
  }
  /** Probudí ozvěnu na `s` vteřin (délka zvuku); jinak nestojí nic. */
  ozvi(s: number) {
    const o = this.ozv,
      t = this.c.currentTime + s + MISTA[this.misto][3] + 0.5;
    if (!o.on) this.fx.connect(o.g);
    o.on = Math.max(o.on, t);
  }
  /** Kolísání pásky a dozvuku. Jednou rozjeté už běží (zastaví ho až uspání celého zvuku), jinak by skok zpoždění luskl do dozvuku. */
  private roll() {
    if (this.tape) return;
    const s = (this.tape = this.c.createBufferSource());
    s.buffer = this.bank.wobble();
    s.loop = true;
    for (const [p, k] of [[this.wow.delayTime, 0.0011], ...this.sway] as [AudioParam, number][]) s.connect(this.g(k)).connect(p);
    s.start();
  }
  play(s: Scn, fadeIn: number, fadeOut: number, k = 0, skip = 0) {
    const t = this.c.currentTime + 0.05;
    for (const x of this.old) x.leave(t, 0.3);
    if (this.cur) {
      this.cur.leave(t, fadeOut);
      this.old.push(this.cur);
    }
    this.cur = s;
    if (s) {
      this.roll();
      s.enter(t, fadeIn, k, skip);
    }
  }
  /** Napětí nikdy neskočí: nahoru za necelé čtyři vteřiny, zpátky dvakrát pomaleji, ať je slyšet, jak se nástroje vracejí. */
  private napni(now: number) {
    const dt = clamp(now - this.napT, 0, 0.5),
      d = this.napCil - this.nap;
    this.napT = now;
    if (!d) return;
    this.nap = Math.abs(d) < 0.004 ? this.napCil : this.nap + clamp(d, -0.13 * dt, 0.27 * dt);
    this.cur?.napni(this.nap);
    for (const s of this.old) s.napni(this.nap);
  }
  /** Volat často: naplánuje vše do `ahead` sekund dopředu a uklidí dohrané scény. */
  tick(ahead: number) {
    const now = this.c.currentTime;
    this.napni(now);
    if (this.ozv.on && now > this.ozv.on) {
      this.ozv.on = 0;
      this.fx.disconnect(this.ozv.g);
    }
    for (const s of this.old)
      if (now > s.dead + 0.1) s.dispose();
      else s.tick(now, Math.min(now + ahead, s.dead));
    this.old = this.old.filter(s => !s.gone);
    this.cur?.tick(now, now + ahead);
  }
}

/** Událost plánu: krok v šestnáctinách a co se má stát; k, n, d jsou zápis pro kontrolu proti notám. */
export type Ev = { s: number; f: (t: number) => void; k?: string; n?: number[]; d?: number; to?: number };
export type Voice = {
  w?: string;
  w2?: string;
  cut: number;
  glide?: number;
  vib?: number;
  /** rychlost vibrata */ vf?: number;
  det?: number;
  a?: number;
  rel?: number;
  tr?: number;
  one?: boolean;
  /** dech: šum kolem tónu */ air?: number;
  /** o kolik centů zdola tón naběhne */ sc?: number;
  /** o kolik se s nádechem otevře filtr */ ote?: number;
};
/** Uzel, který si stereo na vstupu sečte: filtry a zpoždění pak stojí polovinu. */
export const mono = <T extends AudioNode>(n: T): T => {
  n.channelCount = 1;
  n.channelCountMode = 'explicit';
  return n;
};
export abstract class Scn {
  c: BaseAudioContext;
  dry: GainNode;
  wet: GainNode;
  exD: GainNode;
  exW: GainNode;
  bus: Record<string, GainNode> = {};
  live = new Set<Src>();
  dead = Infinity;
  gone = false;
  sd: number;
  swing = 0;
  log: { t: number; k: string; n: number[]; d: number }[] = null;
  private ev: Ev[] = [];
  private q = 0;
  private len = 0;
  private k = -1;
  private t = 0;
  private till = 0;
  private vibL: Record<number, OscillatorNode> = {};
  private tv = new Map<AudioNode, Record<string, AudioNode>>();
  /** Kraj, ve kterém scéna vznikla. */
  K: Kraj;
  /** Základ stupnice kolem d¹ (56–67) a v base (33–44). */
  z0: number;
  zb: number;
  /** Přeladění bubnů (jsou v d moll), aby seděly do tóniny kraje. */
  lad = 1;
  private fo: { t: number; v: number; d: number } = null;
  /** Napětí: v jakém pořadí vrstvy mizí. Skupiny dělí mezera, vrstvy ve skupině čárka; co tu není, to zůstane (vítr, srdce). */
  mizi = '';
  /** Buší v téhle hudbě srdce samo? Pak se k němu to hráčovo nepřidává. */
  srdce = false;
  private np: Record<string, GainNode> = {};
  /** První průchod po vstupu do scény; `pick` = délka předtaktí v krocích. */
  fresh = true;
  pick = 0;
  constructor(
    public e: Engine,
    public p: Par,
    bpm: number,
    private trim = 1
  ) {
    this.c = e.c;
    this.K = e.kr;
    this.naladit(this.K);
    this.sd = 15 / bpm;
    this.dry = e.g();
    this.wet = e.g();
    this.exD = e.g(trim);
    this.exW = e.g(trim);
    this.dry.connect(this.exD).connect(e.mus);
    this.wet.connect(this.exW).connect(e.verb);
  }
  /** Základní tóny a ladění bubnů podle kraje. */
  naladit(K: Kraj) {
    this.z0 = 56 + ((K.t + 4) % 12);
    this.zb = 33 + ((K.t + 3) % 12);
    const q = this.z0 - 62,
      q2 = q > 1 ? q - 7 : q + 5; // tělo bubnu na základ, nebo na kvintu, podle toho, co je blíž
    this.lad = 2 ** ((Math.abs(q) <= Math.abs(q2) ? q : q2) / 12);
  }
  /** Události jednoho průchodu (k = kolikátý). */
  abstract plan(k: number): { len: number; ev: Ev[] };
  /** Změna parametrů scény. */
  update() {}
  begin(_t: number) {}
  /** `k`, `skip`: kolikátým průchodem a od kterého kroku začít (návrat do scény nezačíná pořád od nuly). */
  enter(t: number, d: number, k = 0, skip = 0) {
    for (const g of [this.dry, this.wet]) {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + d);
    }
    this.k = k - 1;
    this.next(true);
    if (skip >= this.len) {
      this.next(true);
      skip = 0;
    }
    skip -= this.pick;
    this.t = t - skip * this.sd + 1e-5;
    while (this.q < this.ev.length && this.ev[this.q].s < skip) this.q++;
    this.begin(t);
    this.napni(this.e.nap, true);
    this.update();
  }
  /** Kde scéna právě je: průchod a krok. */
  get pos() {
    return { k: this.k, s: Math.max(0, (this.c.currentTime - this.t) / this.sd) };
  }
  /** Odchod. Když už doznívá a přijde další změna, jen zrychlí po stejné přímce, aby nic neluplo. */
  leave(t: number, d: number) {
    const o = this.fo,
      v = o ? Math.max(0, o.v * (1 - (t - o.t) / o.d)) : 1;
    if (o && o.t + o.d <= t + d) return;
    for (const { gain: g } of [this.exD, this.exW]) {
      if (o) g.linearRampToValueAtTime(v * this.trim, t);
      else g.setValueAtTime(this.trim, t);
      g.linearRampToValueAtTime(0, t + d);
    }
    this.fo = { t, v, d };
    this.dead = t + d;
  }
  /** `zb` = co zbývá dohrát z minulého průchodu */
  private next(first = false, zb: Ev[] = []) {
    this.fresh = first;
    const p = this.plan(++this.k);
    this.ev = [...zb, ...p.ev].sort((a, b) => a.s - b.s);
    this.len = p.len;
    this.q = 0;
  }
  /** Utne hudbu na nejbližší těžké době a vrátí, kdy to bude. Co zazní potom, musí jít rovnou do `exD` a `exW`. */
  utni() {
    const n = this.c.currentTime + 0.03,
      g = 4 * this.sd,
      t = this.t + Math.ceil((n - this.t) / g) * g;
    for (const { gain } of [this.dry, this.wet]) {
      gain.cancelScheduledValues(t);
      gain.setTargetAtTime(0, t, 0.012);
    }
    this.ev = [];
    this.q = 0;
    this.len = 1e9;
    return t;
  }
  /** Utne rozehraný průchod na nejbližším násobku `g` kroků, aby se nový plán chytil brzy a v taktu. */
  recut(g: number) {
    const s = Math.ceil(((this.till - this.t) / this.sd + 8.5) / g) * g;
    if (s < this.len) {
      this.ev = [...this.ev.slice(0, this.q), ...this.ev.slice(this.q).filter(e => e.s < s && !(e.to > s && e.s > s - 9))];
      this.len = s;
    }
  }
  tick(now: number, until: number) {
    this.till = until;
    for (;;) {
      // další průchod se plánuje o půl taktu dřív kvůli předtaktí; co z minulého přesahuje, dohraje s ním
      const L = this.len,
        T = this.t + L * this.sd;
      if (T - 8 * this.sd <= until) {
        this.t = T;
        this.next(
          false,
          this.ev.slice(this.q).map(e => ({ ...e, s: e.s - L, to: e.to && e.to - L }))
        );
        continue;
      }
      if (this.q >= this.ev.length) return;
      const e = this.ev[this.q],
        t = this.t + (e.s + (this.swing && e.s % 2 ? this.swing : 0)) * this.sd;
      if (t > until) return;
      this.q++;
      if (t < now + 0.004) {
        this.e.late++;
        if (t < now - 0.05) continue;
      }
      e.f(Math.max(t, now + 0.004));
      if (this.log && e.k) this.log.push({ t, k: e.k, n: e.n || [], d: (e.d || 0) * this.sd });
    }
  }
  dispose() {
    this.gone = true;
    for (const s of this.live) {
      s.onended = null;
      try {
        s.stop();
      } catch {}
      s.disconnect();
    }
    this.live.clear();
    for (const g of [this.dry, this.wet, this.exD, this.exW, ...Object.values(this.bus), ...Object.values(this.np)]) g.disconnect();
  }

  // ——— cesty ———
  /** Hlasitost vrstvy; při sólu v dílně jsou ostatní ticho. */
  vol(n: string, v: number) {
    const s = this.e.solo;
    return s && !s.includes(n) ? 0 : v;
  }
  layer(n: string, v: number, wet = 0, to: AudioNode = this.dry) {
    const g = this.e.g(this.vol(n, v)),
      q = (this.np[n] = this.e.g());
    g.connect(q).connect(to);
    if (wet) q.connect(this.e.g(wet)).connect(this.wet);
    return (this.bus[n] = g);
  }
  /** Kolik z vrstvy při napětí `v` zbývá: skupiny odcházejí jedna po druhé, každá se stačí ztratit, než začne další. */
  zbyva(n: string, v: number) {
    const S = this.mizi.split(' '),
      i = S.findIndex(q => q.split(',').includes(n)),
      w = 0.84 / S.length,
      x = clamp((v - 0.06 - w * i) / w);
    return i < 0 ? 1 : 1 - x * x * (3 - 2 * x);
  }
  napni(v: number, hned = false) {
    if (!this.mizi) return;
    const t = this.c.currentTime;
    for (const n in this.np) {
      const g = this.np[n].gain,
        z = this.zbyva(n, v);
      if (hned) g.value = z;
      else g.setTargetAtTime(z, t, 0.18);
    }
  }
  /** Míchací pult scény: vrstva → [hlasitost, podíl dozvuku]. */
  desk<K extends string>(o: Record<K, number[]>, to?: AudioNode) {
    for (const k in o) this.layer(k, o[k][0], o[k][1], to);
    return this.bus as Record<K, GainNode>;
  }
  /** Plynulá změna bez lupnutí. */
  to(p: AudioParam, v: number, tau = 0.6, t = this.c.currentTime) {
    p.setTargetAtTime(v, t, tau);
  }
  run<T extends Src>(s: T, t: number, end?: number, tail?: AudioNode, off?: number) {
    if (off !== undefined) (s as AudioBufferSourceNode).start(t, off);
    else s.start(t);
    if (end) s.stop(end);
    this.live.add(s);
    s.onended = () => {
      this.live.delete(s);
      s.disconnect();
      tail?.disconnect();
    };
    return s;
  }
  private pany = new Map<AudioNode, Record<string, AudioNode>>();
  /** Kde v prostoru nota stojí. Všechny, které hrají odtamtud, sdílejí jeden posuvník; pro každou zvlášť by to bylo to nejdražší na celé hudbě. */
  private kam(x: number, out: AudioNode, ch: number): AudioNode {
    if (!x) return out;
    const q = Math.round(clamp(x, -1, 1) * 6) / 6,
      k = ch + ' ' + q,
      m = this.pany.get(out) || {};
    if (!m[k]) {
      const p = this.c.createStereoPanner();
      p.pan.value = q;
      p.connect(out);
      m[k] = p;
      this.pany.set(out, m);
    }
    return m[k];
  }
  pan(x: number, out: AudioNode): AudioNode {
    if (!x) return out;
    const p = this.c.createStereoPanner();
    p.pan.value = clamp(x, -1, 1);
    p.connect(out);
    return p;
  }
  lp24(f: number, q = 0.8) {
    const a = this.e.flt('lowpass', f, 0.62),
      b = this.e.flt('lowpass', f, q);
    a.connect(b);
    return {
      in: a,
      out: b,
      det: [a.detune, b.detune],
      set: (v: number, tau: number, t: number) => {
        for (const x of [a, b]) x.frequency.setTargetAtTime(v, t, tau);
      },
      now: (v: number, t: number) => {
        for (const x of [a, b]) x.frequency.setValueAtTime(v, t);
      }
    };
  }
  /** Jeden pomalý oscilátor pro víc parametrů: [parametr, hloubka]… */
  lfo(f: number, ...to: [AudioParam, number][]) {
    const o = this.c.createOscillator();
    o.frequency.value = f;
    to.forEach(([p, d]) => o.connect(this.e.g(d)).connect(p));
    return this.run(o, this.c.currentTime);
  }
  /** Chorus jako v Junu: dvě kolébající se zpoždění proti sobě. */
  chorus(out: AudioNode, o: { d?: number; depth?: number; f?: number; wet?: number; dry?: number } = {}) {
    const i = this.e.g(),
      z = o.depth || 0.0016;
    if (o.dry !== 0) i.connect(this.e.g(o.dry ?? 0.75)).connect(out);
    const l = [-1, 1].map(s => {
      const l = mono(this.c.createDelay(0.06));
      l.delayTime.value = (o.d || 0.0085) + s * 0.0013;
      i.connect(l)
        .connect(this.e.g(o.wet ?? 0.5))
        .connect(this.pan(s * 0.85, out));
      return l.delayTime;
    });
    this.lfo(o.f || 0.45, [l[0], z], [l[1], -z]);
    return i;
  }
  /** Ozvěna, která skáče zleva doprava. Dovnitř jde mono, šířku udělá skákání. */
  echo(out: AudioNode, sec: number, fb: number, wet: number, top = 3200, low = 320) {
    const c = this.c,
      i = mono(this.e.g(wet)),
      a = c.createDelay(2),
      b = c.createDelay(2),
      f = this.e.flt('lowpass', top, 0.7);
    a.delayTime.value = b.delayTime.value = sec;
    i.connect(this.e.flt('highpass', low, 0.7)).connect(a);
    a.connect(this.pan(-0.7, out));
    a.connect(f).connect(this.e.g(fb)).connect(b);
    b.connect(this.pan(0.7, out));
    b.connect(this.e.g(fb)).connect(a);
    return i;
  }

  // ——— nástroje ———
  shot(out: AudioNode, b: AudioBuffer, t: number, v: number, r = 1, pan = 0, cut = 0, rel = 0.05) {
    const s = this.c.createBufferSource(),
      g = this.e.g(v);
    s.buffer = b;
    s.playbackRate.value = r;
    s.connect(g).connect(this.kam(pan, out, b.numberOfChannels));
    if (cut) g.gain.setTargetAtTime(0, t + cut, rel);
    this.run(s, t, cut ? Math.min(t + cut + rel * 6, t + b.duration / r) : undefined, g);
    return g;
  }
  drum(out: AudioNode, n: Drum, t: number, v: number, r = 1, pan = 0) {
    return this.shot(out, this.e.bank.drum(n), t, v, /^(ki|sn|tom|press|dum)/.test(n) ? r * this.lad : r, pan);
  }
  /** Drnknutí nástrojem z banky (ep, kyt, bal, dom…); `cut` = kdy ho ztlumit. */
  drnk(out: AudioNode, n: string, m: number, t: number, v: number, pan = 0, cut = 0, rel = 0.05) {
    const { b, r } = this.e.bank.at(n, m);
    return this.shot(out, b, t, v, r, pan, cut, rel);
  }
  /** Jazýček harmoniky: naběhne o chloupek pod tónem. */
  reed(out: AudioNode, m: number, t: number, d: number, v: number, pan = 0) {
    const { b, r } = this.e.bank.pad('reed', m),
      s = this.c.createBufferSource(),
      g = this.e.g(0);
    s.buffer = b;
    s.loop = true;
    s.playbackRate.setValueAtTime(r * cents(-22), t);
    s.playbackRate.setTargetAtTime(r, t, 0.018);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.016);
    g.gain.setTargetAtTime(v * 0.82, t + 0.05, 0.12);
    g.gain.setTargetAtTime(0, t + d, 0.022);
    s.connect(g).connect(this.kam(pan, out, b.numberOfChannels));
    this.run(s, t, t + d + 0.15, g, (m * 0.31 + t * 0.17) % b.duration);
  }
  loop(out: AudioNode, b: AudioBuffer, t: number, r = 1, off = 0) {
    const s = this.c.createBufferSource();
    s.buffer = b;
    s.loop = true;
    s.playbackRate.value = r;
    s.connect(out);
    return this.run(s, t, undefined, undefined, off % b.duration);
  }
  /** Krátký tón: oscilátor, filtr s obálkou, hlasitost. */
  note(
    out: AudioNode,
    w: string,
    m: number,
    t: number,
    d: number,
    v: number,
    o: { cut: number; env?: number; fd?: number; q?: number; a?: number; dec?: number; sus?: number; rel?: number }
  ) {
    const s = this.c.createOscillator(),
      f = this.e.flt('lowpass', o.cut, o.q || 0.8),
      g = this.e.g(0),
      a = o.a || 0.004,
      rel = o.rel || 0.02,
      e = Math.max(t + d, t + a + 0.01);
    s.setPeriodicWave(this.e.w[w]);
    s.frequency.value = mtof(m);
    if (o.env) {
      f.frequency.setValueAtTime(o.cut * o.env, t);
      f.frequency.setTargetAtTime(o.cut, t + 0.004, o.fd || 0.08);
    }
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.setTargetAtTime(v * (o.sus ?? 0.6), t + a, o.dec || 0.15);
    g.gain.setTargetAtTime(0, e, rel);
    s.connect(f).connect(g).connect(out);
    this.run(s, t, e + rel * 6, g);
  }
  /** Zpěvný hlas: jedna fráze = jeden dech. Klouže mezi tóny, vibrato přijde až na dlouhých. */
  sing(out: AudioNode, ph: Nt[], t0: number, v: number, o: Voice) {
    const c = this.c,
      sd = this.sd,
      T = (n: Nt) => t0 + n.s * sd,
      Z = ph[ph.length - 1],
      t = T(ph[0]),
      rel = o.rel || 0.11,
      end = T(Z) + (Z.d - (Z.end ? (Z.d > 7 ? 1.7 : 0.9) : 0)) * sd,
      g = this.e.g(0),
      f = this.e.flt('lowpass', o.cut, 0.95),
      vb = this.e.g(0),
      det = o.det ?? 4,
      vf = o.vf || 5.15,
      dol = (o.w || '/2').endsWith('/2') ? 12 : 0,
      ote = o.ote || 1.35;
    if (!this.vibL[vf]) {
      const l = (this.vibL[vf] = c.createOscillator());
      l.frequency.value = vf;
      this.run(l, c.currentTime);
    }
    this.vibL[vf].connect(vb);
    const os = (
      o.one
        ? [[o.w || 'lead/2', 0]]
        : [
            [o.w || 'lead/2', -det],
            [o.w2 || o.w || 'lead/2', det]
          ]
    ).map(([w, d], i) => {
      const x = c.createOscillator();
      x.setPeriodicWave(this.e.w[w]);
      x.detune.value = d as number;
      // chvění i klouzání stačí po třech milisekundách, neslyšně a za zlomek práce
      x.detune.automationRate = x.frequency.automationRate = 'k-rate';
      vb.connect(x.detune);
      x.connect(f);
      return this.run(x, t, end + rel * 5, i ? vb : g);
    });
    f.connect(g).connect(out);
    // dech: šum pásky zúžený kolem zpívaného tónu
    const bp = o.air && this.e.bank.m.has('hiss') && mono(this.e.flt('bandpass', 1000, 2.2));
    if (bp) {
      const n = this.loop(bp, this.e.bank.hiss(), t, 1, t % 3),
        k = this.e.g(o.air * 8.5);
      n.stop(end + rel * 5);
      bp.connect(k).connect(g);
    }
    let pf = 0;
    ph.forEach((n, i) => {
      const a = T(n),
        fr = mtof(n.m + (o.tr || 0) - dol),
        L = n.d * sd,
        gl = i ? (o.glide || 0.075) * (Math.abs(n.m - ph[i - 1].m) > 4 ? 1.5 : 1) : 0.06;
      for (const x of os) {
        x.frequency.setValueAtTime(i ? pf : fr * cents(-(o.sc ?? 65)), a);
        x.frequency.exponentialRampToValueAtTime(fr, a + gl);
      }
      pf = fr;
      if (bp) bp.frequency.setTargetAtTime(fr * (dol ? 4 : 2.1), a, 0.03);
      if (!i) {
        g.gain.setValueAtTime(0, a);
        g.gain.setTargetAtTime(v, a, (o.a || 0.05) / 2);
      } else {
        g.gain.setTargetAtTime(v * 0.74, a - 0.018, 0.012);
        g.gain.setTargetAtTime(v, a + 0.02, 0.035);
      }
      f.frequency.setTargetAtTime(o.cut * (L > 0.5 ? ote : 1 + (ote - 1) * 0.57), a, 0.03);
      f.frequency.setTargetAtTime(o.cut * 0.86, a + 0.16, 0.35);
      vb.gain.setTargetAtTime(0, a, 0.025);
      if (L > 0.42) {
        vb.gain.setTargetAtTime(o.vib ?? 15, a + 0.3, 0.24);
        if (L > 1) g.gain.setTargetAtTime(v * 0.84, a + 0.55, 0.6);
      }
    });
    g.gain.setTargetAtTime(0, end, rel);
    f.frequency.setTargetAtTime(o.cut * 0.45, end, rel);
  }
  /** Tělo nástroje (houslí, duduku…): pevné rezonance před výstupem, jedny na celou scénu. */
  telo(n: string, out: AudioNode) {
    const T = this.tv.get(out) || {};
    if (T[n]) return T[n];
    let z = out;
    for (const [f, q, g] of BARVY[n]?.telo || []) {
      const x = this.e.flt('peaking', f, q, g);
      x.connect(z);
      z = x;
    }
    this.tv.set(out, { ...T, [n]: z });
    return z;
  }
  /** Oktáva, ve které je nástroj doma. */
  poloha(l: Line, n: string, tr = 0) {
    const m = l.n.reduce((s, x) => s + x.m * x.d, 0) / l.n.reduce((s, x) => s + x.d, 0),
      c = BARVY[n]?.doma ?? 74;
    return tr + Math.round((c - m - tr) / 12) * 12;
  }
  /** Linka zahraná nástrojem kraje: zpěvný hlas, harmonika, nebo drnkání (dlouhé tóny se rozechvějí). `kdy` = hrát, jen když vrstva zní. */
  hraj(
    ev: Ev[],
    l: Line,
    at: number,
    n: string,
    out: AudioNode,
    v: number,
    /** `abs` = pevný posun v půltónech místo hledání polohy, `cut` = násobek filtru, `sbor` = jeden z mnoha: bez zdvojení a bez dechu, stejně by zapadly */
    o: { tr?: number; abs?: number; k?: string; kdy?: () => boolean; pan?: number; late?: number; cut?: number; sbor?: boolean } = {}
  ) {
    const B = BARVY[n],
      tr = o.abs ?? this.poloha(l, n, o.tr),
      on = o.kdy || (() => true),
      k = o.k || 'lead';
    if (B && n !== 'jazycek') {
      const { telo: _, doma: _d, v: bv, ...V } = B;
      if (o.cut) V.cut *= o.cut;
      if (o.sbor) {
        if (!V.one) v *= 1.4;
        Object.assign(V, { one: true, air: 0 });
      }
      const l2 = tr ? { ...l, n: l.n.map(x => ({ ...x, m: x.m + tr })) } : l;
      this.phrases(ev, l2, at, (p, t) => on() && this.sing(this.telo(n, out), p, t + (o.late || 0), v * (bv || 1), V), k);
      return;
    }
    for (const x of l.n) {
      const m = x.m + tr,
        d = x.d * this.sd;
      ev.push({
        s: at + x.s,
        k,
        n: [m],
        d: x.d,
        f: t => {
          if (!on()) return;
          if (B) return void this.reed(out, m, t + (o.late || 0), d * (x.end ? 0.8 : 0.95), v * 1.7, o.pan || 0);
          this.drnk(out, n, m, t, v * (x.s % 8 ? 1.5 : 1.8), o.pan);
          if (/^(d|bal)/.test(n)) for (let i = 2; i < x.d - 1; i += 2) this.drnk(out, n, m, t + i * this.sd, v * (i % 4 ? 0.75 : 0.95), o.pan); // dombra, dutar a balalajka dlouhý tón opakují
        }
      });
    }
  }
  /** Rozseká linku na fráze (nádechy) a přidá je do plánu. */
  phrases(ev: Ev[], l: Line, at: number, f: (p: Nt[], t: number) => void, k = 'lead') {
    let p: Nt[] = [];
    for (const n of l.n) {
      p.push(n);
      if (n.end || n === l.n[l.n.length - 1]) {
        const q = p,
          s0 = q[0].s;
        ev.push({ s: at + s0, f: t => f(q, t - s0 * this.sd), to: at + n.s + n.d });
        q.forEach(x => ev.push({ s: at + x.s, f: () => {}, k, n: [x.m], d: x.d }));
        p = [];
      }
    }
  }
}

/** Druhý hlas pod melodií: tón akordu aspoň o tercii níž, který je nejblíž předchozímu. */
export function podhlas(l: Line, ch: Ch[][], bar: number): Line {
  let p = 0;
  const n: Nt[] = [];
  for (const x of l.n) {
    const s = Math.max(0, x.s),
      b = ch[Math.min(ch.length - 1, Math.floor(s / bar))],
      c = b[Math.min(b.length - 1, Math.floor(((s % bar) * b.length) / bar))],
      T = [];
    for (let m = x.m - 3; m > x.m - 11; m--) if ([c.b, ...c.p].some(q => (q - m) % 12 === 0)) T.push(m);
    // septima vedle základu dole drhne: radši vezme jiný tón
    const cena = (a: number) =>
        Math.abs(a - (p || x.m - 4)) + (x.m - a) * 0.3 + ([c.b, ...c.p].some(q => Math.abs(((((q - a) % 12) + 12) % 12) - 6) === 5) ? 7 : 0),
      m = T.sort((a, q) => cena(a) - cena(q))[0] ?? x.m - 12;
    p = m;
    n.push({ ...x, m });
  }
  return { n, len: l.len };
}

/** Držené akordy: společné tóny se nepřeruší, mění se jen hlasy, které se hýbou. */
export class Pad {
  v = new Map<number, { s: AudioBufferSourceNode; g: GainNode }>();
  constructor(
    public s: Scn,
    public out: AudioNode,
    public tone: Tone,
    public tr = 0
  ) {}
  /** Tóny, které už jsou po ruce; ostatní se teprve pečou. */
  can(m: number[]) {
    return m.filter(x => this.s.e.bank.near('pad ' + this.tone, x + this.tr, 5));
  }
  chord(m: number[], t: number, v: number, att = 0.5, rel = 0.7, o: { swell?: boolean; spin?: number } = {}) {
    for (const [k, x] of this.v)
      if (!m.includes(k)) {
        x.g.gain.setTargetAtTime(0, t, rel / 3);
        x.s.stop(t + rel * 1.7);
        this.v.delete(k);
      }
    m.forEach((k, i) => {
      if (this.v.has(k)) return;
      const { b, r } = this.s.e.bank.pad(this.tone, k + this.tr),
        s = this.s.c.createBufferSource(),
        g = this.s.e.g(0),
        a = v * (i ? 1 : 0.85);
      s.buffer = b;
      s.loop = true;
      if (o.spin) {
        s.playbackRate.setValueAtTime(r * cents(-o.spin), t);
        s.playbackRate.setTargetAtTime(r, t, 0.32);
      } else s.playbackRate.value = r;
      g.gain.setValueAtTime(0, t);
      if (o.swell) g.gain.linearRampToValueAtTime(a, t + att);
      else g.gain.setTargetAtTime(a, t, att / 2.5);
      s.connect(g).connect(this.out);
      this.s.run(s, t, undefined, g, (k * 0.37 + i * 0.61 + t * 0.13) % b.duration);
      this.v.set(k, { s, g });
    });
  }
  off(t: number, rel = 1) {
    this.chord([], t, 0, 1, rel);
  }
}

// Co kolem hráče samo zní (oheň, trafo, hodiny, soused s rádiem…) a jeho vlastní srdce. Prolíná se to samo; a když houstne napětí, umlká jedno po druhém.
import { clamp, hash } from '../core/rng';
import type { ZvukVeci } from './audio';
import type { Engine } from './engine';
import { mluv } from './hlasy';
import { MAJAKY, type Vec } from './majaky';
import { FX } from './sfx';

export type Zdroj = { id: string; k: ZvukVeci | `div_${string}`; v: number; pan: number; tlum?: number };
/** Čím věci zní; co znamenají písmena, je u `Vec`. Smyčka se jmenuje jako věc, když nemá napsáno jinak. */
const VECI: Record<ZvukVeci, Vec> = {
  ohen: { s: 1.15, u: 0.8, z: 0.35 },
  generator: { s: 0.9, u: 0.82 },
  trafo: { s: 1, u: 0.74 },
  neon: { s: 0.8, u: 0.68 },
  hodiny: { s: 1.5 },
  lednice: { s: 0.85, u: 0.6 },
  kapka: { s: 0.6, u: 0.48, co: ['kapky'], kus: [0.9, 4.2], kv: 0.75 },
  voda: { s: 0.95, u: 0.88, z: 0.3 },
  radio: { s: 0.9, u: 0.26 },
  vcely: { s: 0.75, u: 0.3 },
  lano: { s: 0.9, co: ['lano'], kus: [2.2, 9], kv: 0.7 },
  pruvan: { s: 0.8 },
  kotel: { s: 1, u: 0.86, z: 0.3 },
  telefon: { s: 0.5, co: ['telefon'], kus: [4.4, 4.4] },
  reproduktor: { s: 0.9, u: 0.2 }
};
/** Co se v seznamu nenajde, to mlčí. */
const vec = (k: Zdroj['k']): Vec | undefined => {
  if (!k.startsWith('div_')) {
    const V = VECI[k as ZvukVeci];
    return V && (V.co || V.smy ? V : { ...V, smy: k });
  }
  return MAJAKY[k.slice(4)];
};
/** Kolik z věci zbývá při napětí `n`. */
const umlka = ({ u, z = 0 }: Vec, n: number) => {
  if (u === undefined) return 1;
  const x = clamp((n - u + 0.09) / 0.12);
  return 1 - (1 - z) * x * x * (3 - 2 * x);
};
type Slot = Zdroj & {
  V: Vec;
  g: GainNode;
  f: BiquadFilterNode;
  p: StereoPannerNode;
  zdr: AudioBufferSourceNode;
  konec: number;
  dal: number;
  cil: number;
  /** ozvalo se to naposled, když hráč stál hned u toho? */ byl?: boolean;
};

export class Okolo {
  private m = new Map<string, Slot>();
  private nap = -1;
  constructor(private e: Engine) {}
  get zni() {
    return this.m.size > 0;
  }
  /** Seznam toho, co je slyšet; co v něm přestane být, dozní. Volat klidně pořád dokola. */
  set(L: Zdroj[]) {
    const t = this.e.c.currentTime,
      je = new Set<string>();
    for (const z of L.slice(0, 7)) {
      const V = vec(z.k);
      if (!V || z.v < 0.01) continue;
      je.add(z.id);
      let x = this.m.get(z.id);
      if (x && x.k !== z.k) {
        this.zrus(x);
        x = null;
      }
      if (!x) x = this.zaloz(z, V, t);
      x.konec = 0;
      x.v = z.v;
      if (Math.abs(x.pan - z.pan) > 0.02) x.p.pan.setTargetAtTime(clamp((x.pan = z.pan), -1, 1), t, 0.25);
      const tl = z.tlum || 0;
      if (Math.abs((x.tlum || 0) - tl) > 0.02) x.f.frequency.setTargetAtTime(this.rez((x.tlum = tl)), t, 0.25);
      this.hlas(x, t);
    }
    for (const x of this.m.values())
      if (!je.has(x.id) && !x.konec) {
        x.v = 0;
        x.konec = t + 2.6;
        this.hlas(x, t);
      }
  }
  /** Kde to za zdí zařízne výšky. */
  private rez = (tl: number) => 13000 * (290 / 13000) ** clamp(tl);
  private hlas(x: Slot, t: number) {
    const v = 1.35 * x.v * x.V.s * (1 - 0.45 * (x.tlum || 0)) * umlka(x.V, this.e.nap);
    if (Math.abs(v - x.cil) < 0.004 && v) return;
    x.cil = v;
    x.g.gain.setTargetAtTime(v, t, 0.4);
  }
  private zaloz(z: Zdroj, V: Vec, t: number): Slot {
    const { e } = this,
      g = e.g(0),
      f = e.flt('lowpass', this.rez(z.tlum || 0), 0.7),
      p = e.c.createStereoPanner(),
      x: Slot = { ...z, V, g, f, p, zdr: null, konec: 0, dal: t + 0.2 + (hash(z.id) % 100) / 60, cil: 0 };
    p.pan.value = clamp(z.pan, -1, 1);
    this.m.set(z.id, x);
    f.connect(g).connect(p).connect(e.okol);
    // co se ozývá jen občas, se upeče dopředu, ať napoprvé nezůstane ticho
    if (V.co) e.bank.warm(V.co.flatMap(n => Array.from({ length: FX[n].n }, (_, i) => `fx ${n} ${i}`)));
    const smy = 'okl ' + V.smy;
    if (V.smy)
      e.bank.when(smy, () => {
        if (this.m.get(z.id) !== x) return;
        const s = (x.zdr = e.c.createBufferSource());
        s.buffer = e.bank.get(smy);
        s.loop = true;
        // dvě stejné věci vedle sebe nesmějí znít jako jedna
        s.playbackRate.value = (V.r || 1) * (0.97 + (hash(z.id + 'r') % 60) / 1000);
        s.connect(f);
        s.start(e.c.currentTime, ((hash(z.id) % 997) / 997) * s.buffer.duration);
      });
    return x;
  }
  private zrus(x: Slot) {
    x.zdr?.stop();
    x.zdr?.disconnect();
    x.p.disconnect();
    x.f.disconnect();
    if (this.m.get(x.id) === x) this.m.delete(x.id);
  }
  private kus(x: Slot, n: string, t: number, v: number, r: number) {
    const { e } = this,
      k = `fx ${n} ${(Math.random() * FX[n].n) | 0}`;
    if (!e.bank.ok(k)) return;
    const s = e.c.createBufferSource(),
      g = e.g(v);
    s.buffer = e.bank.get(k);
    s.playbackRate.value = r;
    s.connect(g).connect(x.f);
    s.onended = () => g.disconnect();
    s.start(t);
  }
  tick() {
    const { e } = this,
      t = e.c.currentTime,
      R = Math.random,
      zm = Math.abs(e.nap - this.nap) > 0.004;
    if (zm) this.nap = e.nap;
    for (const x of this.m.values()) {
      if (x.konec && t > x.konec) {
        this.zrus(x);
        continue;
      }
      if (zm) this.hlas(x, t);
      const { V } = x;
      // tlampač občas zkusí něco vyhlásit
      if (x.k === 'reproduktor' && t > x.dal && !x.konec && x.cil > 0.02 && e.bank.ok('hiss')) x.dal = t + this.hlaseni(x, t) + 12 + R() * 30;
      if (!V.co || t < x.dal || x.konec) continue;
      x.dal = t + V.kus[0] + R() * (V.kus[1] - V.kus[0]);
      if (V.plachy) {
        const u = x.v > 0.72;
        if (u && x.byl) continue;
        x.byl = u;
      }
      const pevne = V.kus[0] === V.kus[1];
      this.kus(
        x,
        V.co[(R() * V.co.length) | 0],
        t + 0.01,
        (V.kv ?? 1) * (pevne ? 1 : 0.7 + R() * 0.6),
        (V.kr || 1) * (V.ladi ? 2 ** ((e.cur?.K || e.kr).fx / 12) : pevne ? 1 : 0.92 + R() * 0.16)
      );
    }
  }
  /** Hlášení beze slov přes plechový trychtýř; vrátí, jak dlouho trvá. */
  private hlaseni(x: Slot, t: number) {
    const { e } = this,
      a = e.flt('highpass', 430, 0.9),
      b = e.flt('peaking', 1450, 1.3, 9),
      c = e.flt('lowpass', 2900, 0.8),
      d = e.c.createDelay(0.5),
      o = e.g(0.5);
    d.delayTime.value = 0.27;
    a.connect(b).connect(c).connect(o).connect(x.f);
    c.connect(d).connect(e.g(0.35)).connect(o);
    let s = 0;
    for (let i = 0; i < 2 + (hash(x.id) % 2); i++)
      s += 0.35 + mluv(e, a, t + 0.05 + s, 'tlampac' + x.id, { zena: hash(x.id) % 3 > 0, vek: 40, n: 5 + ((Math.random() * 4) | 0), tempo: 0.8 });
    setTimeout(() => o.disconnect(), (s + 2) * 1000);
    return s;
  }
}

/** Vlastní srdce: buší, dokud platí `srdce()`, nebo když napětí sebralo skoro všechno ostatní. */
export class Srdce {
  private v = 0;
  private cil = 0;
  private do_ = 0;
  private dal = 0;
  private t = 0;
  constructor(private e: Engine) {}
  get zni() {
    return this.v > 0.03 || this.do_ > this.e.c.currentTime;
  }
  set(v: number, s: number) {
    this.cil = clamp(v);
    this.do_ = v > 0 ? this.e.c.currentTime + s : 0;
    this.e.bank.warm(['drum heart']);
  }
  tick() {
    const { e } = this,
      t = e.c.currentTime,
      dt = clamp(t - this.t, 0, 0.5),
      // hudba boje a nájezdu má svoje srdce v rytmu
      ma = !!e.cur?.srdce,
      chce = ma ? 0 : Math.max(t < this.do_ ? this.cil : 0, clamp((e.nap - 0.6) / 0.4) * 0.8);
    this.t = t;
    this.v += clamp(chce - this.v, -0.16 * dt, 0.9 * dt);
    if (this.v < 0.03 || t < this.dal - 0.14 || !e.bank.ok('drum heart')) return;
    const P = 60 / (56 + 66 * this.v),
      a = Math.max(t + 0.02, this.dal > t - 0.4 ? this.dal : 0);
    this.uder(a, this.v, 1);
    this.uder(a + 0.22 + 0.12 * P, this.v * 0.62, 1.12);
    this.dal = a + P * (0.97 + Math.random() * 0.06);
  }
  private uder(t: number, v: number, r: number) {
    const s = this.e.c.createBufferSource(),
      g = this.e.g(0.08 + v * 0.26);
    s.buffer = this.e.bank.drum('heart');
    s.playbackRate.value = r;
    s.connect(g).connect(this.e.hlasy);
    s.onended = () => g.disconnect();
    s.start(t);
  }
}

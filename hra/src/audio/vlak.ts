// Jak zní vlastní vlak: valení kol, výfuky páry podle rychlosti, naftový motor, turbína, spřáhla a vrzání vozů. Uvnitř tlumeně, zvenku naplno.
import { clamp } from '../core/rng';
import type { Engine } from './engine';
import { FX } from './sfx';

export interface VlakZ {
  /** lokomotiva */ t: string;
  /** rychlost: 0 stojí, 1 obvyklá, s lepším strojem i víc */ v: number;
  /** stupeň stroje a odpružení, 0–3 */ stroj: number;
  odpr: number;
  /** hráč se dívá zvenku */ venku?: boolean;
  /** z jaké dálky, 0–1 */ k?: number;
}
interface Smy {
  g: GainNode;
  zdr: AudioBufferSourceNode | null;
  v: number;
  r: number;
}
const PARA = new Set(['parni', 'obrneny']);
/** Kolik metrů ujede mezi dvěma výfuky; ve skutečnosti míň, ale tohle se dá poslouchat hodiny. */
const VYFUK = 3.1,
  /** obvyklá rychlost v metrech za vteřinu */ MS = 15;
export class Vlak {
  private o: VlakZ | null = null;
  private L = new Map<string, Smy>();
  /** stroj a kola mají každý svoje stěny */ private stroj: BiquadFilterNode;
  private kola: BiquadFilterNode;
  private vse: GainNode;
  private dalV = 0;
  private dalR = 0;
  private n = 0;
  private min = 0;
  private plyn = 0;
  private t = 0;
  private konec = 0;
  constructor(private e: Engine) {
    this.stroj = e.flt('lowpass', 900, 0.6);
    this.kola = e.flt('lowpass', 2600, 0.6);
    this.vse = e.g(0);
    this.stroj.connect(this.vse);
    this.kola.connect(this.vse);
    this.vse.connect(e.okol);
  }
  get zni() {
    return this.L.size > 0;
  }
  /** Volat klidně každý snímek; `null` = vlak tu není. */
  set(o: VlakZ | null) {
    if (o && !this.o) {
      const co = ['v_sprahla', 'v_vrz', ...(PARA.has(o.t) ? ['v_buch'] : [])];
      this.e.bank.warm(co.flatMap(n => Array.from({ length: FX[n].n }, (_, i) => `fx ${n} ${i}`)));
      this.min = o.v;
    }
    this.o = o;
  }
  private smy(n: string, v: number, r: number, kam: AudioNode, tc = 0.35) {
    const { e } = this,
      t = e.c.currentTime;
    let x = this.L.get(n);
    if (!x) {
      if (v < 0.005) return;
      const y: Smy = (x = { g: e.g(0), zdr: null, v: 0, r });
      y.g.connect(kam);
      this.L.set(n, y);
      e.bank.when('okl ' + n, () => {
        if (this.L.get(n) !== y) return;
        const s = (y.zdr = e.c.createBufferSource());
        s.buffer = e.bank.get('okl ' + n);
        s.loop = true;
        s.playbackRate.value = y.r;
        s.connect(y.g);
        s.start(e.c.currentTime, Math.random() * s.buffer.duration);
      });
    }
    if (Math.abs(v - x.v) > 0.004) x.g.gain.setTargetAtTime((x.v = v), t, tc);
    if (Math.abs(r - x.r) > 0.004) {
      x.r = r;
      x.zdr?.playbackRate.setTargetAtTime(r, t, tc);
    }
  }
  private kus(n: string, i: number, t: number, v: number, r: number, kam: AudioNode) {
    const { e } = this,
      k = `fx ${n} ${i % FX[n].n}`;
    if (!e.bank.ok(k)) return;
    const s = e.c.createBufferSource(),
      g = e.g(v);
    s.buffer = e.bank.get(k);
    s.playbackRate.value = r;
    s.connect(g).connect(kam);
    s.onended = () => g.disconnect();
    s.start(t);
  }
  private ticho() {
    for (const [n, x] of this.L) {
      x.zdr?.stop();
      x.g.disconnect();
      this.L.delete(n);
    }
  }
  tick() {
    const { e, o } = this,
      t = e.c.currentTime,
      dt = clamp(t - this.t, 0, 0.5);
    this.t = t;
    if (!o) {
      if (!this.L.size) return;
      if (!this.konec) {
        this.konec = t + 2.4;
        this.vse.gain.setTargetAtTime(0, t, 0.5);
      } else if (t > this.konec) {
        this.ticho();
        this.konec = 0;
      }
      return;
    }
    this.konec = 0;
    const para = PARA.has(o.t),
      ven = o.venku ? 1 : 0,
      v = clamp(o.v, 0, 1.6),
      zr = (v - this.min) / Math.max(0.02, dt || 0.1);
    // plyn: při rozjezdu naplno, ustálená jízda si vezme polovinu, brzdění nic
    const chce = v < 0.02 ? 0 : clamp(0.42 + zr * 5, 0.06, 1);
    this.plyn += clamp(chce - this.plyn, -0.9 * dt, 1.4 * dt);
    this.vse.gain.setTargetAtTime((ven ? 1 : 0.62) * (o.k ?? 1), t, 0.35);
    this.stroj.frequency.setTargetAtTime(ven ? 9000 : 950 + 350 * this.plyn, t, 0.3);
    this.kola.frequency.setTargetAtTime(ven ? 7000 : 2700 - 420 * o.odpr, t, 0.3);
    const tis = [1, 0.84, 0.66, 0.46][o.odpr];
    this.smy('v_valeni', 1.15 * tis * Math.min(1.2, v) ** 0.8, 0.55 + 0.5 * v, this.kola);
    if (para) {
      this.smy('v_kotel', ven ? 0.7 : 0.45 - 0.2 * Math.min(1, v), o.t === 'obrneny' ? 0.86 : 1, this.stroj);
      // výfuky se plánují kousek dopředu, ať drží rytmus
      if (v > 0.015) {
        const krok = Math.max(0.17, VYFUK / (MS * Math.max(0.045, v))) * (o.t === 'obrneny' ? 1.22 : 1);
        if (this.dalV < t) this.dalV = t + 0.05;
        while (this.dalV < t + 0.32) {
          this.kus(
            'v_buch',
            this.n++,
            this.dalV,
            (0.34 + 0.62 * this.plyn) * (ven ? 1 : 0.85),
            (o.t === 'obrneny' ? 0.84 : 1) * (0.96 + Math.random() * 0.05),
            this.stroj
          );
          this.dalV += krok * (0.985 + Math.random() * 0.03);
        }
      }
    } else {
      const m = o.t === 'motorova' ? 1.55 : 1;
      this.smy(
        'v_diesel',
        (o.t === 'motorova' ? 0.72 : 1) * (0.5 + 0.55 * this.plyn),
        m * (0.62 + 0.3 * Math.min(1, v) + 0.34 * this.plyn),
        this.stroj,
        0.5
      );
    }
    // přeplňování píská jen při zabrání, turbína pořád
    const tu = [0, 0, 0.42 * this.plyn ** 1.5, 0.3 + 0.55 * this.plyn][o.stroj];
    this.smy('v_turbo', v < 0.02 && o.stroj < 3 ? 0 : tu * (ven ? 1 : 0.8), 0.5 + 0.3 * Math.min(1.4, v) + 0.4 * this.plyn, this.stroj, 0.7);
    // rozjezd natáhne spřáhla, zastavení je srazí k sobě
    if ((this.min < 0.012 && v >= 0.012) || (this.min > 0.012 && v <= 0.012))
      this.kus('v_sprahla', (Math.random() * 3) | 0, t + 0.04, ven ? 0.9 : 0.6, 0.95 + Math.random() * 0.1, this.kola);
    if (v > 0.25 && t > this.dalR) {
      if (this.dalR)
        this.kus(
          'v_vrz',
          (Math.random() * 4) | 0,
          t + 0.02,
          (0.35 + Math.random() * 0.4) * tis * (ven ? 0.6 : 1),
          0.85 + Math.random() * 0.3,
          this.vse
        );
      this.dalR = t + (3 + Math.random() * 9) * (1 + o.odpr * 0.8);
    }
    this.min = v;
  }
}

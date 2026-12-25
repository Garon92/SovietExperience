// POZOR, PROZRAZUJE: šum éteru mezi hlasy. Na stupnici sedí nosné vlny: jak k nim jehla dojíždí, hvizd klesá k nule a za nimi zase stoupá, přesně jako u opravdového přijímače. Mezi nimi morseovka, rušičky, duchové stanic a jednou za čas něco, co tam být nemá.
import { clamp, rng } from '../core/rng';
import type { Bank } from './bank';
import type { Engine } from './engine';
import { mluv } from './hlasy';
import { MOSKVA, type Vlny } from './vlny';

type Nosna = { x: number; druh: 'hvizd' | 'morse' | 'duch' | 'rusic'; f: number; sila: number };
/** Stupnice je pořád stejná: kdo si zapamatuje, kde pípá morseovka, najde ji tam i zítra. */
const NOSNE: Nosna[] = (() => {
  const r = rng('stupnice'),
    o: Nosna[] = [];
  for (let x = 1.5; x < 99; x += r.f(2.2, 5.4))
    o.push({ x, druh: r.pick(['hvizd', 'hvizd', 'morse', 'duch', 'hvizd', 'duch', 'rusic']), f: r.f(520, 880), sila: r.f(0.5, 1) });
  return o;
})();
/** Šum nesmí být hlasitější než hlasy v něm. */
const HL = 0.42;
const MORSE = ['...-', '--.', '.-..', '-...-', '..-.', '-.-', '.--.', '...', '-..-'];
/** Co je kolem místa `x` na stupnici: nejbližší nosná a jak je silná (0–1). */
const nosna = (x: number) => {
  let n = NOSNE[0];
  for (const q of NOSNE) if (Math.abs(q.x - x) < Math.abs(n.x - x)) n = q;
  return { ...n, blizko: Math.exp(-(((n.x - x) / 0.85) ** 2)) * n.sila };
};

export class Eter {
  private on = false;
  private x = 50;
  private v = 1;
  private mx = 0;
  private uz: {
    konc: GainNode;
    sm: GainNode;
    bp: BiquadFilterNode;
    lp: BiquadFilterNode;
    hl: GainNode;
    os: OscillatorNode;
    og: GainNode;
    o2: OscillatorNode;
    g2: GainNode;
    mo: OscillatorNode;
    mg: GainNode;
    ru: GainNode;
    rf: OscillatorNode;
    du: GainNode;
    dz: AudioBufferSourceNode;
    /** Moskva: hluboko pod šumem, ať stojí jehla kde chce */ mk: GainNode;
    mz: AudioBufferSourceNode;
    zdr: AudioScheduledSourceNode[];
  } = null;
  private pryc = 0;
  private morse = { t: 0, n: -1, i: 0, z: '' };
  private dal = { duch: 0, nepatri: 0, sum: 0 };
  private r = Math.random;
  constructor(
    private e: Engine,
    private vlny: Vlny
  ) {}
  get zni() {
    return !!this.uz;
  }
  set(on: boolean, o: { x?: number; v?: number } = {}) {
    const t = this.e.c.currentTime;
    if (!on) {
      if (this.on && this.uz) {
        this.uz.konc.gain.setTargetAtTime(0, t, 0.07);
        this.pryc = t + 0.5;
      }
      this.on = false;
      return;
    }
    if (!this.on) {
      this.on = true;
      this.pryc = 0;
      this.postav(this.e.bank);
      this.dal.nepatri = t + 100 + this.r() * 260;
    }
    if (o.v !== undefined) this.v = clamp(o.v);
    if (o.x !== undefined) {
      this.mx += Math.abs(o.x - this.x);
      this.x = clamp(o.x, 0, 100);
    }
    this.lad();
  }
  private postav(b: Bank) {
    if (this.uz || !b.ok('hiss') || !b.ok('wind') || !b.ok('okl radio')) return;
    const { e } = this,
      c = e.c,
      t = c.currentTime,
      konc = e.g(0),
      lp = e.flt('lowpass', 3500, 0.8),
      hl = e.g(), // společné pásmo přijímače
      sh = c.createWaveShaper(),
      sm = e.g(0),
      bp = e.flt('bandpass', 1500, 0.45),
      osc = (typ: string, f: number) => {
        const o = c.createOscillator();
        o.setPeriodicWave(e.w[typ]);
        o.frequency.value = f;
        o.start(t);
        zdr.push(o);
        return o;
      },
      zdr: AudioScheduledSourceNode[] = [],
      smy = (k: string, r: number, out: AudioNode) => {
        const s = c.createBufferSource();
        s.buffer = b.get(k);
        s.loop = true;
        s.playbackRate.value = r;
        s.connect(out);
        s.start(t, this.r() * s.buffer.duration);
        zdr.push(s);
        return s;
      };
    sh.curve = new Float32Array(1025).map((_, i) => Math.tanh((i / 512 - 1) * 2) / 2);
    hl.connect(e.flt('highpass', 230, 0.8))
      .connect(e.flt('peaking', 1300, 0.9, 4))
      .connect(sh)
      .connect(lp)
      .connect(konc)
      .connect(e.hlasy);
    smy('hiss', 0.83, bp);
    bp.connect(sm).connect(hl);
    smy('wind', 1.6, e.g(0.34)).connect(sm);
    const og = e.g(0),
      g2 = e.g(0),
      mg = e.g(0),
      ru = e.g(0),
      du = e.g(0),
      os = osc('soft', 900),
      o2 = osc('soft', 1800),
      mo = osc('soft', 700),
      rf = osc('drive', 62),
      dz = smy('okl radio', 0.98, du);
    os.connect(og).connect(hl);
    o2.connect(g2).connect(hl);
    mo.connect(mg).connect(hl);
    // rušička: rychlé kvílení nahoru a dolů
    const rl = osc('soft', 5.6),
      rn = osc('drive', 640);
    rl.connect(e.g(190)).connect(rn.frequency);
    rn.connect(e.g(0.5)).connect(ru);
    rf.connect(e.g(0.3)).connect(ru);
    ru.connect(hl);
    du.connect(hl);
    const mk = e.g(0);
    mk.connect(hl);
    // únik: celé pásmo se pomalu nadýmá a vadne
    const u = c.createOscillator();
    u.frequency.value = 0.09;
    u.connect(e.g(0.16)).connect(hl.gain);
    u.start(t);
    zdr.push(u);
    this.uz = { konc, sm, bp, lp, hl, os, og, o2, g2, mo, mg, ru, rf, du, dz, mk, mz: null, zdr };
  }
  /** Přestaví všechno podle místa jehly; volá se s každým pohybem knoflíku. */
  private lad() {
    const z = this.uz;
    if (!z || !this.on) return;
    const { e, x } = this,
      t = e.c.currentTime,
      T = (p: AudioParam, v: number, tau = 0.03) => p.setTargetAtTime(v, t, tau),
      klid = clamp(this.vlny.sila * 1.15), // zachycený hlas šum utiší
      n = nosna(x),
      d = Math.abs(n.x - x),
      s = (n.blizko * (1 - klid * 0.9)) ** 1.1;
    T(z.konc.gain, this.v * HL, 0.06);
    // šum má na každém místě stupnice trochu jinou barvu: otáčení je slyšet, i když nikde nic není
    T(z.bp.frequency, 1500 * 2 ** (0.55 * Math.sin(x * 1.31) + 0.35 * Math.sin(x * 3.7 + 1)), 0.05);
    T(z.sm.gain, (0.62 + 0.14 * Math.sin(x * 2.3)) * (1 - 0.45 * n.blizko) * (1 - 0.86 * klid), 0.05);
    // hvizd: rozdíl mezi laděním a nosnou, u ní samé spadne pod práh sluchu
    const f = d * 1500 + 6;
    T(z.os.frequency, f, 0.02);
    T(z.o2.frequency, Math.abs(d - 0.31) * 1900 + 40, 0.03);
    T(z.og.gain, 0.09 * s * clamp((f - 70) / 160) * (n.druh === 'hvizd' ? 1 : 0.55));
    T(z.g2.gain, 0.02 * s);
    T(z.mo.frequency, n.f + (x - n.x) * 340, 0.03);
    T(z.ru.gain, n.druh === 'rusic' ? 0.3 * s : 0);
    T(z.du.gain, n.druh === 'duch' ? 0.55 * s : 0, 0.05);
    T(z.mk.gain, 0.11 * (0.75 + 0.25 * Math.sin(x * 0.9)) * (1 - klid), 0.4);
    T(z.dz.playbackRate, 0.98 + (x - n.x) * 0.05, 0.05);
  }
  tick() {
    const { e, uz: z } = this,
      t = e.c.currentTime,
      R = this.r;
    if (this.on && !z) {
      this.postav(e.bank);
      this.lad();
      return;
    }
    if (!z) return;
    if (!this.on) {
      if (t > this.pryc) this.uklid();
      return;
    }
    this.lad();
    const mos = !z.mz && this.vlny.nahravka(MOSKVA);
    if (mos) {
      z.mz = e.c.createBufferSource();
      z.mz.buffer = mos;
      z.mz.loop = true;
      z.mz.connect(z.mk);
      // vysílá se pořád, i když nikdo neposlouchá: naskočí se doprostřed
      z.mz.start(t, (performance.now() / 1000) % mos.duration);
      z.zdr.push(z.mz);
    }
    // praskání: samo od sebe, a hlavně když se točí
    if (t > this.dal.sum) {
      const pohyb = clamp(this.mx / 3);
      this.mx = 0;
      this.dal.sum = t + 0.09;
      if (R() < 0.06 + pohyb * 0.75) {
        const q = 0.4 + R() * (0.8 + pohyb);
        for (let i = 0, a = t + 0.01; i < 1 + pohyb * 3; i++, a += 0.012 + R() * 0.03) {
          z.hl.gain.setTargetAtTime(1 + q * 1.4, a, 0.001);
          z.hl.gain.setTargetAtTime(1, a + 0.005, 0.006);
        }
      }
    }
    const n = nosna(this.x);
    if (n.druh === 'morse' && n.blizko > 0.08) this.pipej(n, t);
    else if (this.morse.n >= 0) {
      this.morse.n = -1;
      z.mg.gain.cancelScheduledValues(t);
      z.mg.gain.setTargetAtTime(0, t, 0.01);
    }
    // duch stanice občas i promluví
    if (n.druh === 'duch' && n.blizko > 0.2 && t > this.dal.duch) {
      const s = mluv(e, z.hl, t + 0.1, 'duch' + n.x.toFixed(1), { n: 6 + ((R() * 6) | 0), nalada: 0, vek: 45, tempo: 1.1, vol: 0.5 * n.blizko });
      this.dal.duch = t + s + 1.5 + R() * 5;
    }
    if (t > this.dal.nepatri) {
      this.dal.nepatri = t + 190 + R() * 320;
      this.nepatri(t + 0.4);
    }
  }
  private pipej(n: ReturnType<typeof nosna>, t: number) {
    const m = this.morse,
      z = this.uz,
      T = 0.075,
      v = 0.16 * n.blizko * (1 - 0.9 * clamp(this.vlny.sila));
    if (m.n !== n.x) {
      m.n = n.x;
      m.t = t + 0.1;
      m.z = '';
      m.i = Math.floor(n.x * 7);
    }
    while (m.t < t + 0.35) {
      if (!m.z) {
        m.z = MORSE[m.i++ % MORSE.length] + (m.i % 4 ? ' ' : '   ');
      }
      const k = m.z[0],
        d = k === '-' ? 3 * T : k === '.' ? T : 0;
      m.z = m.z.slice(1);
      if (d) {
        z.mg.gain.setTargetAtTime(v, m.t, 0.004);
        z.mg.gain.setTargetAtTime(0, m.t + d, 0.004);
        m.t += d + T;
      } else m.t += 2 * T;
    }
  }
  /** Co v éteru nemá co dělat. Není to zkreslené: je to v místnosti. */
  private nepatri(t: number) {
    const { e, uz: z } = this,
      b = e.bank,
      R = this.r,
      co = (R() * 4) | 0,
      strana = R() < 0.5 ? -0.7 : 0.7;
    // šum ztichne, jako když někdo zakryje reproduktor dlaní
    z.konc.gain.setTargetAtTime(this.v * HL * 0.3, t, 0.25);
    z.konc.gain.setTargetAtTime(this.v * HL, t + 2.6, 0.7);
    const p = e.c.createStereoPanner(),
      kus = (k: string, a: number, v: number, r = 1) =>
        b.when(k, () => {
          const s = e.c.createBufferSource(),
            g = e.g(v);
          s.buffer = b.get(k);
          s.playbackRate.value = r;
          s.connect(g).connect(p);
          s.onended = () => g.disconnect();
          s.start(Math.max(e.c.currentTime + 0.02, a));
        });
    p.pan.value = strana;
    p.connect(e.hlasy);
    if (co === 0) kus('fx breath 1', t + 0.5, 0.8, 0.86);
    else if (co === 1) for (const q of [0, 0.42, 0.84]) kus('fx dal_rana 1', t + 0.6 + q, 0.7, 1.7);
    else if (co === 2) for (const q of [0, 0.66, 1.3]) kus('fx krok_drevo ' + (((q * 10) | 0) % 3), t + 0.4 + q, 0.5, 0.92);
    else mluv(e, p, t + 0.6, 'nikdo', { n: 3, vol: 0.32, dech: 1, tempo: 0.7, nalada: -0.2, otazka: 0, co: 5 });
    setTimeout(() => p.disconnect(), 9000);
  }
  private uklid() {
    const z = this.uz;
    this.uz = null;
    for (const s of z.zdr) {
      s.stop();
      s.disconnect();
    }
    z.konc.disconnect();
    z.hl.disconnect();
    this.morse.n = -1;
  }
}

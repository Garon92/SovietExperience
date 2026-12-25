// Počasí a denní doba: tichá vrstva pod hudbou (jde s hlasitostí zvuků). Smyčky mají různé délky a pořád se hýbou, ptáci, cvrčci a vrány přicházejí po jednom.
import { clamp } from '../core/rng';
import type { Engine, Prostor } from './engine';

export type Pocas = { dest?: number; bourka?: number; vitr?: number; more?: number; obdobi?: 0 | 1 | 2 | 3; hodina?: number };
/** Kolik je z místa slyšet: [svět venku, kde se zařízne, déšť na okno]. */
const ZDE: Record<Prostor, [number, number, number]> = {
  venku: [1, 16000, 0],
  byt: [0.3, 520, 1],
  chodba: [0.2, 420, 0.4],
  hala: [0.42, 900, 0.7],
  sklep: [0.09, 240, 0],
  kostel: [0.24, 600, 0.45],
  metro: [0.03, 200, 0]
};
type Smyc = { g: GainNode; s: AudioBufferSourceNode[]; v: number };
const kolem = (h: number, a: number, w: number) => {
  const d = Math.abs(((h - a + 36) % 24) - 12);
  return clamp(1 - d / w);
};

export class Pocasi {
  o: Required<Pocas> = { dest: 0, bourka: 0, vitr: 0, more: 0, obdobi: 0, hodina: 12 };
  /** 0–1: jak moc smí být slyšet v téhle scéně */
  sila = 1;
  private ven: GainNode;
  private tl: BiquadFilterNode;
  private sm: Record<string, Smyc> = {};
  private f: Record<string, BiquadFilterNode> = {};
  private dal: Record<string, number> = {};
  /** Ptáci a cvrčci: když houstne napětí, zmlknou hned po psech. */
  private tvor: GainNode;
  /** Smějí psi štěkat? A co mají na jazyku: štěkot se rozvrhuje po kouskách, aby se dal utnout. */
  private psi = true;
  private stek: { t: number; i: number; v: number; pan: number; r: number }[] = [];
  private nap = 0;
  constructor(private e: Engine) {
    this.ven = e.g(0);
    this.tl = e.flt('lowpass', 16000, 0.7);
    this.tvor = e.g();
    this.tvor.connect(this.tl);
    this.tl.connect(this.ven).connect(e.okol);
  }
  /** Psi v dálce: `false` je umlčí uprostřed štěkotu, `true` je po chvíli zase pustí. */
  pes(on: boolean) {
    if (on === this.psi) return;
    this.psi = on;
    if (!on) this.stek = [];
    this.dal.pes = this.e.c.currentTime + 4 + Math.random() * 9;
  }
  /** Volá se často; když se nic podstatného nezměnilo, nestojí nic. */
  set(o: Pocas) {
    let zm = false;
    for (const k in o) {
      const v = o[k];
      if (v === undefined || v === null || Number.isNaN(v)) continue;
      if (Math.abs(v - this.o[k]) > (k === 'hodina' ? 0.24 : k === 'obdobi' ? 0 : 0.02)) {
        this.o[k] = v;
        zm = true;
      }
    }
    if (zm) this.srovnej();
  }
  /** Je z oblohy něco slyšet? */
  get zni() {
    return this.sila > 0 && Object.keys(this.sm).length > 0;
  }
  /** Přepočte hlasitosti (změna počasí, místa nebo scény). */
  srovnej(tau = 1.6) {
    const { dest, bourka, vitr, more } = this.o,
      t = this.e.c.currentTime,
      [sv, rez, okno] = ZDE[this.e.misto];
    this.ven.gain.setTargetAtTime(this.sila, t, 0.6);
    this.tl.frequency.setTargetAtTime(rez, t, 0.4);
    const venku = sv === 1;
    this.smyc('dest', dest ** 1.2 * (venku ? 0.2 : sv * 0.3), tau, [1, 0.81]);
    this.smyc('okno', dest * okno * 0.2, tau, [1, 0.87]);
    this.smyc('vitr', vitr * (venku ? 0.2 : sv * 0.8), tau, [0.8, 1.13]);
    this.smyc('hvizd', Math.max(0, vitr - 0.45) * (venku ? 0.16 : sv * 0.7), tau, [0.93]);
    this.smyc('more', more * (venku ? 0.34 : sv * 0.5), tau, [1, 0.77]);
    this.smyc('mrak', bourka * (venku ? 0.56 : sv * 1.3), tau, [0.31]);
  }
  /** Jedna vrstva: rozběhne se, až když má být slyšet, a po doznění se zastaví. */
  private smyc(n: string, v: number, tau: number, rychl: number[]) {
    const { e } = this,
      c = e.c,
      key = n === 'dest' || n === 'okno' || n === 'more' ? n : 'wind',
      t = c.currentTime;
    let x = this.sm[n];
    if (v < 0.002) {
      if (x?.v) {
        x.v = 0;
        x.g.gain.setTargetAtTime(0, t, tau * 0.6);
        for (const s of x.s) s.stop(t + tau * 6);
        delete this.sm[n];
        const g = x.g;
        if (x.s[0]) x.s[0].onended = () => g.disconnect();
        else g.disconnect();
      }
      return;
    }
    if (!x) {
      const g = e.g(0),
        f = (this.f[n] = n === 'vitr' ? e.flt('bandpass', 420, 0.5) : n === 'hvizd' ? e.flt('bandpass', 900, 9) : n === 'mrak' ? e.flt('lowpass', 105, 0.9) : e.flt('lowpass', n === 'more' ? 900 : 9000, 0.6)); // prettier-ignore
      x = this.sm[n] = { g, s: [], v: 0 };
      f.connect(g).connect(n === 'okno' ? this.ven : this.tl);
      const spust = () => {
        if (this.sm[n] !== x) return;
        rychl.forEach((r, i) => {
          const s = c.createBufferSource();
          s.buffer = e.bank.get(key);
          s.loop = true;
          s.playbackRate.value = r;
          s.connect(f);
          s.start(c.currentTime, Math.random() * s.buffer.duration * (i ? 1 : 0.5));
          x.s.push(s);
        });
        x.g.gain.setTargetAtTime(x.v, c.currentTime, tau);
      };
      x.v = v;
      e.bank.when(key, spust);
      return;
    }
    if (Math.abs(v - x.v) > 0.001) {
      x.v = v;
      x.g.gain.setTargetAtTime(v, t, tau);
    }
  }
  private zvuk(b: AudioBuffer, t: number, v: number, pan: number, r = 1, top = 0) {
    const c = this.e.c,
      s = c.createBufferSource(),
      g = this.e.g(v),
      p = c.createStereoPanner();
    s.buffer = b;
    s.playbackRate.value = r;
    p.pan.value = pan;
    if (top) s.connect(this.e.flt('lowpass', top, 0.6)).connect(g);
    else s.connect(g);
    g.connect(p).connect(this.tvor);
    if (this.e.misto === 'venku') p.connect(this.dalka());
    s.onended = () => p.disconnect();
    s.start(t);
  }
  /** Venkovní ozvěna pro ptáky a vrány: z dálky, od domů. */
  private dal2: GainNode = null;
  private dalka() {
    if (this.dal2) return this.dal2;
    const { e } = this,
      i = (this.dal2 = e.g(0.35)),
      d = e.c.createDelay(0.5);
    d.delayTime.value = 0.23;
    i.connect(d)
      .connect(e.flt('lowpass', 1900, 0.6))
      .connect(this.tvor);
    return i;
  }
  /** Je na `n` řada? Další přijde za `a`–`b` vteřin. */
  private rada(n: string, a: number, b: number, now: number) {
    const x = this.dal[n];
    if (x === undefined || x < now - 5) {
      this.dal[n] = now + Math.random() * b;
      return 0;
    }
    if (x > now + 0.6) return 0;
    this.dal[n] = x + a + Math.random() * (b - a);
    return Math.max(x, now + 0.02);
  }
  /** Poryvy, vlny a tvorové; volá se několikrát za vteřinu. */
  tick() {
    const { e, o, f, sm } = this,
      now = e.c.currentTime,
      R = Math.random,
      B = e.bank;
    let t = 0;
    if (Math.abs(e.nap - this.nap) > 0.004) {
      const x = clamp(((this.nap = e.nap) - 0.2) / 0.14);
      this.tvor.gain.setTargetAtTime(1 - x * x * (3 - 2 * x), now, 0.25);
    }
    if (sm.vitr && (t = this.rada('poryv', 1.2, 4, now))) {
      const p = R() ** 1.6;
      f.vitr.frequency.setTargetAtTime(230 + p * 620, t, 0.9);
      sm.vitr.g.gain.setTargetAtTime(sm.vitr.v * (0.45 + p * 1.1), t, 0.8);
      if (sm.hvizd) {
        f.hvizd.frequency.setTargetAtTime(560 + R() * 900, t, 1);
        sm.hvizd.g.gain.setTargetAtTime(sm.hvizd.v * (R() < 0.45 ? 1.2 : 0.2), t, 0.9);
      }
    }
    if (sm.dest && (t = this.rada('zaves', 3, 9, now))) sm.dest.g.gain.setTargetAtTime(sm.dest.v * (0.7 + R() * 0.5), t, 1.8);
    if (sm.okno && (t = this.rada('okno', 3, 8, now))) sm.okno.g.gain.setTargetAtTime(sm.okno.v * (0.65 + R() * 0.6), t, 1.4);
    if (sm.mrak && (t = this.rada('mrak', 4, 11, now))) {
      f.mrak.frequency.setTargetAtTime(70 + R() * 75, t, 2.5);
      sm.mrak.g.gain.setTargetAtTime(sm.mrak.v * (0.5 + R() * 0.7), t, 2.2);
    }
    if (sm.more && (t = this.rada('vlna', 6.5, 11, now))) {
      // vlna: naběhne, zláme se a sykne zpátky
      const v = sm.more.v * (0.75 + R() * 0.4),
        a = 1.6 + R();
      f.more.frequency.setTargetAtTime(1500 + R() * 900, t, a * 0.5);
      f.more.frequency.setTargetAtTime(420, t + a * 1.4, 1.5);
      sm.more.g.gain.setTargetAtTime(v, t, a * 0.45);
      sm.more.g.gain.setTargetAtTime(v * 0.3, t + a * 1.3, 1.5);
    }
    const [sv] = ZDE[e.misto],
      h = o.hodina,
      sucho = clamp(1 - o.dest * 3 - o.bourka) * clamp(1.4 - o.vitr * 1.6) * (sv === 1 ? 1 : sv * 0.8);
    if (sucho < 0.05 || this.sila < 0.05) {
      this.stek = [];
      return;
    }
    // psi si odpovídají přes celé město: v noci pořád, ve dne jednou za čas. Jako první poznají, že něco jde
    if (!this.psi || e.nap > 0.07) this.stek = [];
    else {
      const tma = kolem(h, 1, 8);
      if (!this.stek.length && (t = this.rada('pes', 16 - 6 * tma, 90 - 58 * tma, now))) {
        let q = t + 0.3;
        const kdo = R() < 0.5 ? [0, 1, 2] : [2, 0, 1],
          kolik = R() < 0.35 + tma * 0.3 ? 3 : 2;
        for (let k = 0; k < kolik; k++) {
          const p = kdo[k],
            m = 1 + ((R() * 3.4) | 0);
          for (let j = 0; j < m; j++, q += 0.62 + R() * 0.5)
            this.stek.push({
              t: q,
              i: p + (R() < 0.6 ? 0 : 3),
              v: [0.34, 0.2, 0.13][p] * (0.8 + R() * 0.4),
              pan: [-0.65, 0.5, 0.1][p],
              r: 0.96 + R() * 0.06
            });
          q += 0.5 + R() * 1.6;
        }
        this.dal.pes = q + 7 + R() * (60 - 40 * tma);
      }
      while (this.stek.length && this.stek[0].t < now + 0.25) {
        const x = this.stek.shift(),
          k = 'fx dal_pes ' + x.i;
        if (B.ok(k)) this.zvuk(B.get(k), Math.max(now + 0.01, x.t), x.v * sucho, x.pan, x.r);
      }
    }
    // cvrčci za letních nocí: tři, každý má svůj rytmus a občas se odmlčí
    const noc = o.obdobi === 2 ? kolem(h, 0.5, 5.2) : o.obdobi === 3 ? kolem(h, 23, 3) * 0.4 : 0;
    if (noc > 0.02 && B.ok('cvrk 0') && B.ok('cvrk 1') && B.ok('cvrk 2'))
      for (let i = 0; i < 3; i++) {
        const k = 'cvrk' + i;
        if (!(t = this.rada(k, 4, 13, now))) continue;
        const n = 5 + ((R() * 14) | 0),
          per = [0.62, 0.79, 0.53][i],
          v = noc ** 0.6 * [0.2, 0.13, 0.16][i] * sucho;
        for (let j = 0; j < n; j++)
          this.zvuk(B.get('cvrk ' + i), t + j * per * (1 + (R() - 0.5) * 0.03), v * Math.min(1, (j + 1) / 3, (n - j) / 3), [-0.7, 0.55, 0.1][i], 1);
        this.dal[k] += n * per;
      }
    // ptáci: jaro ráno hodně, večer trochu; v létě za svítání
    const ran = (o.obdobi === 1 ? 1 : o.obdobi === 2 ? 0.5 : 0) * (kolem(h, 6, 3.4) + kolem(h, 19.5, 1.8) * 0.4 + (h > 8 && h < 18 ? 0.16 : 0));
    if (ran > 0.03 && (t = this.rada('ptak', 0.7 + 1.6 / ran, 3 + 5 / ran, now))) {
      const v = (R() * 8) | 0;
      if (B.ok('ptak ' + v)) {
        const pn = R() * 1.6 - 0.8,
          g = (0.08 + R() * 0.17) * sucho,
          n = R() < 0.4 ? 2 : 1;
        for (let i = 0; i < n; i++) this.zvuk(B.get('ptak ' + v), t + i * (1.1 + R()), g, pn, 0.97 + R() * 0.06, 3500 + g * 18000);
      }
    }
    // kohout: jen kolem svítání, zdálky
    if (o.obdobi && kolem(h, o.obdobi === 3 ? 6.6 : 5, 1.1) > 0 && (t = this.rada('kohout', 26, 75, now))) {
      const k = 'fx kohout ' + ((R() * 2) | 0);
      if (B.ok(k)) this.zvuk(B.get(k), t, 0.14 * sucho, R() < 0.5 ? -0.6 : 0.6, 0.94 + R() * 0.1, 2600);
    }
    // vrány: podzim ve dne, v zimě zřídka
    const kra = (o.obdobi === 3 ? 1 : o.obdobi === 0 ? 0.3 : 0) * (h > 6.5 && h < 18 ? 1 : 0);
    if (kra && (t = this.rada('vrana', 8 / kra, 30 / kra, now))) {
      const k = 'fx vrana ' + ((R() * 3) | 0);
      if (B.ok(k)) {
        const pn = R() * 1.6 - 0.8,
          g = (0.09 + R() * 0.18) * sucho;
        this.zvuk(B.get(k), t, g, pn, 0.92 + R() * 0.16, 1800 + g * 8000);
        if (R() < 0.4) this.zvuk(B.get(k), t + 1 + R() * 1.5, g * 0.6, pn * 0.6, 0.85 + R() * 0.1, 1700);
      }
    }
  }
}

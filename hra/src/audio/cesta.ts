// Cesta mezi městy, prohra a slavnosti (rozsvícení města, osvobození kraje, splněná pětiletka).
import type { Drum } from './bank';
import { type Engine, type Ev, Pad, type Par, podhlas, Scn } from './engine';
import { nota, rada } from './kraje';
import { cink, dor, duck, figura, type Hit, Kapela, kvinta, Plan, po, takt } from './scenes';

const AEO = [0, 2, 3, 5, 7, 8, 10];

/** Jízda: hraje se to co doma, jen rychleji, a pod tím běží motor, kola a krajina za oknem. Pěšky, se psy nebo na kole motor neběží. */
export class Cesta extends Kapela {
  private mot: BiquadFilterNode;
  constructor(e: Engine, p: Par) {
    super(e, p, 5);
    const L = this.desk({ motor: [0.42, 0.03], kola: [0.5, 0.1], kraj: [0.9, 0.35] });
    this.mot = e.flt('lowpass', 300, 1.1);
    this.mot.connect(e.flt('peaking', 95, 1.2, 5)).connect(L.motor);
    this.lfo(0.071, [this.mot.detune, 500]);
  }
  begin(t: number) {
    super.begin(t);
    if (this.p.motor !== false && this.e.bank.ok('dyn'))
      this.loop(this.mot, this.e.bank.dyn(), t, 2 ** ((this.zb - 38 - (this.zb > 39 ? 12 : 0)) / 12), 0.7);
  }
  update() {
    const w = this.p;
    this.p = { ...w, windows: 12, factory: 0 };
    super.update();
    this.p = w;
  }
  plan(k: number) {
    const { len, ev } = super.plan(k * 3 + 1),
      { K } = this,
      { bar } = K,
      P = new Plan('cesta' + k + K.id),
      r = P.r,
      osm = K.doby.length === 2 ? [0, 3, 6, 9] : Array.from({ length: bar / 2 }, (_, i) => i * 2);
    for (let b = 0; b < len / bar; b++) {
      const s = b * bar;
      // písty: osminy na základním tónu, silněji na těžkou
      if (this.p.motor !== false)
        for (const q of osm)
          P.add(
            s + q,
            t =>
              this.note(this.bus.motor, 'drive', this.zb, t, this.sd * 1.2, K.doby.includes(q) ? 0.34 : 0.2, {
                cut: 230,
                env: 2.2,
                fd: 0.05,
                sus: 0.35,
                dec: 0.07,
                rel: 0.03
              }),
            'motor',
            [this.zb],
            1
          );
      const kola: Hit = (t, v) => this.drum(this.bus.kola, 'shaker', t, 0.3 * v, 0.8, 0.35);
      P.pat(s, takt(r.pick(['ooxoooxoooxoooxo', 'oxoooxoooxoooxoo', 'ooxoooxooxoxooxo']), K), kola, 'hat');
      if (K.doby.length === 4) P.pat(s, '....x.......x...', (t, v) => this.drum(this.bus.kola, 'kickS', t, 0.4 * v), 'kick');
      // spára, výmol, patník: něco vždycky drcne
      if (this.p.motor !== false && r.ch(0.4)) {
        const q = r.int(0, bar - 4),
          v = r.f(0.3, 0.7),
          pn = r.f(-0.5, 0.5);
        for (const o of [0, 2]) P.add(s + q + o, t => this.drum(this.bus.kola, 'kolej', t, v * (o ? 0.6 : 1), 0.8, pn));
      }
    }
    return { len, ev: [...ev, ...P.ev] };
  }
}

/** Prohra: motiv hry obrácený dolů, jednou, potichu. Pak už jen dlouhé tóny a občas zvonek. */
export class Prohra extends Scn {
  pad: Pad;
  sbor: Pad;
  lead: GainNode;
  constructor(e: Engine, p: Par) {
    super(e, p, 58, 0.62);
    const L = this.desk({ pad: [0.62, 0.6], sbor: [0.5, 0.9], lead: [0.36, 0.9], ep: [0.62, 0.7], bass: [0.4, 0], hiss: [0.045, 0] }),
      f = this.lp24(760, 0.8);
    f.out.connect(L.pad);
    this.pad = new Pad(this, f.in, 'cold');
    this.sbor = new Pad(this, L.sbor, this.K.sbor === 'vox' || this.K.sbor === 'hum' ? this.K.sbor : 'choir');
    this.lead = e.g();
    this.lead.connect(L.lead);
    this.lead.connect(this.echo(L.lead, 0.62, 0.4, 0.3, 1600));
  }
  begin(t: number) {
    if (this.e.bank.ok('hiss')) this.loop(this.bus.hiss, this.e.bank.hiss(), t, 0.95, 0.6);
  }
  plan(k: number) {
    const P = new Plan('prohra' + k),
      r = P.r,
      z = this.z0,
      t0 = k ? rada(r.pick(['19 67 47 19', '19 47 67 54', '19 37 67 19']), z, AEO, 4) : rada('19 67 47 3 6 4/5 19 19', z, AEO, 4),
      l = k ? null : nota('9.10 8.6 | 5.14, _.2 | 6.8 5.4 4.4 | 3.14, _.2 | 8.6 6.2 5.8 | 4.6 3.2 2.8, | 1.28,', z, AEO, 16),
      kus = k ? 32 : 16;
    t0.forEach((b, i) =>
      b.forEach((c, j) => {
        const s = i * kus + (j * kus) / b.length;
        P.add(
          s,
          t => {
            this.pad.chord(c.p, t, 0.22, k || i ? 1.6 : 0.8, 2.6);
            this.sbor.chord(c.p.slice(-2), t, k ? 0.05 : 0.09, 2.4, 3);
            this.note(this.bus.bass, 'soft', c.b < 34 ? c.b + 12 : c.b, t, this.sd * (kus / b.length) * 0.85, 0.2, {
              cut: 260,
              a: 0.14,
              sus: 0.7,
              dec: 2,
              rel: 0.5
            });
          },
          'pad',
          c.p,
          kus / b.length
        );
        // klavír: pár tónů akordu, jak kdo rozloží ruku
        const q = k ? [r.int(2, 10) * 2] : [0, 3, 6];
        q.forEach((o, n) => {
          const m = c.a[k ? r.int(1, 4) : n + 1] + (k && r.ch(0.4) ? 12 : 0);
          if (s + o < s + kus / b.length)
            P.add(
              s + o,
              t => cink(this, this.bus.ep, k && r.ch(0.5) ? 'bell' : 'ep', m, t, k ? 0.12 : 0.17 - n * 0.02, r.f(-0.3, 0.3)),
              'arp',
              [m],
              4
            );
        });
      })
    );
    const kdo = this.K.id === 'sever' ? 'celo' : this.K.hlas[0];
    // pískavé hlasy v dlouhých tónech trčí, jazýček se ztrácí
    const sila = /^(teremin|hvizd|flet)$/.test(kdo) ? 0.08 : /^(ney|synt|duduk)$/.test(kdo) ? 0.115 : kdo === 'jazycek' ? 0.21 : 0.15;
    if (l) this.hraj(P.ev, l, 0, kdo, this.lead, sila, { cut: 0.8, abs: Math.max(0, this.poloha(l, kdo)) }); // nikdy ne pod akordem
    return { len: t0.length * kus, ev: P.ev };
  }
}

export type Oslava = 'mesto' | 'kraj' | 'petiletka';
/** Slavnost: jednou zazní a skončí (`konec` = kolik vteřin trvá), potom převezme hudba místa. */
export class Slavnost extends Scn {
  konec: number;
  pad: Pad;
  str: Pad;
  sbor: Pad;
  ai: GainNode;
  zv: GainNode;
  lead: GainNode;
  bd: GainNode;
  f;
  constructor(
    e: Engine,
    p: Par,
    private co: Oslava
  ) {
    super(e, p, co === 'petiletka' ? 108 : 115.4, { mesto: 0.68, kraj: 0.6, petiletka: 0.7 }[co] * dor(e, 7));
    this.konec = { mesto: 9, kraj: 12.2, petiletka: 18.6 }[co];
    const L = this.desk({
      pad: [0.6, 0.5],
      str: [0.9, 0.6],
      sbor: [0.85, 0.8],
      bass: [0.62, 0],
      arp: [0.95, 0.5],
      zvon: [0.6, 0.9],
      lead: [0.42, 0.5],
      drums: [0.62, 0.16],
      fx: [0.7, 0.4]
    });
    this.f = this.lp24(500, 0.8);
    this.f.out.connect(L.pad);
    this.pad = new Pad(this, this.f.in, 'warm');
    this.str = new Pad(this, L.str, 'str');
    this.sbor = new Pad(this, L.sbor, this.K.sbor === 'vox' ? 'vox' : 'choir');
    this.ai = e.g();
    this.ai.connect(L.arp);
    this.ai.connect(this.echo(L.arp, this.sd * 3, 0.4, 0.7, 3200));
    this.zv = e.g();
    this.zv.connect(L.zvon);
    this.zv.connect(this.echo(L.zvon, this.sd * 3, 0.45, 0.8, 3400));
    this.lead = e.g();
    this.lead.connect(L.lead);
    this.lead.connect(this.echo(L.lead, this.sd * 3, 0.3, 0.25, 2400, 400));
    this.bd = e.g();
    this.bd.connect(L.bass);
  }
  private od = 0;
  enter(t: number, d: number, k = 0, skip = 0) {
    this.od = t;
    super.enter(t, d, k, skip);
  }
  /** Dozněla? */
  get dohrano() {
    return this.c.currentTime > this.od + this.konec;
  }
  private bub(n: Drum, g: number, pan = 0, rt = 1): Hit {
    return (t, v) => this.drum(this.bus.drums, n, t, g * v, rt, pan);
  }
  private bas(P: Plan, s: number, m: number, d: number, v = 0.27) {
    P.add(
      s,
      t => this.note(this.bd, 'bass', m, t, d * this.sd * 0.85, v, { cut: 360, env: 2.4, fd: 0.08, sus: 0.65, dec: 0.3, rel: 0.05 }),
      'bass',
      [m],
      d
    );
  }
  plan(k: number): { len: number; ev: Ev[] } {
    const P = new Plan('slavnost' + this.co);
    if (k) return { len: 4096, ev: [] };
    if (this.co === 'mesto') this.mesto(P);
    else if (this.co === 'kraj') this.kraj(P);
    else this.pochod(P);
    return { len: 4096, ev: P.ev };
  }
  /** Lampa za lampou: každých 130 ms přibude tón, každou dobu nástroj. V posledním taktu svítí všechno a zazní motiv. */
  private mesto(P: Plan) {
    const { K } = this,
      r = P.r,
      ch = [K.ul[2][0][0], K.ul[2][0][3], K.ul[2][0][5], K.ul[2][0][0]],
      z = this.z0,
      nej = ['pluck', K.arp[0] === 'led' || K.arp[0] === 'pipe' ? 'ep' : K.arp[0], 'ep', 'bell'];
    P.add(0, t => {
      this.f.set(700, 0.4, t);
      this.f.set(2600, 2.2, t + 1.2);
      this.drum(this.bus.fx, 'press', t, 0.5, this.lad);
      this.drum(this.bus.fx, 'heart', t, 0.9);
    });
    ch.forEach((c, i) => {
      const s = i * 16;
      P.add(s, t => this.pad.chord(c.p, t, 0.2 + i * 0.03, 0.4, 0.8), 'pad', c.p, 16);
      if (i) P.add(s, t => this.str.chord(c.p.slice(-3), t, 0.05 + i * 0.02, 0.7, 1));
      if (i > 1) P.add(s, t => this.sbor.chord(c.p.slice(-3), t, 0.06 + i * 0.03, 0.5, 1.2));
      for (let q = 0; q < 16; q += i > 1 ? 2 : i ? 4 : 8)
        this.bas(P, s + q, c.b + (i > 1 && q % 4 === 2 ? 12 : 0), i > 1 ? 2 : i ? 3 : 7, 0.2 + i * 0.03);
    });
    // vlny světel: stoupající tóny akordu, s každým taktem o patro výš a víc rukou
    for (let s = 0; s < 64; s++) {
      const i = s >> 4,
        c = ch[i],
        n = c.a.length;
      for (let q = 0; q <= Math.min(3, (s >> 2) / 2.6); q++) {
        const x = (s + q * 2) % (n * 2),
          m = c.a[x % n] + (x >= n ? 12 : 0) + (q === 2 ? 12 : 0),
          v = (0.07 + s * 0.0011) * (s % 4 ? 0.75 : 1) * (q ? 0.8 : 1);
        if (q === 3 && s % 2) continue;
        P.add(
          s,
          t => cink(this, q === 3 ? this.zv : this.ai, nej[q], m > 91 ? m - 12 : m, t + q * 0.006, v * (q === 1 ? 1.1 : 1.5), r.f(-0.6, 0.6)),
          'arp',
          [m],
          1
        );
      }
      // cvaknutí stykače pokaždé o kus jinde
      if (s % 2 === 0 && s < 60) P.add(s, t => this.drum(this.bus.fx, 'rim', t, 0.1 + s * 0.002, 0.8 + (s % 5) * 0.06, r.f(-0.8, 0.8)));
    }
    for (let b = 1; b < 4; b++) {
      P.pat(b * 16, b < 2 ? 'x.......x.......' : 'X...X...X...X...', this.bub('kick', 0.42), 'kick');
      P.pat(b * 16, b < 3 ? '..o...o...o...o.' : 'x.o.x.oox.o.xooo', this.bub('hat', 0.4, 0.2), 'hat');
      if (b > 1) P.pat(b * 16, b < 3 ? '....x.......x...' : '....X.......X...', this.bub('snare', 0.32), 'snare');
    }
    P.pat(32, '........o.o.xoxx', this.bub('tomL', 0.3, 0.2));
    P.add(48 - 2.4 / this.sd, t => this.drum(this.bus.fx, 'swell', t, 0.34));
    P.add(48, t => this.drum(this.bus.fx, 'crash', t, 0.34));
    const m = K.sc.includes((z + 2) % 12) ? nota('5.4 | 9.6 10.4 9.2 8.16,', z, K.sc.map(x => (x - K.t + 120) % 12).sort((a, b) => a - b), 16) : nota('5.4 | 10.6 9.4 8.2 8.16,', z, K.sc.map(x => (x - K.t + 120) % 12).sort((a, b) => a - b), 16); // prettier-ignore
    this.hraj(P.ev, m, 48, K.hlas[0], this.lead, 0.15, { cut: 1.2 });
    for (const x of m.n) P.add(48 + x.s, t => cink(this, this.zv, 'bell', x.m + (x.m < 74 ? 12 : 0), t, 0.2), 'bell', [x.m], x.d);
    P.add(66, t => {
      this.pad.off(t, 4);
      this.str.off(t, 3.4);
      this.sbor.off(t, 4);
    });
  }
  /** Kraj je volný: rozběh a druhá půle motivu hry s celým sborem, dvojhlasem a kotli. */
  private kraj(P: Plan) {
    const { K } = this,
      { bar } = K,
      r = P.r,
      d = K.D.M,
      a = 4 * bar,
      zac = bar === 16 ? 16 : 24,
      ch = d.ch.slice(4),
      l = { n: d.lead.n.filter(x => x.s >= a - 4).map(x => ({ ...x, s: x.s - a })), len: a },
      c0 = d.ch[3][0];
    P.add(
      0,
      t => {
        this.f.set(900, 0.2, t);
        this.f.set(3200, 1.2, t + 0.6);
        this.pad.chord(c0.p, t, 0.26, 0.3, 0.6);
        this.str.chord(c0.p.slice(-3), t, 0.12, 1.4, 0.6, { swell: true });
        this.drum(this.bus.fx, 'press', t, 0.6, this.lad);
      },
      'pad',
      c0.p,
      zac
    );
    for (let s = 0; s < zac; s++) {
      P.add(s, t => this.drum(this.bus.drums, 'tymp', t, 0.12 + (s / zac) * 0.42, this.lad * (s % 2 ? 0.995 : 1)));
      const m = c0.a[s % c0.a.length] + (s >= zac / 2 ? 12 : 0);
      P.add(s, t => cink(this, this.ai, 'pluck', m, t, 0.1 + s * 0.008), 'arp', [m], 1);
    }
    P.add(zac - 2.4 / this.sd < 0 ? 0 : zac - 2.4 / this.sd, t => this.drum(this.bus.fx, 'swell', t, 0.4));
    po(ch, bar, (c, s, dl) => {
      const q = zac + s;
      P.add(
        q,
        t => {
          this.pad.chord(c.p, t, 0.27, 0.3, 0.8);
          this.str.chord(
            c.p.slice(-3).map(x => x + 12),
            t,
            0.085,
            0.4,
            0.9
          );
          this.sbor.chord(c.p.slice(-3), t, 0.2, 0.35, 1);
          if (!s) this.drum(this.bus.fx, 'crash', t, 0.4);
          this.drum(this.bus.drums, 'tymp', t, 0.6, this.lad * 2 ** ((c.b - this.zb) / 12));
        },
        'pad',
        c.p,
        dl
      );
      for (let i = 0; i < dl; i += 2) this.bas(P, q + i, i % 4 ? (r.ch(0.5) ? c.b + 12 : c.b + kvinta(c)) : c.b, 2, 0.28);
      for (let i = 0; i < dl; i++) {
        const m = c.a[[0, 2, 4, 1, 3, 4, 2, 1][i % 8] % c.a.length] + 12;
        P.add(
          q + i,
          t =>
            cink(
              this,
              this.ai,
              i % 2 ? 'pluck' : K.arp[0] === 'led' || K.arp[0] === 'pipe' ? 'ep' : K.arp[0],
              m > 86 ? m - 12 : m,
              t,
              i % 4 ? 0.11 : 0.15,
              i % 2 ? 0.4 : -0.4
            ),
          'arp',
          [m],
          1
        );
      }
    });
    const tr = this.poloha(l, K.hlas[0]);
    this.hraj(P.ev, l, zac, K.hlas[0], this.lead, 0.15, { cut: 1.3, abs: tr });
    this.hraj(P.ev, l, zac, 'zest', this.lead, 0.1, { k: 'lead2', cut: 1.3 });
    this.hraj(P.ev, podhlas(l, ch, bar), zac, K.hlas[1], this.lead, 0.09, { k: 'lead2', abs: tr });
    for (const x of l.n) P.add(zac + x.s, t => cink(this, this.zv, 'bell', x.m + (x.m < 72 ? 12 : 0), t, 0.17), 'bell', [x.m], x.d);
    for (let b = 0; b < 4; b++) {
      const s = zac + b * bar;
      P.pat(s, takt('X...X...X...X...', K), (t, v) => {
        this.bub('kick', 0.46)(t, v);
        duck(this.bd.gain, t, 0.5);
      }, 'kick'); // prettier-ignore
      P.pat(s, takt(b < 3 ? '....X.......X...' : '....X.......xxXX', K), this.bub('snare', 0.4), 'snare');
      P.pat(s, takt('x.o.x.o.x.o.x.o.', K), this.bub('hatO', 0.12, 0.2), 'hat');
    }
    P.add(zac + a + (bar === 16 ? 2 : 8), t => {
      this.pad.off(t, 4);
      this.str.off(t, 3);
      this.sbor.off(t, 4);
    });
  }
  /** Pochod splněné pětiletky: vlastní nápěv z motivu hry v tečkovaném rytmu; hrdý, ale v moll. */
  private pochod(P: Plan) {
    const { K } = this,
      z = this.z0,
      ch = rada('1 3 6 5 7 3/1 4/5M7 1', z, AEO, 4),
      l = nota('5.4 | 9.6 10.2 9.4 8.4 | 7.6 8.2 5.8, | 6.4 7.4 8.6 10.2 | 9.12, 5.4 | 9.6 10.2 11.4 9.4 | 12.6 13.2 12.4 10.4, | 11.4 10.4 9.4 #7.4 | 8.12,', z, AEO, 16), // prettier-ignore
      l2 = podhlas(l, ch, 16),
      tr = this.poloha(l, 'zest');
    P.pat(0, '........x.xxX.X.', this.bub('snareS', 0.5), 'snare');
    P.add(16 - 2.4 / this.sd < 0 ? 0 : 16 - 2.4 / this.sd, t => this.drum(this.bus.fx, 'swell', t, 0.24));
    P.add(0, t => {
      this.f.set(1500, 0.5, t);
      this.drum(this.bus.drums, 'tymp', t, 0.7, this.lad);
      this.pad.chord(ch[0][0].p, t, 0.2, 0.5, 0.6);
    });
    P.at = 16;
    po(ch, 16, (c, s, d, b) => {
      P.add(
        s,
        t => {
          this.pad.chord(c.p, t, 0.2, 0.25, 0.5);
          if (b > 3) this.sbor.chord(c.p.slice(-3), t, 0.2, 0.3, 0.7);
          if (b > 3)
            this.str.chord(
              c.p.slice(-2).map(x => x + 12),
              t,
              0.07,
              0.4,
              0.7
            );
        },
        'pad',
        c.p,
        d
      );
      // tuba: základ a kvinta; přiznávky na lehkou dobu
      for (let i = 0; i < d; i += 8) {
        this.bas(P, s + i, i ? c.b + kvinta(c) - (c.b + kvinta(c) > 45 ? 12 : 0) : c.b, 4, 0.32);
        for (const m of c.p.slice(-3)) P.add(s + i + 4, t => this.reed(this.bus.arp, m, t, this.sd * 1.7, 0.075, (m % 3) * 0.4 - 0.4), 'oom', [m], 2);
      }
    });
    const pul = (a: typeof l, x: boolean) => ({ ...a, n: a.n.filter(n => (n.s < 60 ? !x : x)) });
    this.hraj(P.ev, l, 16, 'zest', this.lead, 0.15, { cut: 1.5, abs: tr });
    this.hraj(P.ev, pul(l2, true), 16, 'zest', this.lead, 0.1, { k: 'lead2', cut: 1.3, abs: tr });
    this.hraj(P.ev, pul(l, true), 16, K.hlas[0] === 'zest' ? 'trubka' : K.hlas[0], this.lead, 0.12, { k: 'lead2', cut: 1.2 });
    for (let b = 0; b < 8; b++) {
      P.pat(b * 16, 'X.......X.......', this.bub('kick', 0.44), 'kick');
      P.pat(b * 16, b % 4 === 3 ? 'x..xx.x.xxx.x.xx' : 'x..xx.o.x..xx.oo', this.bub('snareS', 0.44, -0.1), 'snare');
      P.pat(b * 16, b % 2 ? '....x.......x...' : '....x.......x.o.', this.bub('cinel', 0.6, 0.3), 'hat');
      if (b % 4 === 0) P.add(b * 16, t => this.drum(this.bus.fx, 'crash', t, b ? 0.34 : 0.24));
    }
    for (const x of figura('0.2.4.2.')) for (const i of x) P.add(7 * 16 + i * 2, t => cink(this, this.zv, 'bell', z + [12, 14, 15, 19, 24][i], t, 0.14), 'bell', [z + 12], 2); // prettier-ignore
    P.add(7 * 16 + 12, t => {
      this.pad.off(t, 3.4);
      this.sbor.off(t, 3);
      this.str.off(t, 3);
      this.drum(this.bus.drums, 'tymp', t, 0.5, this.lad);
    });
  }
}

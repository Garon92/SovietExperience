// POZOR, PROZRAZUJE: jak zní Moskva pod zemí a při výstupu na věž. Dole není počasí a po dlouhé době je tam teplo: harmonika a vibrafon v dlouhé chodbě, vlaky kdesi za zdí. Na věži se s každým patrem celá hudba zvedne o tón, i když basy zůstávají, kde byly.
import { type Engine, Pad, type Par, Scn } from './engine';
import * as S from './score';
import { celek, cely, type Cell, Plan, slozit } from './scenes';
import { type Ch, type Line } from './score';
import { cinkot, ZNELKA } from './vlny';

/** Akordy písně přeložené o `tr`, složené zpátky do své polohy: stoupá harmonie, ne ladička. */
const akordy = (ch: S.CN[][], tr: number): Cell[] =>
  cely(
    ch.map(b =>
      b.map((n): Ch => {
        const c = S.C[n],
          u = (m: number) => slozit(m + tr, 50, 72);
        return {
          b: slozit(c.b + tr, 30, 41),
          p: [slozit(c.p[0] + tr, 42, 53), ...new Set(c.p.slice(1).map(u))].sort((a, b) => a - b),
          a: c.a.map(m => m + (((tr % 12) + 18) % 12) - 6)
        };
      })
    ),
    16
  );
const o = (l: Line, tr: number): Line => ({ ...l, n: l.n.map(n => ({ ...n, m: n.m + tr })) });

/** Metro: hraje se tu pro lidi. */
export class Metro extends Scn {
  mizi = 'mince harm vib bas pad vlak';
  private pad: Pad;
  private tr: number;
  private vl: BiquadFilterNode;
  constructor(e: Engine, p: Par) {
    super(e, p, 66, 0.35);
    this.swing = 0.16;
    this.tr = this.z0 - 62;
    const L = this.desk({
        pad: [0.3, 0.9],
        harm: [0.72, 1.1],
        vib: [0.55, 1.5],
        bas: [0.5, 0.15],
        vlak: [0.55, 0.9],
        mince: [0.5, 1.6],
        hiss: [0.035, 0]
      }),
      f = this.lp24(620, 0.7);
    f.out.connect(this.chorus(L.pad, { wet: 0.8, dry: 0.8, f: 0.24 }));
    this.pad = new Pad(this, f.in, 'warm');
    this.lfo(0.041, [f.det[0], 420], [f.det[1], 420]);
    this.vl = e.flt('lowpass', 260, 0.9);
    this.vl.connect(L.vlak);
  }
  begin(t: number) {
    if (this.e.bank.ok('hiss')) this.loop(this.bus.hiss, this.e.bank.hiss(), t, 0.8, 0.4);
  }
  /** Vlak za zdí: přijede, chvíli duní po spárách a zase zmizí. Jezdí pořád, i když ve stanici nikdo není. */
  private vlak(P: Plan, q: number) {
    const d = P.r.int(5, 7) * 16;
    P.add(q, t => {
      const f = this.vl.frequency,
        L = d * this.sd;
      f.cancelScheduledValues(t);
      f.setTargetAtTime(560, t, L * 0.22);
      f.setTargetAtTime(150, t + L * 0.5, L * 0.2);
      if (this.e.bank.ok('wind')) {
        const g = this.e.g(0);
        g.gain.setTargetAtTime(0.5, t, L * 0.2);
        g.gain.setTargetAtTime(0, t + L * 0.5, L * 0.14);
        g.connect(this.vl);
        const s = this.loop(g, this.e.bank.wind(), t, 0.42, q * 0.1);
        s.stop(t + L * 1.5);
      }
    });
    for (let i = 0; i < d - 12; i += 8) {
      const u = Math.sin((Math.PI * i) / (d - 12)) ** 1.4;
      for (const [k, v] of [
        [0, 1],
        [1.5, 0.7]
      ])
        P.add(q + i + k, t => this.drum(this.vl, 'kolej', t, 0.62 * u * v, 0.72, 0.3));
    }
  }
  plan(k: number) {
    const P = new Plan('metro' + k),
      r = P.r;
    ['M', k % 2 ? 'E' : 'A'].forEach((x, j) => {
      const h = S.HOME[x as 'M'],
        cells = akordy(h.ch, this.tr),
        at = celek(cells),
        lead = o(h.lead, this.tr),
        hraje = (j + k) % 2 === 0;
      P.at = j * 128;
      for (const { c, s, l } of cells) {
        P.add(s, t => this.pad.chord(c.p, t, 0.2, 1.6, 2.2), 'pad', c.p, l);
        P.add(
          s,
          t =>
            this.note(this.bus.bas, 'soft', c.b + 12, t, l * this.sd * 0.55, 0.34, {
              cut: 420,
              env: 1.5,
              fd: 0.2,
              a: 0.012,
              sus: 0.5,
              dec: 0.5,
              rel: 0.2
            }),
          'bass',
          [c.b + 12],
          l * 0.6
        );
        if (l > 8)
          P.add(s + 10, t =>
            this.note(this.bus.bas, 'soft', c.b + (c.p.some(m => (m - c.b) % 12 === 7) ? 19 : 12), t, 3 * this.sd, 0.2, {
              cut: 420,
              env: 1.4,
              fd: 0.15,
              sus: 0.4,
              dec: 0.3,
              rel: 0.12
            })
          );
      }
      // jednou vede harmonika a vibrafon jí odpovídá do mezer, podruhé si vibrafon přemítá sám nad jejím doprovodem
      if (hraje) this.hraj(P.ev, lead, P.at, 'jazycek', this.bus.harm, 0.085, { abs: -12, k: 'harm' });
      for (let b = 0; b < 8; b++) {
        const c = at(b * 16);
        if (!hraje)
          for (const q of r.pick([
            [0, 6],
            [0, 10],
            [4, 10]
          ]))
            c.p
              .slice(-3)
              .forEach((m, i) =>
                P.add(b * 16 + q, t => this.reed(this.bus.harm, m, t + i * 0.012, (q ? 3 : 5) * this.sd, 0.06, -0.2), 'harm', [m], 4)
              );
        const N = hraje
          ? [
              [4, 1],
              [6, 3],
              [9, 4]
            ]
          : r.pick([
              [
                [0, 3],
                [3, 4],
                [6, 2]
              ],
              [
                [2, 4],
                [5, 3],
                [8, 1],
                [11, 2]
              ],
              [
                [0, 4],
                [8, 3]
              ]
            ]);
        if (hraje && b % 2 === 0) continue;
        for (const [q, i] of N) {
          const m = c.a[i % c.a.length];
          P.add(b * 16 + q, t => cinkot(this, this.bus.vib, m, t, r.f(0.5, 0.7)), 'vib', [m], 6);
        }
      }
    });
    P.at = 0;
    this.vlak(P, r.int(0, 3) * 16);
    if (r.ch(0.7)) this.vlak(P, r.int(9, 11) * 16);
    // něčí drobné, kapsa nebo turniket
    for (let i = r.int(20, 60); i < 250; i += r.int(60, 130)) {
      const v = r.int(0, 1),
        g = r.f(0.16, 0.34),
        pn = r.f(-0.8, 0.8);
      P.add(i, t => this.e.bank.ok('fx mince ' + v) && this.shot(this.bus.mince, this.e.bank.fx('mince', v), t, g, 0.94, pn));
    }
    return { len: 256, ev: P.ev };
  }
}

/** Výstup na věž: `patro` zvedá celou hudbu o tón. Nahoře čeká znělka, která z ní vychází do světa. */
export class Vez extends Scn {
  mizi = 'zvon sbor tep vitr';
  srdce = true;
  private pad: Pad;
  private sbor: Pad;
  private pf;
  private wf: BiquadFilterNode;
  private wg: GainNode;
  private pt = 0;
  constructor(e: Engine, p: Par) {
    super(e, p, 58, 0.56);
    const L = this.desk({
      pad: [0.62, 0.7],
      sbor: [0.3, 1],
      tep: [0.5, 0.2],
      srdce: [0.4, 0.05],
      zvon: [0.5, 1.3],
      vitr: [0.55, 0.15],
      zelezo: [0.5, 1.1]
    });
    this.pf = this.lp24(300, 0.9);
    this.pf.out.connect(L.pad);
    this.pad = new Pad(this, this.pf.in, 'cold');
    this.sbor = new Pad(this, L.sbor, 'choir');
    this.wf = e.flt('bandpass', 420, 2.4);
    this.wg = e.g(0.4);
    this.wf.connect(this.wg).connect(L.vitr);
    this.pt = p.patro || 0;
    this.lfo(0.047, [this.pf.det[0], 500], [this.pf.det[1], 500]);
  }
  begin(t: number) {
    const w = this.e.bank.wind();
    this.loop(this.wf, w, t, 0.9, 0.7);
    this.loop(this.e.flt('highpass', 200, 0.7), w, t, 1.3, 2);
  }
  /** 0 u paty, 1 na vrcholu. */
  private get vys() {
    return Math.min(1, (this.p.patro || 0) / 8);
  }
  update() {
    const t = this.c.currentTime,
      v = this.vys,
      d = this.p.danger;
    this.pf.set(300 + 900 * v + 300 * d, 1.4, t);
    this.to(this.bus.sbor.gain, this.vol('sbor', 0.2 + 0.45 * v), 1.4, t);
    this.to(this.bus.vitr.gain, this.vol('vitr', 0.35 + 0.6 * v), 1.4, t);
    this.to(this.wf.frequency, 340 + 420 * v, 1.4, t);
    this.to(this.bus.srdce.gain, this.vol('srdce', 0.16 + 0.3 * Math.max(d, v * 0.7)), 0.8, t);
    if ((this.p.patro || 0) !== this.pt) {
      // nové patro: o tón výš hned od nejbližší doby
      this.pt = this.p.patro || 0;
      this.recut(8);
    }
  }
  plan(k: number) {
    const tr = this.z0 - 62 + this.pt * 2,
      P = new Plan('vez' + k + '.' + this.pt),
      r = P.r,
      F: S.CN[][] = (k % 2 ? 'Dm Gm Bb A7' : 'Dm Bb Gm A7').split(' ').map(c => [c as S.CN]),
      cells = akordy(F, tr).map(z => ({ ...z, s: z.s * 2, l: 32 })),
      v = this.vys;
    for (const { c, s, l } of cells) {
      P.add(
        s,
        t => {
          this.pad.chord(c.p, t, 0.27, this.fresh ? 0.8 : 1.8, 2.4);
          this.sbor.chord(c.p.slice(-2), t, 0.13, 1.8, 2.4);
        },
        'pad',
        c.p,
        l
      );
      // krok po žebříku: těžký tón na dobu, kov za ním
      for (let q = 0; q < l; q += 4) {
        const m = c.b + (q % 16 === 12 ? 12 : 0);
        P.add(
          s + q,
          t =>
            this.note(this.bus.tep, 'bass', m, t, this.sd * 2.6, q % 8 ? 0.2 : 0.3, {
              cut: 190 + 160 * this.vys,
              env: 2,
              fd: 0.09,
              sus: 0.5,
              dec: 0.3,
              rel: 0.08
            }),
          'bass',
          [m],
          2.6
        );
      }
      for (const q of [0, 8, 16, 24])
        P.add(s + q, t => {
          this.drum(this.bus.srdce, 'heart', t, 0.9);
          this.drum(this.bus.srdce, 'heart', t + 0.2, 0.55);
        });
      if (r.ch(0.7)) {
        const i = r.int(0, 3),
          q = r.int(1, 7) * 4,
          pn = r.f(-0.8, 0.8);
        P.add(s + q, t => this.e.bank.ok('fx lano ' + i) && this.shot(this.bus.zelezo, this.e.bank.fx('lano', i), t, 0.36, 0.55, pn));
      }
    }
    // čím výš, tím víc ze znělky je slyšet
    const n = Math.min(6, Math.floor(1 + v * 5.99));
    ZNELKA.slice(0, n).forEach(([d, m], i) => {
      const x = slozit(m + tr, 74, 88);
      P.add(16 + Math.round(d * 12), t => cinkot(this, this.bus.zvon, x, t, 0.4 + 0.05 * i), 'zvon', [x], 8);
    });
    for (let b = 0; b < 8; b++) {
      const a = r(),
        g = r();
      P.add(b * 16, t => {
        this.wg.gain.setTargetAtTime(0.22 + 0.5 * g * g, t, 1.2);
        this.wf.detune.setTargetAtTime(900 * (a - 0.5), t, 1.5);
      });
    }
    return { len: 128, ev: P.ev };
  }
}

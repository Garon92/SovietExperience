// Scény: každá si postaví cestu signálu a píše plán po šestnáctinách. Noty, nástroje a tempo bere z kraje (kraje.ts). Náhoda je se semínkem, takže se smyčka drobně mění a neomrzí.
import { rng, type Rng } from '../core/rng';
import type { Drum } from './bank';
import { db, midi, mtof } from './dsp';
import { type Engine, type Ev, mono, Pad, type Par, podhlas, Scn } from './engine';
import { type Bic, type Dil, type Kraj, kraj } from './kraje';
import * as S from './score';
import type { Ch, CN, Line, Nt } from './score';
import { cinkot, ZNELKA } from './vlny';

export type Hit = (t: number, v: number) => void;
const tones = (s: string) => s.split(' ').map(midi);
export const duck = (p: AudioParam, t: number, to: number, back = 0.08) => {
  p.setTargetAtTime(to, t, 0.005);
  p.setTargetAtTime(1, t + 0.06, back);
};
/** Projde akordy dílu psané jmény: (akord, krok, délka, jméno, takt). */
const each = (bars: CN[][], f: (c: Ch, s: number, d: number, n: CN, bar: number) => void) =>
  bars.forEach((b, i) => b.forEach((n, j) => f(S.C[n], i * 16 + (j * 16) / b.length, 16 / b.length, n, i)));
/** Totéž pro přeložený díl kraje: (akord, krok, délka, takt). */
export const po = (ch: Ch[][], bar: number, f: (c: Ch, s: number, d: number, b: number) => void) =>
  ch.forEach((b, i) => b.forEach((c, j) => f(c, i * bar + (j * bar) / b.length, bar / b.length, i)));
/** Vzorek psaný na 16 kroků → takt kraje: valčík vynechá druhou dobu, šestiosminový konce půlek. */
export const takt = (t: string, K: Kraj) =>
  K.bar === 16 || t.length <= 12 ? t : K.doby.length === 2 ? t.slice(0, 6) + t.slice(8, 14) : t.slice(0, 4) + t.slice(8, 16);
const doTaktu = (q: number, K: Kraj) =>
  K.bar === 16 ? q : K.doby.length === 2 ? (q % 8 < 6 ? (q >> 3) * 6 + (q % 8) : -1) : q < 4 ? q : q > 7 ? q - 4 : -1;
/** Drnkání psané znaky: číslo = tón akordu, (024) = víc najednou, tečka = nic. */
export const figura = (t: string) => [...t.matchAll(/\((\d+)\)|(\d)|\./g)].map(m => [...(m[1] || m[2] || '')].map(Number));
/** Kvinta (nebo co akord místo ní má) nad basem. */
export const kvinta = (c: Ch) => [7, 8, 6, 9, 5].find(o => c.p.some(x => (x - c.b - o) % 12 === 0)) ?? 12;

/** Plán jednoho průchodu: přidávání událostí a rytmů psaných znaky (X silně, x středně, o slabě). */
export class Plan {
  ev: Ev[] = [];
  at = 0;
  r: Rng;
  constructor(seed: string) {
    this.r = rng(seed);
  }
  add(s: number, f: (t: number) => void, k?: string, n?: number[], d?: number) {
    this.ev.push({ s: this.at + s, f, k, n, d });
  }
  pat(s: number, txt: string, f: Hit, k?: string) {
    for (let i = 0; i < txt.length; i++) {
      const v = ({ X: 1, x: 0.7, o: 0.4 } as any)[txt[i]];
      if (v) this.add(s + i, t => f(t, v), k);
    }
  }
}
export type Cell = { c: Ch; s: number; l: number };
export const cely = (ch: Ch[][], bar: number) => {
  const o: Cell[] = [];
  po(ch, bar, (c, s, l) => o.push({ c, s, l }));
  return o;
};

/** Útržky témat kraje (jednotlivé fráze), ze kterých si ulice a mezihry skládají ozvěny. */
export type Utr = { n: Nt[]; len: number; /** ze kterého dílu je */ z: string };
const utr: Record<string, Utr[]> = {};
export function utrzky(K: Kraj): Utr[] {
  if (utr[K.id]) return utr[K.id];
  const o: Utr[] = K.id === 'sever' ? Object.values(S.FRAG).map(f => ({ ...f, z: 'F' })) : [];
  for (const k of ['M', 'A', 'B', 'K', 'Z']) {
    let p: Nt[] = [];
    for (const x of K.D[k]?.lead.n || []) {
      p.push(x);
      if (!x.end) continue;
      if (p.length > 2 && p.length < 8 && !(K.id === 'sever' && k !== 'Z' && k !== 'K')) {
        const s = p[0].s,
          n = p.map((y, i) => ({ ...y, s: y.s - s, d: i === p.length - 1 ? y.d + 4 : y.d }));
        o.push({ n, len: n[n.length - 1].s + n[n.length - 1].d, z: k });
      }
      p = [];
    }
  }
  return (utr[K.id] = o);
}
/** Jak moc by se útržek pral s akordy pod sebou: půltón nad tónem akordu bolí, cizí tón jen trochu. */
const pere = (n: Nt[], tr: number, at: number, cells: Cell[]) => {
  let z = 0,
    w = 0;
  for (const x of n) {
    const s = at + x.s,
      c = cells.find(q => s >= q.s && s < q.s + q.l)?.c;
    w += x.d;
    if (!c) continue;
    const pc = [c.b, ...c.p].map(q => q % 12),
      m = (x.m + tr) % 12;
    if (!pc.includes(m)) z += x.d * (pc.includes((m + 11) % 12) ? 3 : 0.7);
  }
  return z / w;
};
/** Vybere útržek, který sem sedí a dlouho nezazněl. */
export const vyber = (r: Rng, F: Utr[], at: number, cells: Cell[], uz: Map<Utr, number>, trs = [0]) => {
  let best: { f: Utr; tr: number } = null,
    z = 1e9;
  for (const f of F)
    for (const tr of trs) {
      const c = pere(f.n, tr, at, cells) + r() * 0.5 + (uz.get(f) || 0) * 0.45;
      if (c < z) {
        z = c;
        best = { f, tr };
      }
    }
  uz.set(best.f, (uz.get(best.f) || 0) + 1);
  return best;
};
/** Tón složený po oktávách do polohy. */
export const slozit = (m: number, lo: number, hi: number) => {
  while (m < lo) m += 12;
  while (m > hi) m -= 12;
  return m;
};
/** Bicí kraje podle tabulky: vzorek se vybírá znovu pro každý takt. */
export const bici = (P: Plan, s: number, B: Bic[], K: Kraj, hit: (n: Drum, g: number, pan: number, rt: number) => Hit, bez: string[] = []) => {
  for (const [n, p, g, pan = 0, rt = 1] of B) {
    const t = P.r.pick(p);
    if (!bez.includes(n)) P.pat(s, takt(t, K), hit(n as Drum, g, pan, rt), n.startsWith('kick') ? 'kick' : /^(sn|rim|kov)/.test(n) ? 'snare' : 'hat');
  }
};

/** Dorovnání hlasitosti kraje: 0 domov, 1 ulice, 2 dům, 3 mapa, 4 boj, 5 kazeta, 6 cesta, 7 slavnost. */
export const dor = (e: Engine, i: number) => db(e.kr.db?.[i] || 0);
/** Nakročení basu: sousední tón stupnice ze strany, odkud se přichází. */
export const nakrok = (K: Kraj, from: number, to: number) => {
  const d = to > from ? -1 : 1;
  return [to + d, to + 2 * d, to - d].find(x => K.sc.includes(x % 12)) ?? to;
};
export const celek = (cells: Cell[]) => (q: number) => cells.find(x => q >= x.s && q < x.s + x.l)?.c;
/** Jeden drnk ozdoby; u brumle číslo nevybírá tón, ale tvar úst. */
export const cink = (s: Scn, out: AudioNode, n: string, m: number, t: number, v: number, pan = 0) => {
  if (n !== 'brum') return void s.drnk(out, n, m, t, v, pan);
  if (s.e.bank.ok('brum ' + m)) s.shot(out, s.e.bank.get('brum ' + m), t, v, 2 ** ((s.zb - 39) / 12), pan);
};
/** Pískavé hlasy v dlouhých tónech trčí, jazýček se ztrácí: čím je v klidné hudbě vynásobit. */
export const klidne = (n: string) => ({ teremin: 0.72, hvizd: 0.72, flet: 0.78, jazycek: 1.25 })[n] || 1;
/** Ozdoby kraje: buben z dálky, rozeseté tóny akordu, kousek figury. `hust` = kolikrát častěji. */
const ozdoby = (s: Scn, P: Plan, cells: Cell[], bars: number, out: AudioNode, g = 1, hust = 1) => {
  const { K } = s,
    r = P.r,
    at = celek(cells);
  for (const o of K.ozd) {
    const ton = (q: number, i: number, v: number, pn: number) => {
      const c = at(q),
        m = o.i === 'brum' ? i % 4 : c && c.a[i % c.a.length] + (o.up || 0);
      if (c) P.add(q, t => cink(s, out, o.i, m, t, v * g, pn), 'ozd', o.i === 'brum' ? [s.zb] : [m], 2);
    };
    if (o.n)
      for (let i = 0; i < (o.n * hust * bars) / 16; i++) ton(r.int(0, (bars * K.bar) / 2 - 1) * 2, r.int(0, 4), o.v * r.f(0.55, 1.1), r.f(-0.7, 0.7));
    else
      for (let b = r.int(0, 1); b < bars; b += 2) {
        if (!r.ch((o.ch || 0.5) * hust)) continue;
        const p = r.pick(o.p);
        if (o.d) P.pat(b * K.bar, takt(p, K), (t, v) => s.drum(out, o.d as Drum, t, v * o.v * g, o.r || 1, o.pn));
        else figura(p).forEach((x, i) => x.forEach(y => ton(b * K.bar + i, y, o.v * (i % 4 ? 0.8 : 1) * r.f(0.85, 1.1), o.pn || 0)));
      }
  }
};

// ————————————————————————————————————————————————————————————— titul
export class Title extends Scn {
  lad = 1; // hraje všude ve své tónině
  pad: Pad;
  str: Pad;
  pf;
  af;
  bassD: GainNode;
  padD: GainNode;
  lead: GainNode;
  bell: GainNode;
  constructor(e: Engine, p: Par) {
    super(e, p, S.TITLE.bpm, 0.64);
    const d3 = this.sd * 3,
      L = this.desk({
        pad: [0.34, 0.5],
        str: [1.5, 0.6],
        bass: [1, 0],
        arp: [1.05, 0.3],
        lead: [0.96, 0.4],
        lead2: [0.86, 0.55],
        bell: [0.62, 0.9],
        voice: [0.2, 0.7],
        kick: [0.9, 0.02],
        snare: [0.97, 0.16],
        hats: [2.2, 0.06],
        toms: [0.85, 0.2],
        fx: [0.8, 0.3],
        hiss: [0, 0]
      });
    this.padD = e.g();
    this.padD.connect(L.pad);
    this.pf = this.lp24(240, 1);
    this.pf.out.connect(this.chorus(this.padD, { wet: 0.84, dry: 0.8 }));
    this.pad = new Pad(this, this.pf.in, 'warm');
    const sf = e.flt('highpass', 480, 0.7);
    sf.connect(L.str);
    this.str = new Pad(this, sf, 'str', 12);
    this.bassD = e.g();
    this.bassD.connect(L.bass);
    this.af = this.lp24(700, 1.1);
    this.af.out.connect(L.arp);
    this.af.out.connect(this.echo(L.arp, d3, 0.42, 1.0, 2800));
    this.lfo(0.061, [this.pf.det[0], 420], [this.pf.det[1], 420], [this.af.det[0], -500], [this.af.det[1], -500]);
    this.lead = e.g();
    this.lead.connect(L.lead);
    this.lead.connect(this.echo(L.lead, d3, 0.34, 0.3, 2400, 420));
    this.bell = e.g();
    this.bell.connect(L.bell);
    this.bell.connect(this.echo(L.bell, d3, 0.5, 1.0, 3000));
  }
  begin(t: number) {
    this.loop(this.bus.hiss, this.e.bank.hiss(), t, 1, 0.4);
    const g = this.bus.hiss.gain;
    g.setValueAtTime(0, t);
    g.linearRampToValueAtTime(this.vol('hiss', 0.2), t + 0.12);
    g.setTargetAtTime(this.vol('hiss', 0.022), t + 2.2, 1.7);
    this.drum(this.bus.fx, 'clunk', t + 0.01, 0.3);
    this.pf.now(260, t);
  }
  /** Úvod zazní jen poprvé, pak se točí A – A' – B – vrchol – mezihra. */
  plan(k: number) {
    const P = new Plan('titul' + k);
    for (const x of k ? ['A', 'A2', 'B', 'C', 'K'] : ['I', 'A', 'A2', 'B', 'C', 'K']) {
      this.part(x, P, k);
      P.at += 128;
    }
    return { len: P.at, ev: P.ev };
  }
  part(x: string, P: Plan, k: number) {
    const T = S.TITLE,
      r = P.r,
      d: any = x === 'C' ? T.A2 : (T as any)[x],
      bars: CN[][] = d.ch,
      open = x === 'I',
      calm = open || x === 'K',
      top = x === 'B' || x === 'C',
      low = x === 'A' && k % 2 === 1,
      bright = ({ I: 950, A: 1000, A2: 1200, B: 1900, C: 1650, K: 700 } as any)[x],
      B = this.e.bank;
    P.add(0, t => {
      this.pf.set(bright, open ? 3.4 : 1.4, t);
      this.af.set(open ? 420 : x === 'K' ? 2200 : 1100 + bright, open ? 1 : 2.5, t);
      if (x === 'K') this.str.off(t, 2.5);
    });
    if (open) {
      P.add(32, t => this.af.set(1000, 3, t));
      P.add(64, t => this.af.set(2000, 4, t));
    }
    each(bars, (c, s, l) =>
      P.add(
        s,
        t => {
          const first = open && !s;
          this.pad.chord(c.p, t, calm ? 0.33 : x === 'A' ? 0.24 : 0.26, first ? 3.4 : 0.5, first ? 1 : 0.65, { swell: first, spin: first ? 45 : 0 });
          if (top) this.str.chord(c.p.slice(-2), t, x === 'B' ? 0.05 : 0.042, 1.1, 1.2);
        },
        'pad',
        c.p,
        l
      )
    );
    // bas: osminy, na konci taktu nakročí k dalšímu tónu; v klidu jen drží
    each(bars, (c, s, l, _n, b) => {
      if (calm && b < 4) {
        if (b % 2 === 0)
          P.add(
            s,
            t =>
              this.note(this.bassD, 'bass', c.b, t, l * this.sd * 1.9, 0.13, { cut: 210, a: open && !b ? 2.4 : 0.12, sus: 0.8, dec: 1, rel: 0.25 }),
            'bass',
            [c.b],
            30
          );
        return;
      }
      const nx = S.C[(bars[b + 1] || bars[0])[0]].b;
      for (let i = 0; i < l; i += 2) {
        const st = (s % 16) + i,
          m = x === 'B' && (st === 6 || st === 14) ? c.b + 12 : st === 14 && nx !== c.b && r.ch(0.5) ? S.lead2root(c.b, nx) : c.b,
          v = (st % 8 === 0 ? 1 : st % 4 === 0 ? 0.9 : 0.74) * (calm ? 0.55 : x === 'A' ? 0.88 : 1);
        P.add(
          s + i,
          t =>
            this.note(this.bassD, 'bass', m, t, this.sd * (st % 4 ? 1.35 : 1.7), 0.21 * v, {
              cut: x === 'B' ? 420 : 330,
              env: 2.5 * v,
              fd: 0.07,
              sus: 0.62,
              rel: 0.03
            }),
          'bass',
          [m],
          1.6
        );
      }
    });
    const shapes = [
        [0, 1, 2, 3, 4, 3, 2, 1],
        [0, 2, 1, 3, 2, 4, 3, 1],
        [0, 1, 3, 2, 4, 2, 3, 1]
      ],
      sh = x === 'A' && !k ? shapes[0] : r.pick(shapes);
    each(bars, (c, s, l, _n, b) => {
      if (open && b < 2) return;
      for (let i = 0; i < l; i++) {
        const st = (s % 16) + i,
          m = c.a[sh[st % 8]] + (x === 'K' ? 12 : 0),
          v = (st % 3 === 0 ? 1 : 0.66) * (x === 'K' ? 0.11 : x === 'A' ? 0.125 : open ? 0.1 + b * 0.008 : 0.15) * r.f(0.9, 1.1);
        P.add(
          s + i,
          t => {
            const q = B.pluck(m);
            this.shot(this.af.in, q.b, t, v, q.r);
          },
          'arp',
          [m],
          1
        );
      }
    });
    // zpěv (o chlup za dobou), druhý hlas, zvonkové odpovědi, útržky z vysílačky
    if (d.lead)
      this.phrases(P.ev, d.lead, P.at, (p, t) =>
        this.sing(this.lead, p, t + 0.012, top ? 0.075 : low ? 0.08 : 0.066, {
          cut: top ? 2400 : low ? 1300 : 1900,
          w2: top ? 'bright/2' : 'lead/2',
          vib: 14,
          tr: low ? -12 : 0
        })
      );
    if (top)
      this.phrases(
        P.ev,
        x === 'B' ? T.Bh : T.A2h,
        P.at,
        (p, t) => this.sing(this.bus.lead2, p, t + 0.02, 0.042, { cut: 1500, vib: 10, a: 0.09, one: true }),
        'lead2'
      );
    for (const n of (d.bell?.n || []) as S.Nt[])
      P.add(
        n.s,
        t => {
          const q = B.bell(n.m);
          this.shot(this.bell, q.b, t, calm ? (open ? 0.2 : 0.15) : 0.11, q.r);
        },
        'bell',
        [n.m],
        n.d
      );
    if (calm)
      for (const s of open ? [36] : [r.pick([10, 18]), 74]) {
        const v = r.int(0, 3),
          pn = r.f(-0.5, 0.5);
        P.add(s, t => this.shot(this.bus.voice, B.fx('mumble', v), t, 1, 1, pn));
      }
    this.beat(x, P);
  }
  beat(x: string, P: Plan) {
    const r = P.r,
      D =
        (l: string, n: Drum, g: number, pan = 0): Hit =>
        (t, v) =>
          this.drum(this.bus[l], n, t, g * v, 1, pan),
      kick = D('kick', 'kick', x === 'A' ? 0.35 : 0.4),
      K: Hit = (t, v) => {
        kick(t, v);
        duck(this.bassD.gain, t, 0.45);
        duck(this.padD.gain, t, 0.86, 0.12);
      },
      sn = D('snare', 'snare', x === 'A' ? 0.26 : 0.34),
      hat = D('hats', 'hat', 0.32, 0.18),
      ho = D('hats', 'hatO', 0.22, 0.18),
      sh = D('hats', 'shaker', 0.2, -0.3),
      H = D('toms', 'tomH', 0.24, -0.35),
      M = D('toms', 'tomM', 0.25),
      Lo = D('toms', 'tomL', 0.28, 0.35),
      calm = x === 'I' || x === 'K';
    for (let b = 0; b < 8; b++) {
      const s = b * 16,
        end = b === 7;
      if (calm) {
        if (b >= 4) P.pat(s, b < 6 ? 'x...o...x...o...' : 'x.o.o.o.x.o.o.o.', hat);
        if (b >= 4) P.pat(s, end ? 'X.....x.X.......' : x === 'I' && b < 6 ? 'x.......x.......' : 'X.......X.......', K, 'kick');
        if (end) {
          P.pat(s, '........X.x.....', H, 'tom');
          P.pat(s, '...........xX...', M, 'tom');
          P.pat(s, '..............XX', Lo, 'tom');
          P.add(128 - 2.4 / this.sd, t => this.drum(this.bus.fx, 'swell', t, 0.3));
        }
      } else {
        P.pat(
          s,
          end
            ? 'X.....x.X.......'
            : r.pick(
                x === 'B'
                  ? ['X.....x.X.x.....', 'X.....x.X.....x.']
                  : ['X.....x.X.......', 'X.....x.X.......', 'X.....x.X.x.....', 'X.......X.....x.']
              ),
          K,
          'kick'
        );
        P.pat(s, end ? '....X...........' : '....X.......X...', sn, 'snare');
        P.pat(s, end ? 'X.x.X.x.........' : r.pick(['X.x.X.x.X.x.X.x.', 'X.x.X.x.X.x.X.x.', 'X.xoX.x.X.x.X.xo']), hat, 'hat');
        if (b % 2 && !end) P.pat(s, '..............x.', ho);
        if (x !== 'A') P.pat(s, 'ooxooooxooxoooxo', sh);
        if (x === 'C') P.pat(s, end ? '....x...........' : '....x.......x...', D('snare', 'clap', 0.22, -0.1));
        if (end) {
          const f = r.pick([
            ['........Xx......', '..........X.x...', '.............xX.'],
            ['..........Xx....', '............Xx..', '..............Xx'],
            ['........x..x....', '..........x..x..', '..............XX']
          ]);
          P.pat(s, f[0], H, 'tom');
          P.pat(s, f[1], M, 'tom');
          P.pat(s, f[2], Lo, 'tom');
        }
      }
      if (!b && x !== 'I') P.pat(s, 'X', D('fx', 'crash', x === 'K' ? 0.16 : 0.24, 0.1));
    }
  }
}

// ————————————————————————————————————————————————————————————— továrna na dvoře: patra strojů uvnitř skladby
/** Pět tónů pro trubky a arpeggio z akordu, který jich má míň. */
const five = (c: Ch): Ch => {
  const a = [...new Set(c.p.map(x => (x < 60 ? x + 12 : x)))].sort((x, y) => x - y);
  for (let i = 0; a.length < 5; i++) a.push(a[i] + 12);
  return { ...c, a };
};
const ramp = (f: number, a: number, w: number) => {
  const x = Math.max(0, Math.min(1, (f - a) / w));
  return x * x * (3 - 2 * x);
};
/** Co hraje továrna v jednom dílu. `calm` = mezihra strojů, `ring` = melodii vytloukají trubky. */
type Song = { lead?: Line; low?: Line; bell?: Line; tr?: number; calm?: boolean; ring?: boolean };
/** Dynamo a pára → lis a pásy → kov a bas → celý orchestr. Hraje v krocích a akordech scény; `wall` = zní zdola přes zeď. */
class Works {
  lv = [0, 0, 0, 0];
  f;
  L: Record<string, GainNode>;
  str: Pad;
  bd: GainNode;
  ai: GainNode;
  ld: GainNode;
  private dyn = false;
  /** Dům už má vlastní basu: továrna pak hraje jen její protihlas (oktávy a kvinty), aby se dvě basy nepraly. */
  own = false;
  /** vrstva: [hlasitost, patro, o kolik ustoupí orchestru] */
  mix: Record<string, number[]>;
  constructor(
    private s: Scn,
    private wall = false
  ) {
    const e = s.e,
      g = e.g(),
      d3 = s.sd * 3;
    this.f = s.lp24(wall ? 420 : 5200, wall ? 1 : 0.7);
    g.connect(this.f.in);
    // přes zeď není odkud kam
    if (wall) mono(g).gain.value = 1.25;
    this.f.out.connect(s.dry);
    this.f.out.connect(e.g(wall ? 0.35 : 0.24)).connect(s.wet);
    this.mix = wall
      ? {
          dyn: [0.13, 0, 0.3],
          press: [0.29, 1, 0.25],
          belt: [1, 1, 0.2],
          pipe: [0.17, 2, 0.2],
          fbass: [0.4, 2, 0.1],
          flead: [0.5, 3, 0],
          fkit: [0.36, 3, 0]
        }
      : {
          dyn: [0.2, 0, 0.5],
          steam: [0.6, 0, 0.3],
          press: [0.45, 1, 0.35],
          belt: [1.1, 1, 0.3],
          pipe: [0.3, 2, 0.4],
          fbass: [0.5, 2, 0.08],
          farp: [0.84, 3, 0],
          fstr: [1.35, 3, 0],
          flead: [0.46, 3, 0],
          fkit: [0.47, 3, 0]
        };
    this.L = s.desk(Object.fromEntries(Object.keys(this.mix).map(k => [k, [0]])), g);
    this.bd = e.g();
    this.bd.connect(this.L.fbass);
    this.ld = e.g();
    this.ld.connect(this.L.flead);
    // smyčce by se přes zeď jen rozmazaly do hučení, doma je zastoupí pozadí písně
    if (!wall) {
      const sf = e.flt('highpass', 420, 0.7);
      sf.connect(this.L.fstr);
      this.str = new Pad(s, sf, 'str', 12);
      this.ai = e.g();
      this.ai.connect(this.L.farp);
      this.ai.connect(s.echo(this.L.farp, d3, 0.42, 1.0, 2800));
      this.ld.connect(s.echo(this.L.flead, d3, 0.34, 0.3, 2400, 420));
    }
  }
  /** Plynulé přibývání pater podle toho, kolik strojů běží. */
  set(f: number, night: boolean) {
    const s = this.s,
      t = s.c.currentTime,
      l = (this.lv = [ramp(f, 0.015, 0.09), ramp(f, 0.23, 0.17), ramp(f, 0.53, 0.17), ramp(f, 0.78, 0.14)]);
    for (const k in this.mix) {
      const [v, i, z] = this.mix[k];
      s.to(this.L[k].gain, s.vol(k, v * l[i] * (1 - z * l[3])), 1.3, t);
    }
    this.f.set(this.wall ? (night ? 330 : 430) : night ? 1700 + 500 * l[3] : 6200 + 4500 * l[3], 1.5, t);
    this.spin(t);
  }
  /** Dynamo se roztočí, až bude po ruce; zkouší to každý takt. */
  spin(t: number) {
    if (this.on(0) && !this.dyn && this.s.e.bank.ok('dyn')) {
      this.dyn = true;
      this.s.loop(this.L.dyn, this.s.e.bank.dyn(), t, 2 ** (((this.s.z0 - 50) % 12 > 6 ? this.s.z0 - 74 : this.s.z0 - 62) / 12)); // je v d, doladí se do kraje
    }
  }
  on(i: number) {
    return this.lv[i] > 0.008;
  }
  plan(P: Plan, id: string, cells: Cell[], bars: number, o: Song = {}) {
    const s = this.s,
      L = this.L,
      B = s.e.bank,
      K = s.K,
      bar = K.bar,
      T = (t: string) => takt(t, K),
      W = this.wall,
      tr = (l: Line) => (l && o.tr ? { ...l, n: l.n.map(n => ({ ...n, m: n.m + o.tr })) } : l),
      lead = tr(o.lead),
      low = tr(o.low),
      zv = tr(o.bell),
      r = rng('stroje' + id),
      at = (q: number) => cells.find(x => q >= x.s && q < x.s + x.l)?.c,
      D =
        (l: string, n: Drum, g: number, i: number, pan = 0): Hit =>
        (t, v) => {
          if (this.on(i) && B.ok('drum ' + n)) s.drum(L[l], n, t, g * v, 1, pan);
        };
    const tick =
        (n: number, pn: number): Hit =>
        (t, v) => {
          const q = v > 0.5 ? n : 0;
          if (this.on(1) && B.ok('fx belt ' + q)) s.shot(L.belt, B.fx('belt', q), t, v, W ? 0.5 : 1, W ? 0 : pn);
        },
      pipe = (out: AudioNode, m: number, t: number, v: number, pn = 0) => {
        if (B.ok('pipe ' + Math.round(m / 3) * 3)) {
          const x = B.pipe(m);
          s.shot(out, x.b, t, v, x.r, pn, W ? 0.45 : 0, 0.1);
        }
      };
    // pára uteče jednou za čas, vždycky na osminu
    if (!W)
      for (let b = r.int(0, 1); b < bars; b += r.int(1, 3)) {
        const v = r.int(0, 3),
          pn = r.f(-0.7, 0.7),
          q = r.f(0.85, 1.15);
        P.add(b * bar + r.pick([6, 10, 14]), t => {
          if (this.on(0) && B.ok('fx steam ' + v)) s.shot(L.steam, B.fx('steam', v), t, 1, q, pn);
        });
      }
    // stroje jsou pravidelné: rytmus se vybere jednou na celý díl
    const lis = T(r.pick(['X.......X.......', 'X.....o.X.......', 'X.......X.....o.'])),
      maly = T(r.pick(['....o.......o...', '......o.......o.'])),
      pas = T(r.pick(['xo..xo..xo..xo..', 'xo..xo..xo.oxo..', 'x.o.xo..x.o.xo..'])),
      kov = r
        .pick([
          [3, 6, 11, 14],
          [2, 6, 10, 13],
          [3, 6, 10, 14]
        ])
        .map(q => doTaktu(q, K))
        .filter(q => q >= 0),
      sh = r.pick([
        [0, 1, 2, 3, 4, 3, 2, 1],
        [0, 2, 1, 3, 2, 4, 3, 1]
      ]);
    const bas = r.pick([
        [
          [0, 0, 3],
          [3, 0, 2],
          [6, 12, 2],
          [8, 0, 3],
          [11, 0, 2],
          [14, 7, 2]
        ],
        [
          [0, 0, 2],
          [2, 0, 1],
          [3, 0, 2],
          [6, 12, 2],
          [8, 0, 2],
          [11, 0, 2],
          [14, 12, 1]
        ]
      ]),
      kop = T(r.pick(['X.....x.X.......', 'X.....x.X.x.....', 'X.......X.....x.']));
    for (let b = 0; b < bars; b++) {
      const a = b * bar,
        end = b % 8 === 7;
      P.add(a, t => this.spin(t));
      P.pat(a, lis, D('press', 'press', 0.5, 1), 'press');
      P.pat(a, maly, D('press', 'pressS', 0.4, 1, -0.35));
      P.pat(a, pas, tick(1, 0.4), 'belt');
      if (!W) P.pat(a, T('..x...x...x...x.'), tick(5, -0.5));
      kov.forEach((q, i) => {
        const c = at(a + q);
        if (!c) return;
        const x = c.a[[2, 4, 1, 3][(i + b) % 4]] + (W ? -12 : i % 2 ? 0 : 12),
          m = x > 91 ? x - 12 : x,
          v = i % 2 ? 0.5 : 0.75;
        P.add(
          a + q,
          t => {
            if (this.on(2)) pipe(L.pipe, m, t, v, i % 2 ? 0.5 : -0.45);
          },
          'pipe',
          [m],
          2
        );
      });
      for (const [q0, n, d] of bas) {
        const q = doTaktu(q0, K),
          c = q < 0 ? null : at(a + q);
        if (!c) continue;
        const m = c.b + (n === 7 ? kvinta(c) : n);
        P.add(
          a + q,
          t => {
            if (this.on(2) && (n || !this.own))
              s.note(this.bd, 'bass', m, t, d * s.sd * 0.85, q0 % 8 ? 0.22 : 0.27, { cut: 330, env: 2.4, fd: 0.08, sus: 0.62, rel: 0.04 });
          },
          'fbass',
          [m],
          d
        );
      }
      // orchestr: bicí automat a arpeggio
      const kd = D('fkit', 'kick', 0.42, 3),
        kop1: Hit = (t, v) => {
          kd(t, v);
          if (this.on(3)) duck(this.bd.gain, t, 0.5);
        };
      P.pat(a, o.calm ? T('X.......x.......') : kop, kop1, 'kick');
      if (!o.calm || end)
        P.pat(
          a,
          T(end ? (o.calm ? '..........x.xxXX' : '....X.......X.xX') : '....X.......X...'),
          D('fkit', W ? 'snareS' : 'snare', 0.32, 3),
          'snare'
        );
      if (!W) {
        P.pat(a, T(o.calm ? 'o...o...o...o...' : 'x.o.x.o.x.o.x.oo'), D('fkit', 'hat', 0.6, 3, 0.18));
        if (!b) P.pat(a, 'X', D('fkit', 'crash', o.calm ? 0.25 : 0.4, 3, 0.1));
        for (let i = 0; i < bar; i++) {
          const c = at(a + i);
          if (!c) continue;
          const m = c.a[sh[i % 8]] + (o.calm ? 12 : 0),
            v = (i % 3 ? 0.11 : 0.16) * r.f(0.9, 1.1) * (o.calm ? 0.85 : 1);
          P.add(
            a + i,
            t => {
              if (!this.on(3) || !B.near('pluck', m, 3)) return;
              const x = B.pluck(m);
              s.shot(this.ai, x.b, t, v, x.r);
            },
            'farp',
            [m],
            1
          );
        }
      }
    }
    if (!W)
      for (const { c, s: q, l } of cells)
        P.add(q, t => (this.on(3) ? this.str.chord(this.str.can(c.p.slice(-3)), t, 0.05, 0.9, 1.2) : this.str.off(t)), 'fstr', c.p.slice(-3), l);
    if (lead)
      if (o.ring)
        for (const n of lead.n)
          P.add(
            n.s,
            t => {
              if (this.on(3)) pipe(this.ld, n.m, t, n.d > 4 ? 0.5 : 0.38);
            },
            'flead',
            [n.m],
            n.d
          );
      else if (K.id === 'sever')
        s.phrases(
          P.ev,
          lead,
          P.at,
          (p, t) => {
            if (this.on(3)) s.sing(this.ld, p, t + 0.012, 0.075, { cut: 2300, w2: 'bright/2', vib: 14 });
          },
          'flead'
        );
      else s.hraj(P.ev, lead, P.at, K.hlas[0], this.ld, 0.075, { kdy: () => this.on(3), k: 'flead', late: 0.012, cut: 1.2 });
    if (low)
      s.phrases(
        P.ev,
        low,
        P.at,
        (p, t) => {
          if (this.on(3)) s.sing(this.ld, p, t + 0.02, W ? 0.075 : 0.05, { cut: 1500, vib: 10, a: 0.09, one: true });
        },
        'flow'
      );
    for (const n of zv?.n || [])
      P.add(
        n.s,
        t => {
          if (this.on(3) && B.near('bell', n.m, 3)) {
            const x = B.bell(n.m);
            s.shot(this.ld, x.b, t, 0.2, x.r);
          }
        },
        'fbell',
        [n.m],
        n.d
      );
  }
}

// ————————————————————————————————————————————————————————————— domov: vrstvy podle rozsvícených oken
/** Pořadí dílů: písmeno = díl (- mezihra), číslo = kdo vede (0 nikdo, 1 první hlas kraje, 2 druhý, 3 drnkání), h = dvojhlas, s = sbor, r = řídce bez bicích. */
const FORMY = [
  'A1 B1 A1h M1',
  'K1 A2 B1s M1h',
  'A3r M1 K1h B1',
  '-r A1h B2 K1s',
  'M1 K2 A1s B1h',
  'B3r A1 M1h K1',
  'A2 B1h -r M1s',
  'K1h A1 M2 B1s',
  'M3r B1 K1 A1h',
  'A1s M1h B2 -r'
];
/** Místní kapela: témata kraje na jeho nástroje. Doma je z ní jedna sloka písně (domov.ts), na cestě hraje celou dobu. */
export class Kapela extends Scn {
  mizi = 'lead drums arp sbor bass,flead,fkit,fstr pad,press,belt,pipe,fbass dyn';
  pad: Pad;
  sbor: Pad;
  pf;
  af;
  bassD: GainNode;
  lead: GainNode;
  ep: GainNode;
  on: Record<string, boolean> = {};
  base: Record<string, number>;
  fac: Works;
  uz = new Map<Utr, number>();
  /** `i` = které tempo z tabulky kraje (0 doma, 5 na cestě). Ozvěny se ladí podle tempa, proto se musí znát hned. */
  constructor(e: Engine, p: Par, i = 0, bpm = e.kr.bpm[i]) {
    super(e, p, bpm, (i ? 0.55 : 0.7) * dor(e, i && 6));
    const K = this.K;
    this.swing = K.sw ?? 0.12;
    this.pick = 4;
    const L = this.desk({
        pad: [0.62, 0.4],
        sbor: [0.5, 0.6],
        bass: [0.56, 0],
        arp: [0.86, 0.4],
        drums: [0.5, 0.12],
        lead: [0.34, 0.5],
        hiss: [0.06, 0]
      }),
      d3 = this.sd * 3;
    this.base = Object.fromEntries(Object.entries(L).map(([k, g]) => [k, g.gain.value]));
    for (const k in L) L[k as keyof typeof L].gain.value = 0;
    this.pf = this.lp24(420, 0.9);
    this.pf.out.connect(this.chorus(L.pad, { wet: 0.8, dry: 0.8, f: 0.32 }));
    this.pad = new Pad(this, this.pf.in, K.pad);
    this.sbor = new Pad(this, L.sbor, K.sbor || 'choir');
    this.lfo(0.05, [this.pf.det[0], 320], [this.pf.det[1], 320]);
    this.bassD = e.g();
    this.bassD.connect(L.bass);
    this.ep = e.g();
    this.af = this.lp24(K.arp[0] === 'ep' ? 1900 : 3400, 0.8);
    this.ep.connect(this.af.in);
    this.af.out.connect(L.arp);
    this.af.out.connect(this.echo(L.arp, d3, 0.36, 0.68, 1900));
    this.lead = e.g();
    this.lead.connect(L.lead);
    this.lead.connect(this.echo(L.lead, d3, 0.32, 0.26, 1800, 420));
    this.fac = new Works(this, true);
  }
  begin(t: number) {
    this.loop(this.bus.hiss, this.e.bank.hiss(), t, 0.92, 1.1);
  }
  update() {
    const w = this.p.windows,
      t = this.c.currentTime,
      set = (n: string, v: number) => {
        this.on[n] = v > 0;
        this.to(this.bus[n].gain, v * this.base[n], 1.1, t);
      };
    set('pad', w ? (w > 2 ? 1 : 1.25) : 0.7);
    set('sbor', w ? 1 : 0.6);
    set('hiss', 1);
    set('bass', w > 1 ? 1 : 0);
    this.fac.own = w > 1;
    set('arp', w > 2 ? (w > 3 ? 1 : 0.75) : 0);
    set('drums', w > 4 ? (w > 6 ? 1 : 0.8) : 0);
    set('lead', w > 7 ? 1 : 0);
    this.pf.set((w ? 560 + Math.min(w, 14) * 45 : 300) * (this.p.night ? 0.85 : 1), 2, t);
    this.fac.set(this.p.factory, this.p.night);
  }
  plan(k: number) {
    const F = this.K.forma || FORMY,
      P = new Plan('domov' + k + this.K.id);
    F[k % F.length].split(' ').forEach((x, j) => {
      P.at = j * 8 * this.K.bar;
      this.dil(P, x, 'domov' + k + j);
    });
    return { len: 32 * this.K.bar, ev: P.ev };
  }
  /** Osm taktů od `P.at`. */
  dil(P: Plan, x: string, id: string) {
    const { K } = this,
      { bar, D, hlas } = K,
      [a1, posun, a2] = K.arp,
      r = P.r,
      mez = x[0] === '-',
      kdo = mez ? 0 : +x[1],
      has = (z: string) => x.includes(z),
      d = D[mez ? 'A' : x[0]],
      ref = x[0] === 'B',
      cells = cely(d.ch, bar),
      at = celek(cells);
    for (const { c, s, l } of cells) P.add(s, t => this.pad.chord(c.p, t, 0.21, 0.7, 1.1), 'pad', c.p, l);
    for (const { c, s, l } of cells)
      P.add(s, t => this.sbor.chord(has('s') || mez ? c.p.slice(-3) : [], t, 0.13, 1.5, 2), has('s') ? 'sbor' : undefined, c.p.slice(-3), l);
    // bas: figura kraje, na konci taktu občas nakročí k dalšímu akordu
    for (let b = 0; b < 8; b++) {
      const C = cells.filter(c => c.s >= b * bar && c.s < (b + 1) * bar),
        f = C.length > 1 ? (bar === 16 ? [[0, 0, 5], [6, 0, 2]] : [[0, 0, 5]]) : r.pick(K.bas), // prettier-ignore
        dal = d.ch[(b + 1) % 8][0];
      for (const { c, s } of C)
        for (const [i, o, n] of f) {
          const m = i >= bar - 4 && dal.b !== c.b && r.ch(0.3) ? nakrok(K, c.b, dal.b) : c.b + (o === 7 ? kvinta(c) : o);
          P.add(
            s + i,
            t => {
              if (this.on.bass)
                this.note(this.bassD, 'bass', m, t, n * this.sd * 0.9, i ? 0.23 : 0.28, {
                  cut: 250,
                  env: 1.9,
                  fd: 0.1,
                  a: 0.012,
                  sus: 0.7,
                  dec: 0.4,
                  rel: 0.06
                });
            },
            'bass',
            [m],
            n
          );
        }
    }
    // drnkání: když vede melodii, doprovod převezme druhý nástroj
    const sh = figura(r.pick(K.figura)),
      n1 = kdo === 3 ? a2 : a1,
      up = kdo === 3 ? (n1 === 'led' ? 12 : 0) : posun;
    for (let b = 0; b < 8; b++)
      sh.forEach((q, i) => {
        if (i >= bar || (has('r') && i % 4 && r.ch(0.4))) return;
        q.forEach((y, h) => {
          const c = at(b * bar + i),
            m = c.a[y % c.a.length] + up,
            v = (i % 8 ? 0.13 : 0.17) * (n1 === a1 ? K.arp[3] || 1 : 1) * r.f(0.85, 1.1) * (q.length > 1 ? 0.75 : 1),
            late = r.f(0, 0.012) + h * 0.014;
          P.add(
            b * bar + i,
            t => {
              if (this.on.arp) this.drnk(this.ep, n1, m, t + late, v, i % 4 ? 0.2 : -0.2, this.sd * (n1 === 'ep' ? 4 : 6), 0.18);
            },
            'arp',
            [m],
            2
          );
        });
      });
    const o = { kdy: () => this.on.lead, k: 'lead', cut: ref ? 1.13 : 0.9 };
    if (mez)
      // mezihra: drnkání si vzpomene na dva útržky, druhý hlas odpoví
      for (const [q, n] of [
        [1, a1],
        [5, hlas[1]]
      ] as [number, string][]) {
        const { f } = vyber(r, utrzky(K), q * bar, cells, this.uz);
        this.hraj(P.ev, f, P.at + q * bar, n, this.lead, 0.11, o);
      }
    else if (kdo) {
      const n = kdo === 3 ? a1 : hlas[kdo - 1],
        tr = this.poloha(d.lead, n);
      this.hraj(P.ev, d.lead, P.at, n, this.lead, (ref ? 0.13 : 0.14) * klidne(n), { ...o, abs: tr });
      if (has('h'))
        this.hraj(P.ev, podhlas(d.lead, d.ch, bar), P.at, hlas[kdo === 1 ? 1 : 0], this.lead, 0.075, { ...o, abs: tr, late: 0.018, k: 'lead2' });
    }
    const D2 =
        (n: Drum, g: number, pan = 0, rt = 1): Hit =>
        (t, v) => {
          if (this.on.drums) this.drum(this.bus.drums, n, t, g * v * r.f(0.92, 1.06), rt, pan);
        },
      hit = (n: Drum, g: number, pan: number, rt: number): Hit => {
        const f = D2(n, g, pan, rt);
        return n !== 'kickS'
          ? f
          : (t, v) => {
              f(t, v);
              if (this.on.drums) duck(this.bassD.gain, t, 0.5);
            };
      };
    for (let b = 0; b < 8; b++) {
      const s = b * bar;
      if (has('r') && b < 6) continue;
      bici(P, s, K.bic, K, hit, ref ? ['rim', 'snareS'] : []);
      if (ref) P.pat(s, takt('....X.......X...', K), D2('snareS', K.id === 'sever' ? 0.5 : 0.34), 'snare');
      if (b === 7) P.pat(s, takt('.............ox.', K), D2('tomL', 0.3, 0.2));
    }
    const i = K.id === 'sever' ? 'AMBE'.indexOf(x[0]) : -1,
      lo = podhlas(d.lead, d.ch, bar);
    this.fac.plan(P, id, cells, 8, { low: S.WORKS.home[i] || { ...lo, n: lo.n.map(y => ({ ...y, m: y.m - 12 })) } });
  }
}

// ————————————————————————————————————————————————————————————— ulice: řídko, vítr, útržky z dálky; jak se město rozsvěcí, přibývá tepla
export class Street extends Scn {
  mizi = 'okna,podpis,ozd,flead,farp far,fbell,fstr tick,fkit tep,ten,pipe,belt choir,fbass,press pad,steam sub,pulse,hiss,dyn';
  pad: Pad;
  tep: Pad;
  choir: Pad;
  ten: Pad;
  pf;
  wf: BiquadFilterNode;
  wh: BiquadFilterNode;
  nf: BiquadFilterNode;
  wg: GainNode;
  whg: GainNode;
  ng: GainNode;
  far: GainNode;
  /** Hudba z cizích oken: přes sklo a dvůr. */
  okno: AudioNode;
  fac: Works;
  uz = new Map<Utr, number>();
  /** 0 = pustá ulice, 1 = směna ve dne, 2 = noční směna. */
  shift = 0;
  /** Tmavá ulice v noci: skoro bez hudby, ať je slyšet, co se kde pohne. */
  tma = false;
  constructor(e: Engine, p: Par) {
    super(e, p, e.kr.bpm[1], 0.86 * dor(e, 1));
    const K = this.K,
      L = this.desk({
        pad: [0.52, 0.5],
        tep: [0, 0.5],
        choir: [0.7, 0.8],
        sub: [0.5, 0],
        far: [0.26, 1.3],
        ozd: [0.62, 0.9],
        podpis: [0.5, 0.8],
        okna: [0.5, 0.35],
        tick: [0.55, 0.8],
        wind: [0.6, 0.1],
        snow: [0, 0],
        pulse: [0, 0.08],
        ten: [0, 0.8],
        hiss: [0.03, 0]
      });
    this.pf = this.lp24(900, 0.8);
    this.pf.out.connect(L.pad);
    this.pad = new Pad(this, this.pf.in, K.id === 'sever' ? 'cold' : K.pad);
    this.lfo(0.037, [this.pf.det[0], 500], [this.pf.det[1], 500]);
    const tf = e.flt('lowpass', 1500, 0.7);
    tf.connect(L.tep);
    this.tep = new Pad(this, tf, K.pad === 'warm' ? 'str' : 'warm');
    this.choir = new Pad(this, L.choir, K.sbor || 'choir');
    this.ten = new Pad(this, L.ten, 'str');
    this.far = e.g();
    this.far.connect(L.far);
    this.far.connect(this.echo(L.far, this.sd * 3, 0.5, 1.2, 1800));
    const h = e.flt('highpass', 240, 0.7),
      sklo = e.flt('lowpass', 1050, 1.1);
    h.connect(sklo).connect(this.pan(0.45, L.okna));
    this.okno = h;
    this.wf = e.flt('bandpass', 420, 0.55);
    this.wh = e.flt('bandpass', 820, 11);
    this.wg = e.g(0.3);
    this.whg = e.g(0.1);
    this.wf.connect(this.wg).connect(L.wind);
    this.wh.connect(this.whg).connect(L.wind);
    this.nf = e.flt('bandpass', 4200, 0.5);
    this.ng = e.g(0.4);
    this.nf.connect(this.ng).connect(L.snow);
    this.fac = new Works(this);
    this.swing = K.sw || 0;
    this.shift = this.want;
    this.tma = this.potme;
    this.pick = 4;
  }
  private get potme() {
    return this.p.night && this.svit <= 0.4 && !this.want;
  }
  /** Od šesti desetin vede skladbu továrna (s malou vůlí, ať to na hraně nepřeskakuje). */
  get want() {
    return this.p.factory > (this.shift ? 0.5 : 0.56) ? (this.p.night ? 2 : 1) : 0;
  }
  /** Vánice: 0 do sněžení 0,5, pak roste k 1. */
  get gale() {
    return Math.max(0, this.p.snow - 0.5) * 2;
  }
  get svit() {
    return this.p.svit || 0;
  }
  begin(t: number) {
    const w = this.e.bank.wind();
    this.loop(this.wf, w, t, 1, 0.3);
    this.loop(this.wh, w, t, 0.83, 1.7);
    this.loop(this.nf, w, t, 1.27, 2.2);
    this.loop(this.bus.hiss, this.e.bank.hiss(), t, 1, 0.9);
  }
  update() {
    const { night, danger: d, snow } = this.p,
      q = this.svit,
      vt = this.K.vitr ?? 1,
      t = this.c.currentTime,
      set = (n: string, v: number, tau: number) => this.to(this.bus[n].gain, this.vol(n, v), tau, t),
      top = (night ? 560 : 1050) * (1 + 0.5 * q);
    this.pf.set(top, 1.5, t);
    const tm = this.potme;
    set('pad', (tm ? 0.3 : 0.52) * (1 - 0.2 * q), 2);
    set('tep', q * 0.5, 2);
    set('choir', (tm ? 0.4 : night ? 0.85 : 0.35) * (1 - 0.3 * q), 2);
    set('sub', tm ? 0.3 : 0.5, 2);
    set('snow', snow * 0.42, 1.5);
    set('wind', (0.55 * vt + snow * 0.35 + this.gale * 0.25) * (1 - 0.35 * q), 1.5);
    set('pulse', d * 0.5 + d * d * 0.3, 0.5);
    set('ten', Math.max(0, d - 0.4) * 1.5, 0.8);
    this.fac.set(this.p.factory, night);
    if (this.shift) this.pf.set(top * (1 + 0.7 * this.fac.lv[2]), 1.5, t);
    const w = this.want;
    if (tm !== this.tma) {
      this.tma = tm;
      if (w === this.shift) this.recut(4 * this.K.bar);
    }
    if (w !== this.shift) {
      const g = (w && this.shift ? 4 : 2) * this.K.bar;
      this.shift = w;
      this.recut(g);
    }
  }
  /** Smyčce napětí hrají, jen když se něco blíží; jinak by zbytečně stály výkon. */
  napeti(t: number) {
    const z = this.z0 > 65 ? this.z0 - 12 : this.z0,
      dev = this.K.sc.includes((z + 2) % 12) ? 26 : 24;
    if (this.p.danger > 0.3) this.ten.chord(this.p.night ? [z + 19, z + 20, z + dev] : [z + 19, z + dev], t, 0.035, 1, 2);
    else this.ten.off(t, 2);
  }
  /** Podpis kraje na začátku každého oblouku: jeho nástroje a věta z jeho písně, zblízka. Kdo zavře oči, do pár vteřin ví, kde je. V noci z něj zbudou tři tóny, před celým tématem jen brnknutí. */
  private podpis(P: Plan, cells: Cell[], jak: 'den' | 'noc' | 'tema') {
    const { K } = this,
      out = this.bus.podpis,
      [dr, up] = K.arp,
      hrej = (q: number, m: number, v: number) => P.add(q, t => cink(this, out, dr, m, t, v, 0.2), 'podpis', [m], 3);
    // znělka, kterou celá země zná z rádia, se v Moskvě rozléhá mezi domy
    if (K.id === 'moskva' && jak !== 'tema')
      for (const [d, m] of ZNELKA.slice(0, jak === 'noc' ? 3 : 6)) {
        const x = slozit(m + this.z0 - 62, 74, 88);
        P.add(2 + Math.round(d * 4), t => cinkot(this, out, x, t, jak === 'noc' ? 0.13 : 0.36), 'podpis', [x], 4);
      }
    const { f } = vyber(P.r, utrzky(K).filter(u => u.z !== 'M' && u.len <= 2.5 * K.bar), 2, cells, this.uz); // prettier-ignore
    if (jak === 'noc') {
      if (K.id !== 'moskva') for (const x of f.n.slice(0, 3)) hrej(4 + x.s * 1.5, x.m + up, 0.14);
      return;
    }
    cells[0].c.a.slice(0, 4).forEach((m, i) => hrej(i, m + up, 0.2 - i * 0.025));
    if (K.id !== 'moskva' && jak === 'den') this.hraj(P.ev, f, 2, K.hlas[0], out, 0.1, { k: 'podpis', cut: 0.85 });
  }
  plan(k: number) {
    if (this.shift) return this.work(k);
    if (this.tma) return this.noc(k);
    const { K } = this,
      { bar, D, hlas } = K,
      n = this.p.night,
      w = this.svit,
      sev = K.id === 'sever',
      P = new Plan('ulice' + k + (n ? 'n' : '') + K.id),
      r = P.r,
      // co chvíli přejde zdálky celé téma; rozsvíceným městem častěji
      tema = w > 0.4 ? k % 2 === 1 : k % 3 === 2,
      rad = (i: number) => {
        const g = K.ul[i];
        return g[((k + k / g.length) | 0) % g.length];
      },
      seq = rad(w > 0.66 ? 2 : n ? 1 : 0).slice();
    if (w > 0.25 && w <= 0.66) seq.splice(4, 4, ...rad(2).slice(4)); // druhá půle se rozsvítí dřív
    let cells: Cell[] = seq.map((c, i) => ({ c, s: i * 2 * bar, l: 2 * bar })),
      d = D.M;
    if (tema) {
      const T = sev ? (n && w < 0.4 ? 'EZAK' : 'MZBMA') : 'MAMBK';
      d = D[T[((k / 2) | 0) % T.length]];
      cells = [...cely(d.ch, bar), ...cells.slice(0, 4).map(x => ({ ...x, s: x.s + 8 * bar }))];
    }
    let p: Ch = null;
    cells.forEach(({ c, s, l }, i) => {
      const b = c.b < 34 ? c.b + 12 : c.b,
        rych = l < 2 * bar;
      P.add(
        s,
        t => {
          this.pad.chord(c.p, t, tema && rych ? 0.21 : 0.26, rych ? 1 : i ? 2.6 : 1.4, rych ? 1.6 : 3.4);
          this.choir.chord(c.p.slice(-2), t, 0.12, rych ? 1.6 : 3.5, rych ? 2 : 4);
          if (this.svit > 0.05) this.tep.chord(c.p.slice(1), t, 0.12, rych ? 1 : 2, rych ? 1.5 : 3);
          else this.tep.off(t, 3);
          this.napeti(t);
        },
        'pad',
        c.p,
        l
      );
      if (c !== p || r.ch(0.5))
        P.add(
          s,
          t =>
            this.note(this.bus.sub, 'soft', b, t, this.sd * l * 0.82, 0.16, {
              cut: 260,
              a: rych ? 0.12 : 0.5,
              sus: 0.7,
              dec: 2.5,
              rel: rych ? 0.3 : 0.8
            }),
          'bass',
          [b],
          l * 0.88
        );
      p = c;
    });
    this.podpis(P, cells, tema ? 'tema' : 'den');
    if (tema) this.okna(P, d, cells, k);
    // vzdálené útržky: jednou zvonek nebo drnknutí, jindy osamělý hlas, někdy na něj něco odpoví
    const zn = sev ? ['bell', 'bell', 'led'] : [K.arp[0], K.arp[0], K.arp[2]],
      F = utrzky(K),
      at = celek(cells);
    for (let b = tema ? 9 : 4; b < 15; b += r.int(3, 5)) {
      const q = b * bar + r.pick([0, 4, 8]),
        zv = r.ch(0.45),
        dol = n ? -12 : zv && r.ch(0.25) ? 12 : 0,
        { f } = vyber(r, F, q, cells, this.uz),
        pn = r.f(-0.6, 0.6);
      if (zv) {
        const i = r.pick(zn),
          tr = dol + (i === 'led' ? 12 : 0);
        for (const x of f.n) P.add(q + x.s, t => cink(this, this.far, i, x.m + tr, t, i === 'bell' ? 0.17 : 0.21, pn), 'far', [x.m + tr], x.d);
      } else {
        // čím víc krajů svítí, tím častěji je zdálky slyšet cizí nástroj
        const cizi = (this.p.kraje || []).filter(x => x !== K.id),
          h = cizi.length && r.ch(0.15 + 0.04 * cizi.length) ? kraj(r.pick(cizi)).hlas[0] : hlas[r.ch(0.7) ? 0 : 1];
        this.hraj(P.ev, f, q, h, this.far, 0.06, {
          k: 'far',
          cut: 0.72,
          abs: sev ? dol : this.poloha(f, h) + (n && this.poloha(f, h) >= 0 ? -12 : 0)
        });
        const z = q + f.len + r.pick([2, 4, 6]),
          c = at(z);
        if (c && r.ch(0.55) && z < 15.5 * bar) {
          const i = zn[0],
            g = r.pick([[3, 2, 1], [4, 2], [1, 2, 4], [2, 4, 3]]); // prettier-ignore
          g.forEach((y, j) => {
            const m = c.a[y % c.a.length] + (i === 'led' ? 12 : 0);
            P.add(z + j * 2, t => cink(this, this.far, i, m, t, 0.13 - j * 0.02, -pn), 'far', [m], 2);
          });
        }
      }
    }
    ozdoby(this, P, cells, 16, this.bus.ozd);
    // zvonky rozsvíceného města: každý má svůj práh, takže s přibývajícím světlem houstnou samy
    for (let i = 0; i < 40; i++) {
      const q = r.int(0, 8 * bar - 1) * 2,
        prah = 0.08 + (i / 40) * 0.9,
        c = at(q),
        m = c.a[r.int(1, c.a.length - 1)] + (sev || r.ch(0.4) ? 12 : 0),
        pn = r.f(-0.7, 0.7),
        v = r.f(0.05, 0.1),
        j = i % 3 ? 'bell' : sev ? 'led' : 'bell';
      P.add(q, t => {
        if (this.svit > prah) cink(this, this.far, j, m > 91 ? m - 12 : m, t, v * 1.6, pn);
      });
    }
    for (let i = 0; i < 16; i++) {
      if (i % 2 === 0 && (sev || r.ch(0.55)))
        P.pat(i * bar, takt(r.pick(['x...............', 'x.......o.......', 'x...........o...']), K), (t, v) =>
          this.drum(this.bus.tick, 'heart', t, 0.34 * v)
        );
      if (sev && r.ch(0.35)) P.pat(i * 16, '........o.......', (t, v) => this.drum(this.bus.tick, 'rim', t, 0.16 * v, 0.8, 0.4));
      this.air(P, i);
    }
    this.fac.plan(
      P,
      'ulice' + k,
      cells.map(x => ({ ...x, c: x.c.a.length < 5 || sev ? five(x.c) : x.c })),
      16
    );
    return { len: 16 * bar, ev: P.ev };
  }
  /** Noc bez světel: dlouho nic, jeden držený tón, tři čtyři noty motivu a zase nic. */
  private noc(k: number) {
    const { K } = this,
      { bar } = K,
      P = new Plan('noc' + k + K.id),
      r = P.r,
      g = K.ul[1],
      seq = g[k % g.length],
      cells: Cell[] = seq.map((c, i) => ({ c, s: i * 2 * bar, l: 2 * bar })),
      zni = r.pick([[0, 5], [2, 6], [1, 5]]); // prettier-ignore
    cells.forEach(({ c, s, l }, i) => {
      const hr = zni.includes(i),
        b = c.b < 34 ? c.b + 12 : c.b;
      P.add(s, t => {
        // z akordu zbyly dva tóny a mezi nimi prázdno
        this.pad.chord(hr ? c.p.slice(0, 2) : [], t, 0.26, 3.5, 7);
        this.choir.chord(hr && k % 2 ? c.p.slice(-1) : [], t, 0.1, 4, 7);
        this.tep.off(t, 3);
        this.napeti(t);
      }, 'pad', hr ? c.p.slice(0, 2) : [], l); // prettier-ignore
      if (hr) P.add(s, t => this.note(this.bus.sub, 'soft', b, t, this.sd * l * 0.9, 0.16, { cut: 200, a: 1.2, sus: 0.7, dec: 3, rel: 1.4 }), 'bass', [b], l); // prettier-ignore
    });
    const q = (zni[1] + 1) * 2 * bar + r.pick([0, 4]),
      { f } = vyber(r, utrzky(K), q, cells, this.uz, [0, -12]),
      pn = r.f(-0.7, 0.7),
      n = K.id === 'sever' || r.ch(0.5) ? 'bell' : K.arp[0];
    this.podpis(P, cells, 'noc');
    for (const x of f.n.slice(0, 4)) P.add(q + x.s * 1.5, t => cink(this, this.far, n, x.m, t, 0.13, pn), 'far', [x.m], x.d);
    for (let i = 0; i < 16; i++) this.air(P, i);
    this.fac.plan(P, 'noc' + k, cells.map(x => ({ ...x, c: x.c.a.length < 5 || K.id === 'sever' ? five(x.c) : x.c })), 16); // prettier-ignore
    return { len: 16 * bar, ev: P.ev };
  }
  /** Celé téma zdálky. V temném městě osamělý hlas, v rozsvíceném hraje někdo za oknem i s doprovodem. */
  okna(P: Plan, d: Dil, cells: Cell[], k: number) {
    const { K } = this,
      { bar, hlas } = K,
      r = P.r,
      h = hlas[((k / 3) | 0) % 2],
      l = d.lead,
      ven = () => this.svit <= 0.4,
      za = () => this.svit > 0.4,
      tr = this.poloha(l, h) - (this.p.night && this.poloha(l, h) >= 0 ? 12 : 0);
    this.hraj(P.ev, l, 0, h, this.far, 0.058, { k: 'far', cut: 0.72, kdy: ven, abs: tr });
    this.hraj(P.ev, l, 0, h, this.okno, 0.16, { k: 'okna', kdy: za });
    const i = /^(ep|kyt|bal|band|kant|d|pizz)/.test(K.arp[0]) ? K.arp[0] : 'ep',
      q = r.pick(K.doby.length === 4 ? [[4, 12], [4, 10, 14], [2, 6, 10, 14]] : K.doby.length === 3 ? [[4, 8]] : [[4, 10], [2, 4, 8, 10]]); // prettier-ignore
    for (const { c, s, l: len } of cells.filter(x => x.s < 8 * bar)) {
      const m = c.b < 36 ? c.b + 12 : c.b;
      P.add(s, t => za() && this.note(this.okno, 'bass', m, t, this.sd * 5, 0.2, { cut: 500, env: 1.6, sus: 0.5, rel: 0.08 }), 'bass', [m], 6);
      for (const o of q)
        if (o < len)
          c.a
            .slice(0, 3)
            .forEach((y, j) => P.add(s + o, t => za() && this.drnk(this.okno, i, y, t + j * 0.012, 0.13, 0, this.sd * 3, 0.06), 'okna', [y], 2));
    }
  }
  /** Vítr a tep nebezpečí v jednom taktu. */
  air(P: Plan, i: number) {
    const r = P.r,
      bar = this.K.bar;
    for (let j = 0; j < bar; j += 4) {
      const a = r(),
        b = r(),
        c = r(),
        g = r.ch(0.15),
        h = r.ch(0.4);
      P.add(i * bar + j, t => {
        const s = this.p.snow,
          G = this.gale;
        this.wf.frequency.setTargetAtTime(260 + a * a * 520 + s * 160 + G * 160, t, 1.1);
        const v = b * b * 0.5 + (g ? 0.35 : 0) + G * 0.22;
        this.wg.gain.setTargetAtTime(0.09 + v, t, 0.9);
        this.ng.gain.setTargetAtTime(0.25 + v * 1.1, t, 0.7);
        this.wh.frequency.setTargetAtTime(560 + c * 620, t, 1.3);
        this.whg.gain.setTargetAtTime(h ? 0.1 + s * 0.18 + G * 0.22 : 0.02 + G * 0.07, t, 1);
      });
    }
    for (let j = 0; j < bar; j += 2)
      P.add(i * bar + j, t => {
        const d = this.p.danger,
          a = this.K.doby.includes(j) && (j === 0 || j === bar / 2);
        if (d < 0.04) return;
        this.note(this.bus.pulse, 'bass', this.zb, t, this.sd * 1.1, a ? 0.3 : 0.19, { cut: 120 + d * 190, env: 1.6, fd: 0.06, sus: 0.5, rel: 0.05 });
        if (a && d > 0.5) {
          this.drum(this.bus.pulse, 'heart', t, 0.5);
          this.drum(this.bus.pulse, 'heart', t + 0.19, 0.3);
        }
      });
  }
  /** Směna: továrna vede. Ve dne motiv v dur, v noci původní v moll a o oktávu níž. Čtyři průchody: zpěv, stroje a střední díl, zpěv na trubky, stroje a střední díl. */
  work(k: number) {
    const { K } = this,
      { bar } = K,
      n = this.shift > 1,
      P = new Plan('smena' + k + (n ? 'n' : '') + K.id),
      r = P.r,
      F = utrzky(K);
    (k % 2 ? ['K', 'B'] : ['A', 'A2']).forEach((x, j) => {
      const d = smena(K, x, n),
        cells = cely(d.ch, bar);
      P.at = j * 8 * bar;
      for (const { c, s, l } of cells) {
        P.add(
          s,
          t => {
            this.pad.chord(c.p, t, 0.2, 0.8, 1.3);
            this.choir.off(t);
            this.tep.off(t);
            this.napeti(t);
          },
          'pad',
          c.p,
          l
        );
        // dokud nehraje celý orchestr, drží spodek hluboký tón a z dálky se ozývají útržky
        const b = c.b < 34 ? c.b + 12 : c.b;
        if (l === bar)
          P.add(s, t => {
            if (this.fac.lv[2] < 0.5)
              this.note(this.bus.sub, 'soft', b, t, this.sd * bar * 0.81, 0.16, { cut: 260, a: 0.3, sus: 0.7, dec: 2, rel: 0.5 });
          });
      }
      for (const q of [bar + r.pick([4, 8]), 5 * bar + r.pick([4, 8])]) {
        const { f } = vyber(r, F, q, cells, this.uz),
          pn = r.f(-0.6, 0.6);
        for (const y of f.n)
          P.add(q + y.s, t => {
            if (this.fac.lv[3] <= 0.25) cink(this, this.far, 'bell', y.m - (n ? 12 : 0), t, 0.17, pn);
          });
      }
      for (let i = 0; i < 8; i++) this.air(P, i);
      this.fac.plan(P, 'smena' + k + j + n, cells, 8, {
        lead: d.lead,
        low: x === 'A' && !j && k % 4 === 0 && !n ? undefined : d.low,
        bell: d.bell,
        tr: n ? -12 : 0,
        calm: x === 'K',
        ring: k % 4 === 2 && x === 'A'
      });
    });
    return { len: 16 * bar, ev: P.ev };
  }
}
/** Díly směny: Vorkuta má vlastní sazbu, ostatní kraje pracují se svými tématy (druhý hlas se dopočítá). */
const smena = (K: Kraj, x: string, n: boolean): { ch: Ch[][]; lead?: Line; low?: Line; bell?: Line } => {
  if (K.id === 'sever') {
    const T = S.TITLE,
      d = (n ? { A: T.A, A2: { ch: T.A2.ch, lead: T.A2.lead, low: T.A2h }, B: { ...T.B, low: T.Bh }, K: T.K } : S.WORKS)[x as 'A'] as any;
    return { ...d, ch: d.ch.map((b: CN[]) => b.map(c => S.C[c])) };
  }
  const d = K.D[x === 'A2' ? 'M' : x];
  return x === 'K'
    ? { ch: d.ch, bell: { ...d.lead, n: d.lead.n.filter(y => y.d > 3) } }
    : { ch: d.ch, lead: d.lead, low: podhlas(d.lead, d.ch, K.bar) };
};

// ————————————————————————————————————————————————————————————— uvnitř tmavého domu
export class House extends Scn {
  mizi = 'ozd,radio ten hum dr creak';
  srdce = true;
  dr: Pad;
  ten: Pad;
  rPad: Pad;
  df;
  rIn: AudioNode;
  rg: GainNode;
  uz = new Map<Utr, number>();
  constructor(e: Engine, p: Par) {
    super(e, p, 60 + (e.kr.bpm[1] - 70) * 0.35, 1.05 * dor(e, 2));
    const L = this.desk({
      drone: [0.62, 0.4],
      hum: [0.1, 0.12],
      creak: [0.75, 1.2],
      heart: [0, 0.1],
      ten: [0, 1],
      radio: [0.115, 0.5],
      ozd: [0.2, 2]
    });
    this.df = this.lp24(260, 1);
    this.df.out.connect(L.drone);
    this.dr = new Pad(this, this.df.in, 'cold');
    this.lfo(0.029, [this.df.det[0], 600], [this.df.det[1], 600]);
    this.ten = new Pad(this, L.ten, 'str');
    // rádio za zdí: úzké pásmo, rozjetá páska, slabý šum
    const h = e.flt('highpass', 430, 0.9),
      pk = e.flt('peaking', 900, 1.4, 7),
      l = e.flt('lowpass', 1500, 1.1),
      d = this.c.createDelay(0.1),
      st = e.g(0.02);
    d.delayTime.value = 0.03;
    this.lfo(0.41, [d.delayTime, 0.0042]);
    this.rg = e.g(0);
    h.connect(pk).connect(l).connect(d).connect(this.rg).connect(L.radio);
    this.rIn = h;
    this.rPad = new Pad(this, h, 'reed');
    st.connect(h);
    this.loop(st, e.bank.hiss(), this.c.currentTime + 0.05, 0.7, 0.5);
  }
  begin(t: number) {
    this.loop(this.bus.hum, this.e.bank.hum(), t);
  }
  update() {
    const d = this.p.danger,
      t = this.c.currentTime,
      set = (n: string, v: number, tau: number) => this.to(this.bus[n].gain, this.vol(n, v), tau, t);
    this.df.set(230 + d * 420, 1, t);
    set('ten', d * d * 0.9, 0.7);
    set('heart', Math.max(0, d - 0.15) * 0.6, 0.5);
    set('hum', 0.1 + d * 0.1, 0.8);
  }
  plan(k: number) {
    const { K } = this,
      { bar, D } = K,
      sev = K.id === 'sever',
      P = new Plan('dum' + k + K.id),
      r = P.r,
      cel = 16 * bar,
      z = this.zb,
      y = this.z0 > 65 ? this.z0 - 12 : this.z0,
      dur = K.sc.includes((K.t + 4) % 12) && !K.sc.includes((K.t + 3) % 12);
    // prodleva na základu, nad ní se vždycky něco o půltón otře
    const cells: Cell[] = [
      [0, 7, 12],
      [0, 8, 12],
      [0, 7, dur ? 16 : 15],
      [0, 6, 12]
    ].map((c, i) => ({ c: { b: z, p: c.map(q => z + q), a: [0, 7, 12, dur ? 16 : 15, 19].map(q => y + q) }, s: i * 4 * bar, l: 4 * bar }));
    cells.forEach(({ c, s, l }, i) =>
      P.add(
        s,
        t => {
          this.dr.chord(c.p, t, 0.3, i || k ? 5 : 2.5, 5);
          if (this.p.danger > 0.12)
            this.ten.chord(
              (i % 2 ? [20, 21, 27] : [19, 20, 26]).map(q => y + q),
              t,
              0.06,
              2,
              3
            );
          else this.ten.off(t, 3);
        },
        'pad',
        c.p,
        l
      )
    );
    // dvakrát za průchod zahraje kousek písně, jinak ticho
    // nejdřív brzy, ať je poznat, kde dům stojí; podruhé si dá na čas
    const p = k ? r.pick([0, 2 * bar]) : -bar / 2,
      konec = (4 * bar * 15) / 16,
      song = (at: number, x: string) => {
        const l = x === 'A' && sev ? S.TITLE.A.lead : D[x].lead,
          pul = r.ch(0.35) && k > 1 ? 4 * bar : 0; // jednou začátek, jindy druhá půle písně
        P.add(at - 6, t => this.rg.gain.setTargetAtTime(0.5, t, 1.2));
        P.add(at + 4 * bar - 2, t => {
          this.rg.gain.setTargetAtTime(0, t, 1.4);
          this.rPad.off(t, 2);
        });
        const u = { n: l.n.filter(n => n.s >= pul - 4 && n.s < pul + konec).map(n => ({ ...n, s: n.s - pul })), len: 4 * bar };
        if (sev)
          this.phrases(P.ev, u, at, (q, t) => this.sing(this.rIn, q, t, 0.3, { cut: 2600, w: 'bright/2', vib: 22, det: 9, glide: 0.06 }), 'radio');
        else this.hraj(P.ev, u, at, K.hlas[k % 3 === 2 ? 1 : 0], this.rIn, 0.3, { k: 'radio' });
        D[x].ch.slice(pul / bar, pul / bar + 4).forEach((b, i) => P.add(at + i * bar, t => this.rPad.chord(b[0].p.slice(1, 4), t, 0.09, 0.3, 0.5)));
      };
    const T = sev ? 'ABAEZKMB' : 'ABMKABKM';
    song(p + bar, T[(k * 2) % 8]);
    song(p + 9 * bar, T[(k * 2 + 1 + ((k / 4) | 0)) % 8]);
    // vzpomínka ze tmy: tři čtyři tóny, skoro neslyšně
    for (const q of [r.int(0, bar - 1), 8 * bar - r.int(0, bar - 1)])
      if (r.ch(0.7)) {
        const { f } = vyber(r, utrzky(K), q, cells, this.uz, [0, -12]),
          i = sev || r.ch(0.4) ? (r.ch(0.5) ? 'led' : 'bell') : K.arp[0],
          pn = r.f(-0.7, 0.7);
        for (const x of f.n.slice(0, 4)) P.add(q + x.s * 1.5, t => cink(this, this.bus.ozd, i, x.m, t, 0.24, pn), 'far', [x.m], x.d);
      }
    if (!sev) ozdoby(this, P, cells, 16, this.bus.ozd, 1, 0.4);
    for (let i = r.int(10, 40); i < cel - 6; i += r.int(38, 90)) {
      const v = r.int(0, 7),
        n = r.pick(['creak', 'creak', 'thud', 'drip']),
        q = r.f(-0.8, 0.8),
        g = r.f(0.4, 0.8),
        rt = r.f(0.8, 1.1);
      P.add(i, t => this.shot(this.bus.creak, this.e.bank.fx(n, v), t, g, rt, q));
    }
    for (let i = r.int(5, 20); i < cel - 6; i += r.int(20, 60))
      P.add(i, t => {
        const g = this.bus.hum.gain,
          b = this.vol('hum', 0.1 + this.p.danger * 0.1);
        g.setTargetAtTime(b * 0.3, t, 0.01);
        g.setTargetAtTime(b * 1.2, t + 0.09, 0.01);
        g.setTargetAtTime(b * 0.4, t + 0.16, 0.01);
        g.setTargetAtTime(b, t + 0.26, 0.05);
      });
    for (let i = 0; i < cel; i += 4)
      P.add(i, t => {
        const d = this.p.danger,
          h = (o: number, v: number) => this.drum(this.bus.heart, 'heart', t + o, v);
        if (d < 0.16) return;
        h(0, 0.9);
        h(0.24, 0.55);
        if (d > 0.7) {
          h(0.5, 0.7);
          h(0.74, 0.45);
        }
      });
    return { len: cel, ev: P.ev };
  }
}

// ————————————————————————————————————————————————————————————— boj: studená vlna; pán kraje přijde pomaleji a těžší nohou
/** Bicí boje podle taktu (počet těžkých dob): kopák, malý, přechod, činel, tomy a poloviční tempo pána kraje. */
const RYT: Record<number, { kick: string[]; sn: string; fil: string; hat: string; tom: string; sef: [string[], string, string[], string] }> = {
  4: {
    kick: ['X.......X.X.....', 'X.....X...X.....', 'X.......X.X...x.'],
    sn: '....X.......X...',
    fil: '....X.......xoxX',
    hat: 'X.x.X.x.X.x.X.x.',
    tom: 'x..x..x.x..x..x.',
    sef: [
      ['X.....X...x.....', 'X..x......X.....', 'X.....X.....x...'],
      '........X.......',
      ['X..x..X.....x.x.', 'X.....X..x..X...', 'X.x...X.x...X.xx'],
      'X.......x.......'
    ]
  },
  3: {
    kick: ['X...........', 'X.....x.....', 'X.........x.'],
    sn: '....X...X...',
    fil: '....X...xoxX',
    hat: 'X.x.X.x.X.x.',
    tom: 'x..x..x.x.x.',
    sef: [['X.....x.....', 'X...x.......', 'X.......x...'], '........X...', ['X..x..x...x.', 'X...x...x.x.', 'X.xx..x.....'], 'X...........']
  },
  2: {
    kick: ['X...x.......', 'X.......x...', 'X...x...x...'],
    sn: '......X.....',
    fil: '......X..xxX',
    hat: 'X.x.x.X.x.x.',
    tom: 'x.xx..x.xx..',
    sef: [['X.......x...', 'X...x.......', 'X.....x...x.'], '......X.....', ['X..xx.....xx', 'X...x.X...x.', 'X.xx..X.xx..'], 'X.....x.....']
  }
};
/** V = hnací rif, N = rif a nad ním volání útržků, W = bojové téma, M = motiv hry, K a B = témata kraje v plném běhu, S = téma pána kraje, I = jeho příchod. */
const BOJE = ['VWNM', 'NWVK', 'WVMN', 'KNVW', 'VMNW', 'NBWV', 'MVNW', 'WKVN'],
  BOJE_SEF = ['SVWS', 'NSKS', 'SWNS', 'VSMS', 'SNBS'];
/** Vorkuta má boj zapsaný ručně. */
const SB = (d: { ch: CN[][] }): Ch[][] =>
  d.ch.map(b => b.map(n => ({ b: S.C[n].b, p: [S.C[n].b + 12, ...tones(S.COMBAT.pad[n])], a: tones(S.COMBAT.arp[n]) })));
export class Combat extends Scn {
  srdce = true;
  str: Pad;
  sbor: Pad;
  sf;
  gi: GainNode;
  bd: GainNode;
  lead: GainNode;
  uz = new Map<Utr, number>();
  constructor(e: Engine, p: Par) {
    super(e, p, e.kr.bpm[3] * (p.sef ? 0.92 : 1), 0.68 * dor(e, 4) * (p.sef ? 0.86 : 1));
    const L = this.desk({
        bass: [0.95, 0],
        gtr: [1, 0.16],
        str: [0, 0.3],
        sbor: [0.75, 0.7],
        lead: [0.5, 0.25],
        kick: [0.5, 0],
        snare: [0.7, 0.07],
        hats: [3.2, 0.02],
        kraj: [0.8, 0.1],
        hot: [0, 0.08],
        fx: [0.9, 0.15]
      }),
      bh = e.flt('highpass', 260, 0.7);
    this.bd = e.g();
    this.bd.connect(L.bass);
    this.bd.connect(bh).connect(this.chorus(L.bass, { wet: 0.28, dry: 0, depth: 0.0011, f: 0.8 }));
    this.gi = e.g();
    this.gi.connect(this.chorus(L.gtr, { wet: 0.62, dry: 0.6, depth: 0.0021, f: 0.7, d: 0.011 }));
    this.gi.connect(this.echo(L.gtr, this.sd * 3, 0.28, 0.2, 2800));
    this.sf = this.lp24(1500, 0.8);
    this.sf.out.connect(L.str);
    this.str = new Pad(this, this.sf.in, 'str');
    this.sbor = new Pad(this, L.sbor, this.K.sbor === 'vox' || this.K.sbor === 'hum' ? 'vox' : 'choir');
    this.lead = e.g();
    this.lead.connect(L.lead);
    this.lead.connect(this.echo(L.lead, this.sd * 3, 0.3, 0.25));
  }
  update() {
    const d = this.p.danger,
      t = this.c.currentTime;
    this.to(this.bus.str.gain, this.vol('str', 0.8 + d * 1.5), 0.4, t);
    this.to(this.bus.hot.gain, this.vol('hot', Math.max(0, d - 0.25) * 2.4), 0.3, t);
    this.sf.set(1100 + d * 2300, 0.4, t);
  }
  plan(k: number) {
    const sef = !!this.p.sef,
      P = new Plan('boj' + k + this.K.id + (sef ? 's' : '')),
      F = sef ? BOJE_SEF : BOJE;
    let n = k;
    for (const x of (sef && this.fresh ? 'I' : '') + F[k % F.length]) {
      if (x === 'I') this.prichod(P);
      else this.dil(P, x, !P.at && this.fresh, x === 'S' ? n++ : k);
      P.at += (x === 'I' ? 4 : 8) * this.K.bar;
    }
    return { len: P.at, ev: P.ev };
  }
  private bas(P: Plan, s: number, m: number, v: number, d = 1.55, n = 2) {
    P.add(
      s,
      t =>
        this.note(this.bd, 'drive', m, t, this.sd * d, 0.27 * v, {
          cut: 420 + this.p.danger * 380,
          env: 3.2,
          fd: 0.045,
          sus: 0.6,
          dec: 0.09,
          rel: 0.018,
          q: 1
        }),
      'bass',
      [m],
      n
    );
  }
  private hit(l: string, n: Drum, g: number, pan = 0, rt = 1): Hit {
    return (t, v) => this.drum(this.bus[l], n, t, g * v, rt, pan);
  }
  /** Konec boje: místo vytracení jedna rána na základním tónu. Vrátí, jak dlouho doznívá. */
  zaver() {
    const t = this.utni(),
      z = this.zb,
      B = this.e.bank,
      buch = (n: Drum, v: number, r = 1) => B.ok('drum ' + n) && [this.exD, this.exW].forEach((o, i) => this.drum(o, n, t, v * (i ? 0.5 : 1), r));
    buch('kickD', 0.5);
    buch('tymp', 0.42);
    buch('crash', 0.1, 0.72);
    for (const [m, v, w] of [[z, 0.2, 'drive'], [z + 12, 0.07, 'bass'], [z + 19, 0.05, 'bass']] as [number, number, string][])
      for (const o of [this.exD, this.exW]) this.note(o, w, m, t, 0.5, v * (o === this.exD ? 1 : 0.6), { cut: 420, env: 2.4, fd: 0.3, a: 0.005, sus: 0.5, dec: 0.5, rel: 0.55 });
    return t - this.c.currentTime + 2.8;
  } // prettier-ignore
  /** Příchod pána kraje: čtyři takty, prodleva, kotle a první věta jeho tématu na žestě. */
  private prichod(P: Plan) {
    const { bar, D } = this.K,
      z = this.zb,
      f = D.S.lead.n.filter(n => n.s < 2 * bar);
    P.add(
      0,
      t => {
        this.sbor.chord([z + 12, z + 19, z + 24], t, 0.16, 5, 1.2, { swell: true });
        this.str.chord([z + 12, z + 19], t, 0.12, 3, 1);
        this.hit('fx', 'crash', 0.24, -0.1, 0.8)(t, 1);
        this.hit('fx', 'press', 0.7)(t, 1);
        this.note(this.bd, 'drive', z, t, this.sd * bar * 3.6, 0.2, { cut: 210, env: 2.2, fd: 0.5, a: 0.02, sus: 0.8, dec: 2, rel: 0.2 });
      },
      'pad',
      [z, z + 7],
      4 * bar
    );
    for (let b = 0; b < 4; b++) {
      P.pat(b * bar, takt(b < 3 ? 'X...........x.x.' : 'X...X...X.X.X.XX', this.K), this.hit('kraj', 'tymp', 0.7), 'kick');
      P.pat(b * bar, takt(b < 2 ? '........o.......' : 'x...x...x.x.x.xx', this.K), this.hit('kraj', 'tomL', 0.3, 0.2));
    }
    this.hraj(P.ev, { n: f, len: 2 * bar }, P.at + bar, 'zest', this.lead, 0.13, { cut: 0.8 });
    P.add(4 * bar - 2.4 / this.sd, t => this.hit('fx', 'swell', 0.34)(t, 1));
  }
  /** `n` = kolikátá obměna téhož dílu */
  private dil(P: Plan, x: string, prvni: boolean, n: number) {
    const { K } = this,
      { bar, D, hlas } = K,
      C = S.COMBAT,
      r = P.r,
      sev = K.id === 'sever',
      sef = !!this.p.sef,
      tezke = x === 'S',
      rif = x === 'V' || x === 'N',
      d = D[x === 'M' && sev ? 'E' : x],
      ch = rif ? (sev ? SB(C.V) : K.V) : sev && x === 'W' ? SB(C.W) : d.ch,
      cells = cely(ch, bar),
      at = celek(cells),
      lead = rif ? null : sev && x === 'W' ? C.W.lead : d.lead;
    // bas: ručně psaný, rif kraje, nebo osminy s nakročením; pod pánem kraje jen těžké kroky
    if (sev && (rif || x === 'W')) for (const n of (rif ? C.V : C.W).bass.n) this.bas(P, n.s, n.m, n.s % 8 === 0 ? 1 : n.s % 4 === 0 ? 0.9 : 0.8);
    else if (rif)
      for (let b = 0; b < 8; b++)
        for (const { s, d: n, k } of K.rif[b % 2]) {
          const c = at(b * bar + s),
            m = K.krok(c.b, k);
          this.bas(P, b * bar + s, m > 50 ? m - 12 : m, s === 0 ? 1 : s % 4 === 0 ? 0.9 : 0.78, n * 0.8, n);
        }
    else
      for (let b = 0; b < 8; b++) {
        const kr = tezke
          ? bar === 16
            ? [0, 3, 6, 8, 11, 14]
            : K.doby.length === 2
              ? [0, 4, 6, 10]
              : [0, 4, 8]
          : Array.from({ length: bar / 2 }, (_, i) => i * 2);
        kr.forEach((s, i) => {
          const c = at(b * bar + s),
            nx = ch[(b + 1) % 8][0].b,
            posl = i === kr.length - 1,
            m = posl && nx !== c.b ? nakrok(K, c.b, nx) : c.b;
          this.bas(P, b * bar + s, m, s === 0 ? 1 : s % 4 === 0 ? 0.88 : 0.78, tezke ? 2.2 : 1.55, tezke ? 3 : 2);
        });
      }
    // kytara, nebo struny kraje
    const str = /^(kyt|bal|band|dom|dut|kant|pizz)/.test(K.arp[0]) ? K.arp[0] : 'gtr',
      zes = str === 'gtr' ? 1 : 0.62,
      drn = (s: number, m: number, v: number) =>
        P.add(s, t => this.drnk(this.gi, str, m, t, v * zes, 0, this.sd * (str === 'gtr' ? 2 : 3), 0.028), 'gtr', [m], 2);
    if (sev && rif)
      C.V.gtr.n.forEach(n => {
        if (!prvni || n.s >= 32) drn(n.s, n.m, (n.s % 4 ? 0.34 : 0.44) * r.f(0.9, 1.08));
      });
    else {
      const f = rif
        ? r.pick([
            [3, 1, 4, 1, 3, 1, 4, 3],
            [4, 2, 3, 2, 4, 2, 3, 1],
            [3, 1, 2, 1, 4, 1, 3, 2]
          ])
        : r.pick([
            [0, 2, 3, 1, 4, 3, 2, 3],
            [0, 3, 2, 4, 1, 3, 2, 1],
            [1, 3, 0, 2, 4, 2, 3, 1]
          ]);
      for (let s = 0; s < 8 * bar; s += 2) {
        if ((prvni && s < 2 * bar) || (tezke && s % 4)) continue;
        const a = at(s).a;
        drn(s, a[f[((s % bar) / 2) % 8] % a.length], rif ? (s % 4 ? 0.34 : 0.44) * r.f(0.9, 1.08) : s % 4 ? 0.24 : 0.3);
      }
    }
    for (const { c, s, l } of cells) {
      const m = c.p.slice(-3);
      P.add(s, t => this.str.chord(m, t, 0.1, 0.12, 0.3), 'pad', m, l);
      P.add(s, t => this.sbor.chord(tezke || (sef && !rif) ? c.p.slice(-3) : [], t, tezke ? 0.17 : 0.1, 0.5, 0.9));
    }
    if (lead)
      if (sev && x === 'W')
        this.phrases(P.ev, lead, P.at, (p, t) =>
          this.sing(this.lead, p, t, 0.13, { cut: 2100, w: 'bright/2', vib: 16, det: 8, glide: 0.05, a: 0.02, rel: 0.07 })
        );
      else {
        const kdo = hlas[n % 3 === 2 ? 1 : 0],
          tr = this.poloha(lead, kdo),
          dva = podhlas(lead, d.ch, bar);
        this.hraj(P.ev, lead, P.at, kdo, this.lead, tezke ? 0.13 : 0.12, { cut: 1.25, abs: tr });
        // měkkým nástrojům přidá sílu syntezátor, pánovi kraje žestě: poprvé s melodií, podruhé druhým hlasem
        if (tezke) this.hraj(P.ev, n % 2 ? dva : lead, P.at, 'zest', this.lead, 0.1, { k: 'lead2', cut: 1.2 });
        else if (n % 2) this.hraj(P.ev, dva, P.at, 'jasny', this.lead, 0.06, { k: 'lead2', abs: tr });
        else if (!/^(synt|jasny|zest)$/.test(kdo)) this.hraj(P.ev, lead, P.at, 'jasny', this.lead, 0.055, { k: 'lead2', abs: tr });
      }
    if (x === 'N')
      for (const b of [1, 5]) {
        const q = b * bar,
          { f } = vyber(r, utrzky(K), q, cells, this.uz);
        this.hraj(P.ev, f, P.at + q, sev ? 'jasny' : hlas[1], this.lead, 0.11, { cut: 1.2 });
      }
    const G = RYT[K.doby.length],
      [sk, ss, st, sp] = G.sef,
      kop0 = r.pick(sk),
      tym = r.pick(st),
      kk = this.hit('kick', 'kickD', 0.66),
      kop: Hit = (t, v) => {
        kk(t, v);
        duck(this.bd.gain, t, 0.5, 0.045);
      },
      hot =
        (l: Hit): Hit =>
        (t, v) => {
          if (this.p.danger > 0.25) l(t, v);
        };
    for (let b = 0; b < 8; b++) {
      const s = b * bar,
        end = b === 7;
      if (tezke) {
        P.pat(s, b % 4 === 3 ? r.pick(sk) : kop0, kop, 'kick');
        P.pat(s, end ? G.fil : ss, this.hit('snare', 'snareD', 0.56, 0, 0.9), 'snare');
        P.pat(s, b % 4 === 3 ? r.pick(st) : tym, this.hit('kraj', 'tymp', 0.5), 'tymp');
        P.pat(s, sp, this.hit('fx', 'press', 0.42));
        P.pat(s, G.hat, this.hit('hats', 'hat', 0.13, 0.15), 'hat');
      } else {
        P.pat(s, end ? G.kick[0] : r.pick(G.kick), kop, 'kick');
        P.pat(s, end ? G.fil : G.sn, this.hit('snare', 'snareD', 0.5), 'snare');
        P.pat(s, G.hat, this.hit('hats', 'hat', 0.2, 0.15), 'hat');
        if (b % 4 === 3) P.pat(s, '.'.repeat(bar - 2) + 'X', this.hit('hats', 'hatO', 0.15, 0.15));
      }
      P.pat(s, '.o.o.o.o.o.o.o.o'.slice(0, bar), hot(this.hit('hot', 'hat', 0.3, -0.2)));
      P.pat(s, tezke ? ss : G.sn, hot(this.hit('hot', 'clap', 0.2, -0.1)));
      if (!rif) P.pat(s, G.tom, hot(this.hit('hot', 'tomL', 0.22, 0.2)));
      bici(P, s, K.boj, K, (n, g, pan, rt) => this.hit('kraj', n, g * (tezke ? 0.75 : 1), pan, rt));
      if (!b) P.pat(s, 'X', this.hit('fx', 'crash', 0.26, -0.1));
    }
  }
}

// ————————————————————————————————————————————————————————————— obchod: harmonika a bicí automat
export class Trade extends Scn {
  mizi = 'reed oom low drums bass';
  lad = 1; // hraje všude ve své tónině
  bd: GainNode;
  constructor(e: Engine, p: Par) {
    super(e, p, S.TRADE.bpm, 0.98);
    this.swing = 0.1;
    const L = this.desk({ hiss: [0.03, 0], bass: [0.75, 0], reed: [1.05, 0.16], low: [1.05, 0.14], oom: [2.1, 0.16], drums: [0.62, 0.06] });
    this.bd = e.g();
    this.bd.connect(L.bass);
  }
  begin(t: number) {
    this.loop(this.bus.hiss, this.e.bank.hiss(), t, 1, 0.2);
  }
  plan(k: number) {
    const T = S.TRADE,
      P = new Plan('trh' + k),
      r = P.r,
      L = this.bus,
      dr = /^(kyt|bal|band|kant|d|pizz)/.test(this.K.arp[0]) && this.K.id !== 'povolzi' ? this.K.arp[0] : '', // přiznávky drnká, co se v kraji drnká
      sing = (l: Line, out: AudioNode, v: number, pn: number, tag: string, ch?: string[]) => {
        for (const n of l.n) {
          const d = n.d * this.sd * (n.st ? 0.42 : 0.9),
            u = ch && under(n.m, T.ch[ch[n.s >> 4]] as Ch);
          P.add(
            n.s,
            t => {
              this.reed(out, n.m, t, d, v, pn);
              if (u) this.reed(out, u, t, d, v * 0.5, -pn);
            },
            tag,
            u ? [n.m, u] : [n.m],
            n.d
          );
        }
      };
    // druhý hlas pod melodií: nejbližší tón akordu aspoň o tercii níž
    const under = (m: number, c: Ch) => {
      for (let q = m - 3; q > m - 10; q--) if ([c.b, ...c.p].some(x => (x - q) % 12 === 0)) return q;
      return m - 12;
    };
    // smlouvání: vysoký hlas se ptá, nízký bručí; ve středním dílu se shodnou
    [0, 1, 2].forEach(j => {
      const B = j === 2;
      P.at = j * 128;
      if (B) sing(T.mid, L.reed, 0.24, 0.22, 'reed', T.Bp.split(' '));
      else {
        sing(T.hi, L.reed, 0.3, 0.35, 'reed');
        sing(T.lo, L.low, 0.34, -0.4, 'reedlow');
      }
      (B ? T.Bp : T.Ap).split(' ').forEach((c, i) => {
        const x = T.ch[c] as Ch,
          s = i * 16;
        for (const [o, m] of [
          [0, 0],
          [8, 7]
        ]) {
          const y = x.b + m > 45 ? x.b + m - 12 : x.b + m;
          P.add(
            s + o,
            t => this.note(this.bd, 'bass', y, t, this.sd * 2.6, 0.34, { cut: 260, env: 2, fd: 0.05, sus: 0.5, dec: 0.12, rel: 0.04 }),
            'bass',
            [y],
            3
          );
        }
        if (i === 7 && !B) return;
        for (const o of [4, 12])
          if (!r.ch(0.12))
            P.add(
              s + o,
              t =>
                x.p.forEach((m, q) =>
                  dr
                    ? this.drnk(L.oom, dr, m, t + q * 0.012, 0.1, (q - 1) * 0.65, this.sd * 1.6, 0.04)
                    : this.reed(L.oom, m, t, this.sd * 0.9, 0.11, (q - 1) * 0.65)
                ),
              'oom',
              x.p,
              1
            );
      });
      const D =
          (n: Drum, g: number, pan = 0, rt = 1): Hit =>
          (t, v) =>
            this.drum(L.drums, n, t, g * v, rt, pan),
        kd = D('kickS', 0.5),
        K: Hit = (t, v) => {
          kd(t, v);
          duck(this.bd.gain, t, 0.6, 0.05);
        };
      for (let b = 0; b < 8; b++) {
        const s = b * 16;
        P.pat(s, 'X.......X.......', K);
        P.pat(s, '....X.......X...', D('rim', 0.3, 0.1));
        P.pat(s, 'x.o.x.o.x.o.x.oo', D('shaker', 0.3, -0.3));
        if (b % 4 === 3) P.pat(s, '..........x.x...', D('wood', 0.22, 0.35, r.pick([1, 1.12])));
        if (b === 7) P.pat(s, '........x.xoX...', D('snareS', 0.4));
      }
    });
    return { len: 384, ev: P.ev };
  }
}

// ————————————————————————————————————————————————————————————— mapa: cesta a hvězdy; témata kraje v dvojnásobných hodnotách
export class MapS extends Scn {
  pad: Pad;
  pf;
  ai: GainNode;
  a2: GainNode;
  bell: GainNode;
  constructor(e: Engine, p: Par) {
    super(e, p, e.kr.bpm[2], 0.7 * dor(e, 3));
    const L = this.desk({
      hiss: [0.03, 0],
      pad: [0.95, 0.4],
      bass: [0.48, 0],
      arp: [1.9, 0.4],
      arp2: [1.7, 0.6],
      bell: [0.62, 0.9],
      drums: [0.42, 0.12]
    });
    this.pf = this.lp24(900, 0.8);
    this.pf.out.connect(this.chorus(L.pad, { wet: 0.8, f: 0.25 }));
    this.pad = new Pad(this, this.pf.in, 'str');
    this.lfo(0.045, [this.pf.det[0], 600], [this.pf.det[1], 600]);
    this.ai = e.g();
    this.ai.connect(L.arp);
    this.ai.connect(this.echo(L.arp, this.sd * 3, 0.5, 1.2, 3000));
    this.a2 = e.g();
    this.a2.connect(this.pan(-0.45, L.arp2));
    this.a2.connect(this.echo(L.arp2, this.sd * 4, 0.45, 1.0, 2600));
    this.bell = e.g();
    this.bell.connect(L.bell);
    this.bell.connect(this.echo(L.bell, this.sd * 6, 0.45, 0.8));
  }
  begin(t: number) {
    this.loop(this.bus.hiss, this.e.bank.hiss(), t, 1, 0.8);
  }
  plan(k: number) {
    const { K } = this,
      { bar, D, hlas } = K,
      sev = K.id === 'sever',
      vlastni = sev && k % 2 === 0,
      M = S.MAP,
      P = new Plan('mapa' + k + K.id),
      r = P.r,
      T = sev ? 'ZMKAB' : 'AMBKM',
      d = D[T[(sev ? k >> 1 : k) % T.length]],
      // tvar arpeggia i krok zvonků se mění po čtyřech taktech
      tvar = Array.from({ length: 4 }, () =>
        r.pick([
          [0, 1, 2, 3, 4, 5, 4, 3],
          [0, 2, 1, 3, 2, 4, 3, 5],
          [0, 1, 2, 4, 3, 5, 4, 2],
          [0, 3, 1, 4, 2, 5, 3, 1]
        ])
      ),
      posun = Array.from({ length: 4 }, () => [r.int(0, 5), r.pick([1, 2, 5])]),
      cells: Cell[] = vlastni ? M.ch.map((c, i) => ({ c, s: i * 32, l: 32 })) : cely(d.ch, bar).map(x => ({ c: x.c, s: x.s * 2, l: x.l * 2 })),
      ton = (c: Ch, i: number) => c.a[i % c.a.length] + (i >= c.a.length ? 12 : 0),
      a2 = K.arp[0] === 'led' ? 'led' : /^(ep|pipe|bell)/.test(K.arp[0]) ? 'ep' : K.arp[0];
    cells.forEach(({ c, s, l }, i) => {
      const cast = Math.floor(s / (4 * bar)) % 4,
        up = tvar[cast],
        [od, po] = posun[cast];
      P.add(
        s,
        t => {
          this.pad.chord(c.p, t, 0.15, i ? 1.6 : 0.9, 2);
          this.pf.set(700 + (i % 4) * 260, 3, t);
        },
        'pad',
        c.p,
        l
      );
      for (let q = 0; q < l; q += bar)
        P.add(
          s + q,
          t => this.note(this.bus.bass, 'soft', c.b, t, this.sd * bar * 0.81, 0.2, { cut: 300, a: 0.06, sus: 0.7, dec: 1.4, rel: 0.4 }),
          'bass',
          [c.b],
          bar * 0.88
        );
      for (let q = 0; q < l; q += K.doby.length === 2 ? 6 : 4)
        P.add(s + q, t =>
          this.note(this.bus.bass, 'bass', c.b + (q % bar === bar - 4 ? 12 : 0), t, this.sd * 1.6, 0.09, {
            cut: 300,
            env: 2,
            fd: 0.05,
            sus: 0.4,
            rel: 0.04
          })
        );
      for (let q = 0; q < l; q++) {
        const m = ton(c, up[q % 8]),
          tez = bar === 16 ? q % 4 === 0 : q % (bar / K.doby.length) === 0,
          v = (tez ? 1 : q % 2 ? 0.6 : 0.8) * (0.07 + 0.05 * Math.sin(((s + q) / (16 * bar)) * Math.PI * 4));
        P.add(s + q, t => this.drnk(this.ai, 'pluck', m, t, v), 'arp', [m], 1);
      }
      for (let q = 0; q < l; q += 3) {
        const m = ton(c, ((q / 3) * po + od + i) % 6) + (a2 === 'ep' || a2 === 'led' ? 12 : 0),
          v = r.f(0.8, 1.1) * 0.07;
        P.add(s + q, t => this.drnk(this.a2, a2, m, t, v, 0, this.sd * (a2 === 'ep' ? 2 : 4), 0.1), 'arp2', [m], 1);
      }
    });
    const zvon = (n: Nt, i: string, v: number) => P.add(n.s, t => cink(this, this.bell, i, n.m, t, v), 'bell', [n.m], n.d);
    if (vlastni)
      for (const n of M.bell.n) { if (!k || !r.ch(0.12)) zvon(n, r.ch(k ? 0.3 : 0) ? 'led' : 'bell', 0.22); } // prettier-ignore
    else {
      const l: Line = { n: d.lead.n.map(n => ({ ...n, s: n.s * 2, d: n.d * 2 })), len: d.lead.len * 2 };
      if ((sev ? k >> 1 : k) % 2) for (const n of l.n) zvon({ ...n, s: Math.max(0, n.s), m: n.m }, 'bell', 0.2);
      else {
        const kdo = hlas[(k >> 2) % 2];
        this.hraj(P.ev, l, 0, kdo, this.bell, kdo === 'ney' ? 0.038 : 0.05 * klidne(kdo), { cut: 0.8, k: 'bell' });
      }
    }
    const [bn, bp, bg, bpn = 0, br = 1] = K.bic.find(x => !/^(kick|shaker|rim|snare)/.test(x[0])) || ['shaker', ['................'], 0];
    for (let b = 0; b < 16; b++) {
      P.pat(b * bar, takt('x.ooo.oox.ooo.oo', K), (t, v) => this.drum(this.bus.drums, 'shaker', t, 0.16 * v, 1, 0.3));
      P.pat(b * bar, takt(K.doby.length === 2 ? 'X.......X.......' : 'X.......x.......', K), (t, v) =>
        this.drum(this.bus.drums, 'kickS', t, 0.34 * v)
      );
      if (b % 8 > 3) P.pat(b * bar, takt(r.pick(bp), K), (t, v) => this.drum(this.bus.drums, bn as Drum, t, bg * 0.5 * v, br, bpn));
    }
    return { len: 16 * bar, ev: P.ev };
  }
}

// ————————————————————————————————————————————————————————————— nájezd: tep, hodiny, siréna kdesi nad sídlištěm
export class Raid extends Scn {
  srdce = true;
  lad = 1; // hraje všude ve své tónině
  dr: Pad;
  str: Pad;
  df;
  sf;
  tr: GainNode;
  pd: GainNode;
  cel: GainNode;
  constructor(e: Engine, p: Par) {
    super(e, p, S.RAID.bpm, 0.66);
    const L = this.desk({
      drone: [0.5, 0.4],
      heart: [0.42, 0.1],
      puls: [1.25, 0.08],
      tick: [3, 0.3],
      sir: [0.075, 1.6],
      str: [0, 0.6],
      tom: [0, 0.25],
      hit: [0.5, 0.5],
      cel: [0, 0.45],
      hiss: [0.03, 0]
    });
    this.df = this.lp24(300, 1);
    this.df.out.connect(L.drone);
    this.dr = new Pad(this, this.df.in, 'cold');
    this.lfo(0.043, [this.df.det[0], 500], [this.df.det[1], 500]);
    const ph = e.flt('highpass', 125, 0.75);
    this.pd = e.g();
    this.pd.connect(ph).connect(L.puls); // hluboké basy patří tepu
    this.sf = this.lp24(1200, 0.8);
    this.tr = e.g(0.62);
    this.sf.out.connect(this.tr).connect(L.str);
    this.str = new Pad(this, this.sf.in, 'str');
    this.cel = e.g();
    this.cel.connect(L.cel);
    this.cel.connect(this.echo(L.cel, this.sd * 3, 0.3, 0.44, 1800));
  }
  begin(t: number) {
    if (this.e.bank.ok('hiss')) this.loop(this.bus.hiss, this.e.bank.hiss(), t, 0.9, 0.6);
    const o = this.c.createOscillator();
    o.frequency.value = 1 / (this.sd * 2);
    o.connect(this.e.g(0.38)).connect(this.tr.gain);
    this.run(o, t + this.sd * 1.5);
  }
  update() {
    const d = this.p.danger,
      t = this.c.currentTime,
      set = (n: string, v: number, tau = 0.5) => this.to(this.bus[n].gain, this.vol(n, v), tau, t);
    this.df.set(260 + d * 420, 0.8, t);
    this.sf.set(900 + d * 2600, 0.6, t);
    set('str', 0.55 + d * 1.5);
    set('tom', ramp(d, 0.2, 0.5) * 0.62);
    set('tick', 2.4 + d * 1.8);
    set('cel', ramp(d, 0.15, 0.4) * 0.36);
  }
  /** Siréna vyleze zdola na tón skladby, podrží ho a klesne. */
  wail(t: number, m: number, v: number, pan: number) {
    const bar = this.sd * 16,
      g = this.e.g(0),
      f = this.e.flt('lowpass', 900, 0.9),
      a = t + bar * 1.4,
      b = a + bar * 1.3,
      z = b + bar * 1.6,
      lo = mtof(m - 9),
      hi = mtof(m);
    f.connect(g).connect(this.pan(pan, this.bus.sir));
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v * 0.5, t + bar * 0.5);
    g.gain.linearRampToValueAtTime(v, a);
    g.gain.setValueAtTime(v, b);
    g.gain.linearRampToValueAtTime(0, z);
    f.frequency.setValueAtTime(500, t);
    f.frequency.linearRampToValueAtTime(1300, a);
    f.frequency.setValueAtTime(1300, b);
    f.frequency.linearRampToValueAtTime(420, z);
    [-5, 6].forEach((d, i) => {
      const o = this.c.createOscillator();
      o.setPeriodicWave(this.e.w.bass);
      o.detune.value = d;
      o.frequency.setValueAtTime(lo, t);
      o.frequency.exponentialRampToValueAtTime(hi, a);
      o.frequency.setValueAtTime(hi, b);
      o.frequency.exponentialRampToValueAtTime(lo * 0.94, z);
      o.connect(f);
      this.run(o, t, z + 0.05, i ? g : undefined);
    });
  }
  plan(k: number) {
    const R = S.RAID,
      P = new Plan('najezd' + k),
      r = P.r,
      L = this.bus,
      hit = (l: string, n: Drum, t: number, g: number, q = 1, pan = 0) => {
        if (this.e.bank.ok('drum ' + n)) this.drum(L[l], n, t, g, q, pan);
      },
      D =
        (l: string, n: Drum, g: number, pan = 0): Hit =>
        (t, v) =>
          hit(l, n, t, g * v, 1, pan),
      over =
        (d: number, h: Hit): Hit =>
        (t, v) => {
          if (this.p.danger > d) h(t, v);
        },
      // první nájezd nezačne zdí zvuku: nejdřív srdce a hluboký tón, pak po dvou taktech přibývá všechno ostatní
      prvni = this.fresh,
      uz = (b: number, kdy: number) => !prvni || b >= kdy;
    // akord se v půlce zopakuje: co už zní, zůstane, a co se teprve dopeklo, to se přidá
    R.ch.forEach((c, i) => {
      const f = (t: number) => {
        this.dr.chord(this.dr.can(c.p), t, 0.28, i ? 1.2 : 0.6, 1.6);
        if (uz(i * 2, 6)) this.str.chord(this.str.can(c.s), t, 0.1, 0.9, 1);
      };
      P.add(i * 32, f, 'pad', [...c.p, ...c.s], 32);
      P.add(i * 32 + 16, f);
    });
    // siréna: první hned na začátku, druhá z jiné čtvrti
    const w = r.pick([
      [0, 128],
      [0, 112],
      [16, 144]
    ]);
    w.forEach((s, i) => {
      const m = R.ch[Math.min(7, ((s + 24) / 32) | 0)].w;
      P.add(s, t => this.wail(t, m, i ? 0.5 : 0.7, i ? 0.5 : -0.45), 'sir', [m], 64);
    });
    const kr = r.pick(['X..x..X.x..x..x.', 'X..x..x.X..x..x.', 'X..X..x.x..X..x.']);
    for (let b = 0; b < 16; b++) {
      const s = b * 16,
        c = R.ch[b >> 1],
        end = b % 4 === 3,
        stop = b % 8 === 7; // před každým osmým taktem srdce na chvíli vynechá
      for (const q of stop ? [0, 4] : [0, 4, 8, 12])
        P.add(
          s + q,
          t => {
            hit('heart', 'heart', t, q % 8 ? 0.75 : 0.95, 1.3);
            hit('heart', 'heart', t + 0.17, 0.45, 1.3);
          },
          'heart'
        );
      [...kr].forEach((x, q) => {
        if (x === '.' || (stop && q > 7) || !uz(b, 4)) return;
        const m = b % 2 && q === 14 ? c.b + 1 : c.b;
        P.add(
          s + q,
          t =>
            this.note(this.pd, 'drive', m, t, this.sd * 1.3, x === 'X' ? 0.24 : 0.17, {
              cut: 260 + this.p.danger * 520,
              env: 2.6,
              fd: 0.05,
              sus: 0.5,
              dec: 0.1,
              rel: 0.03,
              q: 1.1
            }),
          'puls',
          [m],
          1
        );
      });
      if (uz(b, 2)) P.pat(s, 'x...o...x...o...', D('tick', 'wood', 0.16, 0.3));
      if (uz(b, 3)) P.pat(s, '..o...o...o...o.', D('tick', 'rim', 0.2, -0.3));
      if (uz(b, 6)) P.pat(s, '.o.o.o.o.o.o.o.o', over(0.45, D('tick', 'hat', 0.5, 0.2)));
      if (uz(b, 5)) P.pat(s, stop ? 'X..x..X.........' : end ? 'X..x..X...X.X.XX' : 'X..x..X...X.....', D('tom', 'tomL', 0.42));
      if (uz(b, 6)) P.pat(s, stop ? '....x........xXX' : end ? '....x.....x..x.x' : '....x.......x...', D('tom', 'tomM', 0.34, 0.25));
      if (b % 4 === 0) P.pat(s, 'X', D('hit', 'press', b ? 0.5 : 0.7));
      if (end)
        P.add(s + 16 - 2.4 / this.sd, t => {
          if (this.p.danger > 0.3) hit('hit', 'swell', t, 0.3);
        });
    }
    this.phrases(
      P.ev,
      R.low,
      0,
      (p, t) => {
        if (this.p.danger > 0.15)
          this.sing(this.cel, p, t, 0.16, { cut: 1500, w: 'bright/2', w2: 'lead/2', vib: 17, det: 6, glide: 0.08, a: 0.07, rel: 0.14 });
      },
      'cel'
    );
    return { len: 256, ev: P.ev };
  }
}

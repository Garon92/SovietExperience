// POZOR, PROZRAZUJE: hlasy ve tmě. Každý druh má poznat ucho do dvou vteřin: živý člověk neřekne totéž dvakrát stejně, páska vždycky, a kdo mluví moc čistě, ten lže.
// Hlas se upeče vedle do paměti a pak ho hraje buď přijímač (úzké pásmo, šum, únik), nebo místo samo (vzdálenost, zeď, ozvěna).
import { clamp, hash, rng, type Rng } from '../core/rng';
import type { VlnaD } from './audio';
import type { Bank } from './bank';
import { type Arr, D as K0, db } from './dsp';
import { Engine, type Ev, type Par, podhlas, Scn } from './engine';
import { type Mluva, mluv } from './hlasy';
import { type Kraj, kraj } from './kraje';
import type { Line } from './score';

type VlnaO = { v?: number; pan?: number; tlum?: number; sig?: number; radio?: boolean };
/** Upečený hlas: obměny jednoho hlasu, mezi kterými je `pauza`; smyčka jede bez přestání. `sum` = kolik šumu k němu na přijímači patří. */
type Nahravka = { b: AudioBuffer[]; smycka: boolean; pauza: [number, number]; sum: number; pasmo: number };
const VEK = [
    [19, 28],
    [31, 43],
    [46, 58],
    [66, 79]
  ],
  NIC: Par = { windows: 0, night: false, danger: 0, snow: 0, factory: 0 };

/** Pult jedné nahrávky: malý stroj v odděleném čase, ze kterého se pak vystřihnou obměny. */
class Studio {
  t = 0.1;
  rez: [number, number][] = [];
  r: Rng;
  constructor(
    public e: Engine,
    public out: AudioNode,
    public d: VlnaD,
    public K: Kraj
  ) {
    this.r = rng('vlna' + d.id);
  }
  /** Jedna věta a pauza za ní. Kdo mluví, to je dané `d.id` (nebo `kdo`). */
  rekni(o: Mluva & { kdo?: string; po?: number; out?: AudioNode } = {}) {
    const { d } = this,
      a = VEK[clamp(Math.round(d.vek ?? hash(d.id) % 4), 0, 3)],
      s = mluv(this.e, o.out || this.out, this.t, d.id + (o.kdo || ''), {
        zena: d.zena,
        vek: a[0] + (hash(d.id + 'vek') % (a[1] - a[0])),
        ...o,
        co: o.co ?? this.r.int(1, 1e6)
      });
    this.t += s - 0.25 + (o.po ?? 0.5);
    return s - 0.25;
  }
  /** Nádech nebo povzdech: šum hrdlem. `dov` = ven (dolů), jinak dovnitř (nahoru). */
  dech(v: number, s: number, ven = false) {
    const { e, t } = this,
      n = e.c.createBufferSource(),
      g = e.g(0),
      f = [e.flt('bandpass', ven ? 1100 : 750, 1.6), e.flt('bandpass', ven ? 2300 : 1700, 2)];
    n.buffer = e.bank.hiss();
    n.loop = true;
    for (const x of f) {
      n.connect(x).connect(g);
      x.frequency.setTargetAtTime(x.frequency.value * (ven ? 0.6 : 1.35), t, s * 0.5);
    }
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + s * (ven ? 0.2 : 0.7));
    g.gain.linearRampToValueAtTime(0, t + s);
    g.connect(this.out);
    n.start(t, this.r() * 2);
    n.stop(t + s + 0.05);
    this.t += s + 0.04;
  }
  /** Jeden vzorek z banky. */
  kus(k: string, t: number, v: number, r = 1, out: AudioNode = this.out, smy = 0) {
    const { e } = this,
      s = e.c.createBufferSource(),
      g = e.g(v);
    s.buffer = e.bank.get(k);
    s.playbackRate.value = r;
    s.loop = !!smy;
    s.connect(g).connect(out);
    s.start(t);
    if (smy) s.stop(t + smy);
    return { g: g.gain, s };
  }
  pip(f: number, t: number, d: number, v: number) {
    const { e } = this,
      o = e.c.createOscillator(),
      g = e.g(0);
    o.setPeriodicWave(e.w.soft);
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.setValueAtTime(v, t + d - 0.01);
    g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + d + 0.02);
  }
  /** Ohraničí obměnu: co znělo od `a` dosud. */
  strih(a: number, konec = this.t) {
    this.rez.push([a, konec]);
    this.t = konec + 0.8;
  }
}
type Recept = {
  f: (s: Studio) => void;
  smycka?: boolean;
  pauza?: [number, number];
  sum?: number;
  /** horní mez pásma v přijímači */ pasmo?: number;
  sr?: number;
  /** nejdelší možná délka celé nahrávky */ max?: number;
  dozvuk?: number;
  /** úpravy hotových vzorků */ po?: (x: Arr, sr: number, d: VlnaD, i: number) => Arr;
};
/** Prolne konec do začátku: smyčka bez švu, o `s` vteřin kratší. */
const bezesvu = (x: Arr, sr: number, s: number): Arr => {
  const n = (s * sr) | 0,
    o = x.slice(0, x.length - n) as Arr;
  for (let i = 0; i < n; i++) {
    const a = i / n;
    o[i] = x[i] * Math.sqrt(a) + x[x.length - n + i] * Math.sqrt(1 - a);
  }
  return o;
};
/** Magnetofon: páska plave, krabatí se a zakulacuje výšky. */
const paska = (x: Arr, sr: number, r: Rng): Arr => {
  const o = new Float32Array(x.length),
    p = r() * 6,
    q = r() * 6,
    lp = K0.LP(3700, 0.7, sr),
    hp = K0.HP(170, 0.7, sr);
  for (let i = 0; i < x.length; i++) {
    const t = i / sr,
      w =
        (0.0034 * (1 + Math.sin(6.283 * 0.83 * t + p)) + 0.0011 * (1 + Math.sin(6.283 * 2.3 * t + q)) + 0.00009 * (1 + Math.sin(6.283 * 11 * t))) *
        sr,
      a = Math.max(0, i - w),
      j = a | 0,
      y = x[j] + (x[Math.min(j + 1, x.length - 1)] - x[j]) * (a - j);
    o[i] = hp.run(lp.run(Math.tanh(y * 2.2) / 2.2));
  }
  return o;
};
/** Skříňka s kostlivcem u hlasu, který lže: co je na něm špatně. */
const vada = (d: VlnaD) => hash(d.id + 'vada') % 3;
/** Pod čím hlas jede: náklaďák, koleje, kopyta. */
const vuz = (d: VlnaD, K: Kraj) =>
  /kazach|asie|kavkaz/.test(K.id) ? 'kopyto' : /sibir|dalny/.test(K.id) ? 'kolej' : ['jizda', 'kolej', 'jizda', 'kopyto'][hash(d.id) % 4];

const DRUHY: Record<string, Recept> = {
  // jeden unavený člověk: nadechne se, řekne kousek, dojde mu
  prosba: {
    pauza: [1.3, 2.9],
    sum: 1,
    f(s) {
      const nal = Math.min(-0.25, s.d.nal ?? -0.4);
      for (let i = 0; i < 3; i++) {
        const a = s.t;
        s.dech(0.5, 0.42);
        s.rekni({ n: s.r.int(3, 5), tempo: 0.74, nalada: nal, dech: 0.5, otazka: i === 1 ? 1 : 0, po: s.r.f(0.45, 0.9) });
        s.rekni({ n: s.r.int(2, 3), tempo: 0.7, nalada: nal, dech: 0.6, vol: 0.8, otazka: 0, po: 0.2 });
        s.dech(0.32, 0.6, true);
        s.strih(a);
      }
    }
  },
  // klidný a jistý, mluví celé věty a nespěchá
  nabidka: {
    pauza: [0.9, 1.7],
    sum: 0.8,
    f(s) {
      for (let i = 0; i < 3; i++) {
        const a = s.t;
        s.rekni({ n: s.r.int(7, 9), tempo: 0.96, nalada: Math.max(0.3, s.d.nal ?? 0.3), otazka: 0, po: 0.34 });
        s.rekni({ n: s.r.int(4, 6), tempo: 0.92, nalada: 0.35, otazka: i === 2 ? 1 : 0, po: 0.1 });
        s.strih(a);
      }
    },
    po(x, sr) {
      const L = [K0.PK(210, 0.8, 5, sr), K0.PK(3000, 0.8, -3, sr)];
      return K0.filt(x, L);
    }
  },
  // páska: pořád dokola slovo od slova, plave a tam, kde je slepená, cvakne
  nahravka: {
    smycka: true,
    sum: 0.9,
    f(s) {
      const a = s.t;
      s.t += 0.24;
      s.rekni({ n: s.r.int(5, 7), tempo: 0.95, nalada: s.d.nal ?? 0, otazka: 0, po: s.r.f(0.4, 0.7) });
      s.rekni({ n: s.r.int(3, 5), tempo: 0.9, nalada: s.d.nal ?? 0, otazka: 0, po: s.r.f(0.7, 1.1) });
      s.rekni({ n: s.r.int(3, 4), tempo: 0.88, nalada: s.d.nal ?? 0, otazka: s.d.lek === 'odpoved' ? 1 : 0, po: 0.5 });
      s.strih(a);
    },
    po(x, sr, d) {
      const r = rng('paska' + d.id),
        o = paska(x, sr, r),
        z = K0.filt(K0.white(x.length, r), [K0.HP(900, 0.7, sr), K0.LP(5200, 0.6, sr)]),
        k = (0.055 * K0.rms(o)) / K0.rms(z),
        b = 0.03 * K0.rms(o);
      // šum pásky a brum, na slepce oboje na okamžik vypadne
      for (let i = 0; i < o.length; i++) {
        const u = Math.min(i, o.length - 1 - i) / sr,
          e = clamp((u - 0.03) / 0.02);
        o[i] = (o[i] + z[i] * k + b * Math.sin((6.283185 * 100 * i) / sr)) * e;
      }
      const c = new Float32Array(sr * 0.12) as Arr;
      for (const [f, v, q] of [[1900, 0.3, 0.003], [820, 0.34, 0.006], [170, 0.3, 0.016]]) K0.ring(c, 0, (6.283185 * f) / sr, v, 0, 4, q * sr); // prettier-ignore
      return K0.mix(o, c, 0.012 * sr, 0.75);
    }
  },
  // moc čistý, moc blízko, moc milý; a jedna malá věc nesedí
  past: {
    pauza: [1.6, 1.6],
    sum: 0,
    pasmo: 6800,
    f(s) {
      const a = s.t,
        co = [s.r.int(1, 1e6), s.r.int(1, 1e6)];
      co.forEach((c, i) => {
        const o: Mluva = { co: c, n: i ? 4 : 6, tempo: 1.02, nalada: 0.85, otazka: 0 };
        // druhá vada: pod hlasem mluví zároveň ještě jeden, o oktávu níž
        if (vada(s.d) === 2) {
          const t = s.t;
          s.rekni({ ...o, vyska: 0.5, vol: 0.34 });
          s.t = t;
        }
        s.rekni({ ...o, po: 0.3 });
      });
      s.strih(a, s.t + 0.6);
    },
    po(x, sr, d) {
      K0.filt(x, [K0.PK(170, 0.8, 6, sr), K0.PK(5200, 0.7, 3, sr)]);
      const v = vada(d),
        o = new Float32Array(x.length + ((sr * 0.7) | 0)) as Arr;
      if (v === 0) {
        // ozvěna přijde dřív než slovo
        K0.mix(o, x, sr * 0.66);
        const t = K0.filt(x.slice() as Arr, [K0.LP(1900, 0.7, sr), K0.HP(260, 0.7, sr)]);
        [[0.33, 0.2], [0.11, 0.34], [0.52, 0.09]].forEach(([q, g]) => K0.mix(o, t, sr * (0.66 - q), g)); // prettier-ignore
        return o;
      }
      K0.mix(o, x);
      if (v === 1) {
        // poslední samohláska zůstane viset, o vteřinu déle, než má člověk dech
        let k = x.length - 1;
        const lim = K0.peak(x) * 0.34;
        while (k > sr && Math.abs(x[k]) < lim) k--;
        const w = (0.09 * sr) | 0,
          a = Math.max(0, k - w - ((0.02 * sr) | 0));
        // celý počet kmitů, ať smyčka nebzučí: nejlepší shoda se začátkem výřezu
        let naj = w,
          sh = -1e9;
        for (let q = (w * 0.6) | 0; q < w; q++) {
          let c = 0;
          for (let i = 0; i < 160; i++) c += x[a + i] * x[a + q + i];
          if (c > sh) {
            sh = c;
            naj = q;
          }
        }
        const n = (1.15 * sr) | 0;
        for (let i = 0; i < n && k + i < o.length; i++) {
          const e = Math.min(1, i / 300) * Math.min(1, (n - i) / (0.3 * sr));
          o[k + i] = o[k + i] * (1 - Math.min(1, i / 300)) + x[a + ((k - a + i) % naj)] * e * 0.8;
        }
      }
      return o;
    }
  },
  // dva ve spěchu, skáčou si do řeči, pod nimi běží motor
  souper: {
    smycka: true,
    sum: 0.9,
    max: 34,
    f(s) {
      const a = s.t;
      s.t += 0.3;
      const hl = [s.d.zena, s.r.ch(0.5)];
      for (let i = 0; i < 20; i++) {
        const k = i % 2;
        s.rekni({
          kdo: k ? 'b' : 'a',
          zena: hl[k],
          vek: k ? 34 : 47,
          n: s.r.int(2, 5),
          tempo: 1.32,
          nalada: -0.55,
          vol: k ? 0.72 : 1,
          po: i === 8 ? 1.1 : s.r.ch(0.7) ? -s.r.f(0.1, 0.34) : s.r.f(0.1, 0.5)
        });
      }
      s.kus('okl jizda', a, 0.38, 0.92, s.out, s.t + 0.9 - a);
      s.strih(a, s.t + 0.7);
    },
    po: (x, sr) => bezesvu(x, sr, 0.6)
  },
  // beze slov: nápěv kraje na jeho nástroj, s dírami, jak hráči ujíždějí prsty
  pisnicka: {
    pauza: [1.6, 3.4],
    sum: 0.8,
    pasmo: 4200,
    sr: 32000,
    max: 44,
    dozvuk: 2.2,
    f(s) {
      const a = s.t;
      s.t = a + zahraj(s, NASTROJ[s.d.hra] ? s.d.hra : 'harmonika');
      s.strih(a);
    }
  },
  // znělka a tři skupiny pípnutí: kdo napočítá, má číslo; po pěti je malá mezera, ať se to dá spočítat
  cisla: {
    smycka: true,
    sum: 0.7,
    f(s) {
      const a = s.t,
        kod = /^\d+$/.test(s.d.kod || '') ? s.d.kod : [0, 1, 2].map(i => 1 + (hash(s.d.id + '#' + i) % 9)).join('');
      [0, 7, 3].forEach((q, i) => {
        s.pip(523.25 * 2 ** (q / 12), a + 0.2 + i * 0.42, 0.36, 0.42);
        s.pip(1046.5 * 2 ** (q / 12), a + 0.2 + i * 0.42, 0.3, 0.12);
      });
      let t = a + 2.5;
      for (const c of kod) {
        for (let i = 0; i < +c; i++) {
          s.pip(880, t, 0.13, 0.5);
          t += i === 4 ? 0.46 : 0.29;
        }
        t += 0.95;
      }
      s.strih(a, t + 1.4);
    }
  },
  // nosná a na ní nic; jednou za čas cvakne relé, takže tam někdo je
  ticho: {
    smycka: true,
    sum: 0.35,
    max: 28,
    f(s) {
      const a = s.t,
        L = 23.6;
      s.kus('okl trafo', a, 0.5, 0.5, s.out, L);
      s.kus('okl trafo', a, 0.22, 1, s.out, L);
      for (const [q, i, v] of [[6.1, 0, 1], [6.42, 1, 0.7], [17.8, 0, 0.9]]) s.kus('fx ui_rele ' + i, a + q, v * 1.4, 0.8); // prettier-ignore
      s.strih(a, a + L);
    },
    po: (x, sr) => bezesvu(x, sr, 0.6)
  },
  // hlas z něčeho, co jede: blíží se, mine tě a zase se ztrácí
  cesta: {
    smycka: true,
    sum: 0.9,
    max: 30,
    f(s) {
      const a = s.t,
        L = 19,
        g = s.e.g(0.1),
        f = s.e.flt('lowpass', 700, 0.7),
        X = vuz(s.d, s.K);
      f.connect(g).connect(s.out);
      for (let i = 0; i <= 60; i++) {
        const u = Math.sin((Math.PI * i) / 60) ** 2;
        g.gain.linearRampToValueAtTime(0.09 + 0.91 * u ** 1.6, a + (i / 60) * L);
        f.frequency.linearRampToValueAtTime(420 + 5600 * u ** 1.5, a + (i / 60) * L);
      }
      if (X === 'jizda') {
        const { s: q } = s.kus('okl jizda', a, 0.85, 1.03, f, L);
        q.playbackRate.setTargetAtTime(0.95, a + L * 0.48, 1.1);
      } else {
        const P = X === 'kopyto' ? [0, 0.19, 0.42] : [0, 0.12, 0.5, 0.62],
          T = X === 'kopyto' ? 0.62 : 1.02;
        for (let t = a; t < a + L - 0.7; t += T)
          P.forEach((q, i) => s.kus('drum ' + X, t + q + s.r.f(0, 0.012), (i % 2 ? 0.5 : 0.8) * s.r.f(0.85, 1.05), 0.96, f));
        s.kus('wind', a, 0.13, 0.7, f, L);
      }
      for (const t of [2.2, 7.4, 12.6]) {
        s.t = a + t;
        s.rekni({ n: s.r.int(4, 6), tempo: 1.05, nalada: s.d.nal ?? 0.1, otazka: t === 7.4 ? 1 : 0, vol: 1.25, out: f });
      }
      s.strih(a, a + L);
    },
    po: (x, sr) => bezesvu(x, sr, 0.4)
  },
  // vysílač, který nikdo nerozsvítil: síťový brum a vítr v mřížoví
  vysilac: {
    smycka: true,
    sum: 0.6,
    max: 28,
    f(s) {
      const a = s.t,
        L = 22;
      s.kus('okl trafo', a, 0.9, 0.5, s.out, L);
      s.kus('okl pruvan', a, 1.5, 0.62, s.out, L);
      s.kus('fx lano 0', a + 4.3, 0.5, 0.42);
      s.kus('fx lano 3', a + 13.8, 0.6, 0.36);
      s.kus('fx dal_dum 1', a + 8.4, 0.8, 0.8);
      s.strih(a, a + L);
    },
    po: (x, sr) => bezesvu(x, sr, 0.8)
  },
  // Moskva: šest tónů nahoře a pod nimi dech celé země. Jsou to poslední čtyři takty písně z domova, jen o tom ještě nikdo neví
  moskva: {
    smycka: true,
    sum: 0.45,
    pasmo: 5200,
    sr: 32000,
    max: 34,
    dozvuk: 6.5,
    f(s) {
      const a = s.t,
        x = new Hrajek(s.e, 60);
      znelka(x, a + 0.4, 1.95, x.z0 - 62);
      s.strih(a, a + 26);
    },
    po: (x, sr) => bezesvu(x, sr, 1.6)
  }
};

/** Moskva volá odkudkoliv stejně, jen v tónině místa, kde ji zrovna posloucháš. */
export const MOSKVA: VlnaD = { id: 'moskva', d: 'moskva', kraj: 'moskva' };
/** Znělka z Moskvy: [doba, výška v d moll, délka]. */
export const ZNELKA: [number, number, number][] = [
  [0, 84, 1],
  [1, 81, 1],
  [2, 86, 2.2],
  [4.4, 82, 1],
  [5.4, 79, 1],
  [6.4, 81, 3]
];
/** Pod znělkou se zvedají čtyři akordy: F, B, g, F. */
const DECH: [number, number, number[]][] = [
  [0, 1.9, [53, 57, 60, 65]],
  [2, 2.2, [46, 53, 58, 62]],
  [4.4, 1.9, [55, 58, 62, 65]],
  [6.4, 3.6, [41, 53, 57, 60]]
];
/** Jeden úder znělky: vibrafon s pomalým chvěním a pod ním zvon o oktávu níž. */
export function cinkot(x: Scn, out: AudioNode, m: number, t: number, v = 1, wet?: AudioNode) {
  const { e } = x,
    c = e.c,
    tm = c.createOscillator(),
    tg = e.g(1);
  tm.frequency.value = 4.3;
  tm.connect(e.g(0.16)).connect(tg.gain);
  x.run(tm, t, t + 13);
  tg.connect(out);
  if (wet) tg.connect(e.g(0.9)).connect(wet);
  for (const [h, g, z] of [
    [1, 0.2, 2.6],
    [4, 0.055, 0.9],
    [10.1, 0.012, 0.25]
  ]) {
    const o = c.createOscillator(),
      y = e.g(0);
    o.frequency.value = 440 * 2 ** ((m - 69) / 12) * h;
    y.gain.setValueAtTime(0, t);
    y.gain.linearRampToValueAtTime(g * v, t + 0.012);
    y.gain.setTargetAtTime(0, t + 0.012, z * 0.8);
    o.connect(y).connect(tg);
    x.run(o, t, t + z * 5, h === 1 ? tg : y);
  }
  const b = e.bank.at('bell', m - 12);
  x.shot(wet || out, b.b, t, 0.09 * v, b.r);
}
/** Celá znělka, pod ní smyčce a sbor. `q` = délka doby, `tr` = přeladění do tóniny. */
export function znelka(x: Scn, t0: number, q: number, tr = 0, v = 1) {
  const { e } = x,
    c = e.c;
  for (const [d, m] of ZNELKA) cinkot(x, x.dry, m + tr, t0 + d * q, v, x.wet);
  for (const [d, l, ch] of DECH)
    ch.forEach((m, i) => {
      for (const [ton, g0] of [
        ['str', i ? 0.05 : 0.075],
        ['choir', i > 1 ? 0.05 : 0]
      ] as ['str' | 'choir', number][]) {
        if (!g0) continue;
        const { b, r } = e.bank.pad(ton, m + tr),
          t = t0 + d * q,
          g = e.g(0),
          s = c.createBufferSource();
        s.buffer = b;
        s.loop = true;
        s.playbackRate.value = r;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(g0 * v, t + l * q * 0.45);
        g.gain.setTargetAtTime(0, t + l * q * 0.7, q * 0.55);
        s.connect(g);
        g.connect(x.dry);
        g.connect(e.g(0.5)).connect(x.wet);
        x.run(s, t, t + l * q + q * 3.4, g, (i * 0.7) % b.duration);
      }
    });
}

/** Scéna bez plánu: jen nástroje, které umí hrát linku kraje. */
class Hrajek extends Scn {
  constructor(e: Engine, bpm: number) {
    super(e, NIC, bpm);
  }
  plan() {
    return { len: 1e9, ev: [] as Ev[] };
  }
  /** Zahraje rozepsané události hned od `t0`; `dira` smí tón vynechat. */
  ted(ev: Ev[], t0: number, dira: () => boolean = () => false) {
    for (const x of ev) if (!dira()) x.f(Math.max(0.01, t0 + x.s * this.sd));
  }
}
type Hrac = { f: (x: Hrajek, s: Studio, l: Line, t: number, dira: () => boolean) => void; bpm?: number; takty?: number };
const mel = (x: Hrajek, l: Line, t: number, n: string, v: number, dira: () => boolean, o: { abs?: number; cut?: number } = {}) => {
    const ev: Ev[] = [];
    x.hraj(ev, l, 0, n, x.dry, v, o);
    // zpívané fráze mizí celé, drnkané tóny po jednom
    x.ted(ev, t, dira);
  },
  akordy = (x: Hrajek, s: Studio, f: (c: { b: number; p: number[]; a: number[] }, t: number, takt: number) => void, t: number) =>
    s.K.D.A.ch.forEach((b, i) => f(b[0], t + i * s.K.bar * x.sd, i));
/** Čím se dá zahrát písnička z éteru. */
const NASTROJ: Record<string, Hrac> = {
  harmonika: {
    f(x, s, l, t, dira) {
      mel(x, l, t, 'jazycek', 0.2, dira);
      akordy(
        x,
        s,
        (c, q, i) => {
          if (i % 4 === 3 && s.r.ch(0.5)) return;
          for (const b of s.K.doby) if (b) for (const m of c.p.slice(-2)) x.reed(x.dry, m - (m > 66 ? 12 : 0), q + b * x.sd, 0.14, 0.055);
          x.reed(x.dry, c.b + 12, q, 0.24, 0.13);
        },
        t
      );
    }
  },
  kytara: {
    f(x, s, l, t, dira) {
      mel(x, l, t, 'kyt', 0.17, dira, { abs: 0 });
      akordy(
        x,
        s,
        (c, q) => {
          x.drnk(x.dry, 'kyt', c.b + 12, q, 0.24);
          for (let i = 2; i < s.K.bar; i += 2) if (!dira()) x.drnk(x.dry, 'kyt', c.a[(i / 2) % 4], q + i * x.sd, 0.09);
        },
        t
      );
    }
  },
  zvony: {
    bpm: 0.8,
    f(x, s, l, t, dira) {
      for (const n of l.n) {
        if (n.d < 4 || dira()) continue;
        const { b, r } = x.e.bank.at('bell', n.m - 12);
        for (const o of [x.dry, x.wet]) x.shot(o, b, t + n.s * x.sd + s.r.f(0, 0.05), 0.3, r * 0.5);
      }
    }
  },
  plechy: {
    bpm: 0.86,
    f(x, s, l, t, dira) {
      mel(x, l, t, 'zest', 0.16, dira, { cut: 1.3 });
      mel(x, podhlas(l, s.K.D.A.ch, s.K.bar), t, 'zest', 0.1, dira, { cut: 1.1 });
    }
  },
  // flašinet neumí zeslabit ani zpomalit, jen klika nejede úplně rovně
  flasinet: {
    f(x, s, l, t, dira) {
      const ev: Ev[] = [];
      for (const [tr, v] of [
        [12, 0.05],
        [0, 0.07]
      ])
        x.phrases(ev, l, 0, (p, q) =>
          x.sing(
            x.dry,
            p.map(n => ({ ...n, d: n.d * 0.92 })),
            q,
            v,
            { w: 'fletna', cut: 5600, vib: 0, det: 11, a: 0.012, rel: 0.03, sc: 0, glide: 0.004, tr }
          )
        );
      x.ted(ev, t, dira);
      akordy(
        x,
        s,
        (c, q) => {
          s.K.doby.forEach((b, i) => {
            const L = i ? c.p.slice(-3) : [c.b + 12];
            for (const m of L) x.note(x.dry, 'soft', m, q + b * x.sd, 0.13, i ? 0.035 : 0.09, { cut: 2600, sus: 1, rel: 0.02 });
          });
        },
        t
      );
    }
  },
  led: {
    bpm: 0.9,
    f(x, s, l, t, dira) {
      for (const n of l.n)
        if (!dira())
          for (const [o, v] of [
            [x.dry, 0.3],
            [x.wet, 0.4]
          ] as [AudioNode, number][])
            x.drnk(o, 'led', n.m + 12, t + n.s * x.sd, v);
      akordy(x, s, (c, q) => x.drnk(x.wet, 'led', c.a[0], q, 0.22), t);
    }
  },
  // brumle má jediný tón, nápěv dělají ústa
  drumla: {
    f(x, s, l, t, dira) {
      const lo = Math.min(...l.n.map(n => n.m)),
        hi = Math.max(...l.n.map(n => n.m));
      for (const n of l.n)
        for (let i = 0; i < n.d; i += n.d > 6 && i ? 2 : 4) {
          if (dira()) continue;
          const v = Math.min(3, Math.floor(((n.m - lo) / (hi - lo + 1)) * 4));
          x.shot(x.dry, x.e.bank.get('brum ' + v), t + (n.s + i) * x.sd, i ? 0.34 : 0.55, 2 ** ((x.zb - 39) / 12));
        }
    }
  },
  velryba: {
    bpm: 0.62,
    takty: 6,
    f(x, _s, l, t, dira) {
      const dl = { ...l, n: l.n.filter(n => n.d >= 4) },
        ev: Ev[] = [];
      for (const [o, v] of [
        [x.dry, 0.2],
        [x.wet, 0.3]
      ] as [AudioNode, number][])
        x.phrases(ev, dl, 0, (p, q) =>
          x.sing(o, p, q, v, {
            w: 'lampa',
            cut: 1500,
            vib: 34,
            vf: 4.7,
            det: 0,
            glide: 0.55,
            a: 0.5,
            rel: 0.6,
            sc: 420,
            one: true,
            tr: -12,
            air: 0.03
          })
        );
      x.ted(ev, t, dira);
    }
  },
  sbor: {
    bpm: 0.88,
    f(x, _s, l, t, dira) {
      for (const n of l.n) {
        if (dira()) continue;
        for (const [tr, v] of [
          [-12, 0.2],
          [0, 0.13],
          [-24, 0.12]
        ]) {
          const { b, r } = x.e.bank.pad('hum', n.m + tr),
            q = t + n.s * x.sd,
            d = n.d * x.sd * (n.end ? 0.75 : 1),
            g = x.e.g(0),
            z = x.c.createBufferSource();
          z.buffer = b;
          z.loop = true;
          z.playbackRate.setValueAtTime(r * 0.985, Math.max(0.01, q));
          z.playbackRate.setTargetAtTime(r, Math.max(0.01, q), 0.07);
          g.gain.setValueAtTime(0, Math.max(0.01, q));
          g.gain.setTargetAtTime(v, Math.max(0.01, q), 0.07);
          g.gain.setTargetAtTime(0, Math.max(0.02, q + d), 0.09);
          z.connect(g);
          g.connect(x.dry);
          g.connect(x.e.g(0.4)).connect(x.wet);
          x.run(z, Math.max(0.01, q), q + d + 0.7, g, (Math.abs(n.s) * 0.13) % b.duration);
        }
      }
    }
  },
  housle: { f: (x, _s, l, t, dira) => mel(x, l, t, 'housle', 0.2, dira) },
  varhany: {
    bpm: 0.84,
    f(x, s, l, t, dira) {
      const ev: Ev[] = [];
      for (const [tr, v] of [
        [0, 0.09],
        [12, 0.05],
        [19, 0.02]
      ])
        x.phrases(ev, l, 0, (p, q) =>
          x.sing(x.dry, p, q, v, { w: 'fletna', cut: 5200, vib: 0, det: 2, a: 0.05, rel: 0.12, sc: 0, glide: 0.004, tr })
        );
      x.ted(ev, t, dira);
      akordy(
        x,
        s,
        (c, q) => {
          for (const m of [c.b, ...c.p.slice(0, 3)])
            x.note(x.dry, 'soft', m, q, s.K.bar * x.sd * 0.97, 0.06, { cut: 1500, a: 0.08, sus: 1, rel: 0.09 });
        },
        t
      );
    }
  },
  duduk: {
    f(x, s, l, t, dira) {
      mel(x, l, t, 'duduk', 0.2, dira);
      // druhý duduk drží prodlevu pod prvním
      const m = x.z0 - 12;
      for (let i = 0; i < 4; i++)
        x.sing(x.dry, [{ s: 0, d: s.K.bar * 2 - 2, m, end: true }], t + i * 2 * s.K.bar * x.sd, 0.07, {
          w: 'platek',
          cut: 900,
          one: true,
          a: 0.3,
          rel: 0.3,
          vib: 6,
          air: 0.05,
          sc: 20
        });
    }
  },
  dutar: { f: (x, _s, l, t, dira) => mel(x, l, t, 'dut', 0.16, dira) }
};
/** Zahraje osm taktů nápěvu kraje a vrátí, jak dlouho to trvalo. Díry jsou pořád na jiných místech, ale vždycky tam jsou. */
function zahraj(s: Studio, hra: string) {
  const H = NASTROJ[hra],
    { K } = s,
    takty = H.takty || 8,
    x = new Hrajek(s.e, K.bpm[0] * 0.94 * (H.bpm || 1)),
    d = K.D.A.lead,
    l = { ...d, n: d.n.filter(n => n.s < takty * K.bar - 1).map(n => ({ ...n })) },
    t0 = s.t + 0.05 - Math.min(0, l.n[0].s) * x.sd;
  let od = 0;
  // aspoň dvě a nejvýš čtyři místa, kde se hráč ztratil
  const dira = () => {
    od++;
    if (od < 4 || s.r() > 0.17) return false;
    od = 0;
    return true;
  };
  H.f(x, s, l, t0, dira);
  return t0 - s.t + takty * K.bar * x.sd + 1.4;
}

/** Upeče hlas. Běží mimo hlavní vlákno; co z banky chybí, dopeče se předtím taky vedle. */
async function nahraj(d: VlnaD, bank: Bank, K: Kraj): Promise<Nahravka> {
  const R = DRUHY[d.d] || DRUHY.prosba,
    sr = R.sr || 24000,
    novy = () => {
      const oc = new OfflineAudioContext(1, (R.max || 30) * sr, sr),
        e = Engine.maly(oc, bank, oc.destination, K, R.dozvuk || 0),
        s = new Studio(e, e.mus, d, K);
      R.f(s);
      return { oc, s };
    };
  // Nejdřív nasucho: co banka ještě nemá, dopeče se. Jinak by hlas napoprvé hrál z náhradních tónů a podruhé zněl jinak.
  await Promise.all(bank.nasucho(novy).map(k => new Promise<void>(f => bank.when(k, f))));
  const { oc, s } = novy();
  const x = (await oc.startRendering()).getChannelData(0),
    // hlasitost podle toho, co v nahrávce opravdu zní
    kusy = s.rez.map(([a, b]) => {
      const n = Math.min(x.length, Math.ceil(b * sr));
      return K0.filt(x.slice((a * sr) | 0, n) as Arr, [K0.HP(60, 0.7, sr)]);
    }),
    po = kusy.map((y, i) => R.po?.(y, sr, d, i) || y),
    b = po.map(y => {
      const L = nahlas(y, sr);
      K0.gain(db(clamp((['ticho', 'vysilac'].includes(d.d) ? -31 : -21) - L, -30, 40)), y);
      const p = K0.peak(y);
      if (p > 0.9) for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] * (0.9 / p) * 1.3) / 1.3 / 0.9;
      if (!R.smycka || d.d === 'cisla') K0.edges(sr, 0.004, 0.03, y);
      const q = new AudioBuffer({ length: y.length, sampleRate: sr, numberOfChannels: 1 });
      q.copyToChannel(y, 0);
      return q;
    });
  return { b, smycka: !!R.smycka, pauza: R.pauza || [1, 2], sum: R.sum ?? 1, pasmo: R.pasmo || 3400 };
}
/** Hlasitost řeči (LUFS bez pauz). */
function nahlas(x: Arr, sr: number) {
  const y = K0.filt(x.slice() as Arr, [K0.HS(1681, 4, sr), K0.HP(38, 0.5, sr)]),
    w = (sr * 0.1) | 0,
    B: number[] = [];
  for (let i = 0; i + w <= y.length; i += w) {
    let s = 0;
    for (let j = 0; j < w; j++) s += y[i + j] ** 2;
    B.push(s / w);
  }
  const m = Math.max(...B, 1e-12) * 0.03,
    z = B.filter(v => v > m);
  return -0.7 + 10 * Math.log10(z.reduce((a, v) => a + v, 0) / (z.length || 1) + 1e-12);
}

/** Jeden znějící hlas: přehrává obměny a vede je přijímačem, nebo místem. */
class Vlna {
  private vst: GainNode;
  private konc: GainNode;
  private pan: StereoPannerNode;
  private f: BiquadFilterNode;
  private sg: GainNode = null;
  private un: GainNode = null;
  private pi: OscillatorNode = null;
  private pg: GainNode = null;
  private zdr = new Set<AudioScheduledSourceNode>();
  private dal: number;
  private posl = -1;
  private r: Rng;
  pryc = 0;
  hlas = 0;
  constructor(
    private e: Engine,
    public klic: string,
    public d: VlnaD,
    private n: Nahravka,
    public radio: boolean,
    o: VlnaO
  ) {
    const c = e.c;
    this.r = rng('hraj' + d.id);
    this.vst = e.g();
    this.konc = e.g(0);
    this.pan = c.createStereoPanner();
    this.dal = c.currentTime + 0.06;
    if (radio) {
      // malý přijímač: úzké pásmo, rozechvělá blána, únik a šum mezi slovy
      const sh = c.createWaveShaper();
      sh.curve = new Float32Array(1025).map((_, i) => Math.tanh((i / 512 - 1) * 2.2) / 2.2);
      this.f = e.flt('lowpass', n.pasmo, 0.8);
      this.un = e.g();
      this.vst
        .connect(e.flt('highpass', n.pasmo > 4500 ? 170 : 320, 0.9))
        .connect(e.flt('peaking', 1250, 1, n.pasmo > 4500 ? 2 : 5))
        .connect(sh)
        .connect(this.un)
        .connect(this.f)
        .connect(this.konc);
      this.sg = e.g(0);
      const s = c.createBufferSource();
      s.buffer = e.bank.hiss();
      s.loop = true;
      s.connect(e.flt('bandpass', 1500, 0.5))
        .connect(this.sg)
        .connect(this.konc);
      s.start(c.currentTime, 0.7);
      this.pg = e.g(0);
      this.pi = c.createOscillator();
      this.pi.frequency.value = 900 + (hash(d.id) % 700);
      this.pi.connect(this.pg).connect(this.f);
      this.pi.start();
      for (const [f, p, k] of [
        [0.11, this.un.gain, 0.13],
        [0.043, this.un.gain, 0.1],
        [0.07, this.pi.frequency, 70]
      ] as [number, AudioParam, number][]) {
        const l = c.createOscillator();
        l.frequency.value = f;
        l.connect(e.g(k)).connect(p);
        l.start();
        this.zdr.add(l);
      }
      this.zdr.add(s).add(this.pi);
      this.konc.connect(e.hlasy);
    } else {
      this.f = e.flt('lowpass', 9000, 0.6);
      this.vst.connect(this.f).connect(this.konc).connect(this.pan).connect(e.fx);
    }
    if (n.smycka) {
      const s = c.createBufferSource();
      s.buffer = n.b[0];
      s.loop = true;
      s.connect(this.vst);
      s.start(this.dal);
      this.zdr.add(s);
    }
    this.set(o, 0.09);
  }
  set(o: VlnaO, tau = 0.16) {
    const t = this.e.c.currentTime,
      v = clamp(o.v ?? 1, 0, 1.5),
      sig = clamp(o.sig ?? 1),
      T = (p: AudioParam, x: number) => p.setTargetAtTime(x, t, tau);
    this.hlas = v;
    if (this.pryc) return;
    T(this.konc.gain, v * (this.radio ? 1 : 1.4));
    if (this.radio) {
      T(this.vst.gain, sig ** 1.1);
      T(this.sg.gain, this.n.sum * (0.02 + 0.5 * (1 - sig) ** 1.4));
      T(this.pg.gain, this.n.sum * 0.014 * clamp((1 - sig) * 1.6));
      T(this.f.frequency, this.n.pasmo * (0.62 + 0.38 * sig));
    } else {
      const tl = clamp(o.tlum ?? 0);
      T(this.f.frequency, (1300 + 9500 * clamp(v)) * (260 / 9000) ** tl);
      T(this.pan.pan, clamp(o.pan ?? 0, -1, 1));
    }
  }
  tick() {
    const { e } = this,
      t = e.c.currentTime;
    if (!this.radio && this.hlas > 0.01) e.ozvi(0.6);
    if (this.n.smycka || this.pryc || t < this.dal - 0.3) return;
    // živý člověk: jiná věta než minule, jindy delší ticho
    let i = (this.r() * this.n.b.length) | 0;
    if (i === this.posl) i = (i + 1) % this.n.b.length;
    this.posl = i;
    const s = e.c.createBufferSource(),
      a = Math.max(t + 0.02, this.dal);
    s.buffer = this.n.b[i];
    s.connect(this.vst);
    s.onended = () => {
      this.zdr.delete(s);
      s.disconnect();
    };
    s.start(a);
    this.zdr.add(s);
    this.dal = a + s.buffer.duration + this.r.f(...this.n.pauza);
  }
  konec(s = 0.35) {
    if (this.pryc) return;
    const t = this.e.c.currentTime,
      g = this.konc.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0, t, s / 4);
    this.pryc = t + s * 1.6 + 0.1;
  }
  uklid() {
    for (const s of this.zdr) {
      s.onended = null;
      try {
        s.stop();
      } catch {}
      s.disconnect();
    }
    this.zdr.clear();
    for (const x of [this.vst, this.konc, this.pan]) x.disconnect();
  }
}

export class Vlny {
  private cur: Vlna = null;
  private old: Vlna[] = [];
  /** Co má znít; než se upeče, čeká se vedle. */
  private chce: { d: VlnaD; o: VlnaO; klic: string } = null;
  private sklad = new Map<string, Nahravka>();
  private pece = new Set<string>();
  constructor(private e: Engine) {}
  get zni() {
    return !!this.cur || this.old.length > 0 || !!this.chce;
  }
  /** Jak moc je zrovna slyšet hlas: podle toho mu uhne hudba. */
  get slyset() {
    const x = this.cur;
    return x && this.chce && !x.pryc ? clamp(x.hlas * (x.radio ? clamp(this.chce.o.sig ?? 1) : 1)) : 0;
  }
  /** Totéž jen v přijímači: tam mu uhne éter. */
  get sila() {
    return this.cur?.radio ? this.slyset : 0;
  }
  /** Moskva ladí s hudbou místa, ostatní znějí tak, jak je natočili doma. */
  private kraj = (d: VlnaD) => (d.d === 'moskva' ? this.e.kr : kraj(d.kraj));
  private id = (d: VlnaD) => [d.id, d.d, d.kod || '', d.d === 'moskva' ? this.e.kr.t : ''].join(' ');
  /** Upečený hlas, pokud už je po ruce; jinak se začne péct. */
  nahravka(d: VlnaD): AudioBuffer | null {
    const n = this.sklad.get(this.id(d));
    if (n === undefined) this.priprav(d);
    return n?.b[0] || null;
  }
  set(d: VlnaD | null, o: VlnaO = {}) {
    if (!d) {
      this.chce = null;
      this.cur?.konec();
      this.uloz();
      return;
    }
    const klic = this.id(d) + (o.radio ? ' r' : '');
    this.chce = { d, o, klic };
    if (this.cur?.klic === klic) this.cur.set(o);
    else this.spust();
  }
  /** Upeče hlas do zásoby, ať pak začne hned. */
  priprav(d: VlnaD) {
    const k = this.id(d);
    if (this.sklad.has(k) || this.pece.has(k)) return;
    this.pece.add(k);
    nahraj(d, this.e.bank, this.kraj(d))
      .then(n => {
        this.sklad.set(k, n);
        // paměť: drží se jen pár posledních
        for (const q of this.sklad.keys()) if (this.sklad.size > 7 && q !== k && !this.cur?.klic.startsWith(q)) this.sklad.delete(q);
        this.spust();
      })
      .catch(x => {
        // radši ticho než zaseknutá hra; hlas se prostě neozve
        console.warn('hlas', d.id, x);
        this.sklad.set(k, null);
      })
      .finally(() => this.pece.delete(k));
  }
  private uloz() {
    if (this.cur?.pryc) {
      this.old.push(this.cur);
      this.cur = null;
    }
  }
  private spust() {
    const w = this.chce;
    if (!w || this.cur?.klic === w.klic) return;
    const n = this.sklad.get(this.id(w.d));
    if (n === undefined) return this.priprav(w.d);
    this.cur?.konec();
    this.uloz();
    if (n) this.cur = new Vlna(this.e, w.klic, w.d, n, !!w.o.radio, w.o);
  }
  /** Utne hlas, jako když někdo vytáhne šňůru. */
  utni() {
    this.chce = null;
    this.cur?.konec(0.05);
    this.uloz();
  }
  /** Smyčka zmlkne, dvě vteřiny nic, a pak se ten člověk zeptá přímo tebe, zblízka a bez rádia. Vrátí, kdy domluví. */
  odpovi(d: VlnaD): number {
    this.utni();
    const { e } = this,
      a = VEK[clamp(Math.round(d.vek ?? hash(d.id) % 4), 0, 3)],
      n = e.flt('peaking', 190, 0.8, 5),
      p = e.c.createStereoPanner();
    p.pan.value = hash(d.id) % 2 ? 0.42 : -0.42;
    n.connect(e.g(1.15)).connect(p).connect(e.hlasy);
    const s = mluv(e, n, e.c.currentTime + 2, d.id, {
      zena: d.zena,
      vek: a[0] + (hash(d.id + 'vek') % (a[1] - a[0])),
      nalada: 0,
      n: 5,
      otazka: 1,
      co: 777,
      tempo: 0.7,
      dech: 0.7
    });
    setTimeout(() => p.disconnect(), (s + 3) * 1000);
    return 2 + s;
  }
  tick() {
    const t = this.e.c.currentTime;
    this.cur?.tick();
    for (const x of this.old) if (t > x.pryc) x.uklid();
    this.old = this.old.filter(x => t <= x.pryc);
  }
}

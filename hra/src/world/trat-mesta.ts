// Trať podél kraje města: hlavní kolej, po které jezdí vlaky samy (world/vlaky.ts), odstavná kolej pro vozidla hráče,
// nástupiště s čekárnou a přejezdy, kde ji kříží ulice. Pruh stojí na straně, odkud se hráč dívá, ať vlak nic neschová.
import type { GB } from '../render/geo';
import type { Stavitel } from './stavitel';
import type { Pruh, Ulice } from './rozvrh';
import type { Estate, Trat } from './estate';
import { napis, nos } from './dominanty';
import { mostPres } from './props-zast';
import { hash, rng, type Rng } from '../core/rng';
const PI = Math.PI,
  /** napříč pruhem od města ven: odstavná kolej, hlavní kolej, nástupiště */ OD = 2.8,
  HL = 7.1,
  N0 = 9.2,
  N1 = 12.4,
  SIR = 13,
  /** jak daleko za kraj mapy most pokračuje, než zmizí v mlze */ ZA_MOSTEM = 88,
  /** jak dlouhá smí být odstavná kolej: lokomotiva a deset vagonů */ DLOUHA = 150;
export interface TratO {
  /** jen koleje: žádná čekárna ani nástupiště */ holo?: boolean;
  /** všechno svítí */ sviti?: boolean;
}
/** Topí a svítí se v čekárně? Z ulice i z vlaku je to pořád ta samá. Kamna nečekají na proud. */
export const topiSe = (jm: string): boolean => rng(hash(jm + 'cekarna')).ch(0.7);
/** Položí trať do města dřív, než v něm cokoliv vyroste. */
export function trat(m: Stavitel, T: Pruh, S: Ulice[], start: [number, number], jm?: string, o0: TratO = {}) {
  const sv = T.svisle,
    s = T.s0,
    P = (a: number, b: number): [number, number] => (sv ? [b, a] : [a, b]),
    konec = sv ? m.h : m.w,
    r = rng(m.seed ^ 0x7a71),
    pr = S.filter(q =>
      sv ? q[2] - q[0] > q[3] - q[1] && q[2] > s + 1 && q[0] < s + SIR : q[3] - q[1] > q[2] - q[0] && q[3] > s + 1 && q[1] < s + SIR
    )
      .map(q => (sv ? [q[1], q[3]] : [q[0], q[2]]) as [number, number])
      .sort((a, b) => a[0] - b[0]),
    /** co stojí na pevné zemi: na mostě není ani odstavná kolej, ani nástupiště */ zem = T.breh === undefined ? T.a1 : Math.min(T.a1, T.breh),
    /** trať tu končí zarážkou, k ní se dá dojet až na doraz */ kon = T.a1 < konec,
    // mezi přejezdy: nástupiště stojí v nejdelší mezeře poblíž vjezdu
    meze = [T.a0 + 4, ...pr.flatMap(q => [q[0] - 4, q[1] + 4]), zem - (kon ? 1 : 4)],
    M: [number, number][] = [];
  for (let i = 0; i < meze.length; i += 2) if (meze[i + 1] - meze[i] > 20) M.push([meze[i], meze[i + 1]]);
  const u = sv ? start[1] : start[0],
    dal = (q: [number, number]) => Math.max(q[0] - u, 0, u - q[1]),
    g = M.sort((a, b) => Math.min(66, b[1] - b[0]) - dal(b) * 0.12 - (Math.min(66, a[1] - a[0]) - dal(a) * 0.12))[0] || [T.a0 + 4, zem - 4],
    len = g[1] - g[0],
    // výhybka míří k tomu konci, kudy se vyjíždí do polí
    ven: [boolean, boolean] = [T.a0 <= 0, T.a1 >= konec],
    /** kam míří výhybka: od mostu dál, ať se na odstavnou kolej vejde celý vlak */ vyj = ven[1] && T.breh === undefined ? 1 : -1,
    lo = Math.min(58, len - 17),
    // odstavná kolej pokračuje přes přejezdy podél celého města: vejde se na ni vlak i s vagony
    dl = Math.max(lo, kon ? zem - g[0] - 15 : Math.min(DLOUHA, vyj > 0 ? g[1] - 15 - T.a0 - 6 : zem - 6 - g[0] - 15)),
    ao: [number, number] = vyj > 0 ? [g[1] - 15 - dl, g[1] - 15] : [g[0] + 15, g[0] + 15 + dl],
    ln = Math.min(40, len - 14),
    stred = vyj > 0 ? g[1] - 15 - lo / 2 : g[0] + 15 + lo / 2,
    a0 = Math.max(g[0] + 1, Math.min(g[1] - ln - 8, stred - ln / 2 - 2)),
    t: Trat = {
      svisle: sv,
      hl: s + HL,
      od: s + OD,
      nast: [s + N0, s + N1],
      a: [T.a0, T.a1],
      ao,
      str: stred,
      an: [a0, a0 + ln],
      pr,
      ven,
      vyj,
      ...(o0.holo ? { holo: 1 as const } : {}),
      ...(T.breh !== undefined && !kon ? { most: [T.breh, T.a1] as [number, number] } : {}),
      ...(T.breh !== undefined && kon ? { kon: T.a1 } : {})
    };
  m.E.trat = t;
  const [x0, z0] = P(T.a0, s),
    [x1, z1] = P(T.breh ?? T.a1, s + SIR);
  m.drzi(x0, z0, x1, z1);
  m.kolej(...P(T.a0, t.hl), ...P(zem, t.hl));
  if (t.most) {
    // koleje vedou po mostě dál, pod nimi je voda nebo led a na most se nechodí
    const q = m.E.koleje![m.E.koleje!.length - 1];
    [q[2], q[3]] = P(T.a1, t.hl);
    m.zaber(...P(t.most[0] + 1, t.hl - 3), ...P(t.most[1], t.hl + 3), 1);
    for (const o of [-4, 4]) m.lampa(...P(t.most[0] - 2, t.hl + o), 0, true);
  }
  if (t.kon !== undefined) {
    // konečná: za zarážkami lampa a lavička, ze které je vidět na vodu
    m.zaber(...P(t.kon - 0.2, t.hl - 1.5), ...P(t.kon + 1, t.hl + 1.5), 1);
    m.zaber(...P(t.kon - 0.2, t.od - 1.5), ...P(t.kon + 1, t.od + 1.5), 1);
    m.lampa(...P(t.kon + 3, (t.od + t.hl) / 2), 0, true);
    m.vec('lavicka', ...P(t.kon + 5, t.hl), sv ? 0 : PI / 2);
  }
  m.kolej(...P(ao[0], t.od), ...P(ao[1], t.od));
  const pas = (a: number, b: number, c: number, d: number, f: (x0: number, z0: number, x1: number, z1: number) => void) => f(...P(a, b), ...P(c, d));
  if (!o0.holo) pas(t.an[0] - 1, t.nast[0], t.an[1] + 1, t.nast[1], (a, b, c, d) => m.dlazba(a, b, c, d, 235));
  // čekárna na konci nástupiště, čelem k hráči; u ní cedule, lavičky, hodiny a lampy
  const ry = sv ? PI / 2 : 0,
    dej = (k: string, a: number, b: number, o: { on?: boolean; txt?: string } = {}, y = 0) => m.vec(k, ...P(a, b), ry + y, o),
    c = t.an[0] + 3.5;
  if (o0.holo) {
    for (const q of pr) {
      dej('kriz_prejezd', q[0] - 1.6, s + 0.4, { on: true }, PI);
      dej('kriz_prejezd', q[1] + 1.6, s + 11, { on: true });
    }
    return;
  }
  dej('cekarna', c, s + 10.9, { on: o0.sviti ?? topiSe(jm || ''), txt: jm });
  dej('cedule_stanice', c + 8.5, s + 11.9, { txt: jm });
  dej('hodiny_ulice', c + 13.5, s + 11.7, { on: true });
  // pěší přechod od města: fošny přes obě koleje a k nim vyšlapaná cesta
  const pes = [c + 11, c + 21, t.an[1] - 3].find(a => a < t.an[1] - 1 && !pr.some(q => a > q[0] - 4 && a < q[1] + 4) && !vyhybkaU(t, a));
  if (pes !== undefined) {
    t.pes = pes;
    m.pesina(P(pes, s - 7), P(pes, s + 0.6));
  }
  // z lavičky se kouká na vlak
  for (const k of [17, 26]) if (c + k < t.an[1] - 2) dej('lavicka', c + k, s + 11.6, {}, PI);
  for (const k of [5.2, 15.4, 23, 31]) if (c + k < t.an[1]) m.lampa(...P(c + k, s + 11.9), ry + PI, o0.sviti || r.ch(0.6));
  if (c + 20 < t.an[1]) dej('barel', c + 20.5, s + 11.7, { on: r.ch(0.6) });
  for (const [a, z] of [
    [t.an[0] - 8, 1],
    [t.an[1] + 7, 0]
  ])
    if (a > T.a0 + 2 && a < T.a1 - 2 && !pr.some(q => a > q[0] - 2 && a < q[1] + 2))
      dej('semafor_trat', a, s + (z ? 9.6 : 4.95), { on: r.ch(0.5) }, ((z ? -1 : 1) * (sv ? -1 : 1) * PI) / 2);
  for (const q of pr) {
    dej('kriz_prejezd', q[0] - 1.6, s + 0.4, { on: true }, PI);
    dej('kriz_prejezd', q[1] + 1.6, s + 11, { on: true });
  }
  m.misto(...P(c + 10, s + 10.4), 'nadrazi');
  m.misto(...P(stred + 9, s + 0.4), 'nadrazi');
}
/** Zasahuje obdélník do pruhu trati? Tam se nesmí stavět ani hloubit. */
export const vTrati = (E: Estate, x0: number, z0: number, x1: number, z1: number) => {
  const t = E.trat;
  if (!t) return false;
  const [a, b, c, d] = t.svisle ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  return b > t.od - 1.8 && a < t.nast[1] + 0.2 && d > t.a[0] && c < t.a[1];
};
/** Kolik metrů měří výhybka mezi odstavnou a hlavní kolejí. */
const VYHYBKA = 14;
/** Osa výhybky: esíčko z konce odstavné koleje na hlavní, na straně, kudy se vyjíždí. `q` od 0 do 1. */
const osaVyhybky = (t: NonNullable<Estate['trat']>, q: number): [number, number] => {
  const k = t.vyj;
  return [(k > 0 ? t.ao[1] : t.ao[0]) + k * VYHYBKA * q, t.od + (t.hl - t.od) * q * q * (3 - 2 * q)];
};
/** Vede tudy výhybka? Přes ni fošny položit nejde. */
const vyhybkaU = (t: NonNullable<Estate['trat']>, a: number) => {
  const v = (a - osaVyhybky(t, 0)[0]) / (t.vyj * VYHYBKA);
  return v > -0.12 && v < 1.12;
};
/** Leží dlaždice na kolejích (hlavní, odstavné nebo na výhybce mezi nimi)? Tudy jezdí vlaky a nic tu stát nesmí. */
export const naKolejich = (E: Estate, x: number, z: number) => {
  const t = E.trat;
  if (!t) return false;
  const [p, q] = t.svisle ? [z + 0.5, x + 0.5] : [x + 0.5, z + 0.5],
    v = (p - osaVyhybky(t, 0)[0]) / (t.vyj * VYHYBKA);
  if (v >= 0 && v <= 1 && Math.abs(q - osaVyhybky(t, v)[1]) < 1.7) return true;
  return (Math.abs(q - t.hl) < 1.7 && p > t.a[0] && p < t.a[1]) || (Math.abs(q - t.od) < 1.7 && p > t.ao[0] && p < t.ao[1]);
};
/** Zarážka na konečné: hráz z pražců zasypaná pískem, napříč červenobílé břevno a na něm svítilna. */
function konecna(g: GB, r: Rng, p: [number, number, number], sv: boolean) {
  const D = ['#6b5239', '#5c4630', '#77603f'],
    // osa z modelu míří od kolejí k vodě: hráz je vzadu nízká, aby bylo vidět i zezadu, že drží písek
    bok = (i: number) => 2.5 - i * 0.42;
  g.at(...p, g => {
    if (!sv) g.ry(PI / 2);
    for (const x of [-1.25, 1.25])
      for (let i = 0; i < 4; i++)
        g.at(x + r.f(-0.03, 0.03), 0.04 + i * 0.25, bok(i) / 2 - 0.1, g => g.box(0.26, 0.24, bok(i), r.pick(D), { j: 0.1 }));
    for (let i = 0; i < 5; i++) g.at(0, 0.04 + i * 0.25, 0, g => g.box(2.7, 0.24, 0.26, r.pick(D), { j: 0.1 }));
    // písek klesá od čela dozadu a vzadu se sype přes poslední pražec
    for (let i = 0; i < 5; i++) g.at(0, 0, 0.35 + i * 0.44, g => g.box(2.3, 1.14 - i * 0.2, 0.5, '#a58a5c', { j: 0.22 }));
    g.at(0.2, 0, 2.6, g => g.cyl(0.3, 1.05, 0.28, '#9a8056', { seg: 7, j: 0.2 }));
    // břevno nad hrází je vidět z obou stran
    for (const x of [-0.95, 0.95]) g.at(x, 0.1, -0.18, g => g.box(0.2, 1.62, 0.22, '#3a3f42', { j: 0.08 }));
    for (let i = 0; i < 6; i++) g.at(-1.3 + i * 0.52, 1.36, -0.16, g => g.box(0.515, 0.4, 0.3, i % 2 ? '#d9d2c2' : '#a8382a', { j: 0.05 }));
    g.at(0, 1.76, -0.16, g => {
      g.cyl(0.05, 0.05, 0.22, '#2b3033', { seg: 7 });
      g.at(0, 0.22, 0, g => g.box(0.28, 0.32, 0.22, '#2b3033', { j: 0.06 }));
      for (const z of [-0.12, 0.12]) g.at(0, 0.38, z, g => g.sph(0.09, '#ff5a3c', { e: 2.6, seg: 8 }));
    });
  });
}
/** Všechno, co k trati patří a není to věc: odstavná kolej, výhybka, prkna na přejezdech, hrana nástupiště. */
export function trat3d(E: Estate, g: GB) {
  const t = E.trat;
  if (!t) return;
  const r = rng(E.seed ^ 0x2f11),
    sv = t.svisle,
    P = (a: number, y: number, s: number): [number, number, number] => (sv ? [s, y, a] : [a, y, s]),
    /** délka podél trati, výška, šířka napříč */
    kv = (a: number, y: number, s: number, l: number, h: number, w: number, c: string, o: object = {}, ry = 0) =>
      g.at(...P(a, y, s), g => g.box(sv ? w : l, h, sv ? l : w, c, o), ry),
    prazec = (a: number, s: number, w = 2.3) =>
      kv(a, 0, s + r.f(-0.05, 0.05), 0.26, 0.13, w + r.f(-0.12, 0.12), r.pick(['#4a3a2a', '#54432f', '#3e3126']), { j: 0.2 }, r.f(-0.03, 0.03)),
    kolej = (a: number, b: number, s: number) => {
      for (const o of [-0.76, 0.76]) {
        kv((a + b) / 2, 0.12, s + o, b - a, 0.05, 0.15, '#4d3a30', { e: -0.2 });
        kv((a + b) / 2, 0.16, s + o, b - a, 0.12, 0.075, '#8d8a86', { e: -0.55 });
      }
    };
  for (let a = t.ao[0] + 0.3; a < t.ao[1]; a += 0.72) if (!r.ch(0.05)) prazec(a, t.od);
  kolej(t.ao[0], t.ao[1], t.od);
  // výhybka na hlavní kolej
  const N = 12,
    k = t.vyj,
    B = Array.from({ length: N + 1 }, (_, i) => osaVyhybky(t, i / N));
  for (let i = 0; i < N; i++) {
    const [a, b] = [B[i], B[i + 1]];
    for (const o of [-0.76, 0.76]) {
      const n = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ox = (-(b[1] - a[1]) / n) * o * k,
        os = ((b[0] - a[0]) / n) * o * k;
      nos(g, P(a[0] + ox, 0.21, a[1] + os), P(b[0] + ox, 0.21, b[1] + os), 0.075, 0.13, '#8d8a86', { e: -0.55 });
    }
    prazec((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, i > 8 ? 3 : 2.4);
  }
  // stojan výhybky se závažím
  g.at(...P(osaVyhybky(t, 13 / VYHYBKA)[0], 0, t.od - 0.4), g => {
    g.box(0.5, 0.16, 0.5, '#3a3f42', { j: 0.1 });
    g.at(0, 0.16, 0, g => g.cyl(0.04, 0.05, 0.75, '#4a5054', { seg: 8 }));
    g.at(0.2, 0.62, 0, g => g.sph(0.13, '#23282b', { seg: 8 }));
    g.at(0, 0.92, 0, g => g.box(0.24, 0.24, 0.04, '#e8e2d2', { j: 0.05 }));
  });
  // konečná: velké zarážky zasypané pískem na obou kolejích
  if (t.kon !== undefined) {
    for (const s of [t.hl, t.od]) konecna(g, r, P(t.kon + 0.4, 0, s), sv);
  }
  if (t.most) mostPres(g, r, P(t.most[0], 0, t.hl), t.most[1] - t.most[0] + ZA_MOSTEM, sv);
  // zarážka na konci odstavné koleje
  if (t.kon === undefined || k > 0)
    g.at(...P(k > 0 ? t.ao[0] : t.ao[1], 0, t.od), g => {
      if (sv) g.box(2.3, 0.28, 0.4, '#5c4630', { j: 0.1 });
      else g.box(0.4, 0.28, 2.3, '#5c4630', { j: 0.1 });
      for (const o of [-0.76, 0.76]) g.at(sv ? o : 0, 0.2, sv ? 0 : o, g => g.box(0.22, 0.85, 0.22, '#5c4630', { j: 0.1 }));
      g.at(0, 0.82, 0, g => (sv ? g.box(2.4, 0.34, 0.3, '#9a3524', { j: 0.08 }) : g.box(0.3, 0.34, 2.4, '#9a3524', { j: 0.08 })));
    });
  // přejezdy: mezi kolejnicemi prkna, kolem nich taky
  for (const [a, b] of t.pr)
    for (const s of [t.hl, t.od]) {
      if (s === t.od && (b < t.ao[0] || a > t.ao[1])) continue;
      for (const o of [-1.12, -0.42, -0.02, 0.4, 1.12])
        for (let q = a - 0.4; q < b + 0.4; q += 2.05) if (!r.ch(0.04)) kv(q + 1, 0.12 + r.f(0, 0.02), s + o, 2, 0.11, 0.34, r.pick(['#5b4a36', '#66533c', '#4f402f']), { j: 0.14 }); // prettier-ignore
    }
  if (t.pes !== undefined && !t.holo) {
    // fošny napříč tratí, na kraji sloupek s výstrahou
    for (let s = t.od - 1.9; s < t.nast[0] - 0.2; s += 0.42) {
      const kol =
        [t.hl, t.od].some(q => Math.abs(Math.abs(s - q) - 0.76) < 0.16) && (Math.abs(s - t.hl) < 1.2 || (t.pes > t.ao[0] && t.pes < t.ao[1]));
      if (!kol && !r.ch(0.05))
        kv(
          t.pes + r.f(-0.08, 0.08),
          0.11 + r.f(0, 0.02),
          s,
          2.1 + r.f(-0.1, 0.1),
          0.1,
          0.36,
          r.pick(['#6b573f', '#776146', '#5c4a35']),
          { j: 0.1 },
          r.f(-0.02, 0.02)
        );
    }
    g.at(...P(t.pes - 1.5, 0, t.od - 2.1), g => {
      if (sv) g.ry(PI / 2);
      g.cyl(0.045, 0.05, 1.5, '#3a3f42', { seg: 7 });
      g.at(0, 1.22, 0.05, g => {
        g.box(1.1, 0.44, 0.04, '#d9a83a', { j: 0.05 });
        g.at(0, 0.22, 0.026, g => napis(g, 'БЕРЕГИСЬ', 0.12, '#1d1a17', { t: 0.026 }));
        g.at(0, 0.05, 0.026, g => napis(g, 'ПОЕЗДА', 0.12, '#1d1a17', { t: 0.026 }));
      });
    });
  }
  // nástupiště: nízká hrana s bílým pruhem
  const [a0, a1] = t.holo ? [0, 0] : t.an;
  for (let q = a0; q < a1 - 0.1; q += 2)
    kv(q + 1, 0, t.nast[0] - 0.1, 1.97, 0.26 + r.f(-0.02, 0.02), 0.42, r.pick(['#8d887c', '#98928a', '#7f7b72']), { j: 0.1 });
  for (let q = a0 + 0.2; q < a1 - 1; q += 1.4) if (!r.ch(0.18)) kv(q + 0.4, 0.262, t.nast[0] - 0.12, 0.84, 0.012, 0.2, '#d8d2c2', { j: 0.05 });
  // hromádka pražců a kolejnic pro toho, kdo chce trať spravit
  const h = P(t.str - 6, 0, t.od - 2.2);
  g.at(h[0], 0, h[2], g => {
    if (sv) g.ry(PI / 2);
    for (let y = 0; y < 3; y++) for (let i = 0; i < 4 - y; i++) g.at(r.f(-0.08, 0.08), y * 0.2, (i - (3 - y) / 2) * 0.3, g => g.box(2.4, 0.18, 0.26, r.pick(['#4a3a2a', '#5a4833', '#3e3126']), { j: 0.16 }), r.f(-0.04, 0.04)); // prettier-ignore
    for (let i = 0; i < 3; i++) g.at(4.6, 0.02, (i - 1) * 0.22, g => g.box(5.2, 0.14, 0.1, '#6d625a', { e: -0.4, j: 0.08 }), r.f(-0.02, 0.02));
  });
}

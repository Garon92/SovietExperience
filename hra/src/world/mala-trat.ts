// Zastávky na trati zblízka: každá má koleje podél jižního kraje, odstavnou kolej pro hráčův vlak a jednu věc, která chce opravit.
// Opravená zastávka (po) svítí, je uklizená a stojí v ní to, co předtím leželo.
import type { P2 } from './level';
import type { Estate, Prop as Put } from './estate';
import { hash } from '../core/rng';
import { LIGHTS, PROPS } from './props';
import type { PropKind } from './props';
import type { Stavitel } from './stavitel';
import type { KrajStav } from './stavebnice';
import type { MestoO } from './mesto2';
import type { Sezona } from './sezona';
import { trat, TratO } from './trat-mesta';
import { q, auta, kPrichodu, okolo } from './mala-pomoc';
type Stavba = (m: Stavitel, K: KrajStav, s: Sezona, po?: boolean, o?: MestoO) => void;
type Def = { w: [number, number]; h: [number, number]; f: Stavba };
const PI = Math.PI;
interface Osa {
  /** kde začíná cesta: severně od ní se staví */ z: number;
  /** kde začíná pruh trati */ s: number;
}
/** Koleje na jihu, nad nimi cesta pro auta a hráčův vjezd vpravo. mezera = místo mezi cestou a kolejemi. */
export function osa(m: Stavitel, o: { mezera?: number; prejezd?: number; jm?: string } & TratO): Osa {
  const s = m.h - 14,
    z = s - 8 - (o.mezera || 0),
    S: [number, number, number, number][] = o.prejezd ? [[o.prejezd - 3, z, o.prejezd + 3, m.h]] : [];
  m.silnice(0, z, m.w, z + 6, { hlina: true, chodnik: false });
  const x = m.w - 12;
  m.E.auto = { x, z: z + 1.6, ry: PI };
  m.zaber(x - 2.5, z + 0.6, x + 2.5, z + 2.6);
  m.E.start = [x - 4, z + 4];
  m.drzi(x - 8, z - 2, m.w, z + 8);
  if (o.prejezd) m.silnice(o.prejezd - 3, z + 2, o.prejezd + 3, m.h, { hlina: true, chodnik: false });
  trat(m, { svisle: false, s0: s, a0: 0, a1: m.w }, S as any, [x - 4, z + 4], o.jm, { holo: o.holo });
  return { z, s };
}
/** Kde stojí věc, kterou jde opravit: nad ní visí klíč. */
const oprava = (m: Stavitel, x: number, z: number, y = 2.6) => void (m.E.oprava = [x, y, z]);
const ohen = (m: Stavitel, x: number, z: number, t: string, k = 'barel') => {
  m.vec(k, x, z, 0, { on: true });
  m.misto(x + 2, z + 1, t);
};
/** Leží tu, jen dokud to někdo nespraví. */
const PRED = { pred: 1 as const };
const jmZ = (o?: MestoO) => o?.jm;
export const TRATOVA: Record<string, Def> = {
  z_stanice: {
    w: [92, 104],
    h: [72, 78],
    f(m, K, _s, _po, o) {
      const { z } = osa(m, { jm: jmZ(o) }),
        cx = Math.round(m.w * m.r.f(0.4, 0.52)),
        T = m.E.trat!,
        a = m.dum('nadrazi', cx - 17, z - 22, 0, { ruin: m.ruin }),
        b = m.dum(K.chalupy, 5, z - 24, 0, { ruin: m.ruin }),
        c = m.dum(K.chalupy, m.w - 24, z - 28, 0);
      oprava(m, T.an[0] + 3.5, T.nast[0] + 1.7, 3.6);
      m.vec('navestidlo', T.an[1] + 3, T.nast[0] + 0.6, 0, { broken: true });
      m.vec('vodojem', 5, 6);
      m.vec('kiosek', cx + 16, z - 6, 0);
      m.vec('zastavka', cx - 26, z - 3);
      m.vec('rozhlas', cx + 9, z - 3, 0, { on: true });
      for (let i = 0; i < 4; i++) m.lampa(cx - 20 + i * 11, z - 2, PI, m.r.ch(0.25));
      ohen(m, cx + 20, z - 10, 'nadrazi');
      m.misto(cx - 4, z - 4, 'ves');
      kPrichodu(m, a, [cx, z]);
      kPrichodu(m, b, [20, z]);
      kPrichodu(m, c, [m.w - 18, z]);
      m.haldy(q(3, 3, m.w - 4, z - 24), ['halda_uhli']);
      okolo(m, K, 12, 6, q(2, 2, m.w - 2, z - 2));
    }
  },
  z_voda: {
    w: [88, 98],
    h: [70, 76],
    f(m, K) {
      const { z, s } = osa(m, { holo: true, mezera: 3 }),
        T = m.E.trat!,
        cx = Math.round(T.str);
      m.vec('vodojem', cx - 8, z - 7, 0);
      // hrdlo visí přímo nad tendrem lokomotivy, která stojí na kraji
      m.vec('jerab_vodni', cx + 3, s, 0, { broken: true });
      m.vec('jerab_vodni', cx + 17, s, 0, { broken: true });
      oprava(m, cx - 8, z - 5, 4.2);
      const a = m.dum('kotelna', 6, z - 26, 0, { ruin: m.ruin }),
        b = m.dum(K.chalupy, m.w - 26, z - 22, 0);
      m.vec('trubka', cx - 2, z - 6);
      m.vec('trubka', cx + 4, z - 6);
      m.vec('hromada_uhli', cx + 12, z - 6);
      for (let i = 0; i < 3; i++) m.lampa(cx - 12 + i * 15, s - 2, 0, m.r.ch(0.2));
      m.vlecka(cx + 14, z - 5, 4, [1]);
      m.vec('navestidlo', T.ao[1] + 6, s + 9.6, 0, { broken: m.r.ch(0.5) });
      m.haldy(q(cx - 4, 4, m.w - 28, z - 9), ['halda_uhli', 'halda_uhli']);
      ohen(m, cx + 24, z - 9, 'dul');
      m.misto(16, z - 4, 'tovarna');
      kPrichodu(m, a, [18, z]);
      kPrichodu(m, b, [m.w - 20, z]);
      okolo(m, K, 11, 6, q(2, 2, m.w - 2, z - 2));
    }
  },
  z_most: {
    w: [100, 110],
    h: [70, 76],
    f(m, K, s0) {
      const rx = Math.round(m.w * 0.26),
        rw = 24;
      m.voda(rx, 0, rx + rw, m.h, s0.led);
      const { z } = osa(m, { holo: true }),
        T = m.E.trat!;
      // cesta přes řeku je jen z prken
      for (let i = 0; i < rw / 4 + 1; i++) m.lavka(rx + i * 4, z + 3);
      m.vec('most_trat', rx + rw / 2, T.hl, 0, { broken: true, free: true });
      oprava(m, rx + rw + 3, T.hl - 2.6, 4.6);
      m.misto(rx + rw + 6, z - 3, 'vojaci');
      m.vec('boudicka_straz', rx + rw + 4, z - 3, 0, { on: true });
      m.vec('prekazky', rx + rw + 9, z + 7.4, 0, PRED);
      m.vec('panely_hromada', rx + rw + 14, z - 9, 0, PRED);
      m.vec('klady', rx + rw + 21, z - 12, 0, PRED);
      const a = m.dum('drevak', m.w - 32, z - 26, 0, { n: 1, p: 1, ruin: m.ruin }),
        b = m.dum(K.chalupy, 4, z - 22, 0);
      m.vec('hlidkova_vez', rx + rw + 5, z - 14, 0, { on: true });
      m.vec('navestidlo', rx + rw + 5, T.nast[0] + 0.6, 0, { broken: true });
      m.vec('barka', rx + 5, z - 14, PI / 2, { free: true });
      for (let i = 0; i < 3; i++) m.lampa(rx + rw + 6 + i * 16, z - 2, PI, m.r.ch(0.3));
      ohen(m, m.w - 38, z - 10, 'tabor');
      m.misto(12, z - 5, 'jine');
      m.vec('stan_voj', m.w - 46, z - 22);
      kPrichodu(m, a, [m.w - 24, z]);
      kPrichodu(m, b, [14, z]);
      m.haldy(q(rx + rw + 8, 4, m.w - 4, z - 28), ['halda_srot']);
      m.poli('rakosi', q(rx - 4, 2, rx - 1, z - 4), 6, { ry: () => m.r.f(0, 6) });
      m.poli('rakosi', q(rx + rw + 1, 2, rx + rw + 4, z - 16), 5, { ry: () => m.r.f(0, 6) });
      okolo(m, K, 12, 5, q(2, 2, m.w - 2, z - 2));
    }
  },
  z_domek: {
    w: [80, 90],
    h: [64, 70],
    f(m, K) {
      const { z, s } = osa(m, { holo: true }),
        T = m.E.trat!,
        cx = Math.round(m.w * 0.44),
        a = m.dum(K.chalupy, cx - 6, z - 20, 0, { ruin: m.ruin * 0.8 });
      m.vec('navestidlo', cx + 12, T.nast[0] + 0.8, 0, { broken: true });
      oprava(m, cx + 12, T.nast[0] + 0.8, 4.2);
      m.vec('studna', cx + 14, z - 9);
      m.vec('kurnik', cx + 20, z - 17);
      m.vec('zelnik', cx - 16, z - 9);
      m.vec('zelnik', cx - 16, z - 15);
      m.vec('kolna', cx - 26, z - 20);
      m.vec('psi_bouda', cx + 9, z - 13);
      m.vec('susak', cx + 6, z - 24);
      m.pas('plot_latkovy', cx - 22, z - 4, cx + 22, z - 4, 3.05, 0, { sance: 0.8 });
      m.lampa(cx + 4, s - 1.6, 0);
      m.vec('kriz_prejezd', cx - 14, s - 0.6, PI);
      ohen(m, cx + 26, z - 6, 'ves');
      m.misto(cx - 2, z - 6, 'zahrada');
      kPrichodu(m, a, [cx, z]);
      okolo(m, K, 22, 4, q(2, 2, m.w - 2, z - 2));
    }
  },
  z_vlecka: {
    w: [96, 106],
    h: [74, 80],
    f(m, K) {
      const { z, s } = osa(m, { holo: true, mezera: 5 }),
        T = m.E.trat!,
        cx = Math.round(T.str);
      m.vec('rampa_trat', cx - 4, s - 1.4, 0, { broken: true });
      oprava(m, cx - 4, s - 2, 4.4);
      const a = m.dum('sklad', 6, z - 26, 0, { ruin: m.ruin }),
        b = m.dum('sklad', m.w - 34, z - 26, 0);
      // vagony, které tu zůstaly stát, na slepé koleji mezi sklady
      // vlečka přichází ze širé trati a končí zarážkou až za posledním vozem
      m.kolej(0, z - 6, Math.max(69, m.w - 32), z - 6);
      m.vec('vagon_nakladni', 43, z - 6, 0, { broken: true });
      m.vec('vagon_nakladni', 59, z - 6, 0, { broken: m.r.ch(0.5), pred: 1 });
      m.vec('kontejner', cx + 14, s - 1.4);
      m.poli(
        [
          ['bedna', 5],
          ['sudy_nafty', 3],
          ['kontejner', 2],
          ['paleta', 2]
        ],
        q(34, z - 26, m.w - 36, z - 10),
        9
      );
      for (let i = 0; i < 4; i++) m.lampa(12 + i * 22, z - 2, PI, m.r.ch(0.3));
      ohen(m, 36, z - 14, 'garaze');
      m.misto(m.w - 40, z - 12, 'tovarna');
      m.misto(cx + 8, s - 3, 'nadrazi');
      kPrichodu(m, a, [20, z]);
      kPrichodu(m, b, [m.w - 20, z]);
      m.haldy(q(36, 4, m.w - 38, z - 28), ['halda_srot', 'halda_srot']);
      okolo(m, K, 8, 6, q(2, 2, m.w - 2, z - 2));
    }
  },
  z_vrak: {
    w: [92, 102],
    h: [68, 74],
    f(m, K, _s, _po, o) {
      const { z, s } = osa(m, { holo: true }),
        r = m.r,
        cx = Math.round(m.w * 0.4);
      // lokomotiva se zaryla do svahu, vagony za ní leží jak sirky
      m.vec('lokomotiva', cx - 16, z - 12, 0, { broken: true });
      m.krater(cx - 26, z - 18, 4);
      m.vec('vagon_lezi', cx + 3, z - 10, 0);
      m.vec('vagon_lezi', cx + 6, z - 20, PI / 2);
      m.vec('vagon_nakladni', cx + 24, z - 14, 0, { broken: true });
      // tenhle se dá postavit na koleje, a leží tu přesně ten, který z toho bude
      m.vec('vagon_vrak', cx + 22, z - 6, 0, { ...PRED, txt: o?.vuz });
      oprava(m, cx + 22, z - 4.4, 4.2);
      m.poli(
        [
          ['bedna', 6],
          ['kufry', 3],
          ['sut', 3],
          ['pneu', 1]
        ],
        q(cx - 24, z - 26, cx + 32, z - 2),
        11
      );
      for (let i = 0; i < 7; i++) m.vec('hrob', cx + 34 + (i % 4) * 2.4, z - 22 + Math.floor(i / 4) * 4);
      const a = m.dum(K.chalupy, m.w - 24, 5, 0);
      m.vec('stan_voj', 8, z - 12);
      ohen(m, 14, z - 6, 'tabor');
      m.misto(cx + 14, z - 12, 'garaze');
      m.misto(cx - 6, z - 24, 'jine');
      m.lampa(cx + 32, s - 1.6, 0);
      kPrichodu(m, a, [m.w - 18, z]);
      m.haldy(q(cx - 20, 3, m.w - 28, z - 24), ['halda_srot', 'halda_srot']);
      okolo(m, K, 14, 4, q(2, 2, m.w - 2, z - 2));
      void r;
    }
  },
  z_prejezd: {
    w: [92, 102],
    h: [70, 76],
    f(m, K) {
      const px = Math.round(m.w * 0.36),
        { z, s } = osa(m, { holo: true, prejezd: px }),
        r = m.r;
      // každá drží pruh, který ke kolejím přijíždí: sloupek u krajnice, rameno nad cestou
      m.vec('zavora', px - 3.1, s - 1.4, 0, { broken: true, free: true });
      m.vec('zavora', px + 3.1, s + 13, PI, { free: true });
      oprava(m, px - 3.1, s - 1.4, 3);
      m.vec('boudicka_straz', px + 9, z - 3, 0, { on: true });
      const a = m.dum(K.chalupy, px + 14, z - 20, 0, { ruin: m.ruin }),
        b = m.dum('stodola', 5, z - 26, 0);
      m.vec('prekazky', px - 7, z + 3, 0, PRED);
      m.vec('prekazky', px + 9, z + 7, 0, PRED);
      for (let i = 0; i < 4; i++) m.vec(r.pick(auta(K)), px - 14 - i * 7, z + 3 + r.f(-1, 1), 0, { broken: r.ch(0.6), pred: 1 });
      m.vec('kiosek', px + 34, z - 6, 0, { on: true });
      m.vec('lavicka', px + 28, z - 4);
      m.vec('cedule_zareni', px - 9, z - 3);
      for (let i = 0; i < 4; i++) m.lampa(px - 20 + i * 18, z - 2, PI, r.ch(0.4));
      ohen(m, px + 12, z - 6, 'brana');
      m.misto(px - 12, z - 6, 'silnice');
      m.misto(m.w - 30, z - 12, 'garaze');
      m.silnice(px - 2, 4, px + 2, z + 1, { hlina: true, chodnik: false });
      kPrichodu(m, a, [px + 20, z]);
      kPrichodu(m, b, [14, z]);
      m.haldy(q(px + 30, 4, m.w - 4, z - 16), ['halda_srot']);
      okolo(m, K, 12, 6, q(2, 2, m.w - 2, z - 2));
    }
  },
  z_tabor: {
    w: [88, 98],
    h: [70, 76],
    f(m, K) {
      const { z, s } = osa(m, { holo: true, jm: undefined }),
        r = m.r,
        cx = Math.round(m.w * 0.46),
        P: P2[] = [
          [cx - 22, z - 9],
          [cx - 12, z - 18],
          [cx + 2, z - 22],
          [cx + 16, z - 17],
          [cx + 24, z - 8]
        ];
      // stany v kruhu kolem velkého ohně
      P.forEach(([x, y], i) => m.vec(i % 2 ? 'stan_voj' : 'stan', x, y, 0, { on: r.ch(0.5) }));
      m.vec('ohniste', cx + 1, z - 11, 0, { on: true });
      m.misto(cx + 3, z - 10, 'ves');
      for (const [x, y] of [
        [cx - 4, z - 12],
        [cx + 1, z - 14],
        [cx + 6, z - 12]
      ])
        m.vec('lavicka', x, y);
      oprava(m, cx + 24, z - 6.5, 2.8);
      ohen(m, cx - 17, z - 5, 'ves');
      m.vec('polni_kuchyne', cx + 9, z - 5, 0, { on: true });
      m.vec('vuz', cx - 28, z - 4);
      m.vec('studna', cx + 32, z - 12);
      m.vec('kadibudka', m.w - 8, z - 24);
      const a = m.dum('drevak', 6, 4, 0, { n: 1, p: 1 });
      m.misto(cx - 8, z - 5, 'nadrazi');
      for (let i = 0; i < 3; i++) m.lampa(cx - 16 + i * 16, s - 1.6, 0);
      kPrichodu(m, a, [18, z]);
      m.drzi(m.w - 30, 5, m.w - 8, 12);
      okolo(m, K, 20, 5, q(2, 2, m.w - 2, z - 2));
    }
  }
};

/** Co oprava rozsvítí a postaví zpátky na nohy. */
const SPRAVI = new Set([
  'navestidlo',
  'jerab_vodni',
  'most_trat',
  'rampa_trat',
  'zavora',
  'vodojem',
  'kiosek',
  'cekarna',
  'stan',
  'stan_voj',
  'rozhlas',
  'kriz_prejezd'
]);
/** Dokreslí stav zastávky. Dělá se to až na hotovém místě, takže po opravě stojí všechno, kde stálo. */
export function stavZast(E: Estate, po: boolean, lampa: string, zatar?: 'pan' | 'zavej') {
  const L = E.lvl,
    zem = (p: Put, v: 0 | 1) => {
      const d = PROPS[p.k];
      if (!d.solid) return;
      const sw = Math.abs(Math.round(Math.sin(p.ry))) === 1,
        [w, h] = sw ? [d.d, d.w] : [d.w, d.d];
      for (let z = Math.round(p.z - h / 2); z < Math.round(p.z - h / 2) + h; z++)
        for (let x = Math.round(p.x - w / 2); x < Math.round(p.x - w / 2) + w; x++) if (L.in(x, z)) L.solid[L.i(x, z)] = v;
    },
    sviti = (p: Put) => {
      const l = LIGHTS[p.k],
        c = Math.cos(p.ry),
        s = Math.sin(p.ry);
      if (l)
        E.lamps.push({ x: p.x + s * (l.z || 0) + c * (l.x || 0), y: l.y, z: p.z + c * (l.z || 0) - s * (l.x || 0), color: l.color, int: l.int, dist: l.dist, flicker: l.flicker, od: p }); // prettier-ignore
    },
    pridej = (k: PropKind, x: number, z: number, o: Partial<Put> = {}) => {
      const p = { k, x, z, ry: 0, seed: hash(k + x) % 9999, ...o } as Put;
      E.props.push(p);
      zem(p, 1);
      if (o.on) sviti(p);
    };
  if (po) {
    E.props = E.props.filter(p => {
      if (!p.pred) return true;
      zem(p, 0);
      L.boxes = L.boxes.filter(b => Math.abs(b.x + b.w / 2 - p.x) > 1 || Math.abs(b.z + b.d / 2 - p.z) > 1);
      return false;
    });
    for (const p of E.props) {
      if (p.k !== lampa && !SPRAVI.has(p.k)) continue;
      p.broken = false;
      if (p.on) continue;
      p.on = true;
      sviti(p);
    }
    for (const b of E.blds) b.ruin = Math.min(b.ruin, 0.12);
    if (E.typ === 'z_vrak' && E.oprava) pridej('klady', E.oprava[0], E.oprava[2] - 1.6);
    if (E.typ === 'z_tabor') for (let i = 0; i < 3; i++) pridej('zelnik', E.w - 26 + i * 7, 8);
  }
  if (zatar && E.trat) {
    const x = Math.round(E.w * 0.64),
      z = Math.round(E.trat.hl);
    pridej((zatar === 'pan' ? 'zarazka_trat' : 'zavej_trat') as PropKind, x + 0.5, z + 0.5);
    if (zatar === 'pan') pridej('barel', x + 3.5, z - 2.5, { on: true });
    E.zatar = [x, z];
  }
}

// Malá místa: čtyřiadvacet druhů, každý s vlastním rozvržením. Stačí na patnáct minut a pozná se na první pohled.
import type { BK, Bld } from './panelak';
import type { P2 } from './level';
import { Stavitel, Ctv } from './stavitel';
import { CTVRTE } from './ctvrte';
import { KrajStav, STAV, zeme } from './stavebnice';
import { SEVERNI, DefH, doboku, nalezy, odvezeno } from './hlasova';
import { JIZNI, VYSILAC } from './hlasova2';
import type { Sezona } from './sezona';
import type { MestoO } from './mesto2';
import { q, auta, kPrichodu, prijezd, okolo } from './mala-pomoc';
import { ROZMER, vystaviste } from './moskva-vystava';
import { TRATOVA } from './mala-trat';
import { ZACATECNI } from './mala-zacatky';
type Stavba = (m: Stavitel, K: KrajStav, s: Sezona, po?: boolean, o?: MestoO) => void;
type Def = { w: [number, number]; h: [number, number]; f: Stavba };
const PI = Math.PI;
const ohen = (m: Stavitel, x: number, z: number, t: string, k = 'barel') => {
  m.vec(k, x, z, 0, { on: true });
  m.misto(x + 2, z + 1, t);
};
const domky = (m: Stavitel, K: KrajStav, L: P2[], kam: P2, o: { ruin?: number } = {}) =>
  L.map(([x, z]) => {
    const b = m.dum(K.chalupy, x, z, 0, o);
    kPrichodu(m, b, kam);
    return b;
  });
const ct =
  (id: string, a: Ctv, cs?: string): Stavba =>
  (m, K) => {
    m.ctvrt(a, id, cs ?? CTVRTE[id].cs);
    CTVRTE[id].f(m, a, K);
  };
/** Co k velké stodole patří: sad, dřevo na zimu, nebo výběh. Každá vesnice má to svoje. */
function statek(m: Stavitel, K: KrajStav, a: Ctv) {
  const r = m.r,
    cx = (a.x0 + a.x1) / 2,
    cz = (a.z0 + a.z1) / 2,
    brana = { dir: 0.12, mezery: [{ s: 'S' as const, a: cx, w: 5 }] };
  if (a.z1 - a.z0 < 14) return;
  const co = r.w({ sad: 3, drevo: 2, vybeh: 3 });
  if (co === 'sad') {
    m.plot(K.plot, a.x0, a.z0, a.x1, a.z1, brana);
    for (let z = a.z0 + 5; z < a.z1 - 3; z += 7) for (let x = a.x0 + 4; x < a.x1 - 2; x += 7) if (r.ch(0.85)) m.vec('jablon', x, z, r.f(0, 6));
    m.kolem('vcelin', cx, a.z0 + 4, 7, 2, { R2: 3 });
  } else if (co === 'drevo') {
    for (let i = 0; i < 4; i++) m.vec('klady', a.x0 + 5 + (i % 2) * 8, a.z0 + 6 + Math.floor(i / 2) * 6, 0, { broken: r.ch(0.3) });
    m.vec('drevnik', a.x0 + 5, a.z1 - 4);
    m.vec('drevnik', a.x0 + 13, a.z1 - 4);
    m.kolem('parez', cx, cz, 8, 4);
  } else {
    m.plot(K.plot, a.x0, a.z0, a.x1, a.z1, brana);
    m.hlina(a.x0 + 1, a.z0 + 1, a.x1 - 1, a.z1 - 1, 210);
    m.vec('stoh', a.x0 + 5, a.z0 + 5);
    m.vec('stoh', a.x0 + 10, a.z0 + 4);
    m.vec('kolna', a.x1 - 5, a.z0 + 5);
    m.vec('vuz', cx, cz + 2, 0);
  }
}
export const LAYOUT: Record<string, Def> = {
  vesnice: {
    w: [126, 142],
    h: [84, 96],
    f(m, K) {
      const r = m.r,
        z = m.h - 12,
        // u příjezdu má místo stodola a co k ní patří, vesnice je až za ní
        W = m.w - 26,
        kx = Math.round(W * r.f(0.4, 0.6));
      prijezd(m, z, { hlina: true });
      const st = m.dum('stodola', W + 3, z - 19, 0);
      kPrichodu(m, st, [W - 2, z]);
      statek(m, K, q(W + 1, 5, m.w - 3, z - 22));
      m.silnice(kx - 2, 6, kx + 2, z + 1, { hlina: true, chodnik: false });
      const kostel = r.ch(0.5);
      ct('chalupy', q(4, 4, kx - 5, z - 3))(m, K, null as any);
      if (kostel) {
        const b = m.dum('kostel', kx + 10, 5, 0, { ruin: m.ruin * 0.5 });
        kPrichodu(m, b, [kx, 30]);
        for (let i = 0; i < 9; i++) m.vec('hrob', kx + 28 + (i % 3) * 3, 8 + Math.floor(i / 3) * 4);
        m.misto(kx + 16, 27, 'kostel');
        ct('chalupy', q(kx + 5, 32, W - 2, z - 3))(m, K, null as any);
      } else ct('chalupy', q(kx + 5, 4, W - 2, z - 3))(m, K, null as any);
      m.vec('studna', kx + 4, Math.round(z / 2));
      m.vec('zastavka', kx + 9, z - 3);
      m.vec('rozhlas', kx - 4, z - 4, 0, { on: true });
      ohen(m, kx + 6, z - 6, 'ves');
      m.vec(r.pick(['traktor', 'vuz', 'kombajn']), kx, z * 0.35, PI / 2);
      okolo(m, K, 8, 5);
    }
  },
  benzinka: {
    w: [100, 116],
    h: [70, 80],
    f(m, K) {
      const r = m.r,
        z = m.h - 14,
        cx = Math.round(m.w * 0.48);
      prijezd(m, z);
      m.sp.rect(cx - 22, z - 30, cx + 24, z, 0, 235, 0.7);
      const b = m.dum('benzinka', cx - 10, z - 28, 0, { ruin: m.ruin * 0.8 }),
        h = m.dum(r.pick(['drevak', 'gastronom'] as BK[]), 6, 8, 0, { n: 1 }),
        g = r.ch(0.6) ? m.dum('sklad', m.w - 32, 6, 0) : null;
      for (let i = 0; i < 6; i++)
        if (r.ch(0.8)) m.vec(r.pick(auta(K)), cx - 18 + i * 7, z - 5 + r.f(-1, 1), r.ch(0.5) ? PI / 2 : 0, { broken: r.ch(0.4) });
      m.vec('cisterna', cx + 20, z - 24);
      m.vec('cisterna', cx + 20, z - 18, 0, { broken: true });
      m.vec('stozar_vn', 8, 26);
      m.vec('kiosek', cx + 14, z - 12, 0, { on: r.ch(0.5) });
      m.vec('telefon_boudy', cx - 16, z - 14);
      m.poli(
        [
          ['pneu', 5],
          ['sudy_ropy', 4],
          ['sudy_nafty', 2]
        ],
        q(cx - 24, z - 32, cx + 26, z - 2),
        10
      );
      ohen(m, cx - 20, z - 8, 'garaze');
      m.misto(cx + 8, z - 9, 'silnice');
      m.haldy(q(4, 8, m.w - 4, z - 4), ['halda_srot']);
      kPrichodu(m, b, [cx, z - 4]);
      kPrichodu(m, h, [cx - 20, z - 4]);
      kPrichodu(m, g, [cx + 22, z - 8]);
      okolo(m, K, 16, 5);
    }
  },
  nadrazi: {
    w: [112, 128],
    h: [78, 90],
    f(m, K) {
      const z = m.h - 12;
      prijezd(m, z, { hlina: true });
      const a = m.w - 40;
      ct('nadrazni', q(3, 3, a, z - 3), 'Kolejiště')(m, K, null as any);
      ct('chalupy', q(a + 3, 6, m.w - 3, z - 26), 'Drážní domky')(m, K, null as any);
      m.vec('vodojem', a + 10, z - 12);
      ohen(m, a + 18, z - 8, 'ves');
      okolo(m, K, 8, 4);
    }
  },
  dul: {
    w: [110, 124],
    h: [82, 92],
    f(m, K) {
      const z = m.h - 12;
      prijezd(m, z);
      ct('dulni', q(3, 3, 78, z - 3), 'Šachta')(m, K, null as any);
      ct('chalupy', q(82, 8, m.w - 3, z - 14), 'Hornická kolonie')(m, K, null as any);
      ohen(m, 88, z - 8, 'ves');
      okolo(m, K, 7, 4);
    }
  },
  objekt: {
    w: [112, 126],
    h: [84, 94],
    f(m, K) {
      const r = m.r,
        z = m.h - 14;
      prijezd(m, z);
      const x1 = m.w - 22;
      ct('vojenska', q(6, 4, x1, z - 4), 'Za plotem')(m, K, null as any);
      const l = m.dum('laborator', 14, z - 34, 0, { ruin: m.ruin * 0.4 });
      kPrichodu(m, l, [m.w / 2, z - 8]);
      m.vec('antena_talir', x1 - 8, 24, 0, { on: true });
      m.vec('cedule_zareni', x1 + 4, z - 6);
      m.vec('boudicka_straz', (6 + x1) / 2 + 8, z - 3, 0, { on: true });
      m.kolem(K.strom, x1 + 11, z / 2, 9, 14, { R2: z / 2 - 4, ry: () => r.f(0, 6) });
      okolo(m, K, 6, 3);
    }
  },
  pila: {
    w: [100, 116],
    h: [78, 88],
    f(m, K, s) {
      const z = m.h - 12;
      prijezd(m, z, { hlina: true });
      m.voda(0, z - 16, 16, z - 2, s.led);
      ct('pily', q(18, 3, m.w - 4, z - 3), 'Pila')(m, K, null as any);
      m.kolem(
        [
          ['smrk', 4],
          ['borovice', 2],
          ['parez', 2]
        ],
        10,
        z / 2 - 6,
        9,
        14,
        { R2: z / 2 - 12, ry: () => m.r.f(0, 6) }
      );
      okolo(m, K, 14, 5);
    }
  },
  rybarna: {
    w: [104, 120],
    h: [86, 96],
    f(m, K, s) {
      const r = m.r,
        z = m.h - 38;
      m.voda(0, m.h - 20, m.w, m.h, s.led);
      prijezd(m, z, { hlina: true });
      const zz = z + 10;
      const D = domky(
        m,
        K,
        [
          [6, 6],
          [24, 9],
          [42, 5],
          [60, 8],
          [78, 6]
        ],
        [m.w * 0.5, z - 2]
      );
      void D;
      const sk = m.dum('sklad', 8, z - 22, 0) || m.dum('drevak', 8, z - 18, 0, { n: 1 });
      kPrichodu(m, sk, [30, z]);
      for (let i = 0; i < 6; i++) m.vec('susak_ryb', 38 + i * 6 + r.f(-1, 1), z - 8 + (i % 2) * 3);
      for (let i = 0; i < 5; i++) m.vec('lodka', 8 + i * 13 + r.f(-2, 2), zz + 2, r.ch(0.5) ? PI / 2 : 0, { broken: r.ch(0.3) });
      m.vec('barka', m.w - 30, zz + 2);
      m.vec('majak', m.w - 8, zz + 1, 0, { on: true });
      for (let i = 0; i < 3; i++) m.vec('site', 14 + i * 9, z - 4);
      ohen(m, m.w * 0.5, z - 5, 'pristav');
      m.misto(24, z - 6, 'ves');
      m.haldy(q(4, 16, m.w - 14, z - 2), ['halda_srot']);
      okolo(m, K, 10, 6, q(2, 2, m.w - 2, z - 2));
    }
  },
  sanatorium: {
    w: [108, 122],
    h: [84, 94],
    f(m, K) {
      const r = m.r,
        z = m.h - 12;
      prijezd(m, z);
      ct('lazenska', q(4, 3, 66, z - 3), 'Kolonáda')(m, K, null as any);
      const n = m.dum('nemocnice', m.w - 34, 6, 0, { ruin: m.ruin });
      kPrichodu(m, n, [m.w - 30, z - 3]);
      for (let i = 0; i < 10; i++) m.vec('hrob', m.w - 34 + (i % 5) * 3, z - 14 + Math.floor(i / 5) * 4);
      m.misto(m.w - 24, z - 18, 'ranni');
      m.vec('kapacka', m.w - 20, 24);
      m.haldy(q(m.w - 40, 22, m.w - 4, z - 4), [r.pick(K.haldy)]);
      okolo(m, K, 16, 3);
    }
  },
  stanice: {
    w: [96, 110],
    h: [76, 86],
    f(m, K) {
      const r = m.r,
        z = m.h - 12,
        cx = m.w / 2;
      prijezd(m, z, { hlina: true });
      const l = m.dum('laborator', 8, 6, 0, { ruin: m.ruin * 0.6 }),
        c = m.dum('drevak', m.w - 26, 8, 0, { n: 1 });
      m.vec('antena_talir', cx + 8, 26, 0, { on: true });
      m.vec('antena_talir', cx + 18, 34, 0, { on: r.ch(0.5) });
      m.vec('antena_talir', cx - 4, 36);
      m.vec('stozar_vn', cx - 14, 30);
      m.vec('radar', m.w - 12, 34, 0, { on: true });
      m.vec('vetrnik', 10, 30, 0, { on: true });
      m.vec('sudy_nafty', 18, 28);
      m.vec('stan_voj', 14, z - 12);
      m.plot('drat_ostnaty', 4, 22, m.w - 4, z - 5, {
        dir: 0.35,
        mezery: [
          { s: 'S', a: cx, w: 10 },
          { s: 'N', a: cx, w: 40 }
        ]
      });
      ohen(m, cx - 4, z - 10, 'ustav');
      m.misto(cx + 14, z - 12, 'ustav');
      kPrichodu(m, l, [cx, z]);
      kPrichodu(m, c, [cx, z]);
      m.haldy(q(4, 24, m.w - 4, z - 4), ['halda_srot']);
      okolo(m, K, 9, 6);
    }
  },
  klaster: {
    w: [96, 110],
    h: [80, 90],
    f(m, K) {
      const r = m.r,
        z = m.h - 12,
        cx = Math.round(m.w / 2) - 4;
      prijezd(m, z, { hlina: true });
      const x0 = cx - 34,
        x1 = cx + 34,
        zd = m.kraj === 'pobalti' || m.kraj === 'stred' || m.kraj === 'sever' ? 'plot' : 'zidka_kamen';
      const k = m.dum(m.kraj === 'asie' || m.kraj === 'kazach' ? 'medresa' : 'kostel', cx - 7, 6, 0, { ruin: m.ruin * 0.3 }),
        d = m.dum('mestan', x0 + 3, 7, 0) || m.dum(K.chalupy, x0 + 3, 7, 0),
        e = m.dum(K.chalupy, x1 - 14, 8, 0),
        f = m.dum('drevak', x0 + 3, 32, 1, { n: 1 });
      m.dlazba(cx - 10, 25, cx + 12, 36, 200);
      m.plot(zd, x0, 4, x1, z - 6, {
        dir: 0.04,
        mezery: [
          { s: 'S', a: cx, w: 6 },
          { s: 'N', a: cx, w: 22 }
        ]
      });
      for (let i = 0; i < 12; i++) m.vec('hrob', x1 - 16 + (i % 4) * 3.4, 26 + Math.floor(i / 4) * 5);
      for (let i = 0; i < 4; i++) m.vec('vcelin', x0 + 22 + i * 4, z - 13);
      for (let i = 0; i < 3; i++) m.vec('zelnik', x0 + 22 + i * 5, z - 19);
      m.vec('studna', cx + 2, 30);
      m.vec('lucerna', cx - 8, 28, 0, { on: true });
      m.vec('lucerna', cx + 11, 28, 0, { on: true });
      m.vec('zvon', cx + 14, 23);
      m.misto(cx, 33, 'kostel');
      m.misto(cx + 6, z - 12, 'kostel');
      m.misto(x1 - 10, 42, 'hroby');
      for (const b of [k, d, e, f]) kPrichodu(m, b, [cx, z - 6]);
      m.pesina([cx, 36], [cx, z]);
      m.haldy(q(4, 40, m.w - 4, z - 4), [r.pick(K.haldy)]);
      okolo(m, K, 16, 2);
    }
  },
  kolchoz: {
    w: [112, 126],
    h: [82, 92],
    f(m, K) {
      const r = m.r,
        z = m.h - 12;
      prijezd(m, z, { hlina: true });
      ct('obilna', q(3, 3, 74, z - 3), 'Dvůr')(m, K, null as any);
      ct('chalupy', q(78, 4, m.w - 3, 46), 'Náves')(m, K, null as any);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) m.vec(j % 2 ? 'kukurice' : 'slunecnice', 80 + i * 5, 52 + j * 4);
      m.vec('kombajn', 84, z - 5, 0, { broken: r.ch(0.5) });
      ohen(m, 96, z - 5, 'ves');
      okolo(m, K, 7, 3);
    }
  },
  jurty: {
    w: [92, 106],
    h: [76, 86],
    f(m, K) {
      const r = m.r,
        z = m.h - 12,
        cx = m.w / 2,
        cz = z * 0.52;
      prijezd(m, z, { hlina: true });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2 + 0.5,
          b = m.dum('jurta', cx + Math.cos(a) * 26 - 3, cz + Math.sin(a) * 19 - 3, 0, { ruin: r.f(0, 0.4) });
        kPrichodu(m, b, [cx, cz + 3]);
      }
      m.sp.blob(cx, cz, 11, 1, 220);
      m.vec('ohniste', cx, cz, 0, { on: true });
      m.vec('stul_hostina', cx - 5, cz + 3, 0, { on: true });
      m.vec('stul_hostina', cx + 4, cz + 3);
      for (let i = 0; i < 4; i++) m.vec('velbloud', r.f(10, m.w - 10), r.f(cz + 12, z - 4), r.ch(0.5) ? PI / 2 : 0);
      for (let i = 0; i < 3; i++) m.vec('stoh', r.f(8, m.w - 8), r.f(4, z - 6));
      m.vec('koberce', cx + 9, cz - 4);
      m.vec('studna', cx - 12, cz + 9);
      for (const [x, y] of [
        [0, 4],
        [-6, -3],
        [7, -2]
      ])
        m.misto(cx + x, cz + y, 'hostina');
      m.haldy(q(4, 10, m.w - 4, z - 4), ['halda_srot']);
      okolo(m, K, 9, 3);
    }
  },
  letiste: {
    w: [120, 136],
    h: [76, 86],
    f(m, K) {
      const r = m.r,
        z = m.h - 12;
      prijezd(m, z, { hlina: true });
      const rz = z - 17;
      m.sp.rect(4, rz, m.w - 4, rz + 10, 0, 215, 0.6);
      m.drzi(4, rz, m.w - 4, rz + 10);
      const h = m.dum('hangar', 8, 6, 0),
        k = m.dum('nadrazi', m.w - 40, 7, 0, { name: 'АЭРОПОРТ' }),
        s = m.dum('sklad', 38, 8, 0);
      // havarované letadlo odtáhli z dráhy na kraj, ať je kde přistát
      for (const x of [48, 60, 72, 30]) if (m.vec('an2', x, rz - 8, 0, { broken: true })) break;
      m.vec('vrtulnik', m.w - 34, rz + 5, 0, { broken: true });
      // kus rakety spadne na letiště málokdy, vrak vrtulníku nebo větrný rukáv je k vidění častěji
      if (r.ch(0.12)) m.vec('stupen_rakety', 24, rz - 6);
      else if (r.ch(0.5)) m.vec('kontejnery', 24, rz - 6);
      else m.vec('traktor', 24, rz - 6, 0, { broken: r.ch(0.5) });
      m.vec('cisterna', m.w - 10, rz - 8);
      m.vec('cisterna', m.w - 16, rz - 8);
      m.vec('radar', m.w - 8, 30, 0, { on: true });
      m.vec('vetrnik', 6, rz - 4, 0, { on: true });
      for (let i = 0; i < 10; i++) m.lampa(8 + i * ((m.w - 16) / 9), rz + 11, PI, r.ch(0.4));
      ohen(m, 40, rz - 5, 'letiste');
      m.misto(m.w - 40, rz - 4, 'letiste');
      for (const b of [h, k, s]) kPrichodu(m, b, [m.w / 2, rz - 1]);
      m.haldy(q(4, 22, m.w - 4, rz - 2), ['halda_srot', 'halda_srot']);
      okolo(m, K, 9, 7);
    }
  },
  tabor: {
    w: [96, 110],
    h: [78, 88],
    f(m, K) {
      const r = m.r,
        z = m.h - 12,
        cx = m.w / 2,
        cz = z * 0.5;
      prijezd(m, z, { hlina: true });
      const s = m.dum('stodola', 8, 6, 0, { ruin: 0.5 }),
        d = m.dum(K.chalupy, m.w - 22, 8, 0, { ruin: 0.4 }),
        v = r.ch(0.5) ? m.dum('sklad', 34, 6, 0, { ruin: 0.4 }) : m.dum(K.chalupy, 38, 7, 0, { ruin: 0.5 });
      m.plot(m.kraj === 'kazach' || m.kraj === 'asie' ? 'drat_ostnaty' : 'klady', 6, 24, m.w - 8, z - 5, {
        dir: 0.25,
        mezery: [
          { s: 'S', a: cx, w: 9 },
          { s: 'N', a: cx, w: 60 }
        ]
      });
      m.vec('hlidkova_vez', cx - 11, z - 8, 0, { on: true });
      m.vec('ohniste', cx, cz + 4, 0, { on: true });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2;
        m.vec(i % 2 ? 'stan' : 'stan_voj', cx + Math.cos(a) * 19, cz + 5 + Math.sin(a) * 11, 0, { on: i === 1 });
      }
      m.vec('klec_ven', cx + 28, cz + 12);
      m.vec('sibenice_vlajka', cx + 6, z - 8);
      m.vec('bmp', cx - 30, cz + 8, PI / 2, { broken: true });
      m.vec('autobus', cx + 24, cz - 4);
      m.vec('barel', cx - 9, cz - 3, 0, { on: true });
      m.sp.blob(cx, cz + 4, 14, 1, 230);
      for (const [x, y] of [
        [3, 7],
        [-6, 3],
        [9, 0]
      ])
        m.misto(cx + x, cz + y, 'tabor');
      m.misto(cx - 8, z - 7, 'tabor');
      for (const b of [s, d, v]) kPrichodu(m, b, [cx, cz + 4]);
      m.poli(
        [
          ['bedna', 4],
          ['pneu', 3],
          ['pytle', 2],
          ['kufr', 1],
          ['sudy_nafty', 2]
        ],
        q(10, 26, m.w - 10, z - 6),
        14
      );
      m.haldy(q(6, 26, m.w - 10, z - 6), ['halda_srot']);
      okolo(m, K, 12, 3);
    }
  },
  konvoj: {
    w: [124, 140],
    h: [66, 76],
    f(m, K) {
      const r = m.r,
        z = m.h - 26;
      prijezd(m, z);
      const n = 6;
      for (let i = 0; i < n; i++) {
        const x = 12 + i * ((m.w - 44) / n);
        // co tu shořelo, z toho už nic nebude: je to poznat i zdálky
        m.vec(r.pick(['kamaz', 'zil', 'kamaz', 'bmp']), x, z + r.f(1.5, 4.5), 0, { broken: true, on: r.ch(0.25), txt: 'shorely' });
        m.kolem(
          [
            ['bedna', 5],
            ['krabice', 3],
            ['pneu', 2],
            ['sudy_nafty', 1]
          ],
          x,
          z - 3,
          6,
          3
        );
        if (r.ch(0.4)) m.krater(x + 5, z + r.f(-6, 10), r.f(2.5, 4.5));
      }
      m.vec('vrtulnik', m.w * 0.4, z - 12, 0, { broken: true });
      m.vec('barel', m.w * 0.3, z - 5, 0, { on: true });
      m.misto(m.w * 0.3 + 2, z - 4, 'konvoj');
      m.misto(m.w * 0.55, z - 6, 'konvoj');
      m.misto(m.w * 0.2, z + 9, 'konvoj');
      const D = domky(
        m,
        K,
        [
          [10, 5],
          [m.w - 30, 6]
        ],
        [m.w / 2, z - 3],
        { ruin: 0.7 }
      );
      void D;
      const b = m.dum(r.pick(['stodola', 'benzinka', 'sklad'] as BK[]), Math.round(m.w * 0.5), 4, 0, { ruin: 0.6 });
      kPrichodu(m, b, [m.w / 2, z - 2]);
      for (let i = 0; i < 4; i++) m.vec('jezek', 8, z - 2 + i * 3);
      m.haldy(q(6, 14, m.w - 8, z - 4), ['halda_srot', 'halda_srot']);
      okolo(m, K, 18, 5, q(2, 2, m.w - 2, m.h - 2));
    }
  },
  hraz: {
    w: [112, 126],
    h: [86, 96],
    f(m, K, s) {
      const z = m.h - 12;
      prijezd(m, z);
      m.vec('hraz', 14, 8, 0, { on: true });
      m.vec('hraz', 32, 8, 0, { on: true });
      m.voda(2, 12, 44, z - 18, s.led);
      const e = m.dum('elektrarna', 50, 5, 0, { name: 'ГЭС' }),
        d = m.dum('drevak', m.w - 24, 6, 0, { n: 1 }),
        c = m.dum(K.chalupy, m.w - 20, 30, 0);
      for (let i = 0; i < 4; i++) m.vec('transformator', 52 + i * 5, 26);
      m.vec('stozar_vn', 82, 28);
      m.vec('stozar_vn', 82, z - 14);
      m.vec('trafostanice', 50, 32, 0, { on: true });
      m.vec('lodka', 47, z - 20, PI / 2);
      m.vec('rozhlas', 60, z - 6, 0, { on: true });
      ohen(m, 62, 38, 'tovarna');
      m.misto(74, z - 10, 'tovarna');
      m.misto(m.w - 14, 44, 'ves');
      for (const b of [e, d, c]) kPrichodu(m, b, [64, z]);
      m.haldy(q(48, 30, m.w - 4, z - 4), [m.r.pick(K.haldy), 'halda_srot']);
      okolo(m, K, 14, 5);
    }
  },
  krater: {
    w: [100, 112],
    h: [80, 90],
    f(m, K) {
      const z = m.h - 12;
      prijezd(m, z);
      ct('krater_ct', q(4, 3, m.w - 6, z - 3), 'Epicentrum')(m, K, null as any);
      for (let i = 0; i < 5; i++) m.krater(m.r.f(10, m.w - 14), m.r.f(24, z - 6), m.r.f(2, 4));
      m.poli(
        [
          ['sut', 5],
          ['panel_lezi', 2],
          ['pneu', 1]
        ],
        q(4, 20, m.w - 4, z - 3),
        14
      );
    }
  },
  rafinerie: {
    w: [108, 122],
    h: [80, 90],
    f(m, K) {
      const z = m.h - 12;
      prijezd(m, z);
      ct('ropna', q(3, 3, 74, z - 3), 'Věže')(m, K, null as any);
      const k = m.dum('kotelna', 80, 6, 0),
        s = m.dum('sklad', 80, 26, 0);
      kPrichodu(m, k, [78, z]);
      kPrichodu(m, s, [78, z]);
      for (let i = 0; i < 3; i++) m.vec('cisterna', 82 + i * 6, z - 12);
      ohen(m, 96, z - 6, 'ropa');
      okolo(m, K, 6, 3);
    }
  },
  sklad: {
    w: [108, 122],
    h: [82, 92],
    f(m, K) {
      const r = m.r,
        z = m.h - 14,
        cx = m.w / 2 - 6,
        x1 = m.w - 20;
      prijezd(m, z);
      const L = [m.dum('sklad', 10, 7, 0), m.dum('sklad', 36, 7, 0), m.dum('sklad', 62, 7, 0), m.dum('kasarna', 10, 30, 0)];
      m.plot('plot', 6, 4, x1, z - 5, { dir: 0.02, mezery: [{ s: 'S', a: cx, w: 8 }] });
      m.vec('zavora', cx, z - 5, 0, { free: true });
      m.vec('boudicka_straz', cx + 8, z - 8, 0, { on: true });
      m.vec('hlidkova_vez', 10, z - 9, 0, { on: true });
      m.vec('hlidkova_vez', x1 - 4, z - 9, 0, { on: true });
      m.sp.rect(8, 21, x1 - 2, 28, 0, 225, 0.6);
      m.vec('kamaz', cx + 14, 25, 0, { broken: r.ch(0.5) });
      for (let i = 0; i < 5; i++) m.vec(r.pick(['kontejnery', 'bedna', 'bedna']), 48 + i * 8, 36 + r.f(0, 8));
      m.vec('barel', cx + 4, z - 12, 0, { on: true });
      m.misto(cx + 2, z - 11, 'vojaci');
      m.misto(40, 26, 'vojaci');
      m.misto(x1 - 12, 40, 'vojaci');
      for (const b of L) kPrichodu(m, b, [cx, z - 6]);
      m.haldy(q(40, 32, x1 - 4, z - 10), ['halda_srot']);
      okolo(m, K, 12, 4);
    }
  },
  raketa: {
    w: [106, 120],
    h: [80, 90],
    f(m, K) {
      const r = m.r,
        z = m.h - 12;
      prijezd(m, z, { hlina: true });
      m.sp.blob(34, 30, 16, 3, 240);
      m.sp.blob(34, 30, 24, 1, 220);
      m.sp.blob(m.w - 34, 40, 12, 3, 220);
      // ústav i chalupy tu stály dřív, než to spadlo: kolem nich se teprve hledá místo pro trosky
      const l = m.dum('laborator', 60, z - 24, 0, { ruin: 0.5 }) || m.dum('drevak', 62, z - 22, 0, { n: 1 });
      kPrichodu(m, l, [m.w / 2, z]);
      m.vec('stupen_rakety', 34, 28, 0, { on: true });
      m.vec('stupen_rakety', m.w - 34, 38, PI / 2);
      m.vec('stupen_rakety', 56, 14, 0, { broken: true });
      for (let i = 0; i < 4; i++) m.krater(r.f(12, m.w - 14), r.f(16, z - 8), r.f(2, 4));
      const D = domky(
        m,
        K,
        [
          [8, 5],
          [m.w - 20, 6],
          [70, 6]
        ],
        [m.w / 2, z - 4]
      );
      void D;
      m.vec('stan_voj', 20, z - 12, 0, { on: true });
      m.vec('zil', 34, z - 8, 0, { broken: true });
      m.vec('cedule_zareni', 26, 40);
      ohen(m, 27, z - 9, 'vojaci');
      m.misto(44, 34, 'konvoj');
      m.misto(m.w - 28, 48, 'ves');
      m.poli(
        [
          ['sut', 3],
          ['ingoty', 3],
          ['bedna', 2]
        ],
        q(14, 14, m.w - 14, z - 6),
        12
      );
      m.haldy(q(6, 20, m.w - 6, z - 4), ['halda_srot', 'halda_srot']);
      okolo(m, K, 10, 3);
    }
  },
  vraky: {
    w: [118, 134],
    h: [84, 94],
    f(m, K, s) {
      const r = m.r,
        z = m.h - 12;
      prijezd(m, z, { hlina: true });
      if (m.kraj !== 'asie') m.voda(0, 0, m.w, 7, s.led);
      m.hlina(4, 10, m.w - 4, z - 2, 190);
      const l = m.dum('lod', 10, 12, 0),
        l2 = m.dum('lod', m.w - 40, z - 22, 0, { ruin: 0.8 }),
        c = domky(m, K, [[m.w - 16, 14]], [m.w / 2, z - 4]);
      void c;
      m.vec('vrak_lode', 58, 14);
      m.vec('vrak_lode', 24, z - 14, 0, { broken: true });
      m.vec('vrak_lode', m.w - 32, 24);
      m.vec('barka', 56, z - 9);
      for (let i = 0; i < 5; i++) m.vec('lodka', r.f(10, m.w - 10), r.f(30, z - 6), r.ch(0.5) ? PI / 2 : 0, { broken: true });
      m.vec('jerab', 48, 34, 0, { on: r.ch(0.4) });
      ohen(m, 44, 42, 'pristav');
      m.misto(m.w - 50, 38, 'pristav');
      m.misto(20, 32, 'konvoj');
      kPrichodu(m, l, [44, z - 4]);
      kPrichodu(m, l2, [m.w - 44, z]);
      m.haldy(q(6, 26, m.w - 6, z - 4), ['halda_srot', 'halda_srot', 'halda_srot']);
      okolo(m, K, 7, 6);
    }
  },
  pec: {
    w: [108, 122],
    h: [82, 92],
    f(m, K) {
      const z = m.h - 12;
      prijezd(m, z);
      // sklad i domek mají místo jisté; vlečka vede ze slévárny až ven a u ní se nakládá
      const d = m.dum('drevak', 86, 8, 0, { n: 1 }),
        e = m.dum('sklad', 81, 30, 0);
      m.kolej(78, z - 8, m.w, z - 8);
      ct('hutni', q(3, 3, 78, z - 3), 'Slévárna')(m, K, null as any);
      m.kolem(
        [
          ['ingoty', 3],
          ['bedna', 2],
          ['halda_uhli', 1]
        ],
        96,
        z - 13,
        9,
        5,
        { R2: 2 }
      );
      kPrichodu(m, d, [82, z]);
      kPrichodu(m, e, [82, z]);
      ohen(m, 90, z - 4, 'tovarna');
      okolo(m, K, 6, 5);
    }
  },
  bavlna: {
    w: [112, 126],
    h: [80, 90],
    f(m, K) {
      const r = m.r,
        z = m.h - 12;
      prijezd(m, z, { hlina: true });
      const D = domky(
        m,
        K,
        [
          [6, 5],
          [22, 7],
          [m.w - 18, 6]
        ],
        [m.w / 2, z - 4]
      );
      void D;
      const s = m.dum('sklad', 44, 5, 0);
      kPrichodu(m, s, [m.w / 2, z - 4]);
      for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) if (r.ch(0.9)) m.vec('bavlnik', 10 + i * 5, 26 + j * 4.5);
      m.hlina(6, 23, 56, z - 6, 210);
      m.hlina(60, 24, 63, z - 4, 255);
      for (let i = 0; i < 4; i++) m.vec('pytle_bavlny', 70 + (i % 2) * 5, 26 + Math.floor(i / 2) * 4);
      m.vec('kombajn', 74, 40, 0, { broken: true });
      m.vec('vuz', 84, 36);
      m.vec('cajovna', m.w - 14, 30, 0, { on: true });
      m.vec('sudy_voda', m.w - 20, 26);
      m.misto(m.w - 18, 36, 'hostina');
      m.misto(72, 34, 'kolchoz');
      m.misto(32, z - 5, 'kolchoz');
      m.pas(K.strom[0][0], 66, 22, 66, z - 6, 6);
      m.haldy(q(68, 26, m.w - 4, z - 4), [r.pick(K.haldy)]);
      okolo(m, K, 8, 4);
    }
  },
  cajovna: {
    w: [106, 120],
    h: [80, 90],
    f(m, K) {
      const r = m.r,
        z = m.h - 12;
      prijezd(m, z, { hlina: true });
      const D = domky(
        m,
        K,
        [
          [6, 6],
          [m.w - 18, 5],
          [m.w - 32, 8]
        ],
        [m.w / 2, z - 4]
      );
      void D;
      const s = m.dum('stodola', 24, 5, 0);
      kPrichodu(m, s, [m.w / 2, z - 4]);
      for (let j = 0; j < 6; j++) {
        m.pas('zidka_kamen', 8, 24 + j * 6, 62, 24 + j * 6, 3, 0, { sance: 0.85 });
        for (let i = 0; i < 12; i++) if (i !== 5) m.vec('cajovnik', 10 + i * 4.4, 27 + j * 6);
      }
      m.vec('lanovka', 78, 24, 0, { on: true });
      m.vec('altan', 80, 38, 0, { on: true });
      m.vec('stul_hostina', 90, 40, 0, { on: true });
      m.vec('cajovna', m.w - 10, 34, 0, { on: true });
      m.vec('vuz', 74, z - 6);
      m.misto(86, 44, 'hostina');
      m.misto(72, z - 9, 'ves');
      m.haldy(q(66, 30, m.w - 4, z - 4), [r.pick(K.haldy)]);
      okolo(m, K, 14, 3);
    }
  },
  solivar: {
    w: [106, 120],
    h: [78, 88],
    f(m, K, s) {
      const r = m.r,
        z = m.h - 12;
      prijezd(m, z, { hlina: true });
      // hladina až vzadu, blíž je jen pevná solná kůra
      m.voda(0, 22, 14, z - 6, s.led, 'sul');
      m.solna(13, 21, 41, z - 5);
      const d = m.dum('sklad', 48, 6, 0),
        t = m.dum('tovarna', 6, 5, 0) || m.dum('stodola', 6, 5, 0),
        c = domky(
          m,
          K,
          [
            [m.w - 18, 7],
            [m.w - 18, 26]
          ],
          [m.w / 2, z - 4]
        );
      void c;
      for (let i = 0; i < 9; i++) m.vec('sul_hromada', 46 + (i % 3) * 7 + r.f(-1, 1), 26 + Math.floor(i / 3) * 8);
      m.dlazba(42, 22, 68, 52, 150);
      m.vlecka(44, z - 6, Math.floor((m.w - 70) / 3), [2, 3 + r.int(1, 3)]);
      m.vec('kamaz', 78, 30, PI / 2, { broken: true });
      // prkna od dvora přes kůru až k vodě a u nich to, co se nestihlo odvézt
      for (let x = 42; x > 14; x -= 4) m.lavka(x, 40);
      for (const [x, y] of [
        [33, 34],
        [25, 46],
        [20, 33]
      ])
        m.vec('sul_hromada', x + r.f(-1, 1), y + r.f(-1, 1), 0, { free: true });
      m.vec('uhelny_vozik', 29, 37, 0, { free: true });
      ohen(m, 74, 42, 'tovarna');
      m.misto(m.w - 24, 42, 'ves');
      kPrichodu(m, d, [70, z - 8]);
      kPrichodu(m, t, [42, 24]);
      m.haldy(q(68, 26, m.w - 4, z - 8), ['halda_srot']);
      okolo(m, K, 6, 5);
    }
  }
};
/** Místa za hlasy: druh je „h_“ a jméno hlasu, vysílače mají společné rozvržení. */
const ZA_HLASY: Record<string, Def> = Object.fromEntries(
  [...Object.entries({ ...SEVERNI, ...JIZNI }), ...Object.keys(STAV).map(k => ['vys_' + k, VYSILAC] as [string, DefH])].map(([id, d]) => [
    'h_' + id,
    {
      w: [d.w, d.w],
      h: [d.h, d.h],
      f(m, K, s, po, o) {
        m.E.vlastni = true;
        d.f(m, K, !!po, o?.konec || { zle: false, v: -1, ok: true });
        nalezy(m, id);
        doboku(m);
        if (o?.konec) odvezeno(m, id, o.konec);
      }
    } as Def
  ])
);
/** Výstaviště je jen jedno a svoje světla zná z uložené hry. */
const VYSTAVA: Def = {
  w: [ROZMER.w, ROZMER.w],
  h: [ROZMER.h, ROZMER.h],
  f: (m, _K, _s, _po, o) => vystaviste(m, o?.vyst || { st: {}, voda: false, vez: false })
};
export const MALA: Record<string, (seed: number, K: KrajStav, o: MestoO, s: Sezona) => Stavitel> = Object.fromEntries(
  Object.entries({ ...LAYOUT, ...TRATOVA, ...ZACATECNI, ...ZA_HLASY, vystava: VYSTAVA }).map(([typ, d]) => [
    typ,
    (seed: number, K: KrajStav, o: MestoO, s: Sezona) => {
      const pr = new Stavitel(seed ^ 0x51f3, 1, 1, zeme(o.kraj, o.obd ?? 0), o.kraj, 0, 1).r,
        m = new Stavitel(seed, pr.int(...d.w), pr.int(...d.h), zeme(o.kraj, o.obd ?? 0), o.kraj, o.ruin ?? 0.35, 1);
      m.lampy = K.lampa;
      m.E.led = s.led;
      m.E.obd = o.obd ?? 0;
      m.E.typ = typ;
      d.f(m, K, s, o.po, o);
      m.obrubniky();
      return m;
    }
  ])
);

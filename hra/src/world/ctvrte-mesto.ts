// Druhá várka čtvrtí: střed městečka, sevřené bloky, třídy a mikrorajóny velkoměst a volná místa mezi nimi (les, rybník, pole, stadion).
import type { BK, Bld } from './panelak';
import { DOMY } from './domy';
import type { Ctv, Stavitel } from './stavitel';
import { CtvrtDef, R, spoj, zaroste, zbytek } from './ctvrte';
import type { Stavebnice } from './ctvrte';
const PI = Math.PI;
const jizni = (k: string) => k === 'asie' || k === 'kavkaz' || k === 'kazach';
const sever = (k: string) => k === 'jakut' || k === 'sever' || k === 'vsibir' || k === 'zsibir';
/** Sud s ohněm a místo, kde u něj někdo stojí. */
const ohen = (m: Stavitel, x: number, z: number, t = 'barel') => {
  m.vec('barel', x, z, 0, { on: true });
  m.misto(x + 2, z + 1, t);
};
/** Dva stánky, lavička a místo pro obchodníka. */
export const trzik = (m: Stavitel, x: number, z: number) => {
  const j = jizni(m.kraj);
  m.vec(j ? 'bazar' : 'stan', x - 4, z, 0, { on: true });
  m.vec('stanek', x + 1, z);
  m.vec(j ? 'dzbany' : 'bedna', x - 7, z + 1);
  m.misto(x - 1, z + 3, 'trh');
};
/** Řada stromů podél ulice. */
const alej = (m: Stavitel, K: Stavebnice, x0: number, x1: number, z: number, krok = 7) =>
  m.pas(K.strom[0][0], x0, z, x1, z, krok, 0, { sance: 0.85 });
export const MESTSKE_CTVRTE: Record<string, CtvrtDef> = {
  /** Střed městečka: krám, studna, rozhlas a pár domů kolem plácku. */
  naves: {
    cs: 'Náves',
    min: [44, 34],
    d: [2, 3, 5],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        L: (Bld | null)[] = [],
        kram = m.dum(jizni(m.kraj) && r.ch(0.5) ? 'trznice' : 'gastronom', X + 3, Z + 3, 0, { ruin: m.ruin * 0.6 }),
        x1 = X + (kram ? kram.L : 18) + 9;
      L.push(kram);
      // vlevo dům bokem k plácku, vpravo řádka domů
      L.push(m.dum(K.chalupy, X + 2, Z + 21, 1));
      L.push(...m.rada([r.pick(K.rady), K.chalupy], x1, X + W - 1, Z + 3, { n: [1, 1], mez: r.int(5, 8), p: undefined }));
      if (H > 40) L.push(m.dum(K.chalupy, X + 2, Z + 32, 1));
      m.dlazba(cx - 11, cz - 5, cx + 12, cz + 9, 190);
      m.vec(r.pick(K.pomnik.filter(k => k !== 'pomnik_raketa')), cx + 9, cz - 2, 0, { on: true });
      m.vec('studna', cx - 8, cz + 6);
      m.vec('rozhlas', cx + 13, cz + 7, 0, { on: true });
      m.vec('lavicka', cx + 4, cz + 7);
      m.vec('kiosek', q.x1 - 6, cz + 2, 0, { on: r.ch(0.6) });
      trzik(m, cx - 1, cz + 1);
      ohen(m, cx - 12, cz + 1);
      m.misto(cx + 6, cz + 10, 'ves');
      m.lampa(cx - 4, cz - 4, 0, true);
      m.lampa(cx + 14, cz - 1, 0, r.ch(0.4));
      if (r.ch(0.5)) m.vec(sever(m.kraj) ? 'sane_naklad' : r.pick(['vuz', 'traktor', 'zigulik']), q.x1 - 9, q.z1 - 6);
      spoj(m, L, q);
      m.haldy(zbytek(q, 16, 14), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 14), K, 7, 6);
    }
  },
  /** Sevřený činžovní blok: domy ze tří stran a uprostřed dvůr. */
  blok: {
    cs: 'Činžovní blok',
    min: [54, 44],
    d: [3, 4, 8],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        k = r.pick([...K.rady.filter(k => k !== 'drevak'), 'stalinka'] as BK[]),
        L: (Bld | null)[] = [],
        kz = m.kvota;
      if (k === 'mestan') {
        // západní křídlo dostane třetinu, zbytek stojí v řadě vzadu
        for (let i = 0, z = Z + 16; i < Math.max(1, Math.floor(kz / 3)) && z < Z + H - 10; i++, z += 9)
          L.push(m.dum('mestan', X + 1, z, 1, { tesne: true }));
        L.push(...m.rada(['mestan'], X + 1, X + W - 2, Z + 1, { mez: 0, tesne: true }));
        if (m.kvota > 0) L.push(...m.rada(['mestan'], X + 18, X + W - 2, Z + H - 13, { mez: 0, tesne: true }));
      } else {
        const d = DOMY[k],
          sl = Math.max(1, Math.floor((H - d.D - 8) / d.L));
        L.push(m.dum(k, X + 1, Z + d.D + 6, 1, { n: sl }));
        // vzadu dva domy s průjezdem mezi nimi
        const n = Math.max(1, Math.floor((W - 4) / d.L)),
          a = kz > 3 && n > 1 ? Math.ceil(n / 2) : n;
        L.push(m.dum(k, X + 2, Z + 2, 0, { n: a }));
        if (a < n) L.push(m.dum(k, X + W - 2 - (n - a) * d.L, Z + 2, 0, { n: n - a }));
        if (m.kvota > 0) L.push(m.dum(k, X + W - d.D - 5, Z + d.D + 7, 1, { n: Math.max(1, sl - 1) }));
        if (m.kvota > 0) L.push(m.dum('p5', X + 20, Z + H - 13, 0, { n: 2 }) || m.dum('p5', X + 20, Z + H - 13, 0, { n: 1 }));
      }
      const y0 = Z + 20,
        dv: Ctv = { x0: X + 18, z0: y0, x1: X + W - 16, z1: Z + H - 6 };
      m.hlina(dv.x0 + 2, y0 + 1, dv.x1 - 1, dv.z1 - 1, 170);
      m.vec('klepac', cx - 6, y0 + 3);
      m.vec('susak_ryb', cx + 5, y0 + 3);
      m.vec('kontejner', cx + 12, y0 + 2);
      m.vec('stul', cx + 1, cz + 7);
      m.vec('lavicka', cx - 5, cz + 6);
      m.vec('kolna', cx + 9, cz + 9);
      m.vec('drevnik', cx + 9, cz + 13);
      m.vec('zigulik', cx - 6, cz + 12, 0, { broken: r.ch(0.5) });
      ohen(m, cx - 1, cz + 10);
      m.misto(cx + 5, cz + 6, 'ulicka');
      m.lampa(cx + 2, y0 + 4, 0, r.ch(0.5));
      spoj(m, L, q);
      m.haldy(dv, [r.pick(K.haldy)]);
      zaroste(m, dv, K, 7, 6);
    }
  },
  /** Široká třída: reprezentační domy vzadu, vpředu stromořadí, tramvaj a kino. */
  trida: {
    cs: 'Hlavní třída',
    min: [58, 44],
    d: [2, 4, 6],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        L: (Bld | null)[] = [],
        k: BK = K.byt.mestan && !K.byt.stalinka ? 'mestan' : 'stalinka',
        zk = Z + H - 6;
      if (m.metro) {
        L.push(m.dum('metro', X + W - 14, Z + H - 24, 0, { ruin: m.ruin * 0.5 }));
        m.misto(X + W - 9, Z + H - 13, 'metro');
        m.vec('hodiny_ulice', X + W - 18, Z + H - 16, 0, { on: true });
      }
      if (k === 'mestan') L.push(...m.rada(['mestan', 'mestan', 'mestan', 'kino'], X + 2, X + W - 2, Z + 2, { mez: 0, tesne: true }));
      else {
        const n = Math.floor((W - 10) / 20),
          a = Math.max(1, Math.floor(n / 2));
        L.push(m.dum(k, X + 2, Z + 2, 0, { n: a, p: r.int(6, 7) }));
        L.push(m.dum(k, X + 9 + a * 20, Z + 2, 0, { n: Math.max(1, n - a), p: r.int(6, 7) }));
      }
      L.push(m.dum(r.pick(['kino', 'gastronom', 'kulturak'] as BK[]), X + 2, Z + 21, 1, { ruin: m.ruin * 0.8 }));
      // nárožní dům se staví dřív než mobiliář: lampy a lavičky se mu vyhnou, poutač mu uhne
      const roh = m.kvota > 0 && W > 66 ? m.dum('p9', X + W - 15, Z + 20, 1, { n: 1 }) : null;
      if (roh) L.push(roh);
      // promenáda
      m.dlazba(X + 2, Z + 16, X + W - 2, Z + 20);
      m.dlazba(X + 20, zk - 9, X + W - 2, zk - 5);
      alej(m, K, X + 22, X + W - 18, zk - 11);
      alej(m, K, X + 25, X + W - 18, zk - 3);
      for (let i = 0; i < 4; i++) m.vec('lavicka', X + 24 + i * 9, zk - 8.5);
      for (let i = 0; i < 4; i++) m.lampa(X + 20 + i * 12, zk - 4, 0, r.ch(0.6));
      m.vec(r.pick(['kasna', 'pomnik_delnik', 'mozaika_zed']), cx + 2, Z + 24, 0, { on: true });
      m.kolej(X, zk + 2, X + W, zk + 2);
      m.vec('tramvaj', cx + r.f(-12, 8), zk + 2, 0, { on: r.ch(0.5) });
      for (const [k, x] of [
        ['plakatovaci_sloup', 21],
        ['automat_voda', 34],
        ['kvas', 41],
        ['telefon_boudy', 28]
      ] as [string, number][])
        m.vec(k, X + x, Z + 22, 0, { on: r.ch(0.4) });
      m.vec('poutac', roh ? X + W - 23 : X + W - 8, Z + 22, 0, { on: true });
      ohen(m, X + 24, zk - 12);
      m.misto(cx, zk - 7, 'ulicka');
      m.misto(cx + 9, Z + 27, 'ranni');
      spoj(m, L, { ...q, z1: zk - 5 });
      m.haldy({ x0: X + 20, z0: Z + 24, x1: X + W - 4, z1: zk - 12 }, [r.pick(K.haldy)]);
      zaroste(m, { x0: X + 19, z0: Z + 22, x1: X + W - 2, z1: zk - 11 }, K, 5, 5);
    }
  },
  /** Mikrorajón: dlouhá deska vzadu a pětipatrové domy kolmo na ni, mezi nimi dvorky. */
  mikrorajon: {
    cs: 'Mikrorajón',
    min: [58, 46],
    d: [3, 4, 6],
    f(m, q, K) {
      const { X, Z, W, H } = R(q),
        r = m.r,
        L: (Bld | null)[] = [],
        hr = m.kvota >= 5 ? 3 : 2,
        ds: BK = K.byt.p9 || K.byt.vez ? 'p9' : 'p5',
        n = Math.floor((W - 3) / 16),
        // na nízkém pozemku by z kolmých domů zbyly kostky: stojí tam druhá dlouhá řada proti první
        proti = H < 53 && r.ch(0.75),
        zz = Z + 18,
        sl = Math.max(1, Math.floor((H - 21) / 16));
      L.push(m.dum(ds, X + 2, Z + 2, 0, { n, p: ds === 'p5' ? 5 : 9 }));
      const kr = (W - 14) / hr,
        druhy = proti ? m.dum('p5', X + (r.ch(0.5) ? 3 : W - 3 - Math.min(3, n) * 16), Z + H - 14, 0, { n: Math.min(3, n) }) : null;
      L.push(druhy);
      for (let i = 0; i < hr; i++) {
        const x = X + 2 + Math.round(i * kr),
          b = druhy ? null : m.dum('p5', x, zz + (i % 2) * 3, 1, { n: sl - (i === hr - 1 && sl > 2 && r.ch(0.5) ? 1 : 0) || 1 });
        L.push(b);
        // dvorek vedle každého domu je na něco jiného
        const a = x + (druhy ? 3 : 15),
          b1 = Math.min(X + W - 2, x + kr - 2),
          s = (a + b1) / 2,
          t = zz + (druhy ? 4 : 8);
        if (b1 - a < 7) continue;
        [
          () => {
            m.vec('piskoviste', s, t);
            m.vec('houpacka', s, t + 5);
            m.vec('lavicka', s, t - 5);
            m.misto(s, t + 9, 'hriste');
          },
          () => {
            for (let j = 0; j < 4; j++) m.vec('zelnik', s, t - 4 + j * 4);
            m.misto(s + 3, t + 2, 'zahrada');
          },
          () => {
            m.vec('klepac', s, t - 4);
            m.vec('stul_pingpong', s, t + 2);
            ohen(m, s - 1, t + 7);
          }
        ][(i + (m.seed & 3)) % 3]();
      }
      if (m.kvota > 0) L.push(m.dum(r.pick(['kotelna', 'gastronom'] as BK[]), X + W - 20, Z + H - 14, 0));
      m.lampa(X + W * 0.35, zz + 1, 0, r.ch(0.4));
      m.lampa(X + W * 0.8, zz + 1, 0, r.ch(0.3));
      m.pas('trubka', X + W - 2, zz, X + W - 2, Z + H - 6, 4, PI / 2, { sance: 0.8 });
      m.vec('kontejner', X + W - 7, zz + 2);
      spoj(m, L, q);
      m.haldy(zbytek(q, 20, 14), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 18), K, 11, 7);
    }
  },
  /** Kolonie: nízké domy se zahrádkami v pravidelných řadách, jak je stavěl závod. */
  kolonie: {
    cs: 'Kolonie',
    min: [46, 38],
    d: [3, 5, 9],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        k: BK = jizni(m.kraj) ? K.chalupy : r.ch(0.75) ? 'drevak' : K.chalupy,
        d = DOMY[k],
        L: (Bld | null)[] = [],
        kx = Math.max(2, Math.floor(W / (d.L + 6))),
        kz = Math.max(1, Math.floor(H / 17)),
        sx = W / kx,
        sz = H / kz,
        // domů je míň než míst: rozdělí se rovnoměrně, prázdné parcely zůstanou zahradou
        mist = kx * kz,
        plne = new Set(r.shuf(Array.from({ length: mist }, (_, i) => i)).slice(0, m.kvota));
      for (let j = 0; j < kz; j++)
        for (let i = 0; i < kx; i++) {
          const x = X + i * sx,
            z = Z + j * sz,
            b = plne.has(j * kx + i) ? m.dum(k, x + 2, z + 1.5, 0, { n: 1 }) : null;
          L.push(b);
          const gz = b ? z + d.D + 5 : z + 5;
          if (gz + 2 < z + sz) {
            m.vec('zelnik', x + 5, gz + 1);
            m.vec('zelnik', x + 10, gz + 1);
          }
          m.pas(jizni(m.kraj) ? 'zed_hlina' : 'plot_proutek', x + d.L + 4, z + 3, x + d.L + 4, z + sz - 3, 3, PI / 2, { sance: 0.75 });
          if (r.ch(0.6)) m.vec(r.pick(['drevnik', 'kolna', 'kurnik', 'kadibudka', 'psi_bouda']), x + d.L + 1, gz);
          if (!b) for (let t = 0; t < 2; t++) m.vec(r.pick(['jablon', 'jablon', 'stoh', 'vcelin']), x + r.f(4, sx - 6), z + r.f(3, 8));
        }
      m.lampa(cx, Z + sz - 1, 0, r.ch(0.5));
      if (kz > 1) m.lampa(X + W * 0.25, Z + sz * 2 - 1, 0, r.ch(0.4));
      ohen(m, cx + 3, Z + H - 5, 'ves');
      m.misto(X + 9, Z + H - 3, 'zahrada');
      spoj(m, L, q);
      m.haldy(zbytek(q, 10), [r.pick(K.haldy)]);
      zaroste(m, q, K, 8, 5);
    }
  },
  /** Obchodní dům, kino, hotel a parkoviště plné aut. */
  obchodni: {
    cs: 'Obchodní dům',
    min: [58, 44],
    d: [2, 3, 4],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        L: (Bld | null)[] = [m.dum('trznice', X + 4, Z + 3, 0, { ruin: m.ruin * 0.8 })],
        zb = r.shuf(['kino', 'hotel', 'gastronom'] as BK[]);
      if (m.metro) {
        L.push(m.dum('metro', X + W - 13, Z + H - 14, 0, { ruin: m.ruin * 0.5 }));
        m.misto(X + W - 8, Z + H - 4, 'metro');
      }
      if (W > 58) L.push(m.dum(zb[0], X + W - DOMY[zb[0]].L - 3, Z + 3, 0));
      L.push(m.dum(zb[1], X + 2, Z + 20, 1));
      const x0 = X + (zb[1] === 'hotel' ? 18 : 19),
        z0 = Z + 21;
      m.dlazba(x0 - 1, Z + 17, X + W - 3, z0 + 2);
      m.sp.rect(x0 + 3, z0 + 5, X + W - 17, Z + H - 4, 0, 225, 0.6);
      for (let i = 0; i < 5; i++)
        if (r.ch(0.7)) m.vec(r.pick(['zigulik', 'zigulik', 'vrak']), x0 + 7 + i * 5, z0 + 9, PI / 2, { broken: r.ch(0.35) });
      for (let i = 0; i < 5; i++) if (r.ch(0.45)) m.vec(r.pick(['zigulik', 'vrak']), x0 + 7 + i * 5, Z + H - 8, PI / 2);
      m.vec('poutac', X + W - 6, z0 + 3, 0, { on: true });
      m.vec('kasna', cx + 4, z0 + 1);
      m.vec('automat_voda', x0 + 2, z0 + 1, 0, { on: r.ch(0.4) });
      m.vec('kiosek', X + W - 8, z0 + 8, 0, { on: true });
      trzik(m, X + W - 11, Z + H - 18);
      m.vec('budka', x0 + 6, z0);
      ohen(m, x0 + 2, Z + H - 6);
      m.misto(cx + 1, z0 + 4, 'ranni');
      m.lampa(x0 + 4, z0 + 5, 0, true);
      m.lampa(X + W - 14, z0 + 5, 0, r.ch(0.6));
      spoj(m, L, q);
      m.haldy({ x0, z0: z0 + 4, x1: X + W - 4, z1: Z + H - 3 }, ['halda_srot']);
      zaroste(m, zbytek(q, 20, 18), K, 6, 8);
    }
  },
  /** Vysoká škola: posluchárny kolem trávníku, alej a šachové stolky. */
  univerzita: {
    cs: 'Univerzita',
    min: [56, 44],
    d: [2, 3, 4],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        a = m.dum('laborator', cx - 10, Z + 3, 0, { ruin: m.ruin * 0.6 }),
        b = m.dum('kulturak', X + 2, Z + 19, 1, { ruin: m.ruin * 0.7 }),
        c = m.dum('stalinka', X + W - 14, Z + 18, 1, { n: 1 });
      m.dlazba(cx - 12, Z + 15, cx + 20, Z + 19);
      m.dlazba(cx - 1.6, Z + 18, cx + 1.6, Z + H - 1);
      m.dlazba(X + 17, cz + 3, X + W - 16, cz + 6);
      m.vec(r.pick(['pomnik_raketa', 'mozaika_zed', 'socha']), cx, cz + 1, 0, { on: true });
      alej(m, K, X + 20, X + W - 18, cz + 1);
      alej(m, K, X + 22, X + W - 18, cz + 9);
      m.vec('sachy', cx - 7, cz + 11);
      m.vec('sachy', cx + 7, cz + 11);
      m.vec('tabule_cti', cx + 9, Z + 21);
      m.vec('stul_pingpong', cx + 13, cz + 14);
      m.vec('antena_talir', X + 21, Z + H - 5, 0, { on: true });
      for (let i = 0; i < 4; i++) m.vec('lavicka', cx - 13 + i * 8, cz + 7.5);
      ohen(m, cx + 4, cz + 13);
      m.misto(cx - 5, cz + 13, 'park');
      m.misto(cx + 12, Z + 24, 'ustav');
      m.lampa(cx - 4, Z + 22, 0, true);
      m.lampa(cx + 4, cz + 8, 0, r.ch(0.5));
      if (m.kvota > 0) spoj(m, [m.dum('p9', X + 2, Z + 3, 0, { n: 1 })], q);
      spoj(m, [a, b, c], q);
      m.haldy(zbytek(q, 24, 18), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 20, 16), K, 12, 4);
    }
  },
  /** Nábřeží: promenáda se zábradlím, molo a hotel s výhledem na vodu. */
  nabrezi: {
    cs: 'Nábřeží',
    min: [54, 40],
    d: [1, 3, 5],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        L: (Bld | null)[] = [m.dum(r.pick(['hotel', 'lazne'] as BK[]), X + 3, Z + 3, 0, { ruin: m.ruin * 0.7 })],
        z1 = Z + H;
      L.push(...m.rada([r.pick(K.rady)], X + 33, X + W - 2, Z + 3, { n: [1, 2] }));
      m.dlazba(X, z1 - 8, X + W, z1 - 1, 235);
      if (q.voda) {
        const mx = Math.round(cx + r.f(-14, 14));
        for (let x = X + 2; x < X + W - 1; x += 4) if (Math.abs(x - mx) > 4) m.vec('zabradli', x, z1 - 0.5, 0, { broken: r.ch(0.2) });
        m.molo(mx, z1 + 4);
        m.molo(mx, z1 + 12);
        for (const a of [-7, 7]) m.vec('lodka', mx + a, z1 + 5, r.f(-0.3, 0.3), { free: true });
        m.misto(mx, z1 - 3, 'pristav');
      }
      alej(m, K, X + 5, X + W - 4, z1 - 10, 8);
      for (let i = 0; i < 5; i++) m.vec('lavicka', X + 8 + i * 11, z1 - 6);
      for (let i = 0; i < 5; i++) m.lampa(X + 3 + i * 13, z1 - 3, 0, r.ch(0.5));
      m.vec('stanek_melouny', cx - 10, z1 - 13, 0, { on: true });
      m.vec('kvas', cx + 4, z1 - 12);
      m.vec('altan', X + W - 9, z1 - 16, 0, { on: r.ch(0.6) });
      m.vec('ruske_kolo', X + 12, z1 - 20, 0, { on: r.ch(0.25) });
      ohen(m, cx + 9, z1 - 13);
      m.misto(cx - 6, z1 - 9, 'park');
      spoj(m, L, { ...q, z1: z1 - 7 });
      m.haldy({ ...q, z0: Z + 18, z1: z1 - 11 }, [r.pick(K.haldy)]);
      zaroste(m, { ...q, z0: Z + 17, z1: z1 - 9 }, K, 8, 5);
    }
  },
  /** Vozovna: haly, koleje a odstavené tramvaje. */
  vozovna: {
    cs: 'Vozovna',
    min: [56, 42],
    d: [1, 2, 3],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        L = [m.dum('sklad', X + 3, Z + 3, 0), m.dum(r.pick(['sklad', 'kotelna'] as BK[]), X + 31, Z + 3, 0)];
      m.hlina(X + 2, Z + 16, X + W - 2, Z + H - 3, 200);
      const v = ['tramvaj', 'trolejbus', 'autobus', 'tramvaj', 'autobus'];
      for (let j = 0; j < 3; j++) {
        const z = Z + 21 + j * 8;
        if (z > Z + H - 5) break;
        m.kolej(X + 3, z, X + W - 3, z);
        // poslední vůz se staví jen tam, kde pod ním koleje ještě vedou
        for (let i = 0; 11 + i * 14 < W - 9; i++) if (r.ch(0.55)) m.vec(v[(i + j) % 5], X + 11 + i * 14, z, 0, { broken: r.ch(0.4), on: r.ch(0.15) });
      }
      m.vec('kontejnery', X + W - 7, Z + 6);
      m.vec('cisterna', X + W - 5, Z + 14);
      ohen(m, cx, Z + 17, 'garaze');
      m.misto(X + W - 9, Z + H - 5, 'garaze');
      m.lampa(cx - 14, Z + 17, 0, true);
      m.lampa(cx + 12, Z + 17, 0, r.ch(0.4));
      if (m.kvota > 0) L.push(m.dum(K.rady[0], X + W - 24, Z + H - 13, 0, { n: 1 }));
      spoj(m, L, q);
      m.haldy(zbytek(q, 18), ['halda_srot']);
      m.poli([...K.drob, ['pneu', 5]], zbytek(q, 16), 9);
      m.poli('ker', q, 4);
    }
  },
  /** Polní letiště: hangár, dráha a vrtulník. */
  letiste: {
    cs: 'Letiště',
    min: [58, 42],
    d: [1, 2, 2],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        zd = Z + H - 10,
        L = [m.dum('hangar', X + 4, Z + 4, 0, { ruin: m.ruin * 0.8 }), null as Bld | null],
        hala = r.pick(['kasarna', 'nadrazi'] as BK[]);
      // odbavovací hala patří letadlům: vlak odsud nejede. Na užším místě stojí těsněji k hangáru
      for (const dx of [31, 28, 26])
        L[1] ||= m.dum(hala, X + W - dx, Z + 4, 0, { ruin: m.ruin * 0.8, name: hala === 'nadrazi' ? 'АЭРОПОРТ' : undefined });
      m.sp.rect(X, zd - 5, X + W, zd + 6, 0, 235, 0.4);
      m.drzi(X, zd - 5, X + W, zd + 6);
      for (let i = 0; i < 6; i++) m.dlazba(X + 5 + i * 11, zd + 0.1, X + 10 + i * 11, zd + 0.8, 200);
      m.vec('vrtulnik', cx + 6, zd - 11, 0, { broken: r.ch(0.5) });
      m.vec('radar', X + W - 5, Z + 21, 0, { on: true });
      m.vec('cisterna', X + 30, Z + 7);
      m.vec('sudy_nafty', X + 29, Z + 13);
      m.vec('reflektor', X + 3, zd - 7, 0, { on: true, vl: true });
      m.vec('stan_voj', X + 8, Z + 23);
      ohen(m, X + 14, Z + 23, 'letiste');
      m.misto(cx - 4, zd, 'letiste');
      spoj(m, L, { ...q, z1: zd - 6 });
      m.haldy({ ...q, z0: Z + 18, z1: zd - 6 }, ['halda_srot']);
      zaroste(m, { ...q, z0: Z + 16, z1: zd - 6 }, K, 5, 6);
    }
  },
  // ——— volná místa mezi čtvrtěmi: skoro bez domů ———
  stadion: {
    cs: 'Stadion',
    min: [54, 42],
    d: [0, 0, 1],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        dum = m.kvota > 0 ? m.dum('lazne', cx - 13, Z + 1, 0, { ruin: m.ruin * 0.8 }) : null,
        a = Math.min(24, W / 2 - 5),
        b = dum ? Math.min(12, (H - 24) / 2) : Math.min(14, H / 2 - 7),
        cz = Math.round(Z + H - b - 5);
      // škvárová dráha kolem trávníku
      for (const [x0, z0, x1, z1] of [
        [-a - 3, -b - 3, a + 3, -b],
        [-a - 3, b, a + 3, b + 3],
        [-a - 3, -b, -a, b],
        [a, -b, a + 3, b]
      ])
        m.dlazba(cx + x0, cz + z0, cx + x1, cz + z1, 235);
      // čáry na trávníku
      m.sp.rect(cx - 0.25, cz - b + 1, cx + 0.25, cz + b - 1, 2, 170, 0.15);
      for (const s of [-1, 1]) {
        m.sp.rect(cx + s * (a - 6) - 0.25, cz - 6, cx + s * (a - 6) + 0.25, cz + 6, 2, 170, 0.15);
        for (const y of [-6, 6])
          m.sp.rect(Math.min(cx + s * (a - 6), cx + s * a), cz + y - 0.25, Math.max(cx + s * (a - 6), cx + s * a), cz + y + 0.25, 2, 170, 0.15);
      }
      m.drzi(cx - a + 1, cz - b + 1, cx + a - 1, cz + b - 1);
      // sítě patří za brankovou čáru, čelem do hřiště
      m.vec('branka', cx - a + 2, cz, PI / 2);
      m.vec('branka', cx + a - 2, cz, -PI / 2);
      if (!dum) for (const x of [-7, 7]) m.vec('tribuna', cx + x, cz - b - 6);
      // stožáry hřiště jsou na jednom vypínači
      const sviti = r.ch(0.35);
      for (const [x, z] of [
        [-a - 4, -b - 4],
        [a + 4, -b - 4],
        [-a - 4, b + 4],
        [a + 4, b + 4]
      ])
        m.vec('reflektor', cx + x, cz + z, z > 0 ? PI : 0, { on: sviti });
      m.vec('tabule_cti', cx + 18, cz - b - 5);
      if (dum) m.pesina([m.vchod(dum)[0], m.vchod(dum)[1] + 1], [cx, cz - b - 2]);
      m.krater(cx + r.f(-10, 10), cz + r.f(-5, 5), 4);
      m.misto(cx, cz + b - 1, 'hriste');
      m.misto(cx - a + 6, cz - 4, 'park');
      m.poli(K.strom, { ...q, z0: cz + b + 3 }, 4);
      m.poli('ker', q, 7);
    }
  },
  rybnik: {
    cs: 'Rybník',
    min: [44, 34],
    d: [0, 1, 2],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        w = Math.round(W * r.f(0.3, 0.38)),
        h = Math.round(H * r.f(0.2, 0.26)),
        L = [m.dum(K.chalupy, X + 3, Z + 3, 0), m.dum(K.chalupy, X + W - 14, Z + 4, 0)],
        z = Math.round(cz + 4);
      // rybník má nepravidelný břeh: tři překryté obdélníky
      const vo = (a: number, b: number, c: number, d: number) => m.voda(Math.round(a), Math.round(b), Math.round(c), Math.round(d), m.E.led ?? false);
      vo(cx - w, z - h * 0.55, cx + w * 0.8, z + h * 0.8);
      vo(cx - w * 0.6, z - h, cx + w * 0.45, z + h);
      vo(cx - w * 0.1, z - h * 0.8, cx + w, z + h * 0.45);
      m.molo(Math.round(cx - w / 2), z - h + 3);
      m.vec('lodka', cx + 3, z - 1, 0.4, { free: true });
      m.kolem('rakosi', cx, z, w + 3, 12, { R2: h + 3 });
      m.poli('vrba', { x0: cx - w - 4, z0: z - h - 4, x1: cx + w + 4, z1: z - h - 1 }, 4);
      m.vec('lavicka', cx - w / 2 - 5, z - h - 3);
      m.vec('ohniste', cx + w / 2, z - h - 4, 0, { on: true });
      m.misto(cx + w / 2 + 2, z - h - 3, 'ves');
      m.misto(cx - w - 3, z + 2, 'park');
      spoj(m, L, { ...q, z1: z - h - 2 });
      m.haldy({ ...q, z1: z - h }, [r.pick(K.haldy)]);
      zaroste(m, q, K, 12, 3);
    }
  },
  lesik: {
    cs: 'Les',
    min: [40, 34],
    d: [0, 0, 2],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        L: (Bld | null)[] = [];
      if (m.kvota > 0) L.push(m.dum(K.chalupy, cx - 4, cz - 8, 0));
      if (m.kvota > 0) L.push(m.dum(K.chalupy, X + 4, Z + 4, 0));
      const co = r.w({ tabor: 3, srub: 3, skaly: 2, anteny: 2 });
      if (co === 'tabor') {
        m.vec('stan_voj', cx + 8, cz);
        m.vec('stan', cx + 2, cz - 2);
        m.vec('ohniste', cx + 4, cz + 4, 0, { on: true });
        m.misto(cx + 6, cz + 5, 'tabor');
      } else if (co === 'srub') {
        m.vec('srub', cx + 6, cz - 2, 0, { on: true });
        m.vec('klady', cx - 2, cz + 4);
        m.vec('drevnik', cx + 11, cz + 1);
        m.misto(cx + 5, cz + 5, 'pila');
      } else if (co === 'skaly') {
        for (let i = 0; i < 4; i++) m.vec('skala', cx - 8 + i * 5, cz - 2 + (i % 2) * 4);
        m.misto(cx, cz + 6, 'jine');
      } else {
        m.vec('stozar_vn', cx, cz - 2);
        m.vec('trafostanice', cx + 5, cz + 2);
        m.misto(cx + 3, cz + 6, 'jine');
      }
      m.misto(X + W * 0.2, Z + H * 0.75, 'jine');
      m.pesina([X + 2, Z + H - 3], [cx - 6, cz + 6], [cx, cz + 5], [X + W - 3, Z + 6]);
      spoj(m, L, q);
      m.haldy(q, [r.pick(K.haldy)]);
      m.poli(K.strom, q, Math.round((W * H) / 58), { ry: () => r.f(0, 6) });
      m.poli('ker', q, 14, { ry: () => r.f(0, 6) });
      m.poli('parez', q, 5);
    }
  },
  pole: {
    cs: 'Pole',
    min: [44, 34],
    d: [0, 1, 2],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        L = [m.dum('stodola', X + 3, Z + 3, 0), m.dum(K.chalupy, X + W - 14, Z + 3, 0)],
        co: Record<string, string> = {
          asie: 'bavlnik',
          kavkaz: 'vinice',
          jih: 'slunecnice',
          ukraj: 'slunecnice',
          kazach: 'kukurice',
          povolzi: 'kukurice'
        },
        k = co[m.kraj] || 'zelnik',
        w = k === 'vinice' ? 4 : 5;
      for (let z = Z + 20; z < Z + H - 3; z += 4) {
        m.hlina(X + 4, z - 1.3, X + W - 6, z + 1.3, 235);
        for (let x = X + 6; x < X + W - 7; x += w) if (r.ch(0.72)) m.vec(k, x, z);
      }
      m.vec('strasak', cx + 6, Z + 18);
      m.vec(r.pick(['kombajn', 'traktor', 'vuz']), cx - 6, Z + 17, 0, { broken: r.ch(0.5) });
      m.vec('stoh', X + W - 5, Z + 16);
      m.misto(cx, Z + 17, 'kolchoz');
      spoj(m, L, { ...q, z1: Z + 20 });
      m.haldy({ ...q, z1: Z + 20 }, [r.pick(K.haldy)]);
      m.poli(K.strom, { ...q, z1: Z + 18 }, 4);
      m.poli('ker', q, 6);
    }
  },
  /** Nedostavěné sídliště: jeřáb, panely a holé skelety. */
  staveniste: {
    cs: 'Staveniště',
    min: [50, 40],
    d: [0, 1, 2],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        kk: BK = K.byt.p9 ? 'p9' : 'p5',
        L = [m.dum(kk, X + 3, Z + 3, 0, { n: 2, p: kk === 'p9' ? 7 : 4, top: kk === 'p9' ? [7, 3] : [4, 2], ruin: 0.6 })];
      m.hlina(X + 2, Z + 2, X + W - 2, Z + H - 2, 190);
      m.vec('jerab_vez', cx + 8, cz - 6, 0, { on: r.ch(0.5) });
      m.vec('staveniste', X + W - 8, cz + 4);
      m.vec('staveniste', X + 10, cz + 9);
      for (let i = 0; i < 5; i++) m.vec('panely_hromada', cx - 8 + (i % 3) * 6, cz + 5 + Math.floor(i / 3) * 5);
      m.vec('kontejnery', X + W - 8, Z + H - 5);
      ohen(m, cx - 2, cz, 'tovarna');
      m.misto(X + W - 14, cz + 9, 'ulicka');
      spoj(m, L, q);
      m.haldy(zbytek(q, 18), ['halda_ruina', 'halda_srot']);
      m.poli([...K.drob, ['sut', 4]], zbytek(q, 18), 10);
      m.poli('ker', q, 8);
    }
  }
};

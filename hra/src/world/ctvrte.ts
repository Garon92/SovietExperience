// Čtvrti měst druhé generace. Každá dostane obdélník mezi silnicemi a zaplní ho: vysoké dozadu (sever, západ), otevřené k hráči.
import type { BK, Bld } from './panelak';
import type { P2 } from './level';
import { DOMY } from './domy';
import { bytDomov } from './byty';
import { osudDomu } from './osud';
import { kolikStop, stopy, velkyVyjev } from './dvorky';
import type { Ctv, Stavitel } from './stavitel';
import type { HaldaDruh } from './estate';
export interface Stavebnice {
  /** bytové domy a jejich váhy */ byt: Partial<Record<BK, number>>;
  /** nižší domy do řad */ rady: BK[];
  chalupy: BK;
  strom: [string, number][];
  /** drobnosti do dvorů */ drob: [string, number][];
  /** velké věci na silnici a na náměstí */ ulice: string[];
  /** střed náměstí */ pomnik: string[];
  lampa: string;
  plot: string;
  plotV: string;
  haldy: HaldaDruh[];
  /** čtvrti, které tu vždycky musí být (první je nejdůležitější), a váhy ostatních */ musi: string[];
  ctvrti: Record<string, number>;
  /** pravděpodobnost řeky nebo moře a trati */ voda: number;
  more?: boolean;
}
export type Ctvrt = (m: Stavitel, q: Ctv, K: Stavebnice) => void;
const PI = Math.PI;
export const R = (q: Ctv) => ({ X: q.x0, Z: q.z0, W: q.x1 - q.x0, H: q.z1 - q.z0, cx: (q.x0 + q.x1) / 2, cz: (q.z0 + q.z1) / 2 });
export const zbytek = (q: Ctv, z: number, x = 0): Ctv => ({ ...q, x0: q.x0 + x, z0: q.z0 + z });
/** Pěšina od vchodu k jižnímu okraji nebo k bodu. */
export const kVchodu = (m: Stavitel, b: Bld | null, kam: P2, sec = 0) => {
  if (!b) return;
  m.odDveri(b, kam, sec);
};
/** Čím se jedna zóna u elektrárny liší od druhé. Pouť s ruským kolem má jen Pripjať a pár dalších měst, a nikdy ne to, které má kolo jako noční objev. */
function objevZony(m: Stavitel, x: number, z: number) {
  const r = m.r,
    co = m.jm === 'ПРИПЯТЬ' ? 'pout' : r.w({ pout: m.div === 'kolo' ? 0 : 1, vratnice: 3, sledovani: 3, odvoz: 3 });
  if (co === 'pout') m.vec('ruske_kolo', x, z, 0, { on: r.ch(0.3) });
  else if (co === 'vratnice') {
    // vrátnice, na které zůstalo rozsvíceno
    m.vec('boudicka_straz', x - 5, z, 0, { on: true });
    m.vec('zavora', x, z + 1);
    m.vec('hlidkova_vez', x + 5, z, 0, { on: true });
    m.vec('zil', x + 1, z + 5, 0, { on: r.ch(0.6) });
    m.pas('drat_ostnaty', x - 8, z - 3, x + 7, z - 3, 3, 0, { sance: 0.8 });
  } else if (co === 'sledovani') {
    m.vec('radar', x + 3, z, 0, { on: true });
    m.vec('stan_voj', x - 5, z + 1, 0, { on: r.ch(0.5) });
    m.vec('sudy_voda', x - 1, z + 4);
    m.vec('cedule_zareni', x - 1, z - 2);
  } else {
    // autobusy, které přijely pro lidi, a zavazadla, která se do nich nevešla
    m.vec('autobus', x, z - 2, 0, { on: r.ch(0.4) });
    m.vec('autobus', x - 2, z + 3, 0, { broken: r.ch(0.5) });
    m.vec('zavazadla', x + 6, z + 1);
    m.vec('detska_kola', x - 8, z + 1);
  }
}
/** Zeleň a harampádí po celé čtvrti; volá se až nakonec. */
export const zaroste = (m: Stavitel, q: Ctv, K: Stavebnice, stromu: number, drob: number) => {
  m.potom(() => stopy(m, q, kolikStop(m, q)));
  m.poli(K.strom, q, stromu, { ry: () => m.r.f(0, 6) });
  m.poli('ker', q, Math.round(stromu * 0.8), { ry: () => m.r.f(0, 6) });
  m.poli(K.drob, q, drob);
};
/** Dvůr mezi domy: pokaždé k něčemu jinému. */
export function dvur(m: Stavitel, q: Ctv, K: Stavebnice) {
  if (velkyVyjev(m, q, 70)) return;
  const { X, Z, W, H, cx, cz } = R(q),
    r = m.r,
    d = r.w({
      hriste: 30,
      garaze: 18,
      parkoviste: 16,
      zahradky: 16,
      stavba: 10,
      krater: m.ruin > 0.4 ? 14 : 6,
      posezeni: 12,
      zbrojni: m.ruin > 0.45 ? 8 : 2
    });
  switch (d) {
    case 'hriste':
      m.vec('raketa', cx - 4, cz - 3);
      m.vec('houpacka', cx + 4, cz - 4);
      m.vec('piskoviste', cx - 9, cz + 2);
      m.vec('kolotoc', cx + 1, cz + 4);
      m.vec('lavicka', cx - 4, cz - 8);
      m.vec('lavicka', cx + 8, cz + 6, PI);
      m.misto(cx + 5, cz + 1, 'hriste');
      break;
    case 'garaze': {
      const n = Math.min(7, Math.floor((W - 8) / 3));
      for (let i = 0; i < n; i++) m.vec('garaz', X + 5 + i * 3, cz - 6, 0, { broken: r.ch(0.2) });
      if (H > 26) for (let i = 0; i < n; i++) m.vec('garaz', X + 5 + i * 3, cz + 8, PI, { broken: r.ch(0.2) });
      m.hlina(X + 3, cz - 2, X + 6 + n * 3, cz + 5, 220);
      m.vec('barel', X + 6 + n * 1.5, cz + 1, 0, { on: true });
      m.misto(X + 9 + n * 1.5, cz + 2, 'garaze');
      break;
    }
    case 'parkoviste':
      m.sp.rect(cx - 13, cz - 6, cx + 13, cz + 7, 0, 220, 0.6);
      for (let i = 0; i < 5; i++)
        if (r.ch(0.6)) m.vec(r.pick(['zigulik', 'vrak', 'zigulik']), cx - 11 + i * 5.4, cz - 3, PI / 2, { broken: r.ch(0.4) });
      for (let i = 0; i < 4; i++) if (r.ch(0.4)) m.vec(r.pick(['zigulik', 'vrak']), cx - 8 + i * 5.4, cz + 4, PI / 2);
      m.misto(cx, cz + 1, 'silnice');
      break;
    case 'zahradky':
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++) {
          m.hlina(cx - 14 + i * 9, cz - 6 + j * 8, cx - 8 + i * 9, cz - 2 + j * 8, 235);
          m.vec('zelnik', cx - 11 + i * 9, cz - 4 + j * 8);
        }
      m.vec('kolna', cx + 13, cz - 5);
      m.vec('sklenik', cx + 13, cz + 3);
      m.plot('plot_latkovy', cx - 16, cz - 9, cx + 17, cz + 9, { dir: 0.25, mezery: [{ s: 'S', a: cx, w: 6 }] });
      m.misto(cx - 6, cz + 1, 'zahrada');
      break;
    case 'stavba':
      m.vec('jerab_vez', cx - 8, cz - 4);
      m.vec('staveniste', cx + 4, cz - 2);
      for (let i = 0; i < 3; i++) m.vec('panely_hromada', cx - 6 + i * 6, cz + 7);
      m.hlina(cx - 12, cz - 8, cx + 14, cz + 10, 200);
      m.vec('barel', cx, cz + 10, 0, { on: true });
      m.misto(cx + 2, cz + 11, 'barel');
      break;
    case 'krater':
      m.krater(cx, cz, Math.min(7, H / 4));
      m.krater(cx + 12, cz + 5, 4);
      m.kolem('panel_lezi', cx, cz, 14, 3);
      m.misto(cx + 6, cz - 6, 'krater');
      break;
    case 'zbrojni':
      m.vec('bmp', cx, cz, PI / 2);
      m.vec('hnizdo', cx - 7, cz + 5);
      m.vec('pytle', cx + 6, cz + 6);
      m.vec('stan_voj', cx + 8, cz - 5);
      m.misto(cx - 3, cz + 6, 'vojaci');
      break;
    default:
      m.vec('altan', cx, cz - 2, 0, { on: true });
      m.vec('stul', cx + 5, cz + 3);
      m.vec('lavicka', cx - 5, cz + 2);
      m.vec('ohniste', cx + 1, cz + 5);
      m.misto(cx + 3, cz + 5, 'barel');
  }
  void Z;
}
/** Domácí drobnosti u vchodů. */
export const uDomu = (m: Stavitel, q: Ctv, z: number) => {
  const { X, W } = R(q),
    r = m.r;
  m.vec('klepac', X + r.f(12, W - 20), z);
  m.vec('nastenka', X + r.f(8, W - 12), z - 1);
  m.vec('kontejner', q.x1 - 4, z, -PI / 2);
  m.vec('kontejner', q.x1 - 4, z + 3, -PI / 2);
  for (let i = 0; i < 3; i++) m.vec('lavicka', X + r.f(6, W - 6), z + r.f(-1, 1));
  m.lampa(X + W * 0.3, z, 0, r.ch(0.35));
  m.lampa(X + W * 0.72, z, 0, r.ch(0.2));
};
export const spoj = (m: Stavitel, L: (Bld | null)[], q: Ctv) => {
  const { X, W, H, Z } = R(q);
  for (const b of L) if (b) for (let s = 0; s < b.tpl.length; s += 2) kVchodu(m, b, [X + W * m.r.f(0.3, 0.75), Z + H - 2], s);
};
export interface CtvrtDef {
  cs: string;
  /** jméno podle města, když se tatáž čtvrť jinde jmenuje jinak */ jm?: (m: Stavitel) => string;
  min: [number, number];
  /** kolik domů unese: nejmíň, obvykle, nejvíc */ d: [number, number, number];
  f: Ctvrt;
}
export const CTVRTE: Record<string, CtvrtDef> = {
  // ——— bydlení ———
  sidliste: {
    cs: 'Sídliště',
    min: [54, 44],
    d: [2, 3, 5],
    f(m, q, K) {
      const { X, Z, W, H } = R(q),
        r = m.r,
        k = r.w(K.byt as Record<string, number>) as BK,
        L: (Bld | null)[] = [],
        sl = H > 50 && r.ch(0.75);
      L.push(...m.rada([k], X + (sl ? 15 : 3), X + W - 2, Z + 2, { n: [3, 4] }));
      const k2 = k === 'vez' || k === 'p9' ? 'p5' : k;
      if (sl) L.push(m.dum(k2, X + 2, Z + 18, 1, { n: Math.max(1, Math.floor((H - 22) / DOMY[k2].L)) }));
      if (H > 66 && r.ch(0.6)) L.push(m.dum(k2, X + W * 0.42, Z + H - 14, 0, { n: 2 }));
      uDomu(m, q, Z + 20);
      dvur(m, { x0: X + (sl ? 18 : 6), z0: Z + 24, x1: X + W - 6, z1: Z + H - 5 }, K);
      spoj(m, L, q);
      m.haldy(zbytek(q, 20), [r.pick(K.haldy), r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 16), K, 12, 7);
    }
  },
  /** Jen v prvním městě: dům s hotovým bytem, prostorný dvůr, sud s ohněm a tři haldy na dohled. */
  domov: {
    cs: 'Domovské sídliště',
    min: [60, 46],
    d: [2, 2, 3],
    f(m, q, K) {
      const { X, Z, W, H } = R(q),
        r = m.r,
        k = r.w({ p5: K.byt.p5 || 6, p9: K.byt.p9 || 0, stalinka: K.byt.stalinka || 0 }) as BK,
        sl = DOMY[k].L,
        n = Math.max(2, Math.min(4, Math.floor((W - 12) / sl))),
        a = m.dum(k, X + 9, Z + 2, 0, { n, p: k === 'p5' ? 5 : undefined, ruin: Math.min(0.3, m.ruin * 0.7) });
      if (!a) return CTVRTE.sidliste.f(m, q, K);
      const s = Math.min(1, n - 1);
      // na patře domova musí být dva byty a v tom prvním všechno, co k domovu patří
      a.patra![s][2] = bytDomov(k, r, a.patra![s][2]);
      m.domov = { b: a.id, sec: s, floor: 2, flat: 1 };
      osudDomu(a, s);
      const [hx, hz] = m.vchod(a, s),
        vedle = m.dum('p5', X + 1, Z + 19, 1, { n: H > 54 ? 2 : 1, ruin: m.ruin });
      m.vec('barel', hx - 5, hz + 5, 0, { on: true });
      m.misto(hx - 3, hz + 7, 'barel');
      m.vec('nastenka', hx - 9, hz + 2);
      m.vec('klepac', hx - 12, hz + 6);
      m.lampa(hx + 5, hz + 6, 0, true);
      m.vec('lavicka', hx + 5, hz + 3);
      m.vec('kontejner', q.x1 - 4, hz + 4, -PI / 2);
      m.vec('kontejner', q.x1 - 4, hz + 7, -PI / 2);
      // haldy: šrot nejblíž, ať k němu dosáhne i první krátký pás
      for (const [h, d0] of [
        ['halda_srot', 11],
        ['halda_uhli', 14],
        ['halda_ruina', 18]
      ] as [HaldaDruh, number][])
        for (let t = 0; t < 500; t++) {
          const u = r.f(0.25, 2.9),
            D = d0 + (t / 500) * 16,
            x = hx + Math.cos(u) * D,
            z = hz + Math.sin(u) * D;
          if (x > X + 14 && x < q.x1 - 5 && z < q.z1 - 5 && m.halda(h, x, z)) break;
        }
      // volná plocha na stavění
      m.drzi(X + 20, hz + 9, q.x1 - 8, Math.min(q.z1 - 4, hz + 30));
      m.vec('raketa', q.x1 - 9, hz + 14);
      m.vec('houpacka', X + 18, q.z1 - 6);
      m.vec('piskoviste', X + 24, q.z1 - 5);
      m.misto(X + 21, q.z1 - 8, 'hriste');
      m.vec('zigulik', q.x1 - 12, q.z1 - 3);
      m.vec('vrak', q.x1 - 18, q.z1 - 3);
      kVchodu(m, a, [X + W * 0.6, q.z1], s);
      kVchodu(m, a, [X + W * 0.4, q.z1], 0);
      kVchodu(m, vedle, [X + W * 0.35, q.z1 - 4]);
      zaroste(m, zbytek(q, 14), K, 9, 6);
    }
  },
  rady: {
    cs: 'Obytné řady',
    min: [50, 44],
    d: [3, 4, 7],
    f(m, q, K) {
      const { X, Z, W, H } = R(q),
        r = m.r,
        L: Bld[] = [],
        kr = DOMY[K.rady[0]].D + r.int(13, 16);
      let i = 0;
      for (let z = Z + 2; z < Z + H - 14; z += kr, i++)
        L.push(...m.rada(K.rady, X + 3 + (i % 2) * r.int(4, 10), X + W - 3 - (i % 2 ? 0 : r.int(0, 6)), z, { n: [2, 4], mez: r.int(4, 7) }));
      for (let j = 1; j <= i; j++) {
        const z = Z + 2 + kr * j - 8;
        if (z > Z + H - 6) break;
        m.vec('klepac', X + r.f(10, W - 10), z);
        m.vec(r.ch(0.4) ? 'stul_pingpong' : 'piskoviste', X + r.f(12, W - 12), z + 1);
        m.lampa(X + W * r.f(0.2, 0.8), z - 1, 0, r.ch(0.3));
        m.vec('drevnik', X + r.f(8, W - 8), z + 2);
        m.vec('kolna', X + r.f(8, W - 8), z + 2);
      }
      const z = Z + H - 7;
      m.vec('barel', X + W * 0.4, z, 0, { on: true });
      m.misto(X + W * 0.4 + 2, z + 1, 'barel');
      m.vec(r.pick(['zigulik', 'vrak']), X + W * 0.7, z);
      spoj(m, L, q);
      m.haldy(zbytek(q, 14), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 14), K, 14, 8);
    }
  },
  vezaky: {
    cs: 'Věžáky',
    min: [62, 44],
    d: [2, 3, 4],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        L: (Bld | null)[] = [],
        n = Math.floor((W - 4) / 24);
      for (let i = 0; i < n; i++) L.push(m.dum('vez', X + 4 + i * 24, Z + 3 + (i % 2) * 6, 0, { ruin: m.ruin + r.f(-0.1, 0.25) }));
      const g = m.dum('gastronom', X + W - 21, Z + H - 17, 0);
      m.vec('kiosek', cx - 6, Z + H - 14);
      m.vec('kvas', cx + 2, Z + H - 10);
      m.vec('raketa', X + 14, Z + H - 16);
      m.vec('lavicka', X + 20, Z + H - 14);
      m.vec('barel', cx - 2, Z + H - 14, 0, { on: true });
      m.misto(cx, Z + H - 12, 'barel');
      m.lampa(X + W * 0.25, Z + 24);
      m.lampa(X + W * 0.6, Z + 26, 0, true);
      spoj(m, [...L, g], q);
      m.haldy(zbytek(q, 18), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 18), K, 14, 6);
    }
  },
  chalupy: {
    cs: 'Chalupy',
    min: [40, 34],
    d: [3, 5, 9],
    f(m, q, K) {
      const { X, Z, W, H } = R(q),
        r = m.r,
        kx = Math.floor(W / 21),
        kz = Math.floor(H / 21),
        sx = W / kx,
        sz = H / kz;
      for (let j = 0; j < kz; j++)
        for (let i = 0; i < kx; i++) {
          const x0 = X + i * sx + 1,
            z0 = Z + j * sz + 1,
            x1 = x0 + sx - 3,
            z1 = z0 + sz - 3;
          if (r.ch(0.1)) {
            m.vec('ruina_domu', (x0 + x1) / 2, (z0 + z1) / 2 - 2);
            m.kolem('sut', (x0 + x1) / 2, (z0 + z1) / 2, 7, 3);
            continue;
          }
          const b = m.dum(K.chalupy, x0 + r.f(1, Math.max(1.5, sx - 15)), z0 + r.f(1, 3), 0);
          m.plot(K.plot, x0, z0, x1, z1, { dir: 0.14, mezery: [{ s: 'S', a: b ? m.vchod(b)[0] : (x0 + x1) / 2, w: 5 }] });
          kVchodu(m, b, [(x0 + x1) / 2, z1 + 1]);
          m.hlina(x0 + 2, z1 - 5, x1 - 2, z1 - 2, 220);
          for (const [k, p] of [
            ['zelnik', 0.7],
            ['kolna', 0.55],
            ['kadibudka', 0.6],
            ['drevnik', 0.5],
            ['studna', 0.3],
            ['jablon', 0.7],
            ['psi_bouda', 0.35],
            ['kurnik', 0.3],
            ['vcelin', 0.2],
            ['stoh', 0.25]
          ] as [string, number][])
            if (r.ch(p)) m.kolem(k, (x0 + x1) / 2, z1 - 5, sx / 2 - 3, 1, { R2: 4 });
        }
      m.misto(X + W / 2, Z + H - 3, 'ves');
      m.haldy(q, [r.pick(K.haldy)]);
      zaroste(m, q, K, 9, 5);
    }
  },
  stare_mesto: {
    cs: 'Staré město',
    min: [50, 44],
    d: [5, 7, 12],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r;
      m.dlazba(X, Z, X + W, Z + H, 220);
      m.lampy = 'lucerna';
      const L: (Bld | null)[] = [...m.rada(['mestan'], X + 2, X + W - 2, Z + 1, { mez: 0, tesne: true })];
      let z = Z + 16;
      while (z < Z + H - 12) {
        const b = m.dum('mestan', X + 1, z, 1, { tesne: true });
        if (b) L.push(b);
        z += 9;
      }
      const jz = Z + H - 15;
      if (H > 54) L.push(...m.rada(['mestan'], X + 18, X + W * 0.62, jz, { mez: 0, tesne: true }));
      m.vec('kasna', cx + 4, cz + (H > 54 ? -4 : 3));
      for (const [a, b] of [
        [-8, -6],
        [12, -6],
        [-8, 8],
        [13, 7]
      ])
        m.lampa(cx + 4 + a, cz + b, 0, r.ch(0.55));
      m.vec('vyveska', X + 14, Z + 14);
      m.vec('vyveska', X + W * 0.6, Z + 14);
      m.vec('stanek', cx + 14, cz + 2);
      m.vec('lavicka', cx - 2, cz + 2);
      m.vec('barel', cx + 8, cz + 5, 0, { on: true });
      m.misto(cx + 10, cz + 4, 'barel');
      m.misto(cx - 4, cz + 6, 'ulicka');
      m.haldy(zbytek(q, 20, 16), [r.pick(K.haldy)]);
      m.poli(K.drob, zbytek(q, 16, 14), 6);
      m.poli(K.strom, zbytek(q, 18, 16), 3, { ry: () => r.f(0, 6) });
      m.lampy = K.lampa;
    }
  },
  // ——— veřejné ———
  namesti: {
    cs: 'Náměstí',
    min: [58, 46],
    d: [2, 3, 4],
    f(m, q, K) {
      const { X, Z, W, H } = R(q),
        r = m.r,
        L: (Bld | null)[] = [];
      let x = X + 3;
      const A = r.shuf(['urad', r.pick(['kulturak', 'kino']), 'hotel'] as BK[]).filter(k => m.vel > 2 || k !== 'hotel');
      if (!A.includes('urad')) A[0] = 'urad';
      const zap = H > 52 ? A.pop()! : null;
      for (const k of A) {
        if (x + DOMY[k].L > X + W - 2) continue;
        const b = m.dum(k, x + (zap ? 14 : 0), Z + 3, 0, { ruin: m.ruin * 0.7 });
        if (b) {
          L.push(b);
          x += b.L + r.int(5, 9);
        }
      }
      if (zap) L.push(m.dum(zap, X + 2, Z + 20, 1, { ruin: m.ruin * 0.7 }) || m.dum('gastronom', X + 2, Z + 22, 1));
      const x0 = X + (zap ? 19 : 6),
        z0 = Z + 21,
        cx = (x0 + X + W) / 2,
        cz = (z0 + Z + H) / 2;
      m.dlazba(x0, z0, X + W - 3, Z + H - 2);
      m.vec(r.pick(K.pomnik), cx, cz - 3, 0, { on: true });
      for (const [a, b] of [
        [-9, -4],
        [9, -4],
        [-9, 4],
        [9, 4]
      ])
        m.vec('lavicka', cx + a, cz + b, b > 0 ? PI : 0);
      const tz = Z + H - 8;
      for (let i = 0; i < 4; i++)
        m.vec(K.lampa === 'lucerna' || m.kraj === 'asie' || m.kraj === 'kavkaz' ? 'bazar' : 'stan', cx - 13 + i * 6, tz + 1, 0, { on: i % 2 === 0 });
      for (let i = 0; i < 3; i++) m.vec('stanek', cx - 12 + i * 7, tz - 4);
      m.vec('barel', cx - 9, tz - 6, 0, { on: true });
      m.vec('barel', cx + 9, tz - 5, 0, { on: true });
      for (const a of [-6, 0, 6]) m.misto(cx + a, tz - 2, 'trh');
      m.vec('tabule_cti', x0 + 4, z0 + 3);
      m.vec('budka', x0 + 2, z0 + 8);
      m.vec('kiosek', X + W - 6, Z + H - 8);
      m.vec('plakatovaci_sloup', X + W - 5, z0 + 5);
      m.vec('automat_voda', X + W - 9, z0 + 4);
      m.vec('kvas', cx + 14, cz + 2);
      for (const a of [-14, -5, 6, 15]) m.lampa(cx + a, z0 + 2, 0, r.ch(0.4));
      m.pas(r.pick(K.strom)[0], X + W - 2, z0, X + W - 2, Z + H - 14, 7, 0, { sance: 0.8 });
      spoj(m, L, q);
      m.poli(K.drob, zbytek(q, 20, 16), 5);
    }
  },
  skolni: {
    cs: 'U školy',
    min: [56, 44],
    d: [1, 2, 3],
    f(m, q, K) {
      const { X, Z, W, H } = R(q),
        r = m.r,
        // malé město má dvoupatrovou školu o pár třídách, velké dlouhou
        sir = m.vel < 2 ? 24 : m.vel > 2 && W > 64 ? 36 : 30,
        s = m.dum('skola', X + W - 4 - sir, Z + 3, 0, { sirka: sir, p: m.vel < 2 ? 2 : m.vel > 2 ? 3 : undefined }),
        k = m.dum('kotelna', X + 4, Z + 3, 0, { ruin: m.ruin * 0.6 }),
        zz = Z + H - 3;
      m.hlina(X + W - 30, Z + 22, X + W - 8, zz - 6, 160);
      m.vec('houpacka', X + W - 38, Z + 24);
      m.vec('kolotoc', X + W - 33, Z + 30);
      m.vec('piskoviste', X + W - 38, Z + 32);
      m.vec('stul_pingpong', X + W - 14, Z + 25);
      m.misto(X + W - 18, Z + 30, 'hriste');
      const n = Math.min(6, Math.floor((W - 42) / 3) + 3);
      for (let i = 0; i < n; i++) m.vec('garaz', X + 5 + i * 3, Z + H - 22, 0);
      if (H > 48) for (let i = 0; i < n; i++) m.vec('garaz', X + 5 + i * 3, Z + H - 8, PI);
      m.vec('barel', X + 9, Z + H - 15, 0, { on: true });
      m.misto(X + 12, Z + H - 14, 'garaze');
      m.plot('plot', X + W - 34, Z + 20, X + W - 3, zz, {
        dir: 0.2,
        mezery: [
          { s: 'N', a: X + W - 18, w: 24 },
          { s: 'S', a: X + W - 18, w: 6 }
        ]
      });
      m.pas('trubka', X + 20, Z + 9, X + 20, Z + H - 26, 4, PI / 2);
      spoj(m, [s, k], q);
      m.haldy(zbytek(q, 16), ['halda_uhli']);
      zaroste(m, zbytek(q, 16), K, 10, 5);
    }
  },
  nemocnicni: {
    cs: 'Nemocnice',
    min: [54, 44],
    d: [1, 2, 4],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        a = m.dum('nemocnice', X + W - 32, Z + 3, 0),
        b = W > 66 ? m.dum('poliklinika', X + 4, Z + 4, 0) : null,
        c = H > 50 ? m.dum('kotelna', X + 2, Z + 24, 1, { p: 1 }) : null;
      m.dlazba(X + W - 34, Z + 16, X + W - 2, Z + 22);
      m.vec('altan', cx + 2, Z + H - 14, 0, { on: r.ch(0.5) });
      m.vec('zigulik', X + W - 10, Z + 26, 0, { broken: true });
      m.vec('stan_voj', X + W - 14, Z + H - 14);
      m.vec('kontejner', X + W - 4, Z + 22, -PI / 2);
      for (let i = 0; i < 5; i++) m.vec('lavicka', cx - 10 + i * 7, Z + 28);
      m.vec('hrob', cx - 12, Z + H - 8);
      for (let i = 0; i < 8; i++) m.vec('hrob', X + 20 + (i % 4) * 2.4, Z + H - 12 + Math.floor(i / 4) * 3);
      m.misto(X + W - 18, Z + H - 8, 'ranni');
      m.misto(cx, Z + 32, 'park');
      m.lampa(X + W - 20, Z + 24, 0, true);
      m.lampa(cx - 6, Z + 30);
      spoj(m, [a, b, c], q);
      m.haldy(zbytek(q, 24), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 24), K, 16, 4);
    }
  },
  park: {
    cs: 'Park',
    min: [46, 40],
    d: [1, 1, 2],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        k = m.dum(r.pick(['kulturak', 'kino', 'lazne', 'gastronom'] as BK[]), X + 4, Z + 3, 0, { ruin: m.ruin * 0.8 });
      m.vec('ruske_kolo', X + W - 10, Z + 8, 0, { on: r.ch(0.3) });
      m.vec('jeviste', cx + 6, Z + 24);
      m.vec('altan', X + 10, cz + 8, 0, { on: true });
      m.vec('kolotoc', X + W - 12, cz + 3);
      if (!m.vec('letni_kino', X + W - 12, Z + H - 5, PI, { on: r.ch(0.35) })) m.vec('letni_kino', X + 9, Z + H - 5, PI, { on: r.ch(0.35) });
      m.vec('stul_pingpong', X + 14, cz + 11);
      m.vec('houpacka', X + W - 18, cz + 6);
      m.vec('raketa', X + W - 24, cz + 10);
      m.dlazba(cx - 1.5, Z + 18, cx + 1.5, Z + H - 1);
      m.dlazba(X + 4, cz + 2, X + W - 4, cz + 4.6);
      for (let i = 0; i < 6; i++) m.vec('lavicka', X + 8 + i * ((W - 14) / 5), cz + 0.5);
      for (let i = 0; i < 4; i++) m.lampa(X + 12 + i * ((W - 20) / 3), cz + 6, 0, r.ch(0.3));
      m.vec('stanek_melouny', cx + 6, cz + 12, 0, m.E.obd === 0 ? { txt: 'zima' } : { on: true });
      m.misto(cx, cz + 9, 'park');
      m.misto(X + 12, cz + 13, 'park');
      spoj(m, [k], q);
      zaroste(m, zbytek(q, 16), K, 26, 4);
    }
  },
  nadrazni: {
    cs: 'Nádraží',
    min: [54, 42],
    d: [1, 2, 2],
    f(m, q, K) {
      const { X, Z, W, H } = R(q),
        r = m.r,
        a = m.dum('nadrazi', X + r.int(5, 12), Z + 4, 0, { ruin: m.ruin * 0.8 }),
        s = W > 64 ? m.dum('sklad', X + W - 27, Z + 4, 0) : null,
        k1 = Z + H - 13,
        k2 = Z + H - 6,
        xa = X < 14 ? 0 : X,
        xb = X + W > m.w - 14 ? m.w : X + W;
      m.dlazba(X + 3, Z + 18, X + W - 3, k1 - 3);
      m.kolej(xa, k1, xb, k1);
      m.kolej(xa, k2, xb, k2);
      let x = X + r.int(2, 8);
      for (const k of r.shuf(['lokomotiva', 'vagon_nakladni', 'vagon_osobni', 'vagon_cisterna', 'vagon_nakladni', 'vagon_osobni'])) {
        if (x > X + W - 14) break;
        const z = r.ch(0.6) ? k1 : k2;
        if (m.vec(k, x + 7, z, 0, { free: false, on: r.ch(0.25) })) x += 15 + r.int(0, 5);
        else x += 5;
      }
      for (let i = 0; i < 4; i++) m.vec('lavicka', X + 10 + i * 11, k1 - 5);
      for (let i = 0; i < 4; i++) m.lampa(X + 8 + i * 13, k1 - 4, 0, r.ch(0.35));
      m.vec('hodiny_ulice', X + 32, Z + 20, 0, { on: true });
      m.vec('kiosek', X + W - 34, Z + 21);
      m.vec('barel', X + 24, k1 - 7, 0, { on: true });
      m.misto(X + 26, k1 - 6, 'nadrazi');
      m.misto(X + W - 14, k1 - 6, 'nadrazi');
      spoj(m, [a, s], { ...q, z1: k1 - 1 });
      m.haldy({ ...q, z0: Z + 14, z1: k1 - 2 }, ['halda_uhli']);
      m.poli(K.drob, { ...q, z0: Z + 18, z1: k1 - 3 }, 7);
      m.poli(K.strom, { ...q, z0: Z + 16, z1: k1 - 3 }, 4, { ry: () => r.f(0, 6) });
    }
  },
  // ——— výroba ———
  tovarni: {
    cs: 'Továrny',
    min: [58, 46],
    d: [2, 3, 3],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        a = m.dum('tovarna', X + 4, Z + 3, 0),
        b = W > 66 ? m.dum('sklad', X + W - 26, Z + 4, 0) : null,
        c = m.dum(r.pick(['kotelna', 'sklad'] as BK[]), X + 3, Z + 24, 1);
      m.hlina(X + 2, Z + 18, X + W - 2, Z + H - 2, 150);
      m.sp.rect(X + 20, Z + 20, X + W - 3, Z + 27, 0, 220, 0.6);
      for (let i = 0; i < 4; i++)
        m.vec(r.pick(['kontejnery', 'cisterna', 'bedna', 'panely_hromada']), cx + r.f(-8, 20), Z + H - 10 + r.f(-3, 3), r.ch(0.5) ? PI / 2 : 0);
      m.vec('bmp', X + W - 10, Z + 30, PI / 2);
      m.pas('trubka', X + 18, Z + H - 5, X + W - 6, Z + H - 5, 4, 0, { sance: 0.85 });
      m.vec('trubka_brana', cx, Z + 34, PI / 2);
      m.vec('trafostanice', X + W - 6, Z + H - 14);
      m.vec('barel', cx - 2, Z + 30, 0, { on: true });
      m.misto(cx, Z + 32, 'tovarna');
      m.misto(X + W - 14, Z + H - 12, 'tovarna');
      m.lampa(cx + 12, Z + 28, 0, true);
      spoj(m, [a, b, c], q);
      m.haldy(zbytek(q, 20, 18), ['halda_srot', 'halda_uhli']);
      m.poli([...K.drob, ['pneu', 3], ['sut', 3]], zbytek(q, 18), 12);
      m.poli(K.strom, zbytek(q, 20), 3, { ry: () => r.f(0, 6) });
    }
  },
  garaze: {
    cs: 'Garážová kolonie',
    min: [40, 36],
    d: [1, 1, 1],
    f(m, q, K) {
      const { X, Z, W, H } = R(q),
        r = m.r,
        d = m.dum(r.pick(['sklad', 'kotelna', 'benzinka'] as BK[]), X + W - 27, Z + 2, 0),
        n = Math.floor((W - 6) / 3);
      kVchodu(m, d, [X + W * 0.5, Z + H - 3]);
      let i = 0;
      for (let z = Z + 5; z < Z + H - 6; z += 14, i++) {
        const mez = r.int(3, n - 4);
        for (let j = 0; j < n; j++) if (Math.abs(j - mez) > 1) m.vec('garaz', X + 4 + j * 3, z, i % 2 ? PI : 0, { broken: r.ch(0.25) });
        m.hlina(X + 2, z + 4, X + W - 2, z + 10, 210);
        m.vec(r.pick(['zigulik', 'vrak', 'traktor']), X + r.f(8, W - 8), z + 7, r.ch(0.5) ? PI / 2 : 0);
        m.vec('barel', X + r.f(8, W - 8), z + 6, 0, { on: r.ch(0.6) });
        m.misto(X + r.f(8, W - 8), z + 7, 'garaze');
      }
      m.haldy(q, ['halda_srot', 'halda_srot']);
      m.poli([...K.drob, ['pneu', 6]], q, 10);
      m.poli('ker', q, 5);
    }
  },
  vojenska: {
    cs: 'Vojenský prostor',
    min: [58, 46],
    d: [2, 3, 3],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        a = m.dum('kasarna', X + 10, Z + 6, 0, { ruin: m.ruin * 0.8 }),
        b = W > 72 ? m.dum('sklad', X + W - 30, Z + 7, 0) : null,
        bunk = m.dum('bunkr', X + W - 14, Z + H - 20, 0);
      m.plot(K.plotV, X + 2, Z + 3, X + W - 2, Z + H - 3, { dir: 0.05, mezery: [{ s: 'S', a: cx, w: 8 }] });
      m.vec('zavora', cx, Z + H - 3);
      m.vec('hlidkova_vez', X + 5, Z + H - 7, 0, { on: true });
      m.vec('hlidkova_vez', X + W - 5, Z + 7, 0, { on: r.ch(0.6) });
      m.vec('bmp', X + 12, Z + 28, PI / 2);
      m.vec('bmp', X + 18, Z + 28, PI / 2, { broken: true });
      m.vec('stan_voj', X + 28, Z + H - 14);
      m.vec('hnizdo', cx - 9, Z + H - 8);
      m.vec('hnizdo', cx + 9, Z + H - 8);
      m.vec('radar', X + W - 9, Z + 26);
      if (W > 76) m.vec('vrtulnik', cx + 4, Z + 32);
      for (let i = 0; i < 4; i++) m.vec('jezek', cx - 5 + i * 3.4, Z + H - 1);
      m.dlazba(X + 24, Z + 21, X + W - 18, Z + 34, 200);
      m.misto(cx, Z + H - 9, 'vojaci');
      m.misto(X + 24, Z + 30, 'vojaci');
      m.misto(X + W - 18, Z + 28, 'vojaci');
      spoj(m, [a, b, bunk], q);
      m.haldy(zbytek(q, 22), ['halda_srot']);
      m.poli(
        [
          ['bedna', 4],
          ['pytle', 5],
          ['drat_ostnaty', 5],
          ['pneu', 2]
        ],
        zbytek(q, 22),
        10
      );
    }
  },
  zricenina: {
    cs: 'Zřícenina',
    min: [54, 44],
    d: [1, 2, 3],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        k = r.w(K.byt as Record<string, number>) as BK,
        kk = k === 'drevak' ? 'p5' : k === 'vez' ? 'p9' : k,
        n = Math.max(2, Math.min(4, Math.floor((W - 8) / DOMY[kk].L))),
        p = r.int(...DOMY[kk].p),
        top = r.shuf([p, p, Math.ceil(p * 0.5), Math.ceil(p * 0.25)]).slice(0, n),
        a = m.dum(kk, X + 4, Z + 3, 0, { n, p, top, ruin: 0.85 });
      if (H > 48) m.dum('p5', X + 3, Z + 24, 1, { n: 1, ruin: 0.7 });
      for (let i = 0; i < 5; i++) m.vec('sut_velka', cx - 4 + i * 5 + r.f(-1, 1), Z + 18 + r.f(0, 3), (r.int(0, 3) * PI) / 2);
      m.vec(r.pick(['vrtulnik', 'vrtulnik', 'bmp']), cx + 6, cz + 9);
      m.misto(cx - 2, cz + 13, 'vrtulnik');
      m.krater(cx - 8, cz + 4, 6);
      m.krater(X + W - 12, cz, 5);
      m.krater(X + 22, Z + H - 8, 4);
      m.vec('bmp', X + W - 6, Z + H - 8, PI / 2);
      for (let i = 0; i < 5; i++) m.vec('jezek', cx - 4 + i * 3, Z + H - 2);
      m.vec('hnizdo', cx - 12, Z + H - 5);
      m.kolem('panel_lezi', cx, cz, 18, 6);
      m.kolem('sut', cx, cz, 26, 16);
      m.haldy(zbytek(q, 18), ['halda_ruina', 'halda_srot']);
      m.poli(K.strom, zbytek(q, 20), 5, { broken: true });
      spoj(m, [a], q);
    }
  },
  // ——— jen někde ———
  metro_ct: {
    cs: 'U metra',
    min: [56, 46],
    d: [2, 3, 4],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        L: (Bld | null)[] = [...m.rada(['stalinka'], X + 16, X + W - 2, Z + 2, { n: [1, 2] })];
      if (H > 52) L.push(m.dum('stalinka', X + 2, Z + 18, 1, { n: Math.max(1, Math.floor((H - 24) / 20)) }));
      const me = m.dum('metro', cx + 2, cz + 2, 0, { ruin: m.ruin * 0.5 });
      m.dlazba(X + 16, Z + 17, X + W - 2, Z + H - 2);
      m.vec('hodiny_ulice', cx - 3, cz + 12, 0, { on: true });
      m.vec('poutac', X + W - 8, cz + 6, 0, { on: true });
      m.vec('plakatovaci_sloup', cx + 17, cz + 12);
      m.tramvaj(cx - 4, Z + H - 4, X, X + W, false, { on: r.ch(0.4) });
      m.vec('kiosek', X + W - 6, cz + 12);
      m.vec('barel', cx - 6, cz + 8, 0, { on: true });
      m.misto(cx - 8, cz + 9, 'metro');
      m.misto(X + W - 12, cz + 11, 'trh');
      m.lampa(cx - 10, cz + 2, 0, true);
      m.lampa(cx + 17, cz + 1);
      spoj(m, [...L, me], q);
      m.haldy(zbytek(q, 20, 18), [r.pick(K.haldy)]);
      m.poli(K.drob, zbytek(q, 20, 16), 6);
      m.poli(K.strom, zbytek(q, 20, 16), 6, { ry: () => r.f(0, 6) });
    }
  },
  krater_ct: {
    cs: 'Kráter',
    min: [50, 40],
    d: [1, 2, 2],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r;
      m.vec('krater', cx + 4, cz + 2, 0, { on: true });
      m.sp.blob(cx + 4, cz + 2, 20, 3, 255);
      m.sp.blob(cx + 4, cz + 2, 28, 1, 240);
      const a = m.dum(r.pick(['stalinka', 'p5'] as BK[]), X + 3, Z + 2, 0, { n: 2, ruin: 0.92, p: 5, top: [5, 2] }),
        b = m.dum('laborator', X + W - 29, Z + 2, 0, { ruin: 0.8 });
      m.vec('cedule_zareni', cx - 8, cz + 10);
      m.vec('cedule_zareni', cx + 16, cz + 9);
      m.vec('cedule_zareni', cx + 14, cz - 9);
      m.vec('bmp', X + 8, Z + H - 8);
      m.kolem('sut', cx, cz, 26, 18);
      m.kolem('panel_lezi', cx, cz, 24, 5);
      m.misto(cx - 11, cz + 12, 'krater');
      m.misto(X + W - 10, cz + 12, 'krater');
      m.haldy(zbytek(q, 16), ['halda_ruina', 'halda_ruina']);
      spoj(m, [a, b], q);
      m.poli(K.strom, zbytek(q, 16), 5, { broken: true });
      void H;
    }
  },
  dulni: {
    cs: 'Šachta',
    min: [56, 46],
    d: [2, 3, 3],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r;
      m.hlina(X + 2, Z + 2, X + W - 2, Z + H - 2, 130);
      m.vec('tezni_vez', X + 12, Z + 8, 0, { on: true });
      const a = m.dum('dul', X + 20, Z + 5, 0),
        b = m.dum(r.pick(['sklad', 'kotelna'] as BK[]), X + W - 27, Z + 5, 0),
        c = m.dum('drevak', X + 3, Z + 26, 1, { n: Math.max(1, Math.floor((H - 30) / 16)) });
      m.vec('halda', X + W - 12, cz + 9);
      // vlečka vede v kuse; vozíky na ní stojí po skupinkách, jak je kdo nechal
      {
        const a = r.int(0, 2),
          b = a + r.int(3, 4);
        m.vlecka(cx - 14, cz - 2, 9, [a, a + 1, b, b + 1, ...(r.ch(0.5) ? [8] : [])]);
      }
      m.kolej(X + 14, cz + 1, X + W - 18, cz + 1);
      m.vec('kontejner', cx, cz + 6);
      m.vec('trafostanice', X + W - 6, Z + 24);
      m.vec('barel', cx - 6, cz + 6, 0, { on: true });
      m.misto(cx - 4, cz + 7, 'dul');
      m.misto(cx + 8, cz + 12, 'dul');
      m.lampa(cx - 10, cz - 4, 0, true);
      m.lampa(cx + 8, cz - 4, 0, r.ch(0.4));
      spoj(m, [a, b, c], q);
      m.haldy(zbytek(q, 18, 14), ['halda_uhli', 'halda_uhli', 'halda_srot']);
      m.poli([...K.drob, ['sudy_nafty', 3], ['klady', 2]], zbytek(q, 20, 14), 8);
      m.poli(K.strom, zbytek(q, 20), 3, { ry: () => r.f(0, 6) });
    }
  },
  hutni: {
    cs: 'Hutě',
    min: [58, 48],
    d: [2, 2, 2],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r;
      m.hlina(X + 2, Z + 2, X + W - 2, Z + H - 2, 170);
      m.vec('vysoka_pec', X + W - 10, Z + 9, 0, { on: true });
      const a = m.dum('tovarna', X + 4, Z + 4, 0),
        b = m.dum('kotelna', X + 3, Z + 24, 1);
      m.vec('panev', cx + 4, cz + 2, 0, { on: true });
      m.vec('panev', cx + 14, cz + 4, 0, { on: r.ch(0.6) });
      for (let i = 0; i < 6; i++) m.vec('ingoty', cx - 8 + (i % 3) * 4, cz + 8 + Math.floor(i / 3) * 3, 0, { on: i < 2 });
      m.pas('trubka', X + 20, Z + 22, X + W - 16, Z + 22, 4);
      m.vec('trubka_brana', X + W - 16, Z + 30, PI / 2);
      m.kolej(X + 16, Z + H - 5, X + W < m.w - 14 ? X + W : m.w, Z + H - 5);
      m.vec('vagon_nakladni', cx + 6, Z + H - 5);
      m.vlecka(cx - 14, Z + H - 8, 5, [1, r.int(2, 3)]);
      m.vec('barel', cx - 2, cz + 2, 0, { on: true });
      m.misto(cx, cz + 4, 'tovarna');
      m.misto(X + W - 14, cz + 2, 'tovarna');
      spoj(m, [a, b], { ...q, z1: Z + H - 8 });
      m.haldy(zbytek(q, 20, 16), ['halda_srot', 'halda_uhli', 'halda_srot']);
      m.poli([...K.drob, ['sut', 4], ['ingoty', 2]], zbytek(q, 20, 14), 9);
    }
  },
  ropna: {
    cs: 'Naftové pole',
    min: [50, 42],
    d: [1, 2, 2],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r;
      m.hlina(X + 2, Z + 2, X + W - 2, Z + H - 2, 170);
      m.vec('horak', X + 8, Z + 8, 0, { on: true });
      m.vec('horak', X + W - 8, Z + 12, 0, { on: r.ch(0.6) });
      const a = m.dum('tovarna', X + 14, Z + 4, 0) || m.dum('sklad', X + 14, Z + 4, 0),
        a2 = m.dum('drevak', X + 4, Z + H - 22, 1, { n: 1 });
      for (let i = 0; i < 4; i++) m.vec('pumpa', X + 12 + (i % 2) * 14 + r.f(0, 3), Z + 27 + Math.floor(i / 2) * 11, 0, { on: i === 0 });
      for (let i = 0; i < 3; i++) m.vec('cisterna', X + W - 8 - i * 5.5, cz + 4);
      m.pas('ropovod', X + 6, Z + H - 5, X + W - 6, Z + H - 5, 4, 0, { sance: 0.9 });
      m.pas('ropovod', X + W - 26, Z + 22, X + W - 26, cz + 8, 4, PI / 2, { sance: 0.9 });
      for (let i = 0; i < 5; i++) m.vec('chodnik_prkna', X + 14 + i * 5, cz + 1);
      m.vec('barel', cx, cz + 4, 0, { on: true });
      m.misto(cx + 2, cz + 5, 'ropa');
      m.misto(X + W - 16, cz + 11, 'ropa');
      spoj(m, [a, a2], q);
      m.haldy(zbytek(q, 20), ['halda_srot', 'halda_uhli']);
      m.poli(
        [
          ['sudy_ropy', 6],
          ['sudy_nafty', 3],
          ['trubka', 2],
          ['pneu', 3]
        ],
        zbytek(q, 20),
        10
      );
      void K;
    }
  },
  pily: {
    cs: 'Pila',
    min: [48, 42],
    d: [2, 3, 5],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        a = m.dum('stodola', X + 5, Z + 5, 0),
        L = [a, m.dum(K.chalupy, X + 30, Z + 6, 0), m.dum(K.chalupy, X + 44, Z + 5, 0)];
      m.hlina(X + 4, Z + 17, X + W - 6, Z + H - 6, 190);
      m.vec('pila_okruzni', cx - 6, cz + 1);
      m.vec('pila_okruzni', cx + 4, cz + 3);
      for (let i = 0; i < 6; i++) m.vec('klady', X + 10 + (i % 3) * 7, Z + H - 14 + Math.floor(i / 3) * 5);
      m.vec('ruina_domu', X + W - 10, cz + 8);
      m.vec('barel', cx + 9, cz + 2, 0, { on: true });
      m.misto(cx + 10, cz + 5, 'pila');
      m.kolem('parez', cx, cz + 6, 26, 9);
      m.kolem('smrk', X + W - 8, Z + 12, 9, 6, { ry: () => r.f(0, 6) });
      spoj(m, L, q);
      m.haldy(zbytek(q, 18), ['halda_srot']);
      zaroste(m, zbytek(q, 14), K, 14, 6);
    }
  },
  hraze: {
    cs: 'U přehrady',
    min: [54, 44],
    d: [2, 2, 3],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        a = m.dum('elektrarna', X + 4, Z + 4, 0, { name: 'ГЭС' }),
        r = m.r;
      m.vec('hraz', X + W - 12, Z + 6, 0, { on: true });
      m.voda(X + W - 21, Z + 10, X + W - 2, Z + 24, m.E.led ?? false);
      for (let i = 0; i < 3; i++) m.vec('transformator', X + 8 + i * 4, Z + 24);
      m.vec('stozar_vn', X + 26, Z + 26);
      m.vec('stozar_vn', X + 26, Z + H - 10);
      m.vec('trafostanice', X + 6, Z + 32);
      const b = m.dum('drevak', cx - 6, Z + H - 15, 0, { n: 2 });
      m.misto(cx + 4, cz + 2, 'tovarna');
      m.vec('barel', cx + 2, cz + 1, 0, { on: true });
      m.lampa(cx, cz - 4, 0, true);
      spoj(m, [a, b], q);
      m.haldy(zbytek(q, 26), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 26), K, 16, 5);
    }
  },
  ledova: {
    cs: 'Dům na kůlech',
    min: [54, 44],
    d: [2, 3, 5],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        L: (Bld | null)[] = [...m.rada(['p5'], X + 4, X + W - 2, Z + 3, { n: [2, 3] })];
      L.push(...m.rada(['drevak'], X + 6, X + W - 4, Z + H - 14, { n: [1, 2] }));
      m.pas('teplovod', X + 4, cz - 2, X + W - 4, cz - 2, 4, 0, { sance: 0.92 });
      m.vec('teplovod_brana', cx, cz + 1, 0);
      m.vec('kly', cx + 10, cz + 4, 0, { on: true });
      for (let i = 0; i < 4; i++) m.vec('ledove_bloky', X + 10 + i * 5, cz + 4);
      m.vec('sobi_sane', cx - 10, cz + 6);
      m.vec('sobi_sane', cx + 20, cz + 5);
      m.vec('barel', cx + 2, cz + 5, 0, { on: true });
      m.misto(cx + 4, cz + 6, 'barel');
      m.misto(X + 12, cz + 7, 'ves');
      m.lampa(cx - 12, cz + 2, 0, true);
      spoj(m, L, q);
      m.haldy(zbytek(q, 18), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 18), K, 8, 6);
    }
  },
  pristav: {
    cs: 'Přístav',
    min: [56, 42],
    d: [2, 3, 3],
    f(m, q, K) {
      const { X, Z, W, H, cx } = R(q),
        r = m.r,
        a = m.dum('sklad', X + 4, Z + 4, 0),
        druhy = r.pick(['sklad', 'drevak', 'tovarna'] as BK[]),
        lod = () => m.dum('lod', X + W - 30, Z + H - 14, 0),
        // když zbývá poslední dům, má přednost loď, do které se dá vlézt, před druhým stejným skladem
        l0 = druhy === 'sklad' && m.kvota === 1 ? lod() : null,
        b = m.dum(druhy, X + 32, Z + 4, 0),
        l = l0 || lod();
      m.dlazba(X + 2, Z + 18, X + W - 2, Z + H - 1, 210);
      // první jeřáb stojí na hraně a výložník má nad vodou, druhý slouží bednám
      if (!m.vec('jerab', X + 9, Z + H - 4, q.voda === 'J' ? PI : 0, { on: true })) m.vec('jerab', X + 9, Z + H - 8, 0, { on: true });
      m.vec('jerab', X + 24, Z + H - 8, 0, { on: r.ch(0.4) });
      for (let i = 0; i < 6; i++) m.vec('kontejnery', X + 8 + (i % 4) * 7.5 + r.f(0, 1), Z + 21 + Math.floor(i / 4) * 5, 0);
      m.vec('site', cx + 12, Z + 22);
      m.vec('site', cx + 16, Z + 22);
      m.vec('lodka', X + W - 8, Z + 24, PI / 2);
      m.vec('susak_ryb', X + W - 14, Z + 24);
      // maják má být vidět z moře: když je u domů plno, stoupne si na hranu nábřeží
      for (const [x, z] of [
        [X + W - 5, Z + 8],
        [X + W - 4, Z + H - 4],
        [X + 36, Z + H - 4],
        [X + 4, Z + H - 15],
        [X + W - 4, Z + H - 18],
        [cx + 2, Z + H - 5]
      ])
        if (m.vec('majak', x, z, 0, { on: true })) break;
      m.vec('barel', cx + 4, Z + 26, 0, { on: true });
      m.misto(cx + 6, Z + 27, 'pristav');
      m.misto(X + W - 18, Z + 27, 'pristav');
      m.lampa(cx, Z + 20, 0, true);
      spoj(m, [a, b, l], q);
      m.haldy(zbytek(q, 18), ['halda_srot']);
      m.poli([...K.drob, ['bedna', 5], ['sudy_nafty', 3], ['pneu', 2]], zbytek(q, 18), 11);
      void H;
    }
  },
  obilna: {
    cs: 'U sila',
    min: [52, 42],
    d: [2, 3, 4],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r;
      m.vec('silo', X + 10, Z + 6, 0, { on: true });
      const a = m.dum('stodola', X + 22, Z + 4, 0),
        b = m.dum('stodola', X + 46, Z + 5, 0),
        c = m.dum(K.chalupy, X + 4, Z + H - 14, 0);
      m.hlina(X + 4, Z + 16, X + W - 4, cz + 4, 210);
      m.vec('traktor', cx, cz - 2);
      m.vec('traktor', cx + 9, cz + 1, PI / 2, { broken: true });
      for (let i = 0; i < 5; i++) m.vec('pytle_obili', X + 14 + i * 3, cz + 1);
      m.vec('mlyn_vetrny', X + W - 6, Z + 24);
      for (let i = 0; i < 3; i++) m.vec('stoh', X + 22 + i * 7, Z + H - 8);
      for (let i = 0; i < 4; i++) m.vec(r.pick(['kukurice', 'slunecnice']), X + W - 24 + i * 5, Z + H - 5);
      m.misto(cx - 4, cz + 4, 'kolchoz');
      m.vec('barel', cx - 6, cz + 5, 0, { on: true });
      spoj(m, [a, b, c], q);
      m.haldy(zbytek(q, 18), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 16), K, 10, 6);
    }
  },
  zona: {
    cs: 'Zóna',
    min: [56, 46],
    d: [1, 2, 3],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r;
      m.vec('chladici_vez', X + 10, Z + 10, 0, { on: true });
      const a = m.dum('elektrarna', X + 22, Z + 4, 0, { name: 'АЭС' }),
        b = H > 54 ? m.dum('p5', X + 4, Z + H - 14, 0, { n: 2, ruin: 0.75 }) : null;
      objevZony(m, X + W - 12, cz + 6);
      for (const [x, z] of [
        [cx - 14, cz],
        [cx + 4, cz + 12],
        [X + W - 8, Z + 24]
      ])
        m.vec('cedule_zareni', x, z);
      m.vec('stozar_vn', X + W - 6, Z + 6);
      for (let i = 0; i < 3; i++) m.vec('transformator', X + W - 14 + i * 3, Z + 20);
      m.vec('trolejbus', cx - 2, Z + H - 5);
      m.vec('bmp', cx + 14, cz + 2, PI / 2);
      m.krater(cx - 6, cz + 6, 6);
      m.misto(cx + 6, cz + 4, 'zona');
      m.misto(X + W - 20, cz + 12, 'zona');
      spoj(m, [a, b], q);
      m.haldy(zbytek(q, 22), ['halda_ruina', 'halda_srot']);
      zaroste(m, zbytek(q, 20), K, 16, 5);
    }
  },
  kosmicka: {
    cs: 'Raketový polygon',
    jm: m => (m.tags.has('vesmir') ? 'Raketový polygon' : 'Pátrací základna'),
    min: [56, 46],
    d: [2, 2, 2],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r;
      m.dlazba(X + 2, Z + 2, X + 22, Z + 20, 230);
      // odkud se létalo, tam stojí rampa. Jinde na stepi se jen hledalo, co spadlo zpátky
      if (m.tags.has('vesmir')) m.vec('rampa', X + 11, Z + 10, 0, { txt: 'bez' });
      else {
        m.vec('vrtulnik', X + 10, Z + 8, 0, { broken: r.ch(0.6) });
        m.vec('stan_voj', X + 5, Z + 16, 0, { on: true });
        m.vec('radar', X + 17, Z + 16, 0, { on: true });
        m.vec('vetrnik', X + 21, Z + 4, 0, { on: true });
        m.misto(X + 11, Z + 16, 'letiste');
      }
      const a = m.dum('hangar', X + 26, Z + 4, 0),
        b = m.dum('laborator', X + W - 30, Z + H - 15, 0);
      m.vec('antena_talir', X + W - 7, Z + 8, 0, { on: true });
      if (m.tags.has('vesmir')) m.vec('antena_talir', X + W - 7, Z + 18);
      m.vec('stupen_rakety', cx - 8, cz + 3);
      m.vec('stupen_rakety', X + 10, Z + H - 8, PI / 2);
      m.vec('cisterna', X + 6, Z + 26);
      m.vec('cisterna', X + 12, Z + 26);
      m.sp.rect(X + 24, Z + 20, X + W - 2, Z + 27, 0, 230, 0.5);
      m.vec('zavora', cx + 6, cz + 2);
      m.vec('jurta', X + 24, Z + H - 7, 0, { on: true });
      m.misto(cx, cz + 6, 'vojaci');
      m.misto(X + 28, Z + H - 5, 'ves');
      m.vec('barel', cx - 1, cz + 7, 0, { on: true });
      spoj(m, [a, b], q);
      m.haldy(zbytek(q, 24), ['halda_srot', 'halda_srot']);
      m.poli(K.drob, zbytek(q, 20), 8);
      void H;
      void r;
    }
  },
  medresova: {
    cs: 'Staré medíny',
    min: [54, 44],
    d: [3, 5, 7],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        a = m.dum('medresa', X + 6, Z + 3, 0, { ruin: m.ruin * 0.5 });
      m.vec('minaret', X + 31, Z + 6, 0, { on: true });
      m.dlazba(X + 3, Z + 17, X + W - 3, cz + 6, 220);
      const L = [a, m.dum(K.chalupy, X + W - 24, Z + 4, 0), m.dum(K.chalupy, X + W - 12, Z + 5, 0)];
      for (let i = 0; i < 6; i++) m.vec('bazar', X + 10 + i * 6, cz + 2 + (i % 2) * 5, 0, { on: i % 2 === 0 });
      m.vec('koberce', X + 8, cz + 9);
      m.vec('koberce', X + 13, cz + 9);
      m.vec('dzbany', cx + 8, cz + 11);
      m.vec('cajovna', X + W - 8, cz + 4, 0, { on: true });
      m.vec('velbloud', cx + 14, cz + 9);
      m.vec('kasna', cx - 2, Z + 21);
      for (const x of [cx - 10, cx - 2, cx + 6]) m.misto(x, cz + 5, 'trh');
      m.misto(X + W - 11, cz + 8, 'bazar');
      for (let i = 0; i < 3; i++) L.push(m.dum(K.chalupy, X + 6 + i * 15, Z + H - 11, 0));
      m.lampa(cx + 2, cz - 3, 0, true);
      spoj(m, L, q);
      m.haldy(zbytek(q, 24), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 18), K, 7, 6);
    }
  },
  horska: {
    cs: 'Horské uličky',
    min: [54, 44],
    d: [3, 5, 7],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r;
      m.vec('vez_svan', X + 5, Z + 5, 0, { on: true });
      m.vec('vez_svan', X + W - 6, Z + 20, 0, { on: r.ch(0.5) });
      m.vec('lanovka', X + W - 8, Z + 6, 0, { on: true });
      const L: (Bld | null)[] = [];
      for (let i = 0; i < 3; i++) L.push(m.dum(K.chalupy, X + 12 + i * 14, Z + 4 + (i % 2) * 5, 0));
      for (let i = 0; i < 3; i++) L.push(m.dum(K.chalupy, X + 6 + i * 16, Z + H - 13 + (i % 2) * 2, 0));
      m.dlazba(X + 3, Z + 18, X + W - 10, cz + 5, 190);
      m.vec('stul_hostina', cx, cz, 0, { on: true });
      m.vec('stul_hostina', cx + 7, cz + 2, 0, { on: true });
      m.vec('pec_tone', cx - 6, cz - 2, 0, { on: true });
      m.vec('sudy_vino', cx - 9, cz + 2);
      for (let i = 0; i < 8; i++) m.vec('zidka_kamen', X + 8 + i * 5, cz + 7 + (i % 3), 0);
      for (let i = 0; i < 3; i++) m.vec('vinice', X + W - 22 + (i % 2) * 4, Z + H - 14 + i * 3);
      m.kolem('skala', cx, Z + 12, W / 2 - 2, 4);
      m.misto(cx + 3, cz + 4, 'hostina');
      m.misto(cx - 12, cz + 4, 'ves');
      spoj(m, L, q);
      m.haldy(zbytek(q, 18), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 16), K, 12, 5);
    }
  },
  kostelni: {
    cs: 'U kostela',
    min: [46, 40],
    d: [1, 3, 4],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        a = m.dum('kostel', cx - 6, Z + 3, 0, { ruin: m.ruin * 0.5 }),
        L = [a, m.dum(K.chalupy, X + 4, Z + 6, 0), m.dum(K.chalupy, X + W - 14, Z + 6, 0)];
      m.dlazba(cx - 4, Z + 20, cx + 4, Z + H - 2, 210);
      for (let i = 0; i < 18; i++) m.vec('hrob', X + W - 22 + (i % 6) * 3 + r.f(-0.4, 0.4), cz + 3 + Math.floor(i / 6) * 4);
      m.plot(K.plot, X + W - 25, cz, X + W - 2, cz + 14, { dir: 0.2, mezery: [{ s: 'W', a: cz + 7, w: 5 }] });
      m.vec('lavicka', cx - 6, cz + 3);
      m.vec('lucerna', cx + 5, Z + 23, 0, { on: true });
      m.vec('lucerna', cx - 5, Z + 23, 0, { on: true });
      m.vec('studna', X + 12, cz + 6);
      m.misto(cx, Z + 26, 'kostel');
      m.misto(X + W - 13, cz + 10, 'hroby');
      spoj(m, L, q);
      m.haldy(q, [r.pick(K.haldy)]);
      zaroste(m, q, K, 14, 4);
    }
  },
  lazenska: {
    cs: 'Lázně',
    min: [54, 44],
    d: [1, 1, 2],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        a = m.dum('lazne', cx - 13, Z + 3, 0, { ruin: m.ruin * 0.8 });
      m.dlazba(cx - 14, Z + 17, cx + 14, Z + 22);
      m.dlazba(cx - 2, Z + 20, cx + 2, Z + H - 1);
      m.vec('kasna', cx, cz + 2);
      m.vec('altan', X + 8, cz + 4, 0, { on: true });
      m.vec('altan', X + W - 8, cz + 4, 0, { on: r.ch(0.5) });
      m.pas(K.strom[0][0], cx - 8, Z + 24, cx - 8, Z + H - 4, 6);
      m.pas(K.strom[0][0], cx + 8, Z + 24, cx + 8, Z + H - 4, 6);
      for (let i = 0; i < 4; i++) m.vec('lavicka', cx - 12 + i * 8, cz + 7);
      m.vec('stanek_melouny', cx + 14, cz + 10, 0, m.E.obd === 0 ? { txt: 'zima' } : { on: true });
      m.misto(cx + 4, cz + 9, 'park');
      m.misto(X + 10, cz + 9, 'park');
      m.lampa(cx - 5, Z + 24, 0, true);
      m.lampa(cx + 5, Z + 24, 0, true);
      spoj(m, [a], q);
      m.haldy(zbytek(q, 20), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 18), K, 20, 4);
    }
  },
  vedecka: {
    cs: 'Ústav',
    min: [54, 44],
    d: [1, 2, 3],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        a = m.dum('laborator', X + 5, Z + 4, 0, { ruin: m.ruin * 0.7 }),
        b = W > 64 ? m.dum('kulturak', X + W - 30, Z + 4, 0, { ruin: m.ruin * 0.8 }) : null;
      m.vec('antena_talir', X + 7, cz + 6, 0, { on: true });
      m.vec('antena_talir', X + 16, cz + 9);
      m.vec('pomnik_raketa', cx + 4, cz + 3, 0, { on: true });
      m.dlazba(X + 4, Z + 17, X + W - 4, Z + 23);
      m.vec('tabule_cti', cx - 6, Z + 24);
      m.vec('hodiny_ulice', cx + 10, Z + 24, 0, { on: true });
      m.vec('trafostanice', X + W - 6, Z + H - 8);
      m.misto(cx + 2, cz + 9, 'ustav');
      m.misto(X + W - 14, cz + 8, 'park');
      m.lampa(cx, Z + 25, 0, true);
      spoj(m, [a, b], q);
      m.haldy(zbytek(q, 24), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 22), K, 18, 4);
      void H;
    }
  },
  vezenska: {
    cs: 'Věznice',
    min: [54, 44],
    d: [1, 2, 2],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        a = m.dum('veznice', X + 8, Z + 5, 0),
        b = W > 70 ? m.dum('drevak', X + W - 26, Z + 6, 0, { n: 1 }) : null;
      m.plot(K.plotV, X + 3, Z + 2, X + W - 3, Z + H - 4, { dir: 0.02, mezery: [{ s: 'S', a: cx, w: 7 }] });
      m.vec('hlidkova_vez', X + 6, Z + H - 8, 0, { on: true });
      m.vec('hlidkova_vez', X + W - 6, Z + H - 8, 0, { on: true });
      m.vec('hlidkova_vez', X + W - 6, Z + 6);
      m.vec('zavora', cx + 1, Z + H - 3);
      m.hlina(X + 6, Z + 20, X + W - 6, Z + H - 7, 200);
      for (let i = 0; i < 3; i++) m.vec('klady', X + 14 + i * 7, cz + 4);
      m.pas('drat_ostnaty', X + 10, cz + 9, X + W - 12, cz + 9, 3, 0, { sance: 0.7 });
      m.vec('barel', cx + 6, cz + 3, 0, { on: true });
      m.misto(cx + 8, cz + 4, 'vojaci');
      m.misto(X + 16, cz + 7, 'vojaci');
      spoj(m, [a, b], q);
      m.haldy(zbytek(q, 20), ['halda_uhli']);
      m.poli(K.drob, zbytek(q, 20), 5);
      void r;
    }
  },
  bazarova: {
    cs: 'Bazar',
    min: [50, 42],
    d: [1, 2, 4],
    f(m, q, K) {
      const { X, Z, W, H, cx, cz } = R(q),
        r = m.r,
        a = m.dum('trznice', X + 6, Z + 4, 0, { ruin: m.ruin * 0.6 }),
        L = [a, m.dum(K.rady[0], X + W - 20, Z + 4, 0, { n: 1 })];
      m.dlazba(X + 3, Z + 17, X + W - 3, Z + H - 3, 215);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 6; i++) if (r.ch(0.75)) m.vec(r.ch(0.7) ? 'bazar' : 'stanek', X + 9 + i * 7, Z + 23 + j * 7, 0, { on: r.ch(0.5) });
      for (const x of [cx - 10, cx, cx + 10]) m.misto(x, cz + 4, 'trh');
      m.misto(cx + 5, Z + H - 6, 'bazar');
      m.misto(cx - 14, Z + H - 6, 'bazar');
      m.vec('cajovna', X + W - 8, cz + 4, 0, { on: true });
      m.vec('kvas', X + W - 9, Z + 22);
      m.vec('barel', cx + 3, cz + 10, 0, { on: true });
      spoj(m, L, q);
      m.haldy(zbytek(q, 20), [r.pick(K.haldy)]);
      zaroste(m, zbytek(q, 18), K, 5, 8);
    }
  }
};

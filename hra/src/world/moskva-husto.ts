// Moskva je velkoměsto: kde mezi ulicemi zbylo prázdno, stojí další domy. Staví se až po všem ostatním a z vlastních čísel,
// takže domy, dvory a věci, které ve čtvrti byly, zůstanou na svých místech a pod svými čísly.
import { rng } from '../core/rng';
import { DOMY } from './domy';
import type { BK } from './panelak';
import { PROPS } from './props';
import type { Ctv, Stavitel } from './stavitel';
import type { KrajStav } from './stavebnice';
import type { Ulice } from './rozvrh';
import { CTVRTE, dvur, spoj, zaroste, zbytek } from './ctvrte';
import { stopy, velkeDvory } from './dvorky';
import { ulice } from './mesto2';
import { zvetsi } from './pristavba';
type Q4 = [number, number, number, number];
type Pole = { x0: number; z0: number; x1: number; z1: number };
/** Čím se která čtvrť dostavuje: podle toho, co v ní už stojí. */
const CIM: BK[][] = [
  ['stalinka', 'p9', 'stalinka', 'p5', 'mestan'],
  ['stalinka', 'p9', 'p5', 'stalinka', 'mestan'],
  ['mestan', 'stalinka', 'mestan', 'p5', 'mestan'],
  ['p9', 'vez', 'stalinka', 'p5', 'mestan'],
  ['stalinka', 'mestan', 'p5', 'mestan', 'mestan'],
  ['stalinka', 'p5', 'mestan', 'p9', 'mestan'],
  ['mestan', 'stalinka', 'mestan', 'mestan', 'p5']
];
/** Co domu ustoupí. Do ničeho z toho se nedá nic schovat a nikdo tu na to nečeká. */
const USTOUPI = new Set(['topol', 'briza', 'sut', 'pneu', 'lampa_ulice', 'lavicka', 'kvetina', 'drevnik', 'susak', 'klepac']);
/** Kolik plochy smí domy v bloku zabrat; zbytek jsou dvory, kde se dá stavět. */
const PLNO = 0.36;
/** Dostaví čtvrť. `zab` jsou místa, na kterých hráč něco má. Vrátí, kolik domů přibylo. */
export function zahusti(m: Stavitel, bloky: Pole[], c: number, seed: number, zab: Q4[] = []): number {
  const r0 = m.r,
    r = rng(seed ^ (0x6d5c + c * 977)),
    pred = m.E.blds.length,
    K = CIM[c] || CIM[0],
    plocha = (q: Pole) =>
      m.E.blds.reduce((a, b) => {
        const w = b.dir ? b.D : b.L,
          h = b.dir ? b.L : b.D;
        return b.x >= q.x0 - 2 && b.x < q.x1 && b.z >= q.z0 - 2 && b.z < q.z1 ? a + w * h : a;
      }, 0);
  m.r = r;
  m.kvota = Infinity;
  /** překážky, které se dají odklidit */ const mekke = m.E.props.filter(p => USTOUPI.has(p.k) && PROPS[p.k].solid),
    pod = (q: Q4) => mekke.filter(p => p.x > q[0] - 1 && p.x < q[2] + 1 && p.z > q[1] - 1 && p.z < q[3] + 1);
  /** vejde se sem dům i s odstupem od sousedů a s místem přede dveřmi? */
  const vejde = (x: number, z: number, w: number, h: number, dir: 0 | 1): boolean => {
    const q: Q4 = [x - 1, z - 1, x + w + (dir ? 4 : 1), z + h + (dir ? 1 : 4)];
    if (zab.some(a => q[0] < a[2] && q[2] > a[0] && q[1] < a[3] && q[3] > a[1])) return false;
    if (m.drzeno(...q)) return false;
    if (m.volno(...q)) return true;
    const P = pod(q);
    if (!P.length) return false;
    // zkusí, jestli by to po odklizení šlo
    const L = m.lvl,
      Z: number[] = [];
    for (const p of P) {
      const o = m.obrys(p);
      for (let b = Math.floor(o[1]); b < o[3]; b++)
        for (let a = Math.floor(o[0]); a < o[2]; a++)
          if (L.in(a, b) && L.solid[L.i(a, b)]) {
            L.solid[L.i(a, b)] = 0;
            Z.push(L.i(a, b));
          }
    }
    const ok = m.volno(...q);
    for (const i of Z) L.solid[i] = 1;
    return ok;
  };
  const postav = (k: BK, x: number, z: number, dir: 0 | 1, n: number) => {
    const d = DOMY[k],
      w = dir ? d.D : d.L * n,
      h = dir ? d.L * n : d.D;
    if (!vejde(x, z, w, h, dir)) return false;
    const P = pod([x - 1, z - 1, x + w + (dir ? 4 : 1), z + h + (dir ? 1 : 4)]);
    if (P.length) {
      m.smaz(P);
      for (const p of P) mekke.splice(mekke.indexOf(p), 1);
    }
    return !!m.dum(k, x, z, dir, { n });
  };
  for (const q of bloky) {
    const S = (q.x1 - q.x0) * (q.z1 - q.z0);
    let ted = plocha(q);
    // nejdřív fronty do ulic, potom vnitroblok
    for (const [i, k] of K.entries()) {
      const d = DOMY[k];
      for (const n of i < 3 ? [3, 2, 1] : [2, 1]) {
        const mista: [number, number, 0 | 1][] = [];
        for (const dir of [0, 1] as const) {
          const w = dir ? d.D : d.L * n,
            h = dir ? d.L * n : d.D;
          if (dir)
            for (let z = q.z0 + 2; z + h <= q.z1 - 2; z += 2)
              for (const x of [q.x1 - d.D - 5, q.x0 + 2]) mista.push([Math.round(x), Math.round(z), 1]);
          else
            for (let x = q.x0 + 2; x + w <= q.x1 - 2; x += 2)
              for (const z of [q.z1 - d.D - 5, q.z0 + 2]) mista.push([Math.round(x), Math.round(z), 0]);
          if (i > 1)
            for (let z = q.z0 + 10; z + h <= q.z1 - 8; z += 5)
              for (let x = q.x0 + 10; x + w <= q.x1 - 8; x += 4) mista.push([Math.round(x), Math.round(z), dir]);
        }
        for (const [x, z, dir] of mista) {
          if (ted / S > PLNO) break;
          if (postav(k, x, z, dir, n)) ted += d.D * d.L * n;
        }
      }
    }
  }
  m.r = r0;
  return m.E.blds.length - pred;
}

/** Čím se blok zastaví: vzadu vysoké domy, vpředu nízké, ať je přes ně vidět do dvora. */
const ZADNI: BK[][] = [
    ['stalinka', 'p9', 'stalinka'],
    ['stalinka', 'stalinka', 'mestan'],
    ['mestan', 'stalinka', 'mestan'],
    ['p9', 'vez', 'p5'],
    ['stalinka', 'mestan', 'p5'],
    ['stalinka', 'p5', 'stalinka'],
    ['mestan', 'stalinka', 'mestan']
  ],
  PREDNI: BK[][] = [
    ['stalinka', 'mestan', 'p5'],
    ['p5', 'stalinka', 'mestan'],
    ['mestan', 'mestan', 'stalinka'],
    ['p5', 'stalinka', 'mestan'],
    ['mestan', 'stalinka', 'mestan'],
    ['stalinka', 'mestan', 'p5'],
    ['mestan', 'mestan', 'stalinka']
  ],
  JMENA = ['Dvory', 'Průchody', 'Činžovní blok', 'Zadní trakt', 'Stará zástavba', 'Vnitroblok'];
/** Uzavřený blok: domy po obvodu, mezi nimi průchody, uprostřed dvůr. */
function vnitroblok(m: Stavitel, q: Ctv, K: KrajStav, c: number) {
  const r = m.r,
    // zhruba v každém třetím bloku drží zadní stranu jeden dlouhý panelák a před ním jsou nižší domy
    dlouhy = ZADNI[c].some(k => k === 'p9' || k === 'p5' || k === 'vez') && r.ch(0.55),
    deska: BK = ZADNI[c].includes('p5') && !ZADNI[c].includes('p9') ? 'p5' : 'p9',
    n = Math.min(4, Math.floor((q.x1 - q.x0 - 4) / DOMY[deska].L)),
    vzadu = dlouhy ? m.dum(deska, q.x0 + 2 + r.int(0, Math.max(0, q.x1 - q.x0 - 4 - n * DOMY[deska].L)), q.z0 + 2, 0, { n }) : null,
    L = [
      ...(vzadu ? [vzadu] : m.rada(r.shuf(ZADNI[c]), q.x0 + 2, q.x1 - 1, q.z0 + 2, { n: [1, 2], mez: r.int(3, 5) })),
      ...m.rada(r.shuf(PREDNI[c]), q.x0 + 2, q.x1 - 1, q.z1 - 17, { n: [1, 2], mez: r.int(3, 5) })
    ],
    dz = q.z1 - 18 - (q.z0 + 18),
    bok: BK = dz > 17 ? 'p5' : 'mestan';
  for (const x of [q.x0 + 2, q.x1 - DOMY[bok].D - 5])
    if (r.ch(0.75)) L.push(...([m.dum(bok, x, q.z0 + 18, 1, { n: 1 })].filter(Boolean) as typeof L));
  dvur(m, { x0: q.x0 + 16, z0: q.z0 + 19, x1: q.x1 - 18, z1: q.z1 - 19 }, K);
  spoj(m, L, q);
  zaroste(m, zbytek(q, 17), K, 3, 4);
}
/** Co stojí za východním okrajem staré čtvrti: dva sloupce bloků, řada po řadě. Prázdné místo je obyčejný obytný blok. */
const DAL: [string, number][][] = [
  [
    ['tovarni', 5],
    ['skolni', 5]
  ],
  [
    ['univerzita', 4],
    ['vezaky', 6]
  ],
  [
    ['kolonie', 9],
    ['tovarni', 5]
  ],
  [
    ['zricenina', 6],
    ['vezaky', 6]
  ],
  [
    ['obchodni', 5],
    ['nemocnicni', 5]
  ],
  [
    ['skolni', 5],
    ['kolonie', 9]
  ],
  [
    ['obchodni', 5],
    ['park', 3]
  ]
];
/** Šířka nového bloku, ulice mezi nimi a chodníku podél ní. */
const BLOK = 58,
  UL = 6,
  CHOD = 3;
export const PRIDANO = 2 * (UL + 2 * CHOD + BLOK) + 4;
/**
 * Čtvrť pokračuje na východ: ulice, koleje i mosty jdou dál a za nimi stojí další bloky.
 * Všechno staré zůstane na svých místech, protože se mapa zvětší jen doprava.
 */
export function dal(m: Stavitel, rady: [number, number][], V: Ulice[], c: number, K: KrajStav): Ctv[] {
  const E = m.E,
    W0 = E.w,
    H = E.h,
    W = W0 + PRIDANO,
    r0 = m.r,
    posun = (A: Set<number>) => {
      const L = [...A];
      A.clear();
      for (const i of L) A.add(Math.floor(i / W0) * W + (i % W0));
    };
  m.r = rng((m.seed ^ 0x2b7d) + c * 1013);
  m.lvl = zvetsi(E, W, H);
  m.sp = E.splat;
  m.w = W;
  posun(m.hladina);
  posun(m.mel);
  // ——— ulice ———
  const S: Ulice[] = [],
    voda = (E.voda || []).find(v => v[2] >= W0 - 1 && v[3] - v[1] > H * 0.8),
    vodo = V.filter(q => q[2] - q[0] > q[3] - q[1]);
  if (voda) {
    // řeka teče dál a přes ni vedou mosty: tam, kde se do ní dřív jen dívaly zatopené ulice
    const [vx, , vk] = voda,
      M = rady.slice(1).map(([z0], i) => (rady[i][1] + z0) / 2),
      L = m.lvl;
    E.voda = E.voda!.filter(v => v !== voda);
    let od = 0;
    for (const z of [...M, H + 20]) {
      const do_ = Math.min(H, z - 5);
      if (do_ > od) E.voda.push([vx, od, vk, do_]);
      od = z + 5;
    }
    for (const z of M) {
      for (let j = Math.floor(z - 5); j < z + 5; j++)
        for (let i = Math.floor(vx); i < vk; i++) {
          const k = L.i(i, j);
          L.solid[k] = L.low[k] = 0;
          m.hladina.delete(k);
        }
      S.push([vx - 8, z - 3, W, z + 3, false]);
    }
  } else for (const q of vodo) S.push([W0 - 1, q[1], W, q[3], q[4]]);
  const X = [W0 + 2, W0 + 2 + UL + 2 * CHOD + BLOK];
  for (const x of X) S.push([x, 0, x + UL, H, x === X[0]]);
  for (const q of S) m.silnice(q[0], q[1], q[2], q[3]);
  // ——— koleje ———
  for (const k of (E.koleje || []).slice()) {
    // vlečky ve vozovně dál nevedou, trať ano
    if (Math.abs(k[3] - k[1]) > 1 || Math.max(k[0], k[2]) < W0 - 1 || Math.min(k[0], k[2]) > 1) continue;
    m.kolej(W0, k[1], W, k[3]);
    E.koleje!.pop();
    k[k[2] > k[0] ? 2 : 0] = W;
  }
  odstavene(m, W0, X);
  // ——— bloky ———
  const B: Ctv[] = [],
    // dvě zvláštní místa, každé v jiném sloupci a řadě; zbytek jsou domy
    P = DAL[c] || DAL[0],
    kde = [m.r.int(0, rady.length - 1), 0];
  kde[1] = (kde[0] + m.r.int(1, rady.length - 1)) % rady.length;
  m.fronta = [];
  rady.forEach(([z0, z1], j) =>
    X.forEach((x, i) => {
      const q = { x0: x + UL + CHOD, z0, x1: x + UL + CHOD + BLOK, z1 } as Ctv;
      if (kde[i] === j) {
        const [k, n] = P[i];
        m.kvota = n;
        m.ctvrt(q, k, CTVRTE[k].cs);
        CTVRTE[k].f(m, q, K);
      } else {
        m.kvota = Infinity;
        m.ctvrt(q, 'blok', JMENA[(c + i * 2 + j) % JMENA.length]);
        vnitroblok(m, q, K, c);
      }
      B.push(q);
    })
  );
  m.kvota = Infinity;
  velkeDvory(m, B, undefined, 3);
  for (const q of B) stopy(m, q, 1);
  m.dosad();
  ulice(m, K, S);
  m.r = r0;
  return B;
}
/** Vozy, které už nikdo neodtáhne, na kolejích v nové části. */
function odstavene(m: Stavitel, W0: number, X: number[]) {
  const K = (m.E.koleje || []).filter(k => Math.abs(k[3] - k[1]) < 1 && Math.max(k[0], k[2]) >= m.w - 1).slice(1);
  K.forEach((k, j) => {
    for (let x = W0 + 5 + j * 4; x < m.w - 14;) {
      const d = m.r.pick(['vagon_nakladni', 'vagon_cisterna', 'vagon_osobni', 'vagon_nakladni']),
        l = d === 'vagon_osobni' ? 16 : 12;
      if (X.some(q => Math.abs(q + UL / 2 - x - l / 2) < l / 2 + 7) || m.r.ch(0.25)) {
        x += 5;
        continue;
      }
      m.vec(d, x + l / 2, k[1], m.r.ch(0.5) ? 0 : Math.PI, { broken: m.r.ch(0.4) });
      x += l + 3;
    }
  });
}

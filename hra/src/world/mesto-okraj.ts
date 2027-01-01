// Velkoměsto za hranou mapy: souvislá zástavba na všechny strany a mezi ní a mapou plot, aby bylo na první pohled jasné,
// kam se dá dojít a co už je jen v dálce.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { rng, Rng } from '../core/rng';
import type { Estate } from './estate';
import { SEZ } from './sezona';
import { addProp, PropKind } from './props';
import { auticko, BARVY_AUT, DruhBloku, jehlican, Kvartal, kvartal, listnac, postavKvartal, zadKvartalu } from './mesto-dole';
type Q4 = [number, number, number, number];
const PI = Math.PI,
  /** kde začíná první a druhá řada bloků za plotem a jak jsou hluboké */ PASY: [number, number][] = [
    [7, 44],
    [52, 89]
  ],
  /** blíž ke hráči nesmí stát dům vyšší, než kolik ho nezakryje */ SKLON = 0.92,
  PATRO = 2.8;
/** Úseky podél jedné hrany, kde nevede silnice, kolej ani voda. */
export function useky(od: number, do_: number, plno: [number, number][], max = 62, mez = 7): [number, number][] {
  const L: [number, number][] = [];
  let a = od;
  const dej = (b: number) => {
    const w = b - a;
    if (w < 22) return;
    const n = Math.max(1, Math.round(w / (max + mez))),
      k = (w + mez) / n;
    for (let i = 0; i < n; i++) L.push([a + i * k, a + (i + 1) * k - mez]);
  };
  for (const [x, y] of plno.slice().sort((p, q) => p[0] - q[0])) {
    if (y < a) continue;
    dej(Math.min(x, do_));
    a = Math.max(a, y);
    if (a >= do_) return L;
  }
  dej(do_);
  return L;
}
/** Co přes kterou hranu vede ven: silnice, koleje a voda. */
export function prujezdy(E: Estate, s: 'S' | 'J' | 'Z' | 'V', o = 2.5): [number, number][] {
  const sv = s === 'S' || s === 'J',
    na = (q: ArrayLike<number>) => {
      const x0 = Math.min(q[0], q[2]),
        x1 = Math.max(q[0], q[2]),
        z0 = Math.min(q[1], q[3]),
        z1 = Math.max(q[1], q[3]);
      return s === 'S' ? z0 <= 1 : s === 'J' ? z1 >= E.h - 1 : s === 'Z' ? x0 <= 1 : x1 >= E.w - 1;
    },
    usek = (q: ArrayLike<number>, e: number): [number, number] =>
      sv ? [Math.min(q[0], q[2]) - e, Math.max(q[0], q[2]) + e] : [Math.min(q[1], q[3]) - e, Math.max(q[1], q[3]) + e];
  return [
    ...E.roads.filter(q => na(q) && (sv ? q[3] - q[1] > q[2] - q[0] : q[2] - q[0] > q[3] - q[1])).map(q => usek(q, o)),
    ...(E.koleje || []).filter(q => na(q) && (sv ? Math.abs(q[2] - q[0]) < 1 : Math.abs(q[3] - q[1]) < 1)).map(q => usek(q, o + 1.5)),
    ...(E.voda || []).filter(na).map(q => usek(q, o + 1))
  ];
}
export type Strana = 'S' | 'J' | 'Z' | 'V';
/**
 * Na kterých stranách pokračuje zástavba. Velké město je kolem dokola, krajské má z jedné strany otevřenou krajinu,
 * město nad dvě stě tisíc lidí ze dvou a menší stojí v krajině celé.
 */
export function stranyMesta(E: Pick<Estate, 'kraj' | 'vel' | 'cele' | 'seed' | 'h' | 'voda' | 'typ'>): Strana[] {
  const V: Strana[] = ['S', 'J', 'Z', 'V'];
  // vesnice, stanice a základny stojí v krajině, i když jsou kousek od velkého města; výstaviště je v Moskvě
  if (E.typ && E.typ !== 'vystava') return [];
  // střední Rusko je zastavěné i kolem menších měst
  if (E.kraj === 'moskva' || (E.kraj === 'stred' && (E.vel ?? 2) > 1)) return V;
  // počítá se celé město: rozdělené má v jedné čtvrti domů málo, ale pořád je velké
  const n = E.cele ?? 0,
    // k vodě je otevřené vždycky
    more = (E.voda || []).some(q => Math.max(q[1], q[3]) >= E.h - 1 && Math.abs(q[2] - q[0]) > Math.abs(q[3] - q[1])),
    o = more ? 1 : (E.seed >>> 5) % 4;
  if (n >= VELKOMESTO) return V;
  if (n >= 22) return V.filter((_, i) => i !== o);
  // dvě sousední strany, ať je na druhou stranu vidět do kraje
  return n >= 17 ? [V[more || o < 2 ? 0 : 1], V[(E.seed >>> 7) % 2 ? 2 : 3]] : [];
}
/** Od kolika domů je město kolem dokola: přes půl milionu lidí. */
export const VELKOMESTO = 30;
/** Kde zástavba končí a začíná krajina. */
export const ZA_MESTEM = 94;
/** Jeden blok za hranou i s tím, na které straně stojí. */
export interface OkrajB {
  q: Q4;
  s: Strana;
  pas: number;
}
/** Rozvrh okolí: bloky ve dvou řadách kolem celé mapy, ulice z města mezi nimi pokračují. */
export function rozvrhOkraje(E: Estate): OkrajB[] {
  const L: OkrajB[] = [],
    { w, h } = E,
    K = PASY[1][1],
    ST = stranyMesta(E),
    // roh patří jen tomu městu, které pokračuje na obě strany
    x0r = ST.includes('Z') ? -K : 0,
    x1r = w + (ST.includes('V') ? K : 0);
  for (const s of (['S', 'J'] as const).filter(s => ST.includes(s)))
    for (const [i, [a, b]] of PASY.entries())
      for (const [x0, x1] of useky(x0r, x1r, prujezdy(E, s))) L.push({ q: s === 'S' ? [x0, -b, x1, -a] : [x0, h + a, x1, h + b], s, pas: i });
  for (const s of (['Z', 'V'] as const).filter(s => ST.includes(s)))
    for (const [i, [a, b]] of PASY.entries())
      for (const [z0, z1] of useky(0, h, prujezdy(E, s))) L.push({ q: s === 'Z' ? [-b, z0, -a, z1] : [w + a, z0, w + b, z1], s, pas: i });
  // do rohů, kudy teče řeka, se nestaví
  const V = E.voda || [];
  return L.filter(
    ({ q }) =>
      !V.some(v => {
        const a = v[0] <= 1 ? -99 : v[0],
          b = v[1] <= 1 ? -99 : v[1],
          c = v[2] >= w - 1 ? w + 99 : v[2],
          d = v[3] >= h - 1 ? h + 99 : v[3];
        return q[0] < c + 2 && q[2] > a - 2 && q[1] < d + 2 && q[3] > b - 2;
      })
  );
}
/** Kolik pater smí mít dům, který stojí mezi kamerou a mapou `dal` metrů za hranou. */
export const paterNaDohled = (dal: number) => Math.floor((dal * SKLON - 0.8) / PATRO);
/** Domy bloku, srovnané tak, aby hráče u hrany nic nezakrylo. */
export function domyOkraje(E: Estate, b: OkrajB, r: Rng): Kvartal {
  const [x0, z0, x1, z1] = b.q,
    vpredu = b.s === 'J' || b.s === 'V',
    druh: DruhBloku = r.pick(
      b.pas
        ? ['veze', 'rady', 'obvod', 'rady', 'cihly', 'urady', 'veze']
        : vpredu
          ? ['cihly', 'obvod', 'garaze', 'cihly', 'park']
          : ['obvod', 'rady', 'cihly', 'obvod', 'tovarna']
    ),
    K = kvartal(r, x0, z0, x1, z1, druh);
  if (!vpredu) return K;
  K.domy = K.domy.filter(q => {
    const dal = Math.max(q.x - q.w / 2 - E.w, q.z - q.d / 2 - E.h),
      p = paterNaDohled(dal);
    if (typeof q.co === 'string') return p >= 7;
    q.co.pater = Math.min(q.co.pater, p);
    return p >= 1;
  });
  return K;
}
/** Celé okolí: domy, stromy, auta, plot a zátarasy v ulicích. */
export function okrajMesta(E: Estate): THREE.Group {
  const G = new THREE.Group(),
    r = rng(E.seed ^ 0x3c1f),
    zima = SEZ.rost === 0,
    m = wmat({ snow: SEZ.snih * 0.95, okraj: true }),
    mt = wmat({ snow: SEZ.snih * 0.7, okraj: true, double: true }),
    dej = (g: GB, mat: THREE.Material) => {
      const q = g.build();
      if (!q.attributes.position?.count) return;
      const o = new THREE.Mesh(q, mat);
      o.castShadow = o.receiveShadow = true;
      G.add(o);
    };
  const Q: Kvartal[] = [];
  // pohled z očí vidí i strany, které jsou ke kameře shora zády: dostaví se, až se tak hráč poprvé podívá
  G.userData.zada = () => {
    const g = new GB(E.seed ^ 0x77),
      R = rng(E.seed ^ 0x51),
      o = new THREE.Group();
    for (const K of Q) {
      const n = K.domy.length || 1,
        x = K.domy.reduce((a, q) => a + q.x, 0) / n,
        z = K.domy.reduce((a, q) => a + q.z, 0) / n;
      zadKvartalu(g, R, K, z > E.h / 2, x > E.w / 2);
    }
    const q = g.build();
    if (q.attributes.position?.count) {
      const M = new THREE.Mesh(q, m);
      M.receiveShadow = true;
      o.add(M);
    }
    return o;
  };
  let i = 0;
  for (const b of rozvrhOkraje(E)) {
    const g = new GB(E.seed + ++i),
      o = new GB(E.seed),
      t = new GB(E.seed + i),
      R = rng(E.seed * 7 + i * 131),
      K = domyOkraje(E, b, R);
    Q.push(K);
    // pár oken svítí: někdo tam žije, jen k němu odsud nevede cesta
    postavKvartal(g, R, K, ([x, y, z, w, h, bok]) => {
      if (!R.ch(0.022)) return;
      const c = R.pick(['#ffc070', '#ffb45c', '#ffd9a0']);
      if (bok) o.quad([x + 0.05, y, z + w / 2], [x + 0.05, y, z - w / 2], [x + 0.05, y + h, z - w / 2], [x + 0.05, y + h, z + w / 2], c, { e: 0.75 });
      else o.quad([x - w / 2, y, z + 0.05], [x + w / 2, y, z + 0.05], [x + w / 2, y + h, z + 0.05], [x - w / 2, y + h, z + 0.05], c, { e: 0.75 });
    });
    for (const [x, z, s, j] of K.stromy)
      t.at(
        x,
        0,
        z,
        g => {
          g.s(s, s, s);
          if (j) jehlican(g);
          else listnac(g, R, zima);
        },
        R.f(0, 6)
      );
    for (const [x, z, ry] of K.auta) g.at(x, 0, z, g => auticko(g, R.pick(BARVY_AUT), R.ch(0.1)), ry);
    dej(g, m);
    dej(o, m);
    dej(t, mt);
  }
  hrana(E, r, dej, m);
  return G;
}
/** Plot podél mapy a zátaras v každé ulici, kromě té, kterou se přijíždí. */
function hrana(E: Estate, r: Rng, dej: (g: GB, m: THREE.Material) => void, m: THREE.Material) {
  const { w, h } = E,
    st = E.start || [w / 2, h],
    KUS = 48;
  // na otevřené straně žádný plot není: krajina tam pokračuje jako u ostatních míst
  for (const s of stranyMesta(E)) {
    const sv = s === 'S' || s === 'J',
      L = sv ? w : h,
      P = prujezdy(E, s, 1),
      silnice = E.roads.filter(q =>
        sv
          ? q[3] - q[1] > q[2] - q[0] && (s === 'S' ? q[1] <= 1 : q[3] >= h - 1)
          : q[2] - q[0] > q[3] - q[1] && (s === 'Z' ? q[0] <= 1 : q[2] >= w - 1)
      ),
      kde = (a: number, o = 0): [number, number] =>
        s === 'S' ? [a, -1.6 - o] : s === 'J' ? [a, h + 2.2 + o] : s === 'Z' ? [-1.6 - o, a] : [w + 2.2 + o, a];
    for (let od = 0; od < L; od += KUS) {
      const g = new GB(E.seed + od);
      for (let a = od + 1.5; a < Math.min(L, od + KUS); a += 3) {
        if (P.some(q => a + 1.5 > q[0] && a - 1.5 < q[1])) continue;
        const [x, z] = kde(a);
        if (r.ch(0.035)) {
          // vyvrácený díl: vidět skrz, projít ne
          g.at(x, 0, z, g => addProp(g, 'sut' as PropKind, r.int(1, 1e6)), sv ? 0 : PI / 2);
          continue;
        }
        g.at(x, 0, z, g => addProp(g, 'plot' as PropKind, r.int(1, 1e6)), (sv ? 0 : PI / 2) + r.f(-0.02, 0.02));
      }
      dej(g, m);
    }
    for (const q of silnice) {
      const a = sv ? (q[0] + q[2]) / 2 : (q[1] + q[3]) / 2,
        sir = (sv ? q[2] - q[0] : q[3] - q[1]) / 2;
      if (sv && Math.abs(a - st[0]) < 9 && Math.abs((s === 'S' ? 0 : h) - st[1]) < 16) continue;
      if (!sv && Math.abs(a - st[1]) < 9 && Math.abs((s === 'Z' ? 0 : w) - st[0]) < 16) continue;
      const g = new GB(E.seed ^ (a * 31));
      for (let b = -sir - 1; b <= sir + 1; b += 2.5) {
        const [x, z] = kde(a + b, 0.4);
        // betonové bloky ve dvou řadách nad sebou
        g.at(
          x,
          0,
          z,
          g => {
            g.box(2.4, 0.62, 0.62, '#8f8d84', { j: 0.05 });
            if (r.ch(0.75)) g.at(r.f(-0.5, 0.5), 0.62, r.f(-0.05, 0.05), g => g.box(2.4, 0.62, 0.6, '#98968c', { j: 0.05 }), r.f(-0.06, 0.06));
          },
          (sv ? 0 : PI / 2) + r.f(-0.05, 0.05)
        );
        if (r.ch(0.7)) {
          const [u, v] = kde(a + b, 3 + r.f(0, 1.5));
          g.at(u, 0, v, g => addProp(g, 'jezek' as PropKind, r.int(1, 1e6)), r.f(0, 3));
        }
      }
      dej(g, m);
    }
  }
}

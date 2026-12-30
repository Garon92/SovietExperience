// POZOR, PROZRAZUJE: výstaviště v Moskvě. Čtrnáct pavilonů kolem suchého vodotrysku a za alejí televizní věž.
// Osa areálu běží po úhlopříčce mapy, na obrazovce tedy rovně nahoru: dole brána, uprostřed voda, nahoře věž.
// Vlevo stojí kraje ze západu, vpravo z východu, u věže ty studené a dole u brány teplé: areál je mapa Svazu.
import type { BK } from './panelak';
import type { P2 } from './level';
import type { Prop } from './estate';
import type { Stavitel } from './stavitel';
import { rng } from '../core/rng';
import { nz2 } from './props-street';
import { DOMY } from './domy';
import { STAV } from './stavebnice';
import { q } from './mala-pomoc';
const PI = Math.PI;
/** Co na výstavišti zrovna svítí. */
export interface VystO {
  /** kraj → 1 visí jen pohled, 2 je tu věc z kraje */ st: Record<string, number>;
  /** vodotrysk běží */ voda: boolean;
  /** z věže se vysílalo */ vez: boolean;
}
export interface Pavilon {
  k: string;
  /** číslo domu */ b: number;
  model: Prop;
  ram: Prop;
  /** lampička nad dveřmi: svítí už za pohled */ dvere: Prop;
  /** lampa v aleji a vystavený kus venku: až s věcí */ lampy: Prop[];
  /** kde se u modelu stojí a kde čeká člověk z kraje */ x: number;
  z: number;
  host: P2;
}
export interface VystE {
  pav: Pavilon[];
  voda: Prop;
  vez: Prop;
  brana: Prop[];
  kolo: Prop;
  /** kde sedí hlídač */ hlidac: P2;
  /** kde se u věže stojí */ uVeze: P2;
}
type Dum = { k: string; d: BK; p?: number; /** nápis na průčelí */ jm?: string; /** vystavený kus venku */ ex: string };
/** Alej od věže dolů: vlevo, vpravo. */
const ALEJ: [Dum, Dum][] = [
    [
      { k: 'sever', d: 'drevak', ex: 'uhelny_vozik' },
      { k: 'jakut', d: 'drevak', ex: 'kly' }
    ],
    [
      { k: 'pobalti', d: 'drevak', ex: 'lodka' },
      { k: 'dalny', d: 'drevak', ex: 'kotva' }
    ],
    [
      { k: 'stred', d: 'drevak', ex: 'buchar' },
      { k: 'vsibir', d: 'drevak', ex: 'stozar_vn' }
    ]
  ],
  /** Křídla od vodotrysku ven. */
  KRIDLA: [Dum[], Dum[]] = [
    [
      { k: 'ukraj', d: 'mestan', p: 3, ex: 'mlyn_vetrny' },
      { k: 'povolzi', d: 'kino', jm: 'ПОВОЛЖЬЕ', ex: 'zigulik' },
      { k: 'jih', d: 'mestan', p: 2, ex: 'traktor' },
      { k: 'kavkaz', d: 'mestan', p: 3, ex: 'sudy_vino' }
    ],
    [
      { k: 'zsibir', d: 'mestan', p: 3, ex: 'pumpa' },
      { k: 'ural', d: 'kino', jm: 'УРАЛ', ex: 'panev' },
      { k: 'kazach', d: 'mestan', p: 2, ex: 'pomnik_raketa' },
      { k: 'asie', d: 'medresa', ex: 'dzbany' }
    ]
  ];
/** Kraje v pořadí, v jakém jdou jejich světla po okraji vodotrysku (zdola po směru hodin). */
export const PORADI = [
  ...KRIDLA[0].map(d => d.k).reverse(),
  ...ALEJ.map(d => d[0].k).reverse(),
  ...ALEJ.map(d => d[1].k),
  ...KRIDLA[1].map(d => d.k)
];
/** Světla na okraji vodotrysku: nula nebo jednička za každý kraj. */
export const okraj = (st: Record<string, number>) => PORADI.map(k => (st[k] === 2 ? 1 : 0)).join('');
export const ROZMER = { w: 172, h: 160 },
  F: P2 = [87, 87],
  VEZ: P2 = [17.5, 17.5],
  BRANA = 121;
const OKNA = 0xffb35a,
  /** průčelí v aleji, první dům u věže */ A0 = 22,
  KROK = 16,
  /** o kolik je dům dál po ose než jeho průčelí */ ODSTUP = 18,
  /** průčelí křídel */ FK = 70;
/** Vydlážděný tvar: f říká, jak hluboko uvnitř bod leží (v metrech). Dlažba je místy vytrhaná. */
function dlazdi(m: Stavitel, x0: number, z0: number, x1: number, z1: number, f: (x: number, z: number) => number, s: number) {
  const { d, s: k, w, h } = m.sp;
  for (let j = Math.max(0, z0 * k); j < Math.min(h * k, z1 * k); j++)
    for (let i = Math.max(0, x0 * k); i < Math.min(w * k, x1 * k); i++) {
      const x = (i + 0.5) / k,
        z = (j + 0.5) / k,
        n = nz2(x * 0.17 + s, z * 0.17, 5),
        // okraj je zavátý, ne podle pravítka
        a = Math.min(1, (f(x, z) + (n - 0.5) * 5) / 2.2);
      if (a <= 0) continue;
      const o = (j * w * k + i) * 4,
        dira = Math.min(1, Math.max(0, (n - 0.6) * 9));
      d[o + 2] = Math.max(d[o + 2], 240 * a * (1 - 0.75 * dira));
      d[o + 1] = Math.max(d[o + 1], 170 * a * dira);
    }
}
export function vystaviste(m: Stavitel, o: VystO) {
  const E = m.E,
    [fx, fz] = F,
    zivo = Object.values(o.st).filter(n => n === 2).length,
    pav: Pavilon[] = [];
  E.vlastni = true;
  // ——— zem: alej po ose, kruh kolem vody a u věže, nábřeží podél křídel ———
  const osa = (x: number, z: number) => Math.abs(x - z) / Math.SQRT2,
    kruh = (cx: number, cz: number, R: number) => (x: number, z: number) => R - Math.hypot(x - cx, z - cz);
  dlazdi(m, 14, 14, BRANA + 8, BRANA + 8, (x, z) => Math.min(6.6 - osa(x, z), (x + z) / 2 - 20, BRANA + 5 - (x + z) / 2), 3);
  dlazdi(m, fx - 21, fz - 21, fx + 21, fz + 21, kruh(fx, fz, 20), 9);
  dlazdi(m, 4, 4, 34, 34, kruh(VEZ[0], VEZ[1], 11.5), 14);
  m.dlazba(FK, 90, FK + 11, m.h - 6, 225);
  m.dlazba(90, FK, m.w - 6, FK + 11, 225);
  for (let a = 22; a < BRANA + 6; a += 5) m.drzi(a - 7, a - 7, a + 7, a + 7);
  m.drzi(fx - 19, fz - 19, fx + 19, fz + 19);
  m.drzi(5, 5, 30, 30);
  m.drzi(FK, 88, FK + 13, m.h - 4);
  m.drzi(88, FK, m.w - 4, FK + 13);
  // ——— pomůcky: strana 0 je vlevo (průčelí na východ), strana 1 je její zrcadlo (průčelí na jih) ———
  const Z = (s: number, x: number, z: number): P2 => (s ? [z, x] : [x, z]),
    dej = (k: string, s: number, x: number, z: number, v: { on?: boolean; txt?: string; ry?: number; broken?: boolean } = {}): Prop => {
      const [a, b] = Z(s, x, z);
      if (!m.vec(k, a, b, v.ry ?? (s ? 0 : PI / 2), v)) nevesel.push(`${k} ${Math.round(a)},${Math.round(b)}`);
      return E.props[E.props.length - 1];
    };
  const stromy: (() => void)[] = [];
  const dum = (s: number, D: Dum, f: number, z0: number, al = false) => {
    const d = DOMY[D.d],
      st = o.st[D.k] || 0,
      [x, z] = Z(s, f - d.D, z0),
      b = m.dum(D.d, x, z, s ? 0 : 1, { ruin: 0.12, pod: 0, name: D.jm, p: D.p, n: 1 })!;
    if (!b) return void nevesel.push('dům ' + D.k);
    // každý pavilon je postavený po svém, i když všechny stojí v Moskvě
    b.styl = D.k;
    b.y0 = 0;
    if (st === 2) b.sv = OKNA;
    const L = d.L,
      sire = L > 12,
      // u širokých domů stojí model uprostřed, u úzkých uhne vystavenému kusu
      zm = z0 + (sire ? L / 2 + 0.5 : L - 1.5),
      dv = m.vchod(b),
      kde = s ? dv[0] : dv[1],
      P: Partial<Pavilon> = { k: D.k, b: b.id };
    P.model = dej('pav_model', s, f + 6.5, zm, { on: st === 2, txt: D.k });
    // nad stolem se nesmí zvednout zář, zakryla by, co na něm je
    if (st === 2) E.lamps[E.lamps.length - 1].quiet = true;
    P.ram = dej('pav_ram', s, f + 1.5, z0 - 3, { on: st > 0, txt: D.k });
    if (st > 0) E.lamps[E.lamps.length - 1].quiet = true;
    P.dvere = dej('lampa_vchod', s, f + 0.5, kde + (kde > z0 + L / 2 ? -2 : 2.5), { on: st > 0 });
    P.lampy = [
      // v aleji uhne lampa z cesty blíž k domu
      dej('lampa_ulice', s, f + (al ? 6 : 10.5), z0 - 2, { on: st === 2 }),
      dej(D.ex, s, f + 4 + (sire ? 1 : 0), sire ? z0 + 2 : z0 + 1, { on: st === 2 })
    ];
    if (P.lampy[1]) P.lampy[1].expo = 1;
    [P.x, P.z] = Z(s, f + 10, zm - 1);
    P.host = Z(s, f + 6, zm - 3.6);
    pav.push(P as Pavilon);
    // před průčelím nic neroste, stromy z domova stojí za domem
    m.drzi(...Z(s, f, z0 - 5), ...Z(s, f + 13, z0 + L + 3));
    const [tx, tz] = Z(s, f - d.D - 5, z0 + L / 2);
    stromy.push(() => void m.kolem(STAV[D.k].strom, tx, tz, 7, 5, { ry: () => m.r.f(0, 6) }));
  };
  ALEJ.forEach((R, i) => R.forEach((D, s) => dum(s, D, A0 + i * KROK, A0 + i * KROK + ODSTUP, true)));
  KRIDLA.forEach((R, s) => {
    let z = 95;
    for (const D of R) {
      dum(s, D, FK, z);
      z += DOMY[D.d].L + 6;
    }
  });
  stromy.forEach(f => f());
  // pavilony se zamkly a vystavuje se před nimi: dveře nikam nevedou
  E.entries = [];
  // ——— uprostřed voda, nahoře věž, dole brána ———
  const voda = dej('vodotrysk', 0, fx, fz, { on: o.voda, txt: okraj(o.st), ry: 0 }),
    vez = dej('tv_vez', 0, VEZ[0], VEZ[1], { on: o.vez, ry: PI / 4 }),
    brana = [7, -7, 12, -12].map((d, i) => dej('pylon', 0, BRANA - d, BRANA + d, { on: zivo >= [1, 4, 8, 12][i], ry: 0 })),
    kolo = dej('ruske_kolo', 0, 162, 98, { on: o.voda, ry: 0 });
  // hlídač má u vody jedinou lampu
  dej('lucerna', 0, fx + 10, fz + 4, { on: true, ry: 0 });
  dej('lavicka', 0, fx + 8, fz + 7, { ry: 0 });
  dej('samovar_stolek', 0, fx + 10, fz + 7, { ry: 0 });
  // ——— cesta sem: silnice od jihu, metro ———
  m.silnice(BRANA + 1, BRANA + 10, BRANA + 7, m.h, { chodnik: false });
  E.auto = { x: BRANA + 2.4, z: BRANA + 15, ry: PI / 2 };
  m.zaber(BRANA + 1.4, BRANA + 12.5, BRANA + 3.4, BRANA + 17.5);
  dej('metro', 0, 141, 100, { on: zivo > 0, ry: 0 });
  E.start = [BRANA - 4, BRANA - 6];
  m.drzi(BRANA - 12, BRANA - 12, BRANA + 12, BRANA + 14);
  // ——— co zbylo po návštěvnících ———
  for (const s of [0, 1])
    for (const [k, x, z] of [
      ['lavicka', 36.5, 48.5],
      ['lavicka', 52.5, 64.5],
      ['lavicka', 68.5, 80.5],
      ['lavicka', 95, 111],
      ['popelnice', 95, 114],
      ['plakatovaci_sloup', 100, 116],
      ['lavicka', 84, 132],
      ['lavicka', 84, 112]
    ] as [string, number, number][])
      dej(k, s, x, z);
  dej('kvas', 0, 118, 98, { ry: 0 });
  dej('automat_voda', 0, 98, 122, {});
  dej('kolotoc', 1, 104, 146, { ry: 0 });
  dej('stanek', 0, 104, 142, { ry: 0 });
  const r = m.r;
  m.r = rng(m.seed + 41);
  for (const [a, n] of [
    [q(4, 40, 34, m.h - 4), 34],
    [q(40, 4, m.w - 4, 34), 34],
    [q(88, 100, 116, m.h - 4), 9],
    [q(100, 88, 140, 104), 7],
    [q(130, 118, m.w - 4, m.h - 4), 12]
  ] as const) {
    m.poli(STAV.stred.strom, a, n, { ry: () => m.r.f(0, 6) });
    m.poli('ker', a, Math.round(n / 3), { ry: () => m.r.f(0, 6) });
  }
  m.r = r;
  E.vyst = { pav, voda, vez, brana, kolo, hlidac: [fx + 9, fz + 9], uVeze: [VEZ[0] + 6.5, VEZ[1] + 6.5] };
}
/** Co se nevešlo; hlídá to test. */
export const nevesel: string[] = [];

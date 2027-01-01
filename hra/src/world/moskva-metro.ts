// POZOR, PROZRAZUJE: Moskva. Podzemí: půdorysy stanic a tunelů, jak jsou postavené a co v nich stojí.
// Stanice je jedna dlouhá místnost: vzadu kolej s vagony, ve kterých se bydlí, vpředu kolej, kterou si každá stanice zařídila po svém.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { hash, lerp, rng, Rng } from '../core/rng';
import type { Tpl } from './plan';
import type { Zar } from './zarizeni';
import { lano, napis } from './dominanty';
import { addProp } from './props';
import { mozaika } from './moskva-mozaiky';
import { NAVIC, NAVIC_SVETLO, DARY_M } from './moskva-dary';
import { NSTANIC, STANICE_M, Tunel, TUNELY } from '../data/moskva-metro';

type V3 = [number, number, number];
type P2 = [number, number];
const PI = Math.PI;
export const MH_L = 58,
  MH_D = 18,
  MT_L = 64,
  MT_D = 26;
/** Pod vestibulem leží stanice −1 až −12 a za nimi tunely; všechny domy metra v Moskvě mají stejné podzemí. */
export const fStanice = (s: number) => -1 - s;
export const fTunelu = (t: number) => -1 - NSTANIC - t;
export const coJeDole = (f: number): { s: number; t: number } =>
  f >= 0 ? { s: -1, t: -1 } : -f - 1 < NSTANIC ? { s: -f - 1, t: -1 } : { s: -1, t: -f - 1 - NSTANIC };

/** Sloupy: v obou řadách na stejných metrech. */
export const SLOUPY = Array.from({ length: 11 }, (_, i) => 4 + i * 5);
const LUSTRY = [7, 18, 29, 40, 51];
/** Kudy se ze stanice chodí do tunelů: vlevo nahoře, vlevo dole, vpravo nahoře, vpravo dole. */
export const USTI: P2[] = [
  [0, 3],
  [0, 14],
  [57, 3],
  [57, 14]
];
/** Jak vypadají sloupy: oblouky, hranaté pilíře, nýtovaná ocel. */
const SLOH = [0, 1, 0, 2, 0, 1, 0, 1, 2, 0, 1, 0];

// ═════════════ kudy vede tunel ═════════════
export interface Draha {
  /** body osy po půl metru */ b: P2[];
  /** poloviční šířka v každém bodě */ w: number[];
}
export interface TvarTunelu {
  dr: Draha[];
  /** výklenky: políčko, do kterého se jde schovat, a kterým směrem do zdi */ vyk: { x: number; z: number; nx: number; nz: number; i: number }[];
  start: P2;
  cil: P2;
}
/** Hladká křivka přes zadané body. */
const krivka = (P: P2[], w: number | ((k: number) => number) = 2.2): Draha => {
  const c = new THREE.CatmullRomCurve3(
      P.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      false,
      'centripetal'
    ),
    n = Math.max(4, Math.round(c.getLength() * 2)),
    b = c.getSpacedPoints(n).map(q => [q.x, q.z] as P2);
  return { b, w: b.map((_, i) => (typeof w === 'number' ? w : w(i / n))) };
};
const NAVRH: Record<Tunel, (r: Rng) => { P: P2[][]; w?: number | ((k: number) => number); vyk?: number }> = {
  kroky: () => ({
    P: [
      [
        [0.5, 7],
        [10, 7.5],
        [20, 12],
        [32, 16],
        [44, 14],
        [54, 9],
        [63.5, 8]
      ]
    ],
    vyk: 2
  }),
  voda: () => ({
    P: [
      [
        [0.5, 18],
        [12, 17],
        [22, 11],
        [33, 8],
        [44, 12],
        [54, 17],
        [63.5, 18]
      ]
    ],
    w: 2.6
  }),
  krysy: r => {
    const o = r.ch(0.5) ? 0 : 1;
    return {
      P: [
        o
          ? [
              [0.5, 6],
              [11, 7],
              [21, 13],
              [31, 18],
              [42, 17],
              [52, 10],
              [63.5, 8]
            ]
          : [
              [0.5, 19],
              [12, 18],
              [22, 12],
              [32, 8],
              [43, 9],
              [53, 15],
              [63.5, 17]
            ]
      ],
      vyk: 4
    };
  },
  zaval: () => ({
    P: [
      [
        [0.5, 13],
        [12, 12],
        [22, 8],
        [32, 9],
        [42, 15],
        [53, 17],
        [63.5, 14]
      ]
    ],
    w: k => (k > 0.52 && k < 0.7 ? 3.4 : 2.3)
  }),
  vlak: () => ({
    P: [
      [
        [0.5, 9],
        [12, 9],
        [24, 13],
        [36, 15],
        [48, 13],
        [63.5, 9]
      ]
    ],
    w: 1.9,
    vyk: 6
  }),
  hlidka: () => ({
    P: [
      [
        [0.5, 16],
        [14, 16],
        [26, 11],
        [38, 10],
        [50, 14],
        [63.5, 15]
      ]
    ],
    w: 2.3,
    vyk: 5
  }),
  dite: () => ({
    P: [
      [
        [0.5, 9],
        [11, 10],
        [22, 15],
        [33, 17],
        [45, 13],
        [55, 9],
        [63.5, 9]
      ]
    ],
    vyk: 2
  }),
  most: () => ({
    P: [
      [
        [0.5, 13],
        [63.5, 13]
      ]
    ],
    w: 2.1
  }),
  tma: () => ({
    P: [
      [
        [0.5, 18],
        [9, 18],
        [18, 12],
        [28, 7.5],
        [38, 12],
        [46, 17],
        [56, 13],
        [63.5, 10]
      ]
    ],
    w: k => (k > 0.1 && k < 0.9 ? 5.4 : 2.2)
  }),
  // ze síně vedou tři ústí; poslední kus je zvlášť, tam pustí až správná volba
  hudba: () => ({
    P: [
      [
        [0.5, 13],
        [8, 13],
        [16, 13]
      ],
      [
        [16, 12],
        [24, 7],
        [35, 4]
      ],
      [
        [16, 13],
        [26, 13],
        [36, 13]
      ],
      [
        [16, 14],
        [24, 19],
        [35, 22]
      ],
      [
        [43, 13],
        [54, 13],
        [63.5, 13]
      ]
    ]
  }),
  ticho: () => ({
    P: [
      [
        [0.5, 13],
        [16, 13],
        [32, 12],
        [48, 13],
        [63.5, 13]
      ]
    ],
    w: 2.4
  })
};
const TVARY: TvarTunelu[] = [];
/** Osa, výklenky a konce tunelu; počítá se jednou a pokaždé stejně. */
export function tvarTunelu(t: number): TvarTunelu {
  if (TVARY[t]) return TVARY[t];
  const T = TUNELY[t],
    N = NAVRH[T.k](rng(hash('tunel' + t))),
    dr = N.P.map(P => krivka(P, N.w)),
    h = dr[0],
    vyk: TvarTunelu['vyk'] = [];
  for (let q = 0; q < (N.vyk || 0); q++) {
    const i = Math.round(h.b.length * ((q + 0.75) / (N.vyk! + 0.5))),
      a = h.b[i - 1],
      b = h.b[i + 1],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // výklenek je vždycky v zadní zdi, vpředu by nebyl vidět
    let nx = (b[1] - a[1]) / l,
      nz = -(b[0] - a[0]) / l;
    if (nx + nz > 0) ((nx = -nx), (nz = -nz));
    const d = h.w[i] + 1;
    vyk.push({ x: Math.floor(h.b[i][0] + nx * d), z: Math.floor(h.b[i][1] + nz * d), nx, nz, i });
  }
  const z = dr[dr.length - 1].b;
  return (TVARY[t] = { dr, vyk, start: [1, Math.floor(h.b[2][1])], cil: [MT_L - 2, Math.floor(z[z.length - 3][1])] });
}
const pudorysTunelu = (t: number): Tpl => {
  const T = tvarTunelu(t),
    R = Array.from({ length: MT_D }, () => Array(MT_L).fill('X') as string[]);
  for (const d of T.dr)
    d.b.forEach(([x, z], i) => {
      const w = d.w[i];
      for (let a = Math.floor(z - w); a <= z + w; a++)
        for (let b = Math.floor(x - w); b <= x + w; b++) if (R[a]?.[b] && Math.hypot(b + 0.5 - x, a + 0.5 - z) <= w) R[a][b] = 't';
    });
  for (const v of T.vyk)
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1]
    ] as P2[])
      if (R[v.z + b]?.[v.x + a]) R[v.z + b][v.x + a] = 't';
  return { rows: R.map(r => r.join('')), map: { t: 'm_tunel', X: 'skala' }, doors: [] };
};
let PATRA: Tpl[] | null = null;
/** Půdorysy celého podzemí: nejdřív stanice, za nimi tunely. */
export const patraMetra = (): Tpl[] =>
  (PATRA ||= [
    ...STANICE_M.map(() => ({ rows: Array(MH_D).fill('m'.repeat(MH_L)) as string[], map: { m: 'm_hala' }, doors: [] }) as Tpl),
    ...TUNELY.map((_, t) => pudorysTunelu(t))
  ]);

// ═════════════ co kde stojí ═════════════
/** [věc, x, z, otočení ve čtvrtinách, svítí?] v metrech od levého zadního rohu. */
type Vec = [string, number, number, number?, (0 | 1)?];
interface Zarizeni {
  v: Vec[];
  /** kde stojí ten, kdo to drží pohromadě */ kdo?: P2;
  /** kde se pracuje */ prace: P2;
  /** kde se dostane to, kvůli čemu se sem chodí */ sluzba?: P2;
  /** kde lidé postávají a posedávají */ sedi: [number, number, number][];
}
const ZARIZENO: Zarizeni[] = [
  {
    // Tři nádraží: noclehárna
    v: [
      ['recepce', 10, 6],
      ['samovar_stolek', 15, 6, 0, 1],
      ['palanda', 16, 6],
      ['palanda', 20, 6],
      ['palanda', 22, 6],
      ['palanda', 25, 6],
      ['kamna_plech', 30, 7, 0, 1],
      ['lavicka_metro', 31, 9, 2],
      ['palanda', 32, 6],
      ['palanda', 35, 6],
      ['palanda', 37, 6],
      ['palanda', 40, 6],
      ['kufry', 45, 6],
      ['kufry_doma', 47, 6],
      ['telefon', 50, 6],
      ['postel', 16, 11],
      ['postel', 20, 11],
      ['postel', 22, 11],
      ['postel', 35, 11],
      ['postel', 37, 11],
      ['kocarek', 41, 11],
      ['sachy_stolek', 45, 11],
      ['kufr', 10, 11],
      ['botnik', 12, 11]
    ],
    kdo: [13, 7],
    prace: [29, 8],
    sluzba: [18, 8],
    sedi: [
      [32, 10, 0],
      [31, 10, 1]
    ]
  },
  {
    // Krasnyje Vorota: škola
    v: [
      ['regal_knihy', 11, 6],
      ['kresby_krida', 15, 8],
      ['piano', 20, 6],
      ['tabule', 26, 6],
      ['globus', 30, 6],
      ['psaci_stul', 32, 6],
      ['lavice_skolni', 25, 9],
      ['lavice_skolni', 27, 9],
      ['lavice_skolni', 30, 9],
      ['lavice_skolni', 32, 9],
      ['lavice_skolni', 25, 11],
      ['lavice_skolni', 27, 11],
      ['lavice_skolni', 30, 11],
      ['lavice_skolni', 32, 11],
      ['akvarium', 36, 6, 0, 1],
      ['knihovna', 40, 6],
      ['hracky', 41, 10],
      ['detska_kola', 45, 11],
      ['kamna_plech', 46, 6, 0, 1],
      ['kybliky', 16, 11],
      ['citronik', 35, 11],
      ['zidle', 13, 11]
    ],
    kdo: [29, 8],
    prace: [12, 8],
    sluzba: [27, 8],
    sedi: [
      [25, 10, 2],
      [30, 10, 2],
      [32, 10, 2]
    ]
  },
  {
    // Taganská: lázně
    v: [
      ['susak', 10, 6],
      ['susak', 12, 11],
      ['kotel_kuchyn', 15, 6, 0, 1],
      ['kotel_kuchyn', 17, 6, 0, 1],
      ['bazen', 20, 8, 0, 1],
      ['bazen', 31, 8, 0, 1],
      ['vana', 20, 6],
      ['vana', 22, 6],
      ['vana', 31, 6],
      ['umyvadlo', 35, 6],
      ['umyvadlo', 36, 6],
      ['umyvadlo', 37, 6],
      ['pracka', 41, 6],
      ['pracka', 42, 6],
      ['susak', 45, 6],
      ['susak', 45, 11],
      ['lavicka_metro', 27, 6],
      ['skrinky', 47, 6],
      ['samovar_stolek', 40, 11, 0, 1],
      ['lavicka_metro', 41, 11, 2]
    ],
    kdo: [28, 8],
    prace: [16, 8],
    sluzba: [26, 9],
    sedi: [
      [41, 10, 0],
      [27, 7, 0]
    ]
  },
  {
    // Presněnská: dílna
    v: [
      ['ponk', 10, 6, 0, 1],
      ['ponk', 12, 6, 0, 1],
      ['regal_dily', 15, 6],
      ['regal_dily', 17, 6],
      ['soustruh', 20, 6, 0, 1],
      ['lis', 25, 6, 0, 1],
      ['pec_tavici', 30, 6, 0, 1],
      ['ponk', 35, 6, 0, 1],
      ['regal_dily', 37, 6],
      ['rozvadec', 40, 6, 0, 1],
      ['generator', 41, 6, 0, 1],
      ['motor_noviny', 45, 6],
      ['kolo', 16, 11],
      ['kolejnice', 20, 11],
      ['drezina', 25, 10],
      ['pneu', 31, 11],
      ['bedna', 35, 11],
      ['kolo', 36, 11],
      ['ozubena', 41, 10],
      ['barel', 11, 11],
      ['barel', 12, 11],
      ['kamna_plech', 47, 7, 0, 1]
    ],
    kdo: [28, 8],
    prace: [13, 8],
    sluzba: [36, 8],
    sedi: [[46, 9, 2]]
  },
  {
    // Kyjevská: trh
    v: [
      ['stanek', 10, 6],
      ['stanek', 12, 6],
      ['pult_obchod', 15, 6],
      ['stanek', 20, 6],
      ['latky', 22, 6],
      ['stanek', 25, 6],
      ['pult_obchod', 30, 6],
      ['vaha', 33, 6],
      ['kasa', 27, 6],
      ['stanek', 35, 6],
      ['stanek', 37, 6],
      ['pult_obchod', 40, 6],
      ['stanek', 45, 6],
      ['koberce', 47, 6],
      ['dzbany', 11, 11],
      ['pytle', 16, 11],
      ['sudy_vino', 20, 11],
      ['pytle_obili', 22, 11],
      ['bedna', 25, 11],
      ['krabice', 26, 11],
      ['truhlik', 31, 11],
      ['pytle', 35, 11],
      ['hromada_brambor', 37, 11],
      ['kuch_stul', 42, 11],
      ['zidle', 43, 11, 3],
      ['samovar_stolek', 45, 11, 0, 1]
    ],
    kdo: [31, 7],
    prace: [16, 7],
    sluzba: [31, 8],
    sedi: [[43, 10, 0]]
  },
  {
    // Univerzita: ošetřovna a houbová zahrada
    v: [
      ['lekar', 10, 6],
      ['skrin_leky', 12, 6],
      ['skrin_leky', 13, 6],
      ['operacni_stul', 16, 6],
      ['lampa_operacni', 17, 6, 0, 1],
      ['kapacka', 18, 7],
      ['luzko', 21, 6],
      ['luzko', 23, 6],
      ['kapacka', 22, 6],
      ['luzko', 26, 6],
      ['luzko', 28, 6],
      ['stul_lab', 31, 6, 0, 1],
      ['tabule', 35, 6],
      ['sazenice', 40, 6],
      ['sazenice', 42, 6],
      ['sazenice', 45, 6],
      ['sazenice', 47, 6],
      ['vana_zahradka', 40, 10],
      ['vana_zahradka', 45, 10],
      ['citronik', 43, 10],
      ['lavice_cekarna', 20, 11, 2],
      ['lavice_cekarna', 25, 11, 2],
      ['umyvadlo', 15, 6],
      ['kvetina', 30, 11]
    ],
    kdo: [19, 8],
    prace: [42, 8],
    sluzba: [15, 8],
    sedi: [
      [20, 10, 2],
      [26, 10, 2]
    ]
  },
  {
    // Arbatská: loutkové divadlo
    v: [
      ['opona', 26, 6],
      ['podium', 26, 7],
      ['loutky', 20, 6],
      ['loutky', 22, 6],
      ['skrin', 24, 6],
      ['piano', 31, 6],
      ['osatka_babka', 35, 6],
      ['osatka_kuchar', 37, 6],
      ['bubny', 40, 6],
      ['sedadla', 25, 10, 2],
      ['sedadla', 30, 10, 2],
      ['sedadla', 25, 12, 2],
      ['sedadla', 30, 12, 2],
      ['reflektor_maly', 35, 9, 0, 1],
      ['platna', 45, 6],
      ['platna', 47, 6],
      ['pokladna', 11, 6],
      ['vesak', 14, 6],
      ['vesak', 15, 6],
      ['satstvo', 17, 7],
      ['stul_caj', 42, 10],
      ['ponk', 11, 11]
    ],
    kdo: [32, 8],
    prace: [24, 8],
    sluzba: [28, 10],
    sedi: [
      [25, 10, 2],
      [27, 10, 2],
      [31, 10, 2],
      [30, 10, 2]
    ]
  },
  {
    // Střed: úřad
    v: [
      ['prepazka', 10, 6],
      ['prepazka', 15, 6],
      ['kartoteka', 20, 6],
      ['kartoteka', 21, 6],
      ['kartoteka', 22, 6],
      ['skrin_listky', 25, 6],
      ['mapa_stena', 30, 6],
      ['psaci_stul', 35, 6, 0, 1],
      ['trezor', 37, 6],
      ['kartoteka', 38, 6],
      ['prepazka', 40, 6],
      ['lavice_cekarna', 11, 11, 2],
      ['lavice_cekarna', 15, 11, 2],
      ['lavice_cekarna', 20, 11, 2],
      ['vesak', 25, 11],
      ['psaci_stul', 35, 11, 2, 1],
      ['bedna_munice', 45, 6],
      ['stojan_zbrani', 46, 6],
      ['jezek', 48, 11],
      ['jezek', 48, 6]
    ],
    prace: [36, 8],
    sluzba: [36, 8],
    sedi: [
      [12, 10, 2],
      [16, 10, 2],
      [21, 10, 2]
    ]
  },
  {
    // Depo
    v: [
      ['ponk', 10, 6, 0, 1],
      ['regal_dily', 12, 6],
      ['regal_dily', 15, 6],
      ['sudy_nafty', 17, 6],
      ['kreslo', 22, 6],
      ['kamna_plech', 23, 6, 0, 1],
      ['samovar_stolek', 24, 6, 0, 1],
      ['generator', 30, 6],
      ['rozvadec', 31, 6],
      ['kolejnice', 35, 6],
      ['kolejnice', 37, 6],
      ['bedna', 40, 6],
      ['kolejnice', 16, 11],
      ['drezina', 25, 10],
      ['pneu', 31, 11],
      ['barel', 35, 11],
      ['barel', 36, 11],
      ['hodinovy_stroj', 40, 11]
    ],
    kdo: [26, 7],
    prace: [38, 8],
    sluzba: [31, 8],
    sedi: []
  },
  {
    // Výstaviště: poslech
    v: [
      ['radiostena', 10, 6, 0, 1],
      ['radiostena', 12, 6, 0, 1],
      ['vysilacka', 15, 6, 0, 1],
      ['vysilacka', 17, 6, 0, 1],
      ['mapa_stena', 20, 6],
      ['radiostena', 25, 6, 0, 1],
      ['radiostena', 27, 6, 0, 1],
      ['salovy_pocitac', 30, 6, 0, 1],
      ['stul_lab', 35, 6, 0, 1],
      ['regal_dily', 37, 6],
      ['gramofon', 40, 6],
      ['kreslo', 42, 6],
      ['samovar_stolek', 43, 6, 0, 1],
      ['psaci_stul', 16, 11, 2, 1],
      ['psaci_stul', 21, 11, 2, 1],
      ['psaci_stul', 26, 11, 2, 1],
      ['telefon', 30, 11],
      ['kvetina', 45, 6],
      ['skrin_listky', 45, 11]
    ],
    kdo: [28, 8],
    prace: [16, 8],
    sluzba: [28, 8],
    sedi: [
      [17, 10, 2],
      [22, 10, 2]
    ]
  },
  {
    // Volokolamská: nic, dokud se nerozsvítí
    v: [],
    kdo: [31, 8],
    prace: [20, 7],
    sluzba: [29, 9],
    sedi: []
  },
  {
    // Tichá: orchestr
    v: [
      ['piano', 25, 6],
      ['zidle', 25, 7, 2],
      ['zidle', 28, 6],
      ['zidle', 30, 6],
      ['bubny', 32, 6],
      ['zidle', 23, 7],
      ['zidle', 35, 7],
      ['gramofon', 36, 6],
      ['stojan_kniha', 27, 8, 2],
      ['stojan_kniha', 30, 8, 2],
      ['svicny', 21, 6, 0, 1],
      ['svicny', 37, 6, 0, 1],
      ['svicny', 21, 11, 0, 1],
      ['svicny', 36, 11, 0, 1],
      ['postel', 41, 6],
      ['postel', 45, 6],
      ['kamna_plech', 47, 7, 0, 1],
      ['postel', 11, 6],
      ['postel', 15, 6]
    ],
    kdo: [29, 10],
    prace: [33, 9],
    sluzba: [29, 11],
    sedi: []
  }
];
/** Co na Volokolamské přibývá, jak se do ní lidé stěhují. Po stupních: hned se světlem, při návratu, druhý den a do týdne. */
const VOLOK: Vec[][] = [
  [
    ['kamna_plech', 30, 6, 0, 1],
    ['psaci_stul', 35, 6, 0, 1]
  ],
  [
    ['palanda', 15, 6],
    ['lavicka_metro', 25, 10, 2],
    ['samovar_stolek', 32, 6, 0, 1]
  ],
  [
    ['stul_dlouhy', 25, 8],
    ['hracky', 37, 11],
    ['kocarek', 45, 11]
  ],
  [
    ['recepce', 10, 6],
    ['kvetina', 13, 6],
    ['palanda', 17, 6],
    ['detska_kola', 35, 11],
    ['regal_knihy', 40, 6],
    ['citronik', 45, 6],
    ['sazenice', 46, 6]
  ]
];
/** Osm svíček, které tam rozestavil hráč. Zůstanou, i když už svítí lustry. */
const VOLOK_SVICKY: Vec[] = [
  ['svicny', 22, 6, 0, 1],
  ['svicny', 38, 6, 0, 1],
  ['svicny', 21, 11, 0, 1],
  ['svicny', 33, 11, 0, 1]
];
/** Jak je která stanice zabydlená: hra sem dá otázku, svět se na stav neptá sám. st = stupeň 0–4, sv = stojí tam hráčovy svíčky. */
let volok = () => ({ st: 0, sv: false });
export const zabydliVolok = (f: () => { st: number; sv: boolean }) => void (volok = f);
/** Svítí lustry? Kdo přišel se svíčkami, tomu je zapojí až ti, co se tam nastěhují. */
export const lustryVolok = (v = volok()) => v.st >= (v.sv ? 3 : 1);
const vybavaVolok = (v = volok()): Vec[] => [...VOLOK.slice(0, v.st).flat(), ...(v.st && v.sv ? VOLOK_SVICKY : [])];
export const zarizeniStanice = (s: number) => ZARIZENO[s];
/** Které dary už stanice dostala: hra sem dá otázku stejně jako u Volokolamské. */
let maDar = (_k: string) => false;
export const daryMetra = (f: (k: string) => boolean) => void (maDar = f);
/** Zařídí stanici nebo tunel: přesná místa, ať má každá značka svou věc. */
export function zaridMetro({ F, R }: Zar) {
  const L = F.lvl,
    { s, t } = coJeDole(F.f),
    body = (F.body ||= {}),
    pev = (x: number, z: number, nizke: boolean) => {
      const i = L.i(L.ox + x, L.oz + z);
      L.solid[i] = 1;
      L.low[i] = nizke ? 1 : 0;
    },
    lampa = (x: number, y: number, z: number, color: number, int: number, dist: number, flicker?: number) =>
      F.lamps.push({ x: L.ox + x, y: F.y + y, z: L.oz + z, color, int, dist, flicker, room: R.id });
  if (t >= 0) {
    if (R.type !== 'm_tunel') return;
    const T = tvarTunelu(t);
    // odtud se počítá, kam se dá dojít: patro nemá schody ani dveře
    for (const d of T.dr) for (const i of [4, d.b.length - 5]) F.keep.add(L.i(L.ox + Math.floor(d.b[i][0]), L.oz + Math.floor(d.b[i][1])));
    body.x0 = [L.ox + T.start[0] + 0.5, L.oz + T.start[1] + 0.5, 0];
    body.x1 = [L.ox + T.cil[0] + 0.5, L.oz + T.cil[1] + 0.5, 0];
    return;
  }
  const Z = ZARIZENO[s],
    S = STANICE_M[s],
    tma = s === 10 && !lustryVolok();
  // před schody a před tunely se nic nestaví; odtud se taky počítá, kam se dá dojít
  for (const [x, z] of [[2, 8], [2, 9], [2, 10], ...USTI] as P2[]) F.keep.add(L.i(L.ox + x, L.oz + z));
  for (let x = 0; x < MH_L; x++) for (const z of [0, 1, 2, 15, 16, 17]) pev(x, z, true);
  for (const x of SLOUPY) for (const z of [5, 12]) pev(x, z, z === 12);
  const dary = DARY_M.filter(q => q.s === s && maDar(q.k)).map(q => q.k);
  for (const k of dary) if (NAVIC_SVETLO[k]) lampa(...NAVIC_SVETLO[k]);
  for (const [k, x, z, o = 0, on] of [...Z.v, ...(s === 10 ? vybavaVolok() : []), ...dary.flatMap(k => (NAVIC[k] || []) as Vec[])])
    F.polozka(R, k, L.ox + x, L.oz + z, (o * PI) / 2, { on: on ? true : undefined, broken: false }, true);
  if (!tma) {
    LUSTRY.forEach((x, i) => lampa(x, 4.1, 9, S.svetlo, 34, 17, s === 11 || s === 8 ? 0.12 : i % 3 === 1 ? 0.05 : 0));
    // okna vagonů svítí na nástupiště
    S.vag.slice(0, 2).forEach((_, i) => s !== 8 && lampa(i ? 47.5 : 10.5, 1.6, 2.2, 0xffc27a, 8, 8));
  }
  body.esk = [L.ox + 1.5, L.oz + 9, 0];
  body.plan = [L.ox + 1.5, L.oz + 13.4, 0];
  body.jizda = [L.ox + 29.5, L.oz + 3.5, 0];
  body.drezina = [L.ox + 26.5, L.oz + 11, 0];
  USTI.forEach(([x, z], i) => (body['x' + i] = [L.ox + x + 0.5, L.oz + z + 0.5, 0]));
  for (const k of ['kdo', 'prace', 'sluzba'] as const) {
    const p = Z[k];
    if (p) body[k] = [L.ox + p[0] + 0.5, L.oz + p[1] + 0.5, 0];
  }
}

// ═════════════ jak stanice vypadá ═════════════
const cT = new THREE.Color();
const tm = (c: string, k: number) => '#' + cT.set(c).multiplyScalar(k).getHexString();
const kv = (g: GB, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: string, o = {}) =>
  g.at((x0 + x1) / 2, y0, (z0 + z1) / 2, g => g.box(x1 - x0, y1 - y0, z1 - z0, c, o));
/** Deska na stěně: ke hráči (N) nebo doprava (W). */
const deska = (g: GB, W: boolean, a: number, b: number, y0: number, y1: number, v: number, c: string, j = 0.06, s0 = 1, s1 = 1) =>
  W
    ? g.quad([v, y0, b], [v, y0, a], [v, y1, a], [v, y1, b], c, { j }, [s0, s0, s1, s1])
    : g.quad([a, y0, v], [b, y0, v], [b, y1, v], [a, y1, v], c, { j }, [s0, s0, s1, s1]);
function stenaStanice(g: GB, W: boolean, a: number, b: number, m: [string, string, string], od = -1.05) {
  const [m0, m1, kov] = m;
  if (od < 0) deska(g, W, a, b, od, 0, 0, '#2b2a28', 0.05, 0.5, 1);
  for (let x = a; x < b - 0.01; x += 1) {
    const x1 = Math.min(b, x + 1);
    if (od < 3) {
      deska(g, W, x, x1, 0, 1.15, 0, m0, 0.09, 0.72, 1);
      deska(g, W, x, x1, 1.25, 2.18, 0, m1, 0.05, 0.9, 1);
      deska(g, W, x, x1, 2.2, 3.1, 0, m1, 0.07);
    }
    deska(g, W, x, x1, 3.3, 4.7, 0, tm(m1, 0.8), 0.06);
    deska(g, W, x, x1, 4.72, 6.1, 0, tm(m1, 0.72), 0.06, 1, 0.75);
  }
  const lis = (y0: number, y1: number, d: number, c: string) =>
    W ? kv(g, 0, y0, a, d, y1, b, c, { j: 0.04 }) : kv(g, a, y0, 0, b, y1, d, c, { j: 0.04 });
  if (od < 3) lis(1.15, 1.25, 0.06, kov);
  lis(3.1, 3.3, 0.14, m0);
  lis(6.1, 6.5, 0.28, m0);
  lis(6.5, 6.6, 0.36, kov);
}
/** Kolejiště: štěrk, pražce, kolejnice a napájecí lišta. */
function kolejiste(g: GB, r: Rng, z0: number, x0 = 0, x1 = MH_L, y = -1.05) {
  for (let x = x0; x < x1; x += 2)
    g.quad([x, y, z0 + 3], [x + 2, y, z0 + 3], [x + 2, y, z0], [x, y, z0], r.pick(['#3a3632', '#35312e', '#403b36']), { j: 0.1 });
  for (let x = x0 + 0.4; x < x1; x += 0.85) kv(g, x, y, z0 + 0.35, x + 0.24, y + 0.1, z0 + 2.65, '#4a3a2c', { j: 0.14, ao: 0.3 });
  for (const z of [0.72, 2.24]) {
    kv(g, x0, y + 0.1, z0 + z, x1, y + 0.2, z0 + z + 0.09, '#5a5149', { j: 0.03, top: '#a89c8c' });
  }
}
/** Vagon, ve kterém se bydlí: záclony, komín, truhlíky. Bez světla je to vlak, který nikdo neviděl. */
function vagon(g: GB, r: Rng, x0: number, c: string, o: { tma?: boolean; L?: number; zije?: boolean; vyklenek?: boolean } = {}) {
  const L = o.L ?? 14,
    z0 = 0.16,
    z1 = 2.86,
    x1 = x0 + L,
    dole = tm(c, 0.55),
    pruh = tm(c, 1.7),
    okno = (a: number, b: number, y0: number, y1: number, zaclona: boolean) => {
      g.quad(
        [a, y0, z1 + 0.012],
        [b, y0, z1 + 0.012],
        [b, y1, z1 + 0.012],
        [a, y1, z1 + 0.012],
        o.tma ? '#12161a' : r.pick(['#d9964a', '#e0a458', '#cf8c46', '#e6b574']),
        { e: o.tma ? -0.8 : r.f(0.5, 0.8), j: 0.05 }
      );
      const t = 0.05,
        rm = tm(c, 0.4);
      for (const [p, q, u, v] of [
        [a - t, b + t, y0 - t, y0],
        [a - t, b + t, y1, y1 + t],
        [a - t, a, y0, y1],
        [b, b + t, y0, y1]
      ])
        g.quad([p, u, z1 + 0.03], [q, u, z1 + 0.03], [q, v, z1 + 0.03], [p, v, z1 + 0.03], rm);
      if (!zaclona || o.tma) return;
      const k = r.pick(['#b04a3a', '#e6dcc0', '#4a6a7a', '#c08a3a', '#6a8a5a', '#d8c8a8']),
        w = (b - a) * r.f(0.24, 0.4);
      g.quad([a, y0, z1 + 0.022], [a + w, y0, z1 + 0.022], [a + w * 0.6, y1, z1 + 0.022], [a, y1, z1 + 0.022], k, { e: 0.16, j: 0.08 });
      g.quad([b - w, y0, z1 + 0.022], [b, y0, z1 + 0.022], [b, y1, z1 + 0.022], [b - w * 0.6, y1, z1 + 0.022], k, { e: 0.16, j: 0.08 });
      if (r.ch(0.4)) kv(g, a + 0.1, y0 - 0.22, z1, b - 0.1, y0 - 0.04, z1 + 0.2, '#6a4a30', { top: '#4f7a3a' });
    };
  // podvozky a spodek
  for (const x of [x0 + 2, x1 - 2]) {
    kv(g, x - 1.1, -0.95, 0.5, x + 1.1, -0.55, 2.5, '#26231f', { j: 0.1 });
    for (const q of [-0.7, 0.7])
      g.at(x + q, -0.62, 2.55, g =>
        g
          .push()
          .rx(PI / 2)
          .cyl(0.36, 0.36, 0.12, '#3a3531', { seg: 10 })
          .pop()
      );
  }
  kv(g, x0, -0.72, z0, x1, -0.05, z1, dole, { j: 0.05 });
  // bok po polích: dveře a mezi nimi okna
  kv(g, x0, -0.05, z0, x1, 2.52, z1, c, { j: 0.04 });
  kv(g, x0 - 0.01, 0.86, z1, x1 + 0.01, 0.94, z1 + 0.02, pruh);
  kv(g, x0 - 0.01, 2.3, z1, x1 + 0.01, 2.36, z1 + 0.02, pruh);
  const pole = L / 10;
  let dv = 0;
  for (let i = 0; i < 10; i++) {
    const a = x0 + i * pole + 0.12,
      b = a + pole - 0.24;
    if (i % 3 === 1) {
      const otevr = o.zije !== false && !o.tma && dv++ === 1;
      if (otevr) {
        g.quad([a, 0, z1 + 0.02], [b, 0, z1 + 0.02], [b, 2.1, z1 + 0.02], [a, 2.1, z1 + 0.02], '#c98a48', { e: 0.55 }, [0.7, 0.7, 1.1, 1.1]);
        kv(g, a - 0.5, 0, z1 + 0.01, a - 0.02, 2.1, z1 + 0.06, tm(c, 0.85));
        kv(g, a - 0.05, 0, z1 + 0.04, b + 0.05, 0.04, z1 + 0.6, r.pick(['#7a3a30', '#5a5a3a', '#3a4a5a']), { j: 0.1 });
      } else {
        kv(g, a, 0, z1, b, 2.12, z1 + 0.02, tm(c, 0.82));
        kv(g, (a + b) / 2 - 0.015, 0, z1, (a + b) / 2 + 0.015, 2.12, z1 + 0.03, '#1c1a18');
        for (const q of [0.12, 0.56]) okno(a + (b - a) * q, a + (b - a) * (q + 0.32), 1.12, 1.9, false);
      }
    } else okno(a + 0.05, b - 0.05, 1.08, 2.02, r.ch(0.75));
  }
  // střecha do oblouku
  const S: P2[] = [
    [z1, 2.52],
    [z1 - 0.32, 2.86],
    [z1 - 0.9, 3.04],
    [z0 + 0.9, 3.04],
    [z0 + 0.32, 2.86],
    [z0, 2.52]
  ];
  for (let i = 0; i < 5; i++)
    for (let x = x0; x < x1; x += 2)
      g.quad(
        [x, S[i][1], S[i][0]],
        [Math.min(x1, x + 2), S[i][1], S[i][0]],
        [Math.min(x1, x + 2), S[i + 1][1], S[i + 1][0]],
        [x, S[i + 1][1], S[i + 1][0]],
        tm(c, 0.62),
        { j: 0.06 }
      );
  // čelo vpravo je vidět
  g.quad([x1, -0.05, z1], [x1, -0.05, z0], [x1, 2.52, z0], [x1, 2.52, z1], tm(c, 0.8));
  g.quad([x1, 2.52, z1], [x1, 2.52, z0], [x1, 3.04, z0 + 0.9], [x1, 3.04, z1 - 0.9], tm(c, 0.7));
  g.quad([x1 + 0.02, 1.1, 2.2], [x1 + 0.02, 1.1, 0.8], [x1 + 0.02, 2.1, 0.8], [x1 + 0.02, 2.1, 2.2], o.tma ? '#12161a' : '#d9964a', {
    e: o.tma ? -0.8 : 0.5
  });
  for (const z of [0.6, 2.4])
    g.at(x1 + 0.03, 0.45, z, g =>
      g
        .push()
        .rz(-PI / 2)
        .cyl(0.14, 0.14, 0.08, o.tma ? '#2a2a2a' : '#e8d8a8', { seg: 8, e: o.tma ? 0 : 0.4 })
        .pop()
    );
  for (let i = 0; i < 4; i++) kv(g, x0 + 2 + i * 3.2, 3.02, 1.2, x0 + 2.7 + i * 3.2, 3.16, 1.8, tm(c, 0.5));
  if (o.tma || o.zije === false) return;
  // ve výklenku je strop nízko: komín vede ven před zeď a stará se o něj výklenek
  if (o.vyklenek) return;
  // komín z plechu, co se tu na střeše nestydí
  g.at(x0 + 3.2, 3, 1, g => {
    g.cyl(0.09, 0.09, 1.15, '#6a625a', { seg: 7, j: 0.12 });
    g.at(0, 1.15, 0, g => g.cyl(0.02, 0.19, 0.14, '#4a443e', { seg: 7 }));
  });
  kv(g, x0 + 5, 3.03, 0.7, x0 + 6.1, 3.5, 1.4, '#6a4a30', { j: 0.12 });
  kv(g, x0 + 6.2, 3.03, 0.8, x0 + 6.8, 3.3, 1.5, '#4a5a4a', { j: 0.12 });
  if (r.ch(0.7))
    g.at(x0 + 9.6, 3.04, 1.4, g => {
      g.cyl(0.02, 0.03, 1.2, '#8a8478', { seg: 5 });
      for (const y of [0.6, 0.85, 1.1]) g.at(0, y, 0, g => g.box(0.7 - y * 0.3, 0.025, 0.025, '#8a8478'));
    });
}
/** Vagony, ve kterých se bydlí, stojí na odstavné koleji ve výklenku za zdí: trať před nimi musí zůstat volná. */
export const BYTY_X = [3.5, 40.5],
  /** o kolik je odstavná kolej za tou, po které se jezdí */ ODSTAV = 3.2;
const VYKLENEK = (i: number): P2 => [BYTY_X[i] - 0.9, BYTY_X[i] + 14.9];
/** Kde z vagonů kouří: hra z toho dělá opravdový kouř. */
/** Hráčovo okno v prostřední mozaice Volokolamské: třetí řada odspodu, sedmé zleva. [x, y] od rohu stanice */
export const OKNO_HRACE: P2 = [29 + ((1.5 + 6 * 8.1 + 3) / 90 - 0.5) * 9, 4.7 + (0.5 - (1.5 + 3.5) / 28) * 2.8];
export const kominy = (s: number): V3[] => (s === 8 ? [] : STANICE_M[s].vag.slice(0, 2).map((_, i) => [BYTY_X[i] + 1.4, 4.75, 0.3] as V3));
/** Výklenek s odstavnou kolejí, obydleným vagonem a prkenným přechodem k nástupišti. */
function odstavna(g: GB, r: Rng, i: number, c: string, m: [string, string, string], on: boolean) {
  const [a, b] = VYKLENEK(i),
    x0 = BYTY_X[i],
    dv = x0 + 6.3;
  // zadní zeď, bok a strop výklenku: obyčejná omítka, mramor končí u hrany
  for (let x = a; x < b - 0.01; x += 1) {
    const x1 = Math.min(b, x + 1);
    g.quad([x, -1.05, -ODSTAV - 0.05], [x1, -1.05, -ODSTAV - 0.05], [x1, 3.1, -ODSTAV - 0.05], [x, 3.1, -ODSTAV - 0.05], '#3d3a34', { j: 0.12 });
  }
  g.quad([a, -1.05, 0], [a, -1.05, -ODSTAV - 0.05], [a, 3.1, -ODSTAV - 0.05], [a, 3.1, 0], '#4a463e', { j: 0.08 }, [0.5, 0.35, 0.6, 1]);
  kolejiste(g, r, -ODSTAV, a, b);
  kv(g, a, -1.05, -0.06, b, -0.86, 0, '#4b463d', { j: 0.08 });
  g.push().t(0, 0, -ODSTAV);
  vagon(g, r, x0, c, { tma: !on, vyklenek: true });
  g.pop();
  // hrana výklenku: mramorové ostění a sloupky, za kterými se bydlí
  for (const x of [a, b]) kv(g, x - 0.22, -1.05, -0.1, x + 0.22, 3.3, 0.24, tm(m[0], 0.85), { j: 0.05 });
  // roura od kamen jde ven před zeď a nahoru
  const kx = x0 + 1.4;
  g.at(kx, 2.72, -0.5, g =>
    g
      .push()
      .rx(PI / 2)
      .cyl(0.08, 0.08, 0.82, '#6a625a', { seg: 7, j: 0.1 })
      .pop()
  );
  g.at(kx, 2.66, 0.3, g => {
    g.cyl(0.09, 0.09, 1.9, '#6a625a', { seg: 7, j: 0.12 });
    g.at(0, 1.9, 0, g => g.cyl(0.02, 0.19, 0.14, '#4a443e', { seg: 7 }));
  });
  // prkenný přechod přes jízdní kolej: leží nízko, vlak i drezína přes něj projedou
  for (const z of [0.86, 1.5]) kv(g, dv - 1.1, -0.95, z - 0.26, dv + 1.1, -0.84, z + 0.26, '#6b5236', { j: 0.1 });
  for (const [z, y] of [
    [2.72, -0.5],
    [2.42, -0.78],
    [0.12, -0.5],
    [0.36, -0.78]
  ])
    kv(g, dv - 0.9, -1.0, z - 0.16, dv + 0.9, y, z + 0.16, '#5f4930', { j: 0.09, top: '#80664a' });
  // truhlík, boty a hrnec přede dveřmi; nad nimi žárovka
  kv(g, dv + 1.1, 0, 3.05, dv + 1.9, 0.26, 3.32, '#6a4a30', { j: 0.08, top: '#4f7a3a' });
  if (r.ch(0.6)) kv(g, dv - 1.7, 0, 3.08, dv - 1.4, 0.12, 3.34, '#2c2622', { j: 0.1 });
  if (on) g.at(dv, 2.62, -0.06, g => g.sph(0.09, '#ffd08a', { e: 1, seg: 7 }));
}
function sloup(g: GB, sloh: number, m: [string, string, string], h: number, rez: boolean, sir = 1) {
  if (sir !== 1) return void (g.push().s(sir, 1, sir), sloup(g, sloh, m, h, rez), g.pop());
  const [m0, m1, kov] = m;
  if (sloh === 2) {
    kv(g, -0.42, 0, -0.42, 0.42, 0.22, 0.42, tm(m0, 0.7), { j: 0.06 });
    for (const z of [-0.26, 0.2]) kv(g, -0.32, 0.22, z, 0.32, h, z + 0.07, kov, { j: 0.05, ao: 0.25 });
    kv(g, -0.05, 0.22, -0.2, 0.05, h, 0.2, tm(kov, 0.7));
    for (let y = 0.5; y < h; y += 0.42) for (const x of [-0.24, 0.24]) kv(g, x - 0.035, y, 0.26, x + 0.035, y + 0.07, 0.3, tm(kov, 1.3));
  } else if (sloh === 1) {
    kv(g, -0.5, 0, -0.5, 0.5, 0.42, 0.5, m0, { j: 0.05 });
    kv(g, -0.4, 0.42, -0.4, 0.4, h, 0.4, m1, { j: 0.05, ao: 0.2 });
    for (const x of [-0.22, 0, 0.22]) kv(g, x - 0.03, 0.5, 0.4, x + 0.03, h, 0.425, kov);
    for (const z of [-0.22, 0, 0.22]) kv(g, 0.4, 0.5, z - 0.03, 0.425, h, z + 0.03, kov);
  } else {
    kv(g, -0.5, 0, -0.5, 0.5, 0.2, 0.5, m0, { j: 0.05 });
    g.at(0, 0.2, 0, g => g.cyl(0.42, 0.48, 0.16, kov, { seg: 12 }));
    g.at(0, 0.36, 0, g => g.cyl(0.34, 0.39, h - 0.36, m1, { seg: 12, j: 0.06, ao: 0.2 }));
  }
  if (rez)
    return void g.at(0, h, 0, g =>
      sloh ? g.box(sloh === 1 ? 0.8 : 0.64, 0.02, sloh === 1 ? 0.8 : 0.52, '#1d1a17') : g.cyl(0.335, 0.335, 0.02, '#1d1a17', { seg: 12 })
    );
  // hlavice
  g.at(0, h, 0, g => {
    if (sloh === 1) {
      g.box(0.95, 0.16, 0.95, kov);
      g.at(0, 0.16, 0, g => g.box(1.1, 0.3, 1.1, m0, { j: 0.04 }));
    } else if (sloh === 2) g.box(0.95, 0.14, 0.95, tm(kov, 0.8));
    else {
      g.cyl(0.62, 0.36, 0.42, kov, { seg: 12, j: 0.05 });
      g.at(0, 0.42, 0, g => g.box(1.1, 0.16, 1.1, m0, { j: 0.04 }));
    }
  });
}
function arkada(g: GB, sloh: number, m: [string, string, string], sir = 1) {
  const [m0, m1, kov] = m,
    z = 5.5,
    H = 5.75;
  for (const x of SLOUPY) g.at(x + 0.5, 0, z, g => sloup(g, sloh, m, 4, false, sir));
  const x0 = SLOUPY[0] + 0.5,
    x1 = SLOUPY[10] + 0.5;
  if (sloh === 2) {
    // příhradový nosník
    for (const y of [4.2, 5.4]) kv(g, x0 - 0.5, y, z - 0.12, x1 + 0.5, y + 0.14, z + 0.12, kov, { j: 0.04 });
    for (let x = x0; x < x1 - 0.1; x += 1.25) {
      lano(g, [x, 4.3, z], [x + 0.62, 5.4, z], 0, 0.045, tm(kov, 0.8), 1);
      lano(g, [x + 0.62, 5.4, z], [x + 1.25, 4.3, z], 0, 0.045, tm(kov, 0.8), 1);
    }
    return;
  }
  for (let i = 0; i < 10; i++) {
    const a = SLOUPY[i] + 0.5,
      n = sloh === 1 ? 1 : 12;
    for (let k = 0; k < n; k++) {
      const u = (q: number) => a + (q / n) * 5,
        y = (q: number) => (sloh === 1 ? 4.46 : 4.5 + 0.86 * Math.sqrt(Math.max(0, 1 - Math.pow((q / n) * 2 - 1, 2))));
      g.quad([u(k), y(k), z + 0.4], [u(k + 1), y(k + 1), z + 0.4], [u(k + 1), H, z + 0.4], [u(k), H, z + 0.4], tm(m1, 0.94), { j: 0.04 });
      // spodní hrana oblouku se leskne kovem
      if (sloh === 0)
        g.quad([u(k), y(k) - 0.08, z + 0.43], [u(k + 1), y(k + 1) - 0.08, z + 0.43], [u(k + 1), y(k + 1), z + 0.43], [u(k), y(k), z + 0.43], kov);
    }
    if (sloh === 0)
      g.at(a + 2.5, 5.05 + 0.42, z + 0.42, g => {
        g.push()
          .rx(PI / 2)
          .cyl(0.2, 0.2, 0.05, kov, { seg: 10 })
          .pop();
      });
  }
  kv(g, x0 - 0.5, H, z - 0.45, x1 + 0.5, H + 0.2, z + 0.5, m0, { j: 0.04, top: tm(m0, 0.8) });
  g.quad([x1 + 0.4, 4.4, z + 0.4], [x1 + 0.4, 4.4, z - 0.4], [x1 + 0.4, H, z - 0.4], [x1 + 0.4, H, z + 0.4], tm(m1, 0.8));
}
function lustr(g: GB, r: Rng, kov: string, sv: string, on: boolean, sloh: number) {
  // závěs zmizí ve tmě pod klenbou
  g.at(0, 4.2, 0, g => g.cyl(0.03, 0.03, 2.6, tm(kov, 0.6), { seg: 5 }));
  const n = sloh === 1 ? 6 : 8,
    R = 0.95,
    P: V3[] = [];
  for (let i = 0; i <= 14; i++) P.push([Math.cos((i / 14) * PI * 2) * R, 4.05, Math.sin((i / 14) * PI * 2) * R]);
  if (sloh === 2) {
    // plechové stínidlo z dílny
    g.at(0, 3.75, 0, g => g.cyl(0.14, 0.75, 0.42, '#3a4a44', { seg: 12 }));
    g.at(0, 3.62, 0, g => g.cyl(0.34, 0.3, 0.14, sv, { seg: 10, e: on ? 1 : 0 }));
    return;
  }
  g.tube(P, 0.05, kov, { seg: 5 });
  for (let i = 0; i < 4; i++) lano(g, [Math.cos((i / 4) * PI * 2) * R, 4.05, Math.sin((i / 4) * PI * 2) * R], [0, 4.7, 0], 0, 0.02, kov, 1);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2,
      zhasla = r.ch(0.1);
    g.at(Math.cos(a) * R, 4.12, Math.sin(a) * R, g => {
      g.cyl(0.06, 0.09, 0.08, kov, { seg: 6 });
      g.at(0, 0.22, 0, g => g.sph(0.15, on && !zhasla ? sv : '#6a665c', { e: on && !zhasla ? 1 : 0, seg: 8 }));
    });
  }
}
/** Eskalátor vzhůru do tmy; koule na madlech svítí i po dvaceti letech. */
function eskalator(g: GB, m: [string, string, string], sv: string, on: boolean) {
  const [m0, m1, kov] = m,
    N = 19,
    sk = 0.3 / 0.52;
  // boční zeď šachty
  for (let i = 0; i < 10; i++) {
    const a = -i * 1.04,
      b = a - 1.04,
      s = (k: number) => Math.max(0.05, 1 - k / 9.5);
    g.quad([b, -b * sk, 6], [a, -a * sk, 6], [a, -a * sk + 3.4, 6], [b, -b * sk + 3.4, 6], m1, { j: 0.05 }, [
      s(i + 1),
      s(i),
      s(i) * 0.8,
      s(i + 1) * 0.8
    ]);
    g.quad([b, -b * sk, 6.03], [a, -a * sk, 6.03], [a, -a * sk + 1.1, 6.03], [b, -b * sk + 1.1, 6.03], m0, { j: 0.05 }, [
      s(i + 1),
      s(i),
      s(i),
      s(i + 1)
    ]);
  }
  for (let q = 0; q < 3; q++) {
    const z = 6.45 + q * 1.85;
    for (let i = 0; i < N; i++) {
      const k = Math.max(0.05, 1 - i / N);
      kv(g, -0.52 - i * 0.52, i * 0.3, z, -i * 0.52 + 0.02, i * 0.3 + 0.3, z + 1.25, tm('#6a655e', k), { top: tm('#837c70', k), j: 0.05 });
      kv(g, -i * 0.52 - 0.05, i * 0.3 + 0.28, z, -i * 0.52 + 0.03, i * 0.3 + 0.305, z + 1.25, tm('#c9a94e', k));
    }
    kv(g, 0, 0.005, z - 0.1, 1, 0.03, z + 1.35, '#5a564f', { j: 0.05 });
  }
  // madla: čtyři šikmé pásy se dřevem
  for (let q = 0; q < 4; q++) {
    const z = 6.05 + q * 1.85;
    for (let i = 0; i < N; i++) {
      const k = Math.max(0.05, 1 - i / N),
        a = -i * 0.52,
        b = a - 0.52;
      const y0 = -a * sk,
        y1 = -b * sk;
      g.quad([b, y1, z + 0.36], [a, y0, z + 0.36], [a, y0 + 0.85, z + 0.36], [b, y1 + 0.85, z + 0.36], tm('#7a5234', k), { j: 0.05 });
      g.quad([b, y1 + 0.85, z + 0.36], [a, y0 + 0.85, z + 0.36], [a, y0 + 0.85, z], [b, y1 + 0.85, z], tm('#2a2522', k));
    }
    if (q === 1 || q === 2)
      for (let i = 0; i < 5; i++) {
        const a = -0.7 - i * 2;
        g.at(a, -a * sk + 0.85, z + 0.18, g => {
          g.cyl(0.035, 0.05, 0.75, kov, { seg: 6 });
          g.at(0, 0.9, 0, g => g.sph(0.17, on ? tm(sv, Math.max(0.3, 1 - i * 0.17)) : '#5a564c', { e: on ? 1 : 0, seg: 8 }));
        });
      }
  }
}
/** Kde nahoru nevede nic: tlaková vrata, která tu zůstala z války, co nepřišla. */
function vrata(g: GB, kov: string) {
  deska(g, true, 6, 12, 0, 4.6, 0.02, '#3c4043', 0.05, 0.6, 1);
  kv(g, 0.02, 0, 6.5, 0.24, 4.1, 11.5, '#5a6066', { j: 0.05 });
  for (const y of [0.5, 1.7, 2.9]) kv(g, 0.24, y, 6.6, 0.36, y + 0.24, 11.4, '#474c50', { j: 0.05 });
  for (let i = 0; i < 9; i++) kv(g, 0.24, 0.05, 6.6 + i * 0.54, 0.27, 0.3, 6.87 + i * 0.54, i % 2 ? '#1d1c1a' : '#c9a23a');
  g.at(0.42, 2.1, 9, g => {
    g.push().rz(-PI / 2);
    g.tube(
      Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * PI * 2) * 0.6, 0, Math.sin((i / 12) * PI * 2) * 0.6] as V3),
      0.05,
      kov,
      { seg: 5 }
    );
    for (let i = 0; i < 3; i++) g.at(0, -0.03, 0, g => g.box(1.2, 0.06, 0.07, kov), (i / 3) * PI);
    g.pop();
  });
}
/** Ústí tunelu v boční zdi: vevnitř jen pár žeber a pak nic. */
function usti(g: GB, z0: number, m: [string, string, string], volno = true) {
  const n = 10,
    y = (k: number) => 0.9 + 2.3 * Math.sin((k / n) * PI),
    z = (k: number) => z0 + 1.5 - Math.cos((k / n) * PI) * 1.5;
  for (let k = 0; k < n; k++) g.quad([0, y(k + 1), z(k + 1)], [0, y(k), z(k)], [0, 6.1, z(k)], [0, 6.1, z(k + 1)], tm(m[1], 0.78), { j: 0.05 });
  for (let k = 0; k < n; k++)
    kv(g, 0, Math.min(y(k), y(k + 1)) - 0.05, z(k), 0.16, Math.max(y(k), y(k + 1)) + 0.12, z(k + 1) + 0.02, m[0], { j: 0.04 });
  // tma uvnitř s posledními žebry
  for (let i = 0; i < 6; i++) {
    const a = -i * 1.1,
      s = Math.max(0, 0.6 - i * 0.12);
    g.quad([a - 1.1, -1.05, z0], [a, -1.05, z0], [a, 2.6, z0], [a - 1.1, 2.6, z0], '#5a544c', { j: 0.06 }, [s * 0.8, s, s, s * 0.8]);
    g.quad([a - 1.1, -1.05, z0 + 3], [a, -1.05, z0 + 3], [a, -1.05, z0], [a - 1.1, -1.05, z0], '#3a3632', {}, [s * 0.8, s, s, s * 0.8]);
    kv(g, a - 0.12, -1.05, z0, a, 2.7, z0 + 0.12, tm('#6a6258', s + 0.02));
  }
  g.quad([-6.6, -1.05, z0 + 3], [-6.6, -1.05, z0], [-6.6, 3.2, z0], [-6.6, 3.2, z0 + 3], '#050505');
  if (volno) return;
  for (let i = 1; i < 9; i++) kv(g, 0.02, -1.05, z0 + i / 3 - 0.025, 0.07, y(i * 1.11) + 0.05, z0 + i / 3 + 0.025, '#3b3d3c');
  for (const q of [-0.4, 0.7]) kv(g, 0.01, q, z0 + 0.1, 0.09, q + 0.06, z0 + 2.9, '#3b3d3c');
  kv(g, 0.08, 0.86, z0 + 0.75, 0.11, 1.36, z0 + 2.25, '#d8c25a', { j: 0.04 });
  kv(g, 0.105, 0.94, z0 + 0.85, 0.12, 1.28, z0 + 2.15, '#2a2826');
  g.at(0.125, 1.04, z0 + 1.5, g => napis(g, 'НЕТ ХОДА', 0.15, '#d8c25a', { hl: 0.01, t: 0.03 }), PI / 2);
}
/** Přední kolej: každá stanice si s ní poradila jinak. Nic vyššího než metr, ať je přes ni vidět. */
const KOLEJ: ((g: GB, r: Rng, on: boolean) => void)[] = [
  // postele na štěrku
  (g, r) => {
    for (let i = 0; i < 17; i++) {
      const x = 4 + i * 3,
        c = r.pick(['#7a3a34', '#3f5a6a', '#6a6a3a', '#8a6a3a', '#4a4a6a', '#a8987a']);
      if (r.ch(0.12)) continue;
      kv(g, x, -0.95, 15.7, x + 2.1, -0.6, 17, '#5a4632', { j: 0.08 });
      kv(g, x + 0.05, -0.6, 15.72, x + 1.6, -0.42, 16.98, c, { j: 0.07 });
      kv(g, x + 1.62, -0.6, 15.8, x + 2.06, -0.36, 16.9, '#d9d2be', { j: 0.05 });
      if (r.ch(0.45)) g.at(x + 0.7, -0.5, 16.35, g => g.push().s(0.75, 0.32, 0.42).sph(1, tm(c, 1.1), { seg: 8 }).pop());
      if (r.ch(0.5)) kv(g, x + 2.2, -1, 16, x + 2.6, -0.5, 16.7, r.pick(['#6a4a30', '#4a3a34']), { j: 0.1 });
    }
  },
  // pískoviště, kostky a sluneční soustava na provázku
  (g, r) => {
    kv(g, 14, -1.05, 15.5, 44, -0.72, 17.7, '#c9ab6a', { j: 0.05 });
    kv(g, 13.8, -1.05, 15.4, 44.2, -0.6, 15.5, '#7a5a3a');
    kv(g, 13.8, -1.05, 17.7, 44.2, -0.6, 17.8, '#7a5a3a');
    for (let i = 0; i < 26; i++) {
      const s = r.f(0.22, 0.4);
      g.at(
        r.f(15, 43),
        -0.72,
        r.f(15.8, 17.4),
        g => g.box(s, s, s, r.pick(['#b04a3a', '#d8a83a', '#3f6f8a', '#5a8a4a', '#e6dcc0']), { j: 0.05 }),
        r.f(0, 3)
      );
    }
    for (let i = 0; i < 6; i++) {
      const x = 17 + i * 4.6;
      g.at(x, -0.72, 16.6, g => g.cyl(0.02, r.f(0.5, 0.8), r.f(0.35, 0.6), '#d6ba7a', { seg: 9 }));
    }
  },
  // zatopená kolej = velký teplý bazén
  (g, r, on) => {
    for (let x = 6; x < 52; x += 1) {
      g.quad([x, -0.42, 17.9], [x + 1, -0.42, 17.9], [x + 1, -0.42, 15.1], [x, -0.42, 15.1], r.pick(['#3f8a94', '#46949c', '#397f8a']), {
        e: on ? 0.16 : 0,
        j: 0.06
      });
      g.quad([x, -0.42, 15.08], [x + 1, -0.42, 15.08], [x + 1, 0, 15.08], [x, 0, 15.08], (x & 1) === 0 ? '#c9d2ca' : '#9fb4b4', { j: 0.05 });
    }
    for (const x of [6, 52]) kv(g, x - 0.2, -1.05, 15.1, x + 0.2, -0.05, 17.95, '#8f9a94', { j: 0.05 });
    kv(g, 6, -1.05, 17.8, 52, -0.2, 18, '#8f9a94', { j: 0.05 });
    for (const x of [14, 29, 44])
      for (const z of [15.2, 15.65]) {
        lano(g, [x, -0.6, z], [x, 0.7, z], 0, 0.03, '#c9c4b4', 1);
      }
    for (let i = 0; i < 5; i++)
      g.at(10 + i * 9, -0.36, r.f(16, 17.4), g =>
        g
          .push()
          .s(1, 0.4, 1)
          .sph(0.24, r.pick(['#d8573a', '#e6b84a', '#e8e0cc']), { seg: 8 })
          .pop()
      );
  },
  // rozebraný podvozek, kola a jiskry
  (g, r) => {
    kv(g, 12, -0.6, 15.6, 26, -0.36, 17.4, '#4a4642', { j: 0.05 });
    for (const x of [14, 16.4, 22, 24.4])
      for (const z of [15.7, 17.3])
        g.at(x, -0.6, z, g =>
          g
            .push()
            .rx(PI / 2)
            .cyl(0.42, 0.42, 0.14, '#6a625a', { seg: 12 })
            .pop()
        );
    for (let i = 0; i < 14; i++)
      g.at(
        r.f(29, 52),
        -1,
        r.f(15.6, 17.4),
        g => g.box(r.f(0.4, 1.4), r.f(0.15, 0.45), r.f(0.3, 0.8), r.pick(['#5a5048', '#6a5a3a', '#4a5a4a', '#7a4a34']), { j: 0.12 }),
        r.f(0, 3)
      );
    for (let i = 0; i < 5; i++)
      g.at(31 + i * 4, -0.9, 16.4, g =>
        g
          .push()
          .rx(PI / 2 - 0.3)
          .cyl(0.42, 0.42, 0.12, '#7a7068', { seg: 12 })
          .pop()
      );
  },
  // vozíky se zbožím
  (g, r) => {
    for (let i = 0; i < 6; i++) {
      const x = 6 + i * 8;
      kv(g, x, -0.7, 15.6, x + 5.4, -0.5, 17.4, '#6a4a30', { j: 0.08 });
      for (const q of [0.6, 4.8])
        g.at(x + q, -0.8, 17.45, g =>
          g
            .push()
            .rx(PI / 2)
            .cyl(0.26, 0.26, 0.1, '#3a3531', { seg: 9 })
            .pop()
        );
      for (let k = 0; k < 7; k++) {
        const a = x + 0.2 + k * 0.72,
          b = 15.75 + r.f(0, 0.6),
          c = r.pick(['#b04a2e', '#d8a030', '#7a9a3a', '#c8c0a0', '#8a5a7a', '#c87a3a']);
        kv(g, a, -0.5, b, a + 0.62, -0.18, b + 0.8, '#8a6a44', { j: 0.1 });
        for (let q = 0; q < 5; q++)
          g.at(a + 0.31 + r.f(-0.2, 0.2), -0.16, b + 0.4 + r.f(-0.28, 0.28), g => g.sph(r.f(0.07, 0.12), c, { seg: 6, j: 0.12 }));
      }
    }
  },
  // záhony hub; některé samy svítí
  (g, r, on) => {
    for (let i = 0; i < 9; i++) {
      const x = 3.6 + i * 5.8;
      kv(g, x, -1.05, 15.5, x + 5, -0.7, 17.6, '#4a3626', { j: 0.08, top: '#2f241a' });
      for (let k = 0; k < 26; k++) {
        const modra = r.ch(0.28),
          s = r.f(0.6, 1.3);
        g.at(x + r.f(0.2, 4.8), -0.7, r.f(15.7, 17.4), g => {
          g.cyl(0.03 * s, 0.04 * s, 0.16 * s, '#d9d0b8', { seg: 5 });
          g.at(0, 0.14 * s, 0, g =>
            g
              .push()
              .s(1, 0.55, 1)
              .sph(0.12 * s, modra ? '#7fb0ff' : r.pick(['#b8905a', '#8a5a3a', '#d8c09a']), { seg: 7, e: modra && on ? 0.9 : 0 })
              .pop()
          );
        });
      }
    }
  },
  // papírové lampiony na lodičkách: rekvizity na jaro
  (g, r, on) => {
    for (let x = 5; x < 53; x++)
      g.quad([x, -0.85, 17.9], [x + 1, -0.85, 17.9], [x + 1, -0.85, 15.1], [x, -0.85, 15.1], r.pick(['#2c4a6a', '#335474', '#284462']), { j: 0.08 });
    for (let i = 0; i < 13; i++) {
      const x = 7 + i * 3.6,
        z = r.f(15.8, 17.2),
        c = r.pick(['#ff9a4a', '#ffc86a', '#ff7a5a', '#ffe0a0']);
      g.at(x, -0.85, z, g => {
        g.box(0.9, 0.12, 0.45, '#e8e0cc', { j: 0.05 });
        g.at(0, 0.12, 0, g => g.cyl(0.16, 0.16, 0.36, on ? c : tm(c, 0.4), { seg: 8, e: on ? 0.85 : 0 }));
      });
    }
  },
  // zátarasy a drát
  (g, r) => {
    for (let i = 0; i < 24; i++)
      kv(g, 4 + i * 1.05, -1.05, 15.6, 5 + i * 1.05, -0.45 + (i % 2) * 0.16, 16.3, r.pick(['#7a6f56', '#857a5e', '#6c624c']), { j: 0.08 });
    for (let i = 0; i < 9; i++)
      g.at(33 + i * 2.4, -1.05, 16.5, g => {
        for (const a of [0, 1.05, 2.1]) g.push().ry(a).rz(0.7).box(0.1, 1.3, 0.1, '#5a5048').pop();
      });
    lano(g, [32, -0.5, 16.5], [54, -0.5, 16.5], 0.3, 0.02, '#8a8478', 14);
  },
  // montážní jáma
  (g, r, on) => {
    for (let x = 8; x < 50; x += 2) {
      g.quad([x, -1.04, 17.3], [x + 2, -1.04, 17.3], [x + 2, -1.04, 15.7], [x, -1.04, 15.7], '#1a1714');
      if (x % 6 === 2) kv(g, x, -1, 15.72, x + 0.9, -0.88, 15.8, '#ffd890', { e: on ? 0.9 : 0 });
    }
    for (let i = 0; i < 9; i++)
      g.at(r.f(8, 50), -0.95, 17.5, g => g.box(r.f(0.4, 1), 0.3, 0.4, r.pick(['#5a5048', '#6a5a3a', '#7a4a34']), { j: 0.1 }), r.f(0, 3));
  },
  // akumulátory a svazky kabelů
  (g, r, on) => {
    for (let i = 0; i < 15; i++) {
      const x = 5 + i * 3.2;
      kv(g, x, -1.05, 15.6, x + 2.6, -0.3, 16.6, '#3a4238', { j: 0.06 });
      for (let k = 0; k < 6; k++) {
        const zije = r.ch(0.7);
        g.at(x + 0.25 + k * 0.42, -0.3, 16.1, g => g.cyl(0.09, 0.11, 0.3, zije && on ? '#ff9a4a' : '#4a4640', { seg: 7, e: zije && on ? 0.85 : 0 }));
      }
    }
    for (let k = 0; k < 5; k++)
      lano(g, [3, -0.75 + k * 0.05, 16.9 + k * 0.14], [55, -0.75, 16.9 + k * 0.14], 0.12, 0.05, r.pick(['#2a2522', '#5a2e24', '#2e3f4a']), 16);
  },
  // kolej, po které nikdy nic nejelo
  () => {},
  // pulty se svíčkami
  (g, r, on) => {
    for (let i = 0; i < 13; i++) {
      const x = 6 + i * 3.8;
      g.at(x, -1.05, 16.5, g => {
        g.cyl(0.03, 0.05, 0.95, '#3a3430', { seg: 6 });
        g.at(0, 0.95, 0, g => {
          g.push().rx(-0.5).box(0.62, 0.03, 0.42, '#e8dcc0', { j: 0.05 }).pop();
          g.at(0.42, 0, 0, g => {
            g.cyl(0.035, 0.035, 0.14, '#efe6cc', { seg: 6 });
            g.at(0, 0.17, 0, g =>
              g
                .push()
                .s(0.6, 1.5, 0.6)
                .sph(0.05, '#ffd070', { e: on ? 1 : 0, seg: 6 })
                .pop()
            );
          });
        });
      });
    }
  }
];
/** Jak vysoko začíná jméno stanice: střecha vlaku, který pod ním stojí, zakrývá z herního pohledu zeď do 2,6 m. */
export const NAPIS_Y = 2.72;
export interface StavStanice {
  /** svítí tu? */ on: boolean;
  /** jezdí už vlaky? */ vlaky: boolean;
  /** Volokolamská: čeká u nástupiště něco, čím se dá odjet? */ stoji?: boolean;
}
/** Celá stanice jako jeden obraz: podlaha, zdi, oblouky, vagony a lustry. Počátek v levém zadním rohu nástupiště. */
export function teloStanice(s: number, o: StavStanice): THREE.Group {
  const S = STANICE_M[s],
    g = new GB(700 + s),
    r = rng(hash('stanice' + S.id)),
    m = S.m,
    sloh = SLOH[s],
    sv = '#' + S.svetlo.toString(16).padStart(6, '0'),
    G = new THREE.Group();
  // podlaha: šachovnice, uprostřed kosočtverce
  for (let x = 0; x < MH_L; x++)
    for (let z = 3; z < 15; z++)
      g.quad([x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z], [x, 0, z], (x + z) & 1 ? tm(m[1], 0.62) : tm(m[1], 0.5), { j: 0.07 });
  for (let x = 1; x < MH_L; x += 2) {
    g.quad([x - 0.92, 0.006, 9], [x, 0.006, 9.92], [x + 0.92, 0.006, 9], [x, 0.006, 8.08], tm(m[0], 0.85), { j: 0.06 });
    g.quad([x - 0.34, 0.01, 9], [x, 0.01, 9.34], [x + 0.34, 0.01, 9], [x, 0.01, 8.66], tm(m[2], 0.75), { j: 0.06 });
  }
  for (const z of [6.9, 10.88]) kv(g, 0, 0, z, MH_L, 0.012, z + 0.22, tm(m[0], 0.8));
  for (const [a, b] of [
    [3, 3.32],
    [14.68, 15]
  ])
    for (let x = 0; x < MH_L; x += 2) g.quad([x, 0.012, b], [x + 2, 0.012, b], [x + 2, 0.012, a], [x, 0.012, a], '#b3a05c', { j: 0.14 });
  // koleje a hrany nástupišť
  kolejiste(g, r, 0);
  kolejiste(g, r, 15);
  for (let x = 0; x < MH_L; x += 2)
    g.quad([x, -1.05, 15.001], [x + 2, -1.05, 15.001], [x + 2, 0, 15.001], [x, 0, 15.001], '#6a655c', { j: 0.08 }, [0.5, 0.5, 1, 1]);
  KOLEJ[s](g, r, o.on);
  // zadní zeď
  const byty = s === 8 ? 0 : Math.min(2, S.vag.length),
    vyk = Array.from({ length: byty }, (_, i) => VYKLENEK(i)),
    uVyk = (x: number) => vyk.some(([a, b]) => x > a && x < b);
  let od = 0;
  for (const [a, b] of vyk) {
    stenaStanice(g, false, od, a, m);
    // nad výklenkem jde zeď s mozaikou dál
    stenaStanice(g, false, a, b, m, 3.1);
    od = b;
  }
  stenaStanice(g, false, od, MH_L, m);
  for (const x of [0.4, 5.6, 15.4, 24.1, 33.9, 42.6, 52.4, 57.6]) {
    if (uVyk(x)) {
      // ve výklenku nese strop litinový sloupek
      g.at(x, -1.05, 0.08, g => {
        g.cyl(0.13, 0.16, 4.15, tm(m[2], 0.55), { seg: 9, j: 0.05 });
        g.at(0, 3.75, 0, g => g.cyl(0.3, 0.14, 0.4, tm(m[2], 0.7), { seg: 9 }));
      });
      kv(g, x - 0.36, 3.1, 0, x + 0.36, 6.1, 0.2, tm(m[0], 0.92), { j: 0.05 });
      kv(g, x - 0.46, 5.7, 0, x + 0.46, 5.9, 0.3, m[2]);
      continue;
    }
    kv(g, x - 0.36, 0, 0, x + 0.36, 6.1, 0.2, tm(m[0], 0.92), { j: 0.05 });
    kv(g, x - 0.46, 5.7, 0, x + 0.46, 5.9, 0.3, m[2]);
    kv(g, x - 0.46, 3.1, 0, x + 0.46, 3.3, 0.28, m[2]);
  }
  // jméno stanice na tmavé desce: tak vysoko, aby ho nezakryla střecha vlaku, který pod ním stojí
  const N = S.ru.length * 0.55 + 1.5;
  kv(g, 29 - N / 2, 2.6, 0, 29 + N / 2, 3.5, 0.18, tm(m[0], 0.55), { j: 0.03 });
  g.at(29, NAPIS_Y, 0.2, g => napis(g, S.ru, 0.64, o.on ? '#f2dfae' : '#8a8270', { hl: 0.07, t: 0.13, e: o.on ? 0.35 : 0 }));
  // a ještě smaltované cedule na sloupech: na Tiché drží jedna jen na drátě
  for (const [j, i] of [3, 7].entries()) {
    const W = S.ru.length * 0.16 + 0.34;
    g.push()
      .t(SLOUPY[i] + 0.5, 2.35, 5.98)
      .rz(s === 11 && j ? -0.16 : 0);
    g.box(W, 0.42, 0.05, '#e9e4d4', { j: 0.03, bottom: true });
    g.at(0, 0.03, 0.028, g => g.box(W - 0.08, 0.36, 0.012, '#1f3f63', { j: 0.03 }));
    g.at(0, 0.11, 0.045, g => napis(g, S.ru, 0.19, '#efe9d6', { hl: 0.012, t: 0.036, e: o.on ? 0.18 : 0 }));
    g.pop();
  }
  // boční zeď s eskalátorem nebo s vraty
  stenaStanice(g, true, 3, 6, m, 0);
  stenaStanice(g, true, 12, 15, m, 0);
  for (let k = 0; k < 10; k++) {
    const z = (q: number) => 9 - Math.cos((q / 10) * PI) * 3,
      y = (q: number) => 3 + 1.6 * Math.sin((q / 10) * PI);
    g.quad([0, y(k + 1), z(k + 1)], [0, y(k), z(k)], [0, 6.1, z(k)], [0, 6.1, z(k + 1)], tm(m[1], 0.76), { j: 0.05 });
    kv(g, 0, Math.min(y(k), y(k + 1)) - 0.06, z(k), 0.18, Math.max(y(k), y(k + 1)) + 0.14, z(k + 1) + 0.02, m[2], { j: 0.04 });
  }
  kv(g, 0, 6.1, 0, 0.28, 6.5, MH_D, m[0]);
  if (S.c != null || s === 9) eskalator(g, m, sv, o.on);
  else vrata(g, m[2]);
  // kudy se nikam nejde, tam je mříž a cedule
  for (const [i, z0] of [
    [0, 0],
    [1, 15]
  ])
    usti(
      g,
      z0,
      m,
      TUNELY.some(T => (T.a === s && T.u[0] === i) || (T.b === s && T.u[1] === i))
    );
  // plán metra na zdi u schodů
  kv(g, 0.02, 0.95, 12.55, 0.1, 2.75, 14.45, '#d9d2be', { j: 0.02 });
  for (const [a, b, c] of [
    [12.9, 1.3, '#b8402e'],
    [13.3, 1.9, '#2f6f8a'],
    [13.8, 1.55, '#c08a2e'],
    [14, 2.2, '#4f7a3a']
  ] as [number, number, string][])
    g.quad([0.12, b, a + 0.55], [0.12, b, a - 0.2], [0.12, b + 0.06, a - 0.2], [0.12, b + 0.06, a + 0.55], c);
  // sloupy: vzadu celé s oblouky, vpředu uříznuté, ať nestojí ve výhledu
  arkada(g, sloh, m);
  for (const x of SLOUPY) g.at(x + 0.5, 0, 12.5, g => sloup(g, sloh, m, 1.7, true));
  // vagony
  if (s === 8) for (let i = 0; i < 3; i++) vagon(g, r, 4 + i * 16.4, S.vag[0], { tma: !o.vlaky, L: 15.6, zije: false });
  else S.vag.slice(0, 2).forEach((c, i) => odstavna(g, r, i, c, m, o.on));
  // co odtud jezdí, to na zadní koleji taky stojí: drezína, a až se rozjedou vlaky, poslední metro
  if (s !== 8 && (s !== 10 || o.stoji))
    if (o.vlaky) vagon(g, rng(hash('posledni' + s)), 22.2, STANICE_M[8].vag[0], { tma: !o.on, L: 15.4, zije: false });
    else {
      g.at(29.5, -0.86, 1.5, g => addProp(g, 'drezina' as any, 7 + s, { on: o.on }));
      // prkno z nástupiště
      kv(g, 29, -0.06, 2.35, 30, 0.02, 3.3, '#7a5a38', { j: 0.08 });
    }
  // návěstidla na konci nástupiště: na zadní koleji svítí jedna barva, zastavěnou přední nikdo neřídí
  for (const z of [2.8, 15.2]) {
    const zad = z < 9,
      volno = zad && o.vlaky && (s !== 10 || !!o.stoji),
      stuj = zad && !volno;
    g.at(57.4, 0, z, g => {
      g.cyl(0.04, 0.05, 1.9, '#4a4640', { seg: 6 });
      g.at(0, 1.6, 0, g => g.box(0.24, 0.6, 0.2, '#22201d'));
      g.at(0, 1.98, 0.12, g => g.sph(0.07, stuj ? '#ff4a34' : '#3a1a16', { e: stuj ? (o.on ? 1 : 0.3) : 0, seg: 7 }));
      g.at(0, 1.76, 0.12, g => g.sph(0.07, volno ? '#5aff8a' : '#24402e', { e: volno ? 1 : 0, seg: 7 }));
    });
  }
  for (const x of LUSTRY) g.at(x, 0, 9, g => lustr(g, r, m[2], sv, o.on && (s !== 10 || lustryVolok()), sloh));
  const T = new THREE.Mesh(g.build(), wmat({ grunge: 0.55, snow: 0, double: true, key: 'mstan' }));
  T.receiveShadow = T.castShadow = true;
  G.add(T);
  // mozaiky
  S.moz.forEach((k, i) => {
    const t = mozaika(k, s * 7 + i),
      M = new THREE.Mesh(
        new THREE.PlaneGeometry(9, 2.8),
        new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: o.on ? (s === 10 ? 0.62 : 0.2) : 0.015 })
      );
    M.position.set([10.5, 29, 47.5][i], 4.7, 0.09);
    G.add(M);
  });
  return G;
}

/** Zbytek stanice, který je vidět jen z očí: přední řada sloupů s oblouky, zeď za přední kolejí, pravé čelo a klenba. */
export function klenbaStanice(s: number): THREE.Group {
  const S = STANICE_M[s],
    g = new GB(740 + s),
    m = S.m,
    [m0, m1, kov] = m,
    sloh = SLOH[s],
    G = new THREE.Group();
  // přední polovina je zadní polovina otočená o půl kruhu: stanice je souměrná
  g.push()
    .t(MH_L + 1, 0, MH_D)
    .ry(PI);
  arkada(g, sloh, m, 1.02);
  g.pop();
  g.push().t(MH_L, 0, MH_D).ry(PI);
  stenaStanice(g, false, 0, MH_L, m);
  for (const x of [0.4, 5.6, 15.4, 24.1, 33.9, 42.6, 52.4, 57.6]) {
    kv(g, x - 0.36, 0, 0, x + 0.36, 6.1, 0.2, tm(m0, 0.92), { j: 0.05 });
    kv(g, x - 0.46, 5.7, 0, x + 0.46, 5.9, 0.3, kov);
    kv(g, x - 0.46, 3.1, 0, x + 0.46, 3.3, 0.28, kov);
  }
  const N = S.ru.length * 0.55 + 1.5;
  kv(g, 29 - N / 2, 2.6, 0, 29 + N / 2, 3.5, 0.18, tm(m0, 0.55), { j: 0.03 });
  g.at(29, NAPIS_Y, 0.2, g => napis(g, S.ru, 0.64, '#8a8270', { hl: 0.07, t: 0.13 }));
  // čelo stanice: slepá zeď mezi dvěma ústími
  stenaStanice(g, true, 3, 15, m, 0);
  kv(g, 0, 6.1, 0, 0.28, 6.5, MH_D, m0);
  for (const z0 of [0, 15]) usti(g, z0, m);
  g.pop();
  // klenby: nad kolejemi nižší, uprostřed vysoká. Žebra jdou od sloupu ke sloupu
  const svetla = tm(m1, 1.12),
    lod = (z0: number, z1: number, y0: number, y1: number, H: number, n: number) => {
      const bod = (q: number): [number, number] => {
        const u = q / n;
        return [z0 + (z1 - z0) * (0.5 - 0.5 * Math.cos(u * PI)), y0 + (y1 - y0) * u + H * Math.sin(u * PI)];
      };
      for (let x = 0; x < MH_L; x += 1) {
        // sloupy stojí na 4,5 + 5k: nad nimi je pas, mezi nimi kazety
        const zebro = (x + 1) % 5 === 0;
        for (let q = 0; q < n; q++) {
          const [a, c] = bod(q),
            [b, d] = bod(q + 1),
            v = zebro ? 0.1 : 0;
          g.quad([x, c - v, a], [x + 1, c - v, a], [x + 1, d - v, b], [x, d - v, b], zebro ? tm(m0, 0.95) : q & 1 ? svetla : tm(svetla, 0.9), {
            j: 0.03
          });
          if (!zebro && q & 1) {
            // kazeta: o kousek hlubší pole
            const k = 0.16,
              L = (p: number, t: number) => p + (t - p) * k;
            g.quad(
              [x + k, L(c, d) - 0.012, L(a, b)],
              [x + 1 - k, L(c, d) - 0.012, L(a, b)],
              [x + 1 - k, L(d, c) - 0.012, L(b, a)],
              [x + k, L(d, c) - 0.012, L(b, a)],
              tm(svetla, 0.74),
              { j: 0.03 }
            );
          }
        }
      }
    };
  lod(0.02, 5.55, 6.55, 5.9, 0.85, 8);
  lod(5.45, 12.55, 5.9, 5.9, 2.7, 13);
  lod(12.45, MH_D - 0.02, 5.9, 6.55, 0.85, 8);
  // čela kleneb a závěsy lustrů až nahoru
  for (const x of [0, MH_L]) g.quad([x, 5.8, 0], [x, 5.8, MH_D], [x, 8.8, MH_D], [x, 8.8, 0], tm(m1, 0.7), { j: 0.03 });
  for (const x of LUSTRY) {
    g.at(x, 6.7, 9, g => g.cyl(0.03, 0.03, 1.9, tm(kov, 0.6), { seg: 5 }));
    g.at(x, 8.42, 9, g => g.cyl(0.55, 0.34, 0.14, kov, { seg: 12 }));
  }
  const T = new THREE.Mesh(g.build(), wmat({ grunge: 0.55, snow: 0, double: true, key: 'mstan' }));
  T.receiveShadow = true;
  G.add(T);
  return G;
}
/** Strop tunelu a stěna, která shora chybí, aby bylo dovnitř vidět. */
export function klenbaTunelu(t: number): THREE.Group {
  const T = tvarTunelu(t),
    k = TUNELY[t].k,
    g = new GB(940 + t),
    G = new THREE.Group(),
    barva = BARVA_T[k] || BARVA_T.jiny;
  if (k === 'most') {
    // most má stejné oblouky z obou stran
    const z = T.dr[0].b[0][1];
    for (let i = 0; i < 4; i++)
      for (let q = 0; q < 14; q++) {
        const X = (p: number) => i * 16 + (p / 14) * 16,
          Y = (p: number) => 5.2 * Math.sin((p / 14) * PI) - 0.3;
        lano(g, [X(q), Y(q), z + 3.2], [X(q + 1), Y(q + 1), z + 3.2], 0, 0.2, '#4d5c58', 1, 5);
        if (q) lano(g, [X(q), Y(q), z + 3.2], [X(q), -0.3, z + 3.2], 0, 0.05, '#5a6a66', 1);
      }
  } else
    T.dr.forEach((d, ktera) => {
      const jina = (q: number) =>
          T.dr.some((e, j) => j !== ktera && e.b.some(([x, z], w) => Math.hypot(x - d.b[q][0], z - d.b[q][1]) < e.w[w] * 0.8)),
        n = d.b.length,
        N = normaly(d),
        at = (i: number, q: number, y: number): V3 => [d.b[i][0] + N[i][0] * q, y, d.b[i][1] + N[i][1] * q],
        vyk = ktera ? [] : T.vyk,
        vedle = (i: number, s: number) => vyk.some(v => Math.abs(v.i - i) < 3 && N[v.i][0] * s * v.nx + N[v.i][1] * s * v.nz > 0);
      for (let i = 0; i + 1 < n; i++) {
        const zebro = i % 2 === 0,
          v = zebro ? -0.07 : 0,
          c = zebro ? barva[1] : barva[0],
          kriz = T.dr.length > 1 && jina(i);
        for (const s of [-1, 1]) {
          // stěna nahrazuje tu, kterou shora vidět není; nad výklenkem je jen její vršek
          const H = vyskaZdi(N[i], s),
            od = H < 3.4 ? 0 : vedle(i, s) ? 2.4 : 9;
          if (!kriz)
            for (let q = 0; q + 1 < PROFIL.length; q++) {
              const [a0, y0] = PROFIL[q],
                [a1, y1] = PROFIL[q + 1];
              if (y0 < od) continue;
              const o = 0.004,
                sh = 1 - q * 0.09;
              g.quad(
                at(i, s * (d.w[i] + 0.35 + a0 + v - o), y0),
                at(i + 1, s * (d.w[i + 1] + 0.35 + a0 + v - o), y0),
                at(i + 1, s * (d.w[i + 1] + 0.35 + a1 + v - o), y1),
                at(i, s * (d.w[i] + 0.35 + a1 + v - o), y1),
                c,
                { j: 0.09 },
                [sh, sh, sh - 0.08, sh - 0.08]
              );
            }
          // vrchol klenby
          const P: [number, number][] = [
            [1, 3.4],
            [0.62, 3.86],
            [0.3, 4.06],
            [0, 4.12]
          ];
          for (let q = 0; q < 3; q++) {
            const X = (j: number, u: number) => s * (d.w[j] + 0.35 - 0.85 + v) * u;
            g.quad(
              at(i, X(i, P[q][0]), P[q][1] + v),
              at(i + 1, X(i + 1, P[q][0]), P[q][1] + v),
              at(i + 1, X(i + 1, P[q + 1][0]), P[q + 1][1] + v),
              at(i, X(i, P[q + 1][0]), P[q + 1][1] + v),
              c,
              { j: 0.09 },
              [0.55, 0.55, 0.45, 0.45]
            );
          }
        }
      }
      // konce vedou do tmy: trouba běží ještě kus za poslední dlaždici, ať se hráč nepostaví za černou plochu
      for (const [i, j] of [
        [0, 1],
        [n - 1, n - 2]
      ]) {
        const l = Math.hypot(d.b[i][0] - d.b[j][0], d.b[i][1] - d.b[j][1]) || 1,
          e = [(d.b[i][0] - d.b[j][0]) / l, (d.b[i][1] - d.b[j][1]) / l],
          ven = (p: V3, k: number): V3 => [p[0] + e[0] * k, p[1], p[2] + e[1] * k],
          q = d.w[i] + 0.9;
        g.quad(ven(at(i, -q, -0.2), 2.6), ven(at(i, q, -0.2), 2.6), ven(at(i, q, 4.3), 2.6), ven(at(i, -q, 4.3), 2.6), '#050505', { j: 0 });
        g.quad(at(i, -q, 0), at(i, q, 0), ven(at(i, q, 0), 2.6), ven(at(i, -q, 0), 2.6), '#26241f', { j: 0.05 }, [0.9, 0.9, 0.1, 0.1]);
        for (const s of [-1, 1]) {
          const R: [number, number][] = [
            ...PROFIL.map(([a, y]) => [d.w[i] + 0.35 + a, y] as [number, number]),
            [(d.w[i] - 0.5) * 0.3, 4.06],
            [0, 4.12]
          ];
          for (let k = 0; k + 1 < R.length; k++)
            g.quad(
              at(i, s * R[k][0], R[k][1]),
              ven(at(i, s * R[k][0], R[k][1]), 2.6),
              ven(at(i, s * R[k + 1][0], R[k + 1][1]), 2.6),
              at(i, s * R[k + 1][0], R[k + 1][1]),
              barva[0],
              { j: 0.05 },
              [0.9, 0.1, 0.1, 0.9]
            );
        }
      }
      for (const q of vyk) {
        // strop výklenku
        const w = d.w[q.i];
        g.at(
          d.b[q.i][0],
          0,
          d.b[q.i][1],
          g => g.quad([-1.2, 2.5, w + 0.1], [1.2, 2.5, w + 0.1], [1.2, 2.5, w + 2.1], [-1.2, 2.5, w + 2.1], '#4f4a42', { j: 0.05 }),
          Math.atan2(q.nx, q.nz)
        );
      }
    });
  const M = new THREE.Mesh(g.build(), wmat({ grunge: 0.9, snow: 0, double: true, key: 'mtun' }));
  M.receiveShadow = true;
  G.add(M);
  return G;
}

// ═════════════ jak vypadá tunel ═════════════
export interface StavTunelu {
  /** už se tudy chodí: svítí tu nouzové lampy */ on: boolean;
  /** na mostě leží sníh */ snih?: boolean;
}
const PROFIL: P2[] = [
  [0, 0],
  [0.34, 0.8],
  [0.42, 1.6],
  [0.24, 2.4],
  [-0.25, 3.05],
  [-0.85, 3.4]
];
/** Kolmice k ose dráhy. */
const normaly = (d: Draha): P2[] =>
  d.b.map((_, i) => {
    const a = d.b[Math.max(0, i - 1)],
      b = d.b[Math.min(d.b.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  });
/** Zeď vzadu je celá, vpředu z ní zbývá jen obruba. */
const vyskaZdi = (N: P2, s: number) => lerp(0.3, 3.4, Math.max(0, Math.min(1, (-(N[0] + N[1]) * s * Math.SQRT1_2 - 0.02) / 0.22)));
/** Podlaha, koleje, žebrovaná zeď a výklenky podél osy. */
function draha(
  g: GB,
  r: Rng,
  d: Draha,
  vyk: TvarTunelu['vyk'],
  o: { bez?: boolean; barva: [string, string]; koleje?: boolean; pristup?: (i: number) => boolean }
) {
  const n = d.b.length,
    N = normaly(d),
    at = (i: number, q: number, y: number): V3 => [d.b[i][0] + N[i][0] * q, y, d.b[i][1] + N[i][1] * q];
  for (let i = 0; i + 2 < n + 1; i += 2) {
    const j = Math.min(n - 1, i + 2),
      w0 = d.w[i] + 0.5,
      w1 = d.w[j] + 0.5;
    if (j <= i) break;
    g.quad(at(i, -w0, 0), at(j, -w1, 0), at(j, w1, 0), at(i, w0, 0), r.pick(['#3d3833', '#38342f', '#433d37']), { j: 0.12 });
  }
  if (o.koleje !== false) {
    for (let i = 1; i < n - 1; i += 2) {
      const [a, b] = [at(i, -1.1, 0.02), at(i, 1.1, 0.02)],
        t: P2 = [-N[i][1], N[i][0]],
        k = 0.13,
        c = r.pick(['#4f3f30', '#463829', '#5a4735']),
        P = (p: V3, s: number, y: number): V3 => [p[0] + t[0] * k * s, y, p[2] + t[1] * k * s];
      g.quad(P(a, 1, 0.1), P(b, 1, 0.1), P(b, -1, 0.1), P(a, -1, 0.1), c, { j: 0.12 });
      g.quad(P(a, -1, 0.1), P(b, -1, 0.1), P(b, -1, 0), P(a, -1, 0), tm(c, 0.6));
      g.quad(P(a, 1, 0), P(b, 1, 0), P(b, 1, 0.1), P(a, 1, 0.1), tm(c, 0.6));
    }
    for (const q of [-0.76, 0.76])
      g.tube(
        d.b.filter((_, i) => i % 2 === 0 || i === n - 1).map((_, i) => at(Math.min(n - 1, i * 2), q, 0.17)),
        0.055,
        '#9a8f80',
        { seg: 5 }
      );
  }
  if (o.bez) return;
  const vedle = (i: number, s: number) => vyk.some(v => Math.abs(v.i - i) < 3 && N[v.i][0] * s * v.nx + N[v.i][1] * s * v.nz > 0);
  for (const s of [-1, 1]) {
    for (let i = 0; i + 1 < n; i++) {
      if (o.pristup?.(i)) continue;
      const H = vyskaZdi(N[i], s);
      if (H > 0.4 && vedle(i, s)) continue;
      const zebro = i % 2 === 0,
        c = zebro ? o.barva[1] : o.barva[0];
      for (let k = 0; k + 1 < PROFIL.length; k++) {
        const [a0, y0] = PROFIL[k],
          [a1, y1] = PROFIL[k + 1];
        if (y0 >= H) break;
        const u = Math.min(1, (H - y0) / (y1 - y0)),
          y = y0 + (y1 - y0) * u,
          a = a0 + (a1 - a0) * u,
          v = zebro ? -0.07 : 0,
          p = at(i, s * (d.w[i] + 0.35 + a0 + v), y0),
          q = at(i + 1, s * (d.w[i + 1] + 0.35 + a0 + v), y0),
          e = at(i + 1, s * (d.w[i + 1] + 0.35 + a + v), y),
          f = at(i, s * (d.w[i] + 0.35 + a + v), y),
          sh = 1 - k * 0.09;
        if (s > 0) g.quad(p, q, e, f, c, { j: 0.09 }, [sh, sh, sh - 0.08, sh - 0.08]);
        else g.quad(q, p, f, e, c, { j: 0.09 }, [sh, sh, sh - 0.08, sh - 0.08]);
      }
    }
    // kabely podél zadní zdi
    for (const y of [1.15, 1.32, 1.5]) {
      let U: V3[] = [];
      const konec = () => {
        if (U.length > 1) g.tube(U, 0.035, y === 1.32 ? '#4a2a22' : '#23211f', { seg: 4 });
        U = [];
      };
      for (let i = 0; i < n; i += 2) {
        const zad = -(N[i][0] + N[i][1]) * s * Math.SQRT1_2;
        if (zad > 0.24 && !vedle(i, s) && !o.pristup?.(i)) U.push(at(i, s * (d.w[i] + 0.56), y - ((i >> 1) % 3 === 1 ? 0.05 : 0)));
        else konec();
      }
      konec();
    }
  }
}
/** Výklenek: betonová kapsa ve zdi, nad ní červené číslo. */
function vyklenek(g: GB, v: TvarTunelu['vyk'][0], d: Draha, i: number) {
  const [x, z] = d.b[v.i],
    w = d.w[v.i],
    a = Math.atan2(v.nx, v.nz);
  g.at(
    x,
    0,
    z,
    g => {
      const z0 = w + 0.1,
        z1 = w + 2.1;
      g.quad([-1.2, 0.01, z0 - 0.4], [1.2, 0.01, z0 - 0.4], [1.2, 0.01, z1], [-1.2, 0.01, z1], '#4a453f', { j: 0.08 });
      g.quad([1.2, 0, z1], [-1.2, 0, z1], [-1.2, 2.5, z1], [1.2, 2.5, z1], '#6f685e', { j: 0.06 });
      g.quad([-1.2, 0, z1], [-1.2, 0, z0], [-1.2, 2.5, z0], [-1.2, 2.5, z1], '#5f594f', { j: 0.06 });
      g.quad([1.2, 0, z0], [1.2, 0, z1], [1.2, 2.5, z1], [1.2, 2.5, z0], '#5f594f', { j: 0.06 });
      kv(g, -1.35, 2.5, z0 - 0.1, 1.35, 2.72, z0 + 0.1, '#7a7266');
      g.quad([0.5, 1.5, z1 - 0.02], [-0.5, 1.5, z1 - 0.02], [-0.5, 2, z1 - 0.02], [0.5, 2, z1 - 0.02], i % 2 ? '#a8452e' : '#b08a3a', { e: 0.12 });
    },
    a
  );
}
const BARVA_T: Record<string, [string, string]> = {
  voda: ['#3f4a48', '#4c5a56'],
  krysy: ['#4a4038', '#584c42'],
  zaval: ['#51473c', '#615446'],
  tma: ['#3a3838', '#474444'],
  hudba: ['#3e3a4a', '#4b4658'],
  ticho: ['#4a4a48', '#575653'],
  jiny: ['#48443e', '#57524a']
};
/** Celý tunel; co se v něm hýbe, to dodá hra. */
export function teloTunelu(t: number, o: StavTunelu): THREE.Group {
  const T = tvarTunelu(t),
    k = TUNELY[t].k,
    g = new GB(900 + t),
    r = rng(hash('telo' + t)),
    G = new THREE.Group(),
    barva = BARVA_T[k] || BARVA_T.jiny;
  if (k === 'most') {
    // mostovka nad řekou: trámy, plech a po stranách zábradlí
    const z = T.dr[0].b[0][1];
    for (let x = 0; x < MT_L; x += 1) {
      g.quad([x, 0, z + 2.6], [x + 1, 0, z + 2.6], [x + 1, 0, z - 2.6], [x, 0, z - 2.6], r.pick(['#4a4844', '#44423e', '#504d48']), { j: 0.1 });
      if (r.ch(0.4) && o.snih)
        g.quad([x, 0.012, z + 2.6], [x + 1, 0.012, z + 2.6], [x + 1, 0.012, z + 1.9], [x, 0.012, z + 1.9], '#c9d6de', { j: 0.05 });
    }
    draha(g, r, T.dr[0], [], { bez: true, barva });
    for (const [q, h] of [
      [-2.6, 1.15],
      [2.6, 1]
    ] as P2[]) {
      for (let x = 0; x <= MT_L; x += 2) kv(g, x - 0.05, -0.4, z + q - 0.05, x + 0.05, h, z + q + 0.05, '#5a6a66', { j: 0.05 });
      for (const y of [0.5, h]) kv(g, 0, y - 0.03, z + q - 0.03, MT_L, y + 0.03, z + q + 0.03, '#6f827c');
    }
    // velké oblouky za severním zábradlím
    for (let i = 0; i < 4; i++)
      for (let q = 0; q < 14; q++) {
        const X = (p: number) => i * 16 + (p / 14) * 16,
          Y = (p: number) => 5.2 * Math.sin((p / 14) * PI) - 0.3;
        lano(g, [X(q), Y(q), z - 3.2], [X(q + 1), Y(q + 1), z - 3.2], 0, 0.2, '#4d5c58', 1, 5);
        if (q) lano(g, [X(q), Y(q), z - 3.2], [X(q), -0.3, z - 3.2], 0, 0.05, '#5a6a66', 1);
      }
    kv(g, 0, -1, z - 3, MT_L, -0.35, z + 2.8, '#33403d', { j: 0.05 });
  } else {
    for (const [i, d] of T.dr.entries()) {
      // tam, kde se chodby scházejí, zeď není
      const jina = (q: number) => T.dr.some((e, j) => j !== i && e.b.some(([x, z], w) => Math.hypot(x - d.b[q][0], z - d.b[q][1]) < e.w[w] * 0.8));
      draha(g, r, d, i ? [] : T.vyk, { barva, pristup: T.dr.length > 1 ? jina : undefined, koleje: k !== 'zaval' || undefined });
    }
    T.vyk.forEach((v, i) => vyklenek(g, v, T.dr[0], i));
  }
  if (o.on && k !== 'most') {
    // nouzové lampy: tudy už se chodí
    const d = T.dr[0];
    for (let i = 8; i < d.b.length - 6; i += 22) {
      const a = d.b[i - 1],
        b = d.b[i + 1],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let nx = (b[1] - a[1]) / l,
        nz = -(b[0] - a[0]) / l;
      if (nx + nz > 0) ((nx = -nx), (nz = -nz));
      g.at(d.b[i][0] + nx * (d.w[i] + 0.4), 2.1, d.b[i][1] + nz * (d.w[i] + 0.4), g => {
        g.sph(0.13, '#ffc56a', { e: 1, seg: 7 });
        g.at(0, 0.12, 0, g => g.cyl(0.05, 0.16, 0.08, '#4a4640', { seg: 7 }));
      });
    }
  }
  const M = new THREE.Mesh(g.build(), wmat({ grunge: 0.9, snow: 0, double: true, key: 'mtun' }));
  M.receiveShadow = M.castShadow = true;
  G.add(M);
  return G;
}
/** Kde v prošlém tunelu svítí nouzové lampy: [x, y, z]. */
export const lampyTunelu = (t: number): V3[] => {
  const T = tvarTunelu(t),
    d = T.dr[0],
    o: V3[] = [];
  if (TUNELY[t].k === 'most') return o;
  for (let i = 8; i < d.b.length - 6; i += 22) o.push([d.b[i][0], 2.1, d.b[i][1]]);
  return o;
};

// ═════════════ drobnosti v tunelech ═════════════
/** Věci, které do tunelu přidává až hra: jejich tvar se staví jednou a drží se. */
const DROB = new Map<string, THREE.BufferGeometry>();
let drobM: THREE.Material | null = null;
const KABATY = ['#3d4a3a', '#4a3a34', '#33404e', '#5a4a34', '#3a3440'];
function drobnost(k: string, g: GB) {
  const r = rng(hash(k)),
    n = +k.slice(-1) || 0;
  if (k === 'lucerna') {
    kv(g, -0.05, 0.28, -0.1, 0.05, 0.36, 0.3, '#4a4038');
    g.at(0, 0, 0.26, g => {
      g.cyl(0.13, 0.13, 0.05, '#5a4a34', { seg: 8 });
      g.at(0, 0.05, 0, g => g.cyl(0.1, 0.1, 0.2, '#d9a050', { seg: 8, e: 0.28 }));
      g.at(0, 0.25, 0, g => g.cyl(0.03, 0.14, 0.08, '#4a3c2c', { seg: 8 }));
    });
  } else if (k.startsWith('svicka')) {
    kv(g, -0.32, 0, -0.22, 0.32, 0.55, 0.22, '#5f4a34', { j: 0.08, top: '#7a6246' });
    g.at(0.06, 0.55, 0, g => {
      g.cyl(0.05, 0.05, 0.16, '#e0d8c0', { seg: 7 });
      if (n) g.at(0, 0.2, 0, g => g.push().s(1, 1.9, 1).sph(0.045, '#ffd27a', { seg: 7, e: 1 }).pop());
    });
  } else if (k.startsWith('kamen')) {
    const c = ['#6a6054', '#5c5349', '#77695a'][n];
    for (let i = 0; i < 3; i++)
      g.push()
        .t(r.f(-0.3, 0.3), 0.25 + r.f(0, 0.2), r.f(-0.3, 0.3))
        .ry(r.f(0, 3))
        .rx(r.f(-0.5, 0.5))
        .t(-0.35, -0.3, -0.35)
        .box(r.f(0.5, 0.85), r.f(0.4, 0.7), r.f(0.5, 0.8), tm(c, r.f(0.85, 1.15)), { j: 0.12 })
        .pop();
  } else if (k === 'hromada') {
    for (let i = 0; i < 34; i++) {
      const a = r.f(0, 6.3),
        q = r.f(0, 1.5),
        h = Math.max(0, 1.5 - q) * r.f(0.5, 1),
        w = r.f(0.3, 0.75);
      g.push()
        .t(Math.cos(a) * q, h, Math.sin(a) * q)
        .ry(r.f(0, 3))
        .rx(r.f(-0.6, 0.6))
        .rz(r.f(-0.6, 0.6))
        .t(-w / 2, -w / 3, -w / 2)
        .box(w, w * 0.7, w, r.pick(['#6a6054', '#5c5349', '#77695a', '#4e463e']), { j: 0.12 })
        .pop();
    }
    for (const [x, z, a] of [
      [-0.6, 0.3, 0.5],
      [0.7, -0.2, -0.9]
    ])
      g.push().t(x, 0.9, z).ry(a).rz(0.5).t(-1.1, 0, -0.08).box(2.2, 0.16, 0.16, '#5a4632', { j: 0.1 }).pop();
  } else if (k.startsWith('kabat')) {
    // věšák, ramena, dlouhá látka a nad tím čepice: na první pohled člověk
    const c = KABATY[n],
      dl = r.f(0.78, 0.98);
    kv(g, -0.3, 1.74, -0.12, 0.3, 1.8, 0, '#4a4038');
    g.push().s(1, 1, 0.55);
    g.at(0, 1.62 - dl, 0.24, g => g.cyl(0.24, 0.33, dl, c, { seg: 9, j: 0.1 }));
    g.pop();
    for (const q of [-1, 1])
      g.push()
        .t(q * 0.27, 1.5, 0.12)
        .rz(q * 0.12)
        .t(0, -0.62, 0)
        .cyl(0.075, 0.095, 0.62, tm(c, 0.88), { seg: 7, j: 0.08 })
        .pop();
    kv(g, -0.13, 1.56, 0.02, 0.13, 1.68, 0.22, tm(c, 1.25));
    if (n !== 2) {
      g.at(0, 1.72, 0.1, g => g.cyl(0.15, 0.17, 0.13, tm(c, 0.7), { seg: 9 }));
      if (n % 2) g.at(0, 1.71, 0.12, g => g.cyl(0.22, 0.22, 0.02, '#201c1a', { seg: 9 }));
    }
    if (n === 3) kv(g, -0.16, 1.1, 0.24, 0.04, 1.56, 0.28, '#a8452e');
  }
}
export function zdiTunelu(k: string): THREE.Object3D {
  if (k === 'kuzel') {
    // světlo lampy na zemi: vějíř, který slábne do dálky
    const n = 14,
      P: number[] = [0, 0, 0],
      C: number[] = [0.5, 0.42, 0.3],
      I: number[] = [];
    for (const [q, s] of [
      [3, 0.34],
      [9, 0]
    ])
      for (let i = 0; i <= n; i++) {
        const a = lerp(-0.62, 0.62, i / n),
          m = 1 - Math.abs(i / n - 0.5) * 1.5;
        P.push(Math.cos(a) * q, 0, Math.sin(a) * q);
        C.push(s * m, s * 0.84 * m, s * 0.6 * m);
      }
    for (let i = 0; i < n; i++) {
      I.push(0, 2 + i, 1 + i);
      const a = 1 + i,
        b = a + n + 1;
      I.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setIndex(I);
    const o = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    o.renderOrder = 4;
    return o;
  }
  let g = DROB.get(k);
  if (!g) {
    const b = new GB(hash(k) & 1023);
    drobnost(k, b);
    DROB.set(k, (g = b.build()));
  }
  drobM ||= wmat({ grunge: 0.8, snow: 0, double: true, key: 'mdrob' });
  const o = new THREE.Mesh(g, drobM);
  // sdílený tvar i látka: kdo tunel uklízí, tyhle nechá být
  o.userData.drz = true;
  o.castShadow = o.receiveShadow = true;
  return o;
}
/** Jeden vůz posledního metra; střed na nule, čelo na +X. */
export function vlakTunelu(on: boolean, i: number): THREE.Object3D {
  const k = 'vlak' + (on ? 1 : 0) + (i ? 1 : 0);
  let g = DROB.get(k);
  if (!g) {
    const b = new GB(77);
    b.t(0, 1.16, -1.51);
    vagon(b, rng(hash(k)), -3.35, on ? '#4a6a7c' : '#3a4448', { tma: !on, L: 6.7, zije: false });
    DROB.set(k, (g = b.build()));
  }
  drobM ||= wmat({ grunge: 0.8, snow: 0, double: true, key: 'mdrob' });
  const o = new THREE.Mesh(g, drobM);
  o.userData.drz = true;
  o.castShadow = true;
  return o;
}

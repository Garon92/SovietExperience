// Půdorysy veřejných budov tak, jak je nikdo nepostavil dvakrát. Schodiště a chodba drží stejné místo ve všech patrech,
// ale co je za kterými dveřmi, jak je to velké a čemu patro slouží, to má každá škola, nemocnice i úřad jinak.
import type { Rng } from '../core/rng';
import type { BK } from './panelak';
import { mirror, type RT, type Tpl } from './plan';

/** Druh místnosti, nejužší a nejširší. */
type V = [RT, number, number];
/** Řada místností podél chodby: co v ní být musí a z čeho se zbytek doplní. */
interface Rada {
  m?: V[];
  z: V[];
}
interface Patro {
  /** zadní řada */ b: Rada;
  /** průčelí */ f: Rada;
}
interface Chodbova {
  /** šířka a hloubka: zadní řada, chodba, průčelí */ w: number;
  h: [number, number, number];
  chodba: RT;
  /** kde může být schodiště (první sloupec) */ sch: [number, number];
  /** schodiště je v průčelí a vchází se rovnou do něj */ vpredu?: boolean;
  /** místnost, do které se vchází z ulice, a kde může mít střed */ vstup?: { v: V[]; kde: [number, number] };
  prizemi?: Patro[];
  patra: Patro[];
  /** úplně nahoře */ vrch?: Patro[];
}
const PIS = 'ABCDEFGIJKLMNOPQRSTUVWYZ',
  /** bez dveří, otevřené do chodby */ OTEVRENE = new Set<RT>(['cekarna', 'prepazky', 'posta', 'spol']),
  /** spojené i mezi sebou, když spolu sousedí */ SPOJENE = new Set<RT>([
    'ordinace',
    'sesterna',
    'kancelar',
    'reditel',
    'laborator',
    'kuchyn_v',
    'jidelna_v',
    'satna',
    'telocvicna',
    'satna_her',
    'hpokoj_l',
    'dilna'
  ]);
/** Rozdělí řadu na místnosti: každá má své meze a dohromady vyjdou přesně. */
function rozdel(r: Rng, w: number, { m = [], z }: Rada): [RT, number][] {
  if (w <= 0) return [];
  const L: V[] = [];
  let min = 0,
    max = 0;
  const dej = (v: V) => (L.push(v), (min += v[1]), (max += v[2]));
  for (const v of m) if (min + v[1] <= w) dej(v);
  // co se do řady nevejde ani nejužší, to se do ní nedá; nic se neopakuje, dokud je z čeho brát
  for (let kolo = 0; max < w && kolo < 6; kolo++) for (const v of r.shuf(z)) if (max < w && min + v[1] <= w) dej(v);
  if (r.ch(0.4)) {
    const v = r.shuf(z).find(v => min + v[1] <= w && !L.some(q => q[0] === v[0]));
    if (v) dej(v);
  }
  if (!L.length) dej([z[0][0], w, w]);
  const S = L.map(v => v[1]);
  for (let zb = w - min; zb > 0; zb--) {
    const K = S.map((_, i) => i).filter(i => S[i] < L[i][2]);
    S[K.length ? r.pick(K) : r.int(0, S.length - 1)]++;
  }
  return r.shuf(L.map((v, i) => [v[0], S[i]] as [RT, number]));
}
/** Jedno patro s chodbou uprostřed. */
function patroChodby(r: Rng, d: Chodbova, p: Patro, s: number, vch?: { v: V; x: number; w: number }): Tpl {
  const map: Record<string, RT> = { '0': 'schody', H: d.chodba },
    dv: string[] = [],
    volne: string[] = [];
  let n = 0;
  const kus = (t: RT, w: number, naChodbu = true) => {
      const c = PIS[n++];
      map[c] = t;
      if (naChodbu) (OTEVRENE.has(t) ? volne : dv).push('H' + c);
      return c.repeat(w);
    },
    radek = (w: number, q: Rada) => {
      const od = n,
        L = rozdel(r, w, q),
        o = L.map(([t, k]) => kus(t, k)).join('');
      for (let i = 1; i < L.length; i++) if (SPOJENE.has(L[i][0]) && SPOJENE.has(L[i - 1][0]) && r.ch(0.5)) dv.push(PIS[od + i - 1] + PIS[od + i]);
      return o;
    },
    // povinné místnosti se rozdělí na obě strany schodů nebo vchodu podle toho, kam se vejdou
    dve = (w1: number, w2: number, q: Rada, stred: string) => {
      const A: V[] = [],
        B: V[] = [];
      let a = 0,
        b = 0;
      for (const v of r.shuf(q.m || []))
        if (a + v[1] <= w1 && (b + v[1] > w2 || w1 - a >= w2 - b)) (A.push(v), (a += v[1]));
        else if (b + v[1] <= w2) (B.push(v), (b += v[1]));
      return radek(w1, { m: A, z: q.z }) + stred + radek(w2, { m: B, z: q.z });
    },
    zad = d.vpredu ? radek(d.w, p.b) : dve(s, d.w - s - 4, p.b, '0000'),
    prd = d.vpredu
      ? dve(s, d.w - s - 4, p.f, '0000')
      : vch
        ? dve(vch.x, d.w - vch.x - vch.w, p.f, (() => ((n += 1), (map[PIS[n - 1]] = vch.v[0]), PIS[n - 1].repeat(vch.w)))())
        : radek(d.w, p.f);
  dv.push('H0');
  if (vch) {
    const c = prd[vch.x];
    (OTEVRENE.has(vch.v[0]) ? volne : dv).push('H' + c);
    dv.push(c + '!');
  }
  return {
    rows: [...Array(d.h[0]).fill(zad), ...Array(d.h[1]).fill('H'.repeat(d.w)), ...Array(d.h[2]).fill(prd)],
    map,
    doors: dv,
    ...(volne.length ? { volne } : {})
  };
}
const T = (rows: [string, number][], map: Record<string, RT>, doors: string, volne = ''): Tpl => ({
  rows: rows.flatMap(([s, n]) => Array(n).fill(s)),
  map: { '0': 'schody', ...map },
  doors: doors.split(' '),
  ...(volne ? { volne: volne.split(' ') } : {})
});
const U: V = ['umyvarna', 3, 6],
  KAN: V = ['kancelar', 4, 7],
  SPOL: V = ['spol', 5, 9],
  KUR: V = ['kurarna', 3, 5],
  VRA: V = ['vratnice', 3, 5],
  CEL: V = ['cela', 3, 5];
export const CHODBOVE: Partial<Record<BK, Chodbova>> = {
  skola: {
    w: 30,
    h: [6, 2, 3],
    chodba: 'chodba',
    sch: [11, 15],
    vpredu: true,
    prizemi: [
      { b: { m: [['jidelna', 6, 9]], z: [['trida', 7, 9], ['druzina', 6, 9], ['kabinet', 4, 5]] }, f: { m: [['satna', 5, 8], VRA], z: [KAN, ['koupelna', 4, 5], ['sborovna', 5, 8]] } }, // prettier-ignore
      { b: { m: [['telocvicna', 12, 16], ['jidelna', 6, 8]], z: [['trida', 7, 9], ['druzina', 6, 9]] }, f: { m: [['satna', 5, 8], ['koupelna', 4, 5]], z: [VRA, KAN, ['ordinace', 4, 6]] } }, // prettier-ignore
      { b: { m: [['druzina', 7, 10], ['jidelna', 6, 8]], z: [['trida', 7, 9], ['knihovna', 6, 8]] }, f: { m: [['satna', 5, 8]], z: [VRA, KAN, ['koupelna', 4, 5], ['ordinace', 4, 6]] } } // prettier-ignore
    ],
    patra: [
      { b: { m: [['trida', 7, 9], ['trida', 7, 9]], z: [['trida', 7, 9], ['kabinet', 4, 5]] }, f: { m: [['koupelna', 4, 5]], z: [['sborovna', 6, 9], KAN, ['kabinet', 4, 6]] } }, // prettier-ignore
      { b: { m: [['hudebna', 7, 9], ['trida', 7, 9]], z: [['vystava_m', 7, 10], ['knihovna', 6, 9], ['trida', 7, 9]] }, f: { m: [['koupelna', 4, 5]], z: [['kabinet', 4, 6], KAN, ['sborovna', 6, 9]] } }, // prettier-ignore
      { b: { m: [['telocvicna', 12, 16]], z: [['trida', 7, 9], ['kabinet', 4, 5]] }, f: { m: [['satna', 5, 8], ['koupelna', 4, 5]], z: [['kabinet', 4, 6], ['ordinace', 4, 6]] } }, // prettier-ignore
      { b: { m: [['rysovna', 7, 10], ['dilna', 7, 9]], z: [['trida', 7, 9], ['kabinet', 4, 5]] }, f: { m: [['koupelna', 4, 5]], z: [['kabinet', 4, 6], ['sborovna', 6, 9], KAN] } } // prettier-ignore
    ]
  },
  poliklinika: {
    w: 20,
    h: [4, 3, 4],
    chodba: 'chodba',
    sch: [6, 10],
    vpredu: true,
    prizemi: [
      { b: { m: [['ordinace', 4, 5], ['ordinace', 4, 5]], z: [['ordinace', 4, 5], ['rentgen', 4, 6], ['sesterna', 3, 5]] }, f: { m: [['cekarna', 6, 8]], z: [['lekarna', 4, 6], ['koupelna', 3, 5], ['sklad', 3, 5]] } }, // prettier-ignore
      { b: { m: [['lekarna', 5, 7]], z: [['ordinace', 4, 5], ['ordinace', 4, 5], ['sesterna', 3, 5]] }, f: { m: [['cekarna', 6, 9]], z: [['koupelna', 3, 5], VRA] } } // prettier-ignore
    ],
    patra: [
      { b: { m: [['rehabilitace', 7, 10]], z: [['ordinace', 4, 5], ['sesterna', 3, 5]] }, f: { z: [['cekarna', 4, 8], ['koupelna', 3, 5], ['sklad', 3, 5]] } }, // prettier-ignore
      {
        b: {
          m: [['detska_h', 6, 9]],
          z: [
            ['ordinace', 4, 5],
            ['sesterna', 3, 5]
          ]
        },
        f: { z: [['cekarna', 4, 8], ['koupelna', 3, 5], KAN] }
      },
      { b: { m: [['ordinace', 4, 5], ['ordinace', 4, 5]], z: [['rentgen', 4, 6], ['ordinace', 4, 5]] }, f: { z: [['cekarna', 4, 8], ['sesterna', 4, 5], ['koupelna', 3, 5]] } }, // prettier-ignore
      {
        b: {
          m: [
            ['archiv', 5, 8],
            ['zasedacka', 6, 8]
          ],
          z: [KAN, ['sesterna', 3, 5]]
        },
        f: { z: [KAN, ['koupelna', 3, 5], KUR] }
      }
    ]
  },
  nemocnice: {
    w: 28,
    h: [5, 2, 5],
    chodba: 'chodba',
    sch: [9, 19],
    vstup: { v: [['recepce', 6, 9]], kde: [12, 16] },
    prizemi: [
      { b: { m: [['rentgen', 5, 7], ['lekarna', 5, 6]], z: [['ordinace', 5, 6], ['sklad', 3, 5], U] }, f: { m: [['cekarna', 6, 10]], z: [['ordinace', 5, 6], ['satna', 4, 6], VRA] } }, // prettier-ignore
      { b: { m: [['lekarna', 5, 7], ['ordinace', 5, 6]], z: [['ordinace', 5, 6], ['rehabilitace', 7, 9], U] }, f: { m: [['cekarna', 6, 10]], z: [['rentgen', 5, 7], ['sesterna', 4, 5], VRA] } } // prettier-ignore
    ],
    patra: [
      { b: { m: [['luzka', 5, 7], ['luzka', 5, 7]], z: [['luzka', 5, 7], ['sesterna', 4, 5], U] }, f: { m: [['luzka', 5, 8], ['sesterna', 4, 5]], z: [['luzka', 5, 8], SPOL] } }, // prettier-ignore
      { b: { m: [['porodnice', 6, 9]], z: [['luzka', 5, 7], U, ['sesterna', 4, 5]] }, f: { m: [['luzka', 5, 8]], z: [['porodnice', 6, 9], ['luzka', 5, 8], ['ordinace', 5, 6]] } }, // prettier-ignore
      { b: { m: [['operace', 6, 8], U], z: [['luzka', 5, 7], ['sklad', 3, 5]] }, f: { m: [['operace', 6, 8], ['ordinace', 5, 6]], z: [['luzka', 5, 8], ['sesterna', 4, 5]] } }, // prettier-ignore
      { b: { m: [['detska_h', 7, 10]], z: [['luzka', 5, 7], U] }, f: { m: [['luzka', 5, 8]], z: [['detska_h', 6, 9], ['sesterna', 4, 5], ['luzka', 5, 8]] } }, // prettier-ignore
      { b: { m: [['rehabilitace', 7, 10]], z: [['luzka', 5, 7], U] }, f: { m: [['zahrada_z', 7, 11]], z: [['luzka', 5, 8], ['ordinace', 5, 6], SPOL] } } // prettier-ignore
    ],
    vrch: [
      { b: { m: [['reditel', 6, 9], ['archiv', 5, 7]], z: [KAN, ['kabinet', 4, 5], U] }, f: { m: [['zasedacka', 7, 10]], z: [['luzka', 5, 8], ['sesterna', 4, 5], KAN] } }, // prettier-ignore
      { b: { m: [['operace', 6, 8]], z: [['luzka', 5, 7], ['sklad', 3, 5], U] }, f: { m: [['zahrada_z', 8, 12]], z: [['luzka', 5, 8], SPOL] } } // prettier-ignore
    ]
  },
  urad: {
    w: 24,
    h: [4, 2, 6],
    chodba: 'chodba',
    sch: [5, 15],
    vstup: {
      v: [
        ['prepazky', 11, 16],
        ['posta', 11, 15]
      ],
      kde: [8, 16]
    },
    prizemi: [
      { b: { m: [['archiv', 5, 8]], z: [KAN, U, VRA] }, f: { z: [KAN, ['cekarna', 4, 8]] } },
      { b: { m: [['ustredna', 5, 7]], z: [KAN, U, ['archiv', 5, 8]] }, f: { z: [KAN, VRA] } }
    ],
    patra: [
      { b: { m: [['archiv', 5, 8]], z: [KAN, U, KUR] }, f: { m: [['zasedacka', 8, 12]], z: [KAN] } },
      { b: { m: [KAN], z: [KAN, U, ['archiv', 5, 8]] }, f: { m: [['obradni', 10, 14]], z: [KAN, ['satna', 4, 6]] } },
      { b: { m: [['redakce', 6, 9]], z: [KAN, U, ['archiv', 5, 8]] }, f: { m: [['redakce', 7, 10]], z: [KAN, SPOL] } },
      { b: { m: [['ustredna', 5, 8]], z: [KAN, U, KUR] }, f: { m: [['rysovna', 8, 12]], z: [KAN, ['vystava_m', 6, 9]] } }
    ],
    vrch: [
      {
        b: { m: [['velin', 6, 10]], z: [['archiv', 5, 8], KAN] },
        f: {
          m: [
            ['reditel', 10, 15],
            ['cekarna', 5, 9]
          ],
          z: [KAN]
        }
      },
      { b: { m: [['velin', 6, 10], ['ustredna', 5, 6]], z: [KAN, ['archiv', 5, 8]] }, f: { m: [['reditel', 9, 13], ['zasedacka', 8, 11]], z: [KAN] } } // prettier-ignore
    ]
  },
  hotel: {
    w: 26,
    h: [5, 2, 5],
    chodba: 'chodba_h',
    sch: [8, 8],
    patra: [
      { b: { m: [U], z: [['hpokoj', 4, 5]] }, f: { z: [['hpokoj', 5, 6]] } },
      { b: { m: [['hpokoj_l', 7, 9]], z: [['hpokoj', 4, 5], U] }, f: { m: [['hpokoj_l', 7, 10]], z: [['hpokoj', 5, 6]] } },
      { b: { m: [U], z: [['hpokoj', 4, 5], KUR] }, f: { m: [SPOL], z: [['hpokoj', 5, 6]] } },
      { b: { m: [['pradelna', 4, 7]], z: [['hpokoj', 4, 5], U] }, f: { z: [['hpokoj', 5, 6], KUR] } }
    ],
    vrch: [
      {
        b: { m: [['bar', 6, 9]], z: [['hpokoj', 4, 5], U, KUR] },
        f: {
          m: [['tanecni', 12, 17]],
          z: [
            ['hpokoj', 5, 6],
            ['satna', 4, 5]
          ]
        }
      },
      {
        b: { m: [['hpokoj_l', 7, 9]], z: [['hpokoj', 4, 5], U] },
        f: {
          m: [['zahrada_z', 9, 13]],
          z: [
            ['hpokoj_l', 7, 9],
            ['hpokoj', 5, 6]
          ]
        }
      }
    ]
  },
  lazne: {
    w: 26,
    h: [5, 2, 5],
    chodba: 'chodba_h',
    sch: [11, 11],
    patra: [
      { b: { m: [U], z: [['hpokoj', 4, 5]] }, f: { m: [SPOL], z: [['hpokoj', 5, 6]] } },
      {
        b: { m: [['rehabilitace', 7, 10]], z: [['hpokoj', 4, 5], U] },
        f: {
          m: [['ordinace', 5, 6]],
          z: [
            ['hpokoj', 5, 6],
            ['sesterna', 4, 5]
          ]
        }
      },
      { b: { m: [['lazen', 7, 10]], z: [['hpokoj', 4, 5], U] }, f: { m: [['zahrada_z', 8, 12]], z: [['hpokoj', 5, 6]] } },
      {
        b: { m: [['knihovna', 6, 9]], z: [['hpokoj', 4, 5], U] },
        f: {
          m: [['herna', 6, 9]],
          z: [
            ['hpokoj', 5, 6],
            ['hudebna', 6, 8]
          ]
        }
      }
    ],
    vrch: [
      { b: { m: [['bar', 6, 8]], z: [['hpokoj', 4, 5], U] }, f: { m: [['tanecni', 11, 16]], z: [['hpokoj', 5, 6]] } },
      { b: { m: [['reditel', 6, 9]], z: [['hpokoj', 4, 5], U] }, f: { m: [['zahrada_z', 10, 14]], z: [['hpokoj', 5, 6]] } }
    ]
  },
  nadrazi: {
    w: 26,
    h: [4, 2, 5],
    chodba: 'chodba',
    sch: [6, 6],
    patra: [
      { b: { m: [['noclehy', 7, 10]], z: [KAN, ['archiv', 5, 7], U] }, f: { m: [['velin', 8, 11]], z: [KAN, ['hpokoj', 5, 7]] } },
      {
        b: { m: [['ustredna', 6, 9]], z: [KAN, U, KUR] },
        f: {
          m: [
            ['velin', 8, 11],
            ['spol', 6, 9]
          ],
          z: [KAN, ['hpokoj', 5, 7]]
        }
      },
      { b: { m: [['archiv', 5, 7], U], z: [KAN, KUR] }, f: { m: [['velin', 8, 10], ['vystava_m', 7, 10]], z: [['noclehy', 6, 9], KAN] } } // prettier-ignore
    ]
  },
  kasarna: {
    w: 28,
    h: [4, 2, 5],
    chodba: 'chodba',
    sch: [6, 18],
    vstup: { v: [['straznice', 6, 8]], kde: [9, 17] },
    prizemi: [
      { b: { m: [['zbrojnice', 5, 7], ['jidelna_v', 8, 12], ['kuchyn_v', 5, 6]], z: [KAN, ['sklad', 3, 5]] }, f: { m: [['velitel', 6, 8], U], z: [['satna_p', 5, 8], ['ustredna', 5, 7]] } }, // prettier-ignore
      { b: { m: [['jidelna_v', 8, 11], ['kuchyn_v', 5, 6]], z: [U, ['ordinace', 4, 6], ['sklad', 3, 5]] }, f: { m: [['zbrojnice', 5, 8], ['velitel', 6, 8]], z: [['satna_p', 5, 8], ['navstevy', 5, 7]] } } // prettier-ignore
    ],
    patra: [
      { b: { m: [['noclehy', 7, 10], U], z: [['noclehy', 7, 10], KUR] }, f: { m: [['noclehy', 8, 10], ['trida', 7, 10]], z: [['noclehy', 8, 10], KAN] } }, // prettier-ignore
      { b: { m: [['noclehy', 7, 10], U], z: [['noclehy', 7, 10], ['posilovna', 5, 8]] }, f: { m: [['spol', 7, 10], ['noclehy', 8, 10]], z: [['noclehy', 8, 10], ['vystava_m', 6, 9]] } }, // prettier-ignore
      { b: { m: [['posilovna', 6, 9], U], z: [['noclehy', 7, 10], KUR] }, f: { m: [['noclehy', 8, 10], ['ustredna', 6, 8]], z: [['noclehy', 8, 10], ['ordinace', 5, 6]] } } // prettier-ignore
    ]
  },
  laborator: {
    w: 26,
    h: [4, 2, 5],
    chodba: 'chodba',
    sch: [6, 16],
    vstup: {
      v: [
        ['straznice', 6, 8],
        ['foyer', 7, 10]
      ],
      kde: [11, 15]
    },
    prizemi: [
      { b: { m: [['trida', 7, 9]], z: [['knihovna', 6, 8], U, KAN] }, f: { m: [['zasedacka', 7, 9]], z: [['satna', 5, 9], VRA] } },
      {
        b: { m: [['knihovna', 6, 8]], z: [KAN, U, ['kabinet', 4, 6]] },
        f: { m: [['vystava_m', 7, 9]], z: [['satna', 5, 9], VRA, ['jidelna', 6, 9]] }
      }
    ],
    patra: [
      { b: { m: [['laborator', 6, 8], ['laborator', 6, 8]], z: [['pocitace', 5, 8], KAN] }, f: { m: [['laborator', 7, 9], ['mraznice', 6, 8]], z: [KAN, ['rysovna', 7, 10]] } }, // prettier-ignore
      { b: { m: [['pocitace', 7, 9]], z: [KAN, U, ['laborator', 6, 8]] }, f: { m: [['rysovna', 8, 12]], z: [['laborator', 7, 9], KAN, KUR] } },
      {
        b: { m: [['laborator', 6, 8]], z: [['laborator', 6, 8], ['kabinet', 4, 6], U] },
        f: { m: [['zahrada_z', 9, 13]], z: [['laborator', 7, 9], KAN] }
      }
    ],
    vrch: [
      {
        b: { m: [['reditel', 6, 9]], z: [['archiv', 5, 8], KAN, U] },
        f: {
          m: [
            ['zasedacka', 7, 10],
            ['laborator', 7, 9]
          ],
          z: [KAN, SPOL]
        }
      },
      { b: { m: [['pocitace', 6, 9]], z: [['laborator', 6, 8], KAN] }, f: { m: [['laborator', 7, 9], ['mraznice', 6, 8]], z: [KAN, ['knihovna', 6, 9]] } } // prettier-ignore
    ]
  },
  veznice: {
    w: 28,
    h: [4, 3, 5],
    chodba: 'chodba_b',
    sch: [8, 16],
    vstup: { v: [['straznice', 6, 8]], kde: [9, 17] },
    prizemi: [
      { b: { m: [['jidelna_v', 8, 10], ['kuchyn_v', 5, 6]], z: [['archiv', 5, 8], U] }, f: { m: [['velitel', 6, 8], ['skladiste_v', 6, 8]], z: [U, ['navstevy', 6, 9]] } }, // prettier-ignore
      { b: { m: [['jidelna_v', 8, 10], ['skladiste_v', 5, 8]], z: [['kuchyn_v', 5, 6], U] }, f: { m: [['navstevy', 7, 10], ['velitel', 6, 8]], z: [['archiv', 5, 8], VRA, U] } } // prettier-ignore
    ],
    patra: [
      { b: { m: [CEL, CEL, CEL], z: [CEL] }, f: { m: [['straznice', 4, 6], CEL, CEL, CEL], z: [CEL] } },
      {
        b: { m: [CEL, CEL], z: [CEL, U] },
        f: {
          m: [
            ['straznice', 4, 6],
            ['dilna', 8, 11]
          ],
          z: [CEL]
        }
      },
      {
        b: { m: [CEL, CEL, U], z: [CEL] },
        f: {
          m: [
            ['straznice', 4, 6],
            ['pradelna', 6, 9]
          ],
          z: [CEL, ['knihovna', 6, 8]]
        }
      }
    ]
  },
  elektrarna: {
    w: 28,
    h: [5, 2, 7],
    chodba: 'chodba',
    sch: [20, 20],
    patra: [
      {
        b: { m: [['archiv', 6, 9]], z: [KAN, ['sklad', 4, 5], U] },
        f: {
          m: [['velin', 12, 17]],
          z: [
            ['dilna', 8, 12],
            ['rysovna', 8, 12]
          ]
        }
      },
      { b: { m: [KAN], z: [KAN, U, KUR, ['satna_p', 5, 8]] }, f: { m: [['velin', 11, 15], ['spol', 7, 10]], z: [['dilna', 7, 10], ['vystava_m', 7, 10]] } } // prettier-ignore
    ]
  }
};
/** Domovní sklep: kotle, kóje a pokaždé něco, co si nájemníci zařídili sami. */
const SKLEP: Chodbova = {
  w: 20,
  h: [4, 2, 4],
  chodba: 'chodba_b',
  sch: [4, 12],
  patra: [
    { b: { m: [['kotle', 4, 6]], z: [['sklep', 4, 5]] }, f: { m: [['pradelna', 5, 7]], z: [['sklep', 4, 5]] } },
    {
      b: {
        m: [['kotle', 4, 6]],
        z: [
          ['sklep', 4, 5],
          ['kocarkarna', 4, 6]
        ]
      },
      f: { z: [['sklep', 4, 5]] }
    },
    { b: { m: [['kotle', 4, 6]], z: [['sklep', 4, 5]] }, f: { m: [['posilovna', 5, 8]], z: [['sklep', 4, 5]] } },
    {
      b: { m: [['kotle', 4, 6]], z: [['sklep', 4, 5]] },
      f: {
        m: [['dilna', 6, 8]],
        z: [
          ['sklep', 4, 5],
          ['kocarkarna', 4, 6]
        ]
      }
    },
    { b: { m: [['kotle', 4, 6]], z: [['sklep', 4, 5]] }, f: { m: [['hudebna', 6, 8]], z: [['sklep', 4, 5]] } },
    { b: { m: [['kotle', 4, 6]], z: [['sklep', 4, 5]] }, f: { z: [['sklep', 3, 5]] } }
  ]
};
const POD_NEM: Chodbova = {
  w: 22,
  h: [4, 2, 4],
  chodba: 'chodba_b',
  sch: [6, 12],
  patra: [
    {
      b: {
        m: [['marnice', 6, 10]],
        z: [
          ['sklad', 4, 6],
          ['sklep', 4, 7]
        ]
      },
      f: {
        m: [['kotle', 6, 9]],
        z: [
          ['pradelna', 6, 9],
          ['sklad', 4, 8]
        ]
      }
    },
    {
      b: {
        m: [['kotle', 5, 8]],
        z: [
          ['archiv', 5, 8],
          ['sklad', 4, 6]
        ]
      },
      f: {
        m: [['marnice', 8, 11]],
        z: [
          ['pradelna', 6, 9],
          ['sklep', 5, 8]
        ]
      }
    }
  ]
};
const POD_LAB: Chodbova = {
  w: 22,
  h: [5, 2, 5],
  chodba: 'chodba_b',
  sch: [6, 12],
  patra: [
    { b: { m: [['laborator', 6, 10], ['cela', 4, 8]], z: [['cela', 4, 6], ['sklad', 4, 5]] }, f: { m: [['mraznice', 6, 9], ['pokus', 9, 14]], z: [['sklad', 4, 6]] } }, // prettier-ignore
    { b: { m: [['mraznice', 6, 8], ['cela', 4, 6]], z: [['cela', 4, 6], ['archiv', 5, 8]] }, f: { m: [['pokus', 9, 13], ['laborator', 7, 10]], z: [['cela', 4, 6]] } } // prettier-ignore
  ]
};
/** Přízemí a sály, které mají vlastní tvar. Schody drží stejný sloupec jako patra nad nimi. */
const PRIZEMI: Partial<Record<BK, Tpl[]>> = {
  hotel: [
    T([['KKKKKKKK0000SSSSBBBBBBBBBB', 5], ['JJJJJJJJFFFFFFFFFFCCCCCCCC', 7]], { K: 'kuchyn', S: 'satna', B: 'herna', J: 'jidelna', F: 'recepce', C: 'bar' }, 'JK FJ F0 FS FB CB FC F!'), // prettier-ignore
    T([['BBBBBBBB0000PPPPPKKKKKKKKK', 5], ['ZZZZZZZZFFFFFFFFFFJJJJJJJJ', 7]], { B: 'bar', P: 'pradelna', K: 'kuchyn', Z: 'zahrada_z', F: 'recepce', J: 'jidelna' }, 'FZ ZB F0 FP FJ JK F!'), // prettier-ignore
    T([['VVVVVVVV0000UUUUHHHHHHHHHH', 5], ['OOOOOOOOFFFFFFFFFFHHHHHHHH', 7]], { V: 'uschovna', U: 'umyvarna', H: 'jidelna', O: 'spol', F: 'recepce' }, 'OV F0 FU FH F!', 'FO') // prettier-ignore
  ],
  lazne: [
    T([['BBBBBBBBBBB0000VVVVVVVVVVV', 5], ['BBBBBBBBBBBRRRRVVVVVVVVVVV', 2], ['SSSSSSSRRRRRRRRRRROOOOOOOO', 5]], { B: 'bazen', V: 'lazen', S: 'satna', R: 'recepce', O: 'ordinace' }, 'RB R0 RV RS RO SB R!'), // prettier-ignore
    T([['CCCCCCCCCCC0000BBBBBBBBBBB', 5], ['CCCCCCCCCCCRRRRBBBBBBBBBBB', 2], ['JJJJJJJRRRRRRRRRRRSSSSSSSS', 5]], { B: 'bazen', C: 'rehabilitace', S: 'satna', R: 'recepce', J: 'jidelna' }, 'RB R0 RC RS RJ SB R!'), // prettier-ignore
    T([['ZZZZZZZZZZZ0000VVVVVVVVVVV', 5], ['ZZZZZZZZZZZRRRRVVVVVVVVVVV', 2], ['ZZZZZZZRRRRRRRRRRRSSSSOOOO', 5]], { Z: 'zahrada_z', V: 'lazen', S: 'satna', R: 'recepce', O: 'ordinace' }, 'RZ R0 RV RS SV SO R!') // prettier-ignore
  ],
  kulturak: [
    T([['SSSSSSSSSSSSSSSSSSKKKKKKKK', 4], ['SSSSSSSSSSSSSSSSSS0000KKKK', 4], ['OOOOOFFFFFFFFFFFFFFFFCCCCC', 6]], { S: 'sal', K: 'knihovna', O: 'kancelar', F: 'foyer', C: 'satna' }, 'FS F0 FO FC CK F!'), // prettier-ignore
    T([['LLLLSSSSSSSSSSSSSSMMMMMMMM', 4], ['LLLLSSSSSSSSSSSSSS0000MMMM', 4], ['BBBBBFFFFFFFFFFFFFFFFCCCCC', 6]], { S: 'sal', L: 'sklad_kulis', M: 'satna_her', B: 'bar', F: 'foyer', C: 'satna' }, 'FS SL F0 FB FC CM F!'), // prettier-ignore
    T([['TTTTTTTTTTTTTTTTTTHHHHHHHH', 4], ['TTTTTTTTTTTTTTTTTT0000HHHH', 4], ['VVVVVFFFFFFFFFFFFFFFFCCCCC', 6]], { T: 'tanecni', H: 'hudebna', V: 'vystava_m', F: 'foyer', C: 'satna' }, 'FT F0 FV FC CH F!') // prettier-ignore
  ],
  tovarna: [
    T([['HHHHHHHHHHHHHHHHHHHHHHHH0000SSSSSS', 5], ['HHHHHHHHHHHHHHHHHHHHHHHHSSSSSSSSSS', 4], ['TTTTTTHHHHHHHHHHHHHHHHHHRRRRRRRRRR', 5]], { H: 'hala', S: 'sklad', T: 'satna_p', R: 'rozvodna' }, 'HS HT HR H0 H!'), // prettier-ignore
    T([['PPPPPPPPPPPPPPPPPPPPPPPP0000DDDDDD', 5], ['PPPPPPPPPPPPPPPPPPPPPPPPDDDDDDDDDD', 4], ['VVVVVPPPPPPPPPPPPPPPPPPPTTTTTTTTTT', 5]], { P: 'hala_pec', D: 'dilna', V: 'vratnice', T: 'satna_p' }, 'PD PV PT P0 P!'), // prettier-ignore
    T([['MMMMMMMMMMMMMMMMMMMMMMMM0000RRRRRR', 5], ['MMMMMMMMMMMMMMMMMMMMMMMMRRRRRRRRRR', 4], ['JJJJJJMMMMMMMMMMMMMMMMMMSSSSSSSSSS', 5]], { M: 'montaz', R: 'rozvodna', J: 'jidelna_v', S: 'sklad_v' }, 'MR MJ MS M0 M!') // prettier-ignore
  ],
  nadrazi: [
    T([['UUUUUU0000KKKKKKRRRRRRRRRR', 4], ['HHHHHHHHHHHHHHHHRRRRRRRRRR', 7]], { U: 'uschovna', K: 'pokladna', R: 'jidelna', H: 'cekarna_n' }, 'HU H0 HK HR H!'), // prettier-ignore
    T([['KKKKKK0000UUUUUUMMMMMMMMMM', 4], ['HHHHHHHHHHHHHHHHBBBBBBBBBB', 7]], { U: 'uschovna', K: 'pokladna', M: 'umyvarna', B: 'bar', H: 'cekarna_n' }, 'HU H0 HK HB BM H!'), // prettier-ignore
    T([['UUUUUU0000KKKKKKOOOOVVVVVV', 4], ['HHHHHHHHHHHHHHHHHHHHVVVVVV', 7]], { U: 'uschovna', K: 'pokladna', O: 'ordinace', V: 'posta', H: 'cekarna_n' }, 'HU H0 HK HO HV H!') // prettier-ignore
  ],
  elektrarna: [
    T([['TTTTTTTTTTTTTTTTTTRR0000RRRR', 5], ['TTTTTTTTTTTTTTTTTTRRRRRRRRRR', 4], ['SSSSSSTTTTTTTTTTTTRRRRRRRRRR', 5]], { T: 'turbiny', R: 'rozvodna', S: 'satna_p' }, 'TR R0 TS T!'), // prettier-ignore
    T([['TTTTTTTTTTTTTTTTTTTT0000DDDD', 5], ['TTTTTTTTTTTTTTTTTTTTRRRRRRRR', 4], ['VVVVTTTTTTTTTTTTTTTTRRRRRRRR', 5]], { T: 'turbiny', R: 'rozvodna', D: 'sklad', V: 'vratnice' }, 'TR T0 TV RD T!') // prettier-ignore
  ],
  gastronom: [
    T([['SSSSSSKKKKCCCCOOOO', 4], ['PPPPPPPPPPPPPPPPPP', 7]], { S: 'sklad', K: 'sklad', C: 'kuchyn', O: 'kancelar', P: 'obchod' }, 'PS PK PC PO P!'), // prettier-ignore
    T([['SSSSSSSSKKKKKKOOOO', 4], ['PPPPPPPPPPPPPCCCCC', 7]], { S: 'sklad', K: 'kuchyn', O: 'kancelar', P: 'obchod', C: 'cajovna' }, 'PS PK PC CO P!'), // prettier-ignore
    T([['OOOOOSSSSSSSSUUUUU', 5], ['PPPPPPPPPPPPLLLLLL', 6]], { S: 'sklad', O: 'kancelar', U: 'umyvarna', P: 'obchod', L: 'lekarna' }, 'PS PO SU PL P!') // prettier-ignore
  ],
  kino: [
    T([['AAAAAAAAAAAAAAAAAA', 8], ['OOOOFFFFFFFFFFPPPP', 5]], { A: 'sal', F: 'foyer', O: 'kancelar', P: 'promitac' }, 'FA FO FP F!'), // prettier-ignore
    T([['AAAAAAAAAAAAAASSSS', 8], ['BBBBFFFFFFFFFFPPPP', 5]], { A: 'sal', F: 'foyer', B: 'bar', S: 'sklad', P: 'promitac' }, 'FA FB FP AS F!'), // prettier-ignore
    T([['AAAAAAAAAAAAAAAAAA', 8], ['CCCCCFFFFFFFFFPPPP', 5]], { A: 'sal', F: 'foyer', C: 'satna', P: 'promitac' }, 'FA FC FP F!') // prettier-ignore
  ],
  sklad: [
    T([['SSSSSSSSSSSSSSSSSSKKKKKK', 5], ['SSSSSSSSSSSSSSSSSSCCCCCC', 7]], { S: 'sklad_v', K: 'kancelar', C: 'sklad' }, 'SK SC S!'), // prettier-ignore
    T([['MMMMMMMSSSSSSSSSSSSSSSSS', 4], ['VVVVSSSSSSSSSSSSSSSSSSSS', 8]], { S: 'sklad_v', M: 'mraznice', V: 'vratnice' }, 'SM SV S!'), // prettier-ignore
    T([['SSSSSSSSSSSSSSDDDDDDDDDD', 6], ['SSSSSSSSSSSSSSTTTTTKKKKK', 6]], { S: 'sklad_v', D: 'dilna', T: 'satna_p', K: 'kancelar' }, 'SD ST TK S!') // prettier-ignore
  ],
  trznice: [
    T([['SSSSSSSSKKKKKKKCCCCCCCCC', 4], ['PPPPPPPPPPPPPPPPPPPPPPPP', 8]], { S: 'sklad', K: 'kancelar', C: 'cajovna', P: 'trznice' }, 'PS PK PC P!'), // prettier-ignore
    T([['MMMMMMMPPPPPPPPPPBBBBBBB', 5], ['PPPPPPPPPPPPPPPPPPPPPPPP', 7]], { M: 'mraznice', B: 'bar', P: 'trznice' }, 'PM PB P!'), // prettier-ignore
    T([['CCCCCCCCCUUUUUSSSSSSSSSS', 4], ['PPPPPPPPPPPPPPPPPPPPPPPP', 8]], { C: 'jidelna', U: 'umyvarna', S: 'sklad', P: 'trznice' }, 'PC PU PS P!') // prettier-ignore
  ],
  hangar: [
    T([['SSSSSSSSSSSSSSSSKKKKKK', 6], ['SSSSSSSSSSSSSSSSDDDDDD', 8]], { S: 'hangar', K: 'velin', D: 'dilna' }, 'SK SD S!'), // prettier-ignore
    T([['SSSSSSSSSSSSSSSSMMMMMM', 7], ['SSSSSSSSSSSSSSSSKKKKKK', 7]], { S: 'hangar', M: 'montaz', K: 'spol' }, 'SM SK S!') // prettier-ignore
  ],
  dul: [
    T([['LLLLL0000CCCCC', 4], ['SSSSSSSSSSSSSS', 5]], { L: 'lampovna', C: 'kancelar', S: 'satna_p' }, 'SL S0 SC S!'), // prettier-ignore
    T([['LLLLL0000UUUUU', 4], ['SSSSSSSSSCCCCC', 5]], { L: 'lampovna', U: 'umyvarna', S: 'satna_p', C: 'jidelna_v' }, 'SL S0 SC CU S!') // prettier-ignore
  ],
  lod: [
    T([['AAAABBBB0000JJJJJJCCCCNNNN', 4], ['HHHHHHHHHHHHHHHHHHHHHHHHHH', 2], ['DDDDDDEEEEHHHHHFFFFFGGGGGG', 3]], { A: 'kajuta', B: 'kajuta', J: 'jidelna', C: 'kajuta', N: 'sklad', H: 'chodba_l', D: 'kajuta', E: 'umyvarna', F: 'kajuta', G: 'sklad_l' }, 'HA HB H0 HJ HC HN HD HE HF HG H!'), // prettier-ignore
    T([['OOOOAAAA0000BBBBCCCCUUUUUU', 4], ['HHHHHHHHHHHHHHHHHHHHHHHHHH', 2], ['PPPPPPPPPPHHHHHJJJJJJJGGGG', 3]], { O: 'ordinace', A: 'kajuta', B: 'kajuta', C: 'kajuta', U: 'umyvarna', H: 'chodba_l', P: 'spol', J: 'jidelna', G: 'sklad_l' }, 'HO HA H0 HB HC HU HP HJ HG H!') // prettier-ignore
  ]
};
/** Patra, která mají vlastní tvar: nad sálem a nad halou. */
const PATRA: Partial<Record<BK, Tpl[]>> = {
  lod: [
    T([['MMMMMMMM0000KKKKKKKPPPPPPP', 4], ['MMMMMMMMHHHHHHHHHHHPPPPPPP', 2], ['MMMMMMMMRRRRRRRRRRRPPPPPPP', 3]], { M: 'mustek', K: 'kapitan', H: 'chodba_l', R: 'radio', P: 'paluba' }, 'HM H0 HK HR HP'), // prettier-ignore
    T([['PPPPPPPP0000SSSSSMMMMMMMMM', 4], ['PPPPPPPPHHHHHHHHHMMMMMMMMM', 2], ['PPPPPPPPRRRRRKKKKMMMMMMMMM', 3]], { M: 'mustek', K: 'kapitan', H: 'chodba_l', R: 'radio', S: 'spol', P: 'paluba' }, 'HM H0 HS HR HK HP') // prettier-ignore
  ],
  kulturak: [
    T([['PPPPPPHHHHHHHHHHHHKKKKKKKK', 4], ['PPPPPPHHHHHHHHHHHH0000KKKK', 4], ['BBBBBBBBBBBAAAAAAAAAAMMMMM', 6]], { P: 'promitac', H: 'foyer', K: 'knihovna', B: 'hudebna', A: 'trida', M: 'kancelar' }, 'HP H0 HK HB HA AM'), // prettier-ignore
    T([['WWWWWWHHHHHHHHHHHHVVVVVVVV', 4], ['WWWWWWHHHHHHHHHHHH0000VVVV', 4], ['TTTTTTTTTTTTTTTTSSSSSBBBBB', 6]], { W: 'satna_her', H: 'foyer', V: 'vystava_m', T: 'tanecni', S: 'satna', B: 'bar' }, 'HW H0 HV HT HS TS SB'), // prettier-ignore
    T([['KKKKKKHHHHHHHHHHHHUUUUUUUU', 4], ['KKKKKKHHHHHHHHHHHH0000UUUU', 4], ['GGGGGGGGGRRRRRRRRRDDDDDDDD', 6]], { K: 'sklad_kulis', H: 'foyer', U: 'umyvarna', G: 'herna', R: 'redakce', D: 'druzina' }, 'HK H0 HU HG HR RD') // prettier-ignore
  ],
  tovarna: [
    T([['PPPPPPPPPPPPPPPPPPPPPPPP0000KKKKKK', 5], ['PPPPPPPPPPPPPPPPPPPPPPPPKKKKKKKKKK', 4], ['MMMMMMMMMMPPPPPPPPPPPPPPDDDDDDDDDD', 5]], { P: 'montaz', K: 'kancelar', M: 'velin', D: 'dilna' }, 'PM P0 PK PD'), // prettier-ignore
    T([['RRRRRRRRRRRRHHHHHHHHHHHH0000KKKKKK', 5], ['RRRRRRRRRRRRHHHHHHHHHHHHKKKKKKKKKK', 4], ['MMMMMMMMMMMMMMMSSSSSSSSSZZZZZZZZZZ', 5]], { R: 'rysovna', H: 'hala', K: 'reditel', M: 'velin', S: 'spol', Z: 'zasedacka' }, 'HR H0 HK HM HS KZ'), // prettier-ignore
    T([['PPPPPPPPPPPPPPPPPPPPPPPP0000UUUUUU', 5], ['PPPPPPPPPPPPPPPPPPPPPPPPUUUUUUUUUU', 4], ['JJJJJJJJJJJJJJPPPPPPPPPPVVVVVVVVVV', 5]], { P: 'montaz', U: 'umyvarna', J: 'jidelna_v', V: 'velin' }, 'PJ P0 PU PV') // prettier-ignore
  ]
};
/** Patra veřejné budovy od přízemí nahoru; nic = tenhle druh domu má jediný vlastní půdorys. */
/** Patra veřejného domu; `sirka` ho zúží nebo roztáhne: malé město má menší školu než velké. */
export function verejna(kind: BK, r: Rng, floors: number, sirka?: number): Tpl[] | undefined {
  const d0 = CHODBOVE[kind],
    d = d0 && sirka ? { ...d0, w: sirka, sch: d0.sch.map(q => q + Math.round((sirka - d0.w) / 2)) as [number, number] } : d0,
    P0 = PRIZEMI[kind];
  if (!d && !P0) return;
  // zrcadlí se celý dům, ať na sebe patra sedí
  const z = r.ch(0.5),
    m = (t: Tpl) => (z ? mirror(t) : t),
    s = d ? r.int(...d.sch) : 0,
    /** patra se střídají a dvě stejná za sebou nejsou, dokud je z čeho brát */ stridej = <A>(L: A[]) => {
      let q: A[] = [],
        min: A | undefined;
      return (): A => {
        if (!q.length) q = r.shuf(L);
        const i = q.length > 1 && q[0] === min ? 1 : 0;
        return (min = q.splice(i, 1)[0]);
      };
    },
    dalsi = d && stridej(d.patra),
    dalsiT = PATRA[kind] && stridej(PATRA[kind]!),
    vstup = () => {
      const v = r.pick(d!.vstup!.v),
        w = r.int(v[1], v[2]),
        st = r.int(...d!.vstup!.kde);
      let x = Math.round(st - w / 2);
      // vedle vchodu zbude buď celá místnost, nebo nic
      if (x < 4) x = 0;
      else if (d!.w - x - w < 4) x = d!.w - w;
      return { v, x, w };
    };
  return Array.from({ length: floors }, (_, f) => {
    if (!f) return m(P0 ? r.pick(P0) : patroChodby(r, d!, r.pick(d!.prizemi!), s, d!.vstup && vstup()));
    if (dalsiT) return m(dalsiT());
    if (!d) return m(P0![0]);
    return m(patroChodby(r, d, d.vrch && f === floors - 1 && f > 1 ? r.pick(d.vrch) : dalsi!(), s));
  });
}
/** Sklep přímo pod jedním vchodem bytového domu: stejně široký a se schody pod schody. */
export function sklepVchodu(t: Tpl, r: Rng): Tpl | undefined {
  const w = t.rows[0].length,
    s = Math.min(...t.rows.map(q => q.indexOf('0')).filter(i => i >= 0)),
    z0 = t.rows.findIndex(q => q.includes('0')),
    n = t.rows.filter(q => q.includes('0')).length,
    H = t.rows.length;
  // schody v průčelí přes čtyři dlaždice, jinak se drží společný plán
  if (z0 + n !== H || n < 4 || z0 < 5 || !t.rows.slice(z0).every(q => q.slice(s, s + 4) === '0000' && !q.slice(s + 4).includes('0'))) return;
  return patroChodby(r, { ...SKLEP, w, h: [z0 - 2, 2, n], vpredu: true }, r.pick(SKLEP.patra), s);
}
/** Sklep pod domem, nemocnicí a ústavem. */
export function sklepni(kind: BK, r: Rng): Tpl | undefined {
  const d = kind === 'nemocnice' ? POD_NEM : kind === 'laborator' ? POD_LAB : ['p5', 'p9', 'vez', 'stalinka'].includes(kind) ? SKLEP : undefined;
  return d && patroChodby(r, d, r.pick(d.patra), r.int(...d.sch));
}

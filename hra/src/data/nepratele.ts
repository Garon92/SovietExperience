// POZOR, PROZRAZUJE: soupeři podle krajů a frakcí a šéfové krajů.
// Další soupeři. Doplňují základní sadu v rules.ts; kr = ve kterém kraji žijí, fr = ke které frakci patří.
import type { Look } from '../render/actors';
import type { Foe } from './rules';
const C = (o: Partial<Look>): Look => ({ kind: 'clovek', body: 'bunda', head: 'cepice', face: 'sala', legs: 'boty', seed: 1, ...o }),
  F = (id: string, cs: string, hp: number, dmg: [number, number], xp: number, look: Look[], o: Partial<Foe> = {}): Foe => ({
    id,
    cs,
    por: 'lide',
    look,
    hp,
    ap: 8,
    dmg,
    hit: 68,
    arm: 2,
    dodge: 6,
    step: 1,
    xp,
    ai: 'zblizka',
    loot: [
      ['cigarety', 6, 2],
      ['suchary', 4, 2],
      ['obvaz', 3],
      ['zapalky', 3]
    ],
    see: 10,
    spd: 1.8,
    ...o
  });
/** Soused z paneláku: místo tváře obrazovka. */
const N = (o: Partial<Look>): Look => ({ kind: 'najemnik', face: 'static', body: 'zupan', head: 'nic', legs: 'papuce', seed: 1, ...o }),
  /** co mají společného všichni, kdo v domě zůstali */
  BYT = { por: 'najemnik', dodge: 0, spd: 0.9 };
export const NEPRATELE: Record<string, Foe> = {
  // ——— po bytech ———
  hospodyne: F(
    'hospodyne',
    'Hospodyně',
    56,
    [8, 14],
    34,
    [
      N({ body: 'zupan', head: 'satek', female: true, fat: 0.7, hand: 'kladivo', seed: 301, col: { body: '#8a5a3a', head: '#a8432f' } }),
      N({ body: 'chalat', head: 'natacky', female: true, fat: 0.4, hand: 'kladivo', seed: 302, col: { body: '#5a6f58' } }),
      N({ body: 'zupan', head: 'satek', female: true, fat: 0.9, tall: 0.94, hand: 'kladivo', seed: 303, col: { body: '#6a4a6a', head: '#d0b070' } })
    ],
    {
      ...BYT,
      por: 'najemnice',
      ap: 8,
      arm: 1,
      dodge: 4,
      step: 1.3,
      fx: ['omracen', 16],
      loot: [
        ['tusonka', 7],
        ['chleb', 6],
        ['sul', 4],
        ['brambory', 4],
        ['kladivo', 1.5]
      ]
    }
  ),
  spac: F(
    'spac',
    'Náměsíčník',
    78,
    [13, 21],
    40,
    [
      N({ body: 'natelnik', fat: 0.3, tall: 1.08, seed: 311, col: { body: '#c9c4b2', legs: '#6f7f92' } }),
      N({ body: 'zupan', head: 'natacky', female: true, tall: 1.04, seed: 312, col: { body: '#8f9db0' } }),
      N({ body: 'natelnik', fat: 0.8, seed: 313, col: { body: '#a8a08c', legs: '#7a5a5a' } })
    ],
    {
      ...BYT,
      slab: 'hlava',
      ap: 6,
      arm: 0,
      step: 1.4,
      see: 3,
      loot: [
        ['prasky', 5],
        ['cigarety', 5, 3],
        ['latka', 3],
        ['hodinky', 1.2]
      ]
    }
  ),
  hlasatel: F(
    'hlasatel',
    'Hlasatel',
    48,
    [8, 13],
    42,
    [
      N({ body: 'oblek', legs: 'boty', tall: 1.05, seed: 321, col: { body: '#3a4256' } }),
      N({ body: 'oblek', legs: 'boty', female: true, seed: 322, col: { body: '#5c2f3a' } }),
      N({ body: 'oblek', legs: 'papuce', fat: 0.5, seed: 323, col: { body: '#4a4a40' } })
    ],
    {
      ...BYT,
      slab: 'hlava',
      ap: 7,
      step: 1.5,
      see: 12,
      loot: [
        ['elektronka', 5, 2],
        ['noviny', 5],
        ['drat', 5, 2],
        ['kazeta', 1.5]
      ]
    }
  ),
  topenar: F(
    'topenar',
    'Topenář',
    60,
    [10, 16],
    44,
    [
      N({ body: 'monterky', head: 'cepice', legs: 'boty', hand: 'hasak', fat: 0.4, seed: 331, col: { body: '#4b5c6e' } }),
      N({ body: 'natelnik', legs: 'boty', hand: 'hasak', tall: 1.06, seed: 332, col: { body: '#8a7f66' } }),
      N({ body: 'monterky', head: 'nic', legs: 'boty', hand: 'hasak', fat: 0.8, seed: 333, col: { body: '#6b5236' } })
    ],
    {
      ...BYT,
      slab: 'ruce',
      ap: 7,
      arm: 3,
      step: 1.4,
      loot: [
        ['trubka', 6, 2],
        ['hasak', 2],
        ['soucastky', 6, 2],
        ['vodka', 4]
      ]
    }
  ),
  // ——— všude ———
  gopnik: F(
    'gopnik',
    'Gopnik',
    32,
    [5, 10],
    18,
    [
      C({ body: 'bunda', head: 'brigadyrka', face: 'oblicej', hand: 'pacidlo', seed: 61, col: { body: '#28406a' } }),
      C({ body: 'bunda', head: 'cepice', face: 'oblicej', seed: 62, col: { body: '#6a2c2c' } })
    ],
    {
      slab: 'ruce',
      dodge: 10,
      loot: [
        ['cigarety', 8, 2],
        ['hokejka', 2],
        ['vodka', 4],
        ['kazeta', 2],
        ['dziny', 0.5]
      ]
    }
  ),
  rvac: F(
    'rvac',
    'Rváč',
    78,
    [10, 17],
    44,
    [
      C({ body: 'natelnik', head: 'nic', face: 'vousy', fat: 0.7, tall: 1.08, hand: 'hasak', seed: 63 }),
      C({ body: 'vatnik', head: 'cepice', face: 'vousy', fat: 0.8, tall: 1.06, hand: 'hasak', seed: 64 })
    ],
    {
      slab: 'nohy',
      arm: 3,
      dodge: 2,
      fx: ['omracen', 14],
      loot: [
        ['vodka', 6],
        ['hasak', 3],
        ['obusek', 3],
        ['kladivo', 1.5],
        ['tusonka', 5]
      ]
    }
  ),
  strazny: F('strazny', 'Strážný', 48, [11, 17], 46, [C({ body: 'plast', head: 'brigadyrka', face: 'oblicej', hand: 'pistole', seed: 65 })], {
    fr: 'armada',
    slab: 'telo',
    ai: 'strelec',
    wpn: 'pistol',
    arm: 4,
    hit: 62,
    see: 14,
    loot: [
      ['naboje9', 8, 2],
      ['revolver', 1.6],
      ['obusek', 4],
      ['klice', 5],
      ['propustka', 0.8]
    ]
  }),
  snajpr: F('snajpr', 'Odstřelovač', 42, [20, 32], 92, [C({ body: 'plast', head: 'kapuce', face: 'sala', hand: 'puska', seed: 66 })], {
    slab: 'ruce',
    ai: 'odstrel',
    wpn: 'rifle',
    hit: 64,
    see: 22,
    loot: [
      ['naboje762', 9, 3],
      ['puska', 1.8],
      ['svd', 0.5],
      ['dalekohled', 3]
    ]
  }),
  metac: F('metac', 'Žhář', 46, [7, 13], 50, [C({ body: 'parka', head: 'kukla', hand: 'molotov', seed: 67 })], {
    slab: 'telo',
    hod: 'molotov',
    loot: [
      ['molotov', 6],
      ['zapalky', 6, 2],
      ['kanystr', 2],
      ['vodka', 4]
    ]
  }),
  chemik: F('chemik', 'Chemik', 46, [7, 12], 62, [C({ body: 'plast', head: 'kapuce', face: 'gp5', seed: 68, col: { body: '#5a6440' } })], {
    slab: 'hlava',
    hod: 'plyn',
    arm: 3,
    loot: [
      ['filtr', 6],
      ['gp5', 2],
      ['kyselina', 4],
      ['plyn', 2],
      ['sira', 4],
      ['uhlicko', 4]
    ]
  }),
  velitel: F(
    'velitel',
    'Velitel',
    88,
    [13, 20],
    115,
    [C({ body: 'plast', head: 'brigadyrka', face: 'vousy', hand: 'pistole', vest: true, tall: 1.05, seed: 69 })],
    {
      slab: 'hlava',
      ai: 'velitel',
      wpn: 'pistol',
      arm: 7,
      loot: [
        ['pistole', 4],
        ['medaile', 5],
        ['mapa', 4],
        ['vysilacka', 2],
        ['lekarnicka', 4]
      ]
    }
  ),
  plechovy: F(
    'plechovy',
    'Plechový',
    86,
    [15, 25],
    96,
    [C({ body: 'plast', head: 'helma', face: 'respirator', vest: true, fat: 0.8, tall: 1.1, hand: 'sekera', seed: 70 })],
    {
      slab: 'nohy',
      arm: 19,
      ap: 7,
      dodge: 0,
      step: 1.4,
      spd: 1.3,
      loot: [
        ['pancir', 2],
        ['ocel', 6, 3],
        ['kladivo', 3],
        ['svarbryle', 4]
      ]
    }
  ),
  kulometcik: F(
    'kulometcik',
    'Kulometčík',
    82,
    [18, 30],
    120,
    [C({ body: 'plast', head: 'helma', face: 'oblicej', hand: 'samopal', vest: true, fat: 0.5, seed: 71 })],
    {
      fr: 'armada',
      slab: 'ruce',
      ai: 'strelec',
      wpn: 'rifle',
      arm: 9,
      step: 1.5,
      hit: 60,
      see: 15,
      loot: [
        ['naboje762', 10, 5],
        ['kulomet', 0.8],
        ['vesta', 2],
        ['granat', 3]
      ]
    }
  ),
  medved: F('medved', 'Medvěd', 150, [18, 30], 135, [{ kind: 'medved', seed: 81 }], {
    por: 'medved',
    slab: 'hlava',
    arm: 5,
    dodge: 0,
    step: 0.9,
    spd: 2.2,
    fx: ['krvaci', 40],
    see: 9,
    loot: [
      ['maso', 10, 5],
      ['kozesina', 8, 2],
      ['kuze', 6, 2]
    ],
    kr: ['vsibir', 'dalny', 'sever', 'jakut']
  }),
  ozarpes: F(
    'ozarpes',
    'Ozářený pes',
    38,
    [8, 14],
    28,
    [
      { kind: 'pes', seed: 82, col: { body: '#5c6a4a' } },
      { kind: 'pes', seed: 83, col: { body: '#4a5248' } }
    ],
    { por: 'pes', slab: 'telo', ai: 'smecka', ap: 9, step: 0.8, spd: 2.5, dodge: 10, fx: ['krvaci', 30], loot: [], kr: ['ukraj', 'ural'] }
  ),
  // žije pod velkými městy: oči nemá, uši ano
  bledy: F(
    'bledy',
    'Slepý pes',
    46,
    [9, 16],
    30,
    [
      { kind: 'pes', seed: 84, col: { body: '#cfc6ba' } },
      { kind: 'pes', seed: 85, col: { body: '#bdb4ae' } }
    ],
    { por: 'pes', slab: 'hlava', ai: 'smecka', ap: 9, step: 0.8, spd: 2.3, dodge: 14, fx: ['krvaci', 24], loot: [], slepy: 1 }
  ),
  // ——— kraje ———
  havir: F(
    'havir',
    'Zapomenutý havíř',
    64,
    [12, 20],
    58,
    [C({ body: 'vatnik', head: 'helma', face: 'respirator', hand: 'sekera', seed: 91, col: { body: '#33302c' } })],
    {
      slab: 'telo',
      arm: 4,
      loot: [
        ['krumpac', 3],
        ['uhli', 7, 3],
        ['baterka', 4],
        ['prach', 3]
      ],
      kr: ['sever', 'kazach', 'ukraj']
    }
  ),
  metrar: F(
    'metrar',
    'Metrař',
    44,
    [7, 13],
    40,
    [
      C({ body: 'parka', head: 'kapuce', face: 'respirator', hand: 'nuz', seed: 92, col: { skin: '#b9b4ac' } }),
      C({ body: 'vatnik', head: 'kukla', hand: 'nuz', seed: 93 })
    ],
    {
      slab: 'hlava',
      ai: 'smecka',
      dodge: 12,
      fx: ['krvaci', 25],
      loot: [
        ['baterie', 6],
        ['elektronka', 4],
        ['houby', 5],
        ['kabel', 3]
      ],
      kr: ['moskva']
    }
  ),
  prevoznik: F(
    'prevoznik',
    'Převozník',
    56,
    [10, 17],
    48,
    [C({ body: 'parka', head: 'usanka', face: 'vousy', hand: 'pacidlo', seed: 94, col: { body: '#3f5648' } })],
    {
      slab: 'nohy',
      loot: [
        ['ryba', 7, 3],
        ['lano', 5],
        ['udice', 3],
        ['kaviar', 1]
      ],
      kr: ['povolzi', 'zsibir']
    }
  ),
  ostraha: F('ostraha', 'Ostraha závodu', 60, [14, 23], 66, [C({ body: 'plast', head: 'helma', face: 'oblicej', hand: 'samopal', seed: 95 })], {
    slab: 'telo',
    ai: 'strelec',
    wpn: 'rifle',
    arm: 6,
    hit: 62,
    see: 14,
    loot: [
      ['naboje762', 9, 3],
      ['propustka', 3],
      ['ppsh', 1],
      ['cu', 4, 2]
    ],
    kr: ['ural']
  }),
  vrtar: F(
    'vrtar',
    'Vrtař',
    66,
    [11, 19],
    54,
    [C({ body: 'vatnik', head: 'helma', face: 'vousy', hand: 'hasak', seed: 96, col: { body: '#6a4a22' } })],
    {
      slab: 'ruce',
      hod: 'molotov',
      loot: [
        ['kanystr', 5],
        ['ropa', 6, 3],
        ['trubka', 5],
        ['guma', 4, 2]
      ],
      kr: ['zsibir']
    }
  ),
  lovec: F('lovec', 'Lovec', 50, [18, 29], 74, [C({ body: 'kozich', head: 'usanka', face: 'vousy', hand: 'puska', legs: 'valenky', seed: 97 })], {
    slab: 'telo',
    ai: 'odstrel',
    wpn: 'rifle',
    hit: 66,
    see: 20,
    loot: [
      ['kozesina', 5, 2],
      ['maso', 6, 2],
      ['past', 4],
      ['naboje762', 7, 2],
      ['lyze', 2]
    ],
    kr: ['vsibir', 'jakut', 'dalny']
  }),
  omrzlik: F(
    'omrzlik',
    'Omrzlík',
    92,
    [12, 20],
    64,
    [{ kind: 'najemnik', body: 'vatnik', head: 'usanka', face: 'static', legs: 'valenky', seed: 98, col: { body: '#8fa4b4', skin: '#9fb8c8' } }],
    {
      por: 'najemnik',
      slab: 'nohy',
      ap: 6,
      arm: 4,
      dodge: 0,
      step: 1.6,
      spd: 0.9,
      fx: ['mrzne', 60],
      loot: [
        ['kozesina', 3],
        ['vodka', 5],
        ['odznak', 4],
        ['zlato', 0.6]
      ],
      kr: ['jakut', 'sever']
    }
  ),
  paserak: F(
    'paserak',
    'Pašerák',
    50,
    [11, 18],
    52,
    [C({ body: 'bunda', head: 'cepice', face: 'sala', hand: 'pistole', seed: 99, col: { body: '#2f3a44' } })],
    {
      slab: 'ruce',
      ai: 'strelec',
      wpn: 'pistol',
      hod: 'svetlice',
      dodge: 12,
      loot: [
        ['dziny', 3],
        ['dolary', 2],
        ['kava', 4],
        ['hra', 2],
        ['kaviar', 2],
        ['raketnice', 2]
      ],
      kr: ['dalny', 'pobalti']
    }
  ),
  kozak: F(
    'kozak',
    'Stepní banda',
    58,
    [12, 20],
    60,
    [C({ body: 'plast', head: 'usanka', face: 'vousy', hand: 'nuz', seed: 100, col: { body: '#4a2424' } })],
    {
      slab: 'nohy',
      ap: 9,
      step: 0.8,
      fx: ['krvaci', 35],
      loot: [
        ['savle', 1.6],
        ['papacha', 3],
        ['sul', 5, 2],
        ['vodka', 4],
        ['salo', 4]
      ],
      kr: ['jih', 'ukraj']
    }
  ),
  stalker: F('stalker', 'Stalker', 54, [16, 26], 70, [C({ body: 'plast', head: 'kapuce', face: 'gp5', hand: 'puska', pack: true, seed: 101 })], {
    slab: 'telo',
    ai: 'strelec',
    wpn: 'rifle',
    arm: 5,
    see: 15,
    loot: [
      ['jod', 6, 2],
      ['dozimetr', 3],
      ['filtr', 6],
      ['sks', 1],
      ['oblek', 1.5]
    ],
    kr: ['ukraj']
  }),
  partyzan: F(
    'partyzan',
    'Lesní bratr',
    52,
    [16, 26],
    66,
    [C({ body: 'plast', head: 'cepice', face: 'vousy', hand: 'puska', seed: 102, col: { body: '#43503a' } })],
    {
      slab: 'telo',
      ai: 'strelec',
      wpn: 'rifle',
      dodge: 12,
      see: 14,
      loot: [
        ['houby', 5, 2],
        ['naboje762', 7, 2],
        ['mina', 2],
        ['med', 3],
        ['kuse', 2]
      ],
      kr: ['pobalti']
    }
  ),
  horal: F(
    'horal',
    'Horal',
    60,
    [14, 23],
    68,
    [C({ body: 'kabat', head: 'usanka', face: 'vousy', hand: 'puska', seed: 103, col: { body: '#26221f' } })],
    {
      slab: 'ruce',
      ai: 'strelec',
      wpn: 'rifle',
      see: 16,
      fx: ['krvaci', 25],
      loot: [
        ['vino', 4],
        ['papacha', 3],
        ['savle', 1.2],
        ['naboje762', 6, 2],
        ['caj', 5, 2]
      ],
      kr: ['kavkaz']
    }
  ),
  jezdec: F(
    'jezdec',
    'Stepní jezdec',
    50,
    [10, 18],
    56,
    [C({ body: 'bunda', head: 'kukla', face: 'bryle', hand: 'pacidlo', seed: 104, col: { body: '#5a4a30' } })],
    {
      slab: 'telo',
      ai: 'smecka',
      ap: 10,
      step: 0.7,
      dodge: 14,
      loot: [
        ['kumys', 4],
        ['kanystr', 3],
        ['kuze', 4],
        ['pneu', 1]
      ],
      kr: ['kazach']
    }
  ),
  basmac: F(
    'basmac',
    'Písečný vlk',
    54,
    [12, 20],
    62,
    [C({ body: 'zupan', head: 'satek', face: 'sala', hand: 'samopal', seed: 105, col: { body: '#7a5a34' } })],
    {
      slab: 'telo',
      ai: 'strelec',
      wpn: 'rifle',
      fx: ['oslepen', 30],
      dodge: 10,
      loot: [
        ['bavlna', 5, 3],
        ['caj', 5],
        ['chalat', 3],
        ['ryze', 4],
        ['ledek', 4, 2]
      ],
      kr: ['asie', 'kazach']
    }
  ),
  // ——— frakce ———
  stavkokaz: F(
    'stavkokaz',
    'Úderník odborů',
    68,
    [13, 22],
    58,
    [C({ body: 'vatnik', head: 'helma', face: 'vousy', hand: 'hasak', seed: 111, col: { body: '#5a2a24' } })],
    {
      slab: 'nohy',
      arm: 4,
      fr: 'odbory',
      loot: [
        ['kladivo', 3],
        ['soucastky', 6, 3],
        ['tusonka', 5],
        ['lozisko', 3]
      ]
    }
  ),
  poutnik: F(
    'poutnik',
    'Poutník',
    46,
    [9, 15],
    42,
    [C({ body: 'kabat', head: 'kapuce', face: 'vousy', hand: 'klice', seed: 112, col: { body: '#1f1d1f' } })],
    {
      slab: 'telo',
      fr: 'verici',
      fx: ['panika', 0],
      loot: [
        ['svicka', 6, 3],
        ['bylinky', 5, 2],
        ['ikona', 0.6],
        ['med', 3]
      ]
    }
  ),
  laborant: F(
    'laborant',
    'Ozbrojený laborant',
    44,
    [10, 16],
    58,
    [C({ body: 'kabat', head: 'nic', face: 'bryle', hand: 'pistole', seed: 113, col: { body: '#c9c6ba' } })],
    {
      slab: 'telo',
      ai: 'strelec',
      wpn: 'pistol',
      hod: 'kyselina',
      fr: 'vedci',
      loot: [
        ['kyselina', 4],
        ['cip', 1.5],
        ['elektronka', 6, 2],
        ['uhlicko', 4]
      ]
    }
  ),
  zakon: F(
    'zakon',
    'Vor',
    62,
    [12, 20],
    72,
    [C({ body: 'kabat', head: 'brigadyrka', face: 'vousy', hand: 'nuz', seed: 114, col: { body: '#2a2830' } })],
    {
      slab: 'hlava',
      fr: 'vor',
      dodge: 14,
      fx: ['krvaci', 45],
      loot: [
        ['zlato', 1.2],
        ['cigarety', 8, 4],
        ['paklice', 2],
        ['morfium', 2],
        ['dolary', 1.5]
      ]
    }
  )
};
/** Silnější kusy: [název, životy ×, rána ×, útok navíc]. */
export const ELITA2: Record<string, [string, number, number, number][]> = {
  gopnik: [['Slávik Tepláky', 1.7, 1.3, 1]],
  rvac: [
    ['Železný Fedot', 1.5, 1.3, 1],
    ['Bouchač', 1.4, 1.5, 1]
  ],
  strazny: [['Vrchní strážný', 1.5, 1.2, 1]],
  medved: [['Pán tajgy', 1.4, 1.2, 1]],
  havir: [['Předák z hloubky', 1.6, 1.3, 1]],
  metrar: [['Přednosta stanice', 1.7, 1.4, 1]],
  kozak: [['Ataman', 1.6, 1.3, 2]],
  partyzan: [['Velitel lesa', 1.5, 1.3, 1]],
  horal: [['Starší rodu', 1.5, 1.4, 1]],
  zakon: [['Korunovaný vor', 1.6, 1.4, 2]],
  omrzlik: [['Ledový domovník', 1.7, 1.3, 1]],
  ostraha: [['Velitel směny', 1.5, 1.3, 1]]
};
/** Povahy nájemníků: [kdo, váha, od jaké síly místa, koho zastoupí]. S každým stupněm jich přibývá, ať není každý byt stejný. */
export const POVAHY: [string, number, number, ('najemnik' | 'najemnice')[]][] = [
  ['spac', 1.8, 1.1, ['najemnik', 'najemnice']],
  ['hospodyne', 2.6, 1.4, ['najemnice']],
  ['topenar', 2.2, 1.9, ['najemnik']],
  ['hlasatel', 2, 2.4, ['najemnik', 'najemnice']]
];
/** Kdo ještě patří mezi nájemníky, když se počítá, koho už hráč dostal. */
export const NAJEMNICI_FOE = new Set(['najemnice', ...POVAHY.map(p => p[0])]);
/** Kdo žije ve kterém kraji: [soupeř, váha, od jakého nebezpečí]. Míchá se do obecného losu. */
export const KRAJANE: Record<string, [string, number, number][]> = {
  sever: [
    ['havir', 5, 2],
    ['medved', 1.5, 3],
    ['omrzlik', 2, 3]
  ],
  stred: [
    ['strazny', 5, 2],
    ['rvac', 4, 1],
    ['snajpr', 2, 3]
  ],
  moskva: [
    ['metrar', 6, 2],
    ['strazny', 3, 2],
    ['chemik', 2, 3],
    ['snajpr', 2, 4]
  ],
  povolzi: [
    ['prevoznik', 6, 1],
    ['rvac', 3, 2]
  ],
  ural: [
    ['ostraha', 5, 2],
    ['plechovy', 2.5, 4],
    ['ozarpes', 2, 3]
  ],
  zsibir: [
    ['vrtar', 6, 2],
    ['prevoznik', 2, 1],
    ['medved', 1, 3]
  ],
  vsibir: [
    ['lovec', 5, 2],
    ['medved', 3.5, 2]
  ],
  jakut: [
    ['omrzlik', 6, 2],
    ['lovec', 4, 2],
    ['medved', 1.5, 3]
  ],
  dalny: [
    ['paserak', 6, 1],
    ['lovec', 2, 2]
  ],
  jih: [
    ['kozak', 6, 1],
    ['rvac', 3, 2]
  ],
  ukraj: [
    ['stalker', 5, 2],
    ['ozarpes', 5, 1],
    ['havir', 2, 2],
    ['kozak', 2, 2]
  ],
  pobalti: [
    ['partyzan', 6, 2],
    ['paserak', 2, 2],
    ['chemik', 1.5, 3]
  ],
  kavkaz: [
    ['horal', 6, 1],
    ['snajpr', 1.5, 3]
  ],
  kazach: [
    ['jezdec', 6, 1],
    ['havir', 2, 2],
    ['basmac', 2, 3]
  ],
  asie: [
    ['basmac', 6, 2],
    ['jezdec', 2, 2]
  ]
};
/** Je to voják? Každý v uniformě, který slouží nebo sloužil armádě. Stroj ne. */
export const jeVojak = (f: { id: string; fr?: string; stroj?: unknown }) => !f.stroj && (f.fr === 'armada' || (DRUH[f.id] || f.id) === 'vojak');
/** Ke komu se místní soupeř řadí, když se losuje obsazení bytu nebo ulice. */
export const DRUH: Record<string, 'lupic' | 'maroder' | 'pes' | 'vlk' | 'vojak'> = {
  gopnik: 'lupic',
  metrar: 'lupic',
  prevoznik: 'lupic',
  paserak: 'lupic',
  poutnik: 'lupic',
  stavkokaz: 'lupic',
  rvac: 'maroder',
  metac: 'maroder',
  chemik: 'maroder',
  snajpr: 'maroder',
  havir: 'maroder',
  omrzlik: 'maroder',
  vrtar: 'maroder',
  lovec: 'maroder',
  kozak: 'maroder',
  stalker: 'maroder',
  partyzan: 'maroder',
  horal: 'maroder',
  jezdec: 'maroder',
  basmac: 'maroder',
  zakon: 'maroder',
  laborant: 'maroder',
  strazny: 'vojak',
  ostraha: 'vojak',
  velitel: 'vojak',
  plechovy: 'vojak',
  kulometcik: 'vojak',
  ozarpes: 'pes',
  medved: 'vlk',
  bledy: 'pes'
};
/** Šéf kraje: jméno, z koho vychází, kolikrát víc životů a rány, dva domovní řády, ochranka a co po něm zbude. */
export interface Sef {
  cs: string;
  foe: string;
  k: number;
  d: number;
  rad: [string, string];
  s: string[];
  jm: string;
}
export const SEFOVE: Record<string, Sef> = {
  sever: { cs: 'Starý Štajgr', foe: 'havir', k: 4.2, d: 1.5, rad: ['zhasni', 'ticho'], s: ['havir', 'havir'], jm: 'lampa' },
  stred: { cs: 'Teta Kohoutková', foe: 'snajpr', k: 4.8, d: 1.2, rad: ['poradek', 'zhasni'], s: ['strazny', 'rvac'], jm: 'zlatyklic' },
  povolzi: { cs: 'Kapitán Omut', foe: 'prevoznik', k: 4.4, d: 1.6, rad: ['pozdrav', 'poradek'], s: ['prevoznik', 'rvac'], jm: 'kotva' },
  ural: { cs: 'Mistr Slévač', foe: 'plechovy', k: 2.9, d: 1.4, rad: ['zout', 'zpravy'], s: ['ostraha', 'ostraha'], jm: 'uralka' },
  zsibir: { cs: 'Hořící Tomáš', foe: 'vrtar', k: 4, d: 1.5, rad: ['zhasni', 'dvere'], s: ['vrtar', 'metac'], jm: 'plamen' },
  vsibir: { cs: 'Tajga Matka', foe: 'lovec', k: 4, d: 1.3, rad: ['ticho', 'poradek'], s: ['medved', 'lovec'], jm: 'kozichmatky' },
  jakut: { cs: 'Pán mrazu', foe: 'omrzlik', k: 3.6, d: 1.5, rad: ['dvere', 'pozdrav'], s: ['omrzlik', 'omrzlik'], jm: 'srdceledu' },
  dalny: { cs: 'Paní přístavu', foe: 'paserak', k: 4.2, d: 1.5, rad: ['papir', 'zpravy'], s: ['paserak', 'snajpr'], jm: 'perla' },
  jih: { cs: 'Ataman Mýto', foe: 'kozak', k: 4, d: 1.6, rad: ['fronta', 'pozdrav'], s: ['kozak', 'kozak', 'rvac'], jm: 'atamanka' },
  ukraj: { cs: 'Správce zóny', foe: 'stalker', k: 4, d: 1.4, rad: ['zout', 'zhasni'], s: ['ozarpes', 'ozarpes', 'stalker'], jm: 'olovo' },
  pobalti: { cs: 'Tichá Vilma', foe: 'partyzan', k: 4, d: 1.5, rad: ['ticho', 'dvere'], s: ['partyzan', 'partyzan'], jm: 'jantar' },
  kavkaz: { cs: 'Dědeček Irakli', foe: 'horal', k: 4, d: 1.4, rad: ['pozdrav', 'poradek'], s: ['horal', 'horal'], jm: 'dyka' },
  kazach: { cs: 'Major Rampa', foe: 'velitel', k: 3.6, d: 1.6, rad: ['papir', 'zpravy'], s: ['jezdec', 'kulometcik'], jm: 'skafandr' },
  asie: { cs: 'Chán bazaru', foe: 'basmac', k: 4.2, d: 1.5, rad: ['fronta', 'zout'], s: ['basmac', 'basmac', 'rvac'], jm: 'turban' },
  // Moskva má pánů sedm; tohle je ten osmý, dole pod nimi. Nic, co by jinde nebylo, po něm nezbude.
  moskva: { cs: 'Ředitel metra', foe: 'velitel', k: 3.6, d: 1.5, rad: ['papir', 'fronta'], s: ['metrar', 'metrar', 'strazny'], jm: '' }
};

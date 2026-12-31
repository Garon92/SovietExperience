// Dílna: z čeho je věc složená, co která surovina změní, a úpravy. Všechno se počítá na jednom místě: slozeny().
import type { Item } from './items';
import type { Dov } from './postava';
import type { Mod } from './rules';
import { JM } from './pojmenovane';
export type Dr = 'blizko' | 'strel' | 'odev' | 'zelezo' | 'zada';
/** Čím se liší od obyčejné: pevnost, váha, mráz, vodivost. */
type P4 = [number, number, number, number];
export interface Dil {
  id: string;
  cs: string;
  na: string[];
  /** kolik kusů suroviny spolkne */ n: number;
  /** co díl hlavně mění, stejnými slovy jako čísla v dílně */ k: string;
}
const D = (id: string, cs: string, na: string, n: number, k: string): Dil => ({ id, cs, na: na.split(' '), n, k });
export const DILY: Record<Dr, Dil[]> = {
  blizko: [
    D('hlava', 'hlava', 'ocel srot titan cu hlinik sklo', 3, 'síla rány'),
    D('topurko', 'topůrko', 'drevo prkna bakelit hlinik guma titan', 2, 'přesnost'),
    D('spoj', 'spoj', 'hrebiky drat lano izolepa ocel', 1, 'výdrž a kritická rána'),
    D('omotavka', 'omotávka', 'latka kuze guma lano kozesina izolepa', 1, 'přesnost')
  ],
  strel: [
    D('hlaven', 'hlaveň', 'ocel srot titan cu', 3, 'rána a dostřel'),
    D('zaver', 'závěr', 'soucastky ocel lozisko titan hlinik', 2, 'aby se nezasekla'),
    D('pazba', 'pažba', 'prkna drevo bakelit hlinik kuze titan', 2, 'přesnost a váha'),
    D('obal', 'obal', 'latka kozesina guma kuze izolepa', 1, 'zásek v mrazu a hluk')
  ],
  odev: [
    D('svrsek', 'svršek', 'latka kuze kozesina guma bavlna', 3, 'ochrana'),
    D('vypln', 'výplň', 'bavlna noviny kozesina latka', 2, 'teplo'),
    D('podsivka', 'podšívka', 'latka kozesina bavlna kuze cu', 2, 'teplo a záření'),
    D('spony', 'spony', 'drat kuze lano hlinik guma', 1, 'výdrž a tichost')
  ],
  zelezo: [
    D('plat', 'plát', 'ocel srot titan hlinik cu', 4, 'ochrana'),
    D('vypln', 'výplň', 'latka bavlna guma kozesina noviny', 2, 'teplo a tichost'),
    D('podsivka', 'podšívka', 'latka kozesina kuze cu', 1, 'teplo a záření'),
    D('remeny', 'řemeny', 'kuze lano drat latka', 1, 'výdrž')
  ],
  zada: [
    D('svrsek', 'plášť', 'latka kuze guma bavlna', 3, 'výdrž'),
    D('ram', 'rám', 'drevo prkna hlinik titan ocel', 2, 'nosnost'),
    D('podsivka', 'záda', 'latka kozesina guma', 1, 'teplo'),
    D('remeny', 'popruhy', 'latka kuze lano drat', 1, 'nosnost')
  ]
};
/** Z čeho je věc od výroby. */
const VYCHOZI: Record<Dr, string[]> = {
  blizko: ['ocel', 'drevo', 'hrebiky', 'latka'],
  strel: ['ocel', 'soucastky', 'prkna', 'latka'],
  odev: ['latka', 'bavlna', 'latka', 'drat'],
  zelezo: ['ocel', 'latka', 'latka', 'kuze'],
  zada: ['latka', 'drevo', 'latka', 'latka']
};
const JINAK: Record<string, string[]> = {
  hokejka: ['drevo', 'drevo', 'izolepa', 'latka'],
  obusek: ['guma', 'guma', 'drat', 'kuze'],
  kytara: ['drevo', 'drevo', 'drat', 'latka'],
  pacidlo: ['ocel', 'guma', 'hrebiky', 'latka'],
  hasak: ['ocel', 'guma', 'hrebiky', 'latka'],
  bunda: ['kuze', 'latka', 'latka', 'drat'],
  kozich: ['kozesina', 'bavlna', 'latka', 'kuze'],
  papacha: ['kozesina', 'latka', 'latka', 'kuze'],
  usanka: ['kozesina', 'latka', 'latka', 'lano'],
  bagancata: ['kuze', 'latka', 'latka', 'kuze'],
  holinky: ['guma', 'latka', 'latka', 'guma'],
  valenky: ['latka', 'bavlna', 'latka', 'guma'],
  rukavice: ['kuze', 'latka', 'latka', 'lano'],
  oblek: ['guma', 'latka', 'latka', 'guma'],
  tankukla: ['kuze', 'latka', 'latka', 'kuze'],
  kuse: ['drevo', 'soucastky', 'prkna', 'latka'],
  krosna: ['latka', 'hlinik', 'latka', 'kuze']
};
const ZELEZO = ['helma', 'vesta', 'pancir'];
export const druhVeci = (d: Item): Dr | null =>
  !d.slot || d.slot === 'svetlo' || ['gp5', 'svarbryle', 'avoska'].includes(d.id)
    ? null
    : ZELEZO.includes(d.id)
      ? 'zelezo'
      : d.slot === 'zbran'
        ? d.ammo
          ? 'strel'
          : 'blizko'
        : d.slot === 'zada'
          ? 'zada'
          : 'odev';
/** Které jiné kusy mají díly, co na tenhle sednou: u střelných na stejný náboj, u zbraní nablízko ze stejného materiálu, u oděvu na totéž místo. */
export const dilySednou =
  (d: Item) =>
  (x: Item): boolean => {
    const k = druhVeci(d);
    if (!k || k !== druhVeci(x) || d.slot !== x.slot) return false;
    return d.id === x.id || (k === 'strel' ? d.ammo === x.ammo : k === 'blizko' ? puvodni(d)[0] === puvodni(x)[0] : true);
  };
/** Co se ranami ničí: zbraně, svršek, pancíř a co je na hlavě. Bot, batohu ani rukavic se opotřebení netýká. */
export const niciSe = (d: Item): boolean => !!d.dmg || ['telo', 'vesta', 'hlava'].includes(d.slot || '');
export const puvodni = (d: Item): string[] => JINAK[d.id] || VYCHOZI[druhVeci(d) || 'odev'];
/** Nůž nemá hlavu s topůrkem: díly se u některých věcí jmenují po svém. */
const DILY_CS: Record<string, string[]> = {
  nuz: ['čepel', 'rukojeť'],
  savle: ['čepel', 'rukojeť'],
  kosa: ['čepel', 'násada'],
  krumpac: ['hlava', 'násada'],
  lopatka: ['list', 'násada'],
  pacidlo: ['hák', 'rukojeť'],
  hasak: ['čelist', 'rukojeť'],
  hokejka: ['čepel', 'hůl'],
  obusek: ['tělo', 'rukojeť'],
  kytara: ['tělo', 'krk', 'struny', 'popruh'],
  kuse: ['lučiště', 'spoušť'],
  valenky: ['svršek', 'stélka'],
  bagancata: ['svršek', 'stélka'],
  holinky: ['svršek', 'stélka']
};
/** Na co se díl u některých věcí dá vyměnit: na kytaru se hřebíky ani guma nenatáhnou. */
const DILY_NA: Record<string, (string | 0)[]> = {
  kytara: ['drevo prkna bakelit hlinik ocel', 'drevo prkna bakelit hlinik titan', 'drat ocel cu', 0]
};
/** Kde se věc neničí, tam díl místo výdrže chrání. */
const BEZ_VYDRZE: Record<string, [string, [Vl, Vl, Vl, Vl]]> = {
  'zada/0': ['ochrana', [{ a: 0.5 }, { k: 0.12 }, {}, {}]],
  'odev/3': ['ochrana a tichost', [{ a: 0.35 }, { k: 0.05 }, {}, { q: -1 }]]
};
/** Díly konkrétní věci i s jejich jmény. Vrátit se jde vždycky i k tomu, z čeho byl díl původně. */
export const dilyVeci = (d: Item): Dil[] => {
  const P = puvodni(d),
    k = druhVeci(d);
  return !k
    ? []
    : DILY[k].map((x, i) => {
        const na = DILY_NA[d.id]?.[i] ? (DILY_NA[d.id][i] as string).split(' ') : x.na;
        return {
          ...x,
          cs: DILY_CS[d.id]?.[i] || x.cs,
          k: (!niciSe(d) && BEZ_VYDRZE[k + '/' + i]?.[0]) || x.k,
          na: na.includes(P[i]) ? na : [...na, P[i]]
        };
      });
};
/** Čtvrtý pád dílu: „vyměnit hlavu“. */
export const dil4 = (cs: string) => (cs === 'záda' ? cs : cs.replace(/a$/, 'u'));
/** Pevnost, váha, mráz, vodivost. Doplňuje Item.mat u věcí, které jsou materiál jen tady. */
export const MAT: Record<string, P4> = {
  prkna: [3, 4, 7, 0],
  drevo: [2, 4, 6, 0],
  latka: [2, 1, 5, 0],
  srot: [5, 8, 4, 6],
  ocel: [8, 8, 5, 5],
  kuze: [4, 3, 6, 0],
  kozesina: [2, 2, 10, 0],
  guma: [3, 3, 2, 0],
  sklo: [1, 4, 4, 0],
  cu: [4, 8, 5, 10],
  hlinik: [5, 3, 6, 8],
  titan: [10, 4, 9, 2],
  bakelit: [3, 2, 4, 0],
  bavlna: [1, 1, 7, 0],
  noviny: [1, 1, 6, 0],
  izolepa: [2, 1, 3, 0],
  drat: [4, 3, 4, 9],
  lano: [3, 2, 5, 0],
  hrebiky: [5, 4, 3, 6],
  soucastky: [5, 5, 4, 5],
  lozisko: [8, 5, 7, 4]
};
/** Kolik která vlastnost dílu změní. Klíče: d rána %, h přesnost, c kritická, r dostřel, a ochrana, t teplo, k váha kg, q tichost, w opotřebení %, z mráz (jen střelné), j zasekávání, n hluk, o ochrana před zářením, u nosnost. */
type Vl = Partial<Record<'d' | 'h' | 'c' | 'r' | 'a' | 't' | 'k' | 'q' | 'w' | 'z' | 'j' | 'n' | 'o' | 'u', number>>;
const VLIV: Record<Dr, [Vl, Vl, Vl, Vl][]> = {
  blizko: [
    [{ d: 4, c: 1.2, w: -9 }, { d: 2, h: -0.9, k: 0.1 }, {}, {}],
    [{ h: 1.3, w: -5 }, { h: -1.6, k: 0.14 }, {}, { h: -0.4 }],
    [{ c: 0.8, w: -9 }, { d: 1 }, {}, {}],
    [{ h: 0.9 }, {}, { t: 0.15 }, { h: -0.5 }]
  ],
  strel: [
    [{ d: 4, r: 0.5, h: 1, w: -10 }, { h: 0.6, k: 0.14, n: -0.3 }, { z: 0.4 }, {}],
    [{ j: -1.3, w: -5 }, { k: 0.05 }, { z: 0.8 }, {}],
    [{ w: -2, h: 0.5 }, { h: 1.1, k: 0.22 }, { z: 0.2 }, { h: -0.3 }],
    [{ h: 0.6 }, {}, { z: 0.7, n: -0.35 }, {}]
  ],
  odev: [
    [{ a: 0.7, w: -8 }, { k: 0.18 }, { t: 0.4 }, {}],
    [{ a: 0.3 }, { k: 0.1 }, { t: 0.8 }, {}],
    [{ a: 0.2 }, { k: 0.06 }, { t: 0.4 }, { o: 3, t: -0.2 }],
    [{ w: -7 }, { k: 0.05 }, {}, { q: -1 }]
  ],
  zelezo: [
    [{ a: 1.1, w: -7 }, { k: 0.55 }, {}, {}],
    [{ a: 0.5, q: 0.6 }, { k: 0.1 }, { t: 0.5 }, {}],
    [{}, {}, { t: 0.4 }, { o: 2 }],
    [{ w: -9, k: -0.1 }, {}, {}, { q: -0.6 }]
  ],
  zada: [
    [{ w: -9 }, { k: 0.12 }, {}, {}],
    [{ u: 1.1, w: -4 }, { k: 0.12, u: -0.4 }, {}, {}],
    [{}, { k: 0.05 }, { t: 0.35 }, {}],
    [{ u: 0.9 }, {}, {}, { q: -0.8 }]
  ]
};
export interface Uprava {
  id: string;
  cs: string;
  ic: string;
  na: Dr[];
  /** jen pro tyhle věci nebo místa na těle */ jen?: string[];
  need: [string, number][];
  /** co úprava umí a v číslech věci to není vidět; čísla se počítají pro každý kus zvlášť */ slo?: string;
  plan?: 1;
  dov?: [Dov, number];
  f(o: Item): void;
}
const ef = (o: Item, k: keyof NonNullable<Item['ef']>, n: number) => {
    o.ef = { ...(o.ef || {}), [k]: (o.ef?.[k] || 0) + n };
  },
  m2 = (o: Item, m: Mod, n: number) => {
    o.mm = [...(o.mm || []), [m, n]];
  },
  rana = (o: Item, k: number) => {
    if (o.dmg) o.dmg = [Math.round(o.dmg[0] * k), Math.round(o.dmg[1] * k)];
  };
export const UPRAVY: Uprava[] = [
  {
    id: 'tlumic',
    cs: 'Tlumič',
    ic: 'quiet',
    na: ['strel'],
    jen: ['pistole', 'revolver', 'puska', 'samopal', 'ppsh', 'sks', 'svd'],
    need: [
      ['trubka', 1],
      ['guma', 1],
      ['latka', 1]
    ],
    slo: 'výstřel skoro neslyšet',
    plan: 1,
    dov: ['mec', 35],
    f(o) {
      o.noise = Math.round((o.noise || 10) * 0.3);
      o.tich = true;
      rana(o, 0.92);
    }
  },
  {
    id: 'optika',
    cs: 'Puškohled',
    ic: 'eye',
    na: ['strel'],
    jen: ['puska', 'samopal', 'sks', 'svd', 'kulomet', 'kuse'],
    need: [
      ['dalekohled', 1],
      ['drat', 1]
    ],
    dov: ['mec', 15],
    f(o) {
      o.rng! += 5;
      o.hit = (o.hit || 0) + 7;
    }
  },
  {
    id: 'tulska',
    cs: 'Tulská hlaveň',
    ic: 'hlaven',
    na: ['strel'],
    jen: ['puska', 'samopal', 'ppsh', 'sks', 'svd', 'kulomet'],
    need: [
      ['hlaven', 1],
      ['soucastky', 2]
    ],
    dov: ['mec', 15],
    f(o) {
      rana(o, 1.22);
      o.rng! += 3;
      o.kg += 0.6;
    }
  },
  {
    id: 'zasobnik',
    cs: 'Velký zásobník',
    ic: 'ammo',
    na: ['strel'],
    jen: ['pistole', 'samopal', 'ppsh', 'sks', 'svd', 'kulomet'],
    need: [
      ['ocel', 2],
      ['soucastky', 2]
    ],
    dov: ['mec', 20],
    f(o) {
      o.mag = Math.max((o.mag || 1) + 1, Math.round((o.mag || 1) * 1.6));
      o.kg += 0.3;
    }
  },
  {
    id: 'popruh',
    cs: 'Popruh',
    ic: 'bag',
    na: ['strel'],
    jen: ['brokovnice', 'puska', 'samopal', 'ppsh', 'sks', 'svd', 'kulomet', 'kuse'],
    need: [
      ['kuze', 1],
      ['drat', 1]
    ],
    f(o) {
      o.kg *= 0.66;
    }
  },
  {
    id: 'bajonet',
    cs: 'Bajonet',
    ic: 'bajonet',
    na: ['strel'],
    jen: ['puska', 'sks', 'samopal', 'svd', 'ppsh'],
    need: [
      ['nuz', 1],
      ['drat', 1]
    ],
    slo: 'zblízka bodne, i bez nábojů',
    f(o) {
      ef(o, 'bajonet', 1);
    }
  },
  {
    id: 'zkratit',
    cs: 'Zkrácená hlaveň',
    ic: 'saw',
    na: ['strel'],
    jen: ['puska', 'brokovnice', 'sks', 'svd', 'samopal'],
    need: [
      ['pila', 1],
      ['izolepa', 1]
    ],
    dov: ['mec', 10],
    f(o) {
      o.ap = Math.max(2, (o.ap || 4) - 1);
      o.rng = Math.max(3, Math.round(o.rng! * 0.65));
      o.kg *= 0.85;
    }
  },
  {
    id: 'svitilna',
    cs: 'Svítilna',
    ic: 'torch',
    na: ['strel'],
    jen: ['pistole', 'revolver', 'brokovnice', 'obrez', 'puska', 'samopal', 'ppsh', 'sks', 'svd', 'kulomet', 'kuse'],
    need: [
      ['baterka', 1],
      ['izolepa', 1]
    ],
    slo: 've tmě míříš jako ve dne a rozsvítíš ji klávesou F; bere baterie',
    f(o) {
      ef(o, 'svetlo', 1);
    }
  },
  {
    id: 'hreby',
    cs: 'Pobité hřeby',
    ic: 'nail',
    na: ['blizko'],
    jen: ['kladivo', 'hokejka', 'obusek', 'kytara'],
    need: [['hrebiky', 4]],
    f(o) {
      ef(o, 'krvaci', 32);
    }
  },
  {
    id: 'ostri',
    cs: 'Ostří',
    ic: 'sword',
    na: ['blizko'],
    jen: ['nuz', 'sekera', 'kosa', 'lopatka', 'savle', 'krumpac'],
    need: [
      ['sklo', 1],
      ['kuze', 1]
    ],
    dov: ['mec', 8],
    f(o) {
      o.crit = (o.crit || 0) + 9;
      rana(o, 1.05);
    }
  },
  {
    id: 'zavazi',
    cs: 'Závaží',
    ic: 'weight',
    na: ['blizko'],
    jen: ['sekera', 'pacidlo', 'hasak', 'kladivo', 'lopatka', 'hokejka', 'krumpac', 'obusek', 'kytara'],
    need: [
      ['srot', 3],
      ['drat', 1]
    ],
    f(o) {
      rana(o, 1.18);
      o.hit = (o.hit || 0) - 4;
      o.kg += 0.8;
    }
  },
  {
    id: 'proud',
    cs: 'Pod proudem',
    ic: 'bolt',
    na: ['blizko'],
    need: [
      ['baterie', 3],
      ['civka', 1],
      ['cu', 1]
    ],
    slo: 'každou ranou omráčí s šancí 25 %',
    plan: 1,
    dov: ['mec', 40],
    f(o) {
      ef(o, 'omracen', 25);
    }
  },
  {
    id: 'poutko',
    cs: 'Poutko',
    ic: 'rope',
    na: ['blizko'],
    need: [['lano', 1]],
    f(o) {
      o.hit = (o.hit || 0) + 5;
      o.crit = (o.crit || 0) + 4;
    }
  },
  {
    id: 'zuby',
    cs: 'Zuby',
    ic: 'saw',
    na: ['blizko'],
    jen: ['nuz', 'sekera', 'pacidlo', 'hasak', 'kladivo', 'kosa', 'lopatka', 'hokejka', 'savle', 'krumpac', 'obusek'],
    need: [
      ['pila', 1],
      ['hrebiky', 1]
    ],
    slo: 'projde pancířem',
    dov: ['mec', 15],
    f(o) {
      ef(o, 'prurez', 5);
    }
  },
  {
    id: 'lept',
    cs: 'Kyselá drážka',
    ic: 'acid',
    na: ['blizko'],
    jen: ['nuz', 'sekera', 'pacidlo', 'hasak', 'kosa', 'lopatka', 'savle', 'krumpac'],
    need: [
      ['kyselina', 1],
      ['sklo', 1]
    ],
    slo: 'každá rána rozežírá pancíř',
    plan: 1,
    dov: ['che', 25],
    f(o) {
      ef(o, 'lept', 1);
    }
  },
  {
    id: 'kapsy',
    cs: 'Kapsy navíc',
    ic: 'bag',
    na: ['odev', 'zada', 'zelezo'],
    jen: ['telo', 'zada', 'vesta'],
    need: [
      ['latka', 2],
      ['drat', 1]
    ],
    f(o) {
      o.cap = (o.cap || 0) + 5;
    }
  },
  {
    id: 'platy',
    cs: 'Všité pláty',
    ic: 'armor',
    na: ['odev'],
    jen: ['vatnik', 'kozich', 'plast', 'kabat', 'parka', 'bunda', 'bagancata'],
    need: [
      ['ocel', 2],
      ['drat', 1]
    ],
    dov: ['mec', 10],
    f(o) {
      o.arm = (o.arm || 0) + 4;
      o.kg += 2;
    }
  },
  {
    id: 'kozesina',
    cs: 'Kožešina',
    ic: 'fur',
    na: ['odev', 'zelezo'],
    jen: [
      'vatnik',
      'kozich',
      'plast',
      'kabat',
      'parka',
      'bunda',
      'chalat',
      'usanka',
      'papacha',
      'kulich',
      'kepka',
      'tankukla',
      'helma',
      'valenky',
      'bagancata',
      'holinky',
      'rukavice'
    ],
    need: [['kozesina', 1]],
    f(o) {
      o.heat = (o.heat || 0) + 4;
    }
  },
  {
    id: 'maskovani',
    cs: 'Bílé maskování',
    ic: 'snow',
    na: ['odev', 'zada'],
    jen: ['vatnik', 'kozich', 'plast', 'kabat', 'parka', 'bunda', 'oblek', 'batoh', 'krosna', 'usanka', 'papacha', 'kulich'],
    need: [
      ['barva', 1],
      ['latka', 1]
    ],
    slo: 'hůř tě uvidí',
    f(o) {
      o.quiet = (o.quiet || 0) + 14;
    }
  },
  {
    id: 'pogumovat',
    cs: 'Pogumování',
    ic: 'rad',
    na: ['odev'],
    jen: ['vatnik', 'kozich', 'plast', 'kabat', 'parka', 'bunda', 'chalat', 'valenky', 'bagancata'],
    need: [
      ['guma', 2],
      ['izolepa', 1]
    ],
    dov: ['che', 8],
    f(o) {
      o.ochr = (o.ochr || 0) + 20;
    }
  },
  {
    id: 'hroty',
    cs: 'Hroty do ledu',
    ic: 'boots',
    na: ['odev'],
    jen: ['nohy'],
    need: [['hrebiky', 4]],
    slo: 'úhyb +5, na ledu neuklouzneš',
    f(o) {
      m2(o, 'dodge', 5);
      o.led = 1;
    }
  },
  {
    id: 'plst',
    cs: 'Plstěná podrážka',
    ic: 'quiet',
    na: ['odev'],
    jen: ['nohy'],
    need: [['latka', 2]],
    f(o) {
      o.quiet = (o.quiet || 0) + 20;
    }
  },
  {
    id: 'celovka',
    cs: 'Čelovka',
    ic: 'torch',
    na: ['odev', 'zelezo'],
    jen: ['hlava'],
    need: [
      ['baterka', 1],
      ['drat', 1]
    ],
    slo: 've tmě vidíš dál a rozsvítíš ji klávesou F',
    f(o) {
      m2(o, 'light', 4);
    }
  },
  {
    id: 'skrys',
    cs: 'Tajná kapsa',
    ic: 'secret',
    na: ['odev', 'zada'],
    jen: ['telo', 'zada'],
    need: [
      ['kuze', 1],
      ['latka', 1]
    ],
    slo: 'při prohře ti nevezmou peníze',
    f(o) {
      ef(o, 'skrys', 1);
    }
  },
  {
    id: 'ram',
    cs: 'Rám s popruhy',
    ic: 'bag',
    na: ['zada'],
    need: [
      ['hlinik', 1],
      ['kuze', 1]
    ],
    dov: ['mec', 12],
    f(o) {
      o.cap = (o.cap || 0) + 9;
    }
  }
];
export const UPR: Record<string, Uprava> = Object.fromEntries(UPRAVY.map(u => [u.id, u]));
/** V jakém pořadí se úpravy počítají. Zkrácená hlaveň ubírá z dostřelu samotné zbraně, puškohled a delší hlaveň se přičtou až k tomu. */
const poradiU = (id: string) => (id === 'zkratit' ? -1 : UPRAVY.findIndex(u => u.id === id));
/** Dvě úpravy na stejném místě: na konci hlavně a na podrážce je místo jen pro jednu. */
const VADI: [string, string][] = [
  ['tlumic', 'bajonet'],
  ['zkratit', 'bajonet'],
  ['hroty', 'plst']
];
/** Která už nasazená úprava překáží té nové. */
export const vadi = (id: string, up: string[] = []): string =>
  VADI.map(([a, b]) => (a === id ? b : b === id ? a : '')).find(x => x && up.includes(x)) || '';
/** Úpravy, které se na věc hodí. */
export const hodiSe = (d: Item): Uprava[] => {
  const k = druhVeci(d);
  return k ? UPRAVY.filter(u => u.na.includes(k) && (!u.jen || u.jen.includes(d.id) || u.jen.includes(d.slot!))) : [];
};
export const MISTDALSICH = (q = 0) => Math.min(3, 1 + q);
const r1 = (v: number) => Math.round(v * 10) / 10;
/** Kolikrát líp slouží věc podle jakosti: běžná, dobrá, deficit, import, ze Západu. */
export const SILA_Q = [0.85, 1, 1.17, 1.36, 1.6];
/** A podle toho, jak je sešlá: do pětiny opotřebení se nic neděje, na odpis zbude něco přes půlku. */
export const silaO = (o = 0) => 1 - (Math.max(0, Math.min(100, o) - 20) / 80) * 0.45;
/** Kdo jakost nemá napsanou, ukazuje se jako dobrý kus. */
export const silaV = (s: { q?: number; o?: number }) => SILA_Q[s.q ?? 1] * silaO(s.o);
const r05 = (v: number) => Math.round(v * 2) / 2;
/** Hlavní čísla podle jakosti a opotřebení: rána, ochrana, teplo a nosnost. */
export function sJakosti(d: Item, s: { q?: number; o?: number }): Item {
  const k = silaV(s);
  if (!d.slot || Math.abs(k - 1) < 0.004) return d;
  const o: Item = { ...d },
    mene = (x: number, c: number) => x * (1 + (k - 1) * c);
  if (d.dmg) {
    const a = Math.max(1, Math.round(d.dmg[0] * k));
    o.dmg = [a, Math.max(a + 1, Math.round(d.dmg[1] * k))];
  }
  if (d.arm) o.arm = Math.max(0.5, r05(d.arm * k));
  if (d.heat && d.heat > 0) o.heat = Math.max(0.5, r05(mene(d.heat, 0.7)));
  if (d.cap) o.cap = Math.max(2, Math.round(mene(d.cap, 0.6)));
  // u záření se podle jakosti a stavu mění, kolik ho projde
  // a u sešlého kusu, kolik z ochrany zbylo: díravý kabát chrání míň, ale nikdy nepustí víc než žádný
  if (d.ochr) o.ochr = Math.round(Math.max(100 - Math.max(0, 100 - d.ochr) / (1 + (k - 1) * 0.7), d.ochr * mene(1, 0.7)));
  return o;
}
/** Jak se opotřebení řekne slovem. */
export const stavV = (s: { i: string; o?: number }, d: Item): string => {
  const o = s.o || 0,
    kov = !!d.dmg || ZELEZO.includes(d.id);
  return o <= 4
    ? 'jako nové'
    : o <= 20
      ? 'zachovalé'
      : o <= 45
        ? kov
          ? 'ohmatané'
          : 'obnošené'
        : o <= 70
          ? kov
            ? 'rezavé'
            : 'odrbané'
          : 'na odpis';
};
/** Výsledná věc: základ, materiály, úpravy a jméno dohromady. */
export function slozeny(d: Item, s: { mt?: string[]; up?: string[]; jm?: string }): Item {
  const o: Item = { ...d, dmg: d.dmg && [d.dmg[0], d.dmg[1]] },
    k = druhVeci(d),
    V: Vl = {};
  // jméno napřed: materiály a úpravy se k tomu, co pojmenovaná věc umí, přičtou
  const j = s.jm ? JM[s.jm] : undefined;
  if (j) {
    o.cs = j.cs;
    o.val = Math.round(d.val * 4 + 120);
    j.f?.(o);
  }
  if (k && s.mt) {
    const z = puvodni(d);
    for (let i = 0; i < 4; i++) {
      const m = MAT[s.mt[i]];
      if (!m) continue;
      const b = MAT[z[i]] || [2, 1, 4, 0];
      const w = (!niciSe(d) && BEZ_VYDRZE[k + '/' + i]?.[1]) || VLIV[k][i];
      for (let p = 0; p < 4; p++) for (const [x, c] of Object.entries(w[p])) V[x as 'd'] = (V[x as 'd'] || 0) + c! * (m[p] - b[p]);
    }
    // sklo: křehké, ale řeže
    if (s.mt[0] === 'sklo' && k === 'blizko') {
      o.crit = (o.crit || 0) + 22;
      ef(o, 'krvaci', 25);
    }
    if (V.d && o.dmg) o.dmg = [Math.max(1, Math.round(o.dmg[0] * (1 + V.d / 100))), Math.max(2, Math.round(o.dmg[1] * (1 + V.d / 100)))];
    if (V.h) o.hit = Math.round((o.hit || 0) + V.h);
    if (V.c) o.crit = Math.max(0, Math.round((o.crit || 0) + V.c));
    if (V.r && (o.rng || 0) > 2) o.rng = Math.max(3, Math.round(o.rng! + V.r));
    if (V.a) o.arm = Math.max(0, Math.round((o.arm || 0) + V.a));
    if (V.t) o.heat = Math.max(0, Math.round((o.heat || 0) + V.t));
    if (V.k) o.kg = Math.max(o.kg * 0.45, r1(o.kg + V.k * (k === 'zelezo' ? Math.max(0.4, o.kg / 8) : 1)));
    if (V.q) o.quiet = Math.round((o.quiet || 0) + V.q) || undefined;
    if (V.o) o.ochr = Math.max(0, Math.round((o.ochr || 0) + V.o));
    if (V.u) o.cap = Math.max(4, Math.round((o.cap || 0) + V.u));
    if (V.n && o.noise) o.noise = Math.max(1, Math.round(o.noise + V.n));
    o.ot = Math.max(0.25, 1 + (V.w || 0) / 100);
    o.mz = Math.max(0, Math.min(10, 5 + (V.z || 0)));
    o.jam = Math.max(-12, V.j || 0);
  }
  // na pořadí montáže nezáleží: co ubírá podílem, to platí pro samotnou zbraň, a teprve pak se přičítá
  for (const u of [...(s.up || [])].sort((a, b) => poradiU(a) - poradiU(b))) UPR[u]?.f(o);
  j?.g?.(o);
  o.kg = r1(o.kg);
  if (s.up?.length) o.val = Math.round(o.val * (1 + 0.18 * s.up.length));
  return o;
}
/** Oprava: hlavní surovina a kolik, podle opotřebení. */
export function opravaZa(d: Item, mt: string[] | undefined, o: number, /** kolik z materiálu stačí: šikovné ruce míň */ dil = 1): [string, number][] {
  const z = mt?.[0] && MAT[mt[0]] ? mt[0] : puvodni(d)[0],
    n = Math.max(1, Math.ceil((o / 100) * (druhVeci(d) === 'zelezo' ? 4 : 3) * dil));
  const R: [string, number][] = [[z, n]];
  if (d.ammo && o > 30 && dil > 0.5) R.push(['soucastky', 1]);
  return R;
}

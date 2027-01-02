// POZOR, PROZRAZUJE: kdo v kterém bytě bydlel, jak ho měl zařízený a co se tu stalo naposledy
// Nájemníci bytů. Každý má pár věcí, podle kterých ho hráč pozná, vlastní tapety a stopu posledního dne. Nábytek se nestaví po kusech,
// ale po skupinkách (televize a naproti ní pohovka s kobercem), aby byt vypadal obydleně, ne rozházeně.
//
// Zápis kroku: „60% kus | jiný kus“ = šance a náhradní řešení, když se první nevejde.
// Skupinka: „televize 1 0; pohovka 1 3 2?“ = druh, posun podél zdi, posun od zdi, otočení po čtvrtkruzích.
// Značky: ? nemusí být, * svítí nebo hraje, ! rozbité, ° doprostřed, @NW jen k těmhle zdem. „=jmeno“ je hotová sestava.
import type { Flat, Floor, Put, Room } from './interior';
import type { Bld } from './panelak';
import type { RT } from './plan';
import { PROPS, PropKind } from './props';
import { NA_ZDI } from './props-byty';
import { NA_ZDI_PAMET } from './props-pamet';
import { NA_ZDI_VEREJNE } from './props-verejne';
import { E_WALL, E_WIN } from './level';
import { hash, rng, Rng } from '../core/rng';
import type { Stav, StylBytu } from './stylbytu';
const PI = Math.PI;
/** Visí na zdi: skříň ani jiná vysoká věc před ně nesmí. */
export const NASTENNE = new Set<string>([
  'kober_zed',
  'radiotocka',
  ...NA_ZDI,
  ...NA_ZDI_PAMET,
  ...NA_ZDI_VEREJNE,
  'otisky_zed',
  'p_lampa',
  'p_nika',
  'p_trubky',
  'p_vpust'
]);
interface Kus {
  k: PropKind;
  /** posun, jen u skupinky */ u?: number;
  v: number;
  rot: number;
  /** nemusí být */ ne: boolean;
  on: boolean;
  zle: boolean;
  mid: boolean;
  zdi?: string;
}
interface Krok {
  p: number;
  /** možnosti: jméno sestavy, nebo kusy */ o: (string | Kus[])[];
}
const pamet = new Map<string, Krok>();
function rozeber(s: string): Krok {
  let k = pamet.get(s);
  if (k) return k;
  const m = /^(\d+)% (.*)$/.exec(s),
    telo = m ? m[2] : s;
  k = {
    p: m ? +m[1] / 100 : 1,
    o: telo.split('|').map(a => {
      const t = a.trim();
      if (t[0] === '=') return t.slice(1);
      return t.split(';').map(b => {
        const q = /^([a-z_]+)(?: (-?\d+) (-?\d+)(?: ([0-3]))?)?([?*!°]*)(?: ?@([NWSE]+))?$/.exec(b.trim());
        if (!q || !(q[1] in PROPS)) throw new Error('nájemníci: nerozumím „' + b + '“');
        return {
          k: q[1] as PropKind,
          u: q[2] === undefined ? undefined : +q[2],
          v: +(q[3] || 0),
          rot: +(q[4] || 0),
          ne: q[5].includes('?'),
          on: q[5].includes('*'),
          zle: q[5].includes('!'),
          mid: q[5].includes('°'),
          zdi: q[6]
        };
      });
    })
  };
  pamet.set(s, k);
  return k;
}
const SMERY = ['N', 'W', 'S', 'E'] as const,
  RY = [0, PI / 2, PI, -PI / 2];
/** Hrana za dlaždicí podle toho, ke které zdi je skupinka zády. */
const ZA: [number, number][] = [
  [0, -1],
  [-1, 0],
  [0, 1],
  [1, 0]
];
/** Postaví celou skupinku najednou: buď se vejde, co se vejít musí, nebo nic. */
export function sestav(F: Floor, R: Room, K: Kus[], r: Rng): Put[] | null {
  const L = F.lvl,
    C: { x: number; z: number; s: number; p: number }[] = [],
    zdi = K.find(k => k.zdi)?.zdi || (K.some(k => NASTENNE.has(k.k)) ? 'NW' : 'NWSE'),
    stred = K[0].mid;
  /** kam přijde kus ze skupinky: levý horní roh, rozměr a otočení ve světě */
  const kam = (x: number, z: number, s: number, k: Kus) => {
    const d = PROPS[k.k],
      a = k.rot & 1 ? d.d : d.w,
      b = k.rot & 1 ? d.w : d.d,
      u = k.u || 0,
      v = k.v,
      [X, Z, w, h] =
        s === 0
          ? [x + u, z + v, a, b]
          : s === 1
            ? [x + v, z - u - a + 1, b, a]
            : s === 2
              ? [x - u - a + 1, z - v - b + 1, a, b]
              : [x - v - b + 1, z + u, b, a];
    let ry = RY[s] + (k.rot * PI) / 2;
    if (ry > PI + 0.01) ry -= 2 * PI;
    return { X, Z, w, h, ry };
  };
  const zed = (x: number, z: number, s: number) => L.edge(x, z, ZA[s][0], ZA[s][1]);
  /** Co stojí u zdi, musí ji mít za zády; vysoké a zavěšené věci nesmí před okno. */
  const opre = (x: number, z: number, s: number, k: Kus) => {
    if (k.rot || k.v) return true;
    const d = PROPS[k.k],
      m = kam(x, z, s, k),
      vys = d.h >= 1.1 || NASTENNE.has(k.k);
    for (let i = 0; i < m.w; i++)
      for (let j = 0; j < m.h; j++) {
        const kraj = s === 0 ? j === 0 : s === 1 ? i === 0 : s === 2 ? j === m.h - 1 : i === m.w - 1;
        if (!kraj) continue;
        if (!L.in(m.X + i, m.Z + j)) return false;
        const e = zed(m.X + i, m.Z + j, s);
        if (e !== E_WALL && !(e === E_WIN && !vys)) return false;
      }
    return true;
  };
  for (const c of zdi) {
    const s = SMERY.indexOf(c as 'N');
    for (const [x, z] of R.cells) {
      const e = zed(x, z, s);
      if (stred ? e === E_WALL || e === E_WIN : e !== E_WALL && e !== E_WIN) continue;
      if (!stred && !K.every(k => k.ne || opre(x, z, s, k))) continue;
      C.push({ x, z, s, p: r() + (s < 2 ? 0.3 : 0) });
    }
  }
  C.sort((a, b) => b.p - a.p);
  /** Rychlé ne: něco povinného by stálo v jiném pokoji, ve dveřích nebo v jiném nábytku. */
  const volno = (c: (typeof C)[0]) =>
    K.every(k => {
      if (k.ne) return true;
      const m = kam(c.x, c.z, c.s, k);
      for (let j = 0; j < m.h; j++)
        for (let i = 0; i < m.w; i++) if (F.room(m.X + i, m.Z + j) !== R || (PROPS[k.k].solid && F.plno(m.X + i, m.Z + j))) return false;
      return true;
    });
  let zkus = 0;
  for (const c of C) {
    if (!volno(c)) continue;
    if (++zkus > 8) break;
    const P: Put[] = [];
    let ok = true;
    for (const k of K) {
      const m = kam(c.x, c.z, c.s, k),
        p = k.ne && !stred && !opre(c.x, c.z, c.s, k) ? null : F.polozka(R, k.k, m.X, m.Z, m.ry, { on: k.on, broken: k.zle });
      if (p) P.push(p);
      else if (!k.ne) {
        ok = false;
        break;
      }
    }
    if (ok) return P;
    for (const p of P) F.zrus(p);
  }
  return null;
}
// ——— hotové sestavy ———
const SESTAVY: Record<string, string[]> = {
  telka: [
    'televize 1 0*; kober_zem 0 1?; pohovka 1 3 2',
    'stenka 0 0; televize 3 0*; kober_zem 1 1?; pohovka 2 3 2',
    'televize 0 0*; pohovka 0 2 2; kreslo 2 2 2?',
    'televize 0 0*; kreslo 0 2 2; kreslo 1 2 2?; lampa 2 0?',
    'televize 1 0*; pohovka 0 3 2; kreslo -1 1 1?; kober_zem 0 1?',
    'pohovka 0 0; televize 0 3 2*; kober_zem 0 1?'
  ],
  sedacka: [
    'pohovka 0 0; kober_zed 0 0?; lampa 2 0*?; kober_zem 0 1?',
    'pohovka 0 0; kreslo 2 0?; kober_zem 0 1?',
    'kreslo 0 0; lampa 1 0*?; kreslo 2 0?'
  ],
  hosti: [
    'stul 0 1; zidle 0 0; zidle 1 0?; zidle 0 2 2?; zidle 1 2 2?',
    'stul 0 0; zidle 0 1 2; zidle 1 1 2?; zidle 2 0 3?',
    'stul 1 0; zidle 0 0 1; zidle 3 0 3?; zidle 1 1 2?'
  ],
  postel: ['postel 0 0; kober_zed 0 0?; lampa 2 0*?', 'postel 0 0; kober_zed 0 0?; zidle 2 0?', 'postel 0 0; kvetina 2 0?', 'postel 0 0; kufr 2 0?'],
  postele: ['postel 0 0; postel 0 2?; kober_zem 0 1?', 'postel 0 0; postel 0 1', 'postel 0 0; lampa 2 0*?; postel 3 0?'],
  psaci: ['psaci_stul 0 0*; zidle 0 1 2; knihovna 2 0?', 'psaci_stul 0 0*; zidle 1 1 2; kvetina 2 0?', 'psaci_stul 0 0; zidle 0 1 2; lampa 2 0*?'],
  cteni: ['kreslo 0 0; lampa 1 0*?; knihovna 2 0? @NW', 'knihovna 0 0; kreslo 1 0; lampa 2 0*? @NW'],
  skrine: ['skrin @NW', 'skrin 0 0; zehlici 1 0?', 'stenka @NW', 'skrin 0 0; kvetina 1 0?'],
  kuchyn: [
    'linka 0 0; sporak 2 0; lednice 3 0? @NW',
    'sporak 0 0; linka 1 0; lednice 3 0? @NW',
    'linka 0 0; sporak 2 0; lednice 3 0?',
    'linka 0 0; sporak 2 0?'
  ],
  jidlo: [
    'kuch_stul 0 0; zidle 1 0 3; zidle 0 1 2?',
    'kuch_stul 1 0; zidle 0 0 1; zidle 2 0 3?',
    'kuch_stul 0 0; zidle 0 1 2',
    'kuch_stul 0 0; zidle 1 0 3'
  ],
  chodba: ['botnik 0 0; vesak 1 0? @NW', 'vesak 0 0; botnik 1 0? @NW', 'botnik 0 0; telefon 1 0?', 'botnik']
};
export interface Najemnik {
  /** jak častý je */ w?: number;
  /** kraje, kam patří; jinde je vzácný */ kr?: string;
  s?: Partial<StylBytu>;
  /** obývák, ložnice, dětský, kuchyň, koupelna, předsíň, další pokoj */ L: string[];
  B?: string[];
  D?: string[];
  K?: string[];
  T?: string[];
  H?: string[];
  S?: string[];
  /** do kterékoliv světnice, když bydlí ve vlastní chalupě */ dum?: string[];
  /** pokoje, kam se po těchhle krocích nedává běžný nábytek */ jen?: string;
}
const JIH = 'asie kavkaz kazach',
  ZIMA = 'sever jakut vsibir zsibir ural',
  MORE = 'sever dalny pobalti jih';
export const NAJEMNICI: Record<string, Najemnik> = {
  rodina: {
    w: 2.2,
    L: ['=telka', '60% =hosti', 'fotky_rodina @NW', '50% =skrine'],
    D: ['hracky', '70% kresby @NW'],
    B: ['=postele', 'kocarek', '=skrine'],
    T: ['60% susak'],
    H: ['=chodba', '50% kocarek', '40% kolo_zed @NW']
  },
  duchodci: {
    w: 1.8,
    s: { tap: 'kvety', zav: 'zaclona' },
    L: ['samovar_stolek 0 0; kreslo 1 0; kreslo -1 0?', 'hodiny_zed @NW', '=telka', 'citronik', 'fotky_rodina @NW'],
    B: ['=postele', '=skrine', '50% ikona_kout @NW'],
    K: ['noviny_stoh', '50% police_kompoty @NW']
  },
  babicka: {
    w: 1.6,
    s: { tap: 'kvety', zav: 'zaclona', pod: 'natrena' },
    L: ['ikona_kout @NW', 'samovar_stolek 0 0; kreslo 1 0', 'siciak 0 0; zidle 0 1 2', 'skrabadlo', '=sedacka', '60% truhla_malovana'],
    B: ['=postel', 'truhla_malovana', 'fotky_rodina @NW'],
    K: ['police_kompoty @NW', '60% citronik'],
    dum: ['ikona_kout @NW', 'samovar_stolek 0 0; kreslo 1 0?', 'siciak', 'skrabadlo']
  },
  opilec: {
    w: 1.4,
    s: { tap: 'olej', stari: 0.9, zav: 'noviny' },
    L: ['matrace', 'lahve', 'lahve', 'prevrzena', 'stul 0 0; zidle 0 1 2', '50% televize!', 'lahve', '50% kybliky'],
    B: ['matrace', 'lahve', '60% satstvo'],
    K: ['lahve', 'lahve'],
    H: ['lahve', '=chodba'],
    jen: 'LB',
    dum: ['matrace', 'lahve', 'lahve', 'prevrzena']
  },
  inzenyr: {
    w: 1.3,
    s: { tap: 'pruhy', pod: 'parkety' },
    L: ['=psaci', 'tabule_doma', 'knihovna 0 0; knihovna 1 0 @NW', 'mapa_spendliky @NW', '=telka'],
    S: ['ponk', 'tabule_doma', '=psaci'],
    B: ['=postele', '=skrine', '40% telefon']
  },
  myslivec: {
    w: 1.1,
    s: { tap: 'oblozeni', pod: 'prkna' },
    L: ['kuze_medvedi 0 1; pohovka 0 0 @NW | kuze_medvedi°', 'parohy @NW', 'parohy @NW', '40% stojan_zbrani @NW', '=sedacka', '60% kamna_plech @NW'],
    B: ['=postel', 'trezor', '=skrine'],
    H: ['lyze_kout', '=chodba'],
    dum: ['kuze_medvedi°', 'parohy @NW', 'lyze_kout']
  },
  doktor: {
    s: { tap: 'pruhy', pod: 'lino' },
    L: ['kostra', 'lekar @NW', '=psaci', '=cteni', '50% telefon', '=telka'],
    S: ['luzko', 'skrin_leky @NW', 'vaha', 'zidle'],
    B: ['=postele', '=skrine'],
    K: ['50% citronik']
  },
  ucitel: {
    s: { tap: 'kosy' },
    L: ['tabule_doma', 'globus', '=psaci', 'knihovna 0 0; knihovna 1 0? @NW', 'knihy_hromada', '50% lavice_skolni'],
    S: ['tabule_doma', 'lavice_skolni', 'lavice_skolni', 'knihovna @NW'],
    B: ['=postel', 'knihy_hromada', '=skrine'],
    D: ['lavice_skolni', 'mapa_spendliky @NW']
  },
  smelinar: {
    s: { tap: 'medailony', zav: 'zaluzie' },
    L: ['harampadi', 'krabice 0 0; krabice 1 0; krabice 2 0?', 'televize 0 0; televize 1 0; televize 2 0?', 'kufry_doma', '=sedacka', '40% trezor'],
    B: ['krabice 0 0; krabice 1 0?', 'panna 0 0; panna 1 0?', '=postel', 'trezor'],
    H: ['krabice', 'krabice', 'telefon'],
    S: ['harampadi', 'regal @NW', 'krabice', 'krabice']
  },
  hudebnik: {
    s: { tap: 'vlna' },
    L: ['piano 0 0; zidle 0 1 2 @NW | piano 0 0; zidle 0 1 2', 'violoncello 0 0; zidle 1 0', 'gramofon', 'plakaty @NW', '=sedacka', 'lampa*'],
    B: ['=postel', 'gramofon', 'plakaty @NW', '=skrine'],
    S: ['bubny', 'violoncello', 'plakaty @NW', 'gramofon']
  },
  prazdny: {
    w: 0.5,
    s: { tap: 'hola', zav: 'nic', stari: 1 },
    L: ['70% sut', '60% krabice', '35% matrace', '40% kybliky', '30% lahve', '40% prevrzena'],
    B: ['50% matrace', '40% satstvo', '40% krabice'],
    D: ['50% hracky', '40% krabice'],
    K: ['linka!', '40% sut'],
    H: ['40% krabice'],
    S: ['sut', '40% krabice'],
    jen: 'LBDKHS'
  },
  namornik: {
    kr: MORE,
    s: { tap: 'pruhy', pal: ['#54606a', '#8b9094', '#2f4a60'], foto: 'more', pod: 'prkna' },
    L: ['police_namornik @NW', 'visuta_sit', 'kormidlo', 'mapa_spendliky @NW', '=sedacka', 'lampa*', '50% akvarium*'],
    B: ['visuta_sit', 'police_namornik @NW', '=skrine'],
    H: ['=chodba', 'obrazy @NW'],
    dum: ['police_namornik @NW', 'visuta_sit']
  },
  holubar: {
    s: { tap: 'noviny', pod: 'natrena', zav: 'nic' },
    L: ['holubi_klece @NW', 'holubi_klece @NW | holubi_klece', 'pytle', 'zidle', '=sedacka', 'kybliky'],
    B: ['=postel', 'holubi_klece', '=skrine'],
    S: ['holubi_klece', 'holubi_klece', 'pytle'],
    dum: ['holubi_klece @NW', 'pytle']
  },
  radioamater: {
    w: 1.2,
    s: { tap: 'olej' },
    L: ['radiostena 0 0*; zidle 0 1 2 @NW | radiostena*', 'mapa_spendliky @NW', 'kufr_vysilac*', 'ponk 0 0; zidle 0 1 2?', '=sedacka', 'krabice'],
    B: ['=postel', 'radiotocka @NW', 'krabice', '=skrine'],
    S: ['radiostena* @NW | radiostena*', 'ponk', 'krabice'],
    dum: ['radiostena* @NW | radiostena*', 'mapa_spendliky @NW']
  },
  svadlena: {
    w: 1.2,
    s: { tap: 'ovaly' },
    L: ['panna 0 0; panna 1 0; panna 2 0?', 'siciak 0 0*; zidle 0 1 2', 'latky', 'latky', 'zehlici', 'lampa*', '=sedacka'],
    B: ['panna', '=postel', '=skrine', 'latky'],
    S: ['siciak 0 0; zidle 0 1 2', 'panna', 'latky', 'regal @NW'],
    dum: ['siciak 0 0; zidle 0 1 2', 'panna', 'latky']
  },
  student: {
    w: 1.2,
    s: { tap: 'noviny', zav: 'nic' },
    L: ['matrace', 'knihy_hromada', 'knihy_hromada', 'gramofon', 'plakaty @NW', 'lahve', 'psaci_stroj 0 0*; zidle 0 1 2', 'kolo_zed @NW'],
    B: ['matrace', 'plakaty @NW', 'knihy_hromada', 'satstvo'],
    D: ['matrace', 'plakaty @NW', 'gramofon'],
    K: ['lahve', 'noviny_stoh'],
    jen: 'LB'
  },
  sachista: {
    s: { tap: 'krize', pod: 'ctverce' },
    L: [
      'sachy_stolek 1 0; zidle 0 0 1; zidle 2 0 3 | sachy_stolek 0 0; zidle 1 0 3',
      'sachy_stolek 1 0; zidle 0 0 1?; zidle 2 0 3?',
      'hodiny_zed @NW',
      '=cteni',
      'fotky @NW',
      '=sedacka'
    ],
    B: ['=postel', 'sachy_stolek', 'knihovna @NW', '=skrine'],
    K: ['sachy_stolek', 'noviny_stoh'],
    S: ['sachy_stolek 0 0; zidle 1 0 3', 'sachy_stolek', 'knihovna @NW']
  },
  hromadic: {
    s: { tap: 'kosy', stari: 0.8, zav: 'noviny' },
    L: [
      'harampadi',
      'noviny_stoh 0 0; noviny_stoh 1 0; noviny_stoh 2 0?',
      'harampadi',
      'krabice 0 0; krabice 1 0?',
      'televize!',
      'kreslo',
      'noviny_stoh',
      'kocarek',
      'sedacka_auto'
    ],
    B: ['noviny_stoh 0 0; noviny_stoh 1 0', 'harampadi', 'postel', 'krabice'],
    K: ['noviny_stoh', 'lahve'],
    H: ['noviny_stoh 0 0; noviny_stoh 1 0', 'krabice', 'harampadi'],
    D: ['harampadi', 'krabice', 'krabice'],
    S: ['harampadi', 'harampadi', 'noviny_stoh', 'noviny_stoh'],
    T: ['kybliky'],
    jen: 'LBDHS'
  },
  uprchli: {
    w: 1.6,
    s: { zav: 'zavesy' },
    L: [
      'stul_prostreny 0 1; zidle 0 0; zidle 1 0?; prevrzena 0 2? | stul_prostreny',
      'kufry_doma',
      'satstvo',
      'televize',
      'prevrzena',
      '=sedacka',
      'fotky_rodina @NW'
    ],
    B: ['=postele', 'satstvo', 'kufry_doma', '=skrine'],
    D: ['hracky', 'satstvo', 'postylka'],
    H: ['kufry_doma', 'botnik', 'satstvo'],
    K: ['prevrzena']
  },
  zustali: {
    w: 1.5,
    s: { zav: 'deka', tap: 'hola', stari: 0.9 },
    L: ['stan_pokoj 1 0; svicky 0 0*? | stan_pokoj', 'kamna_plech* @NW', 'carky @NW', 'bunkr_dek', 'krabice', 'svicky*'],
    B: ['matrace', 'carky @NW', 'satstvo'],
    K: ['kybliky', 'police_kompoty @NW'],
    H: ['barikada', 'krabice'],
    jen: 'LB',
    dum: ['stan_pokoj', 'carky @NW', 'svicky*']
  },
  fotograf: {
    s: { tap: 'olej', pal: ['#5c5a58', '#4a4846', '#2f2d2c'] },
    L: ['aparat 1 2 2; zidle 1 0 | aparat', 'fotky @NW', 'fotky @NW', '=sedacka', 'lampa*', 'krabice'],
    B: ['fotky @NW', '=postel', '=skrine'],
    T: ['temna_komora* | temna_komora* @NW'],
    S: ['temna_komora*', 'fotky @NW', 'aparat'],
    K: ['fotky @NW']
  },
  kutil: {
    w: 1.2,
    s: { tap: 'hola', pod: 'natrena' },
    L: ['motor_noviny', 'regal_dily @NW', 'sedacka_auto 0 0; televize 0 2 2? | sedacka_auto', 'ponk', 'pneu', 'kolo_zed @NW'],
    B: ['=postel', 'regal_dily @NW', 'pneu'],
    S: ['ponk', 'regal_dily @NW', '30% soustruh', 'pneu'],
    H: ['pneu', '=chodba'],
    dum: ['motor_noviny', 'regal_dily @NW', 'ponk']
  },
  zahradnik: {
    s: { zav: 'kvetinace', tap: 'pruhy', pal: ['#75805f', '#626d50', '#c2ad78'] },
    L: ['sazenice* @NW | sazenice*', 'sazenice*', 'citronik', 'kvetina', 'kvetina', 'pytle', '=sedacka', 'palma'],
    B: ['=postel', 'citronik', 'kvetina', '=skrine'],
    T: ['vana_zahradka*'],
    K: ['sazenice*', 'police_kompoty @NW'],
    H: ['kvetina', '=chodba', 'kybliky'],
    S: ['sazenice*', 'sazenice*', 'pytle'],
    dum: ['sazenice*', 'citronik', 'pytle']
  },
  hodinar: {
    s: { tap: 'medailony', pod: 'rybina' },
    L: ['hodiny_zed @NW', 'hodiny_zed @NW', 'hodinar_stul 0 0*; zidle 0 1 2 @NW | hodinar_stul*', 'hodiny_zed @NW', 'zidle', '=cteni', '=sedacka'],
    B: ['hodiny_zed @NW', '=postel', '=skrine'],
    H: ['hodiny_zed @NW', '=chodba'],
    S: ['hodinar_stul 0 0*; zidle 0 1 2', 'hodiny_zed @NW', 'hodiny_zed @NW'],
    dum: ['hodinar_stul 0 0*; zidle 0 1 2', 'hodiny_zed @NW', 'hodiny_zed @NW']
  },
  kocky: {
    s: { tap: 'kvety', stari: 0.7 },
    L: ['skrabadlo', 'skrabadlo', 'kreslo 0 0; skrabadlo 1 0; lampa 2 0*? | kreslo', 'kybliky', '=telka', 'skrabadlo', 'fotky @NW'],
    B: ['=postel', 'skrabadlo', '=skrine'],
    K: ['skrabadlo', 'lahve'],
    H: ['skrabadlo', '=chodba'],
    dum: ['skrabadlo', 'skrabadlo', 'fotky @NW']
  },
  akvarista: {
    s: { foto: 'more', tap: 'vlna', pal: ['#4f6c78', '#42606c', '#8fb0b0'] },
    L: ['akvarium* @NW | akvarium*', 'akvarium*', 'pohovka 0 0; akvarium 0 3 2*? | =sedacka', 'kvetina', 'kreslo'],
    B: ['akvarium*', '=postel', '=skrine'],
    K: ['kybliky'],
    T: ['kybliky'],
    S: ['akvarium*', 'akvarium*', 'kybliky']
  },
  astronom: {
    s: { foto: 'vesmir', tap: 'krize', pal: ['#3f4a60', '#354056', '#a8a88f'] },
    L: ['hvezdar', '=psaci', 'globus', 'knihovna 0 0; knihovna 1 0? @NW', 'mapa_spendliky @NW', '=sedacka'],
    B: ['hvezdar', '=postel', 'knihy_hromada', '=skrine'],
    S: ['hvezdar', '=psaci', 'tabule_doma'],
    dum: ['hvezdar', 'globus']
  },
  horolezec: {
    kr: 'kavkaz asie ural kazach',
    s: { foto: 'hory', tap: 'oblozeni' },
    L: ['stan_pokoj', 'lyze_kout', 'mapa_spendliky @NW', 'fotky @NW', 'kolo_zed @NW', '=sedacka'],
    B: ['matrace', 'lyze_kout', '=skrine', 'obrazy @NW'],
    H: ['lyze_kout', '=chodba', 'kolo_zed @NW'],
    dum: ['lyze_kout', 'fotky @NW']
  },
  vcelar: {
    kr: 'ukraj ural povolzi stred',
    s: { tap: 'kvety', pal: ['#9a7038', '#845e2e', '#d0b070'] },
    L: ['uly', 'uly', 'police_kompoty @NW', 'samovar_stolek 0 0; zidle 1 0 3', '=sedacka', 'obrazy @NW'],
    B: ['=postel', 'uly', '=skrine'],
    K: ['police_kompoty @NW', 'police_kompoty @NW'],
    S: ['uly', 'uly', 'police_kompoty @NW'],
    dum: ['uly', 'police_kompoty @NW', 'uly']
  },
  malir: {
    s: { tap: 'hola', pod: 'noviny', zav: 'nic' },
    L: ['stojan°| stojan', 'platna', 'platna', 'obrazy @NW', 'obrazy @NW', 'lahve', '=sedacka', 'kybliky'],
    B: ['=postel', 'obrazy @NW', 'platna'],
    S: ['stojan', 'platna', 'obrazy @NW', 'platna'],
    H: ['platna', '=chodba', 'obrazy @NW'],
    dum: ['stojan', 'platna', 'obrazy @NW']
  },
  loutkar: {
    s: { tap: 'zebra', pal: ['#7a4a44', '#683c38', '#c4a27a'] },
    L: ['loutky* @NW | loutky*', 'loutky*', 'zidle 0 1 2; zidle 1 1 2?; ponk 0 0 | ponk', 'latky', '=sedacka', 'kresby @NW'],
    B: ['loutky', '=postel', '=skrine'],
    D: ['loutky', 'hracky', 'postylka'],
    S: ['loutky*', 'latky', 'ponk']
  },
  letec: {
    s: { tap: 'pruhy', pal: ['#66768a', '#55647a', '#d0b070'] },
    L: ['letadylka°| letadylka', 'fotky @NW', '=psaci', 'mapa_spendliky @NW', '=telka', 'obrazy @NW'],
    B: ['letadylka°| letadylka', '=postel', '=skrine'],
    D: ['letadylka°| letadylka', 'postel', 'plakaty @NW'],
    S: ['letadylka°| letadylka', 'ponk', 'mapa_spendliky @NW'],
    dum: ['letadylka°| letadylka', 'mapa_spendliky @NW']
  },
  zeleznicar: {
    s: { tap: 'olej', pal: ['#5f7f78', '#4f6c66', '#7a3a2e'] },
    L: ['vlacky*| vlacky°*', 'hodiny_zed @NW', '=telka', 'obrazy @NW', 'telefon'],
    B: ['=postel', 'hodiny_zed @NW', '=skrine'],
    S: ['vlacky*', 'ponk', 'krabice'],
    H: ['telefon', '=chodba', 'hodiny_zed @NW'],
    dum: ['vlacky*', 'hodiny_zed @NW']
  },
  spisovatel: {
    s: { tap: 'krize', stari: 0.6 },
    L: [
      'psaci_stroj 0 0*; zidle 0 1 2 | psaci_stroj*',
      'knihy_hromada',
      'knihy_hromada',
      'knihovna 0 0; knihovna 1 0; knihovna 2 0? @NW',
      'noviny_stoh',
      'lahve',
      '=sedacka'
    ],
    B: ['matrace', 'knihy_hromada', 'knihy_hromada', '=skrine'],
    K: ['noviny_stoh', 'lahve'],
    S: ['psaci_stroj 0 0*; zidle 0 1 2', 'knihovna @NW', 'knihy_hromada'],
    dum: ['psaci_stroj 0 0*; zidle 0 1 2', 'knihy_hromada', 'knihy_hromada']
  },
  spion: {
    w: 0.7,
    s: { tap: 'pruhy', zav: 'zaluzie', stari: 0 },
    L: ['kufr_vysilac 1 0*; zidle 0 0 1 | kufr_vysilac*', 'mapa_spendliky @NW', 'psaci_stul 0 0*; zidle 0 1 2', 'telefon', 'fotky @NW'],
    B: ['postel', 'kufry_doma', 'trezor'],
    H: ['vesak', 'telefon'],
    jen: 'LB'
  },
  sportovec: {
    s: { tap: 'olej', pod: 'lino' },
    L: ['cinky', 'koza', 'plakaty @NW', 'cinky', 'kolo_zed @NW', '=telka'],
    B: ['=postel', 'cinky', 'plakaty @NW', '=skrine'],
    S: ['cinky', 'koza', 'matrace', 'plakaty @NW'],
    K: ['vaha']
  },
  silvestr: {
    s: { tap: 'medailony' },
    L: [
      'stromek 1 0*; darky 0 0; darky 2 0? | stromek*',
      'stul_prostreny 0 1*; zidle 0 0; zidle 1 0?; zidle 0 2 2?; zidle 1 2 2? | stul_prostreny*',
      'darky',
      'televize*',
      'lahve',
      '=sedacka'
    ],
    B: ['=postele', 'darky', '=skrine'],
    D: ['darky', 'hracky', 'postel', 'kresby @NW'],
    dum: ['stromek*', 'darky', 'stul_prostreny*']
  },
  svatba: {
    s: { tap: 'ovaly', pal: ['#947f68', '#7f6c56', '#b89a9a'] },
    L: [
      'stul_prostreny 0 1*; stul_prostreny 2 1*; zidle 0 0; zidle 1 0?; zidle 2 0?; zidle 3 0? | stul_prostreny*',
      'panna',
      'gramofon*',
      'lahve',
      'darky',
      'zidle',
      'prevrzena',
      'fotky @NW'
    ],
    B: ['=postele', 'darky', 'satstvo', 'panna'],
    H: ['=chodba', 'lahve'],
    K: ['lahve', 'stul_prostreny'],
    jen: 'L'
  },
  deti: {
    w: 1.2,
    s: { tap: 'ovaly', pod: 'lino' },
    L: ['bunkr_dek', 'hracky', 'kresby @NW', 'kresby @NW', '=telka', 'kocarek'],
    B: ['=postele', 'postylka 0 0; postylka 1 0?', 'kresby @NW', '=skrine'],
    D: ['palanda 0 0; palanda 0 2? | palanda', 'hracky', 'kresby @NW', 'bunkr_dek'],
    S: ['palanda', 'palanda', 'hracky', 'kresby @NW'],
    H: ['kocarek', '=chodba', 'kresby @NW'],
    T: ['susak']
  },
  pradlena: {
    s: { tap: 'kvety', zav: 'zaclona' },
    L: ['susak°| susak', 'susak°| susak', 'zehlici', 'latky', '=sedacka', '=skrine'],
    B: ['=postel', 'susak', '=skrine'],
    K: ['pracka', 'kybliky'],
    T: ['pracka', 'kybliky'],
    H: ['susak', '=chodba'],
    S: ['susak°| susak', 'zehlici', 'pracka']
  },
  knihovnik: {
    s: { tap: 'pruhy', pod: 'parkety' },
    L: [
      'regal_knihy @NW',
      'knihovna 0 0; knihovna 1 0; knihovna 2 0? @NW',
      'kreslo 0 0; lampa 1 0*; stojan_kniha 0 1 2? | kreslo',
      'knihy_hromada',
      'knihovna @NW',
      'knihy_hromada'
    ],
    B: ['=postel', 'knihovna 0 0; knihovna 1 0? @NW', 'knihy_hromada'],
    K: ['knihy_hromada'],
    H: ['knihovna 0 0; knihovna 1 0? @NW', 'botnik'],
    D: ['regal_knihy @NW | knihovna @NW', 'postylka', 'knihy_hromada'],
    S: ['regal_knihy @NW', 'knihovna @NW', 'kreslo'],
    dum: ['regal_knihy @NW', 'knihy_hromada', 'kreslo']
  },
  cestovatel: {
    s: { foto: 'palmy', tap: 'oblozeni' },
    L: ['globus', 'mapa_spendliky @NW', 'palma', 'kufry_doma', 'parohy @NW', 'obrazy @NW', '=sedacka', '=cteni'],
    B: ['=postel', 'kufry_doma', 'fotky @NW', '=skrine'],
    H: ['kufry_doma', '=chodba', 'mapa_spendliky @NW']
  },
  kucharka: {
    s: { tap: 'krize', zav: 'zaclona' },
    L: [
      'stul_prostreny 0 1; zidle 0 0; zidle 1 0?; zidle 0 2 2?; zidle 1 2 2? | stul_prostreny',
      'police_kompoty @NW',
      '=telka',
      'obrazy @NW',
      'citronik'
    ],
    K: ['=kuchyn', 'police_kompoty @NW', 'kuch_stul 0 0; kuch_stul 1 0?; zidle 0 1 2', 'samovar_stolek*'],
    B: ['=postele', '=skrine'],
    H: ['police_kompoty @NW', '=chodba'],
    dum: ['police_kompoty @NW', 'stul_prostreny']
  },
  rybar: {
    kr: MORE + ' povolzi jakut',
    s: { tap: 'olej', foto: 'more', pod: 'prkna' },
    L: ['hromada_siti', 'police_namornik @NW', 'kybliky', '=sedacka', 'obrazy @NW', 'samovar_stolek 0 0; zidle 1 0 3'],
    B: ['=postel', 'hromada_siti', '=skrine'],
    H: ['hromada_siti', '=chodba', 'lyze_kout'],
    T: ['susak'],
    dum: ['hromada_siti', 'kybliky', 'police_namornik @NW']
  },
  tkadlena: {
    kr: JIH,
    s: { tap: 'kosy' },
    L: ['tkalcovsky_stav 0 0; zidle 0 1 2', 'koberce', 'kober_zed @NW', 'kober_zed @NW', 'kober_zem°', 'latky', '=sedacka'],
    B: ['=postel', 'kober_zed @NW', 'latky', '=skrine'],
    S: ['tkalcovsky_stav', 'koberce', 'latky'],
    dum: ['tkalcovsky_stav', 'kober_zed @NW', 'latky']
  },
  cajnik: {
    kr: JIH,
    L: ['stul_caj°', 'lehatko_jurta 0 0; kober_zed 0 0? @NW', 'dzbany', 'koberec_dlouhy°', 'samovar_stolek*', 'kober_zed @NW', 'lehatko_jurta'],
    B: ['lehatko_jurta 0 0; kober_zed 0 0?', 'lehatko_jurta', 'truhla_malovana', '=skrine'],
    K: ['dzbany', 'samovar_stolek*'],
    jen: 'L',
    dum: ['dzbany', 'samovar_stolek*', 'kober_zed @NW']
  },
  pastevec: {
    kr: 'kazach asie jakut vsibir',
    s: { tap: 'oblozeni', pod: 'prkna' },
    L: ['kuze_medvedi°| kuze_medvedi', 'lehatko_jurta 0 0; kober_zed 0 0?', 'truhla_malovana', 'parohy @NW', 'stul_caj', 'kamna_plech @NW'],
    B: ['lehatko_jurta 0 0; kober_zed 0 0?', 'lehatko_jurta', 'truhla_malovana'],
    H: ['pytle', '=chodba'],
    jen: 'L',
    dum: ['kuze_medvedi°', 'truhla_malovana', 'parohy @NW']
  },
  vinar: {
    kr: 'kavkaz jih ukraj',
    s: { tap: 'cihla', pod: 'prkna' },
    L: ['sudy_vino', 'dzbany', 'stul_prostreny 0 0*; zidle 0 1 2; zidle 1 1 2? | stul_prostreny*', 'lahve', 'obrazy @NW', '=sedacka'],
    B: ['=postel', 'sudy_vino', '=skrine'],
    K: ['dzbany', 'lahve'],
    T: ['kybliky'],
    S: ['sudy_vino', 'sudy_vino', 'dzbany'],
    dum: ['sudy_vino', 'dzbany', 'lahve']
  },
  lovec: {
    kr: ZIMA,
    s: { tap: 'oblozeni', pod: 'prkna', zav: 'deka' },
    L: ['kuze_medvedi 0 1; matrace 0 0 | kuze_medvedi°', 'parohy @NW', 'lyze_kout', 'kamna_plech* @NW', 'pytle', 'truhla_malovana', '=sedacka'],
    B: ['=postel', 'kuze_medvedi°', 'lyze_kout', 'trezor'],
    H: ['lyze_kout', 'pytle', 'botnik'],
    dum: ['kuze_medvedi°', 'lyze_kout', 'parohy @NW']
  },
  pecnik: {
    kr: 'sever stred ural povolzi vsibir zsibir ukraj',
    s: { tap: 'olej', pod: 'natrena' },
    L: ['pec_ruska 0 0* @NW | pec_ruska*', 'truhla_malovana', 'ikona_kout @NW', '=hosti', 'kober_zed @NW', 'pohovka'],
    B: ['=postel', 'truhla_malovana', 'kober_zed @NW'],
    K: ['hromada_brambor', 'police_kompoty @NW'],
    H: ['krabice', '=chodba'],
    dum: ['truhla_malovana', 'ikona_kout @NW']
  },
  major: {
    s: { tap: 'zebra', pal: ['#6a7a4a', '#58683c', '#c29a4a'], stari: 0 },
    L: ['=psaci', 'mapa_spendliky @NW', 'trezor', 'telefon', 'fotky @NW', '=sedacka', 'cinky'],
    B: ['palanda_voj', 'kufry_doma', '=skrine', 'fotky @NW'],
    H: ['=chodba', 'telefon'],
    S: ['palanda_voj', 'palanda_voj', 'bedna']
  }
};
/** Byty, které nepatří jednomu člověku. */
const SPOLECNE: Record<string, Najemnik> = {
  komunalka: {
    L: [],
    K: ['=kuchyn', 'sporak 0 0; sporak 1 0?', 'kuch_stul 0 0; zidle 0 1 2', 'kuch_stul 0 0; zidle 1 0 3', 'lednice @NW', 'susak'],
    H: ['=chodba', 'kolo_zed @NW', 'telefon', 'botnik', 'kocarek', 'krabice', 'lyze_kout', 'noviny_stoh', 'susak'],
    T: ['kybliky']
  },
  kolej: {
    s: { tap: 'olej', pod: 'lino', zav: 'nic' },
    L: ['stul 0 1; zidle 0 0; zidle 1 0?; zidle 0 2 2?', 'televize*', 'plakaty @NW', 'gramofon', 'sachy_stolek', 'zidle', 'zidle'],
    K: ['=kuchyn', 'sporak', 'kuch_stul 0 0; zidle 0 1 2', 'kuch_stul 0 0; zidle 1 0 3', 'lednice @NW'],
    H: ['botnik', 'lavice_cekarna', 'kolo_zed @NW', 'telefon', 'nastenka @N'],
    T: ['pracka', 'umyvadlo'],
    jen: 'LBDSH'
  }
};
const POKOJ_KOLEJ = [
  ['palanda', 'palanda', 'kuch_stul 0 0; zidle 0 1 2', 'plakaty @NW', 'lahve'],
  ['palanda', 'postel', 'gramofon', 'knihy_hromada', 'skrin @NW'],
  ['postel', 'postel', 'sachy_stolek', 'kolo_zed @NW', 'skrin @NW'],
  ['palanda', 'visuta_sit', 'satstvo', 'plakaty @NW', 'krabice'],
  ['postel', 'cinky', 'plakaty @NW', 'kuch_stul', 'skrin @NW'],
  ['palanda', 'psaci_stroj 0 0; zidle 0 1 2', 'knihy_hromada', 'skrin @NW']
];
/** Co patří do místnosti, když ji nájemník nemá popsanou jinak nebo mu v ní zbylo místo. */
const BEZNE: Record<string, string[]> = {
  L: ['=telka', '45% stenka @NW', '35% kober_zed @NW', '40% kvetina', '20% knihovna @NW', '30% =hosti'],
  B: ['=postel', '=skrine', '30% siciak', '35% kufr', '30% obrazy @NW'],
  D: ['postylka | postel', '50% postel', 'hracky', '60% kresby @NW', '50% skrin @NW', '40% krabice'],
  S: ['=postel', '=skrine', '40% =psaci', '30% krabice', '30% obrazy @NW'],
  K: ['=kuchyn', '80% lednice @NW | lednice', '=jidlo', '50% radiotocka @NW', '25% police_kompoty @NW', '20% kybliky'],
  H: ['=chodba', '35% krabice', '25% kolo_zed @NW', '30% telefon', '20% lyze_kout'],
  P: ['police_kompoty @NW | police_kompoty', '60% krabice', '40% hromada_brambor'],
  O: ['50% lyze_kout', 'krabice', '40% susak', '30% kvetina']
};
/** Totéž v bytě, kde na nic nebylo: spí se na matraci, stůl je bedna a topí se plechovými kamny. */
const BIDNE: Record<string, string[]> = {
  L: ['matrace', 'bedna 0 0; zidle 1 0 3? | bedna', '55% kamna_plech @NW', '40% svicky*', '45% krabice', '35% noviny_stoh', '25% lahve'],
  B: ['matrace | postel', '45% matrace', '55% krabice', '40% bedna', '30% svicky*'],
  D: ['postylka | matrace', '60% matrace', '30% hracky', '60% kresby @NW', '50% krabice'],
  S: ['matrace | postel', '50% bedna', '40% krabice', '35% noviny_stoh', '30% svicky*'],
  K: ['=kuchyn', '=jidlo', '45% kybliky', '45% hromada_brambor', '40% sudy_voda', '30% svicky*', '20% lednice @NW'],
  H: ['botnik', '40% krabice', '45% noviny_stoh', '20% kybliky'],
  P: ['60% police_kompoty @NW', '60% hromada_brambor', '40% krabice'],
  O: ['50% krabice', '40% susak', '30% kybliky']
};
/** Co přibude tam, kde si lidé žili dobře. */
const ZAMOZNE: Record<string, string[]> = {
  L: [
    '=telka',
    '75% vitrina @NW',
    '55% hodiny_zed @NW',
    '60% obrazy @NW',
    '45% piano 0 0; zidle 0 1 2 | piano @NW',
    '50% palma',
    '40% gramofon',
    '40% knihovna @NW',
    '35% stul_prostreny 0 0; zidle 0 1 2; zidle 1 1 2? | stul_prostreny',
    '45% stenka @NW'
  ],
  B: ['=postel', '=skrine', '60% obrazy @NW', '45% kober_zem', '40% palma', '30% gramofon'],
  D: ['postylka | postel', '50% postel', 'hracky', '60% knihovna @NW', '45% globus', '50% skrin @NW', '40% kober_zem'],
  S: ['=psaci', '=cteni', '60% knihovna @NW', '50% obrazy @NW', '45% globus', '40% postel', '30% hodiny_zed @NW'],
  K: ['=kuchyn', 'lednice @NW | lednice', '=jidlo', '45% samovar_stolek', '50% radiotocka @NW', '35% vitrina @NW', '35% police_kompoty @NW'],
  H: ['=chodba', '65% telefon', '45% obrazy @NW', '35% palma', '30% hodiny_zed @NW'],
  P: ['police_kompoty @NW | police_kompoty', '60% police_kompoty', '40% krabice'],
  O: ['60% citronik', '50% kvetina', '40% susak', '30% lyze_kout']
};
/** Ve skromném a slušném bytě je od obojího kousek: každá místnost jednou tak, jednou tak. */
const vybaveni = (bl: number, p: string, r: Rng) =>
  (bl === 0 || (bl === 1 && r.ch(0.4)) ? BIDNE : bl === 4 || (bl === 3 && r.ch(0.4)) ? ZAMOZNE : BEZNE)[p];
const PISMENO: Partial<Record<RT, string>> = {
  obyvak: 'L',
  garsonka: 'L',
  loznice: 'B',
  detsky: 'D',
  pokoj: 'S',
  kuchyn: 'K',
  koupelna: 'T',
  predsin: 'H',
  spiz: 'P',
  lodzie: 'O'
};
export class Zarizovac {
  constructor(
    public F: Floor,
    public R: Room,
    public r: Rng,
    /** hraje a svítí tu něco? */ public on: boolean,
    /** všechno rozbité */ public zle = false
  ) {}
  krok(s: string): boolean {
    const k = rozeber(s);
    if (k.p < 1 && !this.r.ch(k.p)) return false;
    return k.o.some(o => (typeof o === 'string' ? this.sada(o) : this.kusy(o)));
  }
  sada(n: string): boolean {
    const S = SESTAVY[n];
    let i = this.r.int(0, S.length - 1);
    // kuchyňská linka má od nejlepšího rozestavení k nejhoršímu, ostatní se losují
    if (n === 'kuchyn') i = this.r.int(0, 1);
    for (let t = 0; t < S.length; t++) if (this.krok(S[(i + t) % S.length])) return true;
    return false;
  }
  kusy(K: Kus[]): boolean {
    const { F, R, r } = this,
      Q = K.map(k => ({ ...k, on: k.on && this.on, zle: k.zle || this.zle })),
      a = Q[0];
    if (Q.length === 1 && a.u === undefined)
      return !!F.place(R, a.k, { r, mid: a.mid, on: a.on, broken: a.zle, walls: a.zdi || (NASTENNE.has(a.k) ? 'NW' : undefined) });
    return !!sestav(F, R, Q, r);
  }
}
/** Vana, záchod, umyvadlo: když se nevejdou, zkusí se jiné rozestavení. */
function koupelna(z: Zarizovac) {
  const { F, R } = z,
    P = (k: string, o: object = {}) => F.place(R, k as PropKind, { r: z.r, broken: z.zle, ...o });
  for (let t = 0; t < 12; t++) {
    const L = (t < 11 ? ['vana', 'zachod', 'umyvadlo'] : ['zachod', 'umyvadlo', 'vana']).map(k =>
      P(k, t < 4 && k !== 'zachod' ? { walls: 'NWE' } : {})
    );
    if (t === 11 || L.every(Boolean)) break;
    for (const p of L) if (p) F.zrus(p);
  }
}
/** Věc pod okno: tam napadá sníh a tam kape. */
function podOkno(z: Zarizovac, k: string) {
  const { F, R, r } = z,
    L = F.lvl,
    d = PROPS[k as PropKind],
    C: [number, number, number][] = [];
  for (const [x, y] of R.cells) {
    if (L.edge(x, y, 0, -1) === E_WIN) C.push([x, y, 0]);
    if (L.edge(x, y, -1, 0) === E_WIN) C.push([x, y, 1]);
  }
  for (const [x, y, s] of C.sort(() => r() - 0.5).slice(0, 6))
    if (F.polozka(R, k, x, s ? y - d.w + 1 : y, RY[s], {}) || F.polozka(R, k, s ? x : x - d.w + 1, y, RY[s], {})) return true;
  return false;
}
/** Kdo kde bydlí: každý dům má vlastní pořadí, takže se v něm nikdo dlouho neopakuje. */
const poradi = new Map<string, string[]>();
export function najemnik(b: Bld, seed: number, no: number, kraj: string, r: Rng, pokoju: number): string {
  if (pokoju > 5) return hash([seed, b.id, no, 'kolej'].join()) % 3 ? 'komunalka' : 'kolej';
  if (r.ch(0.07)) return 'prazdny';
  const k = [seed, b.id, kraj].join();
  let P = poradi.get(k);
  if (!P) {
    const q = rng(hash(k + 'nájemníci'));
    P = Object.entries(NAJEMNICI)
      .map(([i, n]): [string, number] => {
        const w = (n.w || 1) * (n.kr ? (kraj && n.kr.split(' ').includes(kraj) ? 3 : 0.12) : 1);
        return [i, Math.pow(Math.max(1e-6, q()), 1 / w)];
      })
      .sort((a, c) => c[1] - a[1])
      .map(x => x[0]);
    if (poradi.size > 60) poradi.clear();
    poradi.set(k, P);
  }
  return P[no % P.length];
}
/** Kdo bydlí v chalupě, jurtě nebo jiném domku: jen ti, komu tam něco sedne. */
export function najemnikDomu(kraj: string, r: Rng): string {
  const w: Record<string, number> = {};
  for (const [i, n] of Object.entries(NAJEMNICI)) if (n.dum) w[i] = (n.w || 1) * (n.kr ? (n.kr.split(' ').includes(kraj) ? 3 : 0.1) : 1);
  return r.w(w);
}
/** Styl vymalování podle nájemníka. */
/**
 * Místa pro lidi: byt, který jeho obyvatel otevřel ostatním. Hlavní pokoj je celý jejich, v ostatních se bydlí dál.
 * První krok je to, podle čeho se místo pozná hned od dveří.
 */
export const MISTA_BYT: Record<string, Pick<Najemnik, 'L' | 'K' | 'H'>> = {
  skola: {
    L: [
      'tabule 0 0; lavice_skolni 0 2 2; lavice_skolni 1 2 2?; lavice_skolni 2 2 2?; lavice_skolni 0 4 2?; lavice_skolni 2 4 2? | tabule_doma 0 0; lavice_skolni 0 2 2; lavice_skolni 1 2 2? | tabule_doma',
      'lucerna_hak* @NW | svicky*',
      'lampa*',
      'globus',
      'kresby @NW',
      'mapa_spendliky @NW',
      'kamna_plech* @NW'
    ],
    H: ['=chodba', 'botnik', 'kresby @NW']
  },
  ohrivarna: {
    L: [
      'kamna_plech 1 0*; lavice_cekarna 0 2 2 | kamna_plech 0 0*; zidle 0 2 2; zidle 1 2 2? | kamna_plech*',
      'lavice_cekarna | pohovka',
      'lucerna_hak* @NW | svicky*',
      'lampa*',
      'krabice',
      'susak',
      'matrace',
      'zidle'
    ],
    H: ['=chodba', 'botnik', 'lavice_cekarna']
  },
  kuchyne: {
    L: [
      'stul_dlouhy 0 1; zidle 0 0; zidle 1 0?; zidle 2 0?; zidle 0 2 2?; zidle 1 2 2?; zidle 2 2 2? | stul 0 1; zidle 0 0; zidle 0 2 2? | stul',
      'kotel_kuchyn @NW | kotel_kuchyn',
      'lucerna_hak* @NW | svicky*',
      'lampa*',
      'samovar_stolek',
      'krabice',
      'police_kompoty @NW'
    ],
    K: ['=kuchyn', 'kotel_kuchyn', 'kotel_kuchyn', 'police_kompoty @NW', 'krabice']
  },
  osetrovna: {
    L: [
      'luzko 0 0; luzko 2 0? | luzko',
      'skrin_leky @NW | skrin_leky',
      'lucerna_hak* @NW | svicky*',
      'lampa*',
      'lekar @NW',
      'zidle',
      'luzko',
      'umyvadlo',
      'svicky*'
    ],
    H: ['=chodba', 'lavice_cekarna', 'botnik']
  },
  poslech: {
    L: [
      'radiostena 0 0*; zidle 0 1 2; zidle 1 1 2? | prijimac 0 0*; zidle 0 1 2 | prijimac*',
      'lucerna_hak* @NW | svicky*',
      'lampa*',
      'mapa_spendliky @NW',
      'zidle',
      'zidle',
      'prijimac*',
      'pohovka'
    ]
  },
  dilna: {
    L: [
      'ponk @NW | ponk',
      'hodinar_stul 0 0; zidle 0 1 2 | hodinar_stul',
      'lavice_cekarna | zidle',
      'lucerna_hak* @NW | svicky*',
      'lampa*',
      'regal_dily @NW | regal_dily',
      'soustruh',
      'bedna',
      'zidle'
    ],
    H: ['=chodba', 'kolo_zed @NW', 'krabice']
  },
  klub: {
    L: [
      'stul 0 1; zidle 0 0; zidle 1 0?; zidle 0 2 2?; zidle 1 2 2? | sachy_stolek 0 1; zidle 0 0; zidle 0 2 2?',
      'samovar_stolek @NW | samovar_stolek',
      'lucerna_hak* @NW | svicky*',
      'lampa*',
      'gramofon*',
      'sachy_stolek 0 1; zidle 0 0; zidle 0 2 2? | sachy_stolek',
      'plakaty @NW',
      'pohovka'
    ]
  }
};
/** Patří tahle místnost všem? V ostatních bydlí dál ten, kdo místo vede. */
export const vsem = (B: Flat | undefined, R: Room): boolean => {
  const p = PISMENO[R.type];
  return !!p && B?.n === R.flat && !!MISTA_BYT[B?.misto || '']?.[p as 'L'];
};
export function zaridMisto(F: Floor, R: Room, B: Flat, r: Rng) {
  // kam chodí lidé, tam se svítí pořád
  const z = new Zarizovac(F, R, r, true);
  const K = MISTA_BYT[B.misto!][PISMENO[R.type] as 'L'] || [],
    // kdo má jediný pokoj, ten v něm i spí
    svetlo = K.findIndex(s => /^lucerna|^svicky/.test(s)),
    vic = K.filter((_, i) => i && i !== svetlo);
  if (R.type === 'garsonka') (vic.splice(2, 0, '=postel | matrace'), vic.push('skrin @NW'));
  for (const s of [K[0], K[svetlo]]) if (s) z.krok(s);
  // do malého pokoje se vejde jen to hlavní: hosté musejí mít kudy projít
  for (const s of vic) if (R.cells.filter(p => F.lvl.free(...p)).length > 8) z.krok(s);
}
export const stylNajemnika = (t: string): Partial<StylBytu> => (NAJEMNICI[t] || SPOLECNE[t])?.s || {};
/** Zařídí jeden pokoj bytu. i = kolikátý pokoj bytu to je (v komunálce má každý jiného nájemníka). */
export function zaridPokoj(F: Floor, R: Room, B: Flat, r: Rng, on: boolean, stav: Stav, i: number) {
  const z = new Zarizovac(F, R, r, on && stav === 'ok', stav === 'ohen'),
    p = PISMENO[R.type];
  if (!p) return;
  let N = NAJEMNICI[B.theme] || SPOLECNE[B.theme] || NAJEMNICI.rodina,
    druh = p;
  const pokoj = 'LBDS'.includes(p);
  if (B.theme === 'komunalka' && pokoj) {
    // za každými dveřmi jiný život na dvaceti metrech
    const K = Object.keys(NAJEMNICI).filter(k => k !== 'prazdny' && !NAJEMNICI[k].kr);
    N = NAJEMNICI[K[(hash(F.lvl.id) + i * 7) % K.length]];
    druh = 'L';
    for (const s of N.L.slice(0, 4)) z.krok(s);
    z.krok('=postel | matrace');
    z.krok('=jidlo');
    z.krok('=skrine');
    return;
  }
  if (B.theme === 'kolej' && pokoj && p !== 'L') {
    for (const s of POKOJ_KOLEJ[(hash(F.lvl.id) + i) % POKOJ_KOLEJ.length]) z.krok(s);
    return;
  }
  if (stav === 'vybrany') {
    // odvezli skoro všechno; jedna věc prozradí, komu byt patřil
    const stopa = N.L.find(s => !s.startsWith('='));
    N = NAJEMNICI.prazdny;
    if (p === 'T') return koupelna(z);
    if (p === 'L' && stopa) z.krok(stopa);
  }
  if (stav === 'propad') z.krok('propad | propad°');
  if (p === 'T') {
    // vana s hlínou ani temná komora nenechá na vanu místo
    const vlastni = N.T || [],
      misto = vlastni.some(s => /vana_|temna_/.test(s));
    if (misto) {
      for (const s of vlastni) z.krok(s);
      for (const k of ['zachod', 'umyvadlo']) z.krok(k);
    } else {
      koupelna(z);
      for (const s of vlastni) z.krok(s);
      if (R.cells.length > 7) z.krok('55% pracka');
    }
  } else {
    // do kterého pokoje dát to, co nájemníka prozradí: hlavní je obývák, další pokoje mají vlastní nebo vypůjčené kroky
    const V = N[druh as 'L'] || (p === 'S' ? N.L.slice(0, 3) : []),
      // linka už lednici má: druhá samostatná by tu stála navíc
      dalsiLednice = (s: string) => /^(\d+% )?lednice/.test(s) && F.puts.some(q => q.room === R.id && q.k === ('lednice' as string));
    if (R.type === 'garsonka') {
      for (const s of N.L.slice(0, 4)) z.krok(s);
      for (const s of B.bl ? ['=postel', '=jidlo', 'skrin @NW', '60% lednice @NW'] : ['matrace | postel', '=jidlo', 'bedna', '60% kamna_plech @NW'])
        if (!dalsiLednice(s)) z.krok(s);
    } else {
      for (const s of V) if (!dalsiLednice(s)) z.krok(s);
      if (!N.jen?.includes(p)) for (const s of vybaveni(B.bl, p, r)) if (!V.includes(s) && !dalsiLednice(s)) z.krok(s);
    }
  }
}
/** Co se v bytě stalo: spáleniště, led, sníh pod rozbitým oknem. Až po nábytku, ať zůstane na svých místech. */
export function stopyStavu(F: Floor, R: Room, r: Rng, stav: Stav) {
  const z = new Zarizovac(F, R, r, false);
  if (stav === 'ohen') {
    if (R.type !== 'koupelna') z.krok('ohorely');
    z.krok('50% sut');
  } else if (stav === 'led') {
    if (R.type === 'koupelna' || R.type === 'kuchyn') {
      z.krok('ledopad @NW | ledopad');
      z.krok('led_podlaha°| led_podlaha');
    } else podOkno(z, 'zavej');
  } else if (stav === 'propad') {
    z.krok('60% sut');
    if (r.ch(0.5)) podOkno(z, 'zavej');
  } else if (stav === 'prestavba') z.krok('60% kybliky');
}
/** Pár věcí, které prozradí, komu patří chalupa nebo jurta. */
export function doplnDum(F: Floor, R: Room, B: Flat, r: Rng, on: boolean) {
  const N = NAJEMNICI[B.theme];
  if (!N?.dum) return;
  const z = new Zarizovac(F, R, r, on);
  for (const s of N.dum) z.krok(s);
}

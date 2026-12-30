// Zastávky na trati: na kolejích mezi městy stojí polostanky, mosty, vodárny a strážní domky. Kde přesně a co to je, dá semínko světa.
// Id je „bližší město~z.druhé město.pořadí“, takže zastávka vždycky patří k nejbližšímu městu a na úsek se z ní dá přijít zpátky.
import { CITIES, City, MESTO } from './cities';
import TRATE from '../../assets/trate.json';
import { project, unproject, vJezere } from '../map/worldmap';
import { hash, rng } from '../core/rng';
import { VAGONY } from './vagony';
type N = [string, number][];
export interface DruhZ {
  id: string;
  cs: string;
  ic: string;
  /** jedna věta do mapy */ t: string;
  /** nebezpečí 0 až 5 */ neb: number;
  /** jak často na trati stojí */ v: number;
  jm: (km: number, r: () => number) => string;
  /** co se tu opravuje a čím */ co: string;
  cena: N;
  /** co to dá napořád, jednou větou */ dar: string;
}
const JMENA = [
  'Lesnaja', 'Dalnaja', 'Berjozovaja', 'Tichaja', 'Sněžnaja', 'Zimovje', 'Polustanok', 'Rečnaja', 'Stepnaja', 'Sosnovaja', 'Belaja', 'Ozjornaja',
  'Zarečnaja', 'Vostočnaja', 'Kamyšovaja', 'Pervaja', 'Jasnaja', 'Glubokaja', 'Mochovaja', 'Olšanka', 'Rjabinovaja', 'Vysokaja', 'Zorja', 'Ljubimovka',
  'Orlovka', 'Majačnaja', 'Vetrjanaja', 'Pustyňka', 'Rodnikovaja', 'Kalinovka'
]; // prettier-ignore
const naKm = (cs: string) => (km: number) => `${cs}, ${km}. km`;
export const ZASTAVKY: DruhZ[] = [
  {
    id: 'z_stanice',
    cs: 'Polostanek',
    ic: 'polostanek',
    t: 'Dřív tu vlak stavěl dvakrát za den.',
    neb: 1,
    v: 24,
    jm: (_, r) => 'Stanice ' + JMENA[Math.floor(r() * JMENA.length)],
    co: 'Čekárna',
    cena: [['prkna', 12], ['hrebiky', 8], ['sklo', 4], ['zarovka', 3]], // prettier-ignore
    dar: 'Vlaky tu začnou stavět a cestující platí.'
  },
  {
    id: 'z_voda',
    cs: 'Vodní stanice',
    ic: 'water',
    t: 'Věž s vodou a hromada uhlí pro lokomotivy.',
    neb: 2,
    v: 14,
    jm: naKm('Vodárna'),
    co: 'Vodárna',
    cena: [['trubka', 6], ['ocel', 8], ['motor', 1]], // prettier-ignore
    dar: 'Tenhle úsek projedeš s polovinou paliva.'
  },
  {
    id: 'z_most',
    cs: 'Železniční most',
    ic: 'most',
    t: 'Jedno pole mostu leží v řece. Drží to na prknech.',
    neb: 3,
    v: 18,
    jm: naKm('Most'),
    co: 'Most',
    cena: [['ocel', 30], ['cement', 20], ['kolej', 4]], // prettier-ignore
    dar: 'Přes most projede i expres. Bez něj se úsek do Velké cesty nepočítá.'
  },
  {
    id: 'z_domek',
    cs: 'Strážní domek',
    ic: 'lucerna',
    t: 'V okně se má svítit, aby vlaky věděly, kde jsou.',
    neb: 1,
    v: 16,
    jm: naKm('Strážní domek'),
    co: 'Návěstidlo',
    cena: [['prkna', 8], ['sklo', 2], ['zarovka', 2], ['kabel', 2]], // prettier-ignore
    dar: 'Trať hlídá strážný. Nikdo ji nepřehradí a nezapadá sněhem.'
  },
  {
    id: 'z_vlecka',
    cs: 'Vlečka',
    ic: 'crate',
    t: 'Rampa, sklad a vagony, které nikdo nevyložil.',
    neb: 3,
    v: 12,
    jm: naKm('Vlečka'),
    co: 'Rampa',
    cena: [['kolej', 3], ['ocel', 10], ['prkna', 10], ['lozisko', 4]], // prettier-ignore
    dar: 'Každý den odtud vlak přiveze zboží domů.'
  },
  {
    id: 'z_vrak',
    cs: 'Vykolejený vlak',
    ic: 'vrakv',
    t: 'Leží vedle kolejí od té noci. Jeden vagon by ještě jel.',
    neb: 3,
    v: 10,
    jm: naKm('Vykolejený vlak'),
    co: 'Vagon',
    cena: [['ocel', 8], ['lano', 4], ['kolej', 2], ['soucastky', 8]], // prettier-ignore
    dar: 'Vagon postavíš na koleje a je tvůj.'
  },
  {
    id: 'z_prejezd',
    cs: 'Přejezd',
    ic: 'zavora',
    t: 'Závora je dole. Kdo chce projet, platí.',
    neb: 4,
    v: 10,
    jm: naKm('Přejezd'),
    co: 'Závory',
    cena: [['trubka', 3], ['soucastky', 6], ['zarovka', 2], ['kabel', 1]], // prettier-ignore
    dar: 'Mýto teď platí auta tobě.'
  },
  {
    id: 'z_tabor',
    cs: 'Tábor u trati',
    ic: 'stan',
    t: 'Stany, ohně a lidé, kteří čekají na vlak.',
    neb: 1,
    v: 12,
    jm: naKm('Tábor'),
    co: 'Tábor',
    cena: [['latka', 8], ['prkna', 10], ['tusonka', 6], ['lekarnicka', 1]], // prettier-ignore
    dar: 'Každých pár dní odtud někdo přijede bydlet k tobě.'
  }
];
export const DZ: Record<string, DruhZ> = Object.fromEntries(ZASTAVKY.map(d => [d.id, d]));
/** Zastávka: malé místo, které ví, na kterém úseku a kde na něm leží. */
export interface Zast extends City {
  typ: string;
  u: string;
  /** úsek v pořadí měst */ a: string;
  b: string;
  /** podíl délky od a k b */ p: number;
  /** kolik kilometrů je od a */ km: number;
}
type U = [string, string, number, number[]];
const CI: Record<string, number> = Object.fromEntries(CITIES.map((c, i) => [c.id, i])),
  klic = (a: string, b: string) => (CI[a] < CI[b] ? a + '|' + b : b + '|' + a),
  UK: Record<string, U> = Object.fromEntries((TRATE as unknown as U[]).map(u => [klic(u[0], u[1]), u]));
export type P2 = [number, number];
/** Zaoblené zatáčky: přesně ta čára, která je nakreslená na mapě. Leží na ní zastávky i vlak. */
export function oblouky(L: P2[]): P2[] {
  if (L.length < 3) return L;
  const o: P2[] = [L[0]];
  let a = L[0];
  for (let i = 1; i < L.length - 1; i++) {
    const c = L[i],
      b: P2 = [(L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2],
      n = Math.max(3, Math.min(9, Math.round((Math.hypot(c[0] - a[0], c[1] - a[1]) + Math.hypot(b[0] - c[0], b[1] - c[1])) / 9)));
    for (let k = 1; k <= n; k++) {
      const t = k / n,
        u = 1 - t;
      o.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
    }
    a = b;
  }
  o.push(L[L.length - 1]);
  return o;
}
/** Trať úseku od města a k městu b, v souřadnicích mapy, se zatáčkami tak, jak je na mapě vidět. */
export function caraUseku(a: string, b: string): P2[] {
  const u = UK[klic(a, b)];
  if (!u) return [];
  const bod = (id: string) => project(MESTO[id].lat, MESTO[id].lon),
    L: P2[] = [bod(u[0])];
  for (let i = 0; i < u[3].length; i += 2) L.push([u[3][i], u[3][i + 1]]);
  L.push(bod(u[1]));
  const H = oblouky(L);
  return u[0] === a ? H : H.reverse();
}
/** Kus lomené čáry mezi dvěma podíly její délky. */
export function kusCary(L: P2[], od: number, do_: number): P2[] {
  if (od > do_) return kusCary(L, do_, od).reverse();
  const D = L.slice(1).map((p, i) => Math.hypot(p[0] - L[i][0], p[1] - L[i][1])),
    c = D.reduce((x, y) => x + y, 0) || 1,
    o: P2[] = [];
  const bod = (t: number): P2 => {
    let zb = t * c;
    for (let i = 0; i < D.length; i++) {
      if (zb <= D[i] || i === D.length - 1) {
        const k = D[i] ? Math.min(1, zb / D[i]) : 0;
        return [L[i][0] + (L[i + 1][0] - L[i][0]) * k, L[i][1] + (L[i + 1][1] - L[i][1]) * k];
      }
      zb -= D[i];
    }
    return L[L.length - 1];
  };
  o.push(bod(od));
  let s = 0;
  for (let i = 0; i < D.length; i++) {
    s += D[i];
    if (s / c > od + 1e-6 && s / c < do_ - 1e-6) o.push(L[i + 1]);
  }
  o.push(bod(do_));
  return o;
}
let SEM = -1;
const HOT: Record<string, Zast[]> = {};
/** Nový svět, nové zastávky. */
export function semenoZ(s: number) {
  if (s === SEM) return;
  SEM = s;
  for (const k of Object.keys(HOT)) {
    for (const z of HOT[k]) delete MESTO[z.id];
    delete HOT[k];
  }
}
export const jeZast = (id: string) => id.includes('~z.');
/** Zastávky na úseku mezi dvěma městy, od prvního k druhému podle pořadí měst. */
export function naUseku(x: string, y: string): Zast[] {
  const k = klic(x, y),
    u = UK[k];
  if (!u) return [];
  if (HOT[k]) return HOT[k];
  const [a, b] = k.split('|'),
    km = u[2],
    r = rng(hash('zast' + SEM + k)),
    n = km < 70 ? 0 : km < 210 ? 1 : km < 420 ? 2 : 3,
    L = caraUseku(a, b),
    byl = new Set<string>(),
    o: Zast[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = Math.min(0.86, Math.max(0.14, (i + 0.5 + r.f(-0.24, 0.24)) / n)),
      // kde trať vede přes jezero, zastávka nestojí: posune se podél ní na nejbližší břeh
      p = [0, ...Array.from({ length: 24 }, (_, k) => (k % 2 ? -1 : 1) * Math.ceil((k + 1) / 2) * 0.012)]
        .map(d => p0 + d)
        .find(q => q > 0.08 && q < 0.92 && Math.abs(q - (i + 0.5) / n) < 0.62 / n && !vJezere(kusCary(L, q, q)[0], 2)),
      W = Object.fromEntries(ZASTAVKY.filter(d => !byl.has(d.id)).map(d => [d.id, d.v])),
      d = DZ[r.w(W)];
    if (p === undefined) continue;
    const [near, dal] = p < 0.5 ? [a, b] : [b, a],
      c = MESTO[near],
      [lat, lon] = unproject(...kusCary(L, p, p)[0]),
      kmA = Math.round(km * p);
    byl.add(d.id);
    const z: Zast = {
      id: `${near}~z.${dal}.${i}`,
      cs: d.jm(kmA, r),
      ru: d.cs,
      lat,
      lon,
      lidi: 6 + (hash('lidi' + SEM + k + i) % 60),
      n: 3,
      pop: 1,
      tags: ['male', d.id, ...c.tags.filter(t => t === 'zima' || t === 'poust' || t === 'hory')],
      kraj: c.kraj,
      typ: d.id,
      u: near,
      a,
      b,
      p,
      km: kmA
    } as Zast;
    MESTO[z.id] = z;
    o.push(z);
  }
  return (HOT[k] = o);
}
/** Druh vagonu, který leží u vykolejeného vlaku a dá se zachránit. */
export const vrakZ = (id: string): string => {
  const L = VAGONY.filter(v => v.id !== 'sluzba' && v.id !== 'salonni');
  return L[hash('vag' + id) % L.length].id;
};
/** Id → zastávka; volá se všude, kde může přijít id z uložené hry. */
export function zastM(id: string): Zast | undefined {
  if (!jeZast(id)) return;
  if (!MESTO[id]) {
    const [near, zb] = id.split('~z.');
    naUseku(near, zb.split('.')[0]);
  }
  return MESTO[id] as Zast | undefined;
}
/** Klíč úseku, na kterém zastávka leží. */
export const usekZ = (z: Zast) => z.a + '|' + z.b;
/** Co k opravě mostu chybí navíc: každý most chce něco, co se dělá jinde. */
const NAVIC: N = [['panel', 6], ['plat', 3], ['motor', 2], ['lozisko', 14]]; // prettier-ignore
export const cenaZast = (z: Zast): N => {
  const d = DZ[z.typ];
  return z.typ === 'z_most' ? [...d.cena, NAVIC[hash('most' + z.id) % NAVIC.length]] : d.cena;
};

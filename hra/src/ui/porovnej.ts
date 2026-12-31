// Porovnání výbavy: v čem je kus lepší a v čem horší než jiný. Jedno číslo nestačí, protože batoh s větší kořistí může míň unést.
import { it, St } from '../core/state';
import { MOD, Mod } from '../data/rules';
import { hodnota } from '../game/bonusy';
import { score, sg, zaTah } from './kit';

/** Od jakého rozdílu už na tom záleží. Záporný práh = lepší je míň. */
const PRAH: Record<string, number> = { arm: 2, heat: 3, chlad: 3, cap: 3, ochr: 10, rng: 2, hit: 8, crit: 8, noise: -4, mag: 5, sesly: -20, tah: 1 };
const CISLO: Record<string, [string, string]> = {
  arm: ['ochrana', ''],
  heat: ['teplo', ''],
  chlad: ['v horku', ''],
  cap: ['nosnost', 'kg'],
  ochr: ['proti záření', '%'],
  rng: ['dostřel', 'm'],
  hit: ['přesnost', '%'],
  crit: ['kritický', '%'],
  noise: ['hluk', ''],
  mag: ['zásobník', ''],
  sesly: ['opotřebení', '%'],
  sila: ['rána na akci', '%'],
  tah: ['rány za tah', '']
};
/** Bonusy, u kterých je lepší míň. */
const MIN = new Set<Mod>(['eat', 'nafta']);
const PRAHM: Partial<Record<Mod, number>> = { kg: 3, hp: 5, ap: 1, arm: 2, heat: 3, light: 2, def: 1 };
const JAKO: Partial<Record<Mod, string>> = { kg: 'cap', arm: 'arm', heat: 'heat', hit: 'hit', crit: 'crit' };

export interface Rozdil {
  cs: string;
  /** „+18 %“ */ o: string;
  /** o kolik prahů je kus lepší (záporné = horší) */ v: number;
}
/** Jak silná je jedna rána: těžká zbraň s méně ranami má smysl proti pancíři. */
const rana = (s: St) => (it(s).dmg ? (it(s).dmg![0] + it(s).dmg![1]) / 2 : 0);
const strelna = (s: St) => (it(s).rng || 1) > 3;
const cisla = (s: St) => {
  const d = it(s) as any,
    o: Record<string, number> = {};
  for (const k in PRAH) if (d[k]) o[k] = d[k];
  if (s.o && s.o > 5) o.sesly = Math.round(s.o);
  if (d.dmg) {
    o.sila = (d.dmg[0] + d.dmg[1]) / 2 / (d.ap || 1);
    o.tah = zaTah(s);
  }
  for (const [m, v] of [...((d.mm || []) as [Mod, number][]), ...((s.m || []) as [Mod, number][])]) {
    const k = JAKO[m] || 'm:' + m;
    o[k] = (o[k] || 0) + v;
  }
  return o;
};
/** V čem se kus liší od druhého; nejdůležitější první. */
export function rozdily(s: St, od: St): Rozdil[] {
  const A = cisla(s),
    B = cisla(od),
    L: Rozdil[] = [];
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[k] || 0,
      b = B[k] || 0;
    if (Math.abs(a - b) < 0.05) continue;
    if (k === 'tah') {
      L.push({ cs: CISLO.tah[0], o: `${b} → ${a}`, v: a - b });
      continue;
    }
    if (k === 'sila') {
      const p = Math.round((a / Math.max(0.01, b) - 1) * 100);
      if (p) L.push({ cs: CISLO.sila[0], o: sg(p) + ' %', v: p / 20 });
      continue;
    }
    const m = k.startsWith('m:') ? (k.slice(2) as Mod) : undefined,
      p = m ? (PRAHM[m] || 6) * (MIN.has(m) ? -1 : 1) : PRAH[k],
      [cs, j] = m ? MOD[m] : CISLO[k];
    L.push({ cs, o: m ? hodnota(m, a - b) : sg(a - b) + (j ? ' ' + j : ''), v: (a - b) / p });
  }
  return L.sort((x, y) => Math.abs(y.v) - Math.abs(x.v));
}
/** Kusy, které umí něco, co v číslech není: v holínkách se nebrodí bláto, valenky na ledu drží, páčidlem se páčí a kuklu nikdo nepozná. */
const UMI = new Set([
  ...['holinky', 'valenky', 'raketnice', 'kytara', 'kukla', 'svarbryle', 'plast', 'petrolejka'],
  ...['pacidlo', 'sekera', 'krumpac', 'lopatka', 'kladivo', 'hasak']
]);
/** Má kus něco, co ten druhý nedá? Pak ho nejde vzít jen jako horší verzi téhož. */
export const vynika = (s: St, od: St, /** má stejný ještě jednou */ dalsi = false): boolean =>
  rozdily(s, od).some(r => r.v >= 1) ||
  rana(s) > rana(od) * 1.15 ||
  (!!it(s).ammo && it(s).ammo !== it(od).ammo) ||
  (s.up || []).some(u => !od.up?.includes(u)) ||
  Object.keys(it(s).ef || {}).some(k => !(it(od).ef as any)?.[k]) ||
  (!dalsi && UMI.has(s.i) && s.i !== od.i);
/** Vyměnit bez rozmýšlení: nový je lepší a o nic důležitého se nepřijde. */
export const jasneLepsi = (novy: St, ma: St | undefined) =>
  // pojmenovaná věc mění pravidlo, a to v číslech není: tu si hráč vymění sám
  !ma || ((!ma.jm || ma.jm === novy.jm) && score(novy) > score(ma) + 0.4 && !vynika(ma, novy));
/**
 * Prodat nebo rozebrat bez rozmýšlení: to, co má na sobě, je aspoň tak dobré a kus sám ničím nevyniká. Zbraň se měří se stejným druhem.
 * Nástroj, který umí něco navíc, jde pryč, jen když z `vse` zbude jiný stejný.
 */
export const jasneHorsi = (s: St, nosi: (St | undefined)[], vse: St[] = []) => {
  const n = vse.indexOf(s),
    dalsi = UMI.has(s.i) && vse.some((x, i) => x !== s && x.i === s.i && (score(x) > score(s) || (score(x) === score(s) && i < n)));
  return nosi.some(x => !!x && x !== s && strelna(x) === strelna(s) && score(x) >= score(s) && !vynika(s, x, dalsi));
};
/** Pár slov do bubliny: „+18 % kořist · −6 kg nosnost“. */
export const vymena = (s: St, od: St, n = 4) =>
  rozdily(s, od)
    .filter(r => Math.abs(r.v) >= 0.34)
    .slice(0, n)
    .map(r => `${r.o} ${r.cs}`)
    .join(' · ');

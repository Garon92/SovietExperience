// Zpěvné barvy: tvar vlny, dech, vibrato a tělo nástroje. Zpívá je `sing` ve stroji.
import type { Voice } from './engine';
export type Barva = Voice & {
  /** rezonance těla: [výška, jakost, dB] */ telo?: [number, number, number][];
  /** střed polohy (MIDI) */ doma: number;
  /** hlasitost proti syntezátoru */ v?: number;
};
const H = (n: number, f: (h: number) => number) => Array.from({ length: n }, (_, i) => f(i + 1));
/** Vlny (síla harmonických). */
export const VLNY: Record<string, number[]> = {
  smyk: H(26, h => ((h % 2 ? 1 : 0.86) * (1 + 0.3 * Math.cos(h * 1.9))) / h ** 1.02),
  platek: [1, 0.3, 0.82, 0.3, 0.5, 0.2, 0.3, 0.12, 0.15, 0.06, 0.05],
  harmo: [0.7, 1, 0.8, 0.85, 0.55, 0.42, 0.3, 0.25, 0.16, 0.1, 0.08, 0.05],
  lampa: [1, 0.16, 0.07, 0.025],
  dusitko: [0.34, 0.6, 0.95, 1, 0.82, 0.66, 0.5, 0.38, 0.27, 0.2, 0.14, 0.1, 0.07, 0.05],
  fletna: [1, 0.4, 0.15, 0.06, 0.03, 0.012],
  rakos: [0.95, 0.5, 0.36, 0.13, 0.12, 0.05, 0.03],
  plech: H(24, h => 1 / h ** 0.88),
  hvizd: [1, 0.04, 0.1],
  /** hlasivky */ hrdlo: H(40, h => 1 / h ** 1.15)
};
export const BARVY: Record<string, Barva> = {
  synt: { cut: 1500, vib: 13, det: 3.5, glide: 0.085, a: 0.065, rel: 0.15, doma: 74, v: 1 },
  jasny: { w: 'bright/2', w2: 'lead/2', cut: 1900, vib: 15, det: 6, glide: 0.07, a: 0.045, rel: 0.13, doma: 74, v: 0.95 },
  housle: { w: 'smyk', cut: 3300, vib: 20, vf: 6.05, det: 4.5, glide: 0.06, a: 0.1, rel: 0.13, sc: 40, ote: 1.3, doma: 75, v: 1.15, telo: [[290, 1.4, 4], [470, 2, 3], [1300, 0.9, -4], [2800, 1.1, 5]] }, // prettier-ignore
  celo: { w: 'smyk', cut: 1700, vib: 16, vf: 5.3, det: 3.5, glide: 0.08, a: 0.11, rel: 0.18, sc: 35, ote: 1.4, doma: 61, v: 1.2, telo: [[125, 1.4, 3], [240, 1.6, 3], [650, 1.1, -3], [1500, 1.1, 4]] }, // prettier-ignore
  duduk: { w: 'platek', cut: 1500, vib: 22, vf: 4.7, det: 2, glide: 0.1, a: 0.12, rel: 0.17, air: 0.06, sc: 130, ote: 1.25, one: true, doma: 67, v: 1.5, telo: [[520, 1.2, 5], [1050, 1.6, 4], [2300, 1.2, -4]] }, // prettier-ignore
  harmo: { w: 'harmo', cut: 2900, vib: 12, vf: 5.9, det: 7, glide: 0.05, a: 0.045, rel: 0.09, sc: 85, ote: 1.25, doma: 73, v: 1, telo: [[950, 1.2, 3], [2300, 1.4, 4]] }, // prettier-ignore
  teremin: { w: 'lampa', cut: 2600, vib: 38, vf: 5.8, det: 0, glide: 0.17, a: 0.14, rel: 0.24, sc: 160, one: true, doma: 74, v: 1.75 },
  trubka: { w: 'dusitko', cut: 3000, vib: 13, vf: 5.2, det: 0, glide: 0.045, a: 0.05, rel: 0.12, air: 0.025, sc: 60, ote: 1.35, one: true, doma: 70, v: 1.25, telo: [[1700, 1.3, 6], [420, 1, -4]] }, // prettier-ignore
  flet: { w: 'fletna', cut: 3600, vib: 15, vf: 5, det: 0, glide: 0.04, a: 0.08, rel: 0.12, air: 0.09, sc: 30, one: true, doma: 79, v: 1.6 },
  ney: { w: 'rakos', cut: 2400, vib: 24, vf: 5.4, det: 0, glide: 0.075, a: 0.09, rel: 0.13, air: 0.17, sc: 140, one: true, doma: 73, v: 1.6 },
  zest: { w: 'plech', cut: 1050, vib: 7, vf: 4.8, det: 6, glide: 0.05, a: 0.07, rel: 0.14, sc: 45, ote: 1.9, doma: 63, v: 1.15, telo: [[480, 1, 3], [1300, 1.2, 3]] }, // prettier-ignore
  hvizd: { w: 'hvizd', cut: 5200, vib: 17, vf: 6.4, det: 0, glide: 0.06, a: 0.12, rel: 0.2, air: 0.045, sc: 25, one: true, doma: 82, v: 1.45 },
  jazycek: { cut: 0, doma: 71 }
};

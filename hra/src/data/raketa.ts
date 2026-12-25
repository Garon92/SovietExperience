// Kosmodrom: co chce start a co které družice dole změní. Čísla čtou src/game/vliv.ts a core/state.ts.
export type DruzId = 'spoj' | 'pruz' | 'poc' | 'nav' | 'ved';
export interface Druz {
  id: DruzId;
  cs: string;
  ic: string;
  t: string;
  /** co přidá každá další: popis, kolik, jednotka */ k: [string, number, string];
}
export const DRUZICE: Druz[] = [
  { id: 'spoj', cs: 'Spojová', ic: 'vysilac', t: 'Víš, kdo kde kolik dá.', k: ['výkup', 3, '%'] },
  { id: 'pruz', cs: 'Průzkumná', ic: 'eye', t: 'Nájezd vidíš už na silnici.', k: ['nájezdníků', -5, '%'] },
  { id: 'poc', cs: 'Meteorologická', ic: 'snow', t: 'Mráz tě nezaskočí.', k: ['teplo', 1, '°'] },
  { id: 'nav', cs: 'Navigační', ic: 'kompas', t: 'Šoféři nebloudí.', k: ['palivo', -5, '%'] },
  { id: 'ved', cs: 'Vědecká', ic: 'retort', t: 'Ústavy mají co počítat.', k: ['výzkum', -4, '%'] }
];
/** Kolik družic jednoho druhu má smysl. */
export const MAX_DRUZ = 5;
/** Co musí být na rampě. */
export const START: [string, number][] = [
  ['dil_rak', 10],
  ['druzice', 1],
  ['ropa', 40]
];
/** Jak rampa vypadá, když je na ní `n` dílů: prázdná, rozestavěná raketa, nebo celá. */
export const rampaTxt = (n: number) => (n >= START[0][1] ? undefined : n > 0 ? 'd' + n : 'bez');
/** Kolik hvězdných map jeden start pošle dolů. */
export const MAPY = 100;

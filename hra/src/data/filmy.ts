// Fotorežim: filmy do foťáku, rámečky, světlo a co dělá ten, koho fotíš.
/** Vrstvy přes obrázek: jak se míchají, co kreslí a jak silně. */
export type Vrstva = [
  mix: 'multiply' | 'screen' | 'overlay' | 'soft-light',
  co: 'okraj' | 'barva' | 'unik' | 'zrno' | 'skraby' | 'jiskry' | 'zapad',
  c: string,
  sila: number
];
export interface FilmD {
  id: string;
  cs: string;
  /** filtr na celý obrázek */ f: string;
  v: Vrstva[];
}
export const FILMY: FilmD[] = [
  { id: 'jak', cs: 'Bez filmu', f: '', v: [] },
  { id: 'barevny', cs: 'Barevný', f: 'sepia(.24) saturate(1.28) contrast(.96) brightness(1.13)', v: [['soft-light', 'barva', '#ffb27a', 0.34], ['screen', 'unik', '#ff7a3a', 0.4], ['overlay', 'zrno', '', 0.13], ['multiply', 'okraj', '#3a1a10', 0.5]] },
  { id: 'cerny', cs: 'Černobílý', f: 'grayscale(1) contrast(1.2) brightness(1.17)', v: [['overlay', 'zrno', '', 0.24], ['multiply', 'okraj', '#101010', 0.6]] },
  { id: 'sepie', cs: 'Po babičce', f: 'grayscale(1) sepia(.72) contrast(1.02) brightness(1.2)', v: [['overlay', 'zrno', '', 0.2], ['screen', 'skraby', '#ffe9c0', 0.5], ['multiply', 'okraj', '#3b2208', 0.85]] },
  { id: 'mraz', cs: 'Mráz', f: 'saturate(.62) contrast(1.12) brightness(1.14)', v: [['soft-light', 'barva', '#5fa8ff', 0.5], ['screen', 'okraj', '#9fc6e8', 0.22], ['overlay', 'zrno', '', 0.1]] },
  { id: 'vlna', cs: 'Sovietwave', f: 'saturate(1.35) contrast(1.1) brightness(1.12)', v: [['screen', 'zapad', '', 0.42], ['soft-light', 'barva', '#b04cff', 0.42], ['multiply', 'okraj', '#1a0632', 0.6]] },
  { id: 'prosly', cs: 'Prošlý', f: 'sepia(.18) hue-rotate(28deg) saturate(.92) contrast(.86) brightness(1.24)', v: [['soft-light', 'barva', '#9fd06a', 0.4], ['screen', 'unik', '#ffcf4a', 0.62], ['overlay', 'zrno', '', 0.3], ['screen', 'skraby', '#fff', 0.35]] },
  { id: 'ozareny', cs: 'Ozářený', f: 'grayscale(.75) contrast(1.24) brightness(1.12)', v: [['soft-light', 'barva', '#7dffb0', 0.4], ['screen', 'jiskry', '#dcffe9', 0.95], ['screen', 'unik', '#6fe0a0', 0.35], ['multiply', 'okraj', '#03120a', 0.75]] }
]; // prettier-ignore
export const RAMY: [id: string, cs: string][] = [
  ['nic', 'Bez rámečku'],
  ['album', 'Do alba'],
  ['momentka', 'Momentka'],
  ['pas', 'Kinofilm'],
  ['pohled', 'Pohlednice'],
  ['kino', 'Kino']
];
/** Světlo a co padá z nebe; `n` je nálada enginu, `h` hvězdy, `d` denní světlo na nebi, `l` jak svítí lampy. */
export const SVETLA: { id: string; cs: string; n?: string; h?: number; d?: number; l?: number; snih?: number; vitr?: number; zare?: number }[] = [
  { id: 'ted', cs: 'Jak je' },
  { id: 'rano', cs: 'Ráno', n: 'svitani', h: 0.1, d: 0.6, l: 0.4 },
  { id: 'den', cs: 'Den', n: 'den', h: 0, d: 1, l: 0.2, snih: 0 },
  { id: 'vecer', cs: 'Podvečer', n: 'podvecer', h: 0, d: 0.7, l: 0.6 },
  { id: 'soumrak', cs: 'Soumrak', n: 'soumrak', h: 0.3, d: 0.3, l: 0.9 },
  { id: 'noc', cs: 'Jasná noc', n: 'noc', h: 1, d: 0, l: 1, snih: 0 },
  { id: 'zare', cs: 'Polární záře', n: 'noc', h: 1, d: 0, l: 1, snih: 0, zare: 1 },
  { id: 'snih', cs: 'Sněží', n: 'soumrak', h: 0, d: 0.35, l: 0.9, snih: 0.9, vitr: 0.12 },
  { id: 'vanice', cs: 'Vánice', n: 'noc', h: 0, d: 0.05, l: 1, snih: 1, vitr: 0.95 }
];
export const POZY: { id: string; cs: string; a?: string; ic: string; pod?: 'spalek' | 'bedna'; hudba?: 'harmonika' | 'kytara' }[] = [
  { id: 'jak', cs: 'Jak je', ic: 'people' },
  { id: 'stoji', cs: 'Stojí', a: 'idle', ic: 'boots' },
  { id: 'mluvi', cs: 'Mluví', a: 'talk', ic: 'talk' },
  { id: 'kouri', cs: 'Kouří', a: 'kouri', ic: 'cig' },
  { id: 'hreje', cs: 'Hřeje si ruce', a: 'hreje', ic: 'fire' },
  { id: 'sedi', cs: 'Sedí', a: 'sit', ic: 'lavicka', pod: 'bedna' },
  { id: 'cte', cs: 'Čte', a: 'cte', ic: 'book', pod: 'bedna' },
  { id: 'hraje', cs: 'Hraje', a: 'hraje', ic: 'music', pod: 'spalek', hudba: 'harmonika' },
  { id: 'miri', cs: 'Míří', a: 'aim', ic: 'target' },
  { id: 'pryc', cs: 'Schovat', ic: 'x' }
];

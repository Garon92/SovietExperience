// Stavební kostky rozhraní: písma, ikony, obrázky věcí, portréty.
import { AUT } from '../data/auta';
import { IC } from './icons.gen';
import { ORDER, QN } from '../data/items';
import { MOD } from '../data/rules';
import { S, St, it } from '../core/state';
import { POV } from '../data/postava';
import { LIDI, LW } from '../render/portret/lide';
import r1 from '@fontsource/russo-one/files/russo-one-latin-400-normal.woff2';
import r2 from '@fontsource/russo-one/files/russo-one-latin-ext-400-normal.woff2';
import r3 from '@fontsource/russo-one/files/russo-one-cyrillic-400-normal.woff2';
import m1 from '@fontsource/pt-mono/files/pt-mono-latin-400-normal.woff2';
import m2 from '@fontsource/pt-mono/files/pt-mono-latin-ext-400-normal.woff2';
import n1 from '@fontsource/pt-sans-narrow/files/pt-sans-narrow-latin-400-normal.woff2';
import n2 from '@fontsource/pt-sans-narrow/files/pt-sans-narrow-latin-ext-400-normal.woff2';
import b1 from '@fontsource/pt-sans-narrow/files/pt-sans-narrow-latin-700-normal.woff2';
import b2 from '@fontsource/pt-sans-narrow/files/pt-sans-narrow-latin-ext-700-normal.woff2';
const LA = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  LX = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+2C60-2C7F',
  CY = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116';
const ff = (n: string, u: string, r: string, w = 400) =>
  `@font-face{font-family:'${n}';font-weight:${w};font-display:block;src:url(${u}) format('woff2');unicode-range:${r}}`;
export const FONTS =
  ff('Russo One', r1, LA) +
  ff('Russo One', r2, LX) +
  ff('Russo One', r3, CY) +
  ff('PT Mono', m1, LA) +
  ff('PT Mono', m2, LX) +
  ff('PT Sans Narrow', n1, LA) +
  ff('PT Sans Narrow', n2, LX) +
  ff('PT Sans Narrow', b1, LA, 700) +
  ff('PT Sans Narrow', b2, LX, 700);
const A = (globalThis as any).__ASSETS__ || {};
export const asset = (n: string): string => A[n] || '/assets/' + n;
export const el = (html: string): HTMLElement => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild as HTMLElement;
};
export const ic = (k: string) => `<svg class="i" viewBox="0 0 512 512">${IC[k] || IC.search}</svg>`;
const IW = 9,
  IH = Math.ceil(ORDER.length / IW);
export const im = (id: string) => {
  const k = ORDER.indexOf(id),
    x = k % IW,
    y = Math.floor(k / IW);
  return `<div class="im" data-i="${id}" style="background-size:${IW * 100}% ${IH * 100}%;background-position:${(x / (IW - 1)) * 100}% ${(y / (IH - 1)) * 100}%"></div>`;
};
/** Obrázek vozidla; dokud není atlas, aspoň ikona. */
const AUTAPOR = ['kolo', 'sane', 'ural', 'ziguli', 'uaz', 'zil', 'kamaz', 'vlak', 'lod', 'an2'];
export const autoIm = (t: string, vrak = false) =>
  A['auta.webp']
    ? `<div class="aim" style="background-position:${(AUTAPOR.indexOf(t) / 9) * 100}% ${vrak ? 100 : 0}%"></div>`
    : ic(AUT[t]?.ic || 'truck');
export const PORD = [
  'hornik',
  'doktorka',
  'zlodejka',
  'veteran',
  'babka',
  'deda',
  'obchodnik',
  'kluk',
  'vojak',
  'zek',
  'vedkyne',
  'pop',
  'maskovany',
  'opilec',
  'najemnik',
  'najemnice',
  'domovnik',
  'pes',
  'vlk',
  'krysa',
  'maroder',
  'lupic'
];
const PW = 5,
  PH = Math.ceil(PORD.length / PW);
/** Portrét celý (4:5), nebo kulatý výřez hlavy. id: jméno z obsazení, l12 = tvář z atlasu lidí, ja = hráčova fotka. */
export const porCss = (id: string, round = false): string => {
  if (id === 'ja') {
    if (S?.foto)
      return round
        ? `background-image:url(${S.foto});background-size:155% auto;background-position:50% 22%;background-repeat:no-repeat`
        : `background-image:url(${S.foto});background-size:cover;background-position:center`;
    id = POV[S?.cls]?.por[S?.zena ? 1 : 0] || 'hornik';
  }
  const l = /^l(\d+)$/.exec(id),
    [img, pw, ph] = l ? ['--lide', LW, Math.ceil(LIDI / LW)] : ['--por', PW, PH],
    k = l ? +l[1] % LIDI : Math.max(0, PORD.indexOf(id === 'medved' ? 'vlk' : id)),
    x = k % (pw as number),
    y = Math.floor(k / (pw as number));
  return vyrez(img as string, pw as number, ph as number, x, y, round);
};
const vyrez = (img: string, pw: number, ph: number, x: number, y: number, round: boolean) => {
  if (!round)
    return `background-image:var(${img});background-size:${pw * 100}% ${ph * 100}%;background-position:${(x / (pw - 1)) * 100}% ${(y / (ph - 1)) * 100}%`;
  const Z = 1.55,
    I = pw * Z,
    J = ph * Z * 1.25,
    px = (0.5 - ((x + 0.5) / pw) * I) / (1 - I),
    py = (0.5 - ((y + 0.4) / ph) * J) / (1 - J);
  return `background-image:var(${img});background-size:${I * 100}% ${J * 100}%;background-position:${px * 100}% ${py * 100}%;background-repeat:no-repeat`;
};
export const por = (id: string, round = false, cls = '') => `<div class="por ${cls}" style="${porCss(id, round)}"></div>`;
export const itm = (s: St, k: string | number, cls = '') =>
  `<div class="it q${it(s).slot ? s.q || 0 : Math.min(it(s).q, 3)} ${cls}" data-k="${k}" data-i="${s.i}" data-n="${s.n}" data-q="${s.q || 0}"${s.m?.length ? ` data-m='${JSON.stringify(s.m)}'` : ''}${s.mt || s.up || s.jm || s.o || s.u ? ` data-x='${JSON.stringify({ mt: s.mt, up: s.up, jm: s.jm, o: s.o && Math.round(s.o), u: s.u })}'` : ''}>${im(s.i)}${s.jm ? '<span class="jm">★</span>' : ''}${s.n > 1 ? `<span class="n">${s.n}</span>` : ''}${it(s).slot && better(s) ? '<span class="up">▲</span>' : ''}</div>`;
let cmp: (s: St) => boolean = () => false;
export const setBetter = (f: (s: St) => boolean) => {
  cmp = f;
};
const better = (s: St) => cmp(s);
const sg = (v: number) => (v > 0 ? '+' : '−') + Math.abs(Math.round(v * 10) / 10);
/** Krátký popis věci: jen čísla. */
export const facts = (s: St): string[] => {
  const d = it(s),
    o: string[] = [];
  if (d.dmg) o.push(`rána ${d.dmg[0]}–${d.dmg[1]}`, `${d.ap} akce`);
  if (d.rng && d.rng > 1) o.push(`dostřel ${d.rng} m`);
  if (d.arm) o.push('ochrana ' + d.arm);
  if (d.heat) o.push('teplo ' + sg(d.heat));
  if (d.chlad) o.push('v horku ' + sg(d.chlad));
  if (d.cap) o.push(`nosnost ${sg(d.cap)} kg`);
  if (d.food) o.push('jídlo ' + sg(d.food));
  if (d.water) o.push('voda ' + sg(d.water));
  if (d.warm) o.push('teplo ' + sg(d.warm));
  if (d.nrg) o.push('odpočinek ' + sg(d.nrg));
  if (d.hp) o.push('zdraví ' + sg(d.hp));
  if (d.rad) o.push('záření ' + sg(d.rad));
  for (const [m, v] of s.m || []) o.push(`${MOD[m][0]} ${sg(v)}${MOD[m][1] === '%' ? ' %' : MOD[m][1] ? ' ' + MOD[m][1] : ''}`);
  if (d.hint) o.push(d.hint);
  o.push(`${String(Math.round(d.kg * s.n * 100) / 100).replace('.', ',')} kg`);
  return o;
};
export const qn = (s: St) => (it(s).slot && s.q ? QN[s.q] : '');
/** Zvětšení rozhraní podle obrazovky. Uvnitř #ui se počítá v jednotkách rozhraní, myš a svět jsou v bodech obrazovky. */
export const U = { k: 1 };
export const vh = () => innerHeight / U.k,
  vw = () => innerWidth / U.k,
  /** Obdélník prvku v jednotkách rozhraní. */
  obr = (e: Element) => {
    const r = e.getBoundingClientRect(),
      k = U.k;
    return new DOMRect(r.x / k, r.y / k, r.width / k, r.height / k);
  },
  /** vh a vw uvnitř zvětšeného rozhraní nesedí, proto se v celém CSS mění za proměnné. */
  jed = (css: string) => css.replace(/url\([^)]*\)|(\d*\.?\d+)(vh|vw)\b/g, (m, n, j) => (j ? `calc(var(--${j})*${n})` : m)),
  small = () => innerWidth <= 760 || innerHeight <= 520;
export const pct = (p: number) => `<span class="p ${p < 40 ? 'lo' : p > 74 ? 'hi' : ''}">${p} %</span>`;
export const dni = (n: number) => n + (n === 1 ? ' den' : n > 1 && n < 5 ? ' dny' : ' dní');

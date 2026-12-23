// Zásoba materiálů. Měřítka hrbolů jsou v „ikonovém“ prostoru (předmět má velikost 2).
import { M, mod, type Mt } from './mat';
export { M, mod };
export const tin = M({ c: '#b4b2a8', m: 1, r: 0.3, va: 0.3, sc: 0.55, wc: '#d8d6cc', d: 0.35, ru: 0.22, b: 1, bs: 5, ba: 0.1 });
export const steel = M({ c: '#9c9d9c', m: 1, r: 0.34, va: 0.3, sc: 0.6, wc: '#cfcfca', d: 0.35, ru: 0.1, b: 1, bs: 40, ba: 0.04 });
export const iron = M({ c: '#4a4a4a', m: 1, r: 0.42, va: 0.35, sc: 0.4, w: 0.55, wc: '#a5a39c', wr: 0.3, d: 0.4, ru: 0.16, b: 1, bs: 30, ba: 0.08 });
export const brass = M({
  c: '#c0903a',
  m: 1,
  r: 0.26,
  va: 0.35,
  sc: 0.3,
  w: 0.3,
  wc: '#e8c878',
  wr: 0.2,
  d: 0.5,
  dc: '#2b1a08',
  b: 1,
  bs: 14,
  ba: 0.05
});
export const copper = M({ c: '#b86a3e', m: 1, r: 0.32, va: 0.3, d: 0.4, dc: '#24130a' });
export const alu = M({ c: '#b9bbbb', m: 1, r: 0.42, va: 0.2, sc: 0.5, wc: '#dcdcd8', d: 0.4 });
export const chrome = M({ c: '#cfd1d2', m: 1, r: 0.12, va: 0.15, sc: 0.25, wc: '#ffffff', d: 0.3 });
/** Natřený kov: oděrky na hranách až na plech, místy rez. */
export const paint = (c: string, o: Mt = {}) =>
  M({
    c,
    r: 0.42,
    coat: 0.35,
    coatR: 0.22,
    va: 0.35,
    w: 0.5,
    wc: '#8d8a82',
    wr: 0.38,
    wm: 1,
    d: 0.5,
    ru: 0.18,
    sc: 0.45,
    b: 1,
    bs: 9,
    ba: 0.1,
    b2: 1,
    bs2: 70,
    ba2: 0.05,
    ...o
  });
export const wood = (c = '#8a5a30', c2 = '#4e2c14', o: Mt = {}) =>
  M({
    c,
    c2,
    pat: 2,
    ps: [1.4, 9, 9],
    pa: 0.8,
    r: 0.55,
    va: 0.4,
    b: 4,
    bs: [26, 26, 26],
    ba: 0.14,
    w: 0.4,
    wc: '#c79f6c',
    wm: 0,
    wr: 0.6,
    d: 0.5,
    sc: 0.25,
    ...o
  });
export const leather = (c = '#4a2c18', o: Mt = {}) =>
  M({ c, r: 0.5, va: 0.4, b: 2, bs: 34, ba: 0.12, w: 0.3, wc: '#7d5a3c', wm: 0, wr: 0.7, d: 0.5, sc: 0.3, ...o });
export const cloth = (c = '#5c5a3c', o: Mt = {}) => M({ c, r: 0.95, va: 0.4, b: 3, bs: 58, ba: 0.3, sh: 0.12, shc: '#c9c2a4', w: 0, d: 0.5, ...o });
export const rubber = (c = '#2a2a2a', o: Mt = {}) =>
  M({ c, r: 0.55, va: 0.3, b: 1, bs: 60, ba: 0.06, sh: 0.05, w: 0.25, wc: '#8c8a80', wm: 0, wr: 0.8, d: 0.45, ...o });
export const paper = (c = '#cdbd98', o: Mt = {}) =>
  M({ c, r: 0.88, va: 0.28, b: 5, bs: 6, ba: 0.12, b2: 1, bs2: 90, ba2: 0.04, w: 0.3, wc: '#e9dfc4', wm: 0, wr: 0.9, d: 0.45, ...o });
export const bake = (c = '#1d1916', o: Mt = {}) =>
  M({ c, r: 0.28, coat: 0.3, coatR: 0.12, va: 0.25, w: 0.3, wc: '#6a5c4c', wm: 0, wr: 0.6, d: 0.45, sc: 0.35, ...o });
export const plast = (c = '#c9c3b2', o: Mt = {}) =>
  M({ c, r: 0.38, coat: 0.2, coatR: 0.18, va: 0.2, b2: 1, bs2: 80, ba2: 0.03, w: 0.2, wc: '#e8e2d2', wm: 0, d: 0.5, sc: 0.4, ...o });
export const glass = (c = '#e8f2ee', o: Mt = {}) => M({ c, t: 1, thin: true, ior: 1.5, r: 0.02, va: 0.05, d: 0, ...o });
export const liquid = (ab: [number, number, number], o: Mt = {}) => M({ c: '#ffffff', t: 1, ior: 1.33, r: 0.02, ab, va: 0, d: 0, ...o });
export const label = (tex: HTMLCanvasElement, o: Mt = {}) =>
  M({ c: '#ffffff', tex, tm: 2, r: 0.75, va: 0.12, b: 5, bs: 7, ba: 0.07, b2: 1, bs2: 90, ba2: 0.03, d: 0.25, ...o });

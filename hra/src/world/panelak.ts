// Skořápky domů. Staví se lokálně: x podél délky, y nahoru, z ke průčelí; kreslí se jen strany, které kamera vidí.
import type { DruhP } from '../data/podzemi';
import { GB } from '../render/geo';
import { rng, Rng } from '../core/rng';
import { Tpl, runs, hasWindow } from './plan';
import type { OsudDomu } from './osud';
export const FH = 2.8;
export type BK =
  | 'p5'
  | 'p9'
  | 'vez'
  | 'gastronom'
  | 'skola'
  | 'poliklinika'
  | 'kotelna'
  | 'kino'
  // druhá generace: rejstřík je v domy.ts
  | 'stalinka'
  | 'drevak'
  | 'mestan'
  | 'chalupa'
  | 'jurta'
  | 'trznice'
  | 'nemocnice'
  | 'urad'
  | 'hotel'
  | 'lazne'
  | 'kulturak'
  | 'tovarna'
  | 'sklad'
  | 'stodola'
  | 'hangar'
  | 'nadrazi'
  | 'kasarna'
  | 'kostel'
  | 'medresa'
  | 'metro'
  | 'bunkr'
  | 'dul'
  | 'lod'
  | 'elektrarna'
  | 'laborator'
  | 'veznice'
  | 'benzinka'
  /* hráčův vlak zevnitř: souprava.ts */
  | 'souprava'
  /* moskevská věž: moskva-vez.ts */
  | 'vysotka';
export interface Bld {
  id: number;
  kind: BK;
  x: number;
  z: number;
  dir: 0 | 1;
  L: number;
  D: number;
  floors: number;
  tpl: Tpl[];
  secW: number;
  seed: number;
  ruin: number;
  no: number;
  name?: string;
  top?: number[];
  mosaic?: number;
  /** kraj, podle kterého dům vypadá; jen druhá generace */ styl?: string;
  /** o kolik je dům nad zemí (kůly na věčně zmrzlé půdě) */ y0?: number;
  /** vlastní půdorysy pater: [sekce][patro] */ patra?: Tpl[][];
  /** patra pod zemí, shora dolů */ pod?: Tpl[];
  /** sklep pod každým vchodem zvlášť, schody má tam, kde jsou nad ním */ podV?: Tpl[];
  /** barva světla ve všech oknech, i když sem proud nejde */ sv?: number;
  /** bydlí tu někdo, kdo hosty vítá: žádní zloději ani krysy */ klid?: 1;
  /** moskevská věž: které čtvrti patří */ vez?: number;
  /** vchod do moskevského metra: pod kterou čtvrtí je */ stanic?: number;
  /** kolik metrů dům opravdu má, když to nejde poznat z pater */ vyska?: number;
  /** pod tímhle vchodem vede ze sklepa cesta do podzemí pod městem */ podz?: { sec: number; d: DruhP };
  /** cizí zdi těsně u domu: políčka hned za naší stěnou a kolik má soused pater */ slep?: [number, number, number, number, number][];
  /** co se domu stalo (osud.ts); null = nic */ osud?: OsudDomu | null;
  /** co pro dům udělal hráč a kdo v něm bydlí (game/dum.ts) */ stav?: StavDomu;
}
export interface StavDomu {
  /** stupeň každého vchodu: 0 vybydlený, 1 zabydlený, 2 opravený, 3 natřený, 4 zvelebený */ k: number[];
  /** obydlené byty 'vchod/patro/byt': 1 někdo cizí, 2 hráč */ byt: Record<string, number>;
}
/** Okno, které jde rozsvítit. p = střed ve světě, n = směr ven (0 = +Z, 1 = +X). */
export interface Win {
  b: number;
  sec: number;
  floor: number;
  flat: number;
  ch: string;
  x: number;
  y: number;
  z: number;
  n: 0 | 1;
  w: number;
  h: number;
  bal: boolean;
  state: string;
}
export const toWorld = (b: Bld, u: number, v: number): [number, number] => (b.dir ? [b.x + v, b.z + b.L - u] : [b.x + u, b.z + v]);
export const PANEL = ['#8d897c', '#7f8278', '#978b76', '#74797c', '#8a8172', '#807a70'],
  ACC = ['#5f7a78', '#96603c', '#6f7f52', '#9c7c3c', '#7c4a3c', '#56697c'],
  WALLP = ['#8c5a48', '#70805a', '#8e7c4a', '#5c7080', '#9a6c58', '#7a5a70'];
const DIG = [
  '111101101101111',
  '010110010010111',
  '111001111100111',
  '111001111001111',
  '101101111001001',
  '111100111001111',
  '111100111101111',
  '111001010010010',
  '111101111101111',
  '111101111001111'
];
export function digits(g: GB, n: number, px: number, col: string) {
  const s = String(n);
  let x = (-(s.length * 4 - 1) * px) / 2;
  for (const c of s) {
    [...DIG[+c]].forEach((b, i) => {
      if (b === '1') {
        const X = x + (i % 3) * px,
          Y = (4 - Math.floor(i / 3)) * px;
        g.quad([X, Y, 0], [X + px, Y, 0], [X + px, Y + px, 0], [X, Y + px, 0], col, { j: 0.02 });
      }
    });
    x += 4 * px;
  }
}
export const Q = (g: GB, x0: number, y0: number, x1: number, y1: number, z: number, c: string, sh?: [number, number, number, number], o = {}) =>
  g.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, o, sh);
/** Okno v zapuštění: x0..x1, y0..y1 v rovině stěny. */
export function windowAt(g: GB, r: Rng, x0: number, y0: number, x1: number, y1: number, st: string, frame: string, panes: number, d = 0.16) {
  const w = x1 - x0,
    dk = '#3c3a34';
  g.quad([x0, y0, 0], [x0, y0, -d], [x0, y1, -d], [x0, y1, 0], dk)
    .quad([x1, y0, -d], [x1, y0, 0], [x1, y1, 0], [x1, y1, -d], dk)
    .quad([x0, y1, -d], [x1, y1, -d], [x1, y1, 0], [x0, y1, 0], '#1e1d1a')
    .quad([x0, y0, 0], [x1, y0, 0], [x1, y0, -d], [x0, y0, -d], '#a9b2b6');
  if (st === 'boards') {
    Q(g, x0, y0, x1, y1, -d, '#0b0c0d');
    let y = y0 + 0.03;
    while (y < y1 - 0.1) {
      const h = r.f(0.16, 0.24),
        k = r.f(-0.05, 0.05);
      g.quad(
        [x0 - 0.06, y + k, -0.02],
        [x1 + 0.06, y - k, -0.02],
        [x1 + 0.06, y - k + h, -0.02],
        [x0 - 0.06, y + k + h, -0.02],
        r.pick(['#6d5b43', '#5b4a36', '#7a6a50', '#4c4032']),
        { j: 0.12 }
      );
      y += h + r.f(0.02, 0.12);
    }
    return;
  }
  const broken = st === 'broken' || st === 'burnt';
  Q(g, x0, y0, x1, y1, -d, broken ? '#07080a' : '#1a232b', broken ? undefined : [0.45, 0.55, 1.7, 1.4], { j: 0.1, e: broken ? 0 : -0.95 });
  if (st === 'curtain') {
    const c = r.pick(['#5c5748', '#5a4038', '#48523f', '#6b6450']);
    Q(g, x0 + 0.06, y0 + 0.1, x0 + w * r.f(0.25, 0.5), y1 - 0.05, -d + 0.012, c, [0.6, 0.8, 1, 0.8]);
    if (r.ch(0.7)) Q(g, x1 - w * r.f(0.2, 0.4), y0 + 0.1, x1 - 0.06, y1 - 0.05, -d + 0.012, c, [0.8, 0.6, 0.8, 1]);
  }
  if (broken)
    for (let i = 0; i < 3; i++) {
      const a = r.f(x0, x1 - 0.3);
      g.tri([a, y0 + 0.04, -d + 0.02], [a + r.f(0.2, 0.5), y0 + 0.04, -d + 0.02], [a + r.f(0, 0.3), y0 + r.f(0.25, 0.7), -d + 0.02], '#34424c');
    }
  const f = 0.055,
    z = -d + 0.035;
  Q(g, x0, y0, x1, y0 + f, z, frame);
  Q(g, x0, y1 - f, x1, y1, z, frame);
  Q(g, x0, y0, x0 + f, y1, z, frame);
  Q(g, x1 - f, y0, x1, y1, z, frame);
  if (st !== 'burnt') {
    for (let i = 1; i < panes; i++) {
      const x = x0 + (w * i) / panes;
      Q(g, x - f / 2, y0, x + f / 2, y1, z, frame);
    }
    if (panes > 1) {
      const yy = y1 - (y1 - y0) * 0.28;
      Q(g, x0, yy - f / 2, x0 + w / panes, yy + f / 2, z, frame);
    }
  }
}
/** Odkrytá místnost po vypadlém panelu. */
export function hole(g: GB, r: Rng, x0: number, y0: number, x1: number, y1: number) {
  const d = 3.4,
    c = r.pick(WALLP),
    w = x1 - x0;
  const n = Math.max(3, Math.round(w / 0.45));
  for (let i = 0; i < n; i++) Q(g, x0 + (w * i) / n, y0, x0 + (w * (i + 1)) / n, y1, -d, c, [0.35, 0.35, 0.75, 0.75], { j: 0.16 });
  g.quad([x0, y0, 0], [x0, y0, -d], [x0, y1, -d], [x0, y1, 0], c, {}, [0.6, 0.3, 0.4, 0.8])
    .quad([x1, y0, -d], [x1, y0, 0], [x1, y1, 0], [x1, y1, -d], c, {}, [0.25, 0.5, 0.6, 0.3])
    .quad([x0, y0 + 0.02, 0], [x1, y0 + 0.02, 0], [x1, y0 + 0.02, -d], [x0, y0 + 0.02, -d], '#5e4a34', { j: 0.2 })
    .quad([x0, y1, -d], [x1, y1, -d], [x1, y1, 0], [x0, y1, 0], '#26241f');
  for (let i = 0; i < 9; i++)
    g.at(
      r.f(x0 + 0.2, x1 - 0.2),
      y0,
      -r.f(-0.1, 1.6),
      g => g.rz(r.f(-0.3, 0.3)).box(r.f(0.2, 0.8), r.f(0.1, 0.4), r.f(0.2, 0.6), r.pick(['#77736a', '#5f5b53', '#8a8375'])),
      r.f(0, 3)
    );
  if (r.ch(0.6))
    g.at(r.f(x0 + 0.6, x1 - 0.6), y0, -2.7, g => g.box(1.1, r.f(0.8, 1.9), 0.5, r.pick(['#5a3e28', '#6d4c30', '#74705f'])), r.f(-0.3, 0.3));
  if (r.ch(0.4))
    g.tube(
      [
        [x0 + w / 2, y1, -1.5],
        [x0 + w / 2, y1 - 0.7, -1.5]
      ],
      0.015,
      '#111'
    ).at(x0 + w / 2, y1 - 0.95, -1.5, g => g.cyl(0.1, 0.24, 0.25, '#8f7440', { seg: 8 }));
  for (let i = 0; i < 6; i++) {
    const x = r.f(x0, x1);
    g.tube(
      [
        [x, y1, -0.05],
        [x + r.f(-0.15, 0.15), y1 - r.f(0.2, 0.7), 0.1]
      ],
      0.012,
      '#4a2c1c',
      { seg: 3 }
    );
  }
}
let zima = false;
/** Zima: rampouchy a sníh na balkonech a stříškách. */
export const setZima = (v: boolean) => (zima = v);
const zr = rng(5);
export function balcony(g: GB, r: Rng, x0: number, x1: number, y: number, col: string) {
  if (zima) {
    icicles(g, zr, x0, x1, y - 0.13, 1.16, 0.9);
    cornice(g, zr, x0 - 0.02, x1 + 0.02, y + 1.07, 1.15, 0.07);
  }
  const d = 1.15,
    w = x1 - x0,
    cx = (x0 + x1) / 2,
    glazed = r.ch(0.22),
    dead = r.ch(0.1);
  g.at(cx, y - 0.14, d / 2, g => g.box(w, 0.14, d, '#77736a', { top: '#8a8d8e' }));
  if (dead) {
    for (let i = 0; i < 4; i++)
      g.tube(
        [
          [x0 + (w * i) / 3, y, d - 0.05],
          [x0 + (w * i) / 3 + r.f(-0.2, 0.2), y + r.f(0.4, 1), d + r.f(0, 0.4)]
        ],
        0.02,
        '#5a3b2a',
        { seg: 4 }
      );
    return;
  }
  const n = Math.max(3, Math.round(w / 0.5));
  for (let i = 0; i < n; i++) {
    const a = x0 + (w * i) / n,
      b = x0 + (w * (i + 1)) / n;
    if (r.ch(0.93)) Q(g, a + 0.015, y + 0.12, b - 0.015, y + 1.02, d, col, [0.75, 0.75, 1.05, 1.05], { j: 0.1 });
  }
  g.quad([x1, y + 0.1, d], [x1, y + 0.1, 0], [x1, y + 1.02, 0], [x1, y + 1.02, d], col, {}, [0.6, 0.5, 0.8, 0.9]).at(cx, y + 1.02, d, g =>
    g.box(w + 0.06, 0.06, 0.08, '#5c5a52', { top: '#aab4b9' })
  );
  if (glazed) {
    const m = Math.max(3, Math.round(w / 0.8));
    Q(g, x0, y + 1.06, x1, y + FH - 0.2, d - 0.03, '#222c33', [0.6, 0.6, 1.5, 1.3], { e: -0.9 });
    for (let i = 0; i <= m; i++) {
      const x = x0 + (w * i) / m;
      Q(g, x - 0.035, y + 1.05, x + 0.035, y + FH - 0.16, d, '#a59d88');
    }
    Q(g, x0, y + FH - 0.24, x1, y + FH - 0.14, d, '#a59d88');
    g.quad([x1, y + 1.05, d - 0.03], [x1, y + 1.05, 0], [x1, y + FH - 0.2, 0], [x1, y + FH - 0.2, d - 0.03], '#1c252b');
  } else {
    if (r.ch(0.35)) {
      const yy = y + 2.1;
      g.tube(
        [
          [x0 + 0.1, yy, d - 0.15],
          [x1 - 0.1, yy - 0.04, d - 0.15]
        ],
        0.008,
        '#222',
        { seg: 3 }
      );
      let x = x0 + 0.3;
      while (x < x1 - 0.5) {
        const ww = r.f(0.3, 0.55),
          h = r.f(0.4, 0.9);
        Q(g, x, yy - h, x + ww, yy, d - 0.15, r.pick(['#a9a08c', '#7c3b34', '#53636b', '#8a8a80', '#6b6f4a']), [0.7, 0.8, 1, 0.9]);
        x += ww + r.f(0.08, 0.3);
      }
    }
    if (r.ch(0.4)) g.at(r.f(x0 + 0.4, x1 - 0.4), y, 0.5, g => g.box(0.5, r.f(0.4, 1.3), 0.45, r.pick(['#5d4a33', '#6e6a5c', '#4c5a4a'])));
    if (r.ch(0.16))
      g.tube(
        [
          [x1 - 0.3, y, 0.9],
          [x1 - 0.15, y + 2.1, 0.5]
        ],
        0.04,
        '#8a3a2a',
        { seg: 4 }
      );
  }
}
export function entrance(g: GB, r: Rng, cx: number, no: number, sec: number) {
  Q(g, cx - 1.05, 0, cx + 1.05, 2.3, -0.3, '#0a0b0c');
  g.quad([cx - 1.05, 0, 0], [cx - 1.05, 0, -0.3], [cx - 1.05, 2.3, -0.3], [cx - 1.05, 2.3, 0], '#4a453c').quad(
    [cx + 1.05, 0, -0.3],
    [cx + 1.05, 0, 0],
    [cx + 1.05, 2.3, 0],
    [cx + 1.05, 2.3, -0.3],
    '#3a362f'
  );
  const c = r.pick(['#5c3a22', '#4b5a48', '#6a4a2c', '#3f4e58']);
  for (const s of [-1, 1]) {
    g.push()
      .t(cx + s * 1.0, 0, -0.26)
      .ry(s * (r.ch(0.3) ? r.f(0.3, 1.1) : 0));
    const a = s < 0 ? 0 : -0.98,
      b = s < 0 ? 0.98 : 0;
    Q(g, a, 0.02, b, 2.24, 0, c, [0.7, 0.7, 1.05, 1.05]);
    Q(g, a + 0.16, 1.15, b - 0.16, 2.0, 0.01, '#141b20', [0.6, 0.7, 1.6, 1.2]);
    Q(g, a + 0.12, 0.2, b - 0.12, 0.95, 0.01, c, [0.55, 0.55, 0.75, 0.75]);
    g.pop();
  }
  g.at(cx, 2.55, 1, g => g.box(3.7, 0.18, 2.1, '#7a766c', { top: '#99a0a3' }));
  for (const s of [-1, 1]) g.at(cx + s * 1.65, 0, 1.75, g => g.box(0.2, 2.55, 0.2, '#6c695f'));
  g.at(cx, 0, 0.75, g => g.box(3.7, 0.14, 1.7, '#6b675d', { top: '#8b8f8f' }));
  if (zima) {
    icicles(g, zr, cx - 1.8, cx + 1.8, 2.56, 2.06, 1.1);
    cornice(g, zr, cx - 1.86, cx + 1.86, 2.76, 2.0, 0.11);
  }
  g.at(cx + 1.55, 1.95, 0.012, g => {
    Q(g, -0.3, -0.02, 0.3, 0.42, 0, '#24486e');
    g.t(0, 0.07, 0.008);
    digits(g, no, 0.052, '#d8d2bc');
  });
  g.at(cx, 2.36, 0.02, g => {
    Q(g, -0.42, 0, 0.42, 0.17, 0, '#1d1d1c');
  });
  g.at(cx - 1.55, 1.42, 0.012, g => {
    for (let i = 0; i < 3; i++) {
      Q(g, -0.14, i * 0.3, 0.14, i * 0.3 + 0.26, 0, i === 1 ? '#a8a294' : '#b5af9d');
      Q(g, -0.1, i * 0.3 + 0.06, 0.1, i * 0.3 + 0.2, 0.006, ['#8c2a22', '#2c4a68', '#3a3a36'][(i + sec) % 3]);
    }
  });
}
/** Mozaika na štítu: kreslí se z malých barevných dlaždic. */
export const MOZ: ((x: number, y: number, r: Rng) => string | null)[] = [
  (x, y) => {
    const d = Math.hypot(x, y - 0.32),
      a = Math.atan2(y - 0.32, x);
    const body = Math.abs(x) < 0.1 * (1 - Math.max(0, y - 0.25) * 1.1) && y > -0.35 && y < 0.72,
      fin = Math.abs(x) < 0.26 && y > -0.5 && y < -0.22 + (0.26 - Math.abs(x)) * 0.9;
    if (body) return y > 0.5 ? '#a63a28' : Math.hypot(x, y - 0.3) < 0.055 ? '#2f5f74' : '#cfc3a0';
    if (fin) return '#a63a28';
    if (y < -0.5 && Math.abs(x) < 0.16 * (1 + (-0.5 - y)) && y > -0.85) return Math.abs(x) < 0.07 ? '#e0c078' : '#c9762e';
    if (d < 0.95 && Math.floor((a + 7) * 6) % 2 === 0 && d > 0.3) return '#4e7480';
    return '#39535c';
  },
  (x, y) => {
    const d = Math.hypot(x, y);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3,
        u = x * Math.cos(a) + y * Math.sin(a),
        v = -x * Math.sin(a) + y * Math.cos(a),
        e = Math.hypot(u / 0.85, v / 0.3);
      if (Math.abs(e - 1) < 0.13) return ['#b8452e', '#c98f3a', '#cbbf9c'][i];
    }
    if (d < 0.16) return '#d3a04a';
    return (Math.floor(x * 9) + Math.floor(y * 9)) & 1 ? '#40604e' : '#385647';
  },
  (x, y) => {
    const h = Math.hypot(x, y - 0.28);
    if (h < 0.3) {
      if (h < 0.2 && y > 0.2) return '#7fa0a6';
      if (h < 0.22) return '#b98f6a';
      return '#d2c9b2';
    }
    if (Math.abs(x) < 0.4 - Math.max(0, y) * 0.3 && y < 0.02 && y > -0.8)
      return Math.abs(x) < 0.06 ? '#a63a28' : Math.abs(y + 0.35) < 0.09 && Math.abs(x) < 0.2 ? '#c98f3a' : '#c4652f';
    const s = Math.abs(Math.sin(x * 23 + 1) * Math.cos(y * 17 + 2));
    return s > 0.97 ? '#e0d6b4' : y > 0.7 ? '#2c4660' : '#355470';
  },
  (x, y) => {
    const a = Math.atan2(y + 0.15, x),
      d = Math.hypot(x, y + 0.15);
    if (y < -0.15) return Math.floor((y + 2) * 14) % 2 ? '#8c7a3a' : '#a08e48';
    if (d < 0.3) return '#c24a2c';
    return Math.floor((a / Math.PI) * 16) % 2 ? '#c99a48' : '#a8552e';
  }
];
export function gable(g: GB, r: Rng, W: number, floors: number, col: string, b: Bld, blank: boolean) {
  const n = Math.max(2, Math.round(W / 3.6)),
    pw = W / n;
  for (let f = 0; f < floors; f++)
    for (let i = 0; i < n; i++) {
      const x0 = i * pw,
        y0 = f * FH,
        s = f === 0 ? 0.72 : 0.92 + 0.1 * r();
      if (b.ruin > 0.5 && f > 1 && r.ch((b.ruin - 0.4) * 0.16)) {
        hole(g, r, x0, y0, x0 + pw, y0 + FH);
        continue;
      }
      Q(g, x0, y0, x0 + pw, y0 + FH, 0, col, [s * 0.96, s * 0.96, s, s], { j: 0.07 });
      if (r.ch(0.93)) Q(g, x0 - 0.03, y0, x0 + 0.035, y0 + FH, 0.006, '#45423b', undefined, { j: 0.2 });
      if (r.ch(0.93)) Q(g, x0, y0 - 0.03, x0 + pw, y0 + 0.035, 0.006, '#45423b', undefined, { j: 0.2 });
    }
  if (b.mosaic != null && floors >= 4 && !blank) {
    const f = MOZ[b.mosaic % MOZ.length],
      w = Math.min(W - 1.6, 8),
      h = Math.min(floors * FH - 5, w * 1.55),
      px = 0.42,
      nx = Math.floor(w / px),
      ny = Math.floor(h / px),
      X = (W - nx * px) / 2,
      Y = floors * FH - 1.4 - ny * px;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        if (r.ch(0.05 + b.ruin * 0.1)) continue;
        const c = f(((i + 0.5) / nx) * 2 - 1, (((j + 0.5) / ny) * 2 - 1) * Math.min(1.2, h / w), r);
        if (c) Q(g, X + i * px + 0.012, Y + j * px + 0.012, X + (i + 1) * px - 0.012, Y + (j + 1) * px - 0.012, 0.02, c, undefined, { j: 0.13 });
      }
  }
}
/** Rampouchy pod hranou, vlastní náhodou, aby se nezměnil zbytek domu. */
export function icicles(g: GB, r: Rng, x0: number, x1: number, y: number, z: number, k = 1) {
  let x = x0 + r.f(0, 0.3);
  while (x < x1 - 0.05) {
    if (r.ch(0.72)) {
      const l = r.f(0.1, 0.34) * k * (r.ch(0.14) ? 2.1 : 1),
        w = r.f(0.022, 0.05);
      g.tri([x - w, y, z], [x, y - l, z + 0.012], [x + w, y, z], '#a9c3d2', { e: -0.9, j: 0.12 });
      g.tri([x, y, z - w], [x, y - l, z + 0.012], [x, y, z + w], '#7d97a8', { e: -0.7, j: 0.12 });
    }
    x += r.f(0.07, 0.24);
  }
}
/** Zasněžená hrana: nepravidelný převis sněhu. */
export function cornice(g: GB, r: Rng, x0: number, x1: number, y: number, z: number, R = 0.16) {
  const n = Math.max(2, Math.round((x1 - x0) / 1.1));
  let a = R * r.f(0.8, 1.2);
  for (let i = 0; i < n; i++) {
    const b = R * r.f(0.55, 1.35),
      u = x0 + ((x1 - x0) * i) / n,
      v = x0 + ((x1 - x0) * (i + 1)) / n,
      S = 5;
    for (let k = 0; k < S; k++) {
      const p = -0.45 + (2.2 * k) / S,
        q = -0.45 + (2.2 * (k + 1)) / S,
        P = (R0: number, t: number): [number, number] => [y + Math.sin(t) * R0, z + Math.cos(t) * R0 * 1.15];
      const [ya, za] = P(a, p),
        [yb, zb] = P(b, p),
        [yc, zc] = P(b, q),
        [yd, zd] = P(a, q);
      g.quad([u, ya, za], [v, yb, zb], [v, yc, zc], [u, yd, zd], '#b9c5ce', { j: 0.03 }, [
        0.82 + k * 0.05,
        0.82 + k * 0.05,
        0.87 + k * 0.05,
        0.87 + k * 0.05
      ]);
    }
    a = b;
  }
}
/** Závěj u zdi. */
export const drift = (g: GB, r: Rng, x: number, z: number, w: number, d: number, h: number) => {
  const n = 9,
    m = 4;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const H = (a: number, b: number): [number, number, number] => {
        const u = (a / n) * 2 - 1,
          v = b / m,
          s = Math.max(0, 1 - u * u);
        return [x + u * w, h * s * Math.pow(1 - v, 1.5) * (1 + 0.22 * Math.sin(a * 2.3 + w * 9)), z + v * d * (0.55 + 0.45 * s)];
      };
      g.quad(H(i, j + 1), H(i + 1, j + 1), H(i + 1, j), H(i, j), '#b4c0ca', { j: 0.02, e: -7 });
    }
  void r;
};
/** Zimní a sídlištní drobnosti: plynové potrubí, kabely, rampouchy, závěje, převisy sněhu na střeše. */
export function trims(g: GB, b: Bld, cold: boolean, top: number[], base: string) {
  const r = rng(b.seed ^ 0x1ce),
    flats = b.kind === 'p5' || b.kind === 'p9' || b.kind === 'vez',
    D = b.D;
  let U = 0;
  void base;
  for (let s = 0; s < b.tpl.length; s++) {
    const tw = b.tpl[s].rows[0].length,
      h = top[s] * FH,
      eu = b.tpl[s].rows[0].length / 2,
      whole = top[s] === b.floors;
    if (cold && whole) {
      cornice(g, r, U - 0.02, U + tw + 0.02, h + 0.55, D - 0.02);
      icicles(g, r, U, U + tw, h + 0.52, D + 0.16, 1.5);
      if (s === b.tpl.length - 1 && !b.dir) {
        g.push()
          .t(b.L, 0, D)
          .ry(Math.PI / 2);
        cornice(g, r, 0, D, h + 0.55, 0.02);
        icicles(g, r, 0, D, h + 0.52, 0.2, 1.5);
        g.pop();
      }
      if (s === 0 && b.dir) {
        g.push().ry(-Math.PI / 2);
        cornice(g, r, 0, D, h + 0.55, 0.02);
        icicles(g, r, 0, D, h + 0.52, 0.2, 1.5);
        g.pop();
      }
    }
    if (cold) {
      const n = Math.round(tw / 3.4);
      for (let i = 0; i < n; i++) {
        const x = U + ((i + 0.5) / n) * tw + r.f(-0.7, 0.7);
        if (r.ch(0.3)) continue;
        drift(g, r, x, D + 0.01, r.f(1.1, 2.4), r.f(0.7, 1.5), r.f(0.22, 0.62));
      }
    }
    if (flats && b.ruin < 0.8) {
      const y = 2.66,
        pc = r.pick(['#a88a34', '#9c7f38', '#7f7a68']);
      g.tube(
        [
          [U, y, D + 0.13],
          [U + tw, y, D + 0.13]
        ],
        0.04,
        pc,
        { seg: 5 }
      );
      for (let x = U + 1.2; x < U + tw; x += r.f(2.6, 4.4)) g.at(x, y, D + 0.07, g => g.box(0.05, 0.05, 0.12, '#4a473e'));
      for (const x of [U + r.f(1, eu - 2.4), U + r.f(eu + 2.4, tw - 1)])
        if (r.ch(0.7))
          g.tube(
            [
              [x, 0.1, D + 0.13],
              [x, y, D + 0.13]
            ],
            0.035,
            pc,
            { seg: 5 }
          );
      if (r.ch(0.75) && whole && top[s] > 2) {
        let x = U + r.f(0.5, 2),
          f = r.int(1, Math.max(1, top[s] - 1));
        const P: [number, number, number][] = [];
        for (let i = 0; i < 4; i++) {
          const x1 = Math.min(U + tw - 0.3, x + r.f(2.5, 5)),
            y0 = f * FH + r.f(0.1, 0.5),
            y1 = y0 + r.f(-0.3, 0.3);
          for (let k = 0; k <= 6; k++) {
            const t = k / 6;
            P.push([x + (x1 - x) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * r.f(0.18, 0.4), D + 0.1]);
          }
          x = x1;
          if (x >= U + tw - 0.4) break;
        }
        g.tube(P, 0.014, '#17181a', { seg: 3 });
        const [cx, cy] = P[0];
        g.tube(
          [
            [cx, cy, D + 0.1],
            [cx + 0.05, h + 0.3, D + 0.1]
          ],
          0.014,
          '#17181a',
          { seg: 3 }
        );
      }
    }
    U += tw;
  }
}
export interface Skorapka {
  g: GB;
  wins: Win[];
  doors: { sec: number; u: number }[];
}
export function buildShell(b: Bld, cold = false): Skorapka {
  zima = cold;
  const g = new GB(b.seed),
    r = rng(b.seed ^ 0x51a7),
    wins: Win[] = [],
    doors: { sec: number; u: number }[] = [],
    base = PANEL[b.seed % PANEL.length],
    acc = ACC[(b.seed >> 4) % ACC.length],
    N = b.tpl.length,
    H = b.floors * FH,
    flats = b.kind === 'p5' || b.kind === 'p9' || b.kind === 'vez',
    top = b.top ?? b.tpl.map(() => b.floors);
  const frame0 = r.ch(0.5) ? '#a8a08c' : '#7d6a50',
    P = (u: number, v: number) => toWorld(b, u, v);
  // průčelí po sekcích
  for (let s = 0; s < N; s++) {
    const U = b.tpl.slice(0, s).reduce((a, t) => a + t.rows[0].length, 0),
      t = b.tpl[s],
      rs = runs(t, 'F'),
      tw = t.rows[0].length,
      fl = top[s];
    for (let f = 0; f < b.floors; f++) {
      const y = f * FH,
        crumb = f >= fl;
      if (crumb) {
        if (f === fl)
          for (let i = 0; i < 22; i++)
            g.at(
              U + r.f(0, tw),
              y - 0.1,
              r.f(1, b.D),
              g => g.rz(r.f(-0.4, 0.4)).box(r.f(0.4, 2.4), r.f(0.2, 0.9), r.f(0.3, 1.4), r.pick(['#77736a', '#69655c', '#8a8375'])),
              r.f(0, 3)
            );
        continue;
      }
      g.push().t(U, y, b.D);
      for (const q of rs) {
        const x0 = q.a,
          x1 = q.b,
          w = x1 - x0,
          tone = 0.9 + r() * 0.16,
          isS = q.type === 'schody';
        let st = 'dark';
        const k = r();
        if (k < b.ruin * 0.35) st = 'broken';
        else if (k < b.ruin * 0.5) st = 'boards';
        else if (k < b.ruin * 0.62) st = 'burnt';
        else if (k < b.ruin * 0.62 + 0.2) st = 'curtain';
        const holeP = b.ruin > 0.35 && f > 0 && !isS && r.ch((b.ruin - 0.25) * 0.22);
        // spáry
        Q(g, x0 - 0.035, 0, x0 + 0.035, FH, 0.006, '#47443d', undefined, { j: 0.25 });
        Q(g, x0, -0.035, x1, 0.035, 0.006, '#47443d', undefined, { j: 0.25 });
        if (holeP) {
          hole(g, r, x0, 0, x1, FH);
          continue;
        }
        const wall = f === 0 && flats ? '#66625a' : base,
          big = q.type === 'obchod' || q.type === 'foyer',
          two = flats && !isS && w >= 6,
          sc = two || q.type === 'trida' || q.type === 'jidelna' || q.type === 'chodba',
          win = isS ? f > 0 || !flats : hasWindow(q.type) || (q.type === 'koupelna' && w > 3 && !flats);
        if (isS && f === 0) {
          const cx = (x0 + x1) / 2,
            a = cx - 1.05,
            c = cx + 1.05;
          Q(g, x0, 0, a, FH, 0, wall, [0.7, 0.7, 1, 1]);
          Q(g, c, 0, x1, FH, 0, wall, [0.7, 0.7, 1, 1]);
          Q(g, a, 2.3, c, FH, 0, wall);
          entrance(g, r, cx, b.no, s);
          doors.push({ sec: s, u: U + cx });
          continue;
        }
        if (!win) {
          Q(g, x0, 0, x1, FH, 0, wall, [0.88 * tone, 0.88 * tone, tone, tone]);
          if (flats && r.ch(0.7)) {
            const c = (x0 + x1) / 2;
            windowAt(g, r, c - 0.28, 1.6, c + 0.28, 2.15, r.ch(0.3) ? 'broken' : 'dark', frame0, 1, 0.1);
          }
          continue;
        }
        const ww = isS
            ? 1.5
            : big
              ? w / (Math.max(1, Math.round(w / 3)) | (f === 0 && t.doors.includes(q.ch + '!') ? 1 : 0)) - 0.3
              : two
                ? 1.9
                : sc
                  ? w / Math.max(1, Math.round(w / 2.6)) - 0.5
                  : Math.min(w - 0.8, w >= 4.5 ? 2.2 : 1.55),
          ent = f === 0 && t.doors.includes(q.ch + '!'),
          cnt = big ? Math.max(1, Math.round(w / 3)) | (ent ? 1 : 0) : two ? 2 : sc ? Math.max(1, Math.round(w / 2.6)) : 1,
          y0 = isS ? 1.0 : big ? 0.5 : 0.88,
          y1 = isS ? 2.0 : big ? 2.55 : 2.32,
          bal = flats && f > 0 && (q.type === 'obyvak' || q.type === 'garsonka');
        // zeď kolem oken; pod parapetem barevný panel
        const pw = w / cnt;
        if (ent) {
          const cx = (x0 + x1) / 2;
          doors.push({ sec: s, u: U + cx });
        }
        for (let c = 0; c < cnt; c++) {
          if (ent && (cnt === 1 || c === cnt >> 1)) {
            const m = cnt === 1 ? (x0 + x1) / 2 : x0 + (c + 0.5) * pw,
              l = x0 + c * pw,
              e = l + pw;
            Q(g, l, 0, m - 1.05, FH, 0, wall, [0.7, 0.7, 1, 1]);
            Q(g, m + 1.05, 0, e, FH, 0, wall, [0.7, 0.7, 1, 1]);
            Q(g, m - 1.05, 2.3, m + 1.05, FH, 0, wall);
            entrance(g, r, m, b.no, s);
            continue;
          }
          const px0 = x0 + c * pw,
            px1 = px0 + pw,
            a = (px0 + px1) / 2 - ww / 2,
            e = a + ww,
            soot = st === 'burnt' ? 0.28 : 1,
            under = f > 0 && flats && (b.seed >> 7) % 2 ? acc : wall;
          Q(g, px0, 0, a, FH, 0, wall, [0.9 * tone, 0.84 * tone, tone * (soot < 1 ? 0.7 : 1), tone]);
          Q(g, e, 0, px1, FH, 0, wall, [0.84 * tone, 0.9 * tone, tone, tone * (soot < 1 ? 0.7 : 1)]);
          Q(g, a, 0, e, y0, 0, under, [0.92 * tone, 0.92 * tone, 0.74 * tone, 0.74 * tone]);
          Q(g, a, y1, e, FH, 0, wall, [tone * 0.9 * soot, tone * 0.9 * soot, tone * Math.min(1, soot * 2.2), tone * Math.min(1, soot * 2.2)]);
          if (big && !b.name) Q(g, a, y1, e, FH, 0.004, acc);
          if (isS) {
            const n = 5;
            for (let i = 0; i < n; i++)
              for (let j = 0; j < 3; j++)
                Q(
                  g,
                  a + (ww * i) / n + 0.02,
                  y0 + ((y1 - y0) * j) / 3 + 0.02,
                  a + (ww * (i + 1)) / n - 0.02,
                  y0 + ((y1 - y0) * (j + 1)) / 3 - 0.02,
                  -0.04,
                  r.ch(0.12) ? '#0a0c0d' : '#2c3a3e',
                  [0.7, 0.7, 1.4, 1.2],
                  { j: 0.2 }
                );
            Q(g, a, y0, e, y1, -0.06, '#22211e');
          } else {
            windowAt(g, r, a, y0, e, y1, st, r.ch(0.15) ? '#5f5140' : frame0, big ? 2 : ww > 2 ? 3 : 2);
            g.at((a + e) / 2, y0 - 0.06, 0.06, g => g.box(ww + 0.16, 0.05, 0.2, '#8b8d8c', { top: '#b4bdc2' }));
          }
          const [wx, wz] = P(U + (a + e) / 2, b.D);
          wins.push({
            b: b.id,
            sec: s,
            floor: f,
            flat: q.flat,
            ch: q.ch,
            x: wx,
            y: y + (y0 + y1) / 2,
            z: wz,
            n: b.dir,
            w: ww,
            h: y1 - y0,
            bal,
            state: st
          });
        }
        if (bal) balcony(g, r, two && q.a > 6 ? x0 + 3 : x0 + 0.18, two && q.a <= 6 ? x0 + 3 : x1 - 0.18, 0, r.ch(0.8) ? acc : r.pick(ACC));
      }
      g.pop();
    }
    // odhalený řez vedle zřícené sekce
    for (const sd of [-1, 1]) {
      const o = top[s + sd];
      if (o == null || o >= fl) continue;
      const vis = (sd === 1) !== !!b.dir;
      if (!vis) continue;
      g.push();
      if (sd === 1) g.t(U + tw, 0, b.D).ry(Math.PI / 2);
      else g.t(U, 0, 0).ry(-Math.PI / 2);
      for (let f = o; f < fl; f++)
        for (let i = 0; i < 3; i++) hole(g, r, (i * b.D) / 3, f * FH + 0.12, ((i + 1) * b.D) / 3 - 0.1, (f + 1) * FH - 0.12);
      for (let f = o; f <= fl; f++) g.at(b.D / 2, f * FH - 0.12, -0.1, g => g.box(b.D, 0.24, 0.3, '#6d695f'));
      g.pop();
    }
  }
  const mt = Math.max(...top),
    kl = b.dir ? 0 : N - 1,
    visTop = top[kl];
  // viditelný štít (dir0: pravý, dir1: levý) a neviditelné strany kvůli stínům
  if (b.dir) {
    g.push()
      .t(0, 0, 0)
      .ry(-Math.PI / 2);
    gable(g, r, b.D, visTop, base, b, !flats);
    g.pop();
    g.quad([b.L, 0, b.D], [b.L, 0, 0], [b.L, top[N - 1] * FH, 0], [b.L, top[N - 1] * FH, b.D], base);
  } else {
    g.push()
      .t(b.L, 0, b.D)
      .ry(Math.PI / 2);
    gable(g, r, b.D, visTop, base, b, !flats);
    g.pop();
    g.quad([0, 0, 0], [0, 0, b.D], [0, top[0] * FH, b.D], [0, top[0] * FH, 0], base);
  }
  let U = 0;
  for (let s = 0; s < N; s++) {
    const tw = b.tpl[s].rows[0].length,
      h = top[s] * FH;
    g.quad([U + tw, 0, 0], [U, 0, 0], [U, h, 0], [U + tw, h, 0], base);
    if (top[s] === b.floors) {
      g.at(U + tw / 2, h, b.D / 2, g => g.box(tw, 0.12, b.D, '#5b5850', { top: '#5f5d57' }));
      const pr = '#6f6b61';
      g.at(U + tw / 2, h, b.D - 0.12, g => g.box(tw + 0.1, 0.55, 0.3, pr)).at(U + tw / 2, h, 0.12, g => g.box(tw, 0.55, 0.24, pr));
      if (s === 0) g.at(0.12, h, b.D / 2, g => g.box(0.24, 0.55, b.D, pr));
      if (s === N - 1) g.at(U + tw - 0.12, h, b.D / 2, g => g.box(0.3, 0.55, b.D + 0.1, pr));
      if (flats) {
        for (const x of [3.2, tw - 3.2])
          g.at(U + x, h, b.D * 0.42, g => g.box(1.5, 1.5, 0.8, '#74523f', { top: '#8d8d88' }).t(0, 1.5, 0).box(1.7, 0.12, 1, '#6b675d'));
        if (b.floors > 5)
          g.at(U + tw / 2, h, b.D * 0.45, g => {
            g.box(4.2, 2.6, 3.4, base).t(0, 2.6, 0).box(4.5, 0.16, 3.7, '#615d54');
            g.t(1.2, -2.6, 1.71);
            Q(g, -0.45, 0, 0.45, 2, 0.01, '#3a2f25');
          });
        const na = r.int(1, 3);
        for (let i = 0; i < na; i++) {
          const x = U + r.f(1, tw - 1),
            z = r.f(1.5, b.D - 1.5),
            hh = r.f(2.2, 4.6);
          g.at(
            x,
            h,
            z,
            g => {
              g.rz(r.f(-0.12, 0.12));
              g.tube(
                [
                  [0, 0, 0],
                  [0, hh, 0]
                ],
                0.035,
                '#3a3833',
                { seg: 4 }
              );
              for (let k = 0; k < 4; k++)
                g.tube(
                  [
                    [-0.7 + k * 0.1, hh - 0.2 - k * 0.28, 0],
                    [0.7 - k * 0.1, hh - 0.2 - k * 0.28, 0]
                  ],
                  0.018,
                  '#3a3833',
                  { seg: 3 }
                );
              g.tube(
                [
                  [0, hh - 0.3, -0.5],
                  [0, hh - 0.3, 0.5]
                ],
                0.018,
                '#3a3833',
                { seg: 3 }
              );
            },
            r.f(0, 3)
          );
        }
      }
    } else g.at(U + tw / 2, h, b.D / 2, g => g.box(tw, 0.1, b.D, '#57544c'));
    U += tw;
  }
  if (b.kind === 'kotelna') {
    g.at(b.L - 3, H, 3, g => {
      g.lathe(
        [
          [1.25, 0],
          [0.95, 24],
          [1.05, 24.1],
          [1.05, 24.8],
          [0.85, 24.9]
        ],
        '#7a4a36',
        { seg: 14, ao: 0.1 }
      );
      for (let k = 0; k < 5; k++)
        g.at(0, 4 + k * 4.4, 0, g =>
          g.lathe(
            [
              [1.24 - k * 0.055, 0],
              [1.24 - k * 0.055, 0.14]
            ],
            '#3c3a36',
            { seg: 14 },
            false
          )
        );
    });
    g.at(4, H, 5, g => g.box(3, 2, 3, '#6a665c'));
  }
  if (b.name && !flats) sign(g, b, r);
  trims(g, b, cold, top, base);
  g.r = r;
  return { g, wins, doors };
}
/** Písmena na střeše z malých krychliček (font 5×7 pro azbuku i latinku). */
const AZ: Record<string, string> = {
  А: '01110 10001 10001 11111 10001 10001 10001',
  Г: '11111 10000 10000 10000 10000 10000 10000',
  С: '01110 10001 10000 10000 10000 10001 01110',
  Т: '11111 00100 00100 00100 00100 00100 00100',
  Р: '11110 10001 10001 11110 10000 10000 10000',
  О: '01110 10001 10001 10001 10001 10001 01110',
  Н: '10001 10001 10001 11111 10001 10001 10001',
  М: '10001 11011 10101 10101 10001 10001 10001',
  К: '10001 10010 10100 11000 10100 10010 10001',
  И: '10001 10001 10011 10101 11001 10001 10001',
  Ш: '10101 10101 10101 10101 10101 10101 11111',
  Л: '00111 01001 01001 01001 01001 10001 10001',
  П: '11111 10001 10001 10001 10001 10001 10001',
  Б: '11111 10000 10000 11110 10001 10001 11110',
  В: '11110 10001 10001 11110 10001 10001 11110',
  Е: '11111 10000 10000 11110 10000 10000 11111',
  У: '10001 10001 01010 00100 00100 01000 10000',
  Д: '00110 01010 01010 01010 01010 11111 10001',
  Я: '01111 10001 10001 01111 00101 01001 10001',
  Ь: '10000 10000 10000 11110 10001 10001 11110',
  Ы: '10001 10001 10001 11101 10011 10011 11101',
  З: '01110 10001 00001 00110 00001 10001 01110'
};
export function letters(g: GB, s: string, px: number, col: string, o: { e?: number; r?: Rng; miss?: number } = {}) {
  let x = 0;
  for (const c of s) {
    const a = AZ[c];
    if (a)
      a.split(' ').forEach((row, j) =>
        [...row].forEach((v, i) => {
          if (v === '1' && !(o.r && o.miss && o.r.ch(o.miss)))
            g.at(x + i * px + px / 2, (6 - j) * px, 0, g => g.box(px * 0.96, px * 0.96, px * 0.7, col, { e: o.e ?? 0, ao: 0 }));
        })
      );
    x += px * (c === ' ' ? 3 : 6.4);
  }
  return x;
}
export function sign(g: GB, b: Bld, r: Rng) {
  const px = 0.24,
    w = b.name!.length * px * 6.4;
  g.push().t(b.L / 2 - w / 2, b.floors * FH * (b.kind === 'kino' ? 1 : 1) + 0.9, b.D - 0.3);
  for (let i = 0; i <= 5; i++) g.at((w * i) / 5, -0.6, -0.1, g => g.box(0.08, 2.4, 0.08, '#3b332c'));
  g.at(w / 2, -0.12, -0.1, g => g.box(w, 0.08, 0.08, '#3b332c'));
  letters(g, b.name!, px, b.kind === 'kino' ? '#3f6f86' : '#a2382a', { r, miss: 0.04 });
  g.pop();
}

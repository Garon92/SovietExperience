// Hráčovy vagony zvenku: zavřené vozy za lokomotivou na odstavné koleji a ve filmu z cesty. Každý druh má svou barvu, nápis a výbavu.
import type { GB } from '../render/geo';
import { hash, rng } from '../core/rng';
import { VAG, VAG_L } from '../data/vagony';
import { addProp } from './props';
import type { VuzO } from './props-venku';
import { barvaV } from '../data/tuning';
import { lakVozu, vybavaVozu } from './vlak-vybava';
/** Rozteč vozů za lokomotivou. */
export const ROZTEC = VAG_L + 0.75;
const W = 1.42,
  /** okap a hřeben střechy */ Y1 = 3.18,
  H = 3.86,
  PI = Math.PI,
  TXT: Record<string, string> = {
    sluzba: 'ДОМ',
    spaci: 'СПАЛЬНЫЙ',
    jidelni: 'РЕСТОРАН',
    dilna: 'РЕМОНТ',
    radio: 'РАДИО',
    lekarsky: 'САНИТАР',
    obranny: 'ОХРАНА',
    salonni: 'САЛОН'
  };
type B = (a: number, y: number, z: number, w: number, h: number, d: number, c: string, j?: number, e?: number) => void;
/** Co má který vůz navíc: komíny, stožár, kříže, pláty, světlík. */
const NAVIC: Record<string, (g: GB, box: B, on: boolean) => void> = {
  sluzba(g, box) {
    // komín od kamen a dřevo pod oknem
    g.at(-4.4, H - 0.1, 0.55, g => g.cyl(0.1, 0.1, 0.95, '#2d2a27', { seg: 9 }));
    g.at(-4.4, H + 0.42, 0.55, g => g.cyl(0.02, 0.19, 0.14, '#3a3631', { seg: 9 }));
    for (let i = 0; i < 7; i++)
      g.at(1.2 + (i % 4) * 0.2 + (i > 3 ? 0.1 : 0), 0.62 + (i > 3 ? 0.17 : 0), 1.12, g =>
        g.rx(PI / 2).cyl(0.09, 0.09, 0.5, i % 2 ? '#8a6a48' : '#755637', { seg: 7 })
      );
    box(1.5, 0.5, 1.12, 1.1, 0.05, 0.52, '#3a342d');
  },
  jidelni(g, box) {
    // dva kuchyňské komíny a větrací nástavba
    for (const [x, h] of [
      [-4.2, 0.9],
      [-3.4, 0.7]
    ]) {
      g.at(x, H + h / 2 - 0.2, -0.45, g => g.cyl(0.13, 0.13, h, '#2d2a27', { seg: 9 }));
      g.at(x, H + h - 0.14, -0.45, g => g.cyl(0.03, 0.23, 0.13, '#3a3631', { seg: 9 }));
    }
    box(1.2, H + 0.08, 0, 5, 0.3, 0.9, '#7b7c70');
    box(1.2, H + 0.26, 0, 5.2, 0.07, 1.1, '#5d5e55');
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box(-0.9 + i * 0.84, H + 0.08, s * 0.46, 0.5, 0.17, 0.02, '#22211e', 0.02);
  },
  dilna(g, box, on) {
    // prosklený světlík nad ponkem a jeřábek
    for (const s of [-1, 1])
      g.at(0.8, H + 0.12, s * 0.33, g => g.rx(s * 0.6).box(4.6, 0.05, 0.72, on ? '#e0964a' : '#46565c', { j: 0.02, e: on ? 0.16 : 0 }));
    for (let i = 0; i < 7; i++)
      for (const s of [-1, 1]) g.at(-1.5 + i * 0.767, H + 0.14, s * 0.33, g => g.rx(s * 0.6).box(0.05, 0.06, 0.76, '#3b3f3f'));
    box(0.8, H + 0.35, 0, 4.7, 0.06, 0.1, '#3b3f3f');
    g.at(-4.5, H + 0.45, 0, g => g.cyl(0.06, 0.08, 1.1, '#b8782e', { seg: 8 }));
    g.at(-4.5, H + 0.98, 0.7, g => g.rx(0.12).box(0.1, 0.12, 1.9, '#b8782e'));
    box(-4.5, H + 0.62, 1.52, 0.02, 0.55, 0.02, '#22211e', 0);
    box(-4.5, H + 0.3, 1.52, 0.14, 0.16, 0.06, '#4b4742');
  },
  radio(g, box, on) {
    // drát přes celou střechu na čtyřech stožárech a prut s červeným světlem
    for (const x of [-5.2, -1.8, 1.8, 5.2]) {
      for (const z of [-0.5, 0.5]) g.at(x, H + 0.35, z, g => g.cyl(0.03, 0.045, 1, '#8f8f86', { seg: 6 }));
      box(x, H + 0.82, 0, 0.05, 0.05, 1.5, '#8f8f86');
      for (const z of [-0.7, -0.25, 0.25, 0.7]) g.at(x, H + 0.89, z, g => g.cyl(0.035, 0.05, 0.1, '#d9d2bd', { seg: 6 }));
    }
    for (const z of [-0.7, -0.25, 0.25, 0.7]) box(0, H + 0.95, z, 10.4, 0.022, 0.022, '#1d1c1a', 0);
    g.at(3.4, H + 1.35, 0, g => g.cyl(0.02, 0.055, 2.9, '#a8a89c', { seg: 6 }));
    for (const y of [0.7, 1.4, 2]) box(3.4, H + y, 0, 0.7 - y * 0.22, 0.025, 0.025, '#a8a89c', 0);
    g.at(3.4, H + 2.85, 0, g => g.sph(0.07, '#ff3a1c', { seg: 7, e: on ? 2.4 : 0.6 }));
    box(-3.6, H + 0.12, 0, 0.9, 0.3, 0.7, '#59645f');
  },
  lekarsky(g, box) {
    for (const s of [-1, 1])
      for (const x of [-1.05, 1.5]) {
        box(x, 2.44, s * (W + 0.05), 0.96, 0.96, 0.04, '#ece8da', 0.02);
        box(x, 2.44, s * (W + 0.08), 0.72, 0.24, 0.04, '#b8302a', 0.02);
        box(x, 2.44, s * (W + 0.08), 0.24, 0.72, 0.04, '#b8302a', 0.02);
      }
    // a kříž na střeše, ať je vidět i shora
    box(0.2, H + 0.02, 0, 2.2, 0.03, 0.7, '#b8302a', 0.04);
    box(0.2, H + 0.03, 0, 0.7, 0.03, 1.5, '#b8302a', 0.04);
  },
  obranny(g, box) {
    // pláty na bocích se střílnami, pytle na střeše a kulometná věžička
    for (const s of [-1, 1])
      for (const x of [-3.05, 0, 3.05]) {
        box(x, 2.15, s * (W + 0.05), 2.86, 1.72, 0.07, '#535850', 0.1);
        box(x, 2.42, s * (W + 0.09), 0.72, 0.17, 0.02, '#0d0c0b', 0);
        box(x, 2.56, s * (W + 0.1), 0.9, 0.06, 0.05, '#3b3f39');
        for (const a of [-1.3, 1.3]) for (const y of [1.42, 2.15, 2.88]) box(x + a, y, s * (W + 0.095), 0.06, 0.06, 0.03, '#77786c', 0);
      }
    g.at(1.6, H + 0.12, 0, g => g.cyl(0.86, 0.95, 0.42, '#474c45', { seg: 10 }));
    g.at(1.6, H + 0.42, 0, g => g.cyl(0.62, 0.82, 0.24, '#50564d', { seg: 10 }));
    for (const z of [-0.12, 0.12]) g.at(2.7, H + 0.24, z, g => g.rz(PI / 2).cyl(0.035, 0.045, 1.3, '#1d1c1a', { seg: 7 }));
    box(2.4, H + 0.24, 0, 0.3, 0.32, 0.5, '#3b3f39');
    for (let i = 0; i < 9; i++) {
      const a = -2.9 + (i % 5) * 0.5 + (i > 4 ? 0.25 : 0);
      g.at(a, H + 0.1 + (i > 4 ? 0.2 : 0), 0.42, g => g.s(1, 0.55, 0.7).sph(0.29, i % 3 ? '#8a7a58' : '#7a6b4c', { seg: 7, j: 0.12 }));
    }
  },
  salonni(g, box, on) {
    // zlaté lišty, stříšky nad okny a lucerničky u dveří
    for (const s of [-1, 1]) {
      for (const y of [1.2, 3.12]) box(0, y, s * (W + 0.025), VAG_L - 0.2, 0.045, 0.04, '#e0bc62', 0.03, -0.3);
      for (const x of [-4.55, 4.55]) {
        box(x, 2.75, s * (W + 0.12), 0.13, 0.24, 0.13, '#ffcf80', 0, on ? 1.5 : 0.3);
        box(x, 2.9, s * (W + 0.12), 0.19, 0.05, 0.19, '#b8923e');
      }
    }
    box(0, H + 0.07, 0, 9.4, 0.26, 0.8, '#5a1f2a');
    box(0, H + 0.23, 0, 9.6, 0.06, 1, '#b8923e', 0.05);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) box(-4 + i, H + 0.08, s * 0.41, 0.6, 0.14, 0.02, '#ffbe6a', 0, on ? 0.9 : 0.1);
  }
};
/** Lak zvenku je světlejší než tapety uvnitř: v šeru by jinak vozy splynuly. */
const svetlej = (c: string) =>
  '#' +
  [1, 3, 5]
    .map(i =>
      Math.min(235, Math.round(parseInt(c.slice(i, i + 2), 16) * 1.28 + 10))
        .toString(16)
        .padStart(2, '0')
    )
    .join('');
/** Zavřený vůz se středem v x, koly na zemi. */
export function vuzZvenku(g: GB, id: string, x: number, o: { on?: boolean; up?: string[]; i?: number } = {}) {
  const v = VAG[id];
  if (!v) return;
  const s = hash(id + '#' + Math.round(x)) & 1023;
  g.push();
  g.t(x, 0, 0);
  const r0 = g.r;
  g.r = rng(s);
  if (id === 'nakladni') {
    const lak = barvaV(o.up, 'b') && lakVozu(o.up, '', o.i);
    g.push().s(VAG_L / 11.1, 1, 1);
    addProp(g, 'vagon_nakladni', s, { bezKoleji: true, ba: lak || undefined } as object);
    g.pop();
    vybavaVozu(g, o.up, {
      L: VAG_L,
      W: 1.42,
      okna: [],
      telo: lak || '#7d3f2c',
      pruh: '#d2b45a',
      on: !!o.on,
      f: x,
      pas: [1.3, 1.78],
      dv: VAG_L / 2 - 0.4,
      nakl: true
    });
  } else {
    // okna podle toho, kde jsou uvnitř; u dveří a mezi pláty se uhnou
    const okna = [...new Set(v.okna.map(q => Math.max(-4.15, Math.min(4.15, q + 0.5 - VAG_L / 2))))].filter((q, i, L) => !i || q - L[i - 1] > 0.92);
    const telo = lakVozu(o.up, svetlej(v.b[0]), o.i),
      vuz: VuzO = { L: VAG_L, ba: telo, pruh: barvaV(o.up, 'p') ?? v.b[1], okna, txt: TXT[id] || '' };
    addProp(g, 'vagon_osobni', s, { bezKoleji: true, on: !!o.on, vuz } as object);
    NAVIC[id]?.(g, (a, y, z, w, h, d, c, j = 0.05, e = 0) => g.at(a, y, z, g => g.box(w, h, d, c, { j, e })), !!o.on);
    vybavaVozu(g, o.up, { L: VAG_L, W, okna, telo, pruh: v.b[1], on: !!o.on, f: x, pas: [1.2, 1.88], dv: VAG_L / 2 - 0.775 });
  }
  g.r = r0;
  g.pop();
}
/** Celá souprava za lokomotivou, která stojí středem v nule a dívá se doprava. Vrátí, kolik metrů za sebou táhne. */
export function soupravaZa(g: GB, delkaLok: number, vag: string[], o: { on?: boolean; up?: string[] } = {}) {
  vag.forEach((id, i) => vuzZvenku(g, id, -delkaLok / 2 - 0.5 - VAG_L / 2 - i * ROZTEC, { ...o, i }));
  return vag.length * ROZTEC;
}

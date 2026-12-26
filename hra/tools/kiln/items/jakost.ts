// Úroveň výbavy v obrázku předmětu: stejný tvar, jiný materiál. 0 rez, prach a vyšisovaná látka, 1 obyčejný kus (ten je v hlavním atlasu),
// 2 vyleštěný a napuštěný, 3 tmavý s leštěnými hranami, 4 skoro černý se zlatým kováním a lemem.
import * as THREE from 'three';
import type { Mt } from './mat';
type Druh = 'kov' | 'mosaz' | 'drevo' | 'kuze' | 'latka' | 'lak' | 'jine';
const A = new THREE.Color(),
  B = new THREE.Color(),
  H = { h: 0, s: 0, l: 0 };
/** Přimíchá barvu a přidá nebo ubere sytost. */
const mich = (c: string, k: string, t: number, syt = 1) => {
  A.set(c).lerp(B.set(k), t).getHSL(H);
  return '#' + A.setHSL(H.h, Math.min(1, H.s * syt), H.l).getHexString();
};
function druh(m: Mt): Druh {
  A.set(m.c ?? '#888888');
  if ((m.m ?? 0) > 0.55) return A.r - A.b > 0.25 * Math.max(A.r, 0.05) && A.r > 0.12 ? 'mosaz' : 'kov';
  if (m.pat === 2) return 'drevo';
  if (m.b === 2) return 'kuze';
  if (m.b === 3 || (m.sh ?? 0) > 0.08 || ((m.r ?? 0.6) > 0.84 && !m.tex)) return 'latka';
  return (m.w ?? 0) > 0 && (m.wm ?? 1) === 1 ? 'lak' : 'jine';
}
const krat = (v: number | undefined, d: number, k: number) => (v ?? d) * k;
const CIM: Record<number, Record<Druh, (m: Mt, c: string) => Mt>> = {
  0: {
    kov: (m, c) => ({
      c: mich(c, '#6b4a34', 0.42),
      r: Math.min(0.75, krat(m.r, 0.4, 1.6)),
      ru: 0.62,
      d: 0.8,
      w: 0.35,
      wc: '#8d8478',
      wr: 0.55,
      coat: 0
    }),
    mosaz: (m, c) => ({ c: mich(c, '#54492f', 0.6, 0.7), r: 0.58, d: 0.85, w: 0.2 }),
    drevo: (_, c) => ({ c: mich(c, '#8b8170', 0.5, 0.6), c2: '#4b4238', d: 0.85, coat: 0, r: 0.85, w: 0.75, wc: '#b3a78f' }),
    kuze: (_, c) => ({ c: mich(c, '#6f6454', 0.42, 0.7), r: 0.85, d: 0.85, w: 0.5, wc: '#a08c70', coat: 0 }),
    latka: (_, c) => ({ c: mich(c, '#827862', 0.36, 0.55), d: 0.95, va: 0.75, dc: '#2b2116' }),
    lak: (_, c) => ({ c: mich(c, '#7a7060', 0.3, 0.6), w: 0.85, ru: 0.6, d: 0.8, coat: 0.05, r: 0.65 }),
    jine: (_, c) => ({ c: mich(c, '#7d7564', 0.28, 0.7), d: 0.8, coat: 0 })
  },
  2: {
    kov: (m, c) => ({ c: mich(c, '#a9b6be', 0.45), r: krat(m.r, 0.34, 0.6), ru: 0, d: 0.12, sc: 0.1, w: 0, le: 0.6, wc: '#f0f5f8', wr: 0.12 }),
    mosaz: (_, c) => ({ c: mich(c, '#d9a544', 0.5, 1.15), r: 0.16, d: 0.12, w: 0 }),
    drevo: (_, c) => ({ c: mich(c, '#9a4a20', 0.5, 1.15), c2: '#4a1d0c', d: 0.12, coat: 0.7, coatR: 0.14, w: 0 }),
    kuze: (_, c) => ({ c: mich(c, '#7a3d1a', 0.42, 1.2), r: 0.36, d: 0.12, coat: 0.35, coatR: 0.25, w: 0 }),
    latka: (_, c) => ({ c: mich(c, '#2b566f', 0.42, 1.3), d: 0.1, va: 0.15, sh: 0.32, shc: '#bcd3e0', w: 0, le: 0.4, wc: '#aebfc8', wr: 0.4 }),
    lak: (_, c) => ({ c: mich(c, '#2b566f', 0.42, 1.25), ru: 0, d: 0.12, sc: 0.1, coat: 0.7, coatR: 0.1, w: 0, le: 0.6, wc: '#e2eaee', wr: 0.14 }),
    jine: (_, c) => ({ c: mich(c, '#33505f', 0.3, 1.1), d: 0.12, coat: 0.45, coatR: 0.12, w: 0 })
  },
  3: {
    kov: () => ({ c: '#3f3a4c', r: 0.2, ru: 0, d: 0.04, sc: 0.04, w: 0, le: 1.35, wc: '#efe8f8', wr: 0.08, coat: 0.25, coatR: 0.08 }),
    mosaz: () => ({ c: '#dcd6e4', r: 0.1, d: 0.04, w: 0 }),
    drevo: (_, c) => ({ c: mich(c, '#5e1c22', 0.75, 1.1), c2: '#26090e', d: 0.04, coat: 1, coatR: 0.08, w: 0, le: 0.9, wc: '#d9cfe4', wr: 0.12 }),
    kuze: (_, c) => ({ c: mich(c, '#3a1a2a', 0.7), r: 0.3, d: 0.04, coat: 0.5, coatR: 0.18, w: 0, le: 1.2, wc: '#d8cfe2', wr: 0.16 }),
    latka: (_, c) => ({ c: mich(c, '#3d2852', 0.66, 1.15), d: 0.04, va: 0.1, sh: 0.5, shc: '#cda6e4', w: 0, le: 1.2, wc: '#d6c9e4', wr: 0.24 }),
    lak: (_, c) => ({ c: mich(c, '#38264f', 0.7), ru: 0, d: 0.04, sc: 0, coat: 1, coatR: 0.06, w: 0, le: 1.35, wc: '#ece4f6', wr: 0.1 }),
    jine: (_, c) => ({ c: mich(c, '#281f33', 0.55), d: 0.04, coat: 0.8, coatR: 0.08, w: 0, le: 1, wc: '#cfc4dc', wr: 0.16 })
  },
  4: {
    kov: () => ({ c: '#201d1b', r: 0.16, ru: 0, d: 0, sc: 0, w: 0, le: 1.8, wc: '#ffb84a', wr: 0.1, coat: 0.5, coatR: 0.06 }),
    mosaz: () => ({ c: '#f5b644', r: 0.08, d: 0, w: 0 }),
    drevo: () => ({ c: '#33190f', c2: '#0e0604', d: 0, coat: 1, coatR: 0.05, w: 0, le: 1.6, wc: '#f8b045', wr: 0.12 }),
    kuze: () => ({ c: '#1f1613', r: 0.28, d: 0, coat: 0.6, coatR: 0.14, w: 0, le: 1.8, wc: '#f8b045', wr: 0.14 }),
    latka: (_, c) => ({ c: mich(c, '#24201f', 0.8), d: 0, va: 0.08, sh: 0.5, shc: '#e8a850', w: 0, le: 1.8, wc: '#f8b045', wr: 0.18 }),
    lak: () => ({ c: '#1d1c1e', ru: 0, d: 0, sc: 0, coat: 1, coatR: 0.05, w: 0, le: 1.8, wc: '#ffb84a', wr: 0.1 }),
    jine: (_, c) => ({ c: mich(c, '#161417', 0.75), d: 0, coat: 0.9, coatR: 0.06, w: 0, le: 1.6, wc: '#f8b045', wr: 0.14 })
  }
};
/** Přebarví všechny díly předmětu na danou úroveň. Sklo a nálepky nechá být. */
export function jakost(g: THREE.Object3D, q: number) {
  const D = CIM[q],
    ma = new Map<any, any>();
  if (!D) return;
  g.traverse(o => {
    const m = (o as any).material as Mt | undefined;
    if (!m || (m.t ?? 0) > 0.2 || m.e) return;
    let n = ma.get(m);
    if (!n) ma.set(m, (n = { ...m, ...D[druh(m)](m, m.c ?? '#888888') }));
    (o as any).material = n;
  });
}

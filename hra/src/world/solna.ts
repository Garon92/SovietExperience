// Solná kůra u solivaru: bílé pláty popraskané do mnohoúhelníků, u vody narůžovělé. Dá se po nich chodit v zimě i v létě.
import { GB } from '../render/geo';
import { hash, rng } from '../core/rng';
import type { Estate } from './estate';
import type { V3 } from '../render/geo';
/** poloměr jednoho plátu */
const R = 1.05,
  KROK_X = R * Math.sqrt(3),
  KROK_Z = R * 1.5;
/** Je tady solná kůra? */
export const naSoli = (E: Pick<Estate, 'sul'>, x: number, z: number) => !!E.sul?.some(q => x >= q[0] && x < q[2] && z >= q[1] && z < q[3]);
const posun = (x: number, z: number): [number, number] => {
  const h = hash(`sul${Math.round(x * 20)}:${Math.round(z * 20)}`);
  return [x + ((h % 101) / 100 - 0.5) * 0.95, z + (((h >>> 8) % 101) / 100 - 0.5) * 0.95];
};
const mix = (a: number[], b: number[], k: number) =>
  '#' +
  a
    .map((v, i) =>
      Math.round(v + (b[i] - v) * Math.min(1, Math.max(0, k)))
        .toString(16)
        .padStart(2, '0')
    )
    .join('');
const BILA = [226, 221, 208],
  SEDA = [184, 175, 156],
  RUZOVA = [214, 170, 160];
export function solnaKura(E: Estate): GB | null {
  if (!E.sul?.length) return null;
  const g = new GB(E.seed ^ 0x5a1),
    r = rng(E.seed ^ 0x5a2);
  for (const [x0, z0, x1, z1] of E.sul)
    for (let j = 0, z = z0 + R * 0.6; z < z1; z += KROK_Z, j++)
      for (let x = x0 + (j % 2 ? KROK_X / 2 : 0); x < x1 + 0.6; x += KROK_X) {
        // na břehu se kůra drolí do ztracena, u vody drží
        const kraj = Math.min(x1 - x, z - z0 + 0.8, z1 - z + 0.8);
        const mez = 5.5,
          dr = Math.max(0, 1 - kraj / mez);
        if (r.ch(dr ** 1.5)) continue;
        const u = Math.min(1, (x - x0) / 9),
          c = mix(BILA, u < 1 ? RUZOVA : SEDA, u < 1 ? (1 - u) * 0.75 + r.f(-0.1, 0.1) : r.f(0, 0.55)),
          hrana = mix(BILA, [246, 243, 236], r.f(0.2, 1)),
          h = r.f(0.04, 0.085) * (1 - dr * 0.6),
          // čím dál od vody, tím menší úlomky
          m = 1 - dr * r.f(0.15, 0.6),
          S: V3 = [x, 0.035, z],
          P = [0, 1, 2, 3, 4, 5].map(i => posun(x + Math.sin((i * Math.PI) / 3) * R, z + Math.cos((i * Math.PI) / 3) * R)),
          bod = (i: number, k: number, y: number): V3 => [x + (P[i % 6][0] - x) * k * m, y, z + (P[i % 6][1] - z) * k * m];
        for (let i = 0; i < 6; i++) {
          g.quad(bod(i, 0.99, 0.012), bod(i + 1, 0.99, 0.012), bod(i + 1, 0.93, h), bod(i, 0.93, h), hrana, {}, [0.7, 0.7, 1, 1]);
          g.quad(bod(i, 0.93, h), bod(i + 1, 0.93, h), bod(i + 1, 0.84, 0.035), bod(i, 0.84, 0.035), hrana, {}, [1, 1, 0.94, 0.94]);
          g.tri(bod(i, 0.84, 0.035), bod(i + 1, 0.84, 0.035), S, c);
        }
      }
  return g;
}

// Mříž místo zdi: čelo cely a zbrojnice do chodby. Je skrz ni vidět, ale projde se jen dveřmi.
import type { GB } from '../render/geo';
import type { RT } from './plan';
const ZA = new Set<string>(['cela', 'zbrojnice']),
  OCEL = '#7f8d86',
  KRIDLO = '#93a199',
  PRAH = '#6a665a',
  ZAMEK = '#7a6a4a',
  /** prutů na metr: z pohledu shora se zdánlivě zhustí, hustší mříž by lidi v cele schovala */ N = 6;
/** Přímo před hráčem se pruty rozestoupí, ať je na něj v cele vidět. */
export const ROZESTUP = {
  frag: '{ vec3 d=vWp-uP; float t=dot(d,uViewDir),r=length(d-uViewDir*t); if(t>.15&&vWp.y>uP.y-.7&&smoothstep(.4,1.05,r)<=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard; }'
};
/** Dělí tyhle dvě místnosti mříž? */
export const zaMrizi = (a?: RT, b?: RT): boolean => !!a && !!b && ((ZA.has(a) && /^chodba/.test(b)) || (ZA.has(b) && /^chodba/.test(a)));
const prut = (g: GB, x: number, y0: number, y1: number, z: number, R = 0.014, c = OCEL) =>
  g.tube(
    [
      [x, y0, z],
      [x, y1, z]
    ],
    R,
    c,
    { seg: 6 }
  );
/** Jeden metr mříže. `vlevo` a `vpravo` říkají, jestli vedle běží dál; `dvere` nechá průchod a mříž je jen nad ním. */
export function kresliMriz(g: GB, z: number, H: number, dvere: boolean, vlevo: boolean, vpravo: boolean, m: number) {
  const hr = (x0: number, x1: number, y: number, h: number, d: number, c: string) =>
      g.at((x0 + x1) / 2, y, z, g => g.box(x1 - x0, h, d, c, { j: 0.05 })),
    sloup = (x: number) => g.at(x, 0, z, g => g.box(0.06, H - 0.1, 0.08, OCEL, { ao: 0.25, j: 0.05 }));
  hr(0, 1, H - 0.1, 0.1, 0.1, OCEL);
  if (dvere) {
    sloup(0.03);
    sloup(0.97);
    hr(0, 1, 2.06, 0.08, 0.1, OCEL);
    for (let i = 1; i < N; i++) prut(g, i / N, 2.12, H - 0.1, z);
    return;
  }
  hr(0, 1, 0, 0.07, 0.15, PRAH);
  // vedle dveří stojí jejich vlastní sloupek, v dlouhé mříži je sloupek každé dva metry
  if (!vlevo || !(m & 1)) sloup(vlevo ? 0 : 0.04);
  if (!vpravo) sloup(0.96);
  for (let i = 0; i < N; i++) if (i || (vlevo && m & 1)) prut(g, i / N, 0.06, H - 0.1, z);
  for (const y of [0.42, 1.28, 2.06]) hr(0, 1, y, 0.04, 0.03, OCEL);
}
/** Mřížové dveře: rám, pruty, plech se zámkem a podávacím okénkem. Střed dole je v nule. */
export function mrizoveKridlo(g: GB, seed: number) {
  const b = (x: number, y: number, w: number, h: number, d: number, c: string, z = 0) => g.at(x, y, z, g => g.box(w, h, d, c, { j: 0.05 }));
  for (const x of [-0.4, 0.4]) b(x, 0.02, 0.055, 2, 0.05, KRIDLO);
  for (const y of [0.02, 0.84, 1.3, 1.97]) b(0, y, 0.8, 0.055, 0.045, KRIDLO);
  for (let i = 1; i < 5; i++) {
    const x = -0.4 + (i * 0.8) / 5;
    prut(g, x, 0.06, 0.86, 0, 0.014, KRIDLO);
    prut(g, x, 1.34, 1.99, 0, 0.014, KRIDLO);
  }
  b(0, 0.88, 0.76, 0.43, 0.035, KRIDLO);
  b(-0.06, 1.03, 0.3, 0.16, 0.045, '#33393a');
  b(-0.06, 1, 0.34, 0.025, 0.1, '#6a7470');
  b(0.3, 0.94, 0.16, 0.27, 0.1, ZAMEK);
  b(0.3, 1.05, 0.05, 0.06, 0.112, '#0f0d0c');
  // číslo cely
  b(-0.27, 1.16, 0.12, 0.08, 0.042, seed & 1 ? '#d8d2ba' : '#cfc7a8');
  for (const y of [0.4, 1.66]) b(-0.43, y, 0.05, 0.16, 0.07, '#3a4240');
}
/** Okno cely: v zárubni pruty, žádný závěs. */
export function mrizoveOkno(g: GB, z: number) {
  for (let i = 1; i < 7; i++) prut(g, i / 7, 0.88, 2.32, z - 0.03, 0.016, '#4a524f');
  g.at(0.5, 1.58, z - 0.03, g => g.box(1, 0.04, 0.03, '#4a524f'));
}

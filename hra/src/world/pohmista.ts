// Dominanty měst: co je na pohlednici, musí v tom městě opravdu stát, a tady se pozná, odkud je na to nejlíp vidět.
import { Vector3 } from 'three';
import { FH, type Bld } from './panelak';
import type { Estate } from './estate';
import { POHLEDY, type Pohled } from '../data/pohlednice';
import { PROPS, type PropKind } from './props';
import { najdiMisto, pridej, stred } from './pridane';
export interface Zaber {
  x: number;
  y: number;
  z: number;
  /** šířka záběru v metrech */ w: number;
  /** jaká část té věci je schovaná za domy, 0 až 1 */ kryto: number;
}
/** Poměr stran pohlednice. */
export const POMER = 1.5;
/** Kam kouká kamera hry: od ní k zemi je to opačný směr. */
const DIR = new Vector3(1, 0.92, 1).normalize(),
  PRAVO = new Vector3(1, 0, -1).normalize(),
  NAHORU = new Vector3().crossVectors(DIR, PRAVO).normalize();
export const rozmer = (b: Bld) => ({ w: b.dir ? b.D : b.L, d: b.dir ? b.L : b.D, h: (b.floors + 0.6) * FH });
/** Kolik z devíti bodů té věci zakrývají domy, které stojí mezi ní a kamerou. */
function kryje(E: Estate, x: number, z: number, w: number, h: number, sam?: Bld): number {
  let n = 0;
  for (const a of [-0.35, 0, 0.35])
    for (const v of [0.15, 0.5, 0.85]) {
      const px = x + a * w,
        pz = z - a * w,
        py = h * v;
      if (
        E.blds.some(b => {
          if (b === sam) return false;
          const q = rozmer(b);
          // paprsek ke kameře proti kvádru domu
          let t0 = 0,
            t1 = 200;
          for (const [o, s, lo, hi] of [
            [px, DIR.x, b.x, b.x + q.w],
            [py, DIR.y, 0, q.h],
            [pz, DIR.z, b.z, b.z + q.d]
          ]) {
            t0 = Math.max(t0, (lo - o) / s);
            t1 = Math.min(t1, (hi - o) / s);
          }
          return t1 > t0;
        })
      )
        n++;
    }
  return n / 9;
}
/** Střed záběru v tomhle městě, nebo nic, když tu ta věc nestojí. Z několika stejných vybere tu, na kterou je nejlíp vidět. */
export function zaber(E: Estate, p: Pohled): Zaber | null {
  const L: Zaber[] = [],
    kraj = (x: number, z: number) => Math.max(0, 14 - Math.min(x, z, E.w - x, E.h - z)) / 40;
  for (const na of p.na.split('|')) {
    if (na[0] === '#')
      for (const b of E.blds) {
        if (b.kind !== na.slice(1)) continue;
        const { w, d, h } = rozmer(b),
          x = b.x + w / 2,
          z = b.z + d / 2;
        L.push({ x, y: Math.min(h * 0.42, 9), z: z + 1, w: Math.max(p.w * 0.92, Math.max(w, d) * 1.1), kryto: kryje(E, x, z, Math.min(w, d), h, b) });
      }
    else
      for (const q of E.props) {
        if (q.k !== na || (q.off && !/vrak/.test(q.k))) continue;
        const h = PROPS[q.k]?.h || 2;
        L.push({ x: q.x, y: Math.min(h * 0.4, 8), z: q.z, w: p.w * 0.9, kryto: kryje(E, q.x, q.z, Math.min(PROPS[q.k]?.w || 2, 8), h) });
      }
    if (L.length) break;
  }
  return L.sort((a, b) => a.kryto + kraj(a.x, a.z) - b.kryto - kraj(b.x, b.z))[0] || null;
}
/** Co je na pohlednicích z tohohle města a generátor to do něj nedal. Domy postavit neumíme, ty si pohlednice vybírají jen tam, kde stojí vždycky. */
export const chybiDominanty = (E: Estate, m: string) =>
  POHLEDY.filter(p => p.m === m && p.na[0] !== '#' && !E.props.some(q => q.k === p.na && !q.off)).map(p => p.na as PropKind);
/** Přidá dominantu na volné místo blízko středu, odkud na ni je vidět. `jako` = letní podoba téhož města, ať stojí v zimě i v létě stejně. */
export function dominanty(E: Estate, m: string, prvni: boolean, jako?: () => Estate) {
  const CH = chybiDominanty(E, m);
  if (!CH.length) return;
  const J = jako?.(),
    [sx, sz] = stred(E),
    doma = E.blds[E.home?.b],
    dvur = (x: number, z: number) => prvni && !!doma && Math.hypot(x - doma.x - 10, z - doma.z - 10) < 48;
  for (const k of CH) {
    const v = J?.props.find(q => q.k === k),
      h = PROPS[k].h,
      s = Math.min(PROPS[k].w, 8),
      q: [number, number] | null = v
        ? [v.x, v.z]
        : najdiMisto(E, k, sx, sz, { max: 95, vyhni: (x, z) => dvur(x, z) || kryje(E, x, z, s, h) > 0.2 }) ||
          najdiMisto(E, k, sx, sz, { max: 130, vyhni: dvur }) ||
          najdiMisto(E, k, sx, sz, { max: 200 });
    if (!q) continue;
    // drobnosti, které by z ní trčely
    for (const p of E.props) if (!PROPS[p.k]?.solid && Math.abs(p.x - q[0]) < PROPS[k].w / 2 && Math.abs(p.z - q[1]) < PROPS[k].d / 2) p.off = true;
    pridej(E, k, q[0], q[1]);
  }
}
/** Vejde se kvádr do záběru? Okraj navíc je na stíny. */
export function vidi(Z: Zaber, x: number, z: number, w: number, d: number, h: number, okraj: number) {
  let a0 = 1e9,
    a1 = -1e9,
    b0 = 1e9,
    b1 = -1e9;
  for (const X of [x, x + w])
    for (const Y of [0, h])
      for (const V of [z, z + d]) {
        const a = (X - Z.x) * PRAVO.x + (V - Z.z) * PRAVO.z,
          b = (X - Z.x) * NAHORU.x + (Y - Z.y) * NAHORU.y + (V - Z.z) * NAHORU.z;
        a0 = Math.min(a0, a);
        a1 = Math.max(a1, a);
        b0 = Math.min(b0, b);
        b1 = Math.max(b1, b);
      }
  const A = Z.w / 2 + okraj,
    B = Z.w / POMER / 2 + okraj;
  return a1 > -A && a0 < A && b1 > -B && b0 < B;
}

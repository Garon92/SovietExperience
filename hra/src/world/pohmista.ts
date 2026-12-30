// Dominanty měst: co je na pohlednici, musí v tom městě opravdu stát, a tady se pozná, odkud je na to nejlíp vidět.
import { Vector3 } from 'three';
import { FH, type Bld } from './panelak';
import type { Estate } from './estate';
import { POHLEDY, type Pohled } from '../data/pohlednice';
import { PROPS, type PropKind } from './props';
import { dlazdiceKrateru, najdiMisto, pridej, stred, uvolni } from './pridane';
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
/** Co bez vody nedává smysl. */
const U_VODY = /^(hraz|ponorka)$/;
/** Jak daleko je odsud k nejbližší vodě. */
export const kVode = (E: Estate, x: number, z: number) =>
  Math.min(999, ...(E.voda || []).map(q => Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - z, 0, z - q[3]))));
/** Stojí tu ta věc tak, že není co fotit: celá schovaná za domem, nebo přehrada na trávníku? */
const spatne = (E: Estate, q: { k: PropKind; x: number; z: number }) =>
  kryje(E, q.x, q.z, Math.min(PROPS[q.k].w, 8), PROPS[q.k].h) > 0.7 || (U_VODY.test(q.k) && kVode(E, q.x, q.z) > 14);
/** Kolik místa chce přehrada: nádrž, hráz a pod ní tůň. */
const NADRZ: [number, number] = [20, 19],
  /** co kvůli vodě ustoupí */ USTOUPI =
    /^(smrk|briza|topol|borovice|cypris|saxaul|ker|krovi|parez|lavicka|sut|barel|kamen|panel_lezi|vrak|snehulak|popelnice|kontejner|budka|autobus|pneu|krabice|cihly|prkna)/;
/** Napustí nádrž nad hrází a tůň pod ní; [X, Z] je levý horní roh. Vrací střed hráze. */
function nadrz(E: Estate, X: number, Z: number): [number, number] {
  E.nadrz = [X, Z];
  // díry po bombách voda zalila
  E.kratery = E.kratery?.filter(q => {
    if (q[0] + q[2] * 2 < X || q[0] - q[2] * 2 > X + NADRZ[0] || q[1] + q[2] * 2 < Z || q[1] - q[2] * 2 > Z + NADRZ[1]) return true;
    for (const i of dlazdiceKrateru(E, q)) E.lvl.solid[i] = E.lvl.low[i] = 0;
    return false;
  });
  for (const [a, b, c, d] of [
    [X + 1, Z + 1, X + 19, Z + 6],
    [X + 3, Z + 11, X + 17, Z + 18]
  ] as [number, number, number, number][]) {
    (E.voda ||= []).push([a, b, c, d]);
    for (const p of E.props) if (!p.off && p.x > a - 1 && p.x < c + 1 && p.z > b - 1 && p.z < d + 1) uvolni(E, p);
    if (!E.led) for (let z = b; z < d; z++) for (let x = a; x < c; x++) E.lvl.solid[E.lvl.i(x, z)] = E.lvl.low[E.lvl.i(x, z)] = 1;
    E.splat.rect(a - 2.5, b - 2.5, c + 2.5, d + 2.5, 1, 170, 1.4);
  }
  return [X + 10, Z + 8.5];
}
/** Přidá dominantu na volné místo blízko středu, odkud na ni je vidět. `jako` = letní podoba téhož města, ať stojí v zimě i v létě stejně. */
export function dominanty(E: Estate, m: string, prvni: boolean, jako?: () => Estate) {
  const CH = chybiDominanty(E, m),
    presun = new Map<PropKind, typeof E.props>();
  // co generátor postavil, ale není to vidět, najde si lepší místo
  for (const p of POHLEDY) {
    if (p.m !== m || p.na[0] === '#') continue;
    const L = E.props.filter(q => q.k === p.na && !q.off);
    if (L.length && L.every(q => spatne(E, q))) (CH.push(p.na as PropKind), presun.set(p.na as PropKind, L));
  }
  if (!CH.length) return;
  const J = jako?.(),
    [sx, sz] = stred(E),
    doma = E.blds[E.home?.b],
    dvur = (x: number, z: number) => prvni && !!doma && Math.hypot(x - doma.x - 10, z - doma.z - 10) < 48;
  for (const k of CH) {
    const v = J?.props.find(q => q.k === k && !q.off),
      h = PROPS[k].h,
      s = Math.min(PROPS[k].w, 8),
      stare = presun.get(k),
      q: [number, number] | null = v
        ? J!.nadrz && k === 'hraz'
          ? nadrz(E, ...J!.nadrz)
          : [v.x, v.z]
        : U_VODY.test(k)
          ? uVody(E, k, dvur)
          : najdiMisto(E, k, sx, sz, { max: 95, vyhni: (x, z) => dvur(x, z) || kryje(E, x, z, s, h) > 0.2 }) ||
            najdiMisto(E, k, sx, sz, { max: 130, vyhni: dvur }) ||
            najdiMisto(E, k, sx, sz, { max: 200 });
    if (!q || (stare && !v && spatne(E, { k, x: q[0], z: q[1] }))) continue;
    for (const p of stare || []) uvolni(E, p);
    if (U_VODY.test(k)) {
      const { w, d } = PROPS[k];
      for (const p of E.props) if (!p.off && USTOUPI.test(p.k) && Math.abs(p.x - q[0]) < w / 2 + 1 && Math.abs(p.z - q[1]) < d / 2 + 1) uvolni(E, p);
    }
    // drobnosti, které by z ní trčely
    for (const p of E.props) if (!PROPS[p.k]?.solid && Math.abs(p.x - q[0]) < PROPS[k].w / 2 && Math.abs(p.z - q[1]) < PROPS[k].d / 2) p.off = true;
    pridej(E, k, q[0], q[1]);
  }
}
/** Místo na břehu; pro přehradu, když tu žádná voda není, se nádrž napustí. */
function uVody(E: Estate, k: PropKind, dvur: (x: number, z: number) => boolean): [number, number] | null {
  const { w, h } = PROPS[k],
    [sx, sz] = stred(E),
    blizko = (x: number, z: number) => dvur(x, z) || kVode(E, x, z) > 13 || kryje(E, x, z, Math.min(w, 8), h) > 0.35;
  for (const v of E.voda || []) {
    const c = (a: number, b: number, s: number) => Math.min(Math.max(s, a), b),
      q = najdiMisto(E, k, c(v[0], v[2], sx), c(v[1], v[3], sz), { max: 70, ustoupi: USTOUPI, vyhni: blizko });
    if (q) return q;
  }
  if (k !== 'hraz') return najdiMisto(E, k, sx, sz, { max: 200, vyhni: dvur });
  const zakryta = (x: number, z: number) => dvur(x, z) || kryje(E, x, z - 1, 8, h) > 0.35,
    q =
      najdiMisto(E, k, sx, sz, { max: 200, rozmer: NADRZ, ustoupi: USTOUPI, vyhni: zakryta }) ||
      najdiMisto(E, k, sx, sz, { max: 200, rozmer: NADRZ, ustoupi: USTOUPI, vyhni: dvur });
  return q ? nadrz(E, q[0] - NADRZ[0] / 2, q[1] - NADRZ[1] / 2) : najdiMisto(E, k, sx, sz, { max: 200, vyhni: dvur });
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

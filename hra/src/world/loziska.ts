// Ložiska: kromě hald u domova leží po městě ještě pár větších. Nejbližší je chudé, čím dál od domova, tím bohatší.
// Leží vždycky na dostřel od nějakého vchodu: kdo ho ovládne, může u ložiska stavět.
import { vTrati } from './trat-mesta';
import { naMekkem } from './stavitel';
import type { City } from '../core/state';
import type { Estate, HaldaDruh, Entry } from './estate';
import type { P2 } from './level';
import { LOZISKA } from '../data/vyroba';
import { rng } from '../core/rng';
type L4 = [string, number, number, number];
const kryje = (R: [number, number, number, number][] | undefined, a: number, b: number, c: number, d: number) =>
  (R || []).some(q => a < q[2] && c > q[0] && b < q[3] && d > q[1]);
/** Volné místo 3×3 s metrem kolem, co nejblíž bodu; dál od dveří, silnic, vody a jiných hald. */
function misto(E: Estate, c: City, x0: number, z0: number, od: number, max: number, jina: L4[]): P2 | null {
  const L = E.lvl,
    stoji = new Set<number>();
  for (const b of c.yard?.b || []) stoji.add(b.z * 1000 + b.x);
  for (const k of c.yard?.tr || []) stoji.add(k);
  for (const m of c.yard?.m || []) for (let i = -1; i < 4; i++) for (let j = -1; j < 4; j++) stoji.add((m.z + j) * 1000 + m.x + i);
  const jde = (x: number, z: number) => {
    const a = x - 1,
      b = z - 1,
      d = x + 4,
      e = z + 4;
    if (a < 2 || b < 2 || d > E.w - 2 || e > E.h - 2) return false;
    if (kryje(E.roads, a, b, d, e) || kryje(E.voda, a, b, d, e) || kryje(E.koleje, a - 1, b - 1, d + 1, e + 1) || vTrati(E, a, b, d, e)) return false;
    for (let j = b; j < e; j++) for (let i = a; i < d; i++) if (L.solid[L.i(i, j)] || stoji.has(j * 1000 + i)) return false;
    if (E.entries.some(q => Math.abs(q.out[0] - x - 1) < 5 && Math.abs(q.out[1] - z - 1) < 5)) return false;
    if (naMekkem(E, x, z, x + 3, z + 3)) return false;
    if (E.heaps.some(q => Math.hypot(q.x - x, q.z - z) < 8) || jina.some(q => Math.hypot(q[1] - x, q[2] - z) < 9)) return false;
    return !E.spots.some(q => q.x > x - 3 && q.x < x + 6 && q.z > z - 3 && q.z < z + 6);
  };
  for (let r = od; r < max; r++)
    for (let i = 0; i < r * 5; i++) {
      const a = (i / (r * 5)) * Math.PI * 2 + r * 0.7,
        x = Math.round(x0 + Math.cos(a) * r) - 1,
        z = Math.round(z0 + Math.sin(a) * r) - 1;
      if (jde(x, z)) return [x, z];
    }
  return null;
}
/** Najde městu ložiska, jednou provždy. */
export function najdiLoziska(c: City, E: Estate): L4[] {
  const D = LOZISKA[c.kraj || 'sever'] || LOZISKA.sever,
    r = rng((c.seed ^ 0x10f15) >>> 0),
    dom = c.base.b >= 0 ? c.base : E.home,
    e0 = E.entries.find(e => e.b === dom?.b && e.sec === dom?.sec),
    [hx, hz] = e0?.out || [E.w / 2, E.h / 2],
    dal = (e: Entry) => Math.hypot(e.out[0] - hx, e.out[1] - hz),
    V = E.entries.filter(e => e !== e0 && dal(e) > 30).sort((a, b) => dal(a) - dal(b)),
    kolik = Math.min(4, Math.max(E.entries.length > 2 ? 1 : 0, Math.round(V.length / 3))),
    o: L4[] = [];
  // doma leží to, čím je kraj známý, ale chudé
  const p = misto(E, c, hx, hz, 13, 29, o);
  if (p) o.push([D[0], p[0], p[1], 1]);
  for (let i = 0; i < kolik; i++) {
    const od = Math.floor((i / kolik) * V.length),
      po = Math.max(od + 1, Math.floor(((i + 1) / kolik) * V.length)),
      q = i + 1 >= kolik && kolik > 1 ? 3 : 2;
    for (let t = 0; t < 6; t++) {
      const e = V[Math.min(V.length - 1, od + Math.floor(r() * (po - od)))],
        m = e && misto(E, c, e.out[0], e.out[1], 7, 18, o);
      if (!m) continue;
      o.push([D[(i + 1) % D.length], m[0], m[1], q]);
      break;
    }
  }
  return o;
}
/** Kde žijí lidé a nikdy nebylo letiště, tam vrak někdo přetáhl k domu a udělal si z něj dílnu. */
const dilna = (E: Estate) =>
  E.blds.length > 0 && E.blds.length < 14 && !E.props.some(p => /letadl|letoun|vrtuln/.test(p.k)) && !E.blds.some(b => b.kind === 'hangar');
/** Položí ložiska do postaveného města. */
export function polozLoziska(c: City, E: Estate) {
  c.loz ||= najdiLoziska(c, E);
  const L = E.lvl;
  for (const [k, x, z, q] of c.loz) {
    if (x < 1 || z < 1 || x + 4 > E.w || z + 4 > E.h) continue;
    E.heaps.push({ k: k as HaldaDruh, x, z, q, ...(k === 'halda_letadla' && dilna(E) && { dil: 1 as const }) });
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 3; i++) {
        L.solid[L.i(x + i, z + j)] = 1;
        L.low[L.i(x + i, z + j)] = 1;
      }
    E.splat.blob(x + 1.5, z + 1.5, 3.6, 1, 235);
  }
}

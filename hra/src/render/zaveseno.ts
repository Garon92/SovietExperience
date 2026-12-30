// Co má postava na sobě pověšené: záložní zbraň na zádech nebo u boku, síťovka a lampa.
// Stejně jako actors2.ts: na nejvyšší úrovni jen funkce a typy, hodnoty z actors.ts se smí číst až za běhu.
import * as THREE from 'three';
import { clamp, lerp } from '../core/rng';
import { CUT, LATKY, SB, V3, tone, type Hand, type Look } from './actors';
import type { Zbr } from './zbrane';
const { PI, sin, cos, max } = Math;

export interface Visi {
  k: string;
  kost: 'hrud' | 'boky';
  b: (g: SB) => void;
  p: [number, number, number];
  q?: THREE.Quaternion;
  /** houpe se při chůzi: o kolik */ houpe?: number;
}
export type Zaloha = { h: Hand; zb?: Zbr };
export type Svitidlo = { k: 'baterka' | 'petrolejka'; on?: boolean };
/** Poloviční šířka (1) a hloubka (2) oblečeného těla ve výšce y. */
function trup(l: Look, y: number, k: 1 | 2): number {
  const C = CUT[l.body as keyof typeof CUT] || CUT.vatnik,
    R = C.rows;
  let v = R[R.length - 1][k];
  if (y <= R[0][0]) v = y < R[0][0] - 0.02 ? [0, 0.15, 0.115][k] : R[0][k];
  else
    for (let i = 1; i < R.length; i++)
      if (y <= R[i][0]) {
        v = lerp(R[i - 1][k], R[i][k], (y - R[i - 1][0]) / (R[i][0] - R[i - 1][0]));
        break;
      }
  return v * (1 + max(0, l.fat || 0) * 0.35) + max(0, C.b);
}
const osy = (x: THREE.Vector3, y: THREE.Vector3) => {
  const z = V3().crossVectors(x, y);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
};
/** Kam patří zbraň, kterou postava zrovna nedrží. `B` = rozměry modelu v ruce. */
export function zalohaNa(l: Look, B: THREE.Box3): Omit<Visi, 'k' | 'b'> & { pouzdro?: number } {
  const r = B.getSize(V3()),
    s = B.getCenter(V3()),
    podelZ = r.z > r.y,
    dl = max(r.y, r.z),
    // d = kam míří hlaveň nebo hlavice, n = kam míří bok zbraně
    poloz = (d: THREE.Vector3, n: THREE.Vector3, na: THREE.Vector3) => {
      const q = podelZ ? osy(n, V3().crossVectors(d, n)) : osy(n, d),
        c = s.clone().applyQuaternion(q);
      return { p: [na.x - c.x, na.y - c.y, na.z - c.z] as [number, number, number], q };
    };
  if (dl < 0.46)
    return {
      kost: 'boky',
      houpe: 0.05,
      pouzdro: dl,
      ...poloz(V3(0, -1, -0.12).normalize(), V3(-1, 0, 0), V3(-(trup(l, 0.86, 1) + r.x / 2 + 0.012), 0.87, 0.01))
    };
  if (l.pack === 'krosna' || l.pack === true)
    // na batohu visí po straně, ať nezakrývá záda
    return {
      kost: 'hrud',
      ...poloz(V3(-0.07, 1, -0.05).normalize(), V3(-1, 0, 0), V3(l.pack === true ? -0.232 : -0.262, l.pack === true ? 1.16 : 1.24, -0.27))
    };
  return { kost: 'hrud', ...poloz(V3(0.52, 1, 0).normalize(), V3(0, 0, -1), V3(0.01, 1.17, -(trup(l, 1.03, 2) + r.x / 2 + 0.012))) };
}
/** Kožené pouzdro na krátkou zbraň; stojí ve stejné soustavě jako sama zbraň. */
export function pouzdro(g: SB, B: THREE.Box3) {
  const r = B.getSize(V3()),
    s = B.getCenter(V3()),
    podelZ = r.z > r.y,
    dl = max(r.y, r.z),
    o = podelZ ? B.max.z : B.max.y,
    x = r.x + 0.012,
    h = dl * 0.62;
  g.part(LATKY.LE, 0, g =>
    podelZ
      ? g.at(s.x, B.max.y - 0.062, o - h / 2 + 0.006, g => g.box(x, 0.07, h, '#4a3220'))
      : g.at(s.x, o - h + 0.006, s.z, g => g.box(x, h, r.z + 0.012, '#4a3220'))
  );
}
/** Řemen přes prsa, aby bylo i zepředu vidět, že na zádech něco visí. */
export function remen(l: Look): Visi {
  const z1 = trup(l, 1.03, 2) + 0.016 + (l.vest ? 0.045 : 0),
    b: [number, number, number][] = [
      [0.1, 1.462, -0.05],
      [0.112, 1.472, 0.03],
      [0.09, 1.4, z1 * 0.8],
      [0.02, 1.24, z1 + 0.006],
      [-0.09, 1.09, z1 - 0.008],
      [-0.175, 0.985, z1 * 0.42],
      [-0.2, 0.96, -0.02]
    ];
  return {
    k: 'remen|' + z1.toFixed(3),
    kost: 'hrud',
    p: [0, 0, 0],
    b: g => {
      const K = new THREE.CatmullRomCurve3(b.map(p => V3(...p)));
      g.rope(
        (v, o) => void K.getPoint(clamp(v), o),
        () => [0.004, 0.015],
        (v, p, o) => o.set(p.x * 0.6, 0.25, max(0.05, p.z)),
        { nu: 4, nv: 14, m: LATKY.LE, w: 0, c: tone('#57402a', 0.16, 20) }
      );
    }
  };
}
/** Avoska: vytahaná síťka, ve které je vidět, co v ní je. */
export function sitovka(l: Look): Visi {
  const H = 0.27,
    prof = (v: number) => 0.024 + 0.078 * Math.pow(sin(clamp(v * 0.93 + 0.05) * PI), 0.75);
  return {
    k: 'avoska',
    kost: 'boky',
    houpe: 0.16,
    p: [trup(l, 0.86, 1) + 0.07, 0.99, -0.045],
    b: g => {
      // ucha k opasku
      for (const q of [-1, 1])
        g.part(LATKY.WO, 0, g =>
          g.tube(
            [
              [-0.03, 0.02, q * 0.004],
              [0, -0.06, q * 0.02],
              [0, -0.13, q * 0.028]
            ],
            0.004,
            '#b8a77c',
            { seg: 4 }
          )
        );
      // uzlíky oběma směry kolem dokola
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++)
          g.rope(
            (v, o) => {
              const a = (i / 7) * 2 * PI + s * v * 1.9,
                R = prof(v);
              o.set(cos(a) * R * 0.72, -0.12 - v * H, sin(a) * R);
            },
            () => [0.0026, 0.0026],
            (v, p, o) => o.set(p.x, 0, p.z),
            { nu: 3, nv: 9, m: LATKY.WO, w: 0, c: '#c9b98e' }
          );
      // bochník, krabička čaje a láhev
      g.part(LATKY.WO, 0, g => {
        g.at(0.006, -0.315, 0.028, g => g.sph(0.05, '#8a5a2e', { seg: 8 }));
        g.at(-0.008, -0.31, -0.045, g => g.box(0.055, 0.085, 0.05, '#2f6b52', {}), 0.3);
        g.at(-0.008, -0.262, -0.045, g => g.box(0.057, 0.018, 0.052, '#d8b24a', {}), 0.3);
      });
      g.part(LATKY.GL, 0, g => g.at(0.02, -0.36, -0.008, g => g.cyl(0.013, 0.026, 0.19, '#4d6b4a', { seg: 7, bottom: true })));
    }
  };
}
/** Plochá vojenská baterka na knoflíku, nebo petrolejka u pasu. Svítí, jen když je opravdu rozsvícená. */
export function svitidlo(l: Look, d: Svitidlo): Visi {
  const na = d.on ? 1 : 0;
  if (d.k === 'baterka')
    return {
      k: 'baterka|' + na,
      kost: 'hrud',
      p: [0.082, 1.2, trup(l, 1.03, 2) + 0.018 + (l.vest ? 0.05 : 0) - (l.female ? 0.004 : 0)],
      b: g => {
        g.part(LATKY.ME, 0, g => {
          g.box(0.062, 0.1, 0.028, '#5a614a');
          g.at(0, 0.098, 0, g => g.box(0.05, 0.012, 0.02, '#3a3e31'));
          g.at(0, 0.022, 0.014, g => g.box(0.02, 0.01, 0.006, '#8f8d80'));
        });
        g.push()
          .t(0, 0.064, 0.013)
          .rx(PI / 2);
        g.part(LATKY.ME, 0, g => g.cyl(0.025, 0.025, 0.008, '#8a8d84', { seg: 10 }));
        g.t(0, 0.008, 0);
        g.part(LATKY.PL, 0, g => g.cyl(0.019, 0.019, 0.002, na ? '#ffe2a6' : '#aeb3a6', { seg: 10, e: na ? 4 : 0 }));
        g.pop();
      }
    };
  return {
    k: 'petrolejka|' + na,
    kost: 'boky',
    houpe: 0.2,
    p: [trup(l, 0.86, 1) * 0.62, 0.975, trup(l, 0.9, 2) + 0.045],
    b: g => {
      const K = 0.62;
      g.part(
        LATKY.ME,
        0,
        g => {
          g.at(0, -0.4 * K, 0, g => g.cyl(0.07 * K, 0.085 * K, 0.07 * K, '#5c4a34', { seg: 9, bottom: true })).at(0, -0.17 * K, 0, g =>
            g.cyl(0.03 * K, 0.062 * K, 0.05 * K, '#5c4a34', { seg: 9 })
          );
          for (const q of [-1, 1])
            g.tube(
              [
                [q * 0.075 * K, -0.34 * K, 0],
                [q * 0.082 * K, -0.24 * K, 0],
                [q * 0.05 * K, -0.13 * K, 0],
                [0, -0.012 * K, 0]
              ],
              0.004,
              '#4a3c2c',
              { seg: 4 }
            );
        },
        0.5
      );
      g.part(LATKY.PL, 0, g =>
        g.at(0, -0.33 * K, 0, g => g.cyl(0.04 * K, 0.052 * K, 0.155 * K, na ? '#ffb45a' : '#8d8a78', { seg: 9, e: na ? 3.6 : 0 }))
      );
    }
  };
}
/** Vleže by to trčelo z postele nebo ze země. */
export const visiTed = (an: string) => an !== 'spi' && an !== 'die';

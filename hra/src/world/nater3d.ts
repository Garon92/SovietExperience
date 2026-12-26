// Nátěr vlaku ve 3D: barva se počítá z polohy na plechu, takže skvrny, pásy i stékající rez jdou plynule přes pláty celé soupravy.
import { barvyN, naterV, type Kam } from '../data/nater';
import { C, dk, lp, mx, nz, nz2, sst, type C3, type Cl, type V3 } from './props-street';
import type { Stav } from './auta-dily';

export interface Nat {
  a: C3;
  b: C3;
  v: string;
  /** barva nápisů a značek */ z: C3;
  /** hráč si nátěr vybral */ svuj: boolean;
}
/** Čím je díl natřený: podle hráče, nebo jak vyjel z dílny. */
export function natV(up: string[] | undefined, kam: Kam, puv: string, znacka = '#a99f84', puvB?: string, puvV = 'nic'): Nat {
  const n = barvyN(naterV(up, kam));
  return n ? { a: C(n.a), b: C(n.b), v: n.v, z: C(n.z), svuj: true } : { a: C(puv), b: C(puvB ?? dk(puv, 0.62)), v: puvV, z: C(znacka), svuj: false };
}
/** Samotná maskovací barva bez špíny. `f` = o kolik je vůz posunutý v soupravě. */
export function vzorek(n: Nat, p: V3, f = 0): C3 {
  const x = p[0] + f,
    [, y, z] = p;
  switch (n.v) {
    case 'skvrny': {
      const t = nz2(x * 0.62 + 3, y * 0.95, z * 0.5),
        u = nz2(x * 0.5 + 41, y * 0.8 + 9, z * 0.5);
      return mx(mx(n.a, dk(mx(n.a, n.b, 0.45), 0.8), sst(0.52, 0.57, u)), n.b, sst(0.5, 0.55, t));
    }
    case 'pasy': {
      const t = x * 0.42 + y * 0.34 + 0.55 * nz(x * 0.8, y * 1.3, z * 0.6),
        k = t - Math.floor(t);
      return mx(n.a, n.b, sst(0.5, 0.56, k) * sst(1, 0.93, k));
    }
    case 'trist': {
      const i = Math.floor(x * 0.62 + y * 0.5),
        j = Math.floor(x * 0.5 - y * 0.95),
        h = nz(i * 7.3 + 1, j * 5.1, z > 0 ? 2 : 9);
      return h < 0.4 ? n.a : h < 0.6 ? n.b : dk(mx(n.a, n.b, 0.5), h < 0.72 ? 1.12 : 0.74);
    }
    case 'oprys': {
      const t = nz2(x * 1.7 + 11, y * 1.9, z * 1.7);
      return mx(n.a, n.b, sst(0.55, 0.6, t));
    }
    case 'nahoz': {
      // natřeno koštětem ve spěchu: druhá barva prosvítá ve svislých tazích a dole ji sedřelo
      const t = 0.55 * nz(x * 3.1, y * 0.5, z * 2) + 0.45 * nz2(x * 0.8, y * 0.9 + 4, z * 0.7) + 0.13 * sst(1.7, 0.9, y);
      return mx(n.a, n.b, sst(0.5, 0.63, t));
    }
    default:
      return n.a;
  }
}
/** Nátěr se vším, co na něm časem ulpělo: rez podle stavu, stékající špína, saze nahoře a prach dole. */
export function lakN(n: Nat, q: Stav, o: { f?: number; k?: number; s?: number; kov?: number; y?: [number, number] } = {}) {
  const f0 = o.f ?? 0,
    k = o.k ?? 1,
    s = q.s + (o.s ?? 0),
    [ya, yb] = o.y ?? [0.8, 3.4];
  return (p: V3): C3 => {
    const x = p[0] + s * 1.7,
      y = p[1],
      z = p[2],
      h = Math.max(0, Math.min(1, (y - ya) / (yb - ya)));
    let c = dk(vzorek(n, p, f0), 0.84 + 0.3 * nz(x * 0.7, y * 0.7, z * 0.7));
    // rez hlavně od hran dolů, nikdy ne celá
    const r = nz2(x * 1.9, y * 1.5 + s, z * 1.9),
      t = (n.svuj ? 0.1 : 0.15) + q.rez * 0.42 * k;
    c = mx(c, mx('#5c3320', '#2e1f19', nz(x * 2.3, y * 2.3 + 7, z * 2.3) * 1.2 - 0.1), 0.85 * sst(1 - t - 0.1, 1 - t + 0.07, r));
    // svislé stékance
    c = dk(c, 1 - 0.27 * sst(0.52, 0.8, nz(x * 5.3, y * 0.38, z * 5.3)) * (1 - h * 0.35));
    // nahoře saze, dole prach z trati
    c = mx(c, '#1b1a19', 0.34 * sst(0.72, 1.05, h));
    c = mx(c, '#574b3b', 0.42 * sst(0.3, 0, h) * (0.5 + 0.7 * nz(x * 1.3, y * 3, z)));
    if (o.kov) c = mx(c, '#7c8284', o.kov * 0.35);
    return dk(c, lp(0.78, 1.1, sst(0, 0.9, h)));
  };
}
/** Pancéřový plech: pod barvou je znát ocel. */
export const natPancir = (n: Nat): Nat => ({ ...n, a: mx(n.a, '#5c6262', n.svuj ? 0.1 : 0.32), b: mx(n.b, '#4a4f4f', n.svuj ? 0.08 : 0.2) });
export const tmavsi = (c: Cl, k = 0.6): C3 => dk(c, k);

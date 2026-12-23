// Náhoda se semínkem: stejné semínko = stejné město, stejný dům, stejný člověk.
export type Rng = {
  (): number;
  int(a: number, b: number): number;
  f(a: number, b: number): number;
  pick<T>(a: readonly T[]): T;
  ch(p: number): boolean;
  w<T extends string>(o: Partial<Record<T, number>>): T;
  shuf<T>(a: T[]): T[];
  seed: number;
};
export const hash = (s: string | number) => {
  let h = 2166136261;
  for (const c of String(s)) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
export function rng(seed: number | string): Rng {
  let a = typeof seed === 'string' ? hash(seed) : seed >>> 0;
  const s0 = a;
  const r = (() => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Rng;
  r.int = (x, y) => x + Math.floor(r() * (y - x + 1));
  r.f = (x, y) => x + r() * (y - x);
  r.pick = v => v[Math.floor(r() * v.length)];
  r.ch = p => r() < p;
  r.w = o => {
    const e = Object.entries(o) as [any, number][];
    let t = 0;
    for (const x of e) t += x[1];
    let q = r() * t;
    for (const x of e) {
      q -= x[1];
      if (q <= 0) return x[0];
    }
    return e[0][0];
  };
  // míchá kopii: sdílené tabulky se nesmí změnit, jinak by se stejné město příště postavilo jinak
  r.shuf = a => {
    const v = a.slice();
    for (let i = v.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [v[i], v[j]] = [v[j], v[i]];
    }
    return v;
  };
  r.seed = s0;
  return r;
}
export const R = rng(Date.now() ^ 0x5eed); // herní náhoda (hod kostkou)
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);

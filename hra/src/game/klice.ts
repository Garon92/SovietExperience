// Klíče, pod kterými se v uložené hře pamatují vchody a byty. Bez dalších importů, ať je může mít každý.
export const hk = (b: number, s: number) => b + '/' + s,
  fk = (b: number, s: number, f: number, n: number) => [b, s, f, n].join('/');

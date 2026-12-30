/** Rozloží značky, které by se překrývaly: celý shluk vedle sebe, v pořadí zleva. d = nejmenší rozestup středů, v = jak blízko nad sebou už vadí. */
export function rozloz(B: [number, number][], d = 38, v = 36): [number, number][] {
  type Shluk = { i: number[]; x: number; y: number };
  let S: Shluk[] = B.map(([x, y], i) => ({ i: [i], x, y }));
  for (;;) {
    let spojeno = false;
    for (let a = 0; a < S.length && !spojeno; a++)
      for (let b = a + 1; b < S.length && !spojeno; b++) {
        const [p, q] = [S[a], S[b]],
          n = p.i.length + q.i.length;
        if (Math.abs(p.y - q.y) >= v || Math.abs(p.x - q.x) >= (n / 2) * d) continue;
        const w = (r: 'x' | 'y') => (p[r] * p.i.length + q[r] * q.i.length) / n;
        S[a] = { i: [...p.i, ...q.i], x: w('x'), y: w('y') };
        S = S.filter((_, i) => i !== b);
        spojeno = true;
      }
    if (!spojeno) break;
  }
  const o: [number, number][] = [];
  for (const s of S) {
    s.i.sort((a, b) => B[a][0] - B[b][0] || a - b);
    s.i.forEach((i, k) => (o[i] = [s.x + (k - (s.i.length - 1) / 2) * d, s.y]));
  }
  return o;
}
/** Která značka je pod myší: ta s nejbližším středem, ne první v pořadí. */
export function nejblizsi(B: [number, number][], x: number, y: number, r = 22): number {
  let b = -1,
    bd = r;
  B.forEach(([a, c], i) => {
    const d = Math.hypot(a - x, c - y);
    if (d < bd) [b, bd] = [i, d];
  });
  return b;
}

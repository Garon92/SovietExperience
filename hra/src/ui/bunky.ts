// Komu patří místo na obrázku, kde jsou body moc blízko sebe: každý dostane jen to, k čemu je ze všech nejblíž.

type B2 = [number, number];
/** Čtverec ±r kolem každého bodu, oříznutý na půl cesty k sousedům. Rohy jsou počítané od bodu. */
export function bunky(B: B2[], r: number): B2[][] {
  return B.map(([x, y], i) => {
    let P: B2[] = [[-r, -r], [r, -r], [r, r], [-r, r]]; // prettier-ignore
    B.forEach(([a, b], j) => {
      const dx = a - x,
        dy = b - y,
        q = (dx * dx + dy * dy) / 2;
      // dva body na tomtéž místě se rozdělit nedají
      if (j === i || q < 0.02 || Math.max(Math.abs(dx), Math.abs(dy)) > 2 * r) return;
      const O: B2[] = [];
      P.forEach((p, k) => {
        const n = P[(k + 1) % P.length],
          s = q - p[0] * dx - p[1] * dy,
          t = q - n[0] * dx - n[1] * dy;
        if (s >= 0) O.push(p);
        if (s < 0 !== t < 0) O.push([p[0] + ((n[0] - p[0]) * s) / (s - t), p[1] + ((n[1] - p[1]) * s) / (s - t)]);
      });
      P = O;
    });
    return P;
  });
}

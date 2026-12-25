// Krátery po bombách: opravdová díra v zemi s valem vyhozené hlíny. Zem se nad ní nekreslí (viz ground.ts).
import { GB } from '../render/geo';
import { rng } from '../core/rng';
import type { Estate } from './estate';
import { patch, dk, mx, nz, nz2, sst, lp, chunk, shard, pipe, V3, C3, Cl } from './props-street';
import { bezSnehu } from './dominanty';

const TAU = Math.PI * 2;
/** Do jakého násobku poloměru zem chybí. Val je vždycky širší, takže okraj není vidět. */
export const KRATER_DIRA = 1.2;
/** Do jakého násobku poloměru se nedá vstoupit. */
export const KRATER_VAL = 1.4;
/** Kus shaderu země: W = místo na zemi, uKr = krátery (x, z, poloměr). */
export const KRATER = (n: number) =>
  `float kD=1e3; for(int i=0;i<${n};i++) kD=min(kD,length(W-uKr[i].xy)-uKr[i].z*${KRATER_DIRA.toFixed(2)}); if(kD<0.) discard;`;

// profil od okolní země ke dnu: [násobek poloměru, výška v metrech (nad zemí) nebo podíl hloubky (pod zemí), barva, hrbolatost]
const PROFIL: [number, number, Cl, number][] = [
  [1.72, -0.06, '#3d3226', 0.9],
  [1.52, 0.04, '#40352a', 0.8],
  [1.34, 0.17, '#4b3d2d', 0.55],
  [1.18, 0.34, '#57462f', 0.3],
  [1.06, 0.2, '#332a20', 0.14],
  [0.99, -0.06, '#241e18', 0.1],
  [0.93, -0.24, '#6a5236', 0.12],
  [0.86, -0.44, '#7a5c3a', 0.14],
  [0.76, -0.66, '#5b4732', 0.16],
  [0.62, -0.84, '#43362a', 0.16],
  [0.42, -0.96, '#2c241d', 0.12],
  [0.2, -1, '#1f1a16', 0.06],
  [0, -1, '#1b1714', 0]
];
export function kratery(s: Estate): GB | null {
  if (!s.kratery?.length) return null;
  const g = new GB(s.seed ^ 0x33c1),
    zima = s.biome.snow > ((s.obd ?? 0) === 0 ? 0.3 : 0.5);
  for (const [x, z, d] of s.kratery) krater(g, x, z, d, zima, s.biome.dirt);
  return g;
}
function krater(g: GB, x: number, z: number, d: number, zima: boolean, hlina: Cl) {
  const r = rng(Math.round(x * 131 + z * 977)),
    s = r.f(0, 90),
    H = Math.min(2.1, 0.62 + d * 0.36),
    n = PROFIL.length - 1,
    Rr = (a: number) => d * (1 + (nz2(Math.cos(a) * 1.6 + s, Math.sin(a) * 1.6) - 0.5) * 0.36),
    // na jednu stranu hlíny vylétlo víc
    smer = r() * TAU,
    val = (a: number) =>
      lp(0.3, 1.35, 0.5 + 0.5 * Math.cos(a - smer)) * lp(0.45, 1.5, sst(0.3, 0.7, nz2(Math.cos(a) * 3.4 + s, Math.sin(a) * 3.4 + 9)));
  g.push().t(x, 0, z);
  patch(
    g,
    Math.round(26 + d * 7),
    n,
    (u, v) => {
      const k = Math.round(v * n),
        a = -u * TAU,
        [q, h, , hr] = PROFIL[k],
        j = nz(Math.cos(a) * 5 + s, Math.sin(a) * 5, k * 0.9) - 0.5,
        R = Rr(a) * q + j * hr * (k < 9 ? 1 : 0.6);
      return [Math.cos(a) * R, h > 0 ? h * val(a) + j * 0.16 * (k > 1 ? 1 : 0.5) : k ? h * H + j * 0.14 : h, Math.sin(a) * R];
    },
    (p, _, v) => {
      const k = Math.round(v * n),
        a = Math.atan2(p[2], p[0]),
        // paprsky ožehnuté a vyhozené hlíny
        paprsek = nz(Math.cos(a) * 7 + s, Math.sin(a) * 7),
        c = mx(PROFIL[k][2], hlina, k < 4 ? 0.35 : 0.2);
      return dk(mx(c, '#15120f', (k < 5 ? 0.62 : 0.3) * sst(0.45, 0.75, paprsek)), lp(0.72, 1.3, nz(p[0] * 2.3 + s, p[1] * 3, p[2] * 2.3))) as C3;
    },
    { wrap: true, flat: true, j: 0.08 }
  );
  // na dně stojí voda, v zimě led
  {
    const od = g.nor.length;
    patch(
      g,
      16,
      3,
      (u, v) => {
        const a = -u * TAU,
          R = Rr(a) * [0.53, 0.36, 0.18, 0][Math.round(v * 3)];
        return [Math.cos(a) * R, -H * 0.88, Math.sin(a) * R];
      },
      p => (zima ? mx('#40525a', '#7d929b', nz2(p[0] * 1.3 + s, p[2] * 1.3)) : mx('#121513', '#27302c', nz2(p[0] * 0.9 + s, p[2] * 0.9))),
      { wrap: true, e: zima ? -0.7 : -0.95, j: 0.04 }
    );
    bezSnehu(g, od);
  }
  // kusy země a betonu na valu a po svahu
  for (let i = 0, N = Math.round(10 + d * 7); i < N; i++) {
    const a = r.ch(0.5) ? smer + r.f(-1.1, 1.1) : r() * TAU,
      q = r.ch(0.78) ? r.f(1.1, 2.1) : r.f(0.55, 0.9),
      v = r.f(0.1, 0.3) * (q > 1 ? 1.15 : 0.9),
      y = q > 1 ? Math.max(0, 0.2 * (1.5 - q) * 2) : -H * lp(0.9, 0.3, sst(0.55, 0.9, q));
    g.push()
      .t(Math.cos(a) * d * q, y, Math.sin(a) * d * q)
      .ry(r() * 6)
      .rz(r.f(-0.3, 0.3));
    chunk(g, v * r.f(1, 1.7), v, v * r.f(1, 1.4), r.ch(0.35) ? dk('#8d887b', r.f(0.7, 1.05)) : dk('#54432f', r.f(0.6, 1.2)), r);
    g.pop();
  }
  for (let i = 0; i < (d > 2.4 ? 3 : 1); i++) {
    const a = r() * TAU;
    g.push()
      .t(Math.cos(a) * d * 1.22, 0.2, Math.sin(a) * d * 1.22)
      .ry(-a - Math.PI / 2 + r.f(-0.5, 0.5))
      .rx(-Math.PI / 2 - r.f(0.15, 0.5));
    shard(g, r, r.f(0.7, 1.3), r.f(0.6, 1), 0.16, p => dk('#8f8a7d', lp(0.6, 1.1, nz(p[0] * 3 + s, p[1] * 3))) as C3, '#5a5448', 2);
    g.pop();
  }
  // přetržené potrubí čouhá ze stěny
  if (d > 2.2 && r.ch(0.6)) {
    const a = r.f(2.6, 5.2), // stěna, na kterou je od kamery vidět
      b = a + r.f(-0.3, 0.3),
      R = Rr(a),
      P = (q: number, y: number): V3 => [Math.cos(a) * R * q + Math.cos(b) * 0.04, y, Math.sin(a) * R * q];
    pipe(g, [P(1.05, -0.42), P(0.9, -0.42), P(0.68, -0.46)], 0.13, p => mx('#6b3c22', '#8a7f6c', nz(p[0] * 4 + s, p[2] * 4)), { seg: 8 });
  }
  g.pop();
}

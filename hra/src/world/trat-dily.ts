// Společné díly kolejových vozidel: čelník s nárazníky, podvozky, zábradlí, pancéřový trup a otočná věž.
import type { GB } from '../render/geo';
import { PI, C, dk, hx, lp, patch, pn, type C3, type CF, type Cl, type V3 } from './props-street';
import { rot, zar } from './dominanty';
import { B2, bar, KOV, TMA, dil, lak, lat, obe, pancir, rotX, tyc, zelkolo, type Stav } from './auta-dily';
import { hlava, LITINA } from './spojeni';

/** Temeno kolejí a čelo rámu s nárazníky, spřáhlem a trubkami; dir = +1 předek. */
export const YK = 0.2;
export function celnik(g: GB, x: number, y: number, dir: number, c: CF, q: Stav, o: { w?: number; bez?: boolean } = {}) {
  dil(g, x, y - 0.14, 0, 0.16, 0.4, o.w ?? 2.6, c, { b: 0.03 });
  for (const s of [1, -1]) {
    if (o.bez && s > 0) continue;
    // příruba, pouzdro, píst a mírně vypouklý talíř s ohmataným středem
    const P = [0.155, 0, 0.155, 0.035, 0.125, 0.04, 0.12, 0.15, 0.085, 0.155, 0.085, 0.215, 0.215, 0.225, 0.225, 0.25, 0.12, 0.275, 0, 0.28],
      Q = P.slice();
    if (dir < 0)
      for (let i = 0, n = P.length / 2; i < n; i++) {
        Q[i * 2] = P[(n - 1 - i) * 2];
        Q[i * 2 + 1] = 0.28 - P[(n - 1 - i) * 2 + 1];
      }
    rotX(g, dir > 0 ? x + 0.06 : x - 0.34, y + 0.08, s * 0.88, Q, LITINA, 12, { e: KOV * 0.22 });
  }
  hlava(g, x + dir * 0.34, y + 0.02, dir);
  void q;
}
/** Podvozek se dvěma nebo třemi nápravami pod středem x: kola, rám, ložiska a pružiny. */
export function podvozekX(g: GB, x: number, N: number[], R: number, c: CF, chybi = -1) {
  const y = YK + R,
    a = N[0] - R * 0.7,
    b = N[N.length - 1] + R * 0.7;
  obe(g, sd => {
    N.forEach((n, i) => {
      if (i === chybi && sd > 0) return;
      g.at(x + n, y, 0.76, g => zelkolo(g, R, dk('#4a4039', 1), { seg: 12 }));
      dil(g, x + n, y - 0.13, 1.0, 0.26, 0.3, 0.15, c, { b: 0.025 });
    });
    lat(g, [x + a, y + 0.2, 0.99, x + b, y + 0.2, 0.99], 0.11, 0.18, c, { n: 2 });
    for (let i = 0; i < N.length - 1; i++) {
      const m = x + (N[i] + N[i + 1]) / 2;
      for (const k of [-0.09, 0.09]) g.at(m + k, y - 0.12, 1.04, g => rot(g, B2([0.055, 0, 0.055, 0.24]), '#2c2925', { seg: 7 }));
      dil(g, m, y - 0.2, 1.0, 0.42, 0.09, 0.16, c, { rovny: true });
    }
  });
  for (const n of N) tyc(g, [x + n, y, -0.7, x + n, y, 0.7], 0.075, '#2b2825', { seg: 5 });
}
/** Zábradlí podél boku: sloupky a dvě madla. */
export function zabradli(g: GB, x0: number, x1: number, y: number, z: number, h: number, n: number, c: CF) {
  for (let i = 0; i <= n; i++) lat(g, [lp(x0, x1, i / n), y, z, lp(x0, x1, i / n), y + h, z], 0.028, 0.028, c, { cap: false });
  for (const k of [0.55, 1]) lat(g, [x0, y + h * k, z, x1, y + h * k, z], 0.028, 0.028, c, { cap: false });
}
/** Lucerna: plechový domek se skly, svítí, když je zapnuto. */
export function lucerna(g: GB, x: number, y: number, z: number, q: Stav, k = 1) {
  g.push().t(x, y, z).s(k);
  g.box(0.17, 0.03, 0.17, '#2c2925', { ao: 0 });
  const [c, e] = zar('#ffc070', 1.3);
  g.at(0, 0.03, 0, g => g.box(0.13, 0.17, 0.13, q.on ? hx(c) : '#6f7b78', { ao: 0, e: q.on ? e : -0.6 }));
  for (const a of [-0.07, 0.07]) for (const b of [-0.07, 0.07]) g.at(a, 0.03, b, g => g.box(0.018, 0.18, 0.018, '#2c2925', { ao: 0 }));
  g.t(0, 0.2, 0);
  rot(g, B2([0.12, 0, 0.05, 0.07, 0.03, 0.12, 0, 0.12]), '#2c2925', { seg: 6 });
  tyc(g, [0, 0.11, -0.05, 0, 0.19, 0, 0, 0.11, 0.05], 0.01, '#2c2925', { seg: 3 });
  g.pop();
}
/** Zábradlí napříč (rovina x = konst.). */
export function zabradliX(g: GB, x: number, y: number, hz: number, h: number, c: CF) {
  for (const z of [-hz, -hz / 3, hz / 3, hz]) lat(g, [x, y, z, x, y + h, z], 0.028, 0.028, c, { cap: false });
  for (const k of [0.55, 1]) lat(g, [x, y + h * k, -hz, x, y + h * k, hz], 0.028, 0.028, c, { cap: false });
}
/** Pancéřovaný trup vozu: dole svislé pláty, nahoře zkosené dovnitř; n = na kolik plátů je bok dělený, pr = průzory. */
export function trup(
  g: GB,
  q: Stav,
  x0: number,
  x1: number,
  o: {
    hz: number;
    hv: number;
    y0: number;
    y1: number;
    y2: number;
    n: number;
    c: CF;
    pr?: (i: number) => number[] | undefined;
    ph?: (i: number) => number[] | undefined;
    zk?: number;
  }
) {
  const { hz, hv, y0, y1, y2, n, c } = o,
    k = o.zk ?? 0.35,
    L = (x1 - x0) / n;
  obe(g, () => {
    for (let i = 0; i < n; i++) {
      const a = x0 + i * L,
        b = a + L,
        A = a + (i === 0 ? k : 0),
        B = b - (i === n - 1 ? k : 0);
      pancir(g, [a + 0.012, y0, hz, b - 0.012, y0, hz, b - 0.012, y1, hz, a + 0.012, y1, hz], q, { ny: 5, pr: o.pr?.(i), c, t: 0.03 });
      pancir(g, [a + 0.012, y1 + 0.01, hz, b - 0.012, y1 + 0.01, hz, B - 0.012, y2, hv, A + 0.012, y2, hv], q, { ny: 5, pr: o.ph?.(i), c, t: 0.03 });
      // zásuvka přes spáru
      if (i) lat(g, [a, y0 + 0.04, hz + 0.02, a, y1 - 0.02, hz + 0.02], 0.02, 0.09, p => dk(bar(c, p), 0.72), { cap: false, up: [1, 0, 0] });
    }
  });
  const P = (p: V3) => bar(c, p);
  for (const [x, X, s] of [
    [x1, x1 - k, 1],
    [x0, x0 + k, -1]
  ]) {
    pancir(g, [x, y0, s * hz, x, y0, -s * hz, x, y1, -s * hz, x, y1, s * hz], q, { ny: 5, c, t: 0.03 });
    pancir(g, [x, y1 + 0.01, s * hz, x, y1 + 0.01, -s * hz, X, y2, -s * hv, X, y2, s * hv], q, { ny: 5, c, t: 0.03 });
  }
  pn(g, [x0 + k, y2, hv], [x1 - k, y2, hv], [x1 - k, y2, -hv], [x0 + k, y2, -hv], 6, 2, p => dk(P(p), 1.12));
}
/** Otočná věž: válec se zkoseným vrškem, poklop, hlaveň o délce L natočená o ry. */
export function vez(g: GB, q: Stav, x: number, y: number, z: number, R: number, L: number, ry: number, c: CF) {
  const P = (p: V3) => bar(c, [p[0] + x, p[1] + y, p[2] + z]);
  g.push().t(x, y, z).ry(ry);
  rot(g, B2([R * 1.12, 0, R * 1.12, 0.07]), p => dk(P(p), 0.7), { seg: 18 });
  rot(g, B2([R, 0.07, R * 0.97, 0.42, R * 0.74, 0.62, 0, 0.66]), p => dk(P(p), lp(0.85, 1.12, p[1] / 0.6)), { seg: 18 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    dil(g, Math.cos(a) * R * 0.99, 0.12, Math.sin(a) * R * 0.99, 0.045, 0.045, 0.045, '#8f8a7e', { rovny: true, e: KOV, ry: -a });
  }
  // maska a hlaveň s úsťovou brzdou
  dil(g, R * 0.93, 0.12, 0, 0.2, 0.32, 0.46, p => dk(P(p), 0.9), { b: 0.05 });
  if (!q.vrak) {
    g.push().t(R, 0.29, 0).rz(0.06);
    rotX(g, 0, 0, 0, [0.12, 0, 0.12, 0.5, 0.085, 0.55, 0.075, L - 0.3, 0.12, L - 0.28, 0.12, L - 0.02, 0.07, L], '#2b2c29', 10, { e: KOV * 0.35 });
    rotX(g, L, 0, 0, [0.07, 0.002, 0, 0.002], TMA, 8);
    g.pop();
  }
  g.at(-R * 0.28, 0.63, R * 0.2, g => (rot(g, B2([R * 0.36, 0, R * 0.36, 0.09, R * 0.3, 0.12, 0, 0.13]), p => dk(P(p), 1.05), { seg: 12 }), dil(g, R * 0.36, 0.03, 0, 0.05, 0.06, 0.18, TMA, { rovny: true }))); // prettier-ignore
  g.pop();
}

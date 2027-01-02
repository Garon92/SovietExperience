// Jak vypadají stopy různých lidí a zvířat. Stejná funkce je tiskne do sněhu ve městě i do obrázku v okénku.
import { hash, rng } from '../core/rng';
import type { Drob, Krok } from '../data/slidy';

export type Otisk = [x: number, z: number, a: number, size: number, wide: number, ty: number];
type B = [number, number];
/** Zaoblí cestu po dlaždicích, ať nikdo nechodí v pravých úhlech. */
export function hladce(L: B[], n = 3): B[] {
  // každá třetí dlaždice stačí: z pravých úhlů jsou oblouky
  let P = L.filter((_, i) => i % 3 === 0 || i === L.length - 1).map(([x, z]): B => [x + 0.5, z + 0.5]);
  for (let k = 0; k < n && P.length > 2; k++) {
    const o: B[] = [P[0]];
    for (let i = 0; i < P.length - 1; i++) {
      const [a, b] = [P[i], P[i + 1]];
      o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    o.push(P[P.length - 1]);
    P = o;
  }
  return P;
}
/** Jde po cestě stejnými kroky; f dostane bod, směr, kolikátý krok to je a jak daleko už došel. */
export function kroky(P: B[], krok: number, f: (x: number, z: number, a: number, i: number, d: number) => void, od = 0) {
  let zb = od,
    i = 0,
    d = 0;
  for (let k = 1; k < P.length; k++) {
    const dx = P[k][0] - P[k - 1][0],
      dz = P[k][1] - P[k - 1][1],
      l = Math.hypot(dx, dz);
    if (l < 1e-4) continue;
    const a = Math.atan2(dx, dz);
    while (zb <= l) {
      f(P[k - 1][0] + (dx * zb) / l, P[k - 1][1] + (dz * zb) / l, a, i++, d + zb);
      zb += krok;
    }
    zb -= l;
    d += l;
  }
}
const sum = (n: number) => Math.sin(n * 127.1) * 0.5 + Math.sin(n * 311.7) * 0.5;
export function otisky(krok: Krok, P: B[], dej: (...o: Otisk) => void) {
  const vedle = (x: number, z: number, a: number, s: number, p = 0): B => [
      x + Math.cos(a) * s + Math.sin(a) * p,
      z - Math.sin(a) * s + Math.cos(a) * p
    ],
    boty = (k: number, roz: number, dl: number, si: number, posun = 0, od = 0, vych = 0.1) =>
      kroky(
        P,
        k,
        (x, z, a, i) => {
          const s = i % 2 ? 1 : -1,
            [X, Z] = vedle(x, z, a, posun + s * roz + sum(i) * 0.025, sum(i + 9) * 0.05);
          dej(X, Z, a + s * vych + sum(i + 3) * 0.08, dl, si, 1);
        },
        od
      ),
    ryha = (posun: number, wide: number, ty: number, vlna = 0) =>
      kroky(P, 0.7, (x, z, a, i, d) => {
        const [X, Z] = vedle(x, z, a, posun + Math.sin(d * 0.8) * vlna);
        dej(X, Z, a, 1.15, wide, ty);
      }),
    tecka = (po: number, posun: number, vel: number, ty = 1.95) =>
      kroky(P, po, (x, z, a, i) => {
        const [X, Z] = vedle(x, z, a, posun * (posun < 0 ? 1 : 1) + sum(i) * 0.05);
        dej(X, Z, a, vel, vel, ty);
      });
  switch (krok) {
    case 'boty':
    case 'moje':
      return boty(0.6, 0.12, 0.36, 0.26);
    case 'dva':
      boty(0.62, 0.12, 0.38, 0.28, -0.55);
      return boty(0.54, 0.11, 0.33, 0.24, 0.6, 0.2);
    case 'sane':
      ryha(-0.36, 0.17, 1.78);
      ryha(0.36, 0.17, 1.78);
      return boty(0.5, 0.13, 0.37, 0.28, 0, 0, 0.2);
    case 'vlece':
      ryha(0, 0.85, 1.62, 0.12);
      boty(0.46, 0.12, 0.36, 0.27, -0.62);
      return boty(0.46, 0.12, 0.36, 0.27, 0.62, 0.23);
    case 'kulha':
      return kroky(P, 0.5, (x, z, a, i) => {
        const s = i % 2 ? 1 : -1,
          [X, Z] = vedle(x, z, a, s * 0.14 + sum(i) * 0.05);
        // pravá noha se vleče: místo otisku dlouhý šrám
        s > 0 ? dej(X, Z, a + 0.12, 0.92, 0.2, 1.66) : dej(X, Z, a - 0.1, 0.36, 0.27, 1);
      });
    case 'deti':
      return kroky(P, 0.44, (x, z, a, i, d) => {
        const s = i % 2 ? 1 : -1,
          [X, Z] = vedle(x, z, a, s * 0.09 + Math.sin(d * 0.7) * 0.55 + sum(i) * 0.05);
        dej(X, Z, a + Math.cos(d * 0.7) * 0.36 + s * 0.12, 0.25, 0.18, 1);
      });
    case 'zajic':
      return kroky(P, 1.35, (x, z, a, i) => {
        const k = sum(i) * 0.18;
        for (const [s, p, dl, si] of [
          [0.02, -0.2, 0.13, 0.11],
          [-0.03, 0, 0.13, 0.11],
          [-0.14, 0.3, 0.27, 0.12],
          [0.14, 0.33, 0.27, 0.12]
        ]) {
          const [X, Z] = vedle(x, z, a, s + k * 0.3, p);
          dej(X, Z, a + k, dl, si, 1);
        }
      });
    case 'smecka': {
      const vlk = (posun: number, od: number, vlna: number) =>
        kroky(
          P,
          0.36,
          (x, z, a, i, d) => {
            const [X, Z] = vedle(
              x,
              z,
              a,
              (i % 2 ? 0.07 : -0.07) + posun * (0.35 + 0.65 * Math.abs(Math.sin(d * 0.11))) + Math.sin(d * 0.5 + od) * vlna
            );
            dej(X, Z, a, 0.18, 0.17, 1);
          },
          od
        );
      vlk(0, 0, 0.05);
      vlk(0.7, 0.2, 0.15);
      return vlk(-0.75, 0.1, 0.15);
    }
    case 'los':
      return kroky(P, 0.82, (x, z, a, i) => {
        const s = i % 2 ? 1 : -1;
        for (const u of [-0.05, 0.05]) {
          const [X, Z] = vedle(x, z, a, s * 0.2 + u);
          dej(X, Z, a - u * 2.4, 0.3, 0.12, 1.9);
        }
        const [X, Z] = vedle(x, z, a, s * 0.2, -0.3);
        dej(X, Z, a, 0.42, 0.1, 1.5);
      });
    case 'kolo':
      ryha(0, 0.12, 1.75, 0.08);
      return boty(0.58, 0.12, 0.36, 0.26, 0.52);
    case 'hul':
      boty(0.42, 0.13, 0.31, 0.23, 0, 0, 0.24);
      return tecka(0.84, 0.42, 0.13);
    case 'bose':
      return boty(0.62, 0.1, 0.28, 0.15, 0, 0, 0.14);
    case 'lyze':
      ryha(-0.15, 0.11, 1.72);
      ryha(0.15, 0.11, 1.72);
      tecka(2.6, 0.6, 0.12);
      return tecka(2.6, -0.6, 0.12);
  }
}
/** Pás sněhu se stopou shora, do okénka. Otisky jsou tytéž, které leží ve městě. */
/** Co komu vypadlo, nakreslené na okénku stopy: barva a tvar (k kulička, p pruh, l list). */
const VYPADLO: Record<Drob, [string, 'k' | 'p' | 'l']> = {
  krev: ['#7c1713', 'k'],
  uhli: ['#1b1a1c', 'k'],
  spacky: ['#e6dec9', 'p'],
  peri: ['#efeae0', 'l'],
  papir: ['#e8e0c8', 'l'],
  nabojnice: ['#c89a45', 'p'],
  jehlici: ['#33502f', 'p'],
  srst: ['#5f564b', 'k'],
  obaly: ['#c43a2e', 'l'],
  bavlna: ['#f6f2e8', 'k']
};
/** Bez sněhu vede stopu to, co na zemi leží, a otisky jsou v prachu sotva znát. */
export function obrazek(krok: Krok, drob?: Drob, W = 330, H = 104): string {
  const M = 34,
    P: B[] = Array.from({ length: 40 }, (_, i) => [-0.6 + (i / 39) * (W / M + 1.2), H / M / 2 + Math.sin(i * 0.16 + 0.4) * 0.26]),
    o: string[] = [];
  otisky(krok, P, (x, z, a, size, wide, ty) => {
    const l = size * M,
      w = wide * M,
      t = `translate(${(x * M).toFixed(1)} ${(z * M).toFixed(1)}) rotate(${((-a * 180) / Math.PI + 180).toFixed(1)})`;
    if (ty > 1.45)
      o.push(
        `<g transform="${t}"><rect x="${(-w / 2).toFixed(1)}" y="${(-l / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${l.toFixed(1)}" rx="${Math.min(w, l) * 0.28}" fill="#7f95ab" opacity="${(0.35 + (ty - 1.4) * 0.6).toFixed(2)}"/></g>`
      );
    else
      o.push(
        `<g transform="${t}"><path d="M0 ${-l / 2}c${w * 0.62} 0 ${w * 0.55} ${l * 0.42} ${w * 0.3} ${l * 0.52}c${w * 0.2} ${l * 0.12} ${w * 0.16} ${l * 0.48} ${-w * 0.3} ${l * 0.48}s${-w * 0.5} ${-l * 0.36} ${-w * 0.3} ${-l * 0.48}c${-w * 0.25} ${-l * 0.1} ${-w * 0.32} ${-l * 0.52} ${w * 0.3} ${-l * 0.52}z" fill="#728aa2"/><path d="M${-w * 0.24} ${-l * 0.3}q${w * 0.24} ${-l * 0.16} ${w * 0.48} 0" stroke="#5c748d" stroke-width="1" fill="none"/></g>`
      );
  });
  const veci: string[] = [];
  if (drob) {
    const [b, t] = VYPADLO[drob],
      r = rng(hash('okenko' + drob));
    for (let x = 18; x < W - 10; x += r.f(24, 44)) {
      const y = H / 2 + Math.sin(x * 0.019 + 0.4) * 9 + r.f(-11, 11),
        a = r.f(0, 360).toFixed(0),
        q = `transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a})" fill="${b}"`;
      for (let i = t === 'k' ? r.int(1, 3) : 1; i--;)
        veci.push(
          t === 'k'
            ? `<ellipse ${q} cx="${(i * 6).toFixed(1)}" cy="${(i * 3).toFixed(1)}" rx="${r.f(3, 5.5).toFixed(1)}" ry="${r.f(2.4, 4).toFixed(1)}"/>`
            : t === 'p'
              ? `<rect ${q} x="-6" y="-1.6" width="12" height="3.2" rx="1"/>`
              : `<path ${q} d="M-9 0q9 -7 18 0q-9 5 -18 0z"/>`
        );
    }
  }
  const [b1, b2, b3] = drob ? ['#a58c68', '#8b7351', '#6b573c'] : ['#dfe8f0', '#b9cbdb', '#8fa6bb'];
  return `<svg class="slo" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="slg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b1}"/><stop offset=".55" stop-color="${b2}"/><stop offset="1" stop-color="${b3}"/></linearGradient><filter id="slf"><feTurbulence type="fractalNoise" baseFrequency=".035 .06" numOctaves="4" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.5 -.62"/></filter></defs><rect width="${W}" height="${H}" fill="url(#slg)"/><rect width="${W}" height="${H}" filter="url(#slf)" opacity="${drob ? 0.12 : 0.5}"/><g opacity="${drob ? 0.3 : 1}">${o.join('')}</g>${veci.join('')}</svg>`;
}

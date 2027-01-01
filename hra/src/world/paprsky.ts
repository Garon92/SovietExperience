// Denní světlo z oken: obloha za sklem, obraz okna na podlaze a prach v paprscích. Barvu a sílu určuje počasí a hodina.
import * as THREE from 'three';
import { WU } from '../render/materials';
import { clamp, lerp } from '../core/rng';

export interface Okno {
  x: number;
  z: number;
  /** ve které zdi je: severní, nebo západní */ s: 'N' | 'W';
  /** místnost */ id: number;
}
const K = (h: number) => new THREE.Color().setHex(h);
/** Co je právě venku: barva oblohy ve skle, přímé slunce a světlo oblohy na podlaze. Mění se plynule. */
const TED = { sklo: K(0), slunce: K(0), nebe: K(0) },
  CIL = { sklo: K(0), slunce: K(0), nebe: K(0) };
/**
 * den 0–1, vyska = výška slunce ve stupních, jasno 0–1 (0 = zataženo, vánice), nebe = barva oblohy.
 * hned: hráč právě vešel, nic se nepřelévá.
 */
export function denniSvetlo(den: number, vyska: number, jasno: number, nebe: number, hned = false) {
  const s = clamp((vyska + 1) / 7, 0, 1),
    nizko = 1 - clamp((vyska - 3) / 20, 0, 1);
  CIL.sklo.setHex(nebe).lerp(K(0xc3d6e2), 0.45 * den);
  if (nizko > 0 && s > 0) CIL.sklo.lerp(K(0xffb070), nizko * 0.5 * jasno * s);
  CIL.sklo.multiplyScalar(0.05 + den * (0.55 + 0.45 * jasno));
  // za noci padá oknem jen slabé světlo měsíce
  CIL.slunce
    .setHex(0xffe0b0)
    .lerp(K(0xff8f45), nizko * 0.8)
    .multiplyScalar(s * jasno * 0.95)
    .add(K(0x5f86b8).multiplyScalar((1 - den) * jasno * 0.16));
  CIL.nebe
    .setHex(0xb9d2e4)
    .lerp(K(0xffb888), nizko * s * 0.55 * jasno)
    .multiplyScalar(den * (0.3 + 0.2 * jasno))
    .add(K(0x5f86b8).multiplyScalar((1 - den) * 0.07));
  if (hned) for (const k of ['sklo', 'slunce', 'nebe'] as const) TED[k].copy(CIL[k]);
}
export function denniTik(dt: number) {
  const k = 1 - Math.exp(-dt * 1.6);
  for (const i of ['sklo', 'slunce', 'nebe'] as const) TED[i].lerp(CIL[i], k);
  WU.uOkno.value.copy(TED.sklo);
}
/** Kam světlo padá na metr výšky: západním oknem svítí slunce, severním jen obloha. */
const SMER = { W: [0.62, -0.78], N: [0.1, 0.74] };
/** Tabulky okna: odkud kam podél zdi a do výšky. Mezi nimi je rám. */
const TABULE: [number, number, number, number][] = [
  [0.05, 0.5, 0.94, 1.9],
  [0.55, 0.96, 0.94, 1.9],
  [0.05, 0.5, 1.95, 2.27],
  [0.55, 0.96, 1.95, 2.27]
];
type V3 = [number, number, number];
class Sit {
  p: number[] = [];
  c: number[] = [];
  q(a: V3, b: V3, c: V3, d: V3, w: [number, number, number, number]) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.p.push(...[a, b, c, d][i]);
      this.c.push(w[i], w[i], w[i]);
    }
  }
  mesh(): THREE.Mesh | null {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    const m = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false
      })
    );
    m.renderOrder = 6;
    m.visible = false;
    return m;
  }
}
/** Světlo kouřového otvoru ve stropě: slunce kreslí na zemi kruh s loukotěmi, obloha jen měkkou skvrnu pod ním. */
function otvorem(S: Sit, N: Sit, x: number, z: number, y: number, uvnitr: (x: number, z: number) => boolean) {
  // tak vysoko je otvor nad zemí (`jurta` ve stropy.ts)
  const H = 3.92,
    R = 0.62,
    [a, b] = [0.42, -0.36],
    M = 24,
    /** f = 0 střed až 1 okraj, h = výška nad zemí */ bod = (i: number, f: number, h: number, sikmo = 1): V3 => {
      const u = (i / M) * Math.PI * 2,
        k = sikmo * (1 - h / H);
      return [x + Math.cos(u) * f + a * k * 1.6, y + h, z + Math.sin(u) * f + b * k * 1.6];
    };
  for (let i = 0; i < M; i++) {
    // čtyři loukotě kruhu vrhají stín
    const stin = i % 6 === 0 ? 0.25 : 1,
      p = bod(i + 0.5, R * 0.6, 0.014);
    if (uvnitr(p[0], p[2]))
      S.q(bod(i, 0, 0.014), bod(i, R, 0.014), bod(i + 1, R, 0.014), bod(i + 1, 0, 0.014), [0.34 * stin, 0.26 * stin, 0.26 * stin, 0.34 * stin]);
    N.q(bod(i, 0, 0.013, 0), bod(i, 1.7, 0.013, 0), bod(i + 1, 1.7, 0.013, 0), bod(i + 1, 0, 0.013, 0), [0.3, 0, 0, 0.3]);
  }
  // sloup prachu a kouře od otvoru k zemi
  for (let k = 0; k < 9; k++) {
    const h0 = 0.02 + (k / 9) * (H - 0.04),
      h1 = 0.02 + ((k + 1) / 9) * (H - 0.04),
      w = (h: number) => 0.02 + 0.04 * Math.min(1, h / 2.4);
    for (const i of [0, 3, 6, 9]) {
      const A = bod(i, R, h0),
        B = bod(i + 12, R, h0),
        C = bod(i + 12, R, h1),
        D = bod(i, R, h1),
        s = (p: V3, q: V3): V3 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
      for (const G of [S, N]) {
        const m = G === S ? 1 : 0.4;
        G.q(A, s(A, B), s(D, C), D, [0, w(h0) * m, w(h1) * m, 0]);
        G.q(s(A, B), B, C, s(D, C), [w(h0) * m, 0, 0, w(h1) * m]);
      }
    }
  }
}
/** Světlo všech oken jedné místnosti: [slunce, obloha]. uvnitr = leží bod v téhle místnosti? otvor = střed kouřového otvoru jurty. */
export function paprsky(
  okna: Okno[],
  y: number,
  uvnitr: (x: number, z: number) => boolean,
  otvor?: [number, number]
): [THREE.Mesh | null, THREE.Mesh | null] {
  const S = new Sit(),
    N = new Sit();
  if (otvor) otvorem(S, N, otvor[0], otvor[1], y, uvnitr);
  for (const o of okna) {
    const W = o.s === 'W',
      [a, b] = SMER[o.s],
      G = W ? S : N,
      /** u = podél zdi, h = výška v okně, t = 0 u skla, 1 na podlaze */
      bod = (u: number, h: number, t: number, zdvih = 0): V3 =>
        W
          ? [o.x + 0.05 + a * h * t, y + h * (1 - t) + zdvih, o.z + 1 - u + b * h * t]
          : [o.x + u + a * h * t, y + h * (1 - t) + zdvih, o.z + 0.05 + b * h * t],
      tu = (u: number, h: number, t: number) => {
        const p = bod(u, h, t);
        return uvnitr(p[0], p[2]);
      };
    if (W) {
      // obraz okna na podlaze, i s křížem rámu
      for (const [u0, u1, h0, h1] of TABULE) {
        const n = Math.max(1, Math.round((h1 - h0) / 0.2));
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < n; j++) {
            const p = lerp(u0, u1, i / 3),
              q = lerp(u0, u1, (i + 1) / 3),
              r = lerp(h0, h1, j / n),
              s = lerp(h0, h1, (j + 1) / n);
            if (!tu((p + q) / 2, (r + s) / 2, 1)) continue;
            const k = (h: number) => 0.34 * (1.12 - h * 0.16);
            G.q(bod(p, r, 1, 0.014), bod(q, r, 1, 0.014), bod(q, s, 1, 0.014), bod(p, s, 1, 0.014), [k(r), k(r), k(s), k(s)]);
          }
      }
    } else {
      // obloha svítí měkce, bez ostrých hran
      const U = [-0.25, 0.1, 0.5, 0.9, 1.25],
        H = [0.55, 1, 1.5, 2, 2.6],
        w = (i: number, j: number) => 0.24 * [0, 0.8, 1, 0.8, 0][i] * [0, 1, 0.85, 0.5, 0][j];
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++)
          if (tu((U[i] + U[i + 1]) / 2, (H[j] + H[j + 1]) / 2, 1))
            G.q(bod(U[i], H[j], 1, 0.014), bod(U[i + 1], H[j], 1, 0.014), bod(U[i + 1], H[j + 1], 1, 0.014), bod(U[i], H[j + 1], 1, 0.014), [
              w(i, j),
              w(i + 1, j),
              w(i + 1, j + 1),
              w(i, j + 1)
            ]);
    }
    // prach v paprsku: pár šikmých vrstev, k podlaze řídnou
    const U = [0, 0.22, 0.78, 1],
      V = [0, 1, 1, 0],
      sila = W ? 0.05 : 0.022,
      n = 6;
    for (const h of [1, 1.3, 1.6, 1.9, 2.2])
      for (let k = 0; k < n; k++) {
        const t0 = k / n,
          t1 = (k + 1) / n;
        if (!tu(0.5, h, (t0 + t1) / 2)) continue;
        const f0 = sila * Math.pow(1 - t0 * 0.86, 1.3),
          f1 = sila * Math.pow(1 - t1 * 0.86, 1.3);
        for (let i = 0; i < 3; i++)
          G.q(bod(U[i], h, t0), bod(U[i + 1], h, t0), bod(U[i + 1], h, t1), bod(U[i], h, t1), [V[i] * f0, V[i + 1] * f0, V[i + 1] * f1, V[i] * f1]);
      }
  }
  return [S.mesh(), N.mesh()];
}
/** Každý snímek: barva podle dne, síla podle toho, jestli je do místnosti vidět. */
export function svitDoMistnosti(m: [THREE.Mesh | null, THREE.Mesh | null], k: number) {
  m.forEach((q, i) => {
    if (!q) return;
    q.visible = k > 0.02;
    (q.material as THREE.MeshBasicMaterial).color.copy(i ? TED.nebe : TED.slunce).multiplyScalar(k);
  });
}

// Co má hráč při pohledu z očí těsně před sebou: okno, parapet, okénko ve vagonu, palubní deska. Místnost za ním zůstává ve tmě.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { clamp } from '../core/rng';

export type V3 = [number, number, number];
export const TAU = Math.PI * 2;
const k01 = (a: number, b: number, x: number) => clamp((x - a) / (b - a), 0, 1);
/** Plynulý náběh od a do b (0–1). */
export const hladce = (a: number, b: number, x: number) => {
  const k = k01(a, b, x);
  return k * k * (3 - 2 * k);
};
export const hladceji = (a: number, b: number, x: number) => {
  const k = k01(a, b, x);
  return k * k * k * (k * (k * 6 - 15) + 10);
};
/** Přechod, který se po stejných krocích stejněkrát zmenší: vzdálenosti a zvětšení. */
export const mocne = (a: number, b: number, k: number) => a * (b / a) ** k;
export const mezi = (a: V3, b: V3, k: number) => a.map((q, i) => q + (b[i] - q) * k) as V3;
export const li = (a: number, b: number, k: number) => a + (b - a) * k;
/** Dech a jemné pohyby hlavy: posun oka doprava, nahoru a náklon. */
export function hlava(t: number, klid = 1): { x: number; y: number; lx: number; ly: number; roll: number } {
  return {
    x: Math.sin(t * 0.7) * 0.02 * klid,
    y: Math.sin(t * 1.85) * 0.006 * klid,
    lx: (Math.sin(t * 0.45) * 0.5 + Math.sin(t * 1.13 + 1) * 0.13) * klid,
    ly: Math.sin(t * 0.62 + 2) * 0.12 * klid,
    roll: Math.sin(t * 0.52) * 0.006 * klid
  };
}

export const platno = (w: number, h: number, f: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
/** Námraza na skle: větvičky rostou od okrajů. `horni` = roste i shora. */
export function mraz(seed = 7, horni = false) {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return platno(1024, 640, (g, w, h) => {
    g.lineCap = 'round';
    const vetev = (x: number, y: number, a: number, l: number, d: number) => {
      if (l < 5 || d > 5) return;
      const x2 = x + Math.cos(a) * l,
        y2 = y + Math.sin(a) * l;
      g.strokeStyle = `rgba(190,215,235,${0.1 + r() * 0.16})`;
      g.lineWidth = Math.max(0.6, 3.2 - d * 0.55);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo((x + x2) / 2 + (r() - 0.5) * l * 0.16, (y + y2) / 2 + (r() - 0.5) * l * 0.16, x2, y2);
      g.stroke();
      const n = 3 + ((r() * 3) | 0);
      for (let i = 1; i <= n; i++) {
        const q = i / (n + 1),
          b = 0.55 + r() * 0.5;
        for (const z of [-1, 1]) if (r() < 0.82) vetev(x + (x2 - x) * q, y + (y2 - y) * q, a + z * b, l * (0.52 - q * 0.22), d + 1);
      }
      vetev(x2, y2, a + (r() - 0.5) * 0.5, l * 0.66, d + 1);
    };
    for (let i = 0; i < 46; i++) {
      const st = i % (horni ? 5 : 4),
        q = r(),
        [x, y, a] =
          st === 1
            ? [0, h * (0.25 + q * 0.75), 0]
            : st === 2
              ? [w, h * (0.25 + q * 0.75), Math.PI]
              : st === 4
                ? [q * w, 0, Math.PI / 2]
                : [q * w, h, -Math.PI / 2];
      vetev(x, y, a + (r() - 0.5) * 0.9, 34 + r() * (st === 0 || st === 3 ? 74 : 46), 0);
    }
    const G = g.createLinearGradient(0, h, 0, h * 0.45);
    G.addColorStop(0, 'rgba(180,205,225,.34)');
    G.addColorStop(1, 'rgba(180,205,225,0)');
    g.fillStyle = G;
    g.fillRect(0, 0, w, h);
  });
}
/** Stékající kapky deště. */
export function kapky(seed = 11) {
  let s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return platno(1024, 640, (g, w, h) => {
    for (let i = 0; i < 240; i++) {
      const x = r() * w,
        y = r() * h,
        q = 1.4 + r() ** 3 * 6;
      g.fillStyle = `rgba(190,212,230,${0.1 + r() * 0.22})`;
      g.beginPath();
      g.ellipse(x, y, q * 0.8, q, 0, 0, TAU);
      g.fill();
      if (q > 3.4) {
        const l = 30 + r() * 150,
          c = g.createLinearGradient(0, y - l, 0, y);
        c.addColorStop(0, 'rgba(190,212,230,0)');
        c.addColorStop(1, 'rgba(190,212,230,.13)');
        g.fillStyle = c;
        g.fillRect(x - q * 0.45, y - l, q * 0.9, l);
      }
    }
  });
}
export const dech = () =>
  platno(256, 256, (g, w) => {
    const q = g.createRadialGradient(w / 2, w / 2, 4, w / 2, w / 2, w / 2);
    q.addColorStop(0, 'rgba(210,225,238,.95)');
    q.addColorStop(0.45, 'rgba(210,225,238,.5)');
    q.addColorStop(1, 'rgba(210,225,238,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, w);
  });
/** Kruhová záře: čočka baterky, světla v dálce. */
let zareT: THREE.Texture | null = null;
export const zareTex = () =>
  (zareT ||= platno(64, 64, (g, w) => {
    const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    q.addColorStop(0, 'rgba(255,255,255,1)');
    q.addColorStop(0.18, 'rgba(255,255,255,.62)');
    q.addColorStop(0.5, 'rgba(255,255,255,.14)');
    q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, w);
  }));

/** Tmavé hmoty těsně před očima: nikdy nejsou úplně černé, ať obraz nevypadá vystřižený. */
const TMAVA: V3 = [0.0036, 0.005, 0.0072],
  CERNA: V3 = [0.0012, 0.0016, 0.0024];
export interface Ram {
  g: THREE.Group;
  /** oslnění zvenku 0–1 a dech na skle 0–1 */ svit(osl: number, dech?: number): void;
}
/** Okno bytu zevnitř: rám, záclona, květináč, námraza a dech. Střed skla je v počátku, ven se jde ve směru +Z. */
export function ramOkna(o: { mrzne: boolean; prsi: boolean; seed: number }): Ram {
  const g = new THREE.Group(),
    mR = new THREE.MeshBasicMaterial({ color: 0 }),
    mZ = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide }),
    kv = (x: number, y: number, w: number, h: number, d = 0.05, m = mR, z = 0) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(x, y, z);
      g.add(b);
      return b;
    };
  // zeď kolem okna: dům je zevnitř průhledný, tohle ho zavře
  for (const [x, y, w, h] of [
    [-3.4, 0, 5.02, 9],
    [3.4, 0, 5.02, 9],
    [0, 3.1, 2.2, 4.86],
    [0, -3.1, 2.2, 5]
  ])
    kv(x, y, w, h, 0.05, mZ, -0.05);
  kv(0, 0.6, 2.2, 0.14);
  kv(0, -0.545, 2.4, 0.1, 0.3);
  kv(-0.83, 0, 0.12, 1.4);
  kv(0.83, 0, 0.12, 1.4);
  kv(-0.27, 0, 0.055, 1.3);
  kv(-0.55, 0.23, 0.55, 0.045);
  {
    // záclona vlevo (při pohledu ven je +x vlevo)
    const s = new THREE.Shape();
    s.moveTo(0.9, 0.7);
    s.lineTo(0.52, 0.7);
    s.bezierCurveTo(0.56, 0.3, 0.5, 0, 0.66, -0.2);
    s.bezierCurveTo(0.6, -0.4, 0.62, -0.5, 0.6, -0.7);
    s.lineTo(0.9, -0.7);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 10), mZ);
    m.position.z = -0.09;
    const kh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.045, 0.11, 14), mZ);
    kh.position.set(-0.52, -0.44, -0.06);
    g.add(m, kh);
    for (let i = 0; i < 9; i++) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mZ),
        a = i * 2.4;
      l.scale.set(1, 0.34, 0.75);
      l.position.set(-0.52 + Math.cos(a) * (0.03 + i * 0.008), -0.35 + i * 0.017, -0.06 + Math.sin(a) * 0.03);
      l.rotation.set(Math.sin(a) * 0.7, a, Math.cos(a) * 0.8);
      g.add(l);
    }
  }
  const mM = new THREE.MeshBasicMaterial({
      map: o.prsi ? kapky(o.seed) : o.mrzne ? mraz(o.seed) : null,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    mD = new THREE.MeshBasicMaterial({ map: dech(), transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    pM = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.12), mM),
    pD = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), mD);
  pM.position.set(0, 0.02, 0.01);
  pD.position.set(0.06, -0.2, 0.015);
  pM.rotation.y = pD.rotation.y = Math.PI;
  pM.renderOrder = 60;
  pD.renderOrder = 61;
  pM.visible = o.prsi || o.mrzne;
  g.add(pM, pD);
  const svit = (osl: number, d = 0) => {
    mM.color.setScalar(0.05 + osl * 2.6);
    mM.opacity = 0.9;
    mD.color.setScalar(0.045 + osl * 2.4);
    mD.opacity = o.mrzne ? 0.1 + 0.62 * d : 0;
    mR.color.setRGB(TMAVA[0] + osl * 0.05, TMAVA[1] + osl * 0.045, TMAVA[2] + osl * 0.036);
    mZ.color.setRGB(CERNA[0] + osl * 0.012, CERNA[1] + osl * 0.011, CERNA[2] + osl * 0.009);
  };
  svit(0);
  return { g, svit };
}
/** Hotové tvary do scény: stíní a berou stín jako všechno ostatní ve hře. */
export function kus(g: GB, o: { snih?: number; stin?: boolean; double?: boolean; grunge?: number; pevne?: boolean; kola?: { value: number } } = {}) {
  const m = new THREE.Mesh(
    g.build(!!o.kola),
    wmat({ snow: o.snih ?? 0, mask: false, double: o.double ?? true, grunge: o.grunge ?? 0.7, pevne: o.pevne, kola: o.kola })
  );
  m.castShadow = o.stin ?? true;
  m.receiveShadow = true;
  return m;
}
/** Jak rychle se točí kola (m/s po obvodu). Naplno by oko ztratilo paprsky a kolo by zdánlivě stálo, proto se v rychlosti kousek ubere. */
export const otaceni = (v: number) => v * (1 - 0.4 * hladce(5, 16, Math.abs(v)));
/** Uvolní, co si pohled vyrobil. */
export function uklid(g: THREE.Object3D) {
  g.traverse((q: any) => {
    q.geometry?.dispose();
    for (const m of [q.material].flat()) {
      if (!m) continue;
      if (m.map && m.map !== zareTex()) m.map.dispose();
      m.dispose();
    }
  });
}

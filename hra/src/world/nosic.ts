// Pásový vozík, který jede za mechanikem: drží se jeho stopy, zhoupne se, když zastaví, a s nákladem mu roste plachta.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { pust } from '../render/uklid';
import { clamp, lerp } from '../core/rng';
import { S, cesta, kg, maxKg, um } from '../core/state';
import { audio } from '../audio/audio';
import { dil, tyc } from './auta-dily';
import { valec } from './dominanty';
import { worn } from './props-street';

const KOL = 0.105,
  /** jak daleko se drží za hráčem */ ODSTUP = 1.35;
function telo(g: GB, svar: boolean, naklad: number) {
  const Z = worn('#5c6248', 0.34, { s: 7, f: 3.4, low: 0.3 }),
    T = '#2a2723',
    K = '#6b675c';
  // rám, pásy a kola mezi nimi
  dil(g, 0, 0.2, 0, 0.5, 0.07, 0.86, Z);
  for (const s of [-1, 1]) {
    for (const [y, l] of [
      [0.235, 0.8],
      [0.012, 0.66]
    ])
      dil(g, s * 0.325, y, 0, 0.15, 0.024, l, T, { rovny: true });
    for (const q of [-1, 1])
      tyc(g, [s * 0.325, 0.024, q * 0.33, s * 0.325, 0.1, q * 0.43, s * 0.325, 0.2, q * 0.42, s * 0.325, 0.247, q * 0.38], 0.02, T, { seg: 4 });
    // zuby pásu
    for (let i = 0; i < 11; i++)
      for (const y of [0.258, 0.004]) dil(g, s * 0.325, y, -0.36 + i * 0.072, 0.16, 0.012, 0.022, '#3b3730', { rovny: true });
    dil(g, s * 0.41, 0.115, 0, 0.018, 0.03, 0.6, K, { rovny: true });
  }
  // motor s výfukem vzadu a světlo z motorky vpředu
  dil(g, 0, 0.27, -0.3, 0.36, 0.2, 0.2, worn('#4a4c48', 0.5, { s: 3, f: 4 }));
  for (let i = 0; i < 4; i++) dil(g, 0, 0.3 + i * 0.038, -0.3, 0.38, 0.012, 0.21, '#33342f', { rovny: true });
  tyc(g, [0.16, 0.34, -0.36, 0.22, 0.4, -0.42, 0.22, 0.62, -0.43], 0.018, '#5a3a26', { seg: 6 });
  tyc(g, [0, 0.26, 0.42, 0, 0.4, 0.44], 0.014, K, { seg: 5 });
  valec(g, [0, 0.44, 0.38], [0, 0.44, 0.47], 0.062, '#23241f', 10, { R2: 0.074 });
  // antény, po které poslouchá
  tyc(g, [-0.15, 0.46, -0.34, -0.17, 0.98, -0.4], 0.005, '#8f8d80', { seg: 4 });
  // bedna od nábojů, žluté číslo depa
  const B = worn('#5e6a45', 0.3, { s: 12, f: 4 });
  dil(g, 0, 0.275, 0.1, 0.46, 0.2, 0.5, B);
  dil(g, 0, 0.475, 0.1, 0.48, 0.024, 0.52, worn('#6b7750', 0.25, { s: 15, f: 4 }));
  for (const s of [-1, 1]) {
    for (const [x, w] of [
      [-0.07, 0.016],
      [0.0, 0.05],
      [0.075, 0.05]
    ])
      dil(g, s * 0.233, 0.335, 0.1 + x, 0.006, 0.085, w, '#d5a934', { rovny: true });
    dil(g, s * 0.236, 0.42, 0.1, 0.012, 0.018, 0.12, K, { rovny: true });
  }
  if (svar) {
    // Inženýr přivařil rám a druhou bednu
    for (const x of [-0.27, 0.27])
      tyc(g, [x, 0.27, -0.16, x, 0.78, -0.16, x, 0.78, 0.36, x, 0.27, 0.36], 0.016, worn('#8a7a52', 0.4, { s: 2, f: 5 }), { seg: 5 });
    for (const z of [-0.16, 0.36]) tyc(g, [-0.27, 0.78, z, 0.27, 0.78, z], 0.016, '#7d7048', { seg: 5 });
    dil(g, 0, 0.51, 0.1, 0.42, 0.19, 0.42, worn('#6d5a3a', 0.3, { s: 20, f: 4 }));
    for (const z of [-0.02, 0.22]) dil(g, 0, 0.505, z, 0.44, 0.2, 0.03, '#4b4a42', { rovny: true });
  }
  // čím víc se veze, tím vyšší hromada pod plachtou
  if (naklad > 0) {
    const y0 = svar ? 0.7 : 0.5,
      h = 0.1 + naklad * 0.085,
      P = worn('#77704f', 0.12, { s: 30, f: 2.4 });
    dil(g, 0, y0, 0.1, 0.44, h, 0.46, P, { b: 0.07 });
    if (naklad > 1) dil(g, 0.05, y0 + h - 0.02, 0.06, 0.28, 0.08 + naklad * 0.02, 0.3, P, { b: 0.05, ry: 0.2 });
    for (const z of [-0.04, 0.2])
      tyc(g, [-0.23, y0 - 0.05, z, -0.225, y0 + h, z, 0.225, y0 + h, z, 0.23, y0 - 0.05, z], 0.008, '#b7a67b', { seg: 4 });
  }
}
/** Kolik je na vozíku vidět: co hráč nese navíc nad to, co by unesl sám. */
const naklad = () => {
  const sam = maxKg() - (um('mecNosic') ? 45 : 0) - (cesta('inzenyr') ? 25 : 0),
    k = (kg() - sam) / Math.max(1, maxKg() - sam);
  return k <= 0 ? 0 : Math.min(3, Math.ceil(k * 3));
};
export class Nosic {
  root = new THREE.Group();
  private vana = new THREE.Group();
  private kola: THREE.Mesh[] = [];
  private mat = wmat({ snow: 0.35 });
  private svetlo = wmat({ snow: 0 });
  private klic = '';
  private stopa: [number, number][] = [];
  x = 0;
  z = 0;
  ry = 0;
  private v = 0;
  private houp = 0;
  private hv = 0;
  private dr = 0;
  private ot = 0;
  constructor() {
    this.root.add(this.vana);
    const k = new GB(3);
    k.push().rz(Math.PI / 2);
    k.t(0, -0.03, 0).cyl(KOL, KOL, 0.06, '#4c4a42', { seg: 10, bottom: true });
    k.t(0, 0.06, 0).cyl(KOL * 0.4, KOL * 0.4, 0.012, '#8a7a4c', { seg: 6 });
    k.pop();
    for (let i = 0; i < 3; i++) dil(k, 0, -KOL * 0.8, 0, 0.066, KOL * 1.6, 0.014, '#6a675c', { rovny: true, rx: (i * Math.PI) / 3 });
    const geo = k.build();
    for (const s of [-1, 1])
      for (const z of [-0.27, 0, 0.27]) {
        const m = new THREE.Mesh(geo, this.mat);
        m.position.set(s * 0.325, 0.13, z);
        m.castShadow = true;
        this.kola.push(m);
        this.vana.add(m);
      }
    const o = new GB(5);
    valec(o, [0, 0.44, 0.468], [0, 0.44, 0.474], 0.062, '#ffdf9a', 12, { e: 3.4 });
    this.vana.add(new THREE.Mesh(o.build(), this.svetlo));
    this.stavba();
  }
  private dilna?: THREE.Mesh;
  private stavba() {
    const n = naklad(),
      // rám a druhou bednu přivaří až ten, kdo umí obojí
      s = um('mecNosic') && cesta('inzenyr'),
      k = n + '/' + s;
    if (k === this.klic) return;
    this.klic = k;
    if (this.dilna) {
      this.vana.remove(this.dilna);
      this.dilna.geometry.dispose();
    }
    const g = new GB(8);
    telo(g, s, n);
    this.dilna = new THREE.Mesh(g.build(), this.mat);
    this.dilna.castShadow = this.dilna.receiveShadow = true;
    this.vana.add(this.dilna);
  }
  /** Postaví se rovnou za hráče: po příjezdu a když by to bylo moc daleko. */
  zaHrace(x: number, z: number, ry: number) {
    this.x = x - Math.sin(ry) * ODSTUP;
    this.z = z - Math.cos(ry) * ODSTUP;
    this.ry = ry;
    this.stopa = [[x, z]];
    this.v = 0;
  }
  /** `jede` = hráč je venku a svět běží; `noc` = 0 až 1. */
  krok(dt: number, x: number, z: number, ry: number, jede: boolean, noc: number, otisk?: (x: number, z: number, a: number) => void) {
    this.stavba();
    const d0 = Math.hypot(x - this.x, z - this.z);
    if (jede && d0 > 9) this.zaHrace(x, z, ry);
    const T = this.stopa,
      k = T[T.length - 1];
    if (jede && (!k || Math.hypot(k[0] - x, k[1] - z) > 0.3)) T.push([x, z]);
    if (T.length > 60) T.shift();
    // jede přesně tudy, kudy šel hráč, ať se nikdy nezasekne o roh
    while (T.length > 1 && Math.hypot(T[0][0] - this.x, T[0][1] - this.z) < 0.3) T.shift();
    const c = T[0] || [x, z],
      d = Math.hypot(c[0] - this.x, c[1] - this.z),
      chce = jede && d0 > ODSTUP && d > 0.05 ? clamp((d0 - ODSTUP) * 3.4, 0.3, 7) : 0,
      a = chce > this.v ? 5 : 11;
    this.v += clamp(chce - this.v, -a * dt, a * dt);
    if (this.v > 0.01 && d > 0.01) {
      const s = Math.min(this.v * dt, d);
      this.x += ((c[0] - this.x) / d) * s;
      this.z += ((c[1] - this.z) / d) * s;
      const q = Math.atan2(c[0] - this.x, c[1] - this.z);
      if (d > 0.12) this.ry += Math.atan2(Math.sin(q - this.ry), Math.cos(q - this.ry)) * (1 - Math.exp(-dt * 9));
      for (const m of this.kola) m.rotation.x += s / KOL;
      this.dr += s;
      this.ot += s;
      if (this.ot > 0.34) {
        this.ot = 0;
        for (const q of [-1, 1]) otisk?.(this.x + Math.cos(this.ry) * 0.325 * q, this.z - Math.sin(this.ry) * 0.325 * q, this.ry);
      }
      if (this.dr > 0.9) {
        this.dr = 0;
        audio.sfx('clank', { vol: 0.05, rate: 0.8 + Math.random() * 0.25 });
      }
    }
    // zhoupnutí: podvozek dobíhá o chvilku později než pásy
    this.hv += ((chce - this.v) * 0.05 - this.houp * 70 - this.hv * 6.5) * dt;
    this.houp += this.hv * dt;
    const t = performance.now() / 1000;
    this.vana.rotation.x = clamp(this.houp, -0.12, 0.12);
    this.vana.position.y = 0.012 + (this.v > 0.2 ? Math.abs(Math.sin(t * 23)) * 0.006 : Math.sin(t * 40) * 0.0008);
    this.root.position.set(this.x, 0, this.z);
    this.root.rotation.y = this.ry;
    this.svetlo.u.uDim.value = lerp(0.12, 1, clamp(noc * 1.6));
  }
  dispose() {
    this.root.removeFromParent();
    pust('nosic', this.root);
  }
}
/** Kdo se to naučil, tomu to jede v patách. Inženýrovi lehký vozík, s Nosičem k němu přibude rám a druhá bedna. */
export const maNosic = () => !!S && (um('mecNosic') || cesta('inzenyr'));
